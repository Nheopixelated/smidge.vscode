import { expect, test } from 'vitest';
import { COUNT_IN, GAP, measure, offBeat, TICKS } from '../src/game/taptest';

test('a press belongs to the nearest tick, and late presses get more room', () => {
  const at = (tick: number) => tick * GAP;
  expect(offBeat(at(COUNT_IN))).toBeCloseTo(0);
  expect(offBeat(at(6) + 0.3)).toBeCloseTo(0.3);
  expect(offBeat(at(6) - 0.15)).toBeCloseTo(-0.15);
  expect(offBeat(at(COUNT_IN - 1))).toBeNull(); // still counting in
  expect(offBeat(at(COUNT_IN + TICKS))).toBeNull();
  expect(offBeat(-Infinity)).toBeNull();
});

test('the answer is the middle press, and a few bad ones do not matter', () => {
  const late = Array.from({ length: 14 }, (_, i) => 0.06 + (i % 3 - 1) * 0.01);
  expect(measure(late)).toEqual({ ms: 60, steady: true });
  expect(measure([...late, 0.39, -0.2])).toEqual({ ms: 60, steady: true });
  expect(measure(late.map((x) => x * 6))!.ms).toBe(250); // as far as the setting goes
});

test('too few presses give no answer, and wild ones are not steady', () => {
  expect(measure([0, 0, 0])).toBeNull();
  expect(measure(Array.from({ length: 16 }, (_, i) => (i % 2 ? 0.2 : -0.15)))!.steady).toBe(false);
});
