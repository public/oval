# oval

The coordinators' agent image and manifests.

- `images/agent`: one image with Claude Code and pi (pi-acp, pi-mcp-adapter, the Claude Agent
  SDK), copied from wicket's `images/claude-code` at 1099859d8.
  Build it with `wicket image --dir images/agent --tag <tag>`: wicket adds its in-box
  forwarder's source to the build.
- `fp` (footprint) is installed in the image from footprint's `fp-main` package on mf, at the
  version the Dockerfile pins. Run `scripts/fetch-fp.sh` before building (it needs a token that
  reads footprint, `MF_URL` and `MF_CA_FILE`); the build can't reach mf itself.
- `images/agent/skills`: the role skills, `coordinator`, `developer` and `reviewer` (a stopgap), baked into the image at
  `/opt/oval/skills/<role>/SKILL.md`. A role's task tells it to read its skill. Project
  specifics (repo, zone, Beads) stay in the manifest's task and the repo's own skills. The
  reviewer is to become an mf feature (docs/roles.md).
- `manifests`: the wicket, microforge and footprint coordinators' manifests. They name vault
  secrets, never their values. A running coordinator uses the copy wicket stored at its last
  fresh `wicket run`: after editing one here, `wicket stop` it and run it again.
