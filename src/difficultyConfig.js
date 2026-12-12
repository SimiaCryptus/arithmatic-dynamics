/**
 * Arithmetic Dynamics — 11-level difficulty calibration table.
 *
 * Maps the canonical Cognotik scale (`grade-3`..`grade-10` [Normal],
 * `hard`, `very-hard`, `insane`) onto Arithmetic Dynamics's puzzle generator,
 * combine gate, and player aids.
 *
 * Design anchor:
 *   - `grade-10` (Normal) preserves the exact original default gameplay:
 *     minTerm 1, maxTerm 30, maxFactor 9, maxMixedTerm 12, ops 2,
 *     full + − × ÷, mixedWeight 0.3, auto-combine enabled, hints on.
 *   - `grade-3`..`grade-5` keep subtraction non-negative and ramp operand
 *     bounds & operations monotonically (no division in Grade 3; mixed
 *     order-of-operations introduced in Grade 5).
 *   - `grade-6`..`grade-9` introduce signed arithmetic and ramp operand
 *     ranges smoothly toward `grade-10`.
 *   - `hard`, `very-hard`, and `insane` require manual answer entry on
 *     tile combinations (`combineMode: 'manual'`), expand operand ranges
 *     and expression chain length, and hide hints at `very-hard`+.
 */

import { describeDifficulty, DIFFICULTY_LEVELS } from './difficultySync.js';

const CALIBRATION = Object.freeze({
  'grade-3': Object.freeze({
    id: 'grade-3',
    minTerm: 1,
    maxTerm: 9,
    minFactor: 2,
    maxFactor: 5,
    maxMixedTerm: 6,
    ops: 1,
    allowMultiply: true,
    allowDivision: false,
    allowNegatives: false,
    mixedWeight: 0.0,
    combineMode: 'all',
    showHints: true,
    moveParBonus: 2,
    summary: 'Single-digit +, − (no negatives), × facts to 5; auto-combine & hints on',
  }),
  'grade-4': Object.freeze({
    id: 'grade-4',
    minTerm: 1,
    maxTerm: 12,
    minFactor: 2,
    maxFactor: 7,
    maxMixedTerm: 8,
    ops: 1,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: false,
    mixedWeight: 0.0,
    combineMode: 'all',
    showHints: true,
    moveParBonus: 2,
    summary: 'Terms 1–12, × facts to 7, exact ÷ cancels (no negatives); auto-combine on',
  }),
  'grade-5': Object.freeze({
    id: 'grade-5',
    minTerm: 1,
    maxTerm: 15,
    minFactor: 2,
    maxFactor: 9,
    maxMixedTerm: 9,
    ops: 2,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: false,
    mixedWeight: 0.2,
    combineMode: 'all',
    showHints: true,
    moveParBonus: 1,
    summary: 'Terms 1–15, × to 9, exact ÷, simple 2-step mixed expressions (no negatives)',
  }),
  'grade-6': Object.freeze({
    id: 'grade-6',
    minTerm: 1,
    maxTerm: 18,
    minFactor: 2,
    maxFactor: 9,
    maxMixedTerm: 10,
    ops: 2,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: true,
    mixedWeight: 0.25,
    combineMode: 'all',
    showHints: true,
    moveParBonus: 1,
    summary: 'Terms 1–18 with signed arithmetic, exact ÷, and 2-step mixed expressions',
  }),
  'grade-7': Object.freeze({
    id: 'grade-7',
    minTerm: 1,
    maxTerm: 22,
    minFactor: 2,
    maxFactor: 9,
    maxMixedTerm: 10,
    ops: 2,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: true,
    mixedWeight: 0.3,
    combineMode: 'all',
    showHints: true,
    moveParBonus: 1,
    summary: 'Terms 1–22, signed multi-term expressions, and mixed + − × ÷',
  }),
  'grade-8': Object.freeze({
    id: 'grade-8',
    minTerm: 1,
    maxTerm: 25,
    minFactor: 2,
    maxFactor: 9,
    maxMixedTerm: 11,
    ops: 2,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: true,
    mixedWeight: 0.3,
    combineMode: 'all',
    showHints: true,
    moveParBonus: 0,
    summary: 'Terms 1–25, full + − × ÷ chains with standard star move par',
  }),
  'grade-9': Object.freeze({
    id: 'grade-9',
    minTerm: 1,
    maxTerm: 28,
    minFactor: 2,
    maxFactor: 9,
    maxMixedTerm: 12,
    ops: 2,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: true,
    mixedWeight: 0.3,
    combineMode: 'all',
    showHints: true,
    moveParBonus: 0,
    summary: 'Terms 1–28, full + − × ÷ multi-operator chains',
  }),
  'grade-10': Object.freeze({
    id: 'grade-10',
    minTerm: 1,
    maxTerm: 30,
    minFactor: 2,
    maxFactor: 9,
    maxMixedTerm: 12,
    ops: 2,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: true,
    mixedWeight: 0.3,
    combineMode: 'all',
    showHints: true,
    moveParBonus: 0,
    summary: 'Standard Normal balance: terms 1–30, full + − × ÷, auto-combine & hints on',
  }),
  hard: Object.freeze({
    id: 'hard',
    minTerm: 2,
    maxTerm: 45,
    minFactor: 3,
    maxFactor: 12,
    maxMixedTerm: 18,
    ops: 3,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: true,
    mixedWeight: 0.4,
    combineMode: 'manual',
    showHints: true,
    moveParBonus: 0,
    summary: 'Terms 2–45, 3 operations, and manual answer entry on every combine',
  }),
  'very-hard': Object.freeze({
    id: 'very-hard',
    minTerm: 3,
    maxTerm: 65,
    minFactor: 4,
    maxFactor: 15,
    maxMixedTerm: 25,
    ops: 4,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: true,
    mixedWeight: 0.5,
    combineMode: 'manual',
    showHints: false,
    moveParBonus: 0,
    summary: 'Terms 3–65, 4 operations, manual combine entry, and hints hidden',
  }),
  insane: Object.freeze({
    id: 'insane',
    minTerm: 5,
    maxTerm: 99,
    minFactor: 5,
    maxFactor: 19,
    maxMixedTerm: 35,
    ops: 5,
    allowMultiply: true,
    allowDivision: true,
    allowNegatives: true,
    mixedWeight: 0.6,
    combineMode: 'manual',
    showHints: false,
    moveParBonus: 0,
    summary: 'Terms 5–99, 5-op compound chains, manual combine entry, zero hints',
  }),
});

/**
 * Return the full calibrated gameplay config for any canonical difficulty ID,
 * alias, rank, or descriptor object.
 *
 * @param {string | number | object} [levelOrId]
 */
export function getDifficultyConfig(levelOrId) {
  const info = describeDifficulty(levelOrId);
  const cfg = CALIBRATION[info.id] || CALIBRATION['grade-10'];
  return {
    ...cfg,
    label: info.label,
    shortLabel: info.shortLabel,
    rank: info.rank,
    index: info.index,
    tier: info.tier,
    norm: info.norm,
  };
}

export { DIFFICULTY_LEVELS };
