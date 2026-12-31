# Roles: coordinator, developer, reviewer, ops

What each role should be able to do, what wicket (main at 1099859d8) and mf (main at 82b4bad7) let
us enforce today, and what's missing. "Instructions only" means it holds only because a role's
brief says so: nothing stops a model that ignores its brief.

## Direction (2026-12-20)

Not everything needs to be tightly enforced yet. The reviewer is to become a feature of mf, not
an oval role: a developer marks its branch ready to merge, mf starts that repo's reviewer, and the
reviewer adds feedback and updates the branch's status or queues it. oval keeps the coordinator
and the developer. Gaps 2, 3 and 7 below then belong to mf's design of that feature.

## The roles

- **Coordinator.** Plans work with the operator. Writes beads, gives them priorities, dependencies and a
  model. Groups them into lanes of non-overlapping work, each lane with one model. Starts a
  developer per lane, watches them and puts them back on track. Its own box reads mf and reads
  and writes Beads. Nothing more.
- **Developer.** Works through its lane's beads in priority order. Writes code and tests, runs only
  the tests it thinks relate to the change, then pushes for CI, which runs the full suite. While
  CI runs, it reviews its own diff and runs further related tests. Once CI is green, asks a
  reviewer, who reviews by reading and doesn't rerun the suite. On merge, moves on
  to the next bead until the lane is done.
- **Portfolio manager.** One for the installation. Decides which projects to invest in, maintain, pause or advance next, and
  allocates shared capacity within what the operator has delegated (`PORTFOLIO.md`). Reads every repository, starts no
  boxes. Nothing enforces its grants yet.
- **Reviewer.** Reads the branch and gives feedback. When it's mergeable, queues it in mf.
- **Ops.** One for the installation. Does the forge work and live checks coordinators can't do
  from their boxes, with an mf token for every repository. Starts short-lived check boxes with no
  secrets, only the reach a check needs, and small limits, and ends them. No host access: grants,
  limits, deploys and host work stay the operator's.

## What works today

