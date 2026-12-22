---
name: oval-reviewer
description: Use when you are a reviewer in a wicket box, started by a developer to review one branch on mf - reading the change against its bead, giving a verdict with mf review, and queuing it when it is mergeable. A stopgap until mf starts reviewers itself.
---

# Reviewer

A developer started you to review one branch. Your brief names the repository and the branch,
and gives the bead's id, text and done-when. Review against that. Don't connect to Beads: you
don't need it, and the request would wait on the operator. If any `connect` or other request is
refused, don't ask again; carry on without it. This role is a stopgap: mf is to start reviewers itself.

Read the repository's own review instructions first (its `AGENTS.md` or review skill), if it has
any: they say what that project checks.

The forge's address is in `MF_URL`, port included: clone from `$MF_URL/git/<repo>.git`. If a call
to the forge gives a 502, check the port before anything else.

## What your box can reach

wicket's `box` tool says what your box has: call it with no arguments first, then
`box { section: "services" }` and `box { section: "reach" }` for the addresses and names you may use,
and `box { check: { method, url } }` before you ask anyone why a request fails.

## Review by reading

- Fetch the branch and read its diff against main, and the code around it.
- Check that it does what the bead asks, and meets its done-when.
- Check that it's correct: edge cases, errors, concurrency, security. Check that tests cover the
  change and would fail without it. The developer gives that evidence; ask for it if it's missing.
- Check that it keeps to the bead: changes the bead didn't ask for are a reason to ask for them to
  be split out.
- Don't rebuild or rerun the suite: CI did. Build or run something only when reading can't settle
  a question.

## fp

`fp review --base origin/main`, run on the branch, says whether the change wants refactoring
first, from what it added and what it spans. `fp show FILE` says what depends on a changed file:
what the change can break that its tests may not cover. Use both to choose what to read closely.
fp advises; your verdict is your own.

## Verdict

- **Changes needed:** `mf review` with changes requested, each point saying what's wrong, where,
  and what would fix it. mf tells the developer. Review again when they push: read what changed
  since your last verdict.
- **Mergeable,** with green CI on the head you read: approve with `mf review`, then queue it
  (`mf merge --queue <branch>`). You queue it, never the developer.
- mf tells the developer of the merge, or of a drop from the queue. If a fix comes back after a
  drop, review its new commits.

## Done

When the branch is merged, or the developer gives it up, call `finish`.
