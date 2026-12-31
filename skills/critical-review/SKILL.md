---
name: critical-review
description: Challenge a particular artifact, claim, design or decision by checking its contract, searching for consequential counterexamples and resolving them with evidence. Use as a reviewer, or as a developer checking your own change.
---

# Critical review

Find material weaknesses, then establish whether they are real. Approval is not the objective; improvement and a defensible decision are. Criticism is not evidence, and the number of findings is not a measure of quality.

## 1. Contract and scope

Identify the artifact and its exact revision, the question being decided, the applicable requirements, constraints and commitments. Separate observations from assumptions. Establish what a bad decision would cost, and what uncertainty could change the decision. Avoid broadening the task without reason.

## 2. Discover failure scenarios

Start from the expected outcome, not from the author's conclusion. Independently inspect the artifact and relevant evidence. Ask:

- What would have to be true for the desired outcome to hold? Is each critical assumption supported?
- Where might the guarantee fail: missing cases, changed context, unexpected inputs, interactions, timing, partial failure, conflicting constraints?
- What is omitted altogether? Does a different path or unchanged dependency invalidate the claim?
- What is the worst plausible consequence, particularly an effect that cannot be undone by reverting?
- Is there a simpler, feasible alternative that achieves the same outcome with materially less risk or complexity?

Choose the lenses relevant to the artifact. For plans, check facts about the current system, feasibility, sequencing and assumptions. For implementation, trace callers and state and inspect tests. For strategic decisions, challenge the diagnosis, alternatives and irreversible commitments, not stylistic preferences.

Collect candidate concerns without making premature verdicts. Do not create speculative blockers.

## 3. Attempt to refute

For each material candidate, establish the triggering condition, the path from that condition to the consequence, and the evidence. Check whether the supposed failure is prevented by another layer, a precondition, project policy or a real framework guarantee. Read the sources you cite. Distinguish a newly introduced or worsened problem from unrelated old debt.

If the evidence is inconclusive and the answer could change the action, try the smallest authorised check or experiment that distinguishes the possibilities. Use available evidence first. Do not rerun expensive suites, delegate by default or turn every hypothetical into research.

## 4. Decide

- **Established:** evidence supports a meaningful defect or risk; recommend the smallest action that resolves it.
- **Refuted:** contrary evidence defeats the concern; discard it.
- **Unresolved and material:** describe the missing evidence and the smallest way to settle it; do not represent it as proven or silently approve a required guarantee you cannot establish.
- **Non-material:** do not block progress. Omit trivia and unrelated improvements; route useful follow-ups through the normal channel.

A concrete counterexample beats a model's confidence. An advisor may offer a perspective but must not be treated as proof. A model's agreement is not independent evidence. When review and author disagree, inspect evidence about the disputed claim, rather than seeking consensus for its own sake.

## 5. Stop

Finish when decision-relevant concerns have been resolved or classified, and the next action is clear. Do not re-review unchanged material looking for new objections. If meaningful disagreement persists after a focused attempt, use the existing escalation path. Never waive a required approval or permission barrier because review is expensive.

The caller owns the decision format and authority. Return only useful findings, evidence, remaining uncertainty and the next action through that workflow. Do not create a standalone critique document unless requested. Do not edit an artifact merely because you were asked to review it.
