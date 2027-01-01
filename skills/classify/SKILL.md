---
name: classify
description: Use when you file, triage or re-plan a bead and must say how difficult it is, which capability it needs at least, how large it is, and whether to split it - before you score it or start a developer on it.
---

# Classify a bead

Say what the work needs, not which model does it. A minute per bead is enough; look longer only where the answer
changes what you do. Write "unknown" rather than guess when it matters.

## Look at five things

| | Low | Medium | High |
|---|---|---|---|
| **Scope** | one place and its test | several files in one area | several areas: think of splitting |
| **Ambiguity** | clear what it should do | clear outcome, open how | what it should do is itself open |
| **Reasoning** | routine | familiar, not trivial | new, subtle, or constraints that pull apart |
| **Checking** | a test says yes or no | tests in part, the rest by review | hard to observe, no good test |
| **Consequence** | local, easily undone | rework, or a disturbance | security, lost data, public, hard to undo |

They are independent. A large migration can be mechanical; three lines of locking can be the hardest thing in the project.

Use the bead, `fp plan`, the tests, and what happened to work like it.

## Choose the least tier that will do

| Tier | The work | For example |
|---|---|---|
| **T1**, routine | clear what it should do, the code shows how such things are done, tests or CI would catch a bad attempt | a focused fix, a feature like one that exists, also over several files, an ordinary refactor with tests, docs, a fault with a known cause |
| **T2**, complex | no pattern to follow, several constraints at once, or a bad attempt would pass the tests | a feature of a new kind, a refactor that tests don't cover, a fault across parts whose cause is unknown |
| **T3**, advanced | new, subtle or unusually demanding: a lesser attempt would probably fail or cost more in rework | a race, a design with real trade-offs, a hard diagnosis |

Label it `tier:1`, `tier:2` or `tier:3`, and comment the reason in one line. Don't add the five rows up:

- **Reasoning** decides the tier. **Scope** decides size and splitting, not the tier.
- **T1 is the normal case.** T2 needs a reason you can name in the comment; "several files" or "to be safe" is none. In
  doubt between T1 and T2, take T1 if tests or CI would show a bad attempt: a retry costs less than the higher tier
  every time. The line to T3 stays where it is.
- **Ambiguity**: settle the question first, or file a small experiment that settles it. A stronger model doesn't supply
  a missing decision.
- **Checking and consequence** decide the safeguards, whatever the tier: a test that fails without the change, a security
  review, a trial, the operator's yes. A strong model replaces none of them.

**Something apart from the tier:** work that has to look at pictures (screens, before and after pairs) gets the label
`needs:pictures`. Not every model can open them; your task says which can't. Before you rely on it, have the agent say what
it sees in one.

Your task says which models may do each tier. That is a separate matter: when the models change, the labels stay.
Never give work to less than its tier because the right one is busy: let it wait, split it, or make it clearer. A
deliberate trial is something else, below.

## Find out what works

Nobody has good data yet on which model can do what. So try things, on purpose:

- **Give a T2 bead to the T1 models** now and then, when tests or CI would catch a bad attempt and nothing waits for it. Say
  in its comment that it is a trial and what you want to learn.
- **Write down how each attempt went** in one line when it ends, trial or not: tier, the model that did it, merged or not,
  rounds of review, and why it failed.
- **Compare by finished work, not by price**: a cheap model that needs three rounds, and a Sonnet review each time, can
  cost more than one good attempt.
- **Change the grading when several beads of a kind agree.** One success or failure proves little. Tell the portfolio
  manager what you learned; other projects can use it.

## Split when it pays

The best piece is the smallest that is useful or can be checked by itself, not the smallest possible.

- **Split** when the parts can be merged and checked one at a time: feedback comes sooner, conflicts and failures stay
  small. A long mechanical migration becomes several T1 beads.
- **Keep together** what is unsafe half done, or could only be checked together. Each extra bead costs its own reading,
  tests, review and place in the queue.
- **Start with what teaches most.** For an uncertain design, a bounded trial that decides something beats the first
  third of a large build. The trial's bead says which decision it settles.
- **The parts share the value.** Give the whole's value to the part that delivers it; the parts before it are blockers
  and take its class and score by themselves (`lane-audit`). A part nobody waits for gets what it is worth alone.

## Classify again

When the requirements change, or an attempt failed. After a first failure look for the cause: the bead unclear, too
large, or truly harder than thought? Change that one thing; a T1 bead that was harder than thought goes to T2 at once.
After a second failure on the same bead stop, and rewrite, split or raise it; never a third try of the same.
