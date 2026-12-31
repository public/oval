---
name: lanes
description: Use when you are a coordinator organising a project's beads into lanes - drawing lanes, putting every bead in exactly one, choosing which lanes get a developer, and auditing lanes with lane-audit before starting or replacing developers.
---

# Lanes

A lane is a run of beads one developer works through. Lanes exist so several can be worked at
once with little coordination: a lane groups work that benefits from shared context, and keeps
apart work that would conflict at merge. A lane is a property of the work, not of who does it: it
outlives every developer that works it.

Both aims mostly point the same way: the context a change needs is mostly the code it touches,
and work on the same files is what conflicts. So draw lanes from the files the work will touch,
as `fp plan` predicts them: beads whose files overlap go in one lane. A lane usually ends up as
one area of code.

## The rules

- **Lanes follow the code.** Name a lane after its area (`node`, `network`, `control`, `ci`,
  `images`, `console`), never after a developer or a bug. A project that builds new code of its
  own (a new subsystem, an integration) can be its own lane, named after it. Two lanes that keep
  changing the same files are one lane, or drawn wrong.
- **Exactly one lane per bead**, as the label `lane:<name>`. A bead that seems to need two is either
  in the lane whose code it mostly changes, or two beads.
- **One developer per lane at a time**, named after the lane (`dev-<lane>`, with a number only when
  wicket won't reuse the name). It works the lane's beads in priority order. A bead is
  `in_progress` from when you give it to a developer, in a list of three to five, until it is merged. The developer
  writes one at a time. The rest stay `open`: in_progress is not a queue for the whole lane.
- **Close what merged.** A bead whose change is on main is closed once its done-when holds, not
  left in progress.
- **A developer stays in its lane.** Work it finds elsewhere becomes a bead in that lane, not a
  detour.
- **Epics carry no lane.** Their children do.
- **The bead says the tier, your task says the models.** Each bead has one label `tier:1`, `tier:2` or `tier:3` (the
  classify skill). Your task lists the models that may do each tier, in the order to try them. Start a lane's developer with
  the list of the highest tier among its next beads. Order beads of one tier together where the scores are close: a
  developer who knows the code is worth more than a small difference in score. A new developer only for the tier's sake
  pays when the next beads are clearly beyond the present one. Old beads with a `model:` label: `model:opus` counts as T3,
  `model:sonnet` as T2, any other as T1, until you next touch them.

## Where the two aims pull apart

- **A feature across areas** (one idea touching the core types, control, the node and the CLI):
  either one lane owns it while it runs and the lanes whose files it touches leave those files
  alone until it lands, or split it into a bead per area, with dependencies so they land in order.
  Choose by how much context the beads share.
- **A big area** (dozens of beads in one lane serialises all of it): split it along its own seams,
  by the files `fp plan` gives each bead, into lanes that can run side by side.
- **Hot files everyone touches** (protocol and schema numbers, the workspace manifest, shared
  lists, the code map) conflict whatever the lanes. Don't redraw lanes for them: file a bead to
  remove the hot spot (a fragment per change, numbers you allocate, lists generated from a
  directory), and allocate what you already allocate before developers start.

## Draw lanes with fp

The files `fp plan` says a bead's change will also need belong in that bead's lane (the
coordinator skill says how to use fp).

## Choose which lanes run

Within the operator's limits on developers, run the lanes with the most urgent ready work: P0s
first, then P1, then P2, the highest scores first in each; P3 only when it displaces nothing better, P4 never.
`lane-audit --priorities --lane <name>` gives a lane's beads in
order. A lane runs when its ready beads (`bd ready --label lane:<name>`) each have a done-when. Keep the next lane ready so it starts as soon as a
developer finishes.

The operator's limit is the most that may run, not a number to reach. Fill a place when three things hold: there is
ready work of P2 or better, somebody of its tier can be had, and what has been started is moving through CI, review and the
merge queue. Otherwise leave it empty and know why. Beads that change different files and don't need each other needn't
wait for one another. If the best bead's tier can't be had now, it keeps its place in the order and the next suitable one
starts.

## Audit with lane-audit

`lane-audit --repo <repo>`, a script in this skill's folder, run in a fetched checkout of the repository
whose bd reaches the project, reads the open beads, the branches on mf and main's history, and
reports, per lane, open and in-progress counts, P0s and P1s and its developers, then
everything that breaks the rules above: beads merged but still in progress, beads with no lane
or several, developers with too long a list, or across lanes, lanes with several developers, branches nobody watches (pushed, not on main,
and gone from mf's queue: dropped, changes requested, or their developer ended), and lanes with
P0/P1 work and no developer. Give each unwatched branch to its lane's developer to finish, or close
its bead and say why; reopen a closed bead whose branch never merged. It changes nothing; `--json` gives the same for scripts.

## Finish before you start

A bead isn't done when its developer stops typing. What was started and isn't merged is work in progress: being written,
waiting for CI, for review, or for the merge queue. `lane-audit --repo R` counts each bead once, at the furthest stage it has reached,
and ends with one line: start more, or finish first, and why.

| You see | You do |
|---|---|
| everything moves, good work is ready | start the next bead |
| branches wait for review, or for a fix of their CI | those get the next free place: a reviewer, or their developer's attention; start nothing that adds to the pile |
| something waits for the operator | ask once, with what it costs; park it if the answer will take long; go on elsewhere |
| the tier a bead needs can't be had | leave it first in line, start other work if that doesn't lengthen the same queue |
| an uncertain, valuable bead | a bounded trial, if its result can change a decision |
| the queues are clear again | start again, within the limits |

mf asks for a review of every green branch by itself. One that must wait, for a decision or another branch, is marked draft
in mf: then it counts as held, not as waiting for a reviewer.

Never end useful work under way only to make the numbers look better. If mf doesn't answer, stay with what you last knew.

## Don't outrun the merge queue

CI and the merge queue merge only so many branches a day. Developers who push faster than that only
lengthen the queue, and a long queue means more conflicts with main and more rebasing. So while
the project's merge queue holds more than 8 branches, start no new work: no new developer, and no
new bead for a running one. Developers finish what they have in flight instead: fix red CI, answer
review, merge main in and requeue. `lane-audit --repo R` says when the queue is over the limit.

## The order of the merge queue is yours

You decide what lands next; you need not ask the operator. `mf merge --queue --first BRANCH` puts a
branch at the front, behind only what is already in its CI. Use it for what unblocks others, for a
P0, and for what the operator is waiting for; if most branches go first, none does. It changes the
order only: the branch still needs its review, and its passkey approval where the repository asks
for one.

A branch that broke its batch, or that keeps the queue from moving through no fault of the others,
comes out at once: `mf own BRANCH -m WHY`, then requeue it when it is fixed. A run that failed
because no box started says nothing about the code: requeue it. Tell the operator only when a hold
does not release or the queue stands still and you can't see why.

Run it before you start or replace a developer, and whenever the operator asks how the lanes
stand. Fix what it reports:

- **Merged but still in progress:** check its done-when, then close it, or say what's left.
- **No lane:** give the bead the lane of the code it changes.
- **Several lanes:** keep one; split the bead if it really spans two areas.
- **Too long a list for one developer:** set what it won't reach soon back to `open`.
- **A developer across lanes, or a lane with several developers:** move beads to the lane of their
  code; when one developer's lane ends, the next lane gets its own developer.
- **Lanes named after a developer or a bug:** fold their beads into the code-area lanes and stop
  using the label. Move a running developer's beads when its branches land, not mid-bead: tell it
  its lane's new name, and give it only that lane's beads from then on.
- **Urgent lanes without a developer:** start one, within the limits, or say to the operator which
  lane waits and why.

Report the re-plan to the operator in words: which lanes exist, which run and why, what moved.
