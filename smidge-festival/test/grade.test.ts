import { expect, test } from 'vitest';
import { gradeOf } from '../src/game/grade';

test('each grade starts exactly at its limit', () => {
  expect([1, 0.95, 0.9, 0.8, 0.7].map(gradeOf)).toEqual(['S', 'S', 'A', 'B', 'C']);
  expect([0.95, 0.9, 0.8, 0.7].map((x) => gradeOf(x - 1e-9))).toEqual(['A', 'B', 'C', 'D']);
  expect(gradeOf(0)).toBe('D');
});

test('limits also hold for accuracy worked out from real hits', () => {
  // Perfect counts 1, Great 0.75, Good 0.5, Miss 0
  expect(gradeOf((90 + 5 * 0.75 + 2.5 * 0.5) / 100)).toBe('S');
  for (let n = 10; n <= 3000; n += 10) expect([gradeOf((n * 9 / 10) / n), gradeOf((n * 8 / 10) / n), gradeOf((n * 7 / 10) / n)]).toEqual(['A', 'B', 'C']);
});
