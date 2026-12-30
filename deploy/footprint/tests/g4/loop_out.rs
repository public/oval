//! `scripts/loop/fp-loop-out` with a stand-in `mf`: one upload a day into the repository's own
//! store, a rerun keeps the first, a failure of one repository doesn't stop the other, and only
//! the newest unpinned versions stay.

use crate::runnable_helper as runnable;

use std::path::{Path, PathBuf};
use std::process::Command;

fn temp(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("fp-loop-out-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn have(tool: &str) -> bool {
    Command::new(tool).arg("--version").output().is_ok()
}

/// The script reads `mf`'s JSON with jq, as it does on home1: a machine without it fails the
/// test instead of skipping it, so the publish script is never untested.
fn need_jq() {
    assert!(
        have("jq"),
        "jq is needed: fp-loop-out reads mf's JSON with it"
    );
}

/// A repository with a committed file and one session that read it, mined into `db`.
fn repo_with_activity(dir: &Path, name: &str, db: &Path) -> PathBuf {
    let repo = dir.join(name);
    std::fs::create_dir_all(repo.join("src")).unwrap();
    assert!(
        Command::new("git")
            .arg("-C")
            .arg(&repo)
            .args(["init", "-q"])
            .status()
            .unwrap()
            .success()
    );
    std::fs::write(repo.join("src/a.rs"), "fn a() {}\n").unwrap();
    for args in [
        vec!["add", "-A"],
        vec![
            "-c",
            "user.name=T",
            "-c",
            "user.email=t@e",
            "commit",
            "-qm",
            "i",
        ],
    ] {
        assert!(
            Command::new("git")
                .arg("-C")
                .arg(&repo)
                .args(args)
                .status()
                .unwrap()
                .success()
        );
    }
    let cwd = repo.to_string_lossy();
    let lines = [
        serde_json::json!({"type":"session","version":3,"id":name,"timestamp":"2026-12-09T12:00:00.000Z","cwd":cwd}),
        serde_json::json!({"type":"message","id":"u","timestamp":"2026-12-09T12:00:01.000Z","message":{"role":"user","content":[{"type":"text","text":"go"}]}}),
        serde_json::json!({"type":"message","id":"a","timestamp":"2026-12-09T12:00:02.000Z","message":{"role":"assistant","model":"m","usage":{"input":1,"cacheRead":2,"cacheWrite":3,"output":4},"content":[{"type":"toolCall","id":"t","name":"read","arguments":{"path":"src/a.rs"}}]}}),
        serde_json::json!({"type":"message","id":"r","timestamp":"2026-12-09T12:00:03.000Z","message":{"role":"toolResult","toolCallId":"t","toolName":"read","isError":false,"content":[{"type":"text","text":"abc"}]}}),
    ];
    let sessions = dir.join(format!("sessions-{name}"));
    std::fs::create_dir_all(&sessions).unwrap();
    let text: String = lines.iter().map(|l| format!("{l}\n")).collect();
    std::fs::write(sessions.join(format!("{name}.jsonl")), text).unwrap();
    let ok = Command::new(env!("CARGO_BIN_EXE_fp"))
        .args(["mine", "sessions", "--harness", "pi", "--into-db", "--db"])
        .arg(db)
        .arg(&sessions)
        .status()
        .unwrap()
        .success();
    assert!(ok);
    repo
}

/// A `mf` that answers `package list` from `$STATE/list-<repo>.json` and logs every other call.
fn fake_mf(bin: &Path) {
    std::fs::create_dir_all(bin).unwrap();
    let script = r#"#!/bin/sh
# mf --json -R REPO package list PKG | mf -R REPO package upload|delete PKG VERSION ...
# The store is $STATE/v-REPO, lines of `VERSION PINNED`, newest first: uploads and deletes change it.
[ "$1" = --json ] && shift
repo=$2; verb=$4; f="$STATE/v-$repo"
touch "$f"
if [ "$verb" = list ]; then
  [ "$repo" = "$LIST_FAIL_REPO" ] && exit 1
  jq -Rn '[inputs | split(" ") | {version: .[0], pinned: (.[1] == "true")}]' < "$f"; exit 0
fi
echo "$repo $verb $5 $6" >> "$STATE/calls"
if [ "$verb" = upload ]; then
  [ "$repo" = "$FAIL_REPO" ] && exit 1
  { echo "$6 false"; cat "$f"; } | sort -r > "$f.new"; mv "$f.new" "$f"
fi
if [ "$verb" = delete ]; then grep -v "^$6 " "$f" > "$f.new"; mv "$f.new" "$f"; fi
exit 0
"#;
    let path = bin.join("mf");
    runnable::executable(&path, script);
}

fn run(dir: &Path, fail_repo: &str, list_fail_repo: &str) -> (i32, String) {
    let path = format!(
        "{}:{}:{}",
        dir.join("bin").display(),
        Path::new(env!("CARGO_BIN_EXE_fp"))
            .parent()
            .unwrap()
            .display(),
        std::env::var("PATH").unwrap()
    );
    let out = Command::new(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/scripts/loop/fp-loop-out"
    ))
    .env("PATH", path)
    .env("STATE", dir.join("state"))
    .env("FAIL_REPO", fail_repo)
    .env("LIST_FAIL_REPO", list_fail_repo)
    .env("FP_LOOP_DB", dir.join("fp.db"))
    .env("FP_LOOP_REPOS", dir.join("repos"))
    .env("FP_LOOP_TODAY", "2026-12-22")
    .env("FP_LOOP_KEEP", "2")
    .output()
    .unwrap();
    let text = format!(
        "{}{}",
        String::from_utf8_lossy(&out.stdout),
        String::from_utf8_lossy(&out.stderr)
    );
    (out.status.code().unwrap(), text)
}

