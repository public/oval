# Deterministic decision calculator

The included Node.js script computes expected utility, perfect-information value, and value of a proposed observation. It is an original small implementation of the decision-table method; no third-party dependencies are required.

Use only for finite-state, single-decision models with the same feasible action set before and after observation. For different risks, delays, constraints or sequential actions, model the actual alternatives or use qualitative decision analysis. The observation itself must not change the underlying outcomes. Costs are in the same utility units as the outcome table. Do not deduct costs already included in utilities twice.

Input file example (hypothetical):

```json
{
  "actions": ["implement", "wait"],
  "states": [
    {"id": "easy", "prior": 0.5, "utility": {"implement": 4, "wait": 0}},
    {"id": "hard", "prior": 0.5, "utility": {"implement": -8, "wait": 0}}
  ],
  "observation": {
    "cost": 0.4,
    "outcomes": [
      {"id": "positive", "likelihood": {"easy": 0.9, "hard": 0.1}},
      {"id": "negative", "likelihood": {"easy": 0.1, "hard": 0.9}}
    ]
  }
}
```

Run:

```sh
node /opt/oval/skills/decision-analysis/scripts/calc.mjs decision.json
```

The observation is optional. The program prints JSON with the ranking, best actions (including ties), margin, EVPI and optional EVSI, net information value, and the best action set for every possible observation. Inspect joint likelihoods and posterior choices, not just the net number. In the example, waiting is best immediately (utility 0), EVPI is 2, gross EVSI is 1.4, and net EVSI is 1.0. Positive evidence favours implementation; negative evidence favours waiting.

Invalid probabilities, missing action-state values, mismatched keys, nonfinite numbers and negative observation costs produce errors. Probabilities must add to one within a small numerical tolerance. Zero-probability observations are explicitly represented and have no decision consequence. If utility assumptions are uncertain, rerun with alternative defensible inputs. A positive net value is conditional on the model and its assumptions, not automatic permission to execute a probe.
