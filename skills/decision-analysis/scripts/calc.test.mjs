import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from './calc.mjs';
const base = {
  actions: ['implement', 'wait'],
  states: [
    { id: 'easy', prior: .5, utility: { implement: 4, wait: 0 } },
    { id: 'hard', prior: .5, utility: { implement: -8, wait: 0 } }
  ]
};
const withObservation = (pos, neg, cost = .4) => ({
  ...base, observation: { cost, outcomes: [
    { id: 'positive', likelihood: { easy: pos, hard: neg } },
    { id: 'negative', likelihood: { easy: 1 - pos, hard: 1 - neg } }
  ]}
});
const close = (x, target) => assert.ok(Math.abs(x - target) < 1e-9, x + ' != ' + target);
test('expected utility and perfect-information bound', () => {
  const r = evaluate(base);
  assert.deepEqual(r.bestActions, ['wait']);
  close(r.margin, 2); close(r.evpi, 2);
});
test('informative probe, conditional decisions and cost', () => {
  const r = evaluate(withObservation(.9, .1)).observation;
  close(r.evsi, 1.4); close(r.net, 1);
  assert.equal(r.changesDecision, true);
  assert.deepEqual(r.outcomes.map(x => x.bestActions), [['implement'], ['wait']]);
});
test('perfect information attains EVPI', () => {
  const r = evaluate(withObservation(1, 0, 0));
  close(r.observation.evsi, r.evpi);
});
test('uninformative probe has no value and costs effort', () => {
  const r = evaluate(withObservation(.5, .5)).observation;
  close(r.evsi, 0); close(r.net, -.4);
  assert.equal(r.changesDecision, false);
});
test('zero-probability observation does not switch decisions', () => {
  const r = evaluate(withObservation(1, 1)).observation;
  assert.equal(r.outcomes[1].probability, 0);
  assert.equal(r.outcomes[1].contribution, 0);
  close(r.evsi, 0);
});
test('ties are supported without a spurious margin', () => {
  const r = evaluate({ ...base, states: base.states.map(s => ({
    ...s, utility: { implement: 0, wait: 0 }
  })) });
  assert.deepEqual(r.bestActions, ['implement', 'wait']); close(r.margin, 0);
});
test('rejects invalid priors, likelihoods and missing utilities', () => {
  const bad = structuredClone(base); bad.states[0].prior = .3;
  assert.throws(() => evaluate(bad), /sum to one/);
  const bad2 = withObservation(.9, .1);
  bad2.observation.outcomes[1].likelihood.easy = .3;
  assert.throws(() => evaluate(bad2), /sum to one/);
  const bad3 = structuredClone(base); delete bad3.states[0].utility.wait;
  assert.throws(() => evaluate(bad3), /keys must match/);
});
test('rejects negative cost and nonfinite utilities', () => {
  assert.throws(() => evaluate(withObservation(.9, .1, -1)), /negative/);
  const bad = structuredClone(base); bad.states[0].utility.wait = Infinity;
  assert.throws(() => evaluate(bad), /finite/);
});
test('positive affine changes of utility preserve choices and scale information value', () => {
  const input = withObservation(.9, .1);
  const scaled = structuredClone(input);
  for (const state of scaled.states) for (const a of scaled.actions) state.utility[a] = 2 * state.utility[a] + 7;
  scaled.observation.cost *= 2;
  const r = evaluate(input), r2 = evaluate(scaled);
  assert.deepEqual(r.bestActions, r2.bestActions);
  close(r2.evpi, 2 * r.evpi); close(r2.observation.net, 2 * r.observation.net);
});
