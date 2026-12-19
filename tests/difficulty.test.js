import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY_LEVELS } from '../src/difficultySync.js';
import { getDifficultyConfig } from '../src/difficultyConfig.js';
import { difficultyAllows } from '../src/core/legality.js';
import { generateRandom } from '../src/game/generator.js';
import { parse } from '../src/core/serialize.js';
import { evaluate } from '../src/core/value.js';

test('all 11 difficulty levels produce valid, finite, monotonic configs', () => {
  assert.equal(DIFFICULTY_LEVELS.length, 11);
  const configs = DIFFICULTY_LEVELS.map((lvl) => getDifficultyConfig(lvl.id));

  for (let i = 0; i < configs.length; i++) {
    const c = configs[i];
    assert.equal(c.id, DIFFICULTY_LEVELS[i].id);
    for (const key of [
      'minTerm',
      'maxTerm',
      'minFactor',
      'maxFactor',
      'maxMixedTerm',
      'ops',
      'mixedWeight',
      'moveParBonus',
    ]) {
      assert.equal(typeof c[key], 'number', `${c.id}.${key} must be a number`);
      assert.ok(Number.isFinite(c[key]), `${c.id}.${key} must be finite`);
    }
    assert.ok(c.minTerm >= 1 && c.minTerm <= c.maxTerm);
    assert.ok(c.minFactor >= 2 && c.minFactor <= c.maxFactor);
    assert.ok(c.ops >= 1);
    assert.ok(c.summary && typeof c.summary === 'string');

    if (i > 0) {
      const prev = configs[i - 1];
      assert.ok(c.minTerm >= prev.minTerm, `minTerm monotonic at ${c.id}`);
      assert.ok(c.maxTerm > prev.maxTerm, `maxTerm strictly increasing at ${c.id}`);
      assert.ok(c.minFactor >= prev.minFactor, `minFactor monotonic at ${c.id}`);
      assert.ok(c.maxFactor >= prev.maxFactor, `maxFactor monotonic at ${c.id}`);
      assert.ok(c.maxMixedTerm >= prev.maxMixedTerm, `maxMixedTerm monotonic at ${c.id}`);
      assert.ok(c.ops >= prev.ops, `ops monotonic at ${c.id}`);
      assert.ok(c.mixedWeight >= prev.mixedWeight, `mixedWeight monotonic at ${c.id}`);
      assert.ok(c.moveParBonus <= prev.moveParBonus, `moveParBonus non-increasing at ${c.id}`);
      assert.ok(
        Number(c.allowDivision) >= Number(prev.allowDivision),
        `allowDivision monotonic at ${c.id}`
      );
      assert.ok(
        Number(c.allowNegatives) >= Number(prev.allowNegatives),
        `allowNegatives monotonic at ${c.id}`
      );
      assert.ok(Number(c.showHints) <= Number(prev.showHints), `showHints monotonic at ${c.id}`);
    }
  }
});

test('grade-10 preserves the original Normal default baseline', () => {
  const normal = getDifficultyConfig('grade-10');
  assert.equal(normal.minTerm, 1);
  assert.equal(normal.maxTerm, 30);
  assert.equal(normal.minFactor, 2);
  assert.equal(normal.maxFactor, 9);
  assert.equal(normal.maxMixedTerm, 12);
  assert.equal(normal.ops, 2);
  assert.equal(normal.allowMultiply, true);
  assert.equal(normal.allowDivision, true);
  assert.equal(normal.allowNegatives, true);
  assert.equal(normal.mixedWeight, 0.3);
  assert.equal(normal.combineMode, 'all');
  assert.equal(normal.showHints, true);
  assert.equal(normal.moveParBonus, 0);
});

test('difficultyAllows honors all 11 canonical levels and custom gates', () => {
  for (const lvl of DIFFICULTY_LEVELS) {
    const allowed = difficultyAllows(lvl.id, [17, 19], 36);
    if (lvl.rank <= 10) {
      assert.equal(allowed, true, `${lvl.id} should auto-combine`);
    } else {
      assert.equal(allowed, false, `${lvl.id} should require manual combine entry`);
    }
  }
  assert.equal(difficultyAllows('easy', [17, 19], 36), true);
  assert.equal(difficultyAllows('medium', [17, 19], 36), false);
  assert.equal(difficultyAllows('medium', [2, 4], 6), true);
  assert.equal(difficultyAllows({ threshold: 10, factors: [2, 5] }, [4, 5], 9), true);
  assert.equal(difficultyAllows({ threshold: 3, factors: [7] }, [11, 13], 24), false);
});

test('generateRandom produces valid, solvable expressions across all 11 levels', () => {
  for (const lvl of DIFFICULTY_LEVELS) {
    const cfg = getDifficultyConfig(lvl.id);
    for (let trial = 0; trial < 20; trial++) {
      const level = generateRandom({ difficulty: lvl.id });
      const ast = parse(level.start);
      const val = evaluate(ast);
      assert.ok(Number.isInteger(val), `${lvl.id} produced non-integer value: ${level.start}`);
      if (!cfg.allowNegatives) {
        assert.ok(val >= 0, `${lvl.id} produced negative value (${val}): ${level.start}`);
      }
      if (!cfg.allowDivision) {
        assert.ok(
          !level.start.includes('/'),
          `${lvl.id} should not include division: ${level.start}`
        );
      }
    }
  }
});
