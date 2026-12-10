// Random problem generator.
//
// Produces a level-like spec whose `start` string evaluates to a tidy
// target and is solvable with the given verb set. Two flavours:
//   additive       -> a ± b (± c)
//   multiplicative -> a × b, or (a × b) ÷ b style cancels

import { defineLevel, Stars } from './level.js';
import { CLASSIC_VERBS } from './levels/index.js';

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateAdditive({ terms = 2, minTerm = 1, maxTerm = 30, classic = false } = {}) {
  const lo = Math.max(1, minTerm);
  const hi = Math.max(lo, maxTerm);
  const parts = [String(randInt(lo, hi))];
  for (let i = 1; i < terms; i++) {
    const op = classic ? '+' : pick(['+', '-']);
    parts.push(op, String(randInt(lo, hi)));
  }
  const start = parts.join(' ');
  console.log(`[generator] generateAdditive`, { terms, minTerm: lo, maxTerm: hi, classic, start });
  return defineLevel({
    id: `rand-add-${Date.now()}`,
    start,
    allowedVerbs: classic
      ? [...CLASSIC_VERBS]
      : ['split', 'swap', 'group', 'ungroup', 'combine', 'cancel'],
    allowedOps: classic ? ['+'] : ['+', '-'],
    stars: [Stars.solve(), Stars.fewMoves(terms)],
    hint: 'Combine adjacent numbers to simplify.',
  });
}

export function generateMultiplicative({ minFactor = 2, maxFactor = 9, classic = false } = {}) {
  const lo = Math.max(2, minFactor);
  const hi = Math.max(lo, maxFactor);
  const a = randInt(lo, hi);
  const b = randInt(lo, hi);
  // Classic mode uses positive integer multiplication only; Signature mode
  // mixes plain products with exact product-then-divide cancels.
  let start;
  if (classic || Math.random() < 0.5) {
    start = `${a} * ${b}`;
  } else {
    start = `(${a} * ${b}) / ${b}`;
  }
  console.log(`[generator] generateMultiplicative`, { a, b, classic, start });
  return defineLevel({
    id: `rand-mul-${Date.now()}`,
    start,
    allowedVerbs: classic
      ? [...CLASSIC_VERBS]
      : ['split', 'factorize', 'swap', 'group', 'ungroup', 'combine', 'cancel'],
    allowedOps: classic ? ['*'] : ['*', '/'],
    stars: [Stars.solve()],
    hint: classic ? 'Multiply the positive factors.' : 'Cancel matching factors, then combine.',
  });
}
// Mixed additive + multiplicative problem, e.g. "4 + 3 * 5 - 2".
// Multiplicative sub-terms are kept small so the result stays tidy, and
// division is only introduced as an exact product-then-divide pair.
export function generateMixed({
  terms = 3,
  minTerm = 1,
  maxTerm = 12,
  minFactor = 2,
  maxFactor = 9,
  classic = false,
} = {}) {
  const lo = Math.max(2, minFactor);
  const hiFactor = Math.max(lo, maxFactor);
  const loTerm = Math.max(1, minTerm);
  const hiTerm = Math.max(loTerm, maxTerm);
  const parts = [makeTerm(0)];
  for (let i = 1; i < terms; i++) {
    parts.push(classic ? '+' : pick(['+', '-']), makeTerm(i));
  }
  const start = parts.join(' ');
  console.log(`[generator] generateMixed`, { terms, classic, start });
  return defineLevel({
    id: `rand-mix-${Date.now()}`,
    start,
    allowedVerbs: classic
      ? [...CLASSIC_VERBS]
      : ['split', 'factorize', 'swap', 'group', 'ungroup', 'combine', 'cancel'],
    allowedOps: classic ? ['+', '*'] : ['+', '-', '*', '/'],
    stars: [Stars.solve()],
    hint: 'Handle products first, then combine sums.',
  });
  // Each term is either a plain number or a small product/quotient.
  function makeTerm() {
    const r = Math.random();
    if (r < 0.45) {
      const a = randInt(lo, hiFactor);
      const b = randInt(lo, hiFactor);
      return `${a} * ${b}`;
    }
    if (!classic && r < 0.6) {
      const a = randInt(lo, hiFactor);
      const b = randInt(lo, hiFactor);
      // exact product-then-divide
      return `(${a} * ${b}) / ${b}`;
    }
    return String(randInt(loTerm, hiTerm));
  }
}

export function generateRandom({
  allowMultiply = true,
  minTerm = 1,
  maxTerm = 30,
  ops = null,
  classic = false,
} = {}) {
  // `ops` counts operators; number of terms is ops + 1.
  const terms = ops ? ops + 1 : pick([2, 3]);
  if (!allowMultiply) {
    return generateAdditive({ terms, minTerm, maxTerm, classic });
  }
  // Three flavours when multiply is enabled: additive, multiplicative, and
  // mixed (a blend of + / - with * / /). Mixed needs at least two terms.
  const r = Math.random();
  if (r < 0.4) {
    return generateAdditive({ terms, minTerm, maxTerm, classic });
  }
  if (r < 0.7 && terms >= 2) {
    return generateMixed({
      terms,
      minTerm,
      maxTerm: Math.min(maxTerm, 12),
      minFactor: Math.max(2, minTerm),
      maxFactor: Math.max(2, Math.min(maxTerm, 9)),
      classic,
    });
  }
  return generateMultiplicative({
    minFactor: Math.max(2, minTerm),
    maxFactor: Math.max(2, maxTerm),
    classic,
  });
}
