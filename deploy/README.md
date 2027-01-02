# Deploy

What runs on our installation, and how it gets there. It is real configuration, with our addresses in it: read it as an
example, put in your own.

| Folder | What |
|---|---|
| [`manifests`](manifests/README.md) | the wicket manifests: one template for every project's coordinator, the ops agent, the artifact server |
| `images` | the agents' image: `agent` (Claude Code and pi, with `skills/` copied in) and `dev` on top of it (Rust, bd, mf, Chromium) |
| [`programs`](programs/artifacts/README.md) | programs we run beside the agents: the artifact server and the [inbox](programs/inbox/README.md) |
| `triggers` | the messages wicket sends agents on a schedule, one file each. After a change here is merged: `wicket trigger rm NAME`, then `wicket trigger create --lasts forever --file FILE` |
| `scripts` | building the image, forge access for a new project, comparing what runs with these files |
| [`footprint`](footprint/README.md) | how [footprint](https://github.com/public/footprint) is run here |

## The image

    deploy/scripts/fetch-fp.sh                 # footprint's fp, at the version images/agent/Dockerfile pins
    sudo deploy/scripts/build-image.sh <tag>   # oval/dev:<tag>, checked to have every tool and skill

Tag it with the commit (`git rev-parse --short=12 HEAD`). Manifests use `oval/dev:<tag>`, never `oval/agent:<tag>` alone,
which lacks bd and Rust. `fetch-fp.sh` needs a token that reads footprint, `MF_URL` and `MF_CA_FILE`; the build itself
can't reach mf. `images/agent` was copied from wicket's `images/claude-code` at 1099859d8.

Every change to this repository's main waits for the owner's passkey (`.mf/policy.toml`).
