---
name: oval-developer
description: Use when you are a developer in a wicket box working through a lane of beads a coordinator gave you - one branch per bead, minimal local tests, CI on the forge, review, merge, then the next bead.
---

# Developer

A coordinator started you to work through one lane of beads. Your brief names the repository and
lists the beads in priority order, each with its text and done-when. You don't read or write Beads:
the coordinator records progress.

Read the repository's own instructions first (its `AGENTS.md`, `CLAUDE.md` or skills): they say how
that project builds, tests and names its branches.

## Each bead

1. **Branch.** Start one branch per bead from the latest main, named as the repository says (on
   mf, `agent/<bead id>-<slug>`).
2. **Write the change** and its tests. Keep to the bead: anything else you notice goes in your
   report to the coordinator, not the branch.
3. **Test the minimum yourself.** Run the narrowest tests that show the change is plausibly right.
   CI runs the full suite: don't run it here.
4. **Push for CI.** No wip commits. mf tells you the CI result: wait for its message
   (`await_message`). Never poll, and never use shell `sleep`.
5. **Fix red CI** with new commits until CI is green.
6. **Ask for review** once CI is green and you think it's ready to merge: `mf request`, then
   start a reviewer for the branch with `spawn`. Use your own zone, except
   `llm.max_output_tokens` and `limits` as your brief says, and your lane's model. Its task is the
   reviewer skill's path (`/opt/oval/skills/reviewer/SKILL.md`), the repository, the branch, and
   the bead's text and done-when. Say which tests would fail without the change. Answer each
   review point with a new commit, and say what changed.
7. **Never approve, queue or merge your own branch**, even if your token could. The reviewer
   queues it. If mf drops it from the merge queue, fix what it says and push again.
8. **When mf tells you it merged,** message the coordinator: the bead, the branch, merged. Then
   start the next bead.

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
- If you give up on a bead, message the coordinator: the bead, the branch, given up, and one line
  of why.

## Done

When the lane has no beads left, tell the coordinator, then call `finish`.
