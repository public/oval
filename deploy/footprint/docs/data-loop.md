# The data loop

**What this is.** The design of footprint's own setup for getting what agents did in wicket boxes
into `fp plan` and `fp` in other boxes (bead fp-xej), with the decisions taken and the commands we
run on our server (named home1 here). It is not a guide to fp: a reader who only runs fp needs
[commands.md](reference/commands.md) and [events.md](reference/events.md), and can skip this page. The parts that
hold for anyone are the summary's format (section 4) and how fp reads it (section 5); the rest
(sections 1, 2, 6 and 7; section 3 is the privacy rule both parts follow) is the choices of one machine and the people who run it.

**What is built** (checked in the code on 26 December 2026):

- IN (fp-xej.2): `fp mine sessions --harness pi --into-db --source NAME` reads pi's sessions and
  keeps each session once however many run directories hold a copy (src/cmd/mine.rs,
  src/mine/pi.rs), and `scripts/loop/fp-loop-in` with its systemd units drives it.
- OUT (fp-xej.3): `fp activity export` writes the per-file summary of section 4 (src/activity.rs),
  and `scripts/loop/fp-loop-out` with its units publishes it as an mf package.
- fp reads the summary (fp-xej.4): src/activity_fetch.rs fetches the repository's package when
  there is no database and the forge is set up (`MF_URL` is set and `origin` is a repository on
  it), caches it and uses it while it is at most a week old (section 5).

**What is not built**: the fork rule of section 2 (a fork's shared entries are counted again:
src/mine/pi.rs has no `parentSession` handling), options B and C of section 1, and mining on the
other nodes. The measurement plan (section 6) is a plan. Whether the timers run on a given
machine can't be seen in the code: the units are in `scripts/loop/`, and installing them is the
commands of section 7.

## Problem

`footprint.db` (see [events.md](reference/events.md)) lives on home1 and records only sessions run there.
Agents in wicket boxes do most of the work and are neither recorded nor shown what the database
holds, so `fp plan` and `fp` in a box fall back to history and structure alone. The loop:

```
 box's pi session  --IN-->  footprint.db on home1  --OUT-->  mf package  -->  fp in a box
   (run dirs)             (nightly: fp mine sessions)      (nightly summary)       |
        ^                                                                           |
        +------------------------------- MEASURE <---------------------------------+
```

Nothing is committed to a repository and no CI runs: both jobs are systemd timers on home1 and the
output is a package on the forge.

## 1. The session source

pi writes each session as `<time>_<session id>.jsonl` under `state/pi/sessions/<cwd>/` of the run.
`fp mine sessions --harness pi` reads exactly this (src/mine/pi.rs). Measured by the operator on
home1 (2026-12-22):

* **wicket's run archive does not hold it.** The archive is wicket's sealed, encrypted store
  (`/var/lib/wicket/store/sealed/r/archive/`, no `wicket archive` command). Per run it keeps
  `transcript.jsonl` (the ACP transcript), `acp-client.jsonl`, the logs and `manifest.json`.
  wicket's `docs/reference/files.md`: workspaces, `/tmp` and state are never archived, and pi's
  JSONL is under state.
* **The ACP transcript is not enough.** Its `tool_call`/`tool_call_update` have title, kind,
  status, `rawInput`, `rawOutput`, but locations are nearly always missing, and `usage_update`
  carries only `used` and `size`: no token counts and no model per call. Reads' paths would have
  to be guessed from `rawInput` per tool, with no per-call tokens or cost. A reader for it would
  be a second parser that gives less.
* **pi's JSONL is on home1 while the run's files exist**: `/var/lib/wicket/runs/<run>/state/pi/sessions/<cwd>/<time>_<session id>.jsonl`
  (version 3; types `session`, `model_change`, `thinking_level_change`, `session_info`,
  `message`, `custom_message`, `custom`, `compaction`; one example is 1.7 MB with 254 assistant
  messages carrying usage and 387 tool results). Run files are **kept 3 days after a run ends,
  or less when the node passes its size budget, which has happened.** A nightly job therefore
  sees every run, unless the budget evicts one first.
