#!/usr/bin/env bash
# build-image.sh TAG: build oval's image in one go, as oval/dev:TAG.
#
#   1. images/agent (Claude Code, pi, fp, the in-box forwarder and the role skills) with
#      `wicket image`, as oval/agent:TAG;
#   2. images/dev on top of it (Rust, cargo-nextest, bd, mf, git-lfs), as oval/dev:TAG;
#   3. a check that the result has everything a coordinator and its developers use.
#
# Run on the host whose Docker wicket uses, as root (sudo): `wicket image` needs it.
# Needs: images/agent/fp (scripts/fetch-fp.sh fetches it), an `mf` binary matching
# images/dev's MF_SHA256 (--mf FILE, default the one on PATH), and the Beads server's CA
# (--ca FILE, default ~/.config/beads/tls/ca.pem of the user running sudo).
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
mf=$(command -v mf || true)
ca=$(getent passwd "${SUDO_USER:-$USER}" | cut -d: -f6)/.config/beads/tls/ca.pem
tag=
while [ $# -gt 0 ]; do
  case "$1" in
    --mf) mf=$2; shift ;;
    --ca) ca=$2; shift ;;
    -h|--help) sed -n '2,/^set -e/p' "$0" | sed '$d; s/^# \{0,1\}//'; exit 0 ;;
    -*) echo "unknown option $1" >&2; exit 2 ;;
    *) tag=$1 ;;
  esac
  shift
done
[ -n "$tag" ] || { echo "usage: deploy/scripts/build-image.sh [--mf FILE] [--ca FILE] TAG" >&2; exit 2; }
[ -x "$here/images/agent/fp" ] || { echo "build-image: no images/agent/fp; run deploy/scripts/fetch-fp.sh first" >&2; exit 1; }
[ -n "$mf" ] && [ -f "$mf" ] || { echo "build-image: no mf binary (--mf FILE)" >&2; exit 1; }
grep -q "BEGIN CERTIFICATE" "$ca" && ! grep -q "PRIVATE KEY" "$ca" || { echo "build-image: $ca isn't a PEM certificate" >&2; exit 1; }
want=$(sed -n 's/^ARG MF_SHA256=//p' "$here/images/dev/Dockerfile")
echo "$want  $mf" | sha256sum -c --quiet || { echo "build-image: $mf isn't the mf images/dev pins (MF_SHA256)" >&2; exit 1; }

# The skills live at the top of the repository: the image's build context gets a copy (not in git).
rm -rf "$here/images/agent/skills"
cp -r "$here/../skills" "$here/images/agent/skills"
wicket image --dir "$here/images/agent" --tag "oval/agent:$tag"
rm -rf "$here/images/agent/skills"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp "$here/images/dev/Dockerfile" "$work/"
install -m 0755 "$mf" "$work/mf"
install -m 0755 "$here/images/dev/artifact/artifact" "$work/artifact"
install -m 0755 "$here/images/dev/inbox/inbox" "$work/inbox"
mkdir "$work/ca"
cp "$ca" "$work/ca/beads-ca.crt"
docker build --network host --build-arg "BASE=oval/agent:$tag" -t "oval/dev:$tag" "$work" >&2

docker run --rm --entrypoint sh "oval/dev:$tag" -c '
  set -e
  for t in claude pi fp bd mf cargo cargo-nextest wicket-fwd wicket-sftp-server git-lfs chromium artifact inbox; do command -v "$t" >/dev/null || { echo "missing $t" >&2; exit 1; }; done
  export NODE_PATH=$(npm root -g)
  node -e "require(\"playwright\").chromium.launch().then(async b=>{const p=await b.newPage();await p.setContent(\"<p>ok</p>\");if(await p.innerText(\"p\")!==\"ok\")throw 1;await b.close()}).catch(e=>{console.error(\"the browser does not start\",e);process.exit(1)})"
  artifact --help >/dev/null
  for s in coordinator developer reviewer ops lanes classify diagnose artifacts; do [ -f /opt/oval/skills/$s/SKILL.md ] || { echo "missing skill $s" >&2; exit 1; }; done'
echo "built oval/dev:$tag ($(docker image inspect --format '{{.Id}}' "oval/dev:$tag"))"
