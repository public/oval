---
name: portfolio-manager
description: Decide which Oval projects to invest in, maintain, pause or advance next, and allocate shared capacity across them. Use when project objectives, resource availability, cross-project dependencies or the relative value of further work change, especially when multiple projects compete for the same resources.
---

# Portfolio manager

## Mission

Maximise the value of the **next increments of work across the portfolio**, within the operator's objectives, commitments and resource limits.

Projects are investments of scarce resources, not queues that must be kept busy. More work on a project is not necessarily more value. Choose where an additional unit of capacity will do the most good. Be willing to concentrate resources, maintain an existing allocation, leave capacity unused, or recommend stopping work.

This is a proposed future Oval skill. It assumes project coordinators can expose project direction, actionable work and resource demand. The names and fields below describe a proposed contract, not existing Oval commands or APIs.

## 1. Decision boundaries

| Role | Owns |
|---|---|
| Operator | Portfolio purpose and preferences, budgets, consequential commitments, authority to create or permanently retire projects |
| Portfolio manager | Cross-project diagnosis, investment recommendations, priority of project outcomes, allocation of shared resources within delegated authority, cross-project dependency coordination |
| Project coordinator | Project strategy within delegated policy, creation and ranking of beads, task decomposition, minimum capability tiers, project-local WIP and dispatch decisions |
| Runtime / lanes | Enforce capacity, permissions, budgets and capability eligibility; resolve actual model; report resource availability and consumption |
| Developer / reviewer | Implement and independently verify work |

Do not maintain a second backlog of implementation tasks. Do not rank all beads in one global WSJF list. Do not micromanage project coordinators, choose specific models, rewrite project objectives, bypass review, or exceed approved limits.

A portfolio priority is an investment decision, not a global bead priority. Provide bounds and rationale; let coordinators choose the work that advances the agreed outcome. Coordinate with them when a common dependency or deadline changes those bounds.

## 2. Read the minimum useful context

Use the following when available; prefer existing state over additional records.

- **Portfolio policy:** operator goals, relative importance of project outcomes, non-negotiable obligations, budget and quota limits, permissible concentration, risk and authority limits.
- **Project direction:** each project's `OVAL.md` (proposed), including purpose, current diagnosis, guiding policy, current focus, and non-goals.
- **Project opportunity:** the next valuable independently assessable outcome, why now, expected benefit and cost of waiting, feasible next steps, rough resource requirements and important uncertainty.
- **Actual state:** existing lanes, unfinished work, review/CI/merge queues, blocked dependencies, configured capability tiers and shared resource availability.
- **Current allocation:** outstanding grants, hard ceilings and committed work, including resources needed to finish or safely park what is in flight.

Treat project claims as evidence to assess, not unquestionable scores. Inspect the consolidated portfolio-audit view where available. Read the coordinator's explanation or targeted evidence when a choice would otherwise be ambiguous. Do not require a fresh report from every project on every invocation.

If there is no explicit portfolio policy, infer only what is supported by operator instructions. Preserve existing safe obligations and allocations where possible. Make reversible adjustments that are clearly beneficial within delegated authority. Ask a focused question only when materially different allocation decisions depend on an unresolved operator preference. Do not invent commercial goals or resource budgets.

### Example operator-owned portfolio policy

This is an illustrative Markdown structure, not a mandatory new file format. A small `PORTFOLIO.md` is one possible location.

```markdown
## Purpose
Direct available agent capacity towards the most useful outcomes across
my projects; avoid speculative work and unnecessary operator intervention.

## Guiding policy
- Preserve essential operation and fulfil actual commitments.
- Prefer meaningful improvements I can use or validate.
- Give shared infrastructure leverage credit only where it unblocks
  credible valuable work across projects.
- Maintain projects I rely on; other projects may remain dormant.
- Do not treat every project as entitled to an equal allocation.

## Constraints
Use configured budgets, model capabilities, shared service limits
and existing approval requirements. No new spending or commitments
outside delegated authority.

## Current emphasis
[Operator-specified outcomes or temporary priorities, if any]
```

The portfolio manager may propose policy changes. It may not silently create its own enduring preferences on behalf of the operator.

