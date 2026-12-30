# The artifact server

[artifact-server](https://github.com/plannotator/artifact-server) (MIT or Apache-2.0), unchanged, as a
wicket program on home1: agents upload pages and pictures, people open them, comment, and the agents
read the comments.

- App: <https://artifacts.w.prol.etari.at>, sign-in through Pocket ID (a public client with PKCE, so
  there is no secret).
- Uploaded pages: `*.publicdev.duckdns.org`, one host for each version. They run agents' code, so they
  must not share a site with anything of ours; the server refuses to start otherwise.
- Data: SQLite and files on the kept volume `artifacts-data` of zone `artifacts`. One process only.

| File | What |
|---|---|
| `../../manifests/artifacts.yaml`, `program/start.sh` | the manifest, and what runs in the box |
| `Dockerfile` | the release image's app and node on wicket's agent image, which brings the box's entry, proxy and certificates |
| `artifacts-wicket.service` | the user unit that keeps it running, as `beads-wicket` does |
| `backup.sh`, `artifacts-backup.service`, `.timer` | nightly: the data as one archive in mf's package `artifacts-backup`, the newest 14; how to restore is in the script |
| `edge/artifacts.caddy` | both names on the web server at the edge: `/etc/caddy/sites.d/` |
| `edge/artifacts-cert` | the wildcard certificate by DNS at DuckDNS (lego), daily by a timer: `/usr/local/sbin/` |
| `edge/duckdns-token` | stores the DuckDNS token there: asks without showing it, checks it, root only |

## Install or update

    d=~/.local/share/oval/artifacts; mkdir -p $d && cp -r deploy/programs/artifacts/. deploy/manifests/artifacts.yaml $d/ && cd $d
    sudo docker build --build-arg BASE=wicket/claude-code:<build> -t oval/artifacts:0.2.0 .
    echo you@example.com > program/admin-email     # only before the first start
    cp artifacts-wicket.service ~/.config/systemd/user/ && systemctl --user daemon-reload
    systemctl --user enable --now artifacts-wicket # restart it after an update
    cp artifacts-backup.* ~/.config/systemd/user/ && systemctl --user enable --now artifacts-backup.timer

The first start asks for the public name `artifacts` (approve it in the console). wicket gives it a host
port; the edge reaches that port through the reverse tunnel (`127.0.0.1:20004` there). A new release:
change the digest in `Dockerfile` and the tag in `manifests/artifacts.yaml`, after a backup, since upstream doesn't
promise that a database goes back to an older release.

## Agents

The agent image has the `artifact` command and its skill (`skills/artifacts`); the
coordinator template gives coordinators, developers and reviewers the reach. They hold no key: wicket
puts the server's API key (vault secret `artifacts-agents`, bound to this host alone) on their requests.
They may upload, read, comment and reply, not delete, share or close a comment.
