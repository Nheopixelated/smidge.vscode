// Smidge Coins, the daily song and its streak. Only play money: you earn it by playing.
// src/festival.js has the same rules for saving inside VS Code, so change both together.
import { SONGS, type SongInfo } from '../music/songs';
import type { Difficulty } from './difficulty';
import { gradeOf, type Grade } from './grade';
import { dayCounts, forSale, PRICES, shopDay } from './shop';

export interface Daily { day: string; streak: number; best: number } // day = the last daily song you finished, like 2026-12-28
export interface Purse {
  earned: number; // every coin you ever got
  bought: Record<string, number>; // shop item -> what you paid
  daily: Daily;
}
export interface Gain { coins?: number; day?: string; buy?: { id: string; day: number } } // what happened since the last save. buy.day = the shop day
export type Refusal = 'unknown' | 'owned' | 'day' | 'clock' | 'coins' | 'storage'; // why something was not sold
export const EMPTY: Purse = { earned: 0, bought: {}, daily: { day: '', streak: 0, best: 0 } };

export const balance = (p: Purse) => Math.max(0, p.earned - Object.values(p.bought).reduce((sum, x) => sum + x, 0));

// ---------- Pay ----------
const EXTRA: Record<Difficulty, number> = { easy: 6, normal: 12, hard: 20, expert: 30 }; // so a harder difficulty always pays more
const GRADE: Record<Grade, number> = { S: 0.5, A: 0.3, B: 0.15, C: 0, D: 0 };
const FULL = 0.3;
export interface Pay { parts: [string, number][]; total: number }

// One finished song. Pressing nothing earns nothing.
export function payFor(level: number, difficulty: Difficulty, accuracy: number, full: boolean, dailyStreak = 0): Pay {
  const base = level * 14 + EXTRA[difficulty];
  const grade = gradeOf(accuracy);
  const parts: [string, number][] = [[`Level ${level} song`, Math.round(base * accuracy)]];
  if (GRADE[grade]) parts.push([`Grade ${grade}`, Math.round(base * GRADE[grade])]);
  if (full && accuracy > 0) parts.push(['Full combo', Math.round(base * FULL)]);
  if (dailyStreak && accuracy > 0) parts.push(['Daily song', dailyBonus(dailyStreak)]);
  return { parts, total: parts.reduce((sum, [, coins]) => sum + coins, 0) };
}
// Endless pays a little for every song you get through
export const endlessPay = (difficulty: Difficulty, accuracy: number) => Math.round(EXTRA[difficulty] * accuracy);

// ---------- Daily song ----------
export const DAILY_NEEDS = 0.4; // accuracy
export const dailyBonus = (streak: number) => 40 + 10 * Math.min(10, streak);
const two = (n: number) => String(n).padStart(2, '0');
export const dayOf = (date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
// Counts days. Not from a clock time, so summer time can't skip or repeat a day
export function dayNumber(day: string) {
  const [, y, m, d] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day) ?? [];
  const n = y ? Date.UTC(+y, +m - 1, +d) / 864e5 : NaN;
  return Number.isInteger(n) && new Date(n * 864e5).toISOString().startsWith(day) ? n : NaN; // no 31 February
}

// Everyone gets the same song on the same date. Recordings are left out, because the small file for
// friends doesn't have them. All songs come by once, in a mixed order, before one comes back.
const POOL = SONGS.filter((s) => s.kind !== 'recording');
function order(round: number): SongInfo[] {
  const list = [...POOL];
  let x = (round + 1) * 7919;
  for (let i = list.length - 1; i > 0; i--) {
    x = (Math.imul(x, 48271) >>> 0) % 2147483647;
    const j = x % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
export function dailySong(day = dayOf()): SongInfo {
  const n = dayNumber(day), round = Math.floor(n / POOL.length);
  const list = order(round);
  if (list[0] === order(round - 1).at(-1)) [list[0], list[1]] = [list[1], list[0]]; // never the same song two days in a row
  return list[n % POOL.length];
}

export function finishDaily(d: Daily, day: string): Daily {
  const last = dayNumber(d.day), now = dayNumber(day);
  if (Number.isNaN(now) || last >= now) return d; // done already
  const streak = last === now - 1 ? d.streak + 1 : 1;
  return { day, streak, best: Math.max(d.best, streak) };
}
// The streak lives until you miss a whole day
export const streakNow = (d: Daily, day = dayOf()) => (dayNumber(d.day) >= dayNumber(day) - 1 ? d.streak : 0);

// ---------- Saving ----------
const MAX = 1e9;
const whole = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= MAX;
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function cleanBought(raw: unknown): Record<string, number> {
  if (!isObject(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([id, paid]) => /^[a-z][a-z0-9-]{0,29}$/.test(id) && !(id in {}) && whole(paid)).slice(0, 200)) as Record<string, number>;
}
export function cleanPurse(raw: unknown, today = dayOf()): Purse {
  const r = isObject(raw) ? raw : {}, d = isObject(r.daily) ? r.daily : {};
  const best = whole(d.best) ? d.best : 0;
  // A day in the future comes from a wrong clock, and would block the daily song until then
  const good = typeof d.day === 'string' && dayNumber(d.day) <= dayNumber(today) + 1 && whole(d.streak) && d.streak > 0;
  return {
    earned: whole(r.earned) ? r.earned : 0, bought: cleanBought(r.bought),
    daily: good ? { day: d.day as string, streak: d.streak as number, best: Math.max(best, d.streak as number) } : { ...EMPTY.daily, best }
  };
}
// Everything new except a purchase
export const withGain = (p: Purse, gain: Gain): Purse => ({
  ...p, earned: Math.min(MAX, p.earned + (whole(gain.coins) ? gain.coins : 0)), daily: gain.day ? finishDaily(p.daily, gain.day) : p.daily
});
// Why this can't be bought now, or null when it can
export function refusal(p: Purse, buy: unknown, now = Date.now()): Refusal | null {
  const { id, day } = isObject(buy) ? buy : {};
  if (typeof id !== 'string' || !Object.hasOwn(PRICES, id) || !PRICES[id]) return 'unknown';
  if (Object.hasOwn(p.bought, id)) return 'owned';
  if (typeof day !== 'number' || day > shopDay(now)) return 'clock';
  if (!dayCounts(day, now) || !forSale(id, day)) return 'day';
  return balance(p) < PRICES[id] ? 'coins' : null;
}
// A save file from another computer: the best of both, so loading it twice changes nothing and nothing gets lost
export function mergePurses(own: unknown, other: unknown): Purse {
  const a = cleanPurse(own), b = cleanPurse(other), last = (d: Daily) => dayNumber(d.day) || 0;
  const later = last(b.daily) - last(a.daily) || b.daily.streak - a.daily.streak;
  return {
    earned: Math.max(a.earned, b.earned), bought: { ...a.bought, ...b.bought, ...a.bought }, // what is yours stays first in the list, at the price you paid
    daily: { ...(later > 0 ? b.daily : a.daily), best: Math.max(a.daily.best, b.daily.best) }
  };
}
// Two windows can be open. Each one only says what is new, so coins are never lost or counted twice.
// The price always comes from the catalogue here, never from who asks.
export function addToPurse(stored: unknown, gain: Gain = {}, now = Date.now()): { purse: Purse; refused: Refusal | null } {
  const purse = withGain(cleanPurse(stored), gain);
  const refused = gain.buy ? refusal(purse, gain.buy, now) : null;
  return { purse: gain.buy && !refused ? { ...purse, bought: { ...purse.bought, [gain.buy.id]: PRICES[gain.buy.id] } } : purse, refused };
}