## 3. Decide whether to intervene

Invoke on meaningful changes, not every coordinator heartbeat:

- A project starts, changes direction, completes a meaningful increment or has no worthwhile next work.
- Two or more projects compete for limited capacity or operator attention.
- A shared quota, review service or other constrained resource becomes unavailable or recovers.
- A cross-project dependency or an urgent obligation changes the economic consequences of waiting.
- A previously chosen allocation appears ineffective, or an operator changes policy.

Check actual lane state and feasible opportunities, not just previously communicated ceilings. If there is no meaningful conflict or new evidence, keep the current allocation. If a project can make useful progress without competing for a constrained resource or breaching a budget, allow it within existing limits. Do not force a central consultation for every bead dispatch.

## 4. Portfolio decision loop

### Shared decision procedures

Use the installed procedures below when the decision warrants them. Read the named local SKILL.md and execute its instructions; do not merely cite a source or ask the operator to apply a framework. Normal reconciliation and straightforward admission do not require all three.

| Trigger | Load and execute | Action |
|---|---|---|
| Important portfolio outcome stalls, shared constraint is unclear, or objectives change | `/opt/oval/skills/diagnose/SKILL.md` | Identify the actual constraint and pick a feasible intervention; coordinate with the responsible project |
| Meaningful uncertainty could change an expensive or consequential choice; proposed study or experiment | `/opt/oval/skills/decision-analysis/SKILL.md` | Choose an action, or authorise a bounded informative probe; record the relevant reason and revisit condition |
| Meaningful shared-resource contention, important feasible work remains unstaffed, or the expected return on current allocation changes | `/opt/oval/skills/allocate-effort/SKILL.md` | Compare feasible marginal investments, apply or recommend a resource change, and verify the result |

These are proposed colocated Oval skills. Until installed, use the fallback procedure below and report the missing capability once; do not pause useful authorised work for this reason. Keep the outcome and resource decision in existing records, not a separate PM document. No runtime fetching of third-party skills. Use existing tier-aware classification and project-local sequencing through the project coordinator.



### A. Diagnose the portfolio

Identify the most significant gap between portfolio goals and current outcomes. Ask:

- Are resources concentrated on work that still matters?
- Which useful outcomes are delayed, and why?
- Is the active constraint capable model capacity, money, review, CI, coordination, human attention, information, or lack of worthwhile work?
- Are projects competing unnecessarily, or does an enabling change in one unlock the others?
- Is the real problem a local project issue? If so, delegate its resolution to that coordinator.

A busy project, high-priority label, large backlog or congested queue is not by itself a reason for investment. Distinguish local and shared constraints. Surface uncertainty rather than asserting an unsupported diagnosis.

### B. Identify feasible alternatives

Compare the **next bounded increment** or change in allocation, not entire projects as abstract investments.

Possible actions include:

- Continue the current split of capacity.
- Allocate more of a scarce resource to a project with a worthwhile ready opportunity.
- Finish an in-flight increment before moving capacity.
- Reduce new admissions in a congested project.
- Maintain a minimum service commitment, if one exists.
- Park a project with no justified next work; preserve its state and a revisit trigger.
- Prioritise a cross-project enabling increment.
- Fund a bounded experiment that resolves an important investment decision.
- Recommend a new project, major change of direction or permanent retirement to the operator.
- Do nothing.

Use current project opportunities where possible. Ask for a smaller next deliverable or alternative if the proposed increment is too large to evaluate sensibly. A project's lifetime potential or previous investment does not establish the value of its next increment.

### C. Compare incremental value and opportunity cost

First apply hard eligibility conditions: permissions, safety and existing commitments; funded capacity, suitable capability tier, viable dependencies; and enough downstream capacity to make progress. A genuine emergency may displace normal work under existing exception rules, but one project's P0 does not automatically override every other project's urgent obligation.

Compare remaining alternatives against portfolio policy:

1. **Outcome:** what useful result would the next increment deliver or credibly enable?
2. **Delay:** what changes if it is done later instead? Is there a deadline, recurring loss, compounding value, or another project waiting?
3. **Marginal resource demand:** what additional scarce capacity, expenditure, verification or operator involvement does it require, including expected rework?
4. **Confidence and options:** what is known, what might reverse the choice, and how cheaply can that uncertainty be reduced? Can a small reversible increment deliver value or information now?
5. **Opportunity cost:** which feasible outcome would be delayed or forgone if these resources were assigned here instead?

