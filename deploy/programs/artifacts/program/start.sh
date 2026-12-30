#!/bin/bash
# The artifact server in a wicket box (Alex, 26 Dec 2026). Data is on the kept volume; people sign in
# through Pocket ID; the web server at OVH ends TLS and passes both names on to this port.
set -euo pipefail
export ARTIFACT_SERVER_ORIGIN=https://artifacts.w.prol.etari.at
export ARTIFACT_SERVER_CONTENT_DOMAIN=publicdev.duckdns.org
export ARTIFACT_SERVER_OIDC_ISSUER=https://id.prol.etari.at
export ARTIFACT_SERVER_OIDC_CLIENT_ID=b1a1a8bf-fe78-421c-a74b-d33ac58ff15f
export ARTIFACT_SERVER_SESSION_LIFETIME_HOURS=720
export NODE_ENV=production NODE_USE_ENV_PROXY=1 HOME=/tmp TMPDIR=/tmp
data=/volumes/artifacts/data; app="/opt/artifact-server/node /opt/artifact-server/dist/cli/main.js"
if [ ! -d "$data" ]; then
  # Only the first start: whoever signs in first with this address becomes the administrator.
  [ -s admin-email ] || { echo "put the administrator's email into admin-email beside start.sh for the first start"; exit 1; }
  first=$(cat admin-email); (cd /opt/artifact-server && $app init --admin-email "$first" --data "$data")
fi
curl -sS --noproxy '*' -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' http://wicket.internal:8081/mcp \
  --data '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"request_name","arguments":{"name":"artifacts","port":8787,"kind":"public","scope":"standing","reason":"The artifact server: pages from agents, behind Pocket ID at artifacts.w.prol.etari.at"}}}' | head -c 1500; echo
cd /opt/artifact-server
exec $app start-compact --data "$data" --host 0.0.0.0 --port 8787
