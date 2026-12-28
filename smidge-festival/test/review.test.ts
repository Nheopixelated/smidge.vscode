import { expect, test } from 'vitest';
import { allPerfect, hardest, partName, Review, soClose, type Run } from '../src/game/review';

const run = (perfect: number, great = 0, miss = 0, more: Partial<Run> = {}): Run => ({
  accuracy: (perfect + great * 0.75) / (perfect + great + miss), full: !miss, counts: { perfect, great, good: 0, miss }, strays: 0, score: 1000, difficulty: 'hard', ...more
});

test('every note counts for the part it is in, also when it is pressed a bit later', () => {
  const r = new Review();
  r.add({ start: 0, end: 10, kind: 'intro' }); r.add({ start: 10, end: 20, kind: 'chorus' }); r.add({ start: 20, end: 30, kind: 'break' }); r.add({ start: 30, end: 40, kind: 'chorus' }); r.add({ start: 40, end: 44, kind: 'outro' });
  r.note(1, 'perfect', 0.01); r.note(9.99, 'great', -0.06); r.note(10, 'miss'); r.note(12, 'perfect', 0); r.note(31, 'good', 0.08);
  expect(r.list.map((p) => [p.kind, p.accuracy, p.missed])).toEqual([['intro', 0.875, 0], ['chorus', 0.5, 1], ['break', null, 0], ['chorus', 0.5, 0]]);
  expect(r.timing).toMatchObject({ early: 1, late: 1 });
  expect(r.timing.spread).toBeGreaterThan(40);
  expect([partName(r.list, 0), partName(r.list, 1), partName(r.list, 3)]).toEqual(['start', 'first chorus', 'second chorus']);
});

test('the hardest part is only named when it stands out', () => {
  const parts = [0.9, null, 0.6].map((accuracy, i) => ({ start: i, end: i + 1, kind: 'verse' as const, accuracy, missed: 0 }));
  expect(hardest(parts, 0.8)).toBe(2);
  expect(hardest(parts, 0.62)).toBe(-1);
  expect(hardest([], 1)).toBe(-1);
});

test('steady but late presses have a small spread', () => {
  const r = new Review();
  r.add({ start: 0, end: 9, kind: 'verse' });
  for (let i = 0; i < 50; i++) r.note(1, 'great', -0.06);
  expect(r.timing).toEqual({ early: 0, late: 50, spread: 0 });
});

test('so close: the best thing that was nearly reached, and nothing when it was not', () => {
  expect(allPerfect(run(100))).toBe(true);
  expect(allPerfect(run(100, 1))).toBe(false);
  expect(soClose(run(100), 0)).toBe('');
  expect(soClose(run(100, 1), 0)).toContain('Only 1 press was not perfect');
  expect(soClose(run(60, 40), 0)).toBe('');
  expect(soClose(run(100, 0, 2), 0)).toBe('Only 2 slips away from a full combo.');
  expect(soClose(run(100, 0, 0, { full: false, strays: 1 }), 0)).toBe('Only 1 slip away from a full combo.');
  expect(soClose(run(177, 0, 23), 0)).toBe('Just 1.5% more accuracy for grade A.');
  expect(soClose(run(75, 0, 25), 1040)).toBe('Only 40 points short of your best score.');
  expect(soClose(run(75, 0, 25), 2000)).toBe('');
  expect(soClose(run(5, 0, 1), 0)).toBe(''); // too few notes to say anything
});
