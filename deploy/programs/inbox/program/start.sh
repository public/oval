#!/bin/bash
# Plannotator Inbox in a wicket box, behind front.mjs. Data is on the kept volume. It reaches nothing outside.
set -euo pipefail
export PLANNOTATOR_DATA_DIR=/volumes/inbox/data HOME=/tmp/home TMPDIR=/tmp
export PLANNOTATOR_INBOX_PUBLIC_URL=https://inbox.w.prol.etari.at/ PLANNOTATOR_MACHINE_NAME=oval
# Nothing outside is called: no usage pings, update checks, phone relay, launch switch, icon sets or share links.
export DO_NOT_TRACK=1 NO_ANON_PING=1 PLANNOTATOR_UPDATE_CHECK=0 PLANNOTATOR_AUTO_UPDATE=0 PLANNOTATOR_LAUNCH_URL=off \
  PLANNOTATOR_ICON_SETS_URL=off PLANNOTATOR_SHARE=disabled PLANNOTATOR_JINA=0 PLANNOTATOR_AI=disabled \
  PLANNOTATOR_RELAY_URL=http://127.0.0.1:9
mkdir -p "$PLANNOTATOR_DATA_DIR" "$HOME"; chmod 700 "$PLANNOTATOR_DATA_DIR"
curl -sS --noproxy '*' -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' http://wicket.internal:8081/mcp \
  --data '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"request_name","arguments":{"name":"inbox","port":8787,"kind":"public","scope":"standing","reason":"Plannotator Inbox: questions from the coordinators to the operator, behind Pocket ID at inbox.w.prol.etari.at"}}}' | head -c 1500; echo
exec env NO_PROXY='*' no_proxy='*' node front.mjs
