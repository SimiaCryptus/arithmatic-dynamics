// Random problem generator.
//
// Produces a level-like spec whose `start` string evaluates to a tidy
// target and is solvable with the given verb set. Two flavours:
//   additive       -> a ± b (± c)
//   multiplicative -> a × b, or (a × b) ÷ b style cancels

import { defineLevel, Stars } from './level.js';
import { CLASSIC_VERBS } from './levels/index.js';
import { getDifficultyConfig } from '../difficultyConfig.js';

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateAdditive({
  terms = 2,
  minTerm = 1,
  maxTerm = 30,
  classic = false,
  allowNegatives = true,
  moveParBonus = 0,
} = {}) {
  const lo = Math.max(1, minTerm);
  const hi = Math.max(lo, maxTerm);
  const first = randInt(lo, hi);
  const parts = [String(first)];
  let runningTotal = first;
  for (let i = 1; i < terms; i++) {
    let op = classic ? '+' : pick(['+', '-']);
    let val = randInt(lo, hi);
    if (op === '-' && !allowNegatives) {
      if (runningTotal < lo) {
        op = '+';
      } else {
        val = randInt(lo, Math.min(hi, runningTotal));
      }
    }
    runningTotal += op === '+' ? val : -val;
    parts.push(op, String(val));
  }
  const start = parts.join(' ');
  console.log(`[generator] generateAdditive`, {
    terms,
    minTerm: lo,
    maxTerm: hi,
    classic,
    allowNegatives,
    start,
  });
  return defineLevel({
    id: `rand-add-${Date.now()}`,
    start,
    allowedVerbs: classic
      ? [...CLASSIC_VERBS]
      : ['split', 'swap', 'group', 'ungroup', 'combine', 'cancel'],
    allowedOps: classic ? ['+'] : ['+', '-'],
    stars: [Stars.solve(), Stars.fewMoves(terms + Math.max(0, moveParBonus))],
    hint: 'Combine adjacent numbers to simplify.',
  });
}

