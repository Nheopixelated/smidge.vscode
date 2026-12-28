import { expect, it } from 'vitest';
import { Coach } from '../src/game/coach';
import { RULES } from '../src/game/difficulty';
import { Judge } from '../src/game/judge';

const tap = (id: number, time: number, lane: number, dur = 0) => ({ id, time, lane, dur });
const setup = (...notes: ReturnType<typeof tap>[]) => { const judge = new Judge(RULES.easy), coach = new Coach(); judge.add(notes); return { judge, coach, see: (t: number, ready = false) => coach.look(t, judge, ready) }; };

it('names the key of the next note until three notes are hit', () => {
  const { judge, see } = setup(tap(0, 1, 0), tap(1, 2, 2), tap(2, 3, 1), tap(3, 4, 3), tap(4, 30, 0));
  expect(see(-3)).toEqual({ lesson: 'tap', lanes: [0] });
  judge.press(0, 1); expect(see(1.1)).toEqual({ lesson: 'tap', lanes: [2] });
  judge.press(2, 2); judge.press(1, 3);
  expect(see(3.1 + 2)).toBeNull();
});
it('explains a long note while it comes and while you hold it, then never again', () => {
  const { judge, see } = setup(tap(0, 1, 0), tap(1, 1.5, 0), tap(2, 2, 0), tap(3, 6, 3, 1), tap(4, 12, 1, 1));
  for (const t of [1, 1.5, 2]) judge.press(0, t);
  expect(see(3)).toBeNull();
  expect(see(4)).toEqual({ lesson: 'hold', lanes: [3] });
  judge.press(3, 6); expect(see(6.5)?.lesson).toBe('hold');
  judge.release(3, 7); expect(see(7.2)).toBeNull();
  expect(see(11)).toBeNull();
});
it('explains two notes at once, and gives up after four tries', () => {
  const { judge, see } = setup(tap(0, 1, 0), tap(1, 1.5, 0), tap(2, 2, 0), ...[10, 20, 30, 40, 50].flatMap((t) => [tap(t, t, 2), tap(t + 1, t, 0)]));
  for (const t of [1, 1.5, 2]) judge.press(0, t);
  expect(see(9)).toEqual({ lesson: 'double', lanes: [0, 2] });
  for (const t of [19, 29, 39]) { judge.update(t); expect(see(t)?.lesson).toBe('double'); }
  judge.update(49); expect(see(49)).toBeNull();
});
it('tells about Smidge Power and about extra presses, and keeps a tip long enough to read', () => {
  const { judge, see } = setup(tap(0, 1, 0), tap(1, 1.5, 0), tap(2, 2, 0), tap(3, 90, 0));
  for (const t of [1, 1.5, 2]) judge.press(0, t);
  expect(see(3, true)?.lesson).toBe('power');
  expect(see(3.5, false)?.lesson).toBe('power');
  expect(see(5, false)).toBeNull();
  for (let i = 0; i < 4; i++) judge.press(1, 6 + i / 10);
  expect(see(7)?.lesson).toBe('wait');
  expect(see(12)).toBeNull();
});