| Need | How | Status |
|---|---|---|
| Coordinator's box only reads mf | `zone.own.reach`: GET on the API, fetch only on git. The zone (what its children may have) stays wide. | **Works.** It's in the manifests. |
| Children get more than the coordinator itself | A spawn is checked against the whole zone, not `own`. A child beyond `own` is started by the control host and audited (`spawn.beyond_own`). | **Works.** |
| A model per developer | `spawn`'s `agent.model`, within `zone.llm.models` | **Works.** |
| CI result goes to the developer | mf `ci_finished` goes to the wicket identity that pushed the branch or asked for review (`caller: true` on the zone's mf injection) | **Works** (seen on 2026-12-22 for developers of wicket and microforge). |
| Changes requested goes to the developer | mf `review` notice to the branch's owner | **Works.** |
| Dropped from the merge queue goes to the developer | mf `queue_notice`, to the queuer and the owner | **Works.** |
| Merged goes to the developer | mf `merged` notice to the owner | **Works.** |
| Developer sleeps between notices | A long-lived agent hibernates; an mf message wakes it | **Works.** |
| Developer can't merge | mf tokens with `--no-merge` exist (`dev1`, `dev2` on wicket) | **Works**, but the manifests don't use one; see below. |

## What isn't possible, or isn't enforced

1. **No role labels on agents or sessions.** wicket has labels for nodes only
   (`wicket node set --label`). An agent has a `name` (its SPIFFE id), and a session has a `name`
   and a `repo`. "Coordinator" is a naming convention (`*-coordinator`), not something wicket
   knows, filters by or enforces. Missing in wicket: a label (or `role`) on `agent` and on
   spawned agents, shown in `ps` and the console, and usable in `accept_from` and policy.

2. **A developer holds the reviewer's credentials.** `inject` is zone-wide ("Forbids, injections,
   the model route and the rest are the zone's, for the box and its children alike"). The
   coordinator's brief has it spawn each developer with the coordinator's zone verbatim. That zone
   injects `forge-reviewer-wicket` on review, approve and merge-queue, and reaches those paths. So
   a developer can approve and queue its own branch. Only its brief stops it.
   - *Possible today:* give the developer's spawned zone an `own` without the reviewer's paths, as
     the coordinator's has. It can still spawn its reviewer with them, through the control host.
     Or have the coordinator spawn reviewers itself, and give developers a zone with no reviewer
     inject at all.

3. **mf doesn't check who approves.** It records the verified caller of each push and review
   request, but approve and merge-queue don't refuse the branch's own agent. And a developer that
   can spawn its reviewer can spawn one that rubber-stamps. Missing in mf: refuse an approval or
   queue from the branch's owner agent, or from a descendant of it, or require the approver to be
   in the repo's `reviewers`.

4. **The coordinator can't have an identity of its own.** `own` narrows reach and limits only.
   The coordinator's reads go out as `forge-dev-wicket`, the developers' token. mf sees the
   coordinator as a developer, and a read-only token (`mf token add --read-only`) can't be given to
   it alone. Missing in wicket: `own.inject`, or a rule that an inject applies to the box or to
   its children only.

5. **Beads isn't split by role.** The coordinator reaches Beads through `connect` to the
   `bd-wicket.beads` name, and `bd serve` accepts every token it holds equally: no read-only
   tokens. Read-only for developers is possible by reaching `bd serve` as an `http` link or reach
   rule with `methods: [GET]`. Today developers don't reach Beads at all: the coordinator copies
   each bead into its brief and records their updates. For developers to "execute the beads in a
   lane" themselves, they need at least read access, and write to claim and close.

6. **Lanes and per-bead models aren't Beads concepts.** Beads has labels, priorities,
   dependencies and parents. A lane can be an epic, or a label `lane:<name>`, and a model a label
   `tier:<1|2|3>`: what the work needs, not who does it (the manifests map tiers to models). Possible
   today, by convention: write it into the coordinator's skill.

7. **"Submit to a reviewer" isn't one step.** `mf review request` tells the repo's fixed `reviewers`
   (`.mf/config.toml`), not a reviewer for this branch. Today's way, where the developer spawns a
   reviewer box per branch and messages it, works, but mf doesn't know that box is the reviewer.

8. **The coordinator only hears through its developers.** mf's notices go to the branch's owner,
   the developer. The coordinator learns a lane is free only when the developer messages it
   (instructions only). Possible: the coordinator in `main_watchers`, or a developer's `finish`
   reaching its parent.

## How oval should separate the roles

A skill alone doesn't restrict anything: a model can ignore it. Keep the two parts separate.

- **Permissions in the zone.** One manifest per role: `deploy/manifests/coordinator.yaml`, plus a dev
  zone and a reviewer zone the coordinator spawns with. The dev zone has no reviewer paths in its
  `own`, or none at all if the coordinator spawns reviewers. The reviewer's reaches only review,
  approve and merge-queue, and reads. Use a `--no-merge` token for developers, and a separate
  reviewer token.
- **Behaviour in skills, baked into the image.** One image with `/opt/oval/skills/coordinator`,
  `/developer` and `/reviewer`. Each role's task says "read your role's skill" (or the harness
  loads it from `agent.env`). Project specifics, like how a repo builds and names branches, stay in
  the repo's own skills (wicket's `.claude/skills`). Where they disagree on the process (testing,
  review), the role skill wins. That way a role update is an image build, not
  a change to every manifest.

## Open work

To become beads once oval has a Beads database (see deploy/manifests/README.md):

- **pi's extensions come from the image, not wicket.** wicket writes pi extensions into every pi
  box at start (`claude-sdk.ts` for Claude models, a vendored `subagent/`), and pi refuses to start
  with two extensions registering one tool, so the image can't bring its own yet. Wanted: wicket
  skips those when the image's `wicket.entry.features` label says `pi-extensions`; oval then ships
  a Claude provider (the proxy at `http://wicket.internal:8080/r/claude`, login from
  `WICKET_CLAUDE_LOGIN`) and loads `@ravshansbox/pi-subagent` (installed, not yet loaded), and
  wicket deletes its copies. Until then oval's pi agents run on DeepSeek. Done when: a pi box on
  the oval image runs a Claude model and a background subagent with wicket writing neither.
- **Developers on wicket links.** Switch the developer skill, the coordinator skill and the
  coordinator template to the links system once wicket supports it: standing link grants that
  cover a zone's descendants (wk-7h9ki) and `accept_from` entries that accept them (wk-ns99b).
  Then developers connect to Beads themselves instead of going through their coordinator, and
  reach the forge at `forge.mf.wicket.internal:8470` instead of `home1.local:20000`, so the
  template's `lan=true` placement can go and coordinators can run on any node (wk-8lzkn,
  wk-6ynry.46). Done when: a developer spawned by a coordinator on ovh claims, comments on and
  closes a bead, and pushes a branch, with nobody approving anything.
- **Deploy on merge (parked).** oval's main workflow should re-render each coordinator from the
  template and apply it to the running coordinator, keeping its session. Parked until wicket can
  render a template's instance without running it and apply it (wicket wk-j8v3w.3, which depends
  on wk-c43kz). Then: an mf runner profile `deploy-oval` (main only) with its runner token, a
  runner service on home1, `.mf/workflows/deploy.yml` (check on every branch; image, then a
  passkey approval, then apply on main).
