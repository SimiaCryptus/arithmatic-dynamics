// Manifest of level packs.

import { defineLevel, Stars } from '../level.js';
import { additiveLevels } from './additive.js';
import { multiplicativeLevels } from './multiplicative.js';

export const CLASSIC_VERBS = ['split', 'swap', 'group', 'ungroup', 'combine'];

export const classicLevels = [
  defineLevel({
    id: 'classic-01-warmup',
    start: '12 + 8',
    allowedVerbs: ['combine'],
    allowedOps: ['+'],
    stars: [Stars.solve()],
    hint: 'Tap both numbers and combine them.',
  }),
  defineLevel({
    id: 'classic-02-swap',
    start: '3 + 20',
    allowedVerbs: ['swap', 'combine'],
    allowedOps: ['+'],
    stars: [Stars.solve(), Stars.fewMoves(2)],
    hint: 'Order does not matter for +. Rearrange, then combine.',
  }),
  defineLevel({
    id: 'classic-03-round',
    start: '4 + 19',
    allowedVerbs: CLASSIC_VERBS,
    allowedOps: ['+'],
    stars: [Stars.solve(), Stars.fewMoves(4), Stars.onlyVerbs(['split', 'combine', 'ungroup'])],
    hint: 'Split 19 into friendly parts like 10 + 9 or 16 + 3, then combine.',
  }),
  defineLevel({
    id: 'classic-04-times',
    start: '6 * 5',
    allowedVerbs: ['combine'],
    allowedOps: ['*'],
    stars: [Stars.solve()],
    hint: 'Combine the two factors to multiply.',
  }),
  defineLevel({
    id: 'classic-05-mix',
    start: '4 + 3 * 5',
    allowedVerbs: CLASSIC_VERBS,
    allowedOps: ['+', '*'],
    stars: [Stars.solve(), Stars.fewMoves(2)],
    hint: 'Multiply first, then add the positive integers.',
  }),
];

export const packs = [
  { id: 'additive', label: 'Plus & Minus', levels: additiveLevels },
  { id: 'multiplicative', label: 'Times & Divide', levels: multiplicativeLevels },
];

export const allLevels = packs.flatMap((p) => p.levels);

export function getLevelsForMode(classic = false) {
  return classic ? classicLevels : allLevels;
}

export function findLevel(id) {
  return allLevels.find((l) => l.id === id) || classicLevels.find((l) => l.id === id) || null;
}