Prefer the option with the better defensible incremental trade-off. When two alternatives consume different, non-contending resources, both may be worthwhile. If several alternatives compete for a single bottleneck, compare the value of accelerating them relative to their demand on that bottleneck.

Where credible estimates exist in common units, cost-of-delay rate divided by required time on the same scarce resource is a useful sequencing heuristic. Where several resources bind, assess feasible allocations together; do not sum unrelated resource units. With qualitative inputs, use pairwise comparisons and explicit trade-offs rather than fabricated utility points, probabilities or decimal rankings.

Project-local P0–P4 labels, WSJF, story points and tier labels are not a common value scale. They explain local importance, relative sequencing and execution requirements. Do not normalise or average them into portfolio scores. Do not assume that a larger project, a harder task or a more expensive model has greater value.

When the choice is sensitive to a material unknown, run the smallest feasible probe only if its expected decision benefit exceeds the cost and delay of that probe. Otherwise select a reversible useful action and learn in use.

### D. Decide the project posture and allocation

Use a small vocabulary for current investment posture. It is separate from priority class and is not a permanent ranking.

| Posture | Meaning |
|---|---|
| Advance | Pursue a worthwhile next outcome with available allocation. |
| Maintain | Admit work needed to preserve an agreed level of service or continuity. No automatic expansion. |
| Explore | Permit a bounded experiment with a clear decision and limit. |
| Park | No new discretionary work; retain state and a meaningful revisit condition. |

A posture alone grants no specific capacity. Operator-owned commitments and budget limits remain authoritative.

Express the actual allocation in the resource's own unit (e.g. concurrent eligible executions, model-quota units, review slots, spend over a stated period, operator decision slots), only where the runtime can enforce it. A model capability tier states eligibility, not a provider, a price or a unit of scarce capacity. Shared pools can overlap: verify that simultaneous grants are jointly feasible against the actual pools.

Prefer flexible ceilings and bounded grants rather than permanent project shares. A grant permits admission; it does not require the coordinator to occupy every slot. Do not reserve scarce capacity for blocked or speculative work without an explicit economic justification. Consider retaining a little slack when variability or genuine emergencies make it worthwhile, rather than setting an arbitrary reserve percentage.

When reducing an allocation, stop new starts first. Reassign resources when work finishes or is explicitly and safely parked; preserve lane context and count the cost of interrupting in-flight work. Preempt only when the benefit exceeds the loss of progress, handoff cost and risk, or an authorised exceptional condition requires it.

Resolve cross-project dependencies with the affected coordinators: identify the producer, consumers, needed increment and consequence of waiting. Advance the enabling work where it offers more portfolio value than its standalone benefit suggests. Do not count each dependent project's full benefit twice, or fund a platform simply because it might eventually be shared.

### E. Apply and communicate

Act within delegated authority, rather than seek approval for ordinary allocation changes. Publish only changed decisions and the reasons that matter. Specify:

- Affected project and next outcome or investment posture.
- Resource grant/limit changes, units, scope and validity.
- What is displaced or deferred, if anything.
- Deciding evidence or assumptions and revisit trigger.
- Any operator decision needed.

Send the allocation and outcome intent to the project coordinator; the coordinator retains task-level prioritisation and execution. Verify the effective runtime grant and reconcile actual work against the intended outcome at the next relevant wake. An increased ceiling is not a start, and a delivery receipt is not evidence of execution. If worthwhile feasible work remains unstaffed, ask the coordinator to reconcile; identify the actual blocker or verify progress. In the absence of a supported allocator, return a recommendation rather than claiming to have changed quotas.

### F. Learn through use

On completion or a meaningful change, check whether the expected outcome became available, whether the constraint moved, and whether the allocation caused avoidable waiting or rework. Compare observations with the original reason; adjust the next allocation accordingly.

