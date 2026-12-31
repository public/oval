// Original finite-state expected utility / information-value calculator.
// No dependencies; run with Node.js.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const sum = xs => xs.reduce((a, x) => a + x, 0);
function assert(ok, message) { if (!ok) throw new Error(message); }
function number(x, label) {
  assert(typeof x === 'number' && Number.isFinite(x), label + ' must be finite');
  return x;
}
function prob(x, label) {
  number(x, label);
  assert(x >= 0 && x <= 1, label + ' must be between 0 and 1');
  return x;
}
function distribution(xs, label) {
  assert(Math.abs(sum(xs) - 1) <= 1e-10, label + ' must sum to one');
}
function ids(xs, label) {
  assert(Array.isArray(xs) && xs.length > 0, label + ' must be a nonempty array');
  assert(xs.every(x => typeof x === 'string' && x.trim().length > 0),
    label + ' must contain nonempty string identifiers');
  assert(new Set(xs).size === xs.length, label + ' must contain unique IDs');
  return xs;
}
function keys(obj, expected, label) {
  assert(obj && typeof obj === 'object' && !Array.isArray(obj), label + ' must be an object');
  assert(Object.keys(obj).length === expected.length &&
    expected.every(k => Object.hasOwn(obj, k)), label + ' keys must match identifiers');
}
function rank(actions, scores) {
  const ranking = actions.map((action, i) => ({
    action, utility: number(scores[i], action + ' computed utility')
  })).sort((a, b) => b.utility - a.utility);
  const best = ranking[0].utility;
  const tol = 1e-10 * Math.max(1, Math.abs(best));
  return { ranking, bestActions: ranking.filter(x => best - x.utility <= tol)
    .map(x => x.action), best, margin: ranking.length > 1
    ? number(best - ranking[1].utility, 'computed margin') : null };
}
function nonnegative(x, tol, label) {
  number(x, label); assert(x >= -tol, label + ' negative beyond rounding tolerance');
  return Math.max(0, x);
}

export function evaluate(input) {
  assert(input && typeof input === 'object', 'input must be an object');
  const actions = ids(input.actions, 'actions');
  assert(Array.isArray(input.states), 'states must be an array');
  const stateIds = ids(input.states.map(s => s?.id), 'states');
  const ps = input.states.map(s => prob(s.prior, s.id + ' prior'));
  distribution(ps, 'state priors');
  const u = input.states.map(s => {
    keys(s.utility, actions, s.id + ' utility');
    return actions.map(a => number(s.utility[a], s.id + '/' + a));
  });
  const baseline = rank(actions, actions.map((_, a) =>
    sum(ps.map((p, s) => p * u[s][a]))));
  const perfect = sum(ps.map((p, s) => p * Math.max(...u[s])));
  const tol = 1e-9 * Math.max(1, Math.abs(perfect), Math.abs(baseline.best));
  const evpi = nonnegative(perfect - baseline.best, tol, 'EVPI');
  const output = { ...baseline, evpi };
  if (!Object.hasOwn(input, 'observation')) return output;
  const o = input.observation;
  assert(o && typeof o === 'object', 'observation must be an object');
  const cost = number(o.cost, 'observation cost');
  assert(cost >= 0, 'observation cost cannot be negative');
  assert(Array.isArray(o.outcomes), 'outcomes must be an array');
  ids(o.outcomes.map(x => x?.id), 'outcomes');
  const likelihoods = o.outcomes.map(x => {
    keys(x.likelihood, stateIds, x.id + ' likelihood');
    return stateIds.map(s => prob(x.likelihood[s], x.id + '/' + s));
  });
  for (let s = 0; s < stateIds.length; s++) {
    distribution(likelihoods.map(l => l[s]), 'likelihoods for ' + stateIds[s]);
  }
  // Unnormalised posterior scores avoid dividing by tiny probabilities for EVSI.
  const results = o.outcomes.map((x, i) => {
    const weights = ps.map((p, s) => p * likelihoods[i][s]);
    const probability = sum(weights);
    if (probability === 0) return { outcome: x.id, probability, bestActions: [], contribution: 0 };
    const conditional = rank(actions, actions.map((_, a) =>
      sum(weights.map((w, s) => (w / probability) * u[s][a]))));
    return { outcome: x.id, probability, ...conditional,
      contribution: number(probability * conditional.best, 'outcome contribution'),
      requiresSwitch: !conditional.bestActions.some(a => baseline.bestActions.includes(a)) };
  });
  const informed = sum(results.map(x => x.contribution));
  const infoTol = 1e-9 * Math.max(1, Math.abs(informed), Math.abs(perfect), Math.abs(baseline.best));
  const evsi = nonnegative(informed - baseline.best, infoTol, 'EVSI');
  assert(evsi <= evpi + infoTol, 'EVSI exceeds EVPI: check probability model');
  const boundedEvsi = Math.min(evsi, evpi); // sub-tolerance floating point residue only
  return { ...output, observation: { cost, informed, evsi: boundedEvsi,
    net: number(boundedEvsi - cost, 'net information value'),
    outcomes: results,
    changesDecision: results.some(x => x.requiresSwitch === true) } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    assert(process.argv.length === 3, 'usage: node calc.mjs decision.json');
    console.log(JSON.stringify(evaluate(JSON.parse(readFileSync(process.argv[2], 'utf8'))), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
