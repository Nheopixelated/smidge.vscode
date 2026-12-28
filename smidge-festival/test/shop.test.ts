import { expect, test } from 'vitest';
import { addToPurse, cleanPurse, type Gain, type Purse } from '../src/game/coins';
import { countdown, DAY, daysUntil, FEATURED, forSale, GRACE, PRICES, rarityOf, REGULAR, resetsAt, shopDay, shopOn, type Prices } from '../src/game/shop';
import { Till, type Answer } from '../src/game/till';
import { ITEMS } from '../src/smidge/outfits';
import code from '../../src/shop.js?raw';

const box = { exports: {} };
new Function('module', code)(box); // it is a plain Node file, so it runs the way Node does it
const host = box.exports as { PRICES: Prices } & Record<'shopDay' | 'resetsAt' | 'shopOn' | 'forSale' | 'daysUntil' | 'dayCounts', (...x: unknown[]) => unknown>;
const START = shopDay(Date.UTC(2026, 11, 28));
const made = (small: number, big: number): Prices => ({ free: 0, ...Object.fromEntries(Array.from({ length: small }, (_, i) => [`small-${i}`, 10 + i])), ...Object.fromEntries(Array.from({ length: big }, (_, i) => [`big-${i}`, 251 + i])) });

test('the game and src/shop.js have the same items, prices and shop for every day', () => {
  expect(host.PRICES).toEqual(PRICES);
  expect(Object.keys(PRICES).sort()).toEqual(ITEMS.map((i) => i.id).sort());
  for (const i of ITEMS) expect(PRICES[i.id] > 0, i.id).toBe(!i.goal && i.price > 0);
  for (let day = START - 50; day < START + 800; day++) {
    expect(host.shopOn(day)).toEqual(shopOn(day));
    for (const id of Object.keys(PRICES)) if (day % 9 === 0) expect(host.daysUntil(id, day)).toBe(daysUntil(id, day));
  }
  expect(host.shopOn(START, made(9, 5))).toEqual(shopOn(START, made(9, 5)));
  for (const now of [0, 1, DAY - 1, DAY, 1798416000000, 1798416000000 + GRACE + 1]) expect([host.shopDay(now), host.resetsAt(now)]).toEqual([shopDay(now), resetsAt(now)]);
});

test('every catalogue: nothing two days in a row, and everything comes back in time', () => {
  const lists = [PRICES, ...[[0, 0], [1, 0], [0, 1], [1, 1], [2, 2], [3, 3], [5, 1], [6, 4], [7, 2], [11, 3], [12, 4], [13, 5], [16, 11], [60, 40]].map(([a, b]) => made(a, b))];
  for (const prices of lists) {
    const all = Object.keys(prices).filter((id) => prices[id] > 0), big = all.filter((id) => prices[id] > 250).length, small = all.length - big;
    const last: Record<string, number> = {};
    for (let day = START; day < START + 400; day++) {
      const { featured, regular } = shopOn(day, prices), today = [...featured, ...regular];
      if (big >= FEATURED * 2) expect(featured.length).toBe(FEATURED);
      if (small >= REGULAR * 2) expect(regular.length).toBe(REGULAR);
      if (all.length > 1 && small !== 1 && big !== 1) expect(today.length).toBeGreaterThan(0);
      expect(new Set(today).size).toBe(today.length);
      for (const id of today) {
        const high = prices[id] > 250, n = high ? big : small, size = Math.max(1, Math.min(high ? FEATURED : REGULAR, Math.floor(n / 2)));
        expect(prices[id]).toBeGreaterThan(0);
        expect(featured.includes(id)).toBe(high);
        if (id in last) { expect(day - last[id]).toBeGreaterThan(1); expect(day - last[id]).toBeLessThanOrEqual(Math.max(2, Math.ceil(n / size))); }
        last[id] = day;
      }
    }
    expect(Object.keys(last).sort()).toEqual(all.sort());
  }
});

test('today: what is there, when it comes back, and never the free or earned things', () => {
  // Fixed, so everybody has the same shop. Adding items changes it: that is fine
  expect(shopOn(20815)).toEqual({ featured: ['cape', 'mushroom'], regular: ['ghost', 'nose', 'bunny', 'mint', 'moustache', 'beanie'] });
  for (const i of ITEMS) {
    const n = daysUntil(i.id, START);
    if (i.goal || !i.price) { expect(n, i.id).toBeNull(); continue; }
    expect(forSale(i.id, START + n!)).toBe(true);
    for (let k = 0; k < n!; k++) expect(forSale(i.id, START + k)).toBe(false);
    expect(n).toBeLessThanOrEqual(6);
  }
  expect([daysUntil('nothing', START), daysUntil('constructor', START), forSale('crown', START)]).toEqual([null, null, false]);
  expect([100, 101, 250, 251, 400, 401].map(rarityOf)).toEqual(['Common', 'Rare', 'Rare', 'Epic', 'Epic', 'Legendary']);
  expect(new Date(resetsAt(Date.UTC(2026, 11, 28, 23, 59, 59, 999))).toISOString()).toBe('2026-12-29T00:00:00.000Z');
  expect(resetsAt(Date.UTC(2026, 11, 29))).toBe(Date.UTC(2026, 11, 30));
  expect([countdown(5 * 36e5 + 12 * 6e4 + 8000), countdown(1), countdown(0), countdown(-5), countdown(DAY)]).toEqual(['5h 12m 08s', '0h 00m 01s', '0h 00m 00s', '0h 00m 00s', '24h 00m 00s']);
});