* **Wakes keep the session id and file name** in each run's state: one session appeared under 27
  runs. 13 copies of one session were byte-identical (failed wakes, wk-lpwpd). A copy that grows
  after a real wake has not been observed yet; section 2 handles it without assuming it.
* **Other nodes.** Boxes on other nodes keep their run files there, not on home1. `sudo wicket
  agents files` restores a hibernated agent's saved state on home1, which covers agents that are
  asleep, not finished runs on those nodes.

### Options

| | A: home1 reads run directories | B: wicket archives pi's session files | C: fp in the box writes its own records |
|---|---|---|---|
| covers home1 boxes | yes, 3 days | yes, for ever (archive retention unset) | yes |
| covers other nodes | no, unless a nightly job runs there too | yes | yes |
| what is mined | the whole JSONL, by the tested miner | the same | names and counts the box chose |
| privacy | raw JSONL is read on home1 (as root, or user `wicket`); the DB keeps names and counts | raw JSONL sits in the archive: more kept than needed | nothing but names and counts leaves the box |
| needs from others | a user able to read `/var/lib/wicket/runs` | wicket adds a generic archive path (a path the image names; wicket takes nothing specific to pi) | fp hooks pi (no hook API for pi is known) or a session-end step, and a run output wicket collects |
| loses | runs evicted before the job (size budget), other nodes | nothing | a session that ends abnormally writes nothing |
| build cost | none beyond fp-xej.2 | a wicket bead | a recorder in fp and a delivery path, and a second reader of pi's format |

**Decision: A now.** It needs nothing from anyone, uses the miner that exists and tests, and the
3-day window is ample for a nightly job. Two measurable gaps, and each has its remedy:

1. Evicted runs (size budget): the job prints, each night, the number of runs it saw and the
   number of sessions mined, and the run directories' ages; the operator looks at it after a week.
   If sessions go missing, or other nodes matter, ask wicket for **B** (a generic archive path
   named by the image, here `state/pi/sessions`): the mining job doesn't change except for its
   input directory.
2. Other nodes: run the same job on the other nodes against their own run directories and
   ship the **mined records** (`fp mine sessions` JSONL, names and counts only; it has no text)
   to home1's `fp db import --source box`, not the raw JSONL. Out of scope for fp-xej.2 and
   decided by the operator (it needs a timer and a path on each node).

**C is not chosen**: it is the most private, but it duplicates the miner, relies on a session-end
event pi may not give, and loses crashed sessions, which are the interesting ones. It stays the
fallback if the operator won't let a job read raw run directories.

### Commands on home1

`RUNS=/var/lib/wicket/runs`. The job runs as root or as user `wicket`.

```sh
# what is there: runs with pi sessions, oldest and newest
ls -d "$RUNS"/*/state/pi/sessions 2>/dev/null | wc -l
ls -ld --time-style=+%F "$RUNS"/*/state/pi/sessions | awk '{print $6}' | sort | sed -n '1p;$p'
# a woken agent: one session id, several runs; does a later copy extend an earlier one?
find "$RUNS" -name '*_SESSIONID.jsonl' -printf '%T+ %s %p\n' | sort
# for two copies A (older) and B (later):
wc -l A B; head -n "$(wc -l < A)" B | cmp - A && echo "B extends A (or equals it)"
# forks: sessions with a parent
jq -c 'select(.type=="session" and .parentSession)|{id,parentSession}' "$RUNS"/*/state/pi/sessions/*/*.jsonl | wc -l
# ACP transcripts, for reference only
wicket logs RUN --stream transcript | head
```

The first command that finds a growing copy settles the open point of section 2 and goes in a
note to this document (fp-xej.2 includes a test for it either way).

## 2. Session identity

An agent sleeps and wakes across runs; pi appends to one file while a session lives, and a later
run of the same agent has the same file name in its state, possibly longer (one session was seen
under 27 runs; 13 copies were byte-identical). Each session must be counted once, and no copy is
assumed to hold the others.

* **Key**: `(source, session)` where `source` is `box` and `session` is pi's session file stem
  (`<ts>_<uuid>`: what `mine_mapped` already uses), which is unique across machines. Not the run
  id: one session spans runs, and one run can hold several sessions.