fn calls(dir: &Path) -> Vec<String> {
    std::fs::read_to_string(dir.join("state/calls"))
        .unwrap_or_default()
        .lines()
        .map(str::to_owned)
        .collect()
}

#[test]
fn one_upload_a_day_in_each_repositorys_store_and_old_versions_pruned() {
    need_jq();
    let dir = temp("publish");
    std::fs::create_dir_all(dir.join("state")).unwrap();
    fake_mf(&dir.join("bin"));
    let a = repo_with_activity(&dir, "alpha", &dir.join("fp.db"));
    let b = repo_with_activity(&dir, "beta", &dir.join("fp.db"));
    std::fs::write(
        dir.join("repos"),
        format!(
            "# NAME REPO PATH\nalpha forge-alpha {}\nbeta forge-beta {}\n",
            a.display(),
            b.display()
        ),
    )
    .unwrap();
    // beta already holds three unpinned versions and a pinned old one.
    std::fs::write(
        dir.join("state/v-forge-beta"),
        "2026-12-21 false\n2026-12-20 false\n2026-12-19 false\n2026-01-01 true\n",
    )
    .unwrap();

    let (code, text) = run(&dir, "none", "none");
    assert_eq!(code, 0, "{text}");
    let c = calls(&dir);
    assert!(
        c.contains(&"forge-alpha upload fp-activity-alpha 2026-12-22".to_owned()),
        "{c:?}"
    );
    assert!(
        c.contains(&"forge-beta upload fp-activity-beta 2026-12-22".to_owned()),
        "{c:?}"
    );
    // KEEP=2: counted after today's upload, exactly two unpinned versions stay, and the
    // pinned one is never touched.
    let left = std::fs::read_to_string(dir.join("state/v-forge-beta")).unwrap();
    assert_eq!(
        left, "2026-12-22 false\n2026-12-21 false\n2026-01-01 true\n",
        "{c:?}"
    );
}

#[test]
fn a_rerun_on_the_same_day_keeps_the_first_and_one_failure_does_not_stop_the_rest() {
    need_jq();
    let dir = temp("rerun");
    std::fs::create_dir_all(dir.join("state")).unwrap();
    fake_mf(&dir.join("bin"));
    let a = repo_with_activity(&dir, "alpha", &dir.join("fp.db"));
    let b = repo_with_activity(&dir, "beta", &dir.join("fp.db"));
    std::fs::write(
        dir.join("repos"),
        format!(
            "alpha forge-alpha {}\nbeta forge-beta {}\n",
            a.display(),
            b.display()
        ),
    )
    .unwrap();
    // alpha has today's version already; beta's upload fails.
    std::fs::write(dir.join("state/v-forge-alpha"), "2026-12-22 false\n").unwrap();
    let (code, text) = run(&dir, "forge-beta", "none");
    assert_eq!(code, 1, "{text}");
    assert!(text.contains("exists, kept"), "{text}");
    let c = calls(&dir);
    assert!(
        !c.iter().any(|l| l.starts_with("forge-alpha upload")),
        "{c:?}"
    );
    // beta's partial version is taken away so the next run can try again.
    assert!(
        c.contains(&"forge-beta upload fp-activity-beta 2026-12-22".to_owned()),
        "{c:?}"
    );
    assert!(
        c.contains(&"forge-beta delete fp-activity-beta 2026-12-22".to_owned()),
        "{c:?}"
    );
}

#[test]
fn a_list_that_fails_means_no_upload_and_no_delete() {
    need_jq();
    let dir = temp("listfail");
    std::fs::create_dir_all(dir.join("state")).unwrap();
    fake_mf(&dir.join("bin"));
    let a = repo_with_activity(&dir, "alpha", &dir.join("fp.db"));
    std::fs::write(
        dir.join("repos"),
        format!("alpha forge-alpha {}\n", a.display()),
    )
    .unwrap();
    // Today's good version is there; mf can't say so.
    std::fs::write(dir.join("state/v-forge-alpha"), "2026-12-22 false\n").unwrap();
    let (code, text) = run(&dir, "none", "forge-alpha");
    assert_eq!(code, 1, "{text}");
    assert!(calls(&dir).is_empty(), "{:?}", calls(&dir));
    assert_eq!(
        std::fs::read_to_string(dir.join("state/v-forge-alpha")).unwrap(),
        "2026-12-22 false\n"
    );
}
