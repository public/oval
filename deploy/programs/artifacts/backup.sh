#!/usr/bin/env bash
# backup.sh: the artifact server's data as one archive, into mf's package `artifacts-backup` of the
# repository oval, whose own backup leaves the machine. Nightly by artifacts-backup.timer. Keeps the
# newest 14.
#
# The database is copied by SQLite's own backup while the server runs; the files beside it never change.
# Left out: sign-ins, unfinished uploads and the local API key, so any mf token may read the archive.
# After a restore people sign in again; the server makes a new local key.
#
# Restore: stop artifacts-wicket, unpack the archive over the empty volume as the owner its files had,
# start it again.
set -euo pipefail
: "${MF_URL:?}" "${MF_TOKEN_FILE:?}"
mf=${MF:-mf} keep=${KEEP:-14} name=artifacts-backup
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
run=$(sg wicket-operators -c 'timeout 30 wicket top --once --json' | python3 -c '
import json,sys
r=[x["run"] for x in json.load(sys.stdin)["runs"] if x.get("zone")=="artifacts" and x.get("status")=="running"]
print(r[0] if len(r)==1 else "")')
[ -n "$run" ] || { echo "backup: not exactly one artifact server is running" >&2; exit 1; }
cat > "$work/copy.py" <<'P'
import os, shutil, sqlite3, sys, tarfile, tempfile
src = "/volumes/artifacts/data"
t = tempfile.mkdtemp()
try:
    a = sqlite3.connect(f"file:{src}/artifact-server.db?mode=ro", uri=True)
    b = sqlite3.connect(t + "/artifact-server.db"); a.backup(b); a.close()
    b.execute("PRAGMA foreign_keys=OFF")
    for x in ("application_sessions", "content_sessions", "content_bootstraps", "login_attempts", "staged_upload_files", "staged_uploads"):
        b.execute(f"DELETE FROM {x}")
    b.commit(); b.execute("PRAGMA journal_mode=DELETE"); b.execute("VACUUM")
    ok = b.execute("PRAGMA integrity_check").fetchone()[0]; b.close()
    if ok != "ok": sys.exit("backup: the copied database is damaged: " + ok)
    with tarfile.open(fileobj=sys.stdout.buffer, mode="w|gz") as z:
        z.add(t + "/artifact-server.db", "data/artifact-server.db")
        for n in ("installation.json", "blobs"): z.add(f"{src}/{n}", f"data/{n}")
finally:
    shutil.rmtree(t)
P
v=$(date -u +%Y%m%dT%H%M%SZ); f=$work/artifacts-$v.tar.gz
sg wicket-operators -c "wicket exec -T $run -- python3 -c \"\$(cat $work/copy.py)\"" > "$f"
[ "$(tar -tzf "$f" | grep -cx 'data/artifact-server.db')" = 1 ] || { echo "backup: the archive has no database" >&2; exit 1; }
"$mf" package upload -R oval "$name" "$v" "$f"
"$mf" package list -R oval "$name" --json | python3 -c '
import json,sys
v=sorted((x["version"] for x in json.load(sys.stdin)), reverse=True); print("\n".join(v[int(sys.argv[1]):]))' "$keep" |
  while read -r old; do [ -z "$old" ] || "$mf" package delete -R oval "$name" "$old"; done
echo "backup: $v, $(stat -c %s "$f") bytes"
