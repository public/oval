---
name: decision-analysis
description: Choose an action when important alternatives, uncertainty or risk could change the decision. Use to compare options, challenge consequential assumptions, decide whether a probe is worth doing, or recover from a failed intervention.
---

# Decision analysis

Make a choice. Research, waiting and doing nothing are choices too, with costs. Use the quantitative path only when its inputs are defensible.

## 1. Frame the decision

State what must be decided now and the outcome it should improve. Identify existing commitments, authority, hard limits and unacceptable consequences; exclude options that violate them.

List the genuinely feasible actions, including the current/default action. Consider a reversible partial step when it preserves options. Fix the horizon and compare resulting outcomes consistently, including the costs of action, delay, rework, verification and switching.

State the material unknown that could reverse the choice. Separate it from routine implementation detail. Where competing explanations matter, describe a few mutually exclusive, collectively exhaustive states. Label evidence, estimates and assumptions.

## 2. Compare options

Default to a qualitative comparison of expected benefit, cost, time, risk and reversibility. Identify any dominated actions. Ask what would need to be true for the runner-up to become preferable. Express a break-even condition or range where useful.

Choose a clear, reversible, worthwhile action now when the remaining uncertainty is unlikely to alter it. If options are effectively tied, prefer the simpler, cheaper or more reversible one. Uncertainty alone is not a reason to defer.

### Numerical path (if supported)

Use a single common utility scale for the decision. Utilities describe complete consequences over the relevant horizon, not labels, arbitrary WSJF points or raw revenue if that ignores risk. Hard safety and permission limits remain constraints and cannot be traded against expected utility.

For each state s, provide a supported prior P(s), and for every action a, give its utility U(a,s). Select the feasible action with the largest expected utility:

    EU(a) = sum_s P(s) * U(a,s)

Use the included deterministic calculator; do not estimate the arithmetic in prose:

    node scripts/calc.mjs decision.json

`scripts/` is in this skill's folder: give its full path when you run it from elsewhere.

Read `references/calculator.md` for input format and output. Compare the gap to the runner-up and vary pivotal inputs within defensible bounds. Report when plausible assumptions change the ranking. The calculator only handles the supplied model; it cannot invent reliable utilities, probabilities, or feasibility.

If the calculator is unavailable or the inputs are unsupported, use the qualitative path rather than fabricate a numerical answer.

## 3. Challenge the important assumption

For a consequential decision, identify the assumption whose failure would materially change the preferred action. State the strongest reason it might hold, then the strongest relevant evidence against it. Do not invent risks.

Specify a concrete condition under which you would stop, switch or narrow the intervention. A forecast can be a checkable expected event, a range or a probability when support exists. Do not require a forecast for every routine action.

## 4. Decide whether learning is worth the cost

Before authorising an investigation, state:

- What would you normally do without the new evidence?
- What observation could change that action?
- What would you do after each plausible result?
- What would the observation cost, including the opportunity cost of waiting?

If the same action would remain best across all plausible observations, the proposed information has no decision value for this choice. Do not schedule the study as diligence. Safety/verification requirements still apply independently.

If numerical inputs are supported, calculate the perfect-information upper bound before analysing a real probe:

    EVPI = sum_s P(s) * max_a U(a,s) - max_a EU(a)

An observation that does not alter the underlying decision model cannot provide more value than this upper bound. If even perfect information is worth less than the probe's cost, reject the probe.

For a candidate observation, estimate P(o|s) honestly for each possible result o. Use the calculator to compute the expected utility of choosing after learning, less the best immediate expected utility, and subtract the direct cost plus cost of delay in the same utility units. Read its per-result preferred action and probability. Do not assume a weak test is a perfect oracle. Precommit to the result-dependent choice, subject to new constraints or material facts.

When numerical inputs are not credible, choose a cheap reversible action or a probe only when you can describe a plausible result that would alter a consequential decision. Bound its scope and time. Repeated research without a new decision is not progress.

## 5. Decide and act

In the existing bead/strategy/allocation record, retain only what makes the decision reviewable:

    Decision and selected action:
    Main alternatives and why not:
    Deciding evidence or assumption:
    Probe (only if selected): limit, result -> action
    Expected result and revisit/stop condition:

If within authority, carry out the action or file and dispatch the smallest worthwhile bead through the normal lane workflow. If not, make the specific approval request required by existing policy and advance unaffected work. Do not produce a formal decision memo by default.

## Examples

- Neither outcome of a performance study would change an already-agreed migration decision. Reject that study; continue necessary verification.
- A forecast of scarce CI capacity could make a large change uneconomic. Compare a small independent change, waiting, and the full change; investigate only the input that could alter the choice.
- A lower-tier model's prototype is cheap to retry and easy to verify. Try it if the consequences are low; use stronger reasoning upfront when expected rework or risk justifies it.
