# oval

oval is how one person runs several software projects with coding agents. Each project has a
**coordinator** agent. It plans the work with the person, orders the issues, and starts a **developer**
agent for each stream of work. Developers write the code and get it reviewed and merged. This repository
holds what these agents are made of: the image they run in, the instructions for each role, and the
manifests that start them.

It is the real setup of one installation, published to read and borrow from, not a product. It needs
[wicket](https://github.com/public/wicket), the sandbox the agents run in, which isn't public yet, and
[microforge](https://github.com/public/microforge), the git forge. Names such as `home1.local` and the
author's address in the coordinator template are ours: put in your own.

The parts most useful elsewhere are the role instructions in `images/agent/skills`, above all the
[coordinator's](images/agent/skills/coordinator/SKILL.md) rules for ordering work by value, urgency and size.

## What is here

- `images/agent`: one image with Claude Code and pi (pi-acp, pi-mcp-adapter, the Claude Agent
  SDK, and pi-advisor-flow's `ask_advisor` tool configured with Opus as its advisor), copied from
  wicket's `images/claude-code` at 1099859d8.
  `images/dev` adds the developers' tools on top (Rust, cargo-nextest, bd, mf, git-lfs, and Chromium with Playwright).
  Build both in one go with `sudo scripts/build-image.sh <tag>`, which gives `oval/dev:<tag>` and
  checks it has every tool and skill; tag it with the commit (`git rev-parse --short=12 HEAD`).
  Manifests use `oval/dev:<tag>`; never `oval/agent:<tag>` alone, which lacks bd and Rust.
- `fp` (footprint) is installed in the image from footprint's `fp-main` package on mf, at the
  version the Dockerfile pins. Run `scripts/fetch-fp.sh` before building (it needs a token that
  reads footprint, `MF_URL` and `MF_CA_FILE`); the build can't reach mf itself.
- `footprint`: how [footprint](https://github.com/public/footprint) is run here: its data loop, datasets and notes on our setup.
- `images/agent/skills`: the role skills, `coordinator`, `developer`, `reviewer` (a stopgap) and `ops`, and `lanes` (the coordinator's lane planning, with `lane-audit`), baked into the image at
  `/opt/oval/skills/<role>/SKILL.md`. A role's task tells it to read its skill. Project
  specifics (repo, zone, Beads) stay in the manifest's task and the repo's own skills. The
  reviewer is to become an mf feature (docs/roles.md).
- `manifests`: `coordinator.yaml`, one wicket manifest template for every project's
  coordinator, and in its README each project's values and the command that runs it.

## Licence

MIT, see [LICENSE](LICENSE). The image installs other projects' packages under their own licences.
