---
name: oval-diagnose
description: Use when you decide what work deserves to exist - the operator changed the direction, a problem keeps coming back, what held the project back is gone, good ready work runs low, or something you did hasn't helped.
---

# Decide what is worth doing

The score orders the beads you have. This is for the question before it: which beads should there be? Use it when
one of the occasions above comes up, not on a timer, and not for an ordinary task.

## The steps

1. **Read the direction:** `OVAL.md`, your strategy bead, and what the operator said last.
2. **Look at what is there**, only as far as it can change your choice: the queues (`lane-audit --repo R`), what failed or
   went back and forth (`--slow`), the operator's complaints, open beads that say the same thing, `fp`, the code itself.
3. **Name the gap in one sentence.** Is it shown (it happened: when, how often), expected (it will happen, because), or an
   idea? Is there another explanation? What holds the project back most now: is it writing, review, CI, a model's limit,
   the operator's time, unclear goals? Call it a guess until something shows it. The longest queue isn't always the cause.
4. **List a few things you could do.** Always among them: finish something, stop something, make something simpler, do
   nothing.
5. **Take the simplest that you can defend.** Say why it should work, what you would see if it did, and what would show
   that it didn't.
6. **Write the beads:** few, small, each with a done-when. Park or close what this makes pointless. Put the rest of the
   thought on the strategy bead, not in new beads.
7. **Look again when it has landed.** Did the thing you named change? Keep it, change it, or take it back, and say so on
   the bead in a line.

`fp` finds candidates, not proof. A file that changes often and causes conflicts is worth more than an ugly one that
nobody touches.

## Act, or find out first?

| | |
|---|---|
| cheap, easily undone, plausibly good | do it; it is its own experiment |
| cheap, uncertain, easy to try | the smallest trial that shows something |
| expensive and uncertain | compare the ways, doing nothing among them; find out first only what could change the choice |
| serious if it goes wrong, or not yours to decide | stronger checks, and the operator's yes |

An investigation names the decision it could change, what would change it, and where it stops. If no result would change
what you do, don't investigate. Numbers you don't have, you don't invent: say "more than X would make it worth it".

## Before something large

Only for decisions that cost much or are hard to undo: write down the one assumption that would sink it if it were wrong,
the cheapest way to test that, and the point at which you stop. Ask the advisor to attack it.

## Examples

- **Agents keep failing on work across several areas.** Ways: a higher tier, smaller beads, a clearer done-when. Try one,
  on the next two beads. Don't build a service that classifies tasks.
- **Reviews wait for hours, developers are free.** More developers make it worse. Give the free place to a reviewer.
- **`fp` shows a tangled module that hasn't changed for a year.** Nothing to do. Write nothing.
- **The ready list is empty but for small improvements.** Finish what is open; look whether `OVAL.md` names an outcome
  nothing works towards; if not, leave the places empty and tell the operator so in one line.
- **A new storage format for all saved work.** Hard to undo: compare, trial on a copy, and ask.