test('buying: only today, once, with enough coins, and for the price of the catalogue', () => {
  const now = START * DAY + 36e5, rich = { earned: 5000, bought: { wings: 700, 'item-of-the-future': 90 }, daily: { day: '2026-12-27', streak: 3, best: 8 } };
  const [id] = shopOn(START).regular, [big] = shopOn(START).featured, [old] = shopOn(START - 1).regular, [next] = shopOn(START + 1).regular;
  const tell = (buy: unknown, at = now, stored: unknown = rich) => { const r = addToPurse(stored, { buy } as Gain, at); if (r.refused) expect(r.purse).toEqual(cleanPurse(stored)); return r.refused; };
  expect(addToPurse(rich, { buy: { id, day: START, price: 1 } } as Gain, now)).toEqual({ refused: null, purse: { ...rich, bought: { ...rich.bought, [id]: PRICES[id] } } });
  for (const bad of ['x', 5, [], {}, { id: 5, day: START }, { id: 'crown', day: START }, { id: 'clay', day: START }, { id: 'nothing', day: START }, { id: '__proto__', day: START }, { id: 'constructor', day: START }]) expect(tell(bad)).toBe('unknown');
  expect([tell({ id: 'wings', day: START }), tell({ id: next, day: START }), tell({ id: next, day: START + 1 }), tell({ id }), tell({ id, day: String(START) }), tell({ id, day: NaN })]).toEqual(['owned', 'day', 'clock', 'clock', 'clock', 'day']);
  // Just after the reset yesterday's shop still counts, for 60 seconds
  expect([0, GRACE, GRACE + 1].map((late) => tell({ id: old, day: START - 1 }, START * DAY + late))).toEqual([null, null, 'day']);
  expect(tell({ id: old, day: START }, START * DAY)).toBe('day');
  expect(tell({ id, day: START - 2 }, START * DAY)).toBe('day');
  const poor = (earned: number) => ({ earned, bought: {}, daily: { day: '', streak: 0, best: 0 } });
  expect([tell({ id: big, day: START }, now, poor(PRICES[big] - 1)), tell({ id: big, day: START }, now, poor(PRICES[big])), tell({ id: big, day: START }, now, 'broken')]).toEqual(['coins', null, 'coins']);
  expect(addToPurse(poor(PRICES[big] - 10), { coins: 10, buy: { id: big, day: START } }, now).refused).toBeNull(); // the coins of this save count
});

test('the till: coins that come in while a message is under way are never lost or doubled', () => {
  const start = (earned = 0): Purse => ({ earned, bought: {}, daily: { day: '', streak: 0, best: 0 } });
  const sent: [number, Gain][] = [], seen: Purse[] = [], sold: [string, string | null][] = [];
  const till = new Till(start(100), (n, gain) => { sent.push([n, gain]); }, (p) => seen.push(p), (id, no) => sold.push([id, no]));
  const reply = (n: number, purse: unknown, more: Partial<Answer> = {}) => till.answer({ n, purse, saved: true, refused: null, ...more });
  const shown = () => seen.at(-1)!;
  till.save({ buy: { id: 'mint', day: 1 } });
  till.save({ coins: 30 });
  expect([till.buying, shown().earned, shown().bought]).toEqual(['mint', 130, {}]);
  reply(1, { ...start(100), bought: { mint: 60 } });
  expect([till.buying, shown().earned, shown().bought, sold]).toEqual(['', 130, { mint: 60 }, [['mint', null]]]);
  reply(1, start(7)); // the same answer twice, or one nobody asked for, changes nothing
  reply(99, start(7));
  expect(shown().earned).toBe(130);
  reply(2, { ...start(130), bought: { mint: 60 } });
  expect(shown()).toEqual({ ...start(130), bought: { mint: 60 } });

  // Another window spent the coins
  till.save({ buy: { id: 'sky', day: 1 } });
  reply(3, { ...start(130), bought: { mint: 60, sun: 70 } }, { refused: 'coins' });
  expect([shown().bought, sold.at(-1)]).toEqual([{ mint: 60, sun: 70 }, ['sky', 'coins']]);

  // Storing failed: the coins stay on screen and go along with the next save, once
  till.save({ coins: 5, day: '2026-12-28' });
  reply(4, start(130), { saved: false });
  expect([shown().earned, shown().daily.streak]).toEqual([135, 1]);
  till.save({ coins: 2 });
  expect(sent.at(-1)).toEqual([5, { coins: 7, day: '2026-12-28' }]);
  expect(shown().earned).toBe(137);
  reply(5, { ...start(137), daily: { day: '2026-12-28', streak: 1, best: 1 } });
  till.save();
  expect([sent.at(-1), shown().earned]).toEqual([[6, {}], 137]);

  // No answer at all
  till.save({ buy: { id: 'nose', day: 1 } });
  till.tick(Date.now() + 1000);
  expect(till.buying).toBe('nose');
  till.tick(Date.now() + 7000);
  expect([till.buying, sold.at(-1)]).toEqual(['', ['nose', 'storage']]);
});
