#!/bin/sh
# Downloads the fp (footprint) binary the agent image installs into images/agent/fp, from
# footprint's fp-main package on mf, at the version the Dockerfile pins (FP_VERSION), checked
# against its sha256 (FP_SHA256). Run it before `wicket image --dir images/agent`: the image's
# build can't reach mf itself. Needs a token that reads footprint in MF_TOKEN_FILE, MF_URL
# (https://home1.local:20000) and MF_CA_FILE.
set -eu
cd "$(dirname "$0")/../images/agent"
v=$(sed -n 's/^ARG FP_VERSION=//p' Dockerfile)
sum=$(sed -n 's/^ARG FP_SHA256=//p' Dockerfile)
mf -R footprint package download fp-main "$v" fp -o fp.part >/dev/null
echo "$sum  fp.part" | sha256sum -c --quiet
mv fp.part fp
chmod 0755 fp
echo "fp $v"
