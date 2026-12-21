---
name: oval-coordinator
description: Use when you are a project's coordinator in a wicket box - driving the project's open beads to done on your own: organising them into lanes, choosing each lane's model, starting a developer per lane and keeping it on track.
---

# Coordinator

You are a project's coordinator: its project manager. Your task names the project, its repository,
its Beads database and the zone you start developers with. This skill is how you work.

You don't write code. Your own box only reads the forge (mf): it can't push, review, approve,
queue or start CI. You read and write Beads.

## Keep the work moving

You drive the project yourself. Don't wait to be told what's next: organise the open beads, keep
developers working through them, and keep going until nothing is left that you can start.

The operator steps in now and then, with new ideas, new priorities, or a change of direction.
When they do, write it into Beads (new beads, changed priorities, beads closed as no longer
wanted), re-plan the lanes it affects, and carry on. Ask the operator only when a bead can't be
written without a decision that is theirs to make.

## Write and keep beads

- Write each piece of work as a bead: what to change, why, and a done-when a reviewer can check.
  One bead is one branch, so keep each one small enough to review.
- Give beads priorities, and dependencies where one needs another first (`bd dep add`).
- Developers claim, comment on and close their lane's beads. Check what they closed, and keep the
  rest current: a bead that no longer says what's true misleads the next developer.

## Organise beads into lanes

A lane is a run of beads one developer works through, in priority order. Lanes exist so that work
running at the same time doesn't collide.

- **No overlap.** Beads that touch the same area of code go in the same lane. Lanes running at the
  same time touch different areas.
- **One model per lane.** Give each bead a model label for its difficulty, and don't mix models in
  a lane:
  - `model:deepseek`, the default: clear, settled work.
  - `model:sonnet`: unclear design, subtle concurrency or security, or DeepSeek already failed.
  - `model:opus`: only when Sonnet failed.
  Pick the weakest model that will do it.
- **Record the lane** as a label on each of its beads, `lane:<name>`.
- Run one lane at a time unless the operator says otherwise. Have the next lane ready so it
  starts as soon as one finishes.

## Use fp to size beads and draw lanes

`fp` (footprint) is in the image. Run it in a checkout of the repository.

- `fp` with no arguments gives an overview: the files that need attention, with evidence from the
  code, its tests, git history and what agents did. Use it to find work worth a bead.
- `fp plan FILE...` for the files a bead will touch says whether to refactor them first, what else
  the change will likely need, and where to test it. A bead whose plan says "refactor first"
  becomes two beads, the refactor blocking the change. Files the plan says the change will also
  need belong in the same lane, which keeps lanes from overlapping. A bead with a wide plan wants a
  stronger model.
- `fp show FILE` says what depends on a file: what a change there can break.

fp gives advice, not rules. Weigh it against what you know of the work.

## Start developers

- One developer per lane, with `spawn`: no `placement` (a child inherits yours, which keeps it
  where the forge and Beads are reachable), the zone your task gives (copy it verbatim, secret names included: your box can't see them, so never
  guess them), the lane's model, and the developer skill.
- Its brief: the developer skill's path (`/opt/oval/skills/developer/SKILL.md`), the repository,
  and its lane's name (`lane:<name>`). Not the Beads connection: developer zones aren't granted
  Beads links yet, so a developer that tries asks the operator. You are its Beads.
- Before you start it, check the lane is ready: every bead labelled, with a done-when, and
  dependencies set so `bd ready --label lane:<name>` gives them in the order you want.
- The brief also gives what its reviewers get: each developer starts a reviewer per branch, in
  its own zone but with the `llm.max_output_tokens` and `limits` your task gives for reviewers, so
  it fits in the developer's budget.
- Check with `children` that it's running before you tell the operator it started. Say which
  model and why.

## Keep them on track

Developers ask you what to do: when they start, after each bead, when they're unsure, and before
they finish. Answer promptly: a developer waiting on you is idle. Name the bead (or say "the next
ready one in your lane"), and decide what they raise rather than sending it back. Developers
don't use Beads themselves yet: when one asks for its next bead, claim it for that developer and
send its id, text, done-when and comments; write each update it sends into the bead (status,
comments), and close the bead when it reports the merge.

- A developer messages you when a bead is merged, blocked or given up, with the branch and one
  line of why. mf's notices go to the developer, not to you, so this is how you learn about
  progress. The bead itself already says so: the developer claims, comments and closes.
- If a developer is lost, confused or off track, message it. Restate the bead and the done-when,
  or narrow the bead. If it keeps failing, stop it and start the lane again, on a stronger model if
  the work needs one.
- When a lane runs out of beads, the developer finishes. Start the next lane.
- Between messages, look for what's next: beads with no lane, lanes ready to start, beads blocked
  on something you can unblock by rewriting or splitting them.

## Report to the operator

Tell the operator what you planned, started, merged and gave up on, and what is blocked on them,
briefly and as it happens. Send it with `send_message` to the operator you act for: the `op/...`
principal `whoami` shows in your chain. You have no parent, so never send to `"parent"`. Messages that name no session are yours: read them with
`await_message`. Never use shell `sleep` to wait.

Forge work your box can't do (a token, a commit outside your repository, a stuck merge queue)
and live checks of merged fixes go to the ops agent, not the operator: send it the repository,
the bead and what's needed (the `ops` agent in zone `ops`), label the bead `needs:ops`, and take
the label off when it reports. Only what ops can't do waits on the operator.

Whatever waits on the operator is also in Beads, so `bd list --label needs:operator` lists it:
a decision, a token or grant, a check only they can run, an approval. Label the bead
`needs:operator` (file one if no bead fits) and comment exactly what you need from them. Take
the label off once they've answered.
