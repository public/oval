# Manifests

| File | What |
|---|---|
| `coordinator.yaml` | a template: one coordinator for each project, below |
| `portfolio-manager.yaml` | the portfolio manager, one for the installation |
| `ops.yaml` | the ops agent, one for the installation; not running yet |
| `artifacts.yaml` | the artifact server; installed as [programs/artifacts](../programs/artifacts/README.md) says |
| `inbox.yaml` | the operator's inbox; installed as [programs/inbox](../programs/inbox/README.md) says |

## Models and keys

They are set in the manifests only (`agent.models`, `zone.llm.models`, `zone.llm.keys`), the same for
every project:

- Coordinators and the portfolio manager: Opus, then GPT-6.2 Sol, and DeepSeek on Vercel's Token Pass when both are used up.
- The advisor every agent can ask: GPT-6.3 Astra, then Opus.
- Developers, by the bead's tier (`tier:1` to `tier:3`, from the classify skill), in this order
  (`deploy/scripts/check-tiers.py` checks in CI that the zone allows them):
  - T1: DeepSeek on OpenCode Go, then on Vercel's Token Pass, GPT-6.1 Terra, Sonnet.
  - T2: Sonnet, GPT-6.2 Sol.
  - T3: Opus, GPT-6.3 Astra.
- Reviewers: Sonnet, then GPT-6.2 Sol.
- Claude calls use the vault secret `claude-second`; the GPT models use `chatgpt`, the
  operator's own ChatGPT plan, signed in with `wicket secret login chatgpt --chatgpt`; Vercel's calls use
  `vercel-token-pass`, a key limited to that monthly plan. No key billed for
  each call is on a list (Alex, 29 Dec 2026): when all are used up, agents wait.

A changed key list reaches a running box at once with `wicket manifest apply`; changed models count from
its next wake.

## Coordinators

`coordinator.yaml` is a wicket manifest template: one coordinator, with each project's specifics
as parameters. The role itself, how a coordinator works, is the image's skill
(`skills/coordinator`, at the top of this repository).

To run one, put the template in a manifests root wicket reads (the installation's `manifests`
directory), then render and run it with that project's values. wicket saves the result as an
ordinary manifest, and `wicket manifest instances` says which saved coordinators no longer match
the template. After changing the template, run each one again with the same values.

Never edit a rendered manifest by hand. A change to one coordinator is a change to the template,
so it reaches all of them; only the values below differ between projects.

Every coordinator is placed on a node labelled `lan=true`: boxes on ovh can't resolve
`home1.local` (wk-8lzkn). That stays until developers can reach the forge and Beads over wicket
links from any node (wk-7h9ki, wk-ns99b).

### wicket

```sh
wicket run --template coordinator \
  --set project=wicket \
  --set about=wicket \
  --set read='AGENTS.md' \
  --set beads_port=8090 \
  --set beads_project_id=b689692d-9757-43c3-abdb-f9d6e62cd2db \
  --set dev_secret=forge-dev-wicket \
  --set reviewer_secret=forge-reviewer-wicket \
  --set image=oval/dev:912ec12645f1 \
  --set target_volume=target-agents
```

### microforge

```sh
wicket run --template coordinator \
  --set project=microforge \
  --set about='microforge (mf), the forge' \
  --set read='README.md, DESIGN.md, .mf/prime.md and skills/microforge/SKILL.md' \
  --set beads_port=8091 \
  --set beads_project_id=2fbfcc19-ee1b-4f88-90de-87ed907c0e8d \
  --set dev_secret=mf-dev \
  --set reviewer_secret=forge-mf-reviewer \
  --set image=oval/dev:912ec12645f1 \
  --set target_volume=target-microforge
```

microforge's exception, beside the template's rules (Alex, 26 Dec 2026): it may download ma's public
source archive from GitHub, read only and without a token, as CI's fetch step does for ma. Add it at the
end of `zone.reach` and of `zone.own.reach` each time the manifest is rendered:

```json
{"host":"codeload.github.com","methods":["GET"],"paths":["/public/ma/tar.gz/**"]}
```

### footprint

```sh
wicket run --template coordinator \
  --set project=footprint \
  --set about='footprint (fp), a Rust tool that measures how much context agents need to work on a codebase' \
  --set read='README.md and docs/ (footprint has no AGENTS.md or dev skills yet: its developers follow the README and the microforge skill)' \
  --set beads_port=8093 \
  --set beads_project_id=210c784a-b474-49a5-be3b-075ceaf02c27 \
  --set dev_secret=forge-footprint-dev \
  --set reviewer_secret=forge-reviewer-footprint \
  --set image=oval/dev:912ec12645f1 \
  --set target_volume=target-footprint
```

footprint's exception, beside the template's rules (Alex, 24 Dec 2026): it may clone public
repositories from GitHub, read only and without a token. A template parameter can't hold a rule,
so add these two at the end of `zone.reach` and of `reach` in the developers' zone, each time the
manifest is rendered, and check that both are still there before applying it:

```json
{"host":"github.com","methods":["GET"],"paths":["/*/*/info/refs"]}
{"host":"github.com","methods":["POST"],"paths":["/*/*/git-upload-pack"],"allow_dangerous":true}
```

