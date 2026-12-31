---
name: engineering-quality
description: Shared engineering standards for writing and reviewing a change against its requirements, affected behaviour, architecture and verification. Use inline when implementing or reviewing a bead; not a separate gate.
---

# Engineering quality

The objective is an outcome that works, integrates safely and leaves the system easier to change. A correct diff is not necessarily a correct change. Apply these criteria proportionately to the actual risk and scope, not as a compulsory checklist report.

## Know the contract

Read the bead, its done-when and relevant project policy. Identify what must change, which existing guarantees must survive and what is deliberately out of scope. When intent and reality disagree, distinguish missing information from a technical choice you are authorised to make. Don't invent requirements.

## Map what changes

Identify the behaviour, inputs, outputs, state transitions, entry points and side effects being changed. Trace the paths that consume those behaviours, including unchanged callers. Look for related code, tests, configuration, migration or docs that might need to change but haven't. Use footprint and code search where useful; neither proves correctness. Follow relevant variants through shared dispatch logic, especially adding a state, enum, mode or error code. Spend most effort on important interactions and the paths with the highest consequences.

## Design for maintainability

- Prefer the smallest coherent change that solves the real problem. Preserve existing abstractions that fit; avoid unnecessary new layers, generic frameworks, or duplicated policy.
- Keep interfaces simple and hide implementation complexity behind them. Follow the project's architectural principles, not your own preferred style.
- Make state and invariants explicit. Prefer one authoritative rule over subtly different copies. Don't hide failures or silently weaken a guarantee.
- A small refactor in the code you are changing is justified if it makes the requested change safer or simpler. A larger one goes to the coordinator; separate unrelated debt. Avoid making the codebase materially harder to maintain. A reasonable alternative is not a defect.
- Consider compatibility and recovery when changing persisted formats, public contracts, external effects or operational behaviour. Think about what a revert cannot undo.

## Search for failures

Use the relevant lenses, without inventing problems:
- Inputs and state: empty, invalid, duplicate, boundary, unsupported variants; validation and authorization.
- Time: races, stale observations, retry, idempotence, cancellation, timeout and restart.
- Integration: unchanged callers, downstream contracts, compatibility, configuration and migrations.
- Failure: partial completion, cleanup, recovery, lost or exposed data and resource leaks.
- Verification: missing requirements, checks removed, weakened assertions, over-mocking, tests that pass despite a broken implementation.
- Design: avoidable complexity, duplicate sources of truth and misleading interfaces.

When an important condition cannot be decided by reading, prefer the smallest safe, focused experiment. Don't duplicate full CI. Don't execute unknown or untrusted commands or broaden your permissions.

## Tests must earn their place

A test costs time to write, run and maintain, and gets in the way of later changes. Ask what could go wrong here, and what is the cheapest way to be sure enough that it doesn't. Before adding a test or asking for one, weigh:

- **Harm:** what happens if this breaks, who notices, and can it be undone? Lost work, security and wrong results weigh most.
- **Likelihood:** how easily could it break, now or in a later change? Consider tricky logic, timing, many callers, or a bug that has already happened.
- **What already catches it:** the compiler, an existing test, a check at run time, or somebody seeing it at once.
- **Cost:** how long it runs, how much setup it needs, and whether it breaks when the code is merely rearranged.

Add the cheapest check that covers the risk. That may be extending an existing test, checking once by hand and saying so, or nothing. Prefer one test of behaviour that matters over several of details. Remove or merge tests that no longer earn their cost, but never weaken one to get CI green. A test the bead's done-when asks for is part of the contract: if it isn't worth its cost, the developer says so to the coordinator.

## Footprint and your own judgement

`fp` (footprint) and these criteria cover different ground, and support each other. fp measures: discarded errors, functions grown complex, changes spread wide, files that usually change together. You judge what needs understanding: whether the change does what the bead asks, whether other callers still work, what happens on a retry or a partial failure, whether the evidence proves anything.

- **"Act on this"** lines: the developer fixes each one, or gives a one-line reason not to. The reviewer weighs the reason.
- **"Consider refactoring first":** see the refactor rule above.
- **"Studying"** lines and the notes for reference say where to look. They are never findings by themselves.
- **Maintainability** is raised only with evidence: an "act on this" line confirmed in the code, or a concrete harm you can name.
- **A clean result is not an approval.** fp can't see a wrong result, a removed check or a weakened test.

## Evidence and trade-offs

Demonstrate observable outcomes, not merely the presence of functions or green tests. For important fixes, show what distinguishes working behaviour from the prior bug: a test that fails without the fix and passes with it, where one earns its place, or another concrete check. Avoid claiming guarantees you did not establish. Note material limitations.

A change should improve the system on balance without known material violations of its contract. Reject serious problems, not personal preferences; don't require perfection or unrelated cleanup. Weigh the cost of preventing harm against its impact and the cost of delay. A verified regression is not harmless just because fixing it is inconvenient.

Use the caller's normal workflow and authority. The developer uses this as design and self-check guidance; the reviewer independently applies it to decide whether the actual change can merge. Neither use requires a separate document, new agent, score or gate.
