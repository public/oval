//! `fp mine sessions --source`: each session once across the copies of its transcript that
//! several runs of one agent leave behind (docs/data-loop.md, section 2).

use std::path::{Path, PathBuf};
use std::process::Command;

use serde_json::{Value, json};

fn temp(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("fp-loop-in-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn line(v: Value) -> String {
    format!("{v}\n")
}

/// The first `steps` steps of one session in `cwd`: a prompt, then a read, a search and an
/// edit each as their own assistant message and tool result.
fn session(cwd: &str, steps: usize) -> String {
    let mut out = line(
        json!({"type":"session","version":3,"id":"s","timestamp":"2026-12-09T12:00:00.000Z","cwd":cwd}),
    );
    out += &line(
        json!({"type":"message","id":"u","timestamp":"2026-12-09T12:00:01.000Z","message":{"role":"user","content":[{"type":"text","text":"go"}]}}),
    );
    let calls = [
        ("read", json!({"path":"src/a.rs"})),
        ("grep", json!({"pattern":"secret-ish query","path":"src"})),
        ("edit", json!({"path":"src/a.rs","edits":[]})),
    ];
    for (i, (tool, args)) in calls.iter().enumerate().take(steps) {
        out += &line(
            json!({"type":"message","id":format!("a{i}"),"timestamp":"2026-12-09T12:00:02.000Z",
            "message":{"role":"assistant","model":"m","usage":{"input":1,"cacheRead":2,"cacheWrite":3,"output":4},
            "content":[{"type":"toolCall","id":format!("t{i}"),"name":tool,"arguments":args}]}}),
        );
        out += &line(
            json!({"type":"message","id":format!("r{i}"),"timestamp":"2026-12-09T12:00:03.000Z",
            "message":{"role":"toolResult","toolCallId":format!("t{i}"),"toolName":tool,"isError":false,
            "content":[{"type":"text","text":"abc"}]}}),
        );
    }
    out
}

struct Loop {
    runs: PathBuf,
    db: PathBuf,
    cwd: String,
}

impl Loop {
    fn new(name: &str) -> Loop {
        let dir = temp(name);
        let repo = dir.join("repo");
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
        Loop {
            runs: dir.join("runs"),
            db: dir.join("fp.db"),
            cwd: repo.to_string_lossy().into_owned(),
        }
    }

    /// A run's copy of the session file `s`.
    fn copy(&self, run: &str, text: &str) {
        let dir = self.runs.join(run).join("state/pi/sessions/--cwd--");
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("2026-12-09T12-00-00_s.jsonl"), text).unwrap();
    }

    fn mine(&self) -> String {
        let out = Command::new(env!("CARGO_BIN_EXE_fp"))
            .args([
                "mine",
                "sessions",
                "--harness",
                "pi",
                "--into-db",
                "--source",
                "box",
            ])
            .arg("--db")
            .arg(&self.db)
            .arg(&self.runs)
            .output()
            .unwrap();
        assert!(
            out.status.success(),
            "{}",
            String::from_utf8_lossy(&out.stderr)
        );
        String::from_utf8_lossy(&out.stderr).into_owned()
    }

    fn count(&self, sql: &str) -> i64 {
        rusqlite::Connection::open(&self.db)
            .unwrap()
            .query_row(sql, [], |r| r.get(0))
            .unwrap()
    }

    fn rows(&self, kind: &str) -> i64 {
        self.count(&format!(
            "SELECT COUNT(*) FROM events WHERE source = 'box' AND kind = '{kind}'"
        ))
    }
}

#[test]
fn identical_copies_in_several_runs_and_a_second_night_count_once() {
    let l = Loop::new("identical");
    let text = session(&l.cwd, 3);
    l.copy("run_a", &text);
    l.copy("run_b", &text);
    let first = l.mine();
    assert!(first.contains("stored 1, unchanged 1,"), "{first}");
    assert_eq!(
        (l.rows("read"), l.rows("edit"), l.rows("tokens")),
        (1, 1, 3)
    );
    assert_eq!(l.count("SELECT COUNT(DISTINCT session) FROM events"), 1);
    let second = l.mine();
    assert!(second.contains("stored 0, unchanged 2,"), "{second}");
    assert_eq!((l.rows("read"), l.rows("tokens")), (1, 3));
}