### ducat

```sh
wicket run --template coordinator \
  --set project=ducat \
  --set about='ducat, an exact Money type for TypeScript with a Rust port' \
  --set read='AGENTS.md, CONTRIBUTING.md and docs/' \
  --set beads_port=8094 \
  --set beads_project_id=9e490df3-1728-400f-b46e-cde7fd9ee25d \
  --set dev_secret=forge-ducat-dev \
  --set reviewer_secret=forge-reviewer-ducat \
  --set image=oval/dev:912ec12645f1 \
  --set target_volume=target-ducat
```

### ma

```sh
wicket run --template coordinator \
  --set project=ma \
  --set about='ma, a Lit design system' \
  --set read='AGENTS.md and skills/' \
  --set beads_port=8092 \
  --set beads_project_id=2884376e-9809-4c1c-bbab-fe21590237d0 \
  --set dev_secret=forge-ma-dev \
  --set reviewer_secret=forge-reviewer-ma \
  --set image=oval/dev:912ec12645f1 \
  --set target_volume=target-ma
```

ma's exceptions, beside the template's rules, all read only and without a token. Add them each time the
manifest is rendered.

Its published site (Alex, 26 Dec 2026), at the end of `zone.reach` and of `zone.own.reach`:

```json
{"host":"public.github.io","methods":["GET"],"paths":["/ma","/ma/**"]}
```

pen's public repository on GitHub, where ma's ink engine comes from: `npm ci` fetches it (Alex, 28 Dec
2026). At the end of `zone.reach` and of `reach` in the developers' zone:

```json
{"host":"github.com","methods":["GET"],"paths":["/public/pen.git/info/refs"]}
{"host":"github.com","methods":["POST"],"paths":["/public/pen.git/git-upload-pack"],"allow_dangerous":true}
```

Its own source archive on GitHub, which is how every app installs ma, so that its agents can prove an
install (Alex, 28 Dec 2026). At the end of `zone.reach` and of `reach` in the developers' zone:

```json
{"host":"codeload.github.com","methods":["GET"],"paths":["/public/ma/tar.gz/**"]}
```

Its own release files on GitHub, so that its agents can prove an install from a release (Alex, 29 Dec
2026); GitHub sends the download on to its asset host, by ma's repository number. At the end of
`zone.reach` and of `reach` in the developers' zone:

```json
{"host":"github.com","methods":["GET"],"paths":["/public/ma/releases/download/**"]}
{"host":"release-assets.githubusercontent.com","methods":["GET"],"paths":["/github-production-release-asset/1512760445/**"]}
```

### pen

```sh
wicket run --template coordinator \
  --set project=pen \
  --set about='pen (Wet Ink), an ink rendering engine' \
  --set read='README.md and docs/' \
  --set beads_port=8095 \
  --set beads_project_id=ddba56df-2bc0-402e-bbbb-7fd97c0e210f \
  --set dev_secret=forge-pen-dev \
  --set reviewer_secret=forge-reviewer-pen \
  --set image=oval/dev:912ec12645f1 \
  --set target_volume=target-pen
```

pen's exception, beside the template's rules (Alex, 26 Dec 2026): it reads the repository
`pen-reference-images` with its pictures. Cloning it is already in the template; the pictures are in
Git LFS, which needs these two. Add them at the end of `zone.reach`, of `zone.own.reach` and of
`reach` in the developers' zone, each time the manifest is rendered. The archive is 53.6 GB, so a box
clones it with `GIT_LFS_SKIP_SMUDGE=1` and pulls only the folders it needs
(`git lfs pull --include 'samples/mountain-of-ink/images/waterman-serenity-blue/**'`).

```json
{"host":"home1.local","methods":["GET"],"paths":["/git/pen-reference-images.git/info/lfs/objects/*"]}
{"host":"home1.local","methods":["POST"],"paths":["/git/pen-reference-images.git/info/lfs/objects/batch"],"allow_dangerous":true}
```

## Do the running coordinators match?

`sudo python3 deploy/scripts/manifest-drift.py` (on the control host; it only reads) renders the template with
the values above and lists what each running coordinator has more (`+live`) or less (`-live`): only the
exceptions written down here may be left. Run it after every `wicket manifest apply` on a coordinator.
Lines beginning `child.` compare the developers' zone in the coordinator's task, which it was given when it
started: a later change there reaches it as a message, so those lines may stay until it is started afresh.

## A new project

Before its coordinator starts:

1. Its agents' access to the forge: `deploy/scripts/forge-access.sh PROJECT DEV_SECRET REVIEWER_SECRET`,
   with the two secret names its values use. It makes a developer's and a reviewer's token, gives
   both read access to every repository, as every project's agents have, tests them and stores
   them in wicket's vault.
2. A Beads database, and the standing link grants from its zone to `bd-<project>.beads`.
3. Its coordinator's name in the template's `zone.accept_from`, so that the others can write to it.

## Not runnable yet

### oval

oval has no Beads database yet. It needs one added to the Beads server (microforge's
`deploy/wicket/beads/beads.yaml`: `--db oval`, a `--serve` port and a `--project-id`) before it
can have a coordinator.
