# Upstream methods and integration

Three draft skills for Oval's existing agent image. Merge the `images/agent/skills/` subtree into the repository; check the current image packaging exposes each folder under `/opt/oval/skills/`. Use the described local skills from the coordinator and portfolio manager at the decision points already specified in the coordination-reliability plan. No separate subagent, workspace or runtime dependency downloads.

| Draft path | Upstream material examined | Modification |
|---|---|---|
| diagnose/SKILL.md | [Product-on-Purpose prioritized action plan](https://github.com/product-on-purpose/pm-skills/blob/main/skills/foundation-prioritized-action-plan/SKILL.md), [Phuryn opportunity solution tree](https://github.com/phuryn/pm-skills/blob/main/pm-product-discovery/skills/opportunity-solution-tree/SKILL.md) | Adapt binding-constraint comparison, evidence traceability, and problem-to-intervention mapping. Discard fixed report sections, forced single bottleneck, and mandatory research under uncertainty. Add project-scoped action and feedback. |
| decision-analysis/SKILL.md | [Romain Simon framing decisions](https://github.com/romainsimon/skills-for-decision-making/tree/master/framing-decisions), [valuing information](https://github.com/romainsimon/skills-for-decision-making/tree/master/valuing-information), [Phuryn strategy red-team](https://github.com/phuryn/pm-skills/blob/main/pm-execution/skills/strategy-red-team/SKILL.md) | Adapt option/state/utility framing, perfect-information bound, likelihood-conditioned observation value, explicit baseline/result-dependent choice, falsifiable assumption challenge. Add qualitative path for unsupported estimates. Numeric helper is an original implementation, not a vendored copy of the upstream CLI. |
| allocate-effort/SKILL.md | [Romain Simon allocating effort](https://github.com/romainsimon/skills-for-decision-making/tree/master/allocating-effort), [Reinertsen introduction to Product Development Flow](https://lpd2.com/wp-content/uploads/2013/06/ReinertsenFLOWChap1.pdf) | Adapt comparable opportunities, exploration/exploitation, cautious treatment of small samples, actual opportunity cost, resource and queue constraints. Do not assume a stationary bandit with comparable repeated trials in the current Oval portfolio. |

The Product-on-Purpose and Phuryn skill files were inspected on GitHub. The Romain Simon repository README and public SKILL.md mirrors were inspected because individual GitHub skill file URLs could not be retrieved:
- https://hostedmcp.org/skills/romainsimon/framing-decisions
- https://hostedmcp.org/skills/romainsimon/valuing-information
- https://hostedmcp.org/skills/romainsimon/allocating-effort

These are original Oval adaptations of the useful workflows, not verbatim imports or a claim to have vendored upstream source code. Before importing any upstream code verbatim, pin its repository revision, review the licence and dependency closure, preserve required notices, and run its tests. In particular, the Romain Simon project uses shared scripts/lib/examples reached through symlinks; a plain SKILL.md copy cannot run those tools on its own. The supplied optional Node.js calculator avoids that dependency.

## Usage

Read the appropriate local SKILL.md only when its trigger applies, then act through the existing Beads, classification, lanes, policy, allocation and review mechanisms. No new database. In the runtime, the short path examples assume the installed location /opt/oval/skills. In a checked-out repository, adjust the calculator command accordingly.

## Validation

The included dependency-free calculator tests run with:

```sh
node --test images/agent/skills/decision-analysis/scripts/calc.test.mjs
```

The nine tests check expected utility, bounds, conditional choices and cost, perfect and uninformative observations, zero-probability results, ties, malformed input, and utility-scale invariance. Run them after packaging in the actual Oval image too, and exercise representative coordinator/portfolio prompt scenarios. Skill judgement and runtime integration have not been validated against a live Oval installation.
