import { expect, test } from 'vitest';
import { addToPurse, balance, cleanPurse, dailyBonus, dailySong, dayNumber, dayOf, EMPTY, endlessPay, finishDaily, payFor, streakNow } from '../src/game/coins';
import { DIFFICULTIES } from '../src/game/difficulty';
import { levelOf } from '../src/game/levels';
import { SONGS } from '../src/music/songs';

const dayAt = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
const pay = (level: number, accuracy: number, full = false, streak = 0) => payFor(level, 'normal', accuracy, full, streak).total;

test('harder pays more: higher levels, and every harder difficulty of the same song', () => {
  for (let level = 2; level <= 10; level++) expect(pay(level, 0.9)).toBeGreaterThan(pay(level - 1, 0.9));
  for (const s of SONGS) DIFFICULTIES.slice(1).forEach((d, i) => expect(payFor(levelOf(s.id, d), d, 0.9, false).total, s.id).toBeGreaterThan(payFor(levelOf(s.id, DIFFICULTIES[i]), DIFFICULTIES[i], 0.9, false).total));
});

test('good grades, full combos and the daily song pay extra, and pressing nothing pays nothing', () => {
  expect(pay(5, 0.95)).toBeGreaterThan(pay(5, 0.94) + 10);
  expect(pay(5, 0.9)).toBeGreaterThan(pay(5, 0.89) + 5);
  expect(pay(5, 0.95, true)).toBeGreaterThan(pay(5, 0.95));
  expect(pay(5, 0.8, false, 3)).toBe(pay(5, 0.8) + dailyBonus(3));
  expect(payFor(10, 'expert', 0, true, 5)).toEqual({ parts: [['Level 10 song', 0]], total: 0 });
  expect(payFor(10, 'expert', 1, true).total).toBe(306);
  for (const d of DIFFICULTIES) { const p = payFor(3, d, 0.973, true, 2); expect(p.total).toBe(p.parts.reduce((n, [, x]) => n + x, 0)); expect(Number.isInteger(p.total)).toBe(true); }
  expect(DIFFICULTIES.map((d) => endlessPay(d, 1))).toEqual([6, 12, 20, 30]);
  expect(endlessPay('expert', 0)).toBe(0);
});

test('the daily song: one per date, in every version, all of them before one repeats, never twice in a row', () => {
  const pool = SONGS.filter((s) => s.kind !== 'recording').length;
  const start = Math.ceil(dayNumber('2026-12-28') / pool) * pool;
  const ids = Array.from({ length: pool * 40 }, (_, i) => dailySong(dayAt(start + i)));
  expect(ids.some((s) => s.kind === 'recording')).toBe(false);
  for (let round = 0; round < 40; round++) expect(new Set(ids.slice(round * pool, (round + 1) * pool)).size).toBe(pool);
  ids.forEach((s, i) => i && expect(s.id).not.toBe(ids[i - 1].id));
  expect(dailySong('2026-12-28')).toBe(dailySong('2026-12-28'));
  expect(dailySong()).toBe(dailySong(dayOf()));
  // Fixed forever, so two people with different copies of the game agree. Adding songs changes it: that is fine, but then share a new file
  expect(['2026-12-28', '2026-12-29', '2027-01-01'].map((d) => dailySong(d).id)).toMatchInlineSnapshot(`
    [
      "hyperspace-karaoke",
      "fur-elise",
      "trampoline-traffic",
    ]
  `);
});

test('days: real dates only, also over new year, leap days and summer time', () => {
  for (const bad of ['', '2026-13-01', '2026-02-30', '26-1-1', '2026-12-28T00', 'x']) expect(dayNumber(bad)).toBeNaN();
  expect(dayNumber('2027-01-01') - dayNumber('2026-12-31')).toBe(1);
  expect(dayNumber('2028-03-01') - dayNumber('2028-02-28')).toBe(2);
  expect(dayOf(new Date(2026, 2, 29, 23, 59))).toBe('2026-03-29');
  expect(dayOf(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05');
});

test('the streak grows each day, stays the same twice a day, and starts over after a missed day', () => {
  let d = finishDaily(EMPTY.daily, '2026-12-30');
  expect(d).toEqual({ day: '2026-12-30', streak: 1, best: 1 });
  expect(finishDaily(d, '2026-12-30')).toBe(d);
  d = finishDaily(finishDaily(d, '2026-12-31'), '2027-01-01');
  expect(d).toEqual({ day: '2027-01-01', streak: 3, best: 3 });
  expect([streakNow(d, '2027-01-01'), streakNow(d, '2027-01-02'), streakNow(d, '2027-01-03')]).toEqual([3, 3, 0]);
  expect(finishDaily(d, '2027-01-03')).toEqual({ day: '2027-01-03', streak: 1, best: 3 });
  expect(finishDaily(d, '2026-12-31')).toBe(d); // the clock was turned back
  expect(finishDaily(d, 'nonsense')).toBe(d);
  expect(streakNow(EMPTY.daily)).toBe(0);
});

test('a broken purse is repaired, and a day from a wrong clock does not block the daily song', () => {
  for (const bad of [undefined, null, 5, 'x', [], {}, { earned: -5, bought: 'x', daily: 7 }, { earned: 1.5 }, { earned: Infinity }, { earned: '900' }]) expect(cleanPurse(bad)).toEqual(EMPTY);
  expect(cleanPurse(JSON.parse('{"earned":50,"bought":{"mint":60,"__proto__":{"x":1},"constructor":5,"BAD":1,"cap":-1,"sky":"60"}}'))).toEqual({ earned: 50, bought: { mint: 60 }, daily: EMPTY.daily });
  expect(balance(cleanPurse({ earned: 50, bought: { mint: 60 } }))).toBe(0);
  const daily = { day: '2030-01-01', streak: 4, best: 9 };
  expect(cleanPurse({ daily }, '2026-12-28').daily).toEqual({ day: '', streak: 0, best: 9 });
  expect(cleanPurse({ daily }, '2030-01-01').daily).toEqual(daily);
  expect(cleanPurse({ daily: { ...daily, best: 1 } }, '2030-01-01').daily.best).toBe(4);
});

test('gains are added to what is stored, never copied over it', () => {
  const today = dayOf(), yesterday = dayAt(dayNumber(today) - 1);
  const stored = { earned: 500, bought: { mint: 60 }, daily: { day: yesterday, streak: 4, best: 6 } };
  expect(addToPurse(stored)).toEqual({ purse: stored, refused: null });
  expect(addToPurse(stored, { coins: 25, day: today }).purse).toEqual({ earned: 525, bought: { mint: 60 }, daily: { day: today, streak: 5, best: 6 } });
  expect(addToPurse(stored, { coins: -9 }).purse.earned).toBe(500);
  expect(addToPurse(stored, { coins: 1e12 }).purse.earned).toBe(500);
});