* **Ledger**: a table `mined(source, session, first_run, lines, bytes, prefix_sha256, mined_at,
  copies)` in `footprint.db`, written in the same transaction as the events. `lines` is the
  number of JSONL lines mined and `prefix_sha256` the hash of those lines. `copies` records, by
  path, the size and modification time of each copy the ledger has judged (and whether it was
  current or older), so an unchanged copy needs no read at all; a modified copy is hashed from
  its complete lines, read line by line.
* **Mining a copy** with `n` lines whose first `lines` lines hash to `prefix_sha256`:
  * its path, size and modification time were recorded and are unchanged: skip it (`unchanged`
    or `older`, as recorded) without reading it;
  * not in the ledger: mine it;
  * `n > lines` and the first `lines` lines hash to `prefix_sha256` (an extension, the usual
    case): replace the session's rows (`db::replace_sessions` already deletes and inserts in one
    transaction) and update the ledger;
  * `n == lines` and the hash is equal (a copy of what was mined, the common case of a failed
    wake): skip, change nothing (`unchanged`);
  * `n < lines` (an older copy, a run directory from before the last wake): skip (`older`). Only
    the hash of all `lines` lines is kept, so a shorter copy is not checked against it; it can't
    change what is stored;
  * `n >= lines` and the first `lines` lines don't hash to `prefix_sha256` (same id, different
    content): keep what is mined, count a `conflict` in the job's summary line, log the file's
    name on stderr, and make the job exit 3. Never merge.
  Within one night's run the copies of a session are grouped by id and tried largest file first, each
  by the rules above against what the ledger holds, so the order the directories are listed in
  never matters, and the identical copies cost one hash each.
  A partly written last line (a session still running when archived) is ignored: only complete
  lines count, so the next, longer copy extends it.
* **Forks**: pi's `/fork` and `/tree` write a new file (new id, `parentSession` set) that starts
  with a copy of the parent's entries. Counted naively, the prefix is counted twice. The rule
  (an entry belongs to the first file, by header timestamp, that holds its entry `id`; a fork's
  mining skips entries the parent holds) is **not built in fp-xej.2**: no fork has been
  observed yet, and the counts are only inflated by a fork's shared prefix. The `jq` line in
  section 1 counts them; if forks are common a bead builds the rule (an `already` set of entry
  ids in `pi::mine_mapped`) with a fork fixture.
* Idempotence follows: running the nightly job twice, or over every run directory each night,
  changes nothing the second time (`stored 0, unchanged N`), and reads none of the unchanged
  transcript files. The miner reads other transcripts line by line and streams their records,
  keeping memory independent of a session's size.

## 3. Privacy: names and counts only

The box's JSONL holds prompts, file contents and command output. Mining already drops text
(events.md, "What is never stored"). The loop adds two rules, enforced in code and by a test that
lists the columns:

* Rows from `source = 'box'` are written with `pattern` NULL (a search's query is free text the
  agent wrote, the one free-text field mining keeps) and `error` limited to the fixed kinds
  (`not unique`, … `other`), which is already so.
* The summary (section 4) is built only from the columns below, and holds counts and repository
  paths, no text.

`events` columns kept for `source = 'box'`:

| column | kept | why |
|---|---|---|
| `source`, `session`, `kind`, `task`, `id` | yes | identity and order |
| `at` | yes | the period; the summary keeps dates, not times |
| `path`, `start_line`, `end_line` | yes | file names and line numbers, relative to the repository |
| `bytes` | yes | a count |
| `via` | yes | the tool or program that read or edited (`Read`, `sed`, …) |
| `program` | yes | the bare program name of a `run`/`check` |
| `passed`, `failed` | yes | flags |
| `input`, `cache_read`, `cache_write`, `output`, `cost`, `cost_from_provider`, `purpose` | yes | counts of tokens and USD, and the fixed words `compaction`, `branch_summary`, `cache_warm` |
| `model`, `harness`, `version`, `agent` | yes | names |
| `repo`, `branch`, `commit_sha`, `dirty` | yes | repository root as mapped on home1, branch name, commit |
| `changed`, `lines` | yes | file names and changed-line numbers of a task end |
| `error` | yes | one of the fixed kinds, never text |
| `pattern` | **no** (NULL) | the agent's query: free text |

