#!/usr/bin/env bash
# backup.sh: the inbox's data as one archive, into mf's package `inbox-backup` of the repository oval, whose own
# backup leaves the machine. Nightly by inbox-backup.timer. Keeps the newest 14.
#
# Left out: the agents' pairings and keys, so any mf token may read the archive. After a restore each agent
# is paired again at its first call.
#
# Restore: stop inbox-wicket, unpack the archive over the empty volume as the owner its files had, start it again.
set -euo pipefail
: "${MF_URL:?}" "${MF_TOKEN_FILE:?}"
mf=${MF:-mf} keep=${KEEP:-14} name=inbox-backup
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
run=$(sg wicket-operators -c 'timeout 30 wicket top --once --json' | python3 -c '
import json,sys
r=[x["run"] for x in json.load(sys.stdin)["runs"] if x.get("zone")=="inbox" and x.get("status")=="running"]
print(r[0] if len(r)==1 else "")')
[ -n "$run" ] || { echo "backup: not exactly one inbox is running" >&2; exit 1; }
v=$(date -u +%Y%m%dT%H%M%SZ); f=$work/inbox-$v.tar.gz
# Its files are lines added at the end: a line written while tar reads is in the next archive (tar then says 1).
sg wicket-operators -c "wicket exec -T $run -- sh -c 'cd /volumes/inbox && tar -czf - --warning=no-file-changed --exclude=pairings.json --exclude=inbox.json --exclude=cloud-agents.json --exclude=devices.jsonl --exclude=device-secrets --exclude=relay.json --exclude=inbox.log --exclude=secrets --exclude=secrets.json --exclude=machines.json --exclude=tls data || [ \$? = 1 ]'" > "$f"
# The list goes to a file first: grep -q stops at its first match, and with pipefail tar's broken pipe then counts as a failure.
tar -tzf "$f" > "$work/list"
grep -q '^data/inbox/projects/' "$work/list" || { echo "backup: the archive has no threads" >&2; exit 1; }
if grep -E '(pairings|cloud-agents|inbox)\.json$|device' "$work/list"; then echo "backup: the archive holds keys: not uploaded" >&2; exit 1; fi
"$mf" package upload -R oval "$name" "$v" "$f"
"$mf" package list -R oval "$name" --json | python3 -c '
import json,sys
v=sorted((x["version"] for x in json.load(sys.stdin)), reverse=True); print("\n".join(v[int(sys.argv[1]):]))' "$keep" |
  while read -r old; do [ -z "$old" ] || "$mf" package delete -R oval "$name" "$old"; done
echo "backup: $v, $(stat -c %s "$f") bytes"