#[test]
fn unchanged_copies_are_skipped_without_reading_them() {
    let l = Loop::new("stamp");
    let text = session(&l.cwd, 3);
    l.copy("run_a", &text);
    l.copy("run_b", &text);
    let first = l.mine();
    assert!(first.contains("stored 1, unchanged 1,"), "{first}");

    // Same size, different content, mtime restored: if a copy were read it would be a
    // conflict; the ledger's recorded size and mtime leave it unread and unchanged.
    let other = text.replace("\"src/a.rs\"", "\"src/b.rs\"");
    assert_eq!(other.len(), text.len());
    for run in ["run_a", "run_b"] {
        let path = l
            .runs
            .join(run)
            .join("state/pi/sessions/--cwd--/2026-12-09T12-00-00_s.jsonl");
        let mtime = std::fs::metadata(&path).unwrap().modified().unwrap();
        std::fs::write(&path, &other).unwrap();
        let file = std::fs::OpenOptions::new().write(true).open(&path).unwrap();
        file.set_modified(mtime).unwrap();
        assert_eq!(std::fs::metadata(&path).unwrap().modified().unwrap(), mtime);
    }
    let second = l.mine();
    assert!(second.contains("stored 0, unchanged 2,"), "{second}");
    assert!(!second.contains("fp: conflict:"), "{second}");
    assert_eq!(
        (l.rows("read"), l.rows("edit"), l.rows("tokens")),
        (1, 1, 3)
    );
}

#[test]
fn a_longer_copy_from_a_later_run_replaces_and_an_older_one_is_skipped() {
    let l = Loop::new("grown");
    l.copy("run_a", &session(&l.cwd, 1));
    l.mine();
    assert_eq!((l.rows("read"), l.rows("edit")), (1, 0));

    // The agent woke in run_b: the same file, longer; run_a's copy is still on disk.
    l.copy("run_b", &session(&l.cwd, 3));
    let out = l.mine();
    assert!(
        out.contains("stored 1,") && out.contains("older 1,"),
        "{out}"
    );
    assert_eq!(
        (l.rows("read"), l.rows("edit"), l.rows("tokens")),
        (1, 1, 3)
    );
    assert_eq!(l.count("SELECT COUNT(DISTINCT session) FROM events"), 1);
    // The ledger keeps the run that first held it.
    let first: String = rusqlite::Connection::open(&l.db)
        .unwrap()
        .query_row("SELECT first_run FROM mined", [], |r| r.get(0))
        .unwrap();
    assert_eq!(first, "run_a");
}

#[test]
fn a_copy_that_differs_is_reported_and_not_merged() {
    let l = Loop::new("diverged");
    l.copy("run_a", &session(&l.cwd, 2));
    l.mine();
    let before = l.rows("tokens");
    // Same id, but a different history: the third line differs.
    let other = session(&l.cwd, 3).replace("\"src/a.rs\"", "\"src/b.rs\"");
    l.copy("run_b", &other);
    let out = l.mine();
    assert!(
        out.contains("conflict:") && out.contains("conflicts 1,"),
        "{out}"
    );
    assert_eq!(l.rows("tokens"), before);
    assert_eq!(
        l.count("SELECT COUNT(*) FROM events WHERE path = 'src/b.rs'"),
        0
    );
}

#[test]
fn a_line_still_being_written_waits_for_the_next_copy() {
    let l = Loop::new("partial");
    let whole = session(&l.cwd, 2);
    let cut = whole.len() - 20;
    l.copy("run_a", &whole[..cut]);
    l.mine();
    let lines = l.count("SELECT lines FROM mined");
    assert_eq!(lines as usize, whole[..cut].matches('\n').count());
    l.copy("run_a", &whole);
    let out = l.mine();
    assert!(out.contains("stored 1,"), "{out}");
    assert_eq!(
        l.count("SELECT lines FROM mined") as usize,
        whole.matches('\n').count()
    );
}

#[test]
fn box_rows_keep_names_and_counts_not_search_patterns() {
    let l = Loop::new("privacy");
    l.copy("run_a", &session(&l.cwd, 3));
    l.mine();
    assert_eq!(l.rows("search"), 1);
    assert_eq!(
        l.count("SELECT COUNT(*) FROM events WHERE pattern IS NOT NULL"),
        0
    );
    let _ = Path::new("");
}
