import { expect, test, vi } from 'vitest';
import { ChartWriter } from '../src/game/chart';
import { DIFFICULTIES, RULES } from '../src/game/difficulty';
import { Input } from '../src/game/input';
import { Judge, POINTS, POWER, type GameEvent } from '../src/game/judge';
import { findSong } from '../src/music/songs';
import { openSong } from '../src/music/source';
import { DEFAULTS, laneKeys } from '../src/settings';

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

test.each(DIFFICULTIES)('%s: a press with no note near breaks the combo, but one slip keeps the accuracy', (d) => {
  const { judge, log } = make(d);
  judge.add([tap(1, 1), tap(2, 9)]);
  judge.press(3, 0.2); // before the first note you may test your keys
  expect(judge.strays).toBe(0);
  judge.press(0, 1);
  judge.press(2, 3);
  expect([judge.combo, judge.strays, judge.accuracy]).toEqual([0, 1, 1]);
  judge.press(0, 9);
  expect(judge.bestCombo).toBeLessThan(judge.judged); // no full combo any more
  expect(log.map((e) => e.type)).toEqual(['hit', 'miss', 'hit']);
});

test('a late press for a missed note, and picking up a dropped long note, are not punished twice', () => {
  const { judge } = make('easy');
  judge.add([tap(1, 1, 1), tap(2, 1, 0), tap(3, 2, 2, 2), tap(4, 9)]);
  judge.press(1, 1);
  judge.press(0, 1.25); // the note in lane 0 is gone since 1.17
  expect(judge.strays).toBe(0);
  judge.press(0, 1.4);
  expect(judge.strays).toBe(1);
  judge.press(2, 2);
  judge.release(2, 2.5);
  judge.press(2, 2.7);
  expect([judge.strays, judge.combo]).toEqual([1, 1]);
  judge.press(2, 4.2);
  expect([judge.strays, judge.combo]).toEqual([2, 0]);
});

test('five lanes: taps, doubles, long notes, letting go and stray presses in the last lane', () => {
  const log: GameEvent[] = [], judge = new Judge(RULES.normal, (e) => log.push(e), 5);
  judge.add([tap(1, 1, 4), tap(2, 2, 0), tap(3, 2, 4), tap(4, 3, 4, 1), tap(5, 5, 4, 1), tap(6, 9, 1)]);
  expect(judge.isHolding(4)).toBe(false);
  judge.press(4, 1);
  judge.press(4, 2); judge.press(0, 2.01); // a double with lane 5
  judge.press(4, 3);
  expect(judge.isHolding(4)).toBe(true);
  judge.update(4.1);
  expect([judge.isHolding(4), log.at(-1)]).toMatchObject([false, { type: 'holdEnd', full: true }]);
  judge.release(4, 4.1);
  expect([judge.combo, judge.strays, judge.counts.perfect]).toEqual([4, 0, 4]);
  judge.press(4, 5);
  judge.release(4, 5.3); // let go too early
  expect(log.at(-1)).toMatchObject({ type: 'holdEnd', full: false });
  judge.press(4, 7);
  expect([judge.strays, judge.combo]).toEqual([1, 0]);
  expect(log.at(-1)).toEqual({ type: 'miss', note: null, lane: 4 });
  judge.update(10);
  expect(judge.counts.miss).toBe(1);
});

test('hammering all keys earns no combo, no grade and hardly any points, however fast', () => {
  for (const id of ['rain-on-the-fast-lane', 'trampoline-traffic']) for (const lanes of [4, 5]) for (const d of DIFFICULTIES) for (const gap of [0.03, 0.08, 0.13, 0.17, 0.2]) {
    const song = findSong(id)!, music = openSong(song.seed, { song }), chart = new ChartWriter(d, song.seed, lanes);
    const judge = new Judge(RULES[d], () => {}, lanes);
    for (let i = 0; music.section(i).start < music.endsAt - 1e-6; i++) judge.add(chart.write(music.section(i)));
    for (let time = 0; time < music.endsAt; time += gap) for (let lane = 0; lane < lanes; lane++) { judge.press(lane, time); judge.release(lane, time + 0.02); }
    expect(judge.accuracy, `${d} every ${gap}`).toBeLessThan(0.4); // the daily song needs more than this
    expect(judge.bestCombo, `${d} every ${gap}`).toBeLessThan(judge.judged / 4);
  }
});

