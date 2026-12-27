import { expect, test } from 'vitest';
import { RULES } from '../src/game/difficulty';
import { Judge, type GameEvent } from '../src/game/judge';

const tap = (id: number, time: number, lane = 0, dur = 0) => ({ id, time, lane, dur });
const make = (d: keyof typeof RULES = 'normal') => {
  const log: GameEvent[] = [];
  return { judge: new Judge(RULES[d], (e) => log.push(e)), log };
};

test.each(['easy', 'normal', 'hard', 'expert'] as const)('%s: timing edges, early and late', (d) => {
  const w = RULES[d].windows;
  for (const sign of [-1, 1]) {
    for (const [off, want] of [[0, 'perfect'], [w.perfect, 'perfect'], [w.perfect + 0.002, 'great'], [w.great, 'great'], [w.great + 0.002, 'good'], [w.good - 0.001, 'good']] as const) {
      const { judge } = make(d);
      judge.add([tap(1, 5)]);
      judge.press(0, 5 + off * sign);
      expect(judge.counts[want], `${off * sign}`).toBe(1);
    }
  }
});

test('a note that goes by is a miss and breaks the combo', () => {
  const { judge, log } = make();
  judge.add([tap(1, 1), tap(2, 2)]);
  judge.press(0, 1);
  expect(judge.combo).toBe(1);
  judge.update(2.1);
  expect(judge.counts.miss).toBe(0);
  judge.update(2.2);
  expect(judge.counts.miss).toBe(1);
  expect(judge.combo).toBe(0);
  expect(judge.bestCombo).toBe(1);
  expect(judge.accuracy).toBe(0.5);
  expect(log.map((e) => e.type)).toEqual(['hit', 'miss']);
});

test('a late press takes the next note, not the one that already went by', () => {
  const { judge } = make();
  judge.add([tap(1, 1), tap(2, 1.4)]);
  judge.press(0, 1.38);
  expect(judge.counts).toMatchObject({ miss: 1, perfect: 1 });
});

test('stray presses are free on Normal and break the combo on Hard', () => {
  for (const [d, combo] of [['normal', 1], ['hard', 0]] as const) {
    const { judge } = make(d);
    judge.add([tap(1, 1), tap(2, 9)]);
    judge.press(0, 1);
    judge.press(2, 3);
    expect(judge.combo).toBe(combo);
    expect(judge.accuracy).toBe(1);
  }
});

test('the multiplier climbs every ten notes and stops at four', () => {
  const { judge } = make();
  judge.add(Array.from({ length: 50 }, (_, i) => tap(i, i + 1)));
  const seen: number[] = [];
  for (let i = 0; i < 50; i++) { judge.press(0, i + 1); seen.push(judge.multiplier); }
  expect([seen[8], seen[9], seen[19], seen[29], seen[49]]).toEqual([1, 2, 3, 4, 4]);
  expect(judge.score).toBe(9 * 100 + 10 * 200 + 10 * 300 + 21 * 400);
});

test('holds pay while held, and letting go early only stops the pay', () => {
  const full = make(), half = make();
  for (const { judge } of [full, half]) { judge.add([tap(1, 1, 2, 1), tap(2, 3)]); judge.press(2, 1); }
  for (let t = 1; t <= 2.1; t += 1 / 60) full.judge.update(t);
  for (let t = 1; t <= 1.5; t += 1 / 60) half.judge.update(t);
  half.judge.release(2, 1.5);
  half.judge.update(2.1);
  expect(full.judge.score).toBe(220);
  expect(half.judge.score).toBeGreaterThanOrEqual(148);
  expect(half.judge.score).toBeLessThanOrEqual(160);
  expect(half.judge.combo).toBe(1);
  expect(half.judge.counts.miss).toBe(0);
  expect(full.log.at(-1)).toMatchObject({ type: 'holdEnd', full: true });
  expect(half.log.at(-1)).toMatchObject({ type: 'holdEnd', full: false });
});

test('doubles count as two notes, and old notes are cleared away', () => {
  const { judge } = make();
  judge.add([tap(1, 1, 0), tap(2, 1, 3)]);
  judge.press(3, 1.01);
  judge.press(0, 0.99);
  expect(judge.combo).toBe(2);
  judge.update(5);
  expect(judge.notes.length).toBe(0);
});
