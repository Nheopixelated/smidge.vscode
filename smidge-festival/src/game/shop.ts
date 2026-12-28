// The daily shop: which items are for sale today. There is no server: everybody works it out from
// the date, so it is the same for all. New items come at 00:00 UTC.
// src/shop.js does the same for saving inside VS Code. A test checks that both agree.
import { ITEMS } from '../smidge/outfits';

export type Prices = Record<string, number>; // 0 = free, or only earned. Those are never for sale
export const PRICES: Prices = Object.fromEntries(ITEMS.map((i) => [i.id, i.goal ? 0 : i.price]));

export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
const COMMON = 100, RARE = 250, EPIC = 400; // the highest price of each
export const rarityOf = (price: number): Rarity => (price <= COMMON ? 'Common' : price <= RARE ? 'Rare' : price <= EPIC ? 'Epic' : 'Legendary');

export const FEATURED = 2, REGULAR = 6; // items a day
const BIG = 250; // anything that costs more is a featured item
const SEED = 2832; // the mixed order. This one gives every day a nice mix of kinds
export const DAY = 864e5; // milliseconds
export const GRACE = 60000; // a purchase that was on its way at the reset still counts

export const shopDay = (now: number) => Math.floor(now / DAY);
export const resetsAt = (now: number) => (shopDay(now) + 1) * DAY;

// A number for each id that looks random, but is always the same
function mix(id: string) {
  let h = SEED;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}
// Every day the window moves on by its own width. It is never wider than half the list, so nothing
// is there two days in a row, and everything is back after one trip around the list.
function windowOf(prices: Prices, count: number, day: number, big: boolean) {
  const list = Object.keys(prices).filter((id) => prices[id] > 0 && prices[id] > BIG === big).sort((a, b) => mix(a) - mix(b) || (a < b ? -1 : 1));
  const size = Math.max(1, Math.min(count, Math.floor(list.length / 2))), round = Math.max(2, list.length);
  return Array.from({ length: size }, (_, i) => list[(((day * size + i) % round) + round) % round]).filter(Boolean);
}
export const shopOn = (day: number, prices = PRICES) => ({ featured: windowOf(prices, FEATURED, day, true), regular: windowOf(prices, REGULAR, day, false) });
export function forSale(id: string, day: number, prices = PRICES) {
  const { featured, regular } = shopOn(day, prices);
  return featured.includes(id) || regular.includes(id);
}
// 0 = in the shop on this day. null = never for sale
export function daysUntil(id: string, day: number, prices = PRICES): number | null {
  if (!Object.hasOwn(prices, id) || !(prices[id] > 0)) return null;
  let n = 0;
  while (!forSale(id, day + n, prices)) n++;
  return n;
}
// A purchase counts for today's shop, and for yesterday's just after the reset
export const dayCounts = (day: number, now: number) => day === shopDay(now) || (day === shopDay(now) - 1 && now - shopDay(now) * DAY <= GRACE);

// 5h 12m 08s
export function countdown(left: number) {
  const s = Math.max(0, Math.ceil(left / 1000)), two = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600)}h ${two(Math.floor(s / 60) % 60)}m ${two(s % 60)}s`;
}