test('a real player with some slips keeps the grade', () => {
  const { judge } = make();
  for (let i = 0; i < 200; i++) judge.add([tap(i, i + 1)]);
  for (let i = 0; i < 200; i++) { judge.press(0, i + 1); if (i % 5 === 0) judge.press(1, i + 1.5); }
  expect([judge.strays, judge.accuracy]).toEqual([40, 1]);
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

// ---------- Smidge Power ----------
type Hit = 'perfect' | 'great' | 'good';
// Presses notes one after another on lane 0, starting at `from`, all with the same judgment
const hits = (judge: Judge, count: number, from: number, kind: Hit = 'perfect', gap = 0.25) => {
  const w = judge.rules.windows;
  const late = { perfect: 0, great: w.great - 0.005, good: w.good - 0.005 }[kind];
  judge.add(Array.from({ length: count }, (_, i) => tap(1000 + i, from + i * gap)));
  for (let i = 0; i < count; i++) judge.press(0, from + i * gap + late);
  return from + (count - 1) * gap + late;
};
const count = (log: GameEvent[], type: GameEvent['type']) => log.filter((e) => e.type === type).length;

test.each(DIFFICULTIES)('%s: each hit fills the meter by its own amount', (d) => {
  for (const [kind, amount] of [['perfect', 0.02], ['great', 0.015], ['good', 0.01]] as const) {
    const { judge } = make(d);
    expect(judge.chargeAt(0)).toBe(0);
    const t = hits(judge, 10, 1, kind);
    expect(judge.counts[kind]).toBe(10);
    expect(judge.chargeAt(t)).toBeCloseTo(amount * 10 * RULES[d].charge, 9);
  }
});

test('a miss neither fills nor empties the meter, and it stops at 100%', () => {
  const { judge, log } = make('easy');
  const t = hits(judge, 5, 1);
  judge.add([tap(1, t + 1)]);
  judge.update(t + 2);
  expect(judge.counts.miss).toBe(1);
  expect(judge.chargeAt(t + 2)).toBe(0.1);
  const end = hits(judge, 80, t + 3);
  expect(judge.chargeAt(end)).toBe(1);
  expect(count(log, 'ready')).toBe(1);
});

test('Smidge Power needs exactly 50%', () => {
  const { judge, log } = make('easy');
  hits(judge, 24, 1);
  hits(judge, 1, 8, 'great'); // 49.5%
  expect(judge.chargeAt(9)).toBe(0.495);
  const before = JSON.stringify([judge.notes, judge.score, log]);
  expect(judge.activate(9)).toBe(false);
  expect(JSON.stringify([judge.notes, judge.score, log])).toBe(before); // nothing happened
  expect([judge.boosting, judge.boosts]).toEqual([false, 0]);

  const exact = make('easy');
  const t = hits(exact.judge, 25, 1);
  expect(exact.judge.chargeAt(t)).toBe(0.5);
  expect(count(exact.log, 'ready')).toBe(1);
  expect(exact.judge.activate(t)).toBe(true);
  expect(exact.judge.boosting).toBe(true);
});

test.each([[25, 7.5], [50, 15]])('%i perfects give %f seconds, and the meter drains smoothly to empty', (n, lasts) => {
  const { judge, log } = make('easy');
  hits(judge, n, 1);
  expect(judge.activate(20)).toBe(true);
  expect(judge.chargeAt(20 + lasts / 2)).toBeCloseTo(n / 100, 9);
  judge.update(20 + lasts - 0.001);
  expect(judge.boosting).toBe(true);
  judge.update(20 + lasts);
  judge.update(20 + lasts + 1);
  expect([judge.boosting, judge.chargeAt(20 + lasts + 1)]).toEqual([false, 0]);
  expect([count(log, 'ready'), count(log, 'boostStart'), count(log, 'boostEnd')]).toEqual([1, 1, 1]);
});

test('a second press while active does nothing', () => {
  const { judge, log } = make('easy');
  hits(judge, 50, 1);
  expect(judge.activate(20)).toBe(true);
  expect(judge.activate(20)).toBe(false);
  expect(judge.activate(27)).toBe(false);
  expect(judge.boosts).toBe(1);
  expect(judge.chargeAt(27.5)).toBeCloseTo(0.5, 9);
  judge.update(34.9);
  expect(judge.boosting).toBe(true);
  judge.update(35);
  expect(judge.boosting).toBe(false);
  expect(judge.activate(35)).toBe(false); // empty now
  expect(count(log, 'boostStart')).toBe(1);
});

test('no charge while active, then it fills and works again', () => {
  const { judge, log } = make('easy');
  hits(judge, 25, 1);
  judge.activate(10); // until 17.5
  judge.add([tap(1, 10.2, 1, 0.5)]);
  judge.press(1, 10.2);
  hits(judge, 10, 11);
  expect(judge.chargeAt(16)).toBeCloseTo(0.1, 9); // only draining
  judge.update(17.6);
  expect(judge.chargeAt(17.6)).toBe(0);
  const t = hits(judge, 25, 18);
  expect(judge.chargeAt(t)).toBe(0.5);
  expect(judge.activate(t)).toBe(true);
  expect(judge.boosts).toBe(2);
  expect([count(log, 'ready'), count(log, 'boostStart'), count(log, 'boostEnd')]).toEqual([2, 2, 1]);
});

test('a paused song pauses Smidge Power', () => {
  const { judge } = make('easy');
  hits(judge, 25, 1);
  judge.activate(10);
  for (let i = 0; i < 5000; i++) judge.update(12); // many pictures, but the song stands still
  expect(judge.boosting).toBe(true);
  expect(judge.chargeAt(12)).toBeCloseTo(5.5 / 15, 9);
});

test('points for every judgment at every multiplier, with and without Smidge Power', () => {
  const seen = new Set<number>();
  for (const kind of ['perfect', 'great', 'good'] as const) for (const times of [1, 2, 3, 4]) for (const boost of [false, true]) {
    const { judge, log } = make('easy');
    const t = hits(judge, 25, 1);
    judge.add([tap(1, t + 1)]);
    judge.update(t + 2); // a miss, so the combo starts from 0
    const at = times > 1 ? hits(judge, times * 10 - 11, t + 3, 'perfect', 0.4) : t + 3;
    if (boost) expect(judge.activate(at + 0.5)).toBe(true);
    const [score, extra] = [judge.score, judge.boostPoints];
    hits(judge, 1, at + 1, kind);
    const want = POINTS[kind] * times * (boost ? POWER.times : 1);
    expect(judge.multiplier).toBe(times);
    expect(judge.score - score).toBe(want);
    expect(judge.boostPoints - extra).toBe(boost ? want / 2 : 0);
    expect(log.findLast((e) => e.type === 'hit')).toMatchObject({ judgment: kind, points: want });
    seen.add(want);
  }
  for (const n of [100, 400, 800]) expect(seen.has(n)).toBe(true);
});

test('the moment of the press decides, even if the picture was already past the end', () => {
  const { judge, log } = make('easy');
  hits(judge, 25, 1);
  judge.activate(10); // until 17.5
  judge.add([tap(1, 17.49), tap(2, 17.5, 1)]);
  judge.update(17.51);
  judge.press(0, 17.49);
  expect(log.at(-1)).toMatchObject({ points: 100 * 3 * 2 });
  expect(judge.chargeAt(17.51)).toBe(0); // and it does not start filling the next one
  judge.press(1, 17.5);
  expect(log.at(-1)).toMatchObject({ points: 100 * 3 });
});

test('holds are doubled only for the part inside Smidge Power', () => {
  const { judge } = make('easy');
  hits(judge, 25, 1);
  judge.add([tap(1, 9, 2, 10)]);
  judge.press(2, 9); // combo 26, so x3
  judge.update(9.5);
  const start = judge.score;
  judge.activate(10.05); // 52% full, so until 17.85
  judge.update(19);
  // 95 payments of 12 are left. 78 of them (10.1 to 17.8) fall inside the boost
  expect(judge.score - start).toBe((95 + 78) * 12 * 3);
  expect(judge.boostPoints).toBe(78 * 12 * 3);
});

test('a key press that arrives just after the picture still doubles from its own moment', () => {
  const { judge } = make('easy');
  hits(judge, 25, 1);
  judge.add([tap(1, 9, 2, 3)]);
  judge.press(2, 9);
  judge.update(10.11); // already paid for 10.1
  judge.activate(10.095);
  judge.update(12);
  expect(judge.boostPoints).toBe(20 * 12 * 3);
});

test('a full hold fills the meter once, a dropped hold does not, and neither pays afterwards', () => {
  const full = make('easy'), dropped = make('easy');
  for (const { judge } of [full, dropped]) { judge.add([tap(1, 1, 0, 1)]); judge.press(0, 1); }
  full.judge.update(2);
  dropped.judge.release(0, 1.5);
  const scores = [full.judge.score, dropped.judge.score];
  for (const { judge } of [full, dropped]) { judge.release(0, 2.5); judge.update(3); judge.update(9); }
  expect(full.judge.chargeAt(9)).toBe(0.03);
  expect(dropped.judge.chargeAt(9)).toBe(0.02);
  expect([full.judge.score, dropped.judge.score]).toEqual(scores);
  expect([count(full.log, 'holdEnd'), count(dropped.log, 'holdEnd')]).toEqual([1, 1]);
});

test('the end of Smidge Power leaves combo, accuracy and counts alone', () => {
  const { judge, log } = make('easy');
  hits(judge, 30, 1);
  const before = [judge.combo, judge.bestCombo, judge.accuracy, { ...judge.counts }];
  judge.activate(10);
  judge.update(30);
  expect(count(log, 'boostEnd')).toBe(1);
  expect([judge.combo, judge.bestCombo, judge.accuracy, judge.counts]).toEqual(before);
});

test('the frame rate never changes the result', () => {
  const play = (fps: number) => {
    const { judge, log } = make('easy');
    const lanes = Array.from({ length: 120 }, (_, i) => tap(i, 1 + i * 0.31, i % 3, i % 7 === 0 ? 0.77 : 0));
    judge.add([...lanes, tap(500, 8.013, 3, 14.2)].sort((a, b) => a.time - b.time));
    const events: [number, () => void][] = [[13.777, () => judge.activate(13.777)], [30.123, () => judge.activate(30.123)], [8.013, () => judge.press(3, 8.013)]];
    for (const n of lanes) if (n.id % 17 !== 5) events.push([n.time + 0.013, () => judge.press(n.lane, n.time + 0.013)], [n.time + 0.5, () => judge.release(n.lane, n.time + 0.5)]);
    events.sort((a, b) => a[0] - b[0]);
    let frame = 0;
    for (const [at, run] of events) { while (frame / fps < at) judge.update(frame++ / fps); run(); }
    judge.update(60);
    return { score: judge.score, boostPoints: judge.boostPoints, boosts: judge.boosts, charge: judge.chargeAt(60), counts: judge.counts, best: judge.bestCombo, ends: count(log, 'boostEnd') };
  };
  const want = play(60);
  expect(want.boosts).toBeGreaterThan(0);
  expect(want.boostPoints).toBeGreaterThan(0);
  for (const fps of [5, 24, 30, 144, 240]) expect(play(fps), `${fps} fps`).toEqual(want);
});

test('a new run starts with an empty meter', () => {
  const { judge } = make();
  expect([judge.chargeAt(5), judge.boosting, judge.boosts, judge.boostPoints, judge.activate(5)]).toEqual([0, false, 0, 0, false]);
});

test('the Smidge Power key fires once per press, and only while playing', () => {
  const page = new EventTarget();
  vi.stubGlobal('window', page);
  let playing = true;
  const log: string[] = [];
  const input = new Input(() => ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], (l) => log.push(`down ${l}`), (l) => log.push(`up ${l}`), () => playing, () => 'Space', () => log.push('power'));
  vi.unstubAllGlobals();
  const key = (type: string, code: string, more = {}) => {
    const e = Object.assign(new Event(type, { cancelable: true }), { code, ...more });
    page.dispatchEvent(e);
    return e.defaultPrevented;
  };
  expect(key('keydown', 'Space')).toBe(true); // so Space never clicks a button or scrolls
  expect(key('keydown', 'Space', { repeat: true })).toBe(true);
  key('keydown', 'Space');
  key('keydown', 'KeyD');
  key('keyup', 'KeyD');
  expect(log).toEqual(['power', 'down 0', 'up 0']);
  key('keyup', 'Space');
  key('keydown', 'Space');
  input.letGo(); // the window lost focus
  key('keydown', 'Space');
  key('keyup', 'Space');
  expect(log.filter((x) => x === 'power').length).toBe(3);
  playing = false;
  expect(key('keydown', 'Space')).toBe(false);
  playing = true;
  expect(key('keydown', 'Space', { ctrlKey: true })).toBe(false);
  expect(log.length).toBe(5);
});

test('the fifth key only does something while the fifth lane is in use', () => {
  const page = new EventTarget(), log: string[] = [];
  vi.stubGlobal('window', page);
  let lanes = 4;
  const input = new Input(() => laneKeys(DEFAULTS, lanes), (l) => log.push(`down ${l}`), (l) => log.push(`up ${l}`), () => true, () => 'Space', () => {});
  vi.unstubAllGlobals();
  const key = (type: string) => {
    const e = Object.assign(new Event(type, { cancelable: true }), { code: 'KeyL' });
    page.dispatchEvent(e);
    return e.defaultPrevented;
  };
  expect([key('keydown'), key('keyup'), log.length, input.down[4]]).toEqual([false, false, 0, false]);
  lanes = 5;
  expect([key('keydown'), input.down[4]]).toEqual([true, true]);
  key('keyup');
  expect([log, input.down[4]]).toEqual([['down 4', 'up 4'], false]);
});
