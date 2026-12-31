---
name: diagnose
description: Find what is limiting a project or portfolio outcome and choose the next useful intervention. Use when progress stalls, ready work runs low, an important goal changes, recurring friction appears or an intervention fails.
---

# Diagnose

Produce a defensible next action, not a strategy document. Prefer an inexpensive reversible action with a plausible benefit to an investigation that cannot change the decision.

## 1. Establish the outcome

Read the applicable operator-owned policy, current strategy and available state. For a project use the "Project direction" section in its AGENTS.md, strategy bead, Beads and lane-audit; for a portfolio use the available portfolio state. Do not invent goals or require a particular metric if the outcome is already clear.

State in one sentence what should become true and how you would recognise useful progress. Distinguish an outcome from a proposed feature or implementation. If a real conflict in operator preferences prevents a consequential choice, ask only about that conflict. Continue with unaffected work.

## 2. Find the limiting problem

Inspect the existing evidence relevant to the outcome: ready and blocked beads, work in progress, developer state, exact CI/review/merge results, operational constraints, direct user feedback and relevant source or Footprint findings.

For each plausible obstacle, ask:

- What useful outcome is delayed?
- What indicates this obstacle is causal, rather than merely associated?
- If we removed it, could the system make meaningful additional progress?
- Would another constraint still prevent that progress?

Separate observed facts from hypotheses and unknowns. Refer to the actual bead, result, source location or message when it matters. A large queue or idle agent count is not by itself a diagnosis.

Compare the most plausible competing constraints. Select the present limiting problem if evidence supports it; otherwise use a provisional diagnosis. Constraints can differ by outcome, resource or time horizon. Do not force one universal bottleneck, or treat uncertainty as a requirement for more research.

## 3. Choose an intervention

Follow the chain:

    Desired outcome -> obstacle/opportunity -> feasible interventions -> useful next action

Consider the existing work first: finish, unblock, simplify, change sequencing, reduce incoming WIP or make use of capacity already available. If the obstacle lies outside the project, identify the responsible coordinator or authorised operational path.

Where a constraint is binding, try to make better use of its existing capacity and avoid burdening it with low-value work before adding capacity. Improve or elevate that resource when the smaller intervention is insufficient. Reassess after the constraint moves.

Consider different ways to improve the outcome, not merely variations of the first proposed feature. Include continuing current work, doing nothing or stopping an ineffective intervention when these are realistic alternatives. Prefer the smallest independently useful or verifiable change, taking handoff and review costs into account.

- Clear, cheap, reversible intervention: act.
- Material uncertainty that could reverse the choice: read and apply `/opt/oval/skills/decision-analysis/SKILL.md`; choose an action or a bounded informative probe.
- Genuine competition for a shared resource: the portfolio manager applies `/opt/oval/skills/allocate-effort/SKILL.md`.
- Work not worth doing now: defer or park it, with the condition that would change that judgement.

A blocked high-priority bead does not imply that the project is blocked. Find independent useful progress when feasible. Never create work simply to fill capacity.

## 4. Make the result operational

Return only the fields needed for the caller to act:

    Outcome:
    Limiting problem (observed or provisional):
    Evidence / key assumption:
    Chosen next action:
    What it displaces or defers:
    Observable success / stopping condition:
    Revisit trigger:

If you are the responsible coordinator, update the existing strategy bead when direction materially changes. Create or revise a small bead with acceptance criteria, classify and admit it through the existing lanes workflow if justified. Do not create a diagnosis artefact for every turn. If you are the portfolio manager, send outcome intent to the responsible coordinator and verify that the next action is advancing, without taking over its beads.

Return a real blocker and owner when action is outside your authority. Respect pause state, independent review, access and budget constraints.

## Examples

- Four developer lanes are available but review is congested. Do not start four more jobs; clear or reduce demand on review. Test whether faster review actually advances integration.
- A CI prerequisite prevents a change from merging. Another independent, valuable increment is ready. Advance it within existing limits; do not wait for the entire project to unblock.
- Code is unattractive but causes no observed or credible material problem. Do not create a refactoring bead just to exercise autonomy.
- Repeated operator intervention is needed to wake coordinators. Try a small durable wake mechanism and check whether normal work advances without the operator.
