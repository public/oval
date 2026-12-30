#!/usr/bin/env bash
# forge-access.sh PROJECT DEV_SECRET REVIEWER_SECRET: give a project's agents their access to mf.
#
# Makes two mf tokens and stores each in wicket's vault, bound to mf's host name only:
#   <project>-dev       pushes agent/* on the project, runs CI, asks for review; never approves,
#                       queues or merges (--no-merge)
#   <project>-reviewer  also approves, queues and merges on the project
# Both read every repository, as every project's agents do, and write to no other.
#
# DEV_SECRET and REVIEWER_SECRET are the manifest template's dev_secret and reviewer_secret.
# Both tokens are tested before the vault is touched. A second run replaces them; the old ones
# stay valid until you revoke them (mf token list, mf token revoke), as the way back.
#
# Needs: MF_URL, MF_CA_FILE and MF_TOKEN_FILE (an owner's token), `mf` (or MF), curl, git, and
# sudo for `wicket secret set`. EXPIRES (default 90d) is how long the tokens last.
set -euo pipefail
[ $# = 3 ] || { sed -n '2,/^set -e/p' "$0" | sed '$d; s/^# \{0,1\}//' >&2; exit 2; }
project=$1 dev_secret=$2 reviewer_secret=$3
mf=${MF:-mf} expires=${EXPIRES:-90d}
: "${MF_URL:?}" "${MF_CA_FILE:?}" "${MF_TOKEN_FILE:?}"
host=${MF_URL#*://} host=${host%%[:/]*}
umask 077
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT

owner() { # curl with the owner's token, which stays off the command line
  printf 'header = "Authorization: Bearer %s"\n' "$(tr -d '\n' <"$MF_TOKEN_FILE")" |
    curl -sSf --cacert "$MF_CA_FILE" -K - "$@"
}

repos=$(owner "$MF_URL/api/repos" |
  python3 -c 'import json,sys; d=json.load(sys.stdin); d=d if isinstance(d,list) else d["repos"]; print(*[r["name"] if isinstance(r,dict) else r for r in d])')
case " $repos " in *" $project "*) ;; *) echo "mf has no repository $project (it has: $repos)" >&2; exit 1 ;; esac

mint() { # NAME ROLE [token options]: the token, and its grants on the project and on every repo
  local name=$1 role=$2; shift 2
  "$mf" token add --agent "$name" --repos "$project" --read-repos '*' --push 'agent/*' \
    --expires "$expires" "$@" >"$work/$name"
  # A grant on every repo needs the bare * in the path: `mf grant add -R '*'` stores %2A.
  owner -g -o /dev/null -H 'content-type: application/json' -d "{\"principal\":\"$name\",\"role\":\"read\"}" \
    "$MF_URL/api/repos/*/grants"
  "$mf" grant add -R "$project" "$name" "$role" --push 'agent/*'
}

fetches() { # NAME REPO
  git -c http.sslCAInfo="$MF_CA_FILE" -c credential.helper= \
    -c credential.helper="!$mf git-credential --token-file $work/$1" \
    ls-remote -q "$MF_URL/git/$2.git" >/dev/null 2>&1
}

check() { # NAME: it fetches every repo, and writes to none but the project
  local name=$1 repo out
  for repo in $repos; do
    fetches "$name" "$repo" || { echo "$name can't fetch $repo; the vault is unchanged" >&2; exit 1; }
    [ "$repo" = "$project" ] && continue
    out=$(MF_TOKEN_FILE=$work/$name "$mf" review approve -R "$repo" agent/no-such-branch 2>&1) || true
    case $out in *"HTTP 403"*) ;; *) echo "$name isn't refused on $repo: $out" >&2; exit 1 ;; esac
  done
}

mint "$project-dev" write --no-merge
mint "$project-reviewer" maintain
check "$project-dev"
check "$project-reviewer"
out=$(MF_TOKEN_FILE=$work/$project-dev "$mf" review approve -R "$project" agent/no-such-branch 2>&1) || true
case $out in *"HTTP 403"*) ;; *) echo "$project-dev may approve on $project: $out" >&2; exit 1 ;; esac

tr -d '\n' <"$work/$project-dev" | sudo wicket secret set --hosts "$host" "$dev_secret"
tr -d '\n' <"$work/$project-reviewer" | sudo wicket secret set --hosts "$host" "$reviewer_secret"
echo "$project: both tokens work and are in the vault"