Not read at all: prompts, assistant text, tool results' content, command lines past the program
name, environment. The summary additionally leaves out paths that don't exist at the repository's
HEAD (a deleted file, or a path that was a typo or a secret's name) and carries no session
ids, models, branches or timestamps finer than a day. The repository root is replaced by its
name in the summary.

## 4. The summary format

One JSON file per repository: `activity.json`, UTF-8, keys sorted, one file per package.

```json
{
  "format": "fp-activity",
  "version": 1,
  "repo": "footprint",
  "from": "2026-09-23",
  "to": "2026-12-22",
  "generated": "2026-12-23",
  "head": "d82fda6…",
  "sessions": 412, "tasks": 3120,
  "truncated": false,
  "files": [
    {"path": "src/db.rs", "reads": 812, "read_bytes": 9120331, "edits": 64,
     "edited_in": 51, "failed_edits": 9, "failed_checks": 14, "tasks": 203}
  ]
}
```

* `reads`, `read_bytes`, `edited_in` (tasks that changed it), `tasks` (tasks that read or changed
  it) are `FileActivity` (`db::repo_activity`), unchanged. `edits` counts successful edit
  records; `failed_edits` the failed ones; `failed_checks` counts failed `check` records
  (test/build/lint) in tasks that changed the file: checks aren't about a file, so this is
  "failed checks while working on it".
* **Period**: the 90 days ending at `to` (UTC date, the day before generation), by task start
  time. A rolling window keeps the numbers about how agents work now. `from`/`to`/`generated`
  are dates; fp prints the age from `generated`.
* **Version**: `version` is an integer. Fields are added within a version, never changed or
  removed (as `--json` elsewhere); a reader ignores unknown fields and refuses a larger
  `version` with a one-line note and carries on without data.
* **Size bound**: at most 500 files, the most `tasks` first (ties by path), and at most 128 KiB
  of JSON; past either, the least-touched files are dropped and `truncated` is true. A file not
  listed is not "never touched". A repository with no activity in the period gets no package.
* What the summary can't carry: per-task line focus (`unfocused_reads`) and per-session records.
  fp with only the summary shows the per-file lines and omits those findings, saying so.

## 5. Delivery: fp fetches the mf package

Options:

| | freshness | box side | cost |
|---|---|---|---|
| **fp fetches the package** | nightly | `fp` runs `mf package download`, caches the file, falls back to nothing | a reach rule for the package path in each zone |
| in the image | image build age (weeks) | none | an image rebuild per night, and every image carries every repo's data |
| a clone step | nightly | a script in the repo or the box's setup | an extra step per box start; the data is not in the repository (nothing is committed) |

Decision: **fp fetches**. It is the only one fresh to the day without rebuilding images, it
keeps the data out of git, and `mf` is already in the image. The package is `fp-activity-REPO`
(one per repository, so a box fetches only its own), version `YYYY-MM-DD` (the generation date),
files `activity.json` and `activity.manifest.json`, uploaded plain, **not** through `scripts/datasets/pin`:
the box image has `tar` but no `zstd`, and the file is at most 128 KiB, so compression buys nothing.
The manifest is `{"package","version","repo","format","bytes","sha256"}`, `bytes` and `sha256`
being `activity.json`'s. (`pin`'s `PACKAGE.tar.zst` layout is for the research datasets.)

