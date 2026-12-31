# The inbox

[Plannotator](https://github.com/backnotprop/plannotator)'s Inbox (MIT or Apache-2.0), unchanged, as a wicket program
on home1: coordinators and the portfolio manager ask the operator there, and the answers wake them.

- Address: <https://inbox.w.prol.etari.at>, behind the edge's Pocket ID sign-in.
- Data: files on the kept volume `inbox-data` of zone `inbox`.
- It reaches nothing outside: no phone relay, update check, usage ping or share link (`program/start.sh`).
- Approvals are not here: they stay in wicket, with the passkey.

Plannotator's Inbox is made for one computer: it listens on loopback and has no sign-in of its own that we could use.
`program/front.mjs` stands before it:

| Who | How they get in |
|---|---|
| a person | the edge signs them in and adds the edge key (vault secret `inbox-edge`); without it the inbox answers 401, also from the LAN |
| an agent | `POST /agent/call` with the identity wicket signs (`caller: true`). Only those named in `program/config.json`. The first call pairs the agent as one of Plannotator's "cloud agents" |
| an answer | the Inbox calls the agent's wake address, which is `front.mjs` on loopback; it sends a wicket message, and that wakes the agent. The agent's `accept_from` must name `z/inbox/a/inbox` |

| File | What |
|---|---|
| `../../manifests/inbox.yaml`, `program/` | the manifest, and what runs in the box |
| `test.mjs` | `node --test test.mjs`: who gets in and who doesn't; CI runs it |
| `inbox-wicket.service` | the user unit that keeps it running |
| `backup.sh`, `inbox-backup.service`, `.timer` | nightly into mf's package `inbox-backup`; how to restore is in the script |
| `edge/inbox.caddy` | the name on the web server at the edge: `/etc/caddy/sites.d/` |

## Install or update

    d=~/.local/share/oval/inbox; mkdir -p $d && cp -r deploy/programs/inbox/. deploy/manifests/inbox.yaml $d/ && cd $d
    sudo docker build --build-arg BASE=wicket/claude-code:<build> -t oval/inbox:0.29.64 .
    cp inbox-wicket.service inbox-backup.* ~/.config/systemd/user/ && systemctl --user daemon-reload
    systemctl --user enable --now inbox-wicket inbox-backup.timer   # restart inbox-wicket after an update

Before the first start: the vault secrets `inbox-edge` (random; the same value at the edge in
`/etc/caddy/secrets/inbox-edge`, root and caddy only, as the line `header_up X-Inbox-Edge "<value>"`)
and `inbox-agents` (random, bound to `inbox.w.prol.etari.at`; wicket's `inject` wants a secret beside `caller`, and
nothing reads it). The first start asks for the public name `inbox`: approve it in the console. The approval lasts 30 days:
`sudo wicket names renew <id>` before it ends. wicket gives it a host port (20006 on home1), which the edge reaches through
the reverse tunnel (`127.0.0.1:20005` there; it needs a `permitlisten` for the tunnel's user first).

At the edge **restart** Caddy after a change, don't reload it: its version 2.6.2 crashes on a reload while streams are
open (31 Dec 2026). `caddy validate` first.

 A new release: the
version and digest in `Dockerfile`, the tag in the manifest, after a backup.

## Agents

The agent image has the `inbox` command and its skill (`skills/inbox`); the coordinator template and the portfolio
manager's manifest give the reach.
