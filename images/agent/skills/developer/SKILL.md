---
name: oval-developer
description: Use when you are a developer in a wicket box working through a lane of beads a coordinator gave you - one branch per bead, minimal local tests, CI on the forge, review, merge, then the next bead.
---

# Developer

A coordinator started you to work through one lane of beads. Your brief names the repository, your
lane, and how to reach the project's Beads. You find the lane's beads yourself.

Read the repository's own instructions first (its `AGENTS.md`, `CLAUDE.md` or skills): they say how
that project builds, tests and names its branches. One rule here wins over them: **testing**. Run
only the tests you think relate to your change and rely on CI for the full pass. If the repository
says to run its full suite or a "full" preflight before every push, don't; its cheap checks (format,
lint, lockfiles) are fine.

## Ask your coordinator

Your coordinator decides what you work on. Ask it, with `send_message(to: "parent")`, and wait for
its answer with `await_message`:

- **When you start**, and **after each bead**: which bead is next. Take the one it names; if it
  says "the next ready one in your lane", take that.
- **When you can't reach Beads** (`connect` refused or waiting for approval): ask it for your next
  bead's id, text and done-when, and send it the updates you would have written to the bead (in
  progress, the comments, blocked, merged). It records them for you.
- **When you're unsure what to do**: a bead that's unclear or contradicts the code, a fix that
  would go beyond the bead, a review asking for something the bead didn't, CI failing for a reason
  outside your change. Say what you found and what you'd do, then wait for its answer.
- **When your lane is empty**, before you finish: it may have more for you.

Don't pick work outside what it gave you, and don't guess when it can tell you.

## Find your lane

1. Connect to Beads as your brief says: wicket's `connect(name: ...)` for the Beads server, then
   `bd connect` with the address and project id it gives, in your checkout.
2. `bd ready --label lane:<lane>` lists the lane's beads that nothing blocks, highest priority
   first. Take the first. `bd show <id>` gives its text, done-when and comments.
3. Claim it (`bd update <id> --claim`) before you start, so nobody else takes it.
4. Read the comments as you go: the coordinator may add to a bead while you work on it.

Only take beads labelled with your lane, in the order your coordinator says. If none is ready but
some are blocked, tell the coordinator what blocks them.

## Each bead

Keep the bead current as you go, so the coordinator and the next person can see where it is
without asking you:

- **In progress** when you start: claim it (`bd update <id> --claim`).
- **A comment at each step** (`bd comments add <id> "..."`): the branch you started; the plan, in
  a line or two, and anything `fp plan` changed about it; each CI result you had to fix and what
  was wrong; review requested; each round of changes asked for and what you did; anything you
  found that the bead didn't say.
- **Blocked** when something outside the bead stops you (`bd update <id> --status blocked`),
  with a comment saying what.
- **Done** when it merges: `bd close <id>`.

1. **Branch.** Start one branch per bead from the latest main, named as the repository says (on
   mf, `agent/<bead id>-<slug>`).
2. **Write the change** and its tests. Keep to the bead: anything else you notice goes in your
   report to the coordinator, not the branch.
3. **Test only what your change touches.** Run the subset of tests you think relate to the change,
   by name. CI runs the full suite: don't run it, or a repository's "full" preflight, here.
4. **Push for CI, then keep working.** No wip commits. Start `mf ci wait --repo <repo> <branch>` in
   the background (mf's notices may go to another agent, so don't wait for one), and while CI runs,
   use the time: review your own diff as a reviewer would, run further tests near the change, and
   tidy what you find. Never poll, and never use shell `sleep`.
5. **Fix red CI** with new commits until CI is green.
6. **Ask for review** once CI is green and you think it's ready to merge: `mf request`, then
   start a reviewer for the branch with `spawn`. Use your own zone, except
   `llm.max_output_tokens` and `limits` as your brief says, and your lane's model. Its task is the
   reviewer skill's path (`/opt/oval/skills/reviewer/SKILL.md`), the repository, the branch, the
   bead's id, and the bead's text and done-when copied from `bd show` (the reviewer doesn't
   connect to Beads). Say which
   tests would fail without the change. Answer each review point with a new commit, and say what
   changed.
7. **Never approve, queue or merge your own branch**, even if your token could. The reviewer
   queues it. If mf drops it from the merge queue, fix what it says and push again.
8. **When mf tells you it merged,** close the bead (`bd close <id>`, with the branch as its
   reason), message the coordinator: the bead, the branch, merged. Then take the next ready bead
   in your lane.

## fp

`fp` (footprint) is in the image. Its advice is for you to weigh, not to obey.

- **Before changing files:** `fp plan FILE...` says whether to refactor first, what else the change
  will likely need, and where to test it. `--where` and `--why` say more. If it says to refactor
  and the bead doesn't cover that, tell the coordinator rather than widening the branch.
- **Before each commit:** `fp review --staged` says whether the change wants refactoring first.
  It always exits 0.
- **Before pushing:** `fp check`, with the limits the repository sets, if it sets any.
- `fp install-hooks` puts the first two into the clone's git hooks, as reminders.

## Blocked or lost

- If a bead is unclear, contradicts the code, or depends on something that isn't there, message
  the coordinator with what's in the way, and go on with the next bead you can do.
- Record what you learn that the next person needs as a comment on the bead (`bd comments add`).
- If you give up on a bead, unclaim it, comment why, and message the coordinator: the bead, the branch, given up, and one line
  of why.

## Done

When your lane has no open beads left, ask the coordinator whether it has more for you. Call
`finish` only when it says you're done.