export function generateMultiplicative({
  minFactor = 2,
  maxFactor = 9,
  classic = false,
  allowDivision = true,
} = {}) {
  const lo = Math.max(2, minFactor);
  const hi = Math.max(lo, maxFactor);
  const a = randInt(lo, hi);
  const b = randInt(lo, hi);
  // Classic mode (and Grade 3) uses positive integer multiplication only;
  // Signature mode (Grade 4+) mixes plain products with exact product-then-divide cancels.
  let start;
  const useDivide = !classic && allowDivision && Math.random() >= 0.5;
  if (!useDivide) {
    start = `${a} * ${b}`;
  } else {
    start = `(${a} * ${b}) / ${b}`;
  }
  console.log(`[generator] generateMultiplicative`, { a, b, classic, allowDivision, start });
  return defineLevel({
    id: `rand-mul-${Date.now()}`,
    start,
    allowedVerbs: classic
      ? [...CLASSIC_VERBS]
      : ['split', 'factorize', 'swap', 'group', 'ungroup', 'combine', 'cancel'],
    allowedOps: classic || !allowDivision ? ['*'] : ['*', '/'],
    stars: [Stars.solve()],
    hint: useDivide ? 'Cancel matching factors, then combine.' : 'Multiply the positive factors.',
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
  allowDivision = true,
  allowNegatives = true,
  moveParBonus = 0,
} = {}) {
  const lo = Math.max(2, minFactor);
  const hiFactor = Math.max(lo, maxFactor);
  const loTerm = Math.max(1, minTerm);
  const hiTerm = Math.max(loTerm, maxTerm);
  const firstTerm = makeTerm();
  const parts = [firstTerm.text];
  let runningTotal = firstTerm.value;
  for (let i = 1; i < terms; i++) {
    const nextTerm = makeTerm();
    let op = classic ? '+' : pick(['+', '-']);
    if (op === '-' && !allowNegatives && nextTerm.value > runningTotal) {
      op = '+';
    }
    runningTotal += op === '+' ? nextTerm.value : -nextTerm.value;
    parts.push(op, nextTerm.text);
  }
  const start = parts.join(' ');
  console.log(`[generator] generateMixed`, {
    terms,
    classic,
    allowDivision,
    allowNegatives,
    start,
  });
  return defineLevel({
    id: `rand-mix-${Date.now()}`,
    start,
    allowedVerbs: classic
      ? [...CLASSIC_VERBS]
      : ['split', 'factorize', 'swap', 'group', 'ungroup', 'combine', 'cancel'],
    allowedOps: classic ? ['+', '*'] : allowDivision ? ['+', '-', '*', '/'] : ['+', '-', '*'],
    stars: [Stars.solve(), Stars.fewMoves(terms * 2 + Math.max(0, moveParBonus))],
    hint: 'Handle products first, then combine sums.',
  });
  // Each term is either a plain number or a small product/quotient.
  function makeTerm() {
    const r = Math.random();
    if (r < 0.45) {
      const a = randInt(lo, hiFactor);
      const b = randInt(lo, hiFactor);
      return { text: `${a} * ${b}`, value: a * b };
    }
    if (!classic && allowDivision && r < 0.6) {
      const a = randInt(lo, hiFactor);
      const b = randInt(lo, hiFactor);
      // exact product-then-divide
      return { text: `(${a} * ${b}) / ${b}`, value: a };
    }
    const v = randInt(loTerm, hiTerm);
    return { text: String(v), value: v };
  }
}

export function generateRandom({
  difficulty = 'grade-10',
  allowMultiply,
  allowDivision,
  allowNegatives,
  minTerm,
  maxTerm,
  minFactor,
  maxFactor,
  maxMixedTerm,
  mixedWeight,
  moveParBonus,
  ops = null,
  classic = false,
} = {}) {
  const cfg = getDifficultyConfig(difficulty);
  const effAllowMultiply = allowMultiply !== undefined ? allowMultiply : cfg.allowMultiply;
  const effAllowDivision = allowDivision !== undefined ? allowDivision : cfg.allowDivision;
  const effAllowNegatives = allowNegatives !== undefined ? allowNegatives : cfg.allowNegatives;
  const effMinTerm = minTerm !== undefined ? minTerm : cfg.minTerm;
  const effMaxTerm = maxTerm !== undefined ? maxTerm : cfg.maxTerm;
  const effMinFactor =
    minFactor !== undefined ? minFactor : Math.max(2, Math.min(cfg.minFactor, effMaxTerm));
  const effMaxFactor =
    maxFactor !== undefined
      ? maxFactor
      : Math.max(effMinFactor, Math.min(effMaxTerm, cfg.maxFactor));
  const effMaxMixedTerm =
    maxMixedTerm !== undefined
      ? maxMixedTerm
      : Math.max(effMinTerm, Math.min(effMaxTerm, cfg.maxMixedTerm));
  const effMixedWeight = mixedWeight !== undefined ? mixedWeight : cfg.mixedWeight;
  const effMoveParBonus = moveParBonus !== undefined ? moveParBonus : cfg.moveParBonus;
  const effOps = ops !== null && ops !== undefined ? ops : cfg.ops;

  // `ops` counts operators; number of terms is ops + 1.
  const terms = effOps ? effOps + 1 : pick([2, 3]);
  if (!effAllowMultiply) {
    return generateAdditive({
      terms,
      minTerm: effMinTerm,
      maxTerm: effMaxTerm,
      classic,
      allowNegatives: effAllowNegatives,
      moveParBonus: effMoveParBonus,
    });
  }
  // Three flavours when multiply is enabled: additive, mixed (when weight > 0
  // and terms >= 2), and multiplicative.
  const r = Math.random();
  const addCut = effMixedWeight > 0 ? 0.4 : 0.6;
  const mixCut = addCut + (terms >= 2 ? effMixedWeight : 0);
  if (r < addCut) {
    return generateAdditive({
      terms,
      minTerm: effMinTerm,
      maxTerm: effMaxTerm,
      classic,
      allowNegatives: effAllowNegatives,
      moveParBonus: effMoveParBonus,
    });
  }
  if (r < mixCut && terms >= 2) {
    return generateMixed({
      terms,
      minTerm: effMinTerm,
      maxTerm: effMaxMixedTerm,
      minFactor: effMinFactor,
      maxFactor: effMaxFactor,
      classic,
      allowDivision: effAllowDivision,
      allowNegatives: effAllowNegatives,
      moveParBonus: effMoveParBonus,
    });
  }
  return generateMultiplicative({
    minFactor: effMinFactor,
    maxFactor: Math.max(effMinFactor, Math.min(effMaxTerm, effMaxFactor)),
    classic,
    allowDivision: effAllowDivision,
  });
}
