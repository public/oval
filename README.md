# oval

The coordinators' agent image and manifests.

- `images/agent`: one image with Claude Code and pi (pi-acp, pi-mcp-adapter, the Claude Agent
  SDK, and pi-advisor-flow's `ask_advisor` tool configured with Opus as its advisor), copied from
  wicket's `images/claude-code` at 1099859d8.
  `images/dev` adds the developers' tools on top (Rust, cargo-nextest, bd, mf, git-lfs).
  Build both in one go with `sudo scripts/build-image.sh <tag>`, which gives `oval/dev:<tag>` and
  checks it has every tool and skill; tag it with the commit (`git rev-parse --short=12 HEAD`).
  Manifests use `oval/dev:<tag>`; never `oval/agent:<tag>` alone, which lacks bd and Rust.
- `fp` (footprint) is installed in the image from footprint's `fp-main` package on mf, at the
  version the Dockerfile pins. Run `scripts/fetch-fp.sh` before building (it needs a token that
  reads footprint, `MF_URL` and `MF_CA_FILE`); the build can't reach mf itself.
- `images/agent/skills`: the role skills, `coordinator`, `developer`, `reviewer` (a stopgap) and `ops`, and `lanes` (the coordinator's lane planning, with `lane-audit`), baked into the image at
  `/opt/oval/skills/<role>/SKILL.md`. A role's task tells it to read its skill. Project
  specifics (repo, zone, Beads) stay in the manifest's task and the repo's own skills. The
  reviewer is to become an mf feature (docs/roles.md).
- `manifests`: `coordinator.yaml`, one wicket manifest template for every project's
  coordinator, and in its README each project's values and the command that runs it.
