---
name: allocate-effort
description: Allocate scarce capacity across competing valuable outcomes and decide whether to continue, concentrate, explore, defer or park. Use when projects compete for resources, a valuable ready outcome is not advancing, or an allocation has become ineffective.
---

# Allocate effort

Allocate the next useful increment of capacity, not equal shares of agent activity. Work in the scope delegated to you: the portfolio manager compares projects; coordinators use existing project-local priorities and lane admission.

## 1. Inspect the real situation

Read governing objectives, project postures, constraints and latest available portfolio-audit or lane-audit state. Check actual executing, admitted, waiting, blocked and completed work, not just communicated ceilings.

Identify the resource being contested: eligible model capacity, compute, verification, CI, merge, money, or operator attention. State its units and availability. Check whether the resource truly limits progress. If there is no contention, allow independently worthwhile work within the actual constraints; do not fabricate a ranking or reserve.

Read `/opt/oval/skills/diagnose/SKILL.md` if the constraint or objective is unclear. Unknown capacity is not zero and not unlimited. Do not promise unverified capacity.

## 2. Define comparable next investments

For each serious candidate, identify:

- A next independently useful or verifiable outcome, not the whole project.
- The additional resources needed, in the relevant pool's units, to deliver it.
- The consequence of delay and value it delivers or unlocks.
- The uncertainty and conditions for feasible execution.
- The cost of interrupting, switching or deferring other useful work.

Include maintaining the allocation, completing an in-flight increment first, and leaving capacity free where appropriate.

Compare marginal value, not sunk cost or historical volume of work. A project that has received little effort is not necessarily poor; a project that has received much effort is not necessarily worth further investment. Avoid duplicating the same benefit across enabling work and downstream dependants.

## 3. Choose an allocation

First exclude infeasible alternatives: paused projects, unmet hard constraints, unsuitable capability tiers, prohibited access, required but missing approvals and work without a feasible next step.

When a single pool is binding and outcomes can be compared on a common defensible value scale, compare the incremental benefit of accelerating an outcome against its additional demand on that pool. A cost-of-delay rate divided by required bottleneck time can guide sequencing when those units are comparable. For multiple constraints compare jointly feasible allocations; never sum unlike resource units.

When no common numerical scale exists, compare candidates directly against portfolio policy. Ask which actual outcome the next unit of resource would advance, and which other outcome would be displaced. Use existing project-local WSJF within a project. Do not compare or normalise WSJF numbers between projects.

Check whether there is a better way to free value: finishing a review, resolving a dependency, removing a capacity blocker, or reducing the work batch. Adding developers to an already congested downstream stage is not necessarily useful.

### Exploration versus exploitation

Concentrate capacity where there is a credible opportunity for superior value; do not spread it evenly by default. Equally, do not write off an uncertain opportunity solely because a small trial produced no successes. A lack of observations is not proof of bad returns.

If the decision might benefit from learning about a challenger, define a bounded trial, its next observable result, and the allocation you would change. Apply `/opt/oval/skills/decision-analysis/SKILL.md` when deciding if further information is worth the cost. Protect existing commitments and only divert resources when the experiment is worthwhile.

Repeated comparable investment opportunities may justify a statistical allocation method. Only use a bandit method when outcomes are genuinely repeatable and comparable, feedback is timely, payoff rates reasonably stable, opportunities simultaneously available or schedulable, and units and values defined. Observed success counts or rates need appropriate priors; small samples and zero wins are not conclusive; a win's value can differ between options. A change of regime may invalidate historical counts.

For this single-user, heterogeneous-project portfolio, default to qualitative incremental comparison and bounded learning. Do not calculate Thompson sampling shares from invented trials, raw merge counts or unlike outcomes. A numerical bandit optimiser is intentionally not required for this skill.

## 4. Apply and reconcile

Record the smallest useful decision:
 
    Pool and binding constraint:
    Chosen project/outcome and resource change (units, scope):
    Displaced alternative, if any:
    Why this trade-off is preferable:
    Expected incremental outcome:
    Revisit condition:

A grant is an admission limit, not a mandate to fill the slots. The runtime must validate joint feasibility and enforce actual limits; do not claim that an advisory change was enforced. A stronger model tier describes eligibility, not a resource unit. Let the existing resolver select the concrete model.

Do not interrupt productive in-flight work for a marginal gain. When reducing admission, stop new starts first and release capacity at a safe checkpoint unless an authorised urgent condition requires otherwise.

Within your delegated authority, apply the change without unnecessary permission seeking. In the portfolio role, send intent and limits to the coordinator, then check actual dispatch or the concrete blocker on the next relevant wake. The coordinator owns individual bead selection. If no meaningful change is warranted, retain current allocation; do not generate a report just to justify doing nothing.

## Examples

- P1 Wicket has a feasible release preflight and an eligible idle lane, while P2 Footprint has useful work on non-contending resources. Advance both; do not preempt Footprint simply because it has more awake agents.
- A project has no developers awake because its exact candidate is awaiting CI. Consider other independently useful ready work; if none is feasible, wait and free the capacity rather than manufacture tasks.
- An interesting new project has little evidence of return. A cheap bounded experiment may be worthwhile; indefinite speculative implementation is not.