In a box, when there is no local DB (`~/.local/share/footprint/footprint.db`, or `$XDG_DATA_HOME`'s)
and the forge is set up, fp does what follows. Set up means that `MF_URL` is set and `origin` is
`$MF_URL/git/R` (`.git` and a trailing `/` optional; scheme and host in any case, port and path as
written, no user name in the URL). R, the repository's name, comes from there. Otherwise fp starts
no `mf` and reads no cached summary; when `MF_URL` and `origin` are both there but don't match, it
says so in one line on stderr (naming the user name as the reason when that is all that differs),
with no user name or password from either (the installed hooks discard stderr). `footprint.toml` has no say in this: a cloned repository's file is somebody else's.

1. reads `$XDG_CACHE_HOME/footprint/activity-REPO.json` when it is under 24 hours old;
2. else, with `mf` on the PATH, lists the versions with `mf --json package list fp-activity-R` (a JSON array, newest first, each
   with `version`, `pinned`, `created` and `files[]` of `name`, `size`, `sha256`: checked against
   `mf --json package list fp-main` on 2026-12-22), takes the newest and
   downloads, as `scripts/datasets/get` does, within 5 s for the whole fetch (`mf` is killed past it):
   `mf package download fp-activity-R VERSION activity.manifest.json -o DIR/activity.manifest.json` and
   `mf package download fp-activity-R VERSION activity.json -o DIR/activity.json` (mf checks the
   download against its sha256); it also checks `bytes` and `sha256` against the manifest and
   writes the cache;
3. on any failure (no mf, no token or forge, a 403 because the zone has no reach, no package, a bad hash, a manifest `format`/`version` it doesn't know, a bigger
   `version`) it does as it does today and says nothing more than one line on stderr in
   `--verbose`.
   Failure is silent (fp-xej.4 prints nothing, not even with `--verbose`) and is remembered for 10
   minutes (`activity-REPO.failed` in the cache), so fp in a hook doesn't ask again on every call.
   `FP_ACTIVITY=off` skips the summary entirely (the A/B control arm); `FP_MF` names another `mf`
   (tests).

fp says the age, in the overview's first line, in `fp plan` and in `fp show` (`agents    from the
activity summary of 2026-12-22 (1 day old, 2026-09-23 to 2026-12-21)`), and in `--json` as
`measured.agent_summary` / `agents`; a summary over 7 days old (or from the future, or of a newer `version`) is not used at all, so fp is as without one. With a local DB the DB
wins and the summary is not read. `--no-agents` leaves it out as it does the DB. Output with no
summary is byte for byte what it is today.

### Decided: one package per repository, in that repository's own store

The operator chose (a). `fp-activity-R` is published to `R`'s package store. No new permission is
needed: the wicket, microforge and footprint dev zones already reach `/api/repos/R/**` with
`/api/repos/R/packages/**` injected (the entries are `GET /api/repos/R/packages/**` in reach and
the matching `Authorization` injection; the operator confirms with `box check` from each zone). A project whose zone lacks them gets no summary and fp
carries on (step 3 above); fp never asks for access itself. fp-xej.4 checks the fetch from one box
each of wicket, microforge and footprint.

Publishing needs an owner token for `R`, so it runs on home1, not in a box.

**Retention (decided).** Versions are published unpinned (never `mf package pin`; this is why
`fp-loop-out` calls `mf package upload` and not `scripts/datasets/pin`, which pins). mf's own
expiry of unpinned versions is a server setting a box can't read, so the job does not rely on it:
after publishing, `fp-loop-out` lists the package (`mf --json package list`, newest first) and
deletes every unpinned version past the newest `FP_LOOP_KEEP` (14) with `mf package delete`
(owner; pinned versions are refused and are not tried). That also gives the same-day rule below a
second use: a failed upload's partial version is deleted at once. Each version is at most
128 KiB plus a manifest, so 14 of them are under 2 MB per repository. Nothing depends on old
versions: fp reads only the newest. If mf later grows keep-last-N per package, the loop in the
script goes; nothing else changes.

**Install on home1** (the operator does it, as root, from a footprint checkout at the merged commit):

```sh
# IN (fp-xej.2): the script, its units, the repositories file and the database directory
getent group fp-loop >/dev/null || groupadd --system fp-loop
install -m 0755 scripts/loop/fp-loop-in /usr/local/bin/
install -m 0644 scripts/loop/fp-loop-in.service scripts/loop/fp-loop-in.timer \
                'scripts/loop/fp-loop-fail@.service' /etc/systemd/system/
install -d -m 0755 /etc/fp-loop && $EDITOR /etc/fp-loop/repos          # NAME REPO PATH per line
install -d -m 2775 -o root -g fp-loop /var/lib/fp-loop                    # the DB: setgid, group fp-loop
fp --version                                                           # fp-main from mf, on root's PATH
systemctl daemon-reload && systemctl enable --now fp-loop-in.timer
systemctl start fp-loop-in.service && journalctl -u fp-loop-in -n 5     # first run now
systemctl list-timers 'fp-loop-*'
# OUT (fp-xej.3): the owner token, the unit's environment, the script and its units
getent passwd fp-loop >/dev/null || useradd --system -g fp-loop -M -s /usr/sbin/nologin fp-loop
install -m 0600 -o fp-loop -g fp-loop /path/to/owner-token /etc/fp-loop/token
printf 'MF_TOKEN_FILE=/etc/fp-loop/token\nMF_URL=https://your-forge.example\n' > /etc/fp-loop/env
chmod 0640 /etc/fp-loop/env && chgrp fp-loop /etc/fp-loop/env       # add MF_CA_FILE=... if the forge needs it
install -m 0755 scripts/loop/fp-loop-out /usr/local/bin/
install -m 0644 scripts/loop/fp-loop-out.service scripts/loop/fp-loop-out.timer /etc/systemd/system/
command -v jq mf fp                                                   # all three on fp-loop's PATH
systemctl daemon-reload && systemctl enable --now fp-loop-out.timer
systemctl start fp-loop-out.service && journalctl -u fp-loop-out -n 5
mf --json -R REPO package list fp-activity-NAME | jq '.[0]'           # the first package
```

The token must have owner rights on every repository in `/etc/fp-loop/repos`. `fp-loop-out.service`
runs as `fp-loop` with `EnvironmentFile=/etc/fp-loop/env` and the timer is `OnCalendar=*-*-* 03:00`
(`Persistent=true`); IN is `User=root` because it reads the run directories, and the token is only
in OUT's environment.

## 6. Measurement plan

Question: does giving agents the summary change what they do?

* **Arms**: per agent (so per session: a session spans many runs and wakes), fixed at the
  agent's first run: arm = hash of that first run's id. Arm A reads the summary; arm B has
  `FP_ACTIVITY=off` in its environment (fp then acts as without a package), set by whoever
  spawns the agent and kept across its wakes. Roughly half each, for a repository that has the
  package. The variable isn't in the transcript, so the analysis recomputes the arm from the
  ledger's `first_run`, written when the session is first mined and **never changed when a
  longer copy replaces the rows**. A session whose runs disagree about the variable (a wake that
  lost the environment) is excluded and counted; fp-xej.2 checks what a wake keeps.
* **Unit**: a task that edited at least one file in the repository (`editing_tasks`, db.rs).
* **Primary outcome**: bytes read per file edited in the task (`read_bytes / files_edited`),
  because the summary says which files are read a lot and edited rarely. **Secondary**: reread
  bytes, failed edits, failed checks per task, turns and tokens per task (`task_activity`), and
  rework: a task's change fixed later (`fp mine waste`) and merge outcomes (`fp mine outcomes`).
* **Exposure check**: an arm-A task counts as exposed only if its session has a `run` of
  `fp` (the program name is recorded). Report intention-to-treat first, exposed-only second.
* **Analysis**: per-repository difference in the median primary outcome with a bootstrap 95%
  interval resampling sessions (tasks in one session aren't independent), then pooled by
  repository. Also a before/after comparison on the same repositories from the pre-loop weeks, as a
  sanity check only (agents and tasks change over time).
* **Stopping**: after 200 editing tasks per arm or 6 weeks. Report the interval whatever it is;
  a null is an acceptable answer and means the summary can stay or go on cost alone.
* **Confounds named in advance**: the summary is built from arm B's sessions too (they are mined
  like any), so it is not "learning" from arm A only; beads differ in difficulty, so assign by run
  and compare within the repository and model (`model` is recorded).
* Report as a research note, with the numbers in a pinned package as the other results are
  (docs/datasets.md).

## 7. The nightly jobs on home1

Two jobs, so a failed publish never loses mined sessions, both systemd timers (`Persistent=true`):

* **IN** runs as **root** (it reads `/var/lib/wicket/runs`) and writes the database.
* **OUT** runs as the forge user **`fp-loop`** (the operator names it), with
  `EnvironmentFile=/etc/fp-loop/env` holding `MF_TOKEN_FILE=/etc/fp-loop/token` (readable by
  that user only, owner rights on every repository listed). It only reads the database.
* The database is an explicit path in both, not `$HOME`: `DB=/var/lib/fp-loop/footprint.db` (IN
  passes `--db "$DB"`; OUT too). The database is in WAL mode, so a reader needs to create `-shm`/`-wal` beside it: the directory
  is `2775 root:fp-loop` (setgid, so new files take the group), IN's service has `Umask=0002`, and
  the files are `0664 root:fp-loop`. OUT opens it read-only through `db::open_read`, writing only
  those two side files.
* A failed run is noticed with `systemctl --failed` and `OnFailure=` on each service, which
  starts `fp-loop-fail@%n.service` (the operator's mail or message command); the timer's
  `Persistent=true` catches up after a reboot, and section 7's same-day rule makes a catch-up
  plus the schedule harmless.

Repositories to summarise are listed in `/etc/fp-loop/repos` as `NAME REPO PATH`, one per line
(`footprint footprint /srv/git/work/footprint`; REPO is the forge repository, which may differ
from NAME). PATH must be a clone on home1 with an `origin` on the forge (it is the `--repo` for
the export, and the box's checkout path `/workspace/NAME` is mapped onto it).

IN, 02:10 (`fp-loop-in.timer`, `OnCalendar=*-*-* 02:10`; on each node that runs boxes, section 1):

```sh
# /usr/local/bin/fp-loop-in
set -eu
DB=/var/lib/fp-loop/footprint.db
RUNS=/var/lib/wicket/runs
maps=$(while read -r name _ path; do printf -- '--map-path /workspace/%s=%s ' "$name" "$path"; done < /etc/fp-loop/repos)
fp mine sessions --harness pi --into-db --db "$DB" --source box $maps "$RUNS"/*/state/pi/sessions
```

This is `scripts/loop/fp-loop-in` (fp-xej.2), which also reads the maps from
`/etc/fp-loop/repos`, takes `FP_LOOP_RUNS`, `FP_LOOP_DB` and `FP_LOOP_REPOS` from the environment
for a test, treats no run directories as fine and drops to `umask 0002` for the database. `--source box` turns the ledger
on (section 2) and drops search patterns (section 3); `--remine` mines every copy again, for a
new fp that reads more. Run files last 3 days, so the job mines every run directory each night:
idempotent, and bounded by what the node keeps. It prints `fp: stored N, unchanged M, older K,
conflicts C, busy B` (busy: a file that changed while it was read, left for the next night); the
unit fails on a non-zero exit, and on exit 3 for a conflict. `--since DAYS` by file mtime is for if
the directory ever gets big.

OUT, 03:00 (`fp-loop-out.timer`, `OnCalendar=*-*-* 03:00`): `scripts/loop/fp-loop-out`
(fp-xej.3) runs `fp activity export --repo PATH --name NAME --db "$DB" --days 90 -o DIR` for each line
of `/etc/fp-loop/repos`, which writes `activity.json` and `activity.manifest.json` (nothing, and
no package, when the repository had no activity in the window), then publishes them:

```sh
mf --json -R "$repo" package list "fp-activity-$name"        # has today's version? then keep it
mf -R "$repo" package upload "fp-activity-$name" "$day" activity.json activity.manifest.json
mf -R "$repo" package delete "fp-activity-$name" "$old"      # each unpinned version past the newest 14
```

`-R "$repo"` puts each package in its own repository's store; the token (`MF_TOKEN_FILE`) needs
owner rights on every repository listed. Versions are left unpinned and pruned by the script
(section 5, retention). **A second run on one day** (a retry, a manual run, a catch-up) finds the
version with `mf --json package list` and keeps the first upload (files never change once
uploaded). A failed export or upload leaves the others to run and exits 1, so the unit fails (see
above); a failed upload's partial version is deleted. The previous night's package is still the
newest, and fp says how old it is.

`fp activity export` (src/activity.rs) reads `footprint.db` read-only and writes section 4's
file: the tasks that began in the window, counts per file of the repository's current tree
(`git ls-tree HEAD`), the files with most tasks first, cut to 500 files and 128 KiB. The test
`tests/g3/activity_export.rs` checks that the file has exactly the allowlisted keys and none of the
session's contents, arguments, patterns, errors or ids, and that it covers the stated period.