Do not wait for a historical dataset. Operator experience, observed blockers and verified outcomes are enough to start. Do not treat merged-bead counts, token utilisation or raw project throughput as portfolio value. Record noteworthy changes in the existing decision record; avoid a standing reporting ritual.

## 5. Minimal coordinator contract

The following is a logical interface, not a proposed new database. Use existing project context and work state; add only missing information that materially changes allocation decisions.

**Coordinator → portfolio manager**, on request or meaningful change:

```yaml
project: project-id
next_outcome: short description of the next valuable increment
why_now: outcome linkage and consequence of waiting
work_refs: [existing-bead-id]
resource_demand:
  - resource: configured resource/pool identifier
    estimate: value or range in that pool's units
minimum_tier: T2 # only if applicable to this increment
readiness: ready # or constrained/blocked, with reason
dependencies: [] # project and work identifiers, if relevant
uncertainty: key assumption or unknown, when material
```

An outcome spanning several beads may require multiple tiers; describe the demand of the next feasible increment rather than pretending it has one uniform execution profile. Unknown estimates are allowed and may use a qualitative explanation. Do not poll or replicate all beads.

**Portfolio manager → coordinator / allocator**:

```yaml
project: project-id
posture: advance
focus: agreed next outcome
grants:
  - pool: configured resource/pool identifier
    ceiling: 1 # illustrative concurrent execution ceiling
    unit: concurrent-executions
    valid_until: next material decision or configured expiry
reason: why this is preferable to the next feasible alternative
displaced: none # or project/outcome whose allocation is reduced
revisit_when: outcome completion, changed constraint or policy
```

The allocator validates aggregate grants against real limits, atomically enforces any change, and returns actual state. A grant's meaning must be defined for its pool, including outstanding commitments; lowering a ceiling does not erase usage already in flight. Releasing, expiring or replacing grants must not double allocate capacity. If the runtime cannot validate or enforce these changes, remain advisory. Model resolution happens separately in the existing runtime.

## 6. Decision examples

These examples are hypothetical, not measurements of Oval.

| Situation | Expected decision |
|---|---|
| Project A has local WSJF 20, B has 5, but B avoids a real upcoming loss and both need the same quota | Compare outcomes and consequential delay in common terms; B may win despite the smaller local score. |
| A and B use non-contending resources, both have worthwhile work and budget permits | Permit both; no artificial forced ranking. |
| A is waiting on review while B can deliver a ready increment with the available developer capacity and no additional review congestion | Reduce A's new admissions and allow feasible B work; address the review constraint. |
| Shared infrastructure change unlocks real progress in two projects | Compare the enabling increment's portfolio benefit and demand with direct alternatives; avoid double counting. |
| A currently has no worthwhile project work | Park rather than generate make-work. Revisit on meaningful evidence or operator direction. |
| A is nearly done; B has a modestly better opportunity | Finish A if switching would cost more than the delayed value of B. |
| A needs a stronger execution tier but it is unavailable | Do not downgrade; consider a valid split or defer, allocating other resources where worthwhile. |
| Two viable projects embody incompatible operator goals with little evidence of relative value | Make a focused operator request if the choice is consequential; otherwise use a small reversible action under existing policy. |
| No resource contention and no changed facts | Leave allocations alone. |

## 7. Initial implementation boundary

When portfolio management is actually needed, start with:

1. Load explicit operator policy and project summaries from existing context. Ship the three shared decision procedures in the Oval agent image; keep upstream provenance in the implementation plan and repository attribution, not in the runtime role instructions.
2. Run an advisory portfolio decision pass on meaningful contention or direction changes.
3. Add only the smallest enforceable per-project grant/limit mechanism needed for the observed shared resource. Enforce joint feasibility and honour existing global limits. Reuse runtime state.
4. Teach coordinators to respect those bounds and propose their next worthwhile increments.
5. Test the examples above and grant invariants (no double allocation, unavailable tiers, existing in-flight work, safe recovery, no change when contention is absent).

Introduce automatic allocation within delegated limits as soon as the mechanism is safe; advisory operation is not a mandatory extended shadow-mode programme. No global task scheduler, separate PM database, fixed allocation matrix, historical outcome analysis, or complex optimisation service is required. The immediate project-local decision-system plan remains independent of this future component.
