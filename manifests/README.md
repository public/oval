# Coordinator manifests

`coordinator.yaml` is a wicket manifest template: one coordinator, with each project's specifics
as parameters. The role itself, how a coordinator works, is the image's skill
(`images/agent/skills/coordinator`).

To run one, put the template in a manifests root wicket reads (the installation's `manifests`
directory), then render and run it with that project's values. wicket saves the result as an
ordinary manifest, and `wicket manifest instances` says which saved coordinators no longer match
the template. After changing the template, run each one again with the same values.

Every coordinator is placed on a node labelled `lan=true`: boxes on ovh can't resolve
`home1.local` (wk-8lzkn). That stays until developers can reach the forge and Beads over wicket
links from any node (wk-7h9ki, wk-ns99b).

## wicket

```sh
wicket run --template coordinator \
  --set project=wicket \
  --set about=wicket \
  --set read='AGENTS.md and .claude/skills/wicket-dev-coordinate/SKILL.md' \
  --set beads_port=8090 \
  --set beads_project_id=b689692d-9757-43c3-abdb-f9d6e62cd2db \
  --set dev_secret=forge-dev-wicket \
  --set reviewer_secret=forge-reviewer-wicket \
  --set target_volume=target-agents
```

## microforge

```sh
wicket run --template coordinator \
  --set project=microforge \
  --set about='microforge (mf), the forge' \
  --set read='README.md, DESIGN.md, .mf/prime.md and skills/microforge/SKILL.md' \
  --set beads_port=8091 \
  --set beads_project_id=2fbfcc19-ee1b-4f88-90de-87ed907c0e8d \
  --set dev_secret=mf-dev \
  --set reviewer_secret=forge-mf-reviewer \
  --set target_volume=target-microforge
```

## footprint

```sh
wicket run --template coordinator \
  --set project=footprint \
  --set about='footprint (fp), a Rust tool that measures how much context agents need to work on a codebase' \
  --set read='README.md and docs/ (footprint has no AGENTS.md or dev skills yet: its developers follow the README and the microforge skill)' \
  --set beads_port=8093 \
  --set beads_project_id=210c784a-b474-49a5-be3b-075ceaf02c27 \
  --set dev_secret=forge-footprint-dev \
  --set reviewer_secret=forge-reviewer-footprint \
  --set target_volume=target-footprint
```
