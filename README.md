# oval

The coordinators' agent image and manifests.

- `images/agent`: one image with Claude Code and pi (pi-acp, pi-mcp-adapter, the Claude Agent
  SDK), copied from wicket's `images/claude-code` at 1099859d8.
  Build it with `wicket image --dir images/agent --tag <tag>`: wicket adds its in-box
  forwarder's source to the build.
