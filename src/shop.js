// The daily shop: what every item costs, and which ones are for sale today. There is no server:
// everybody works it out from the date, so it is the same for all. New items come at 00:00 UTC.
// smidge-festival/src/game/shop.ts does the same inside the game. A test checks that both agree.
const PRICES = { // 0 = free, or only earned. Those are never for sale
  wizard: 0, party: 80, beanie: 120, cone: 150, cap: 180, bunny: 250, cowboy: 300, headphones: 350, mushroom: 400, tophat: 500, crown: 0, halo: 0, flame: 0,
  clay: 0, mint: 60, sky: 60, bubblegum: 100, lavender: 100, slime: 150, ghost: 250, cow: 350, tiger: 400, galaxy: 0, gold: 0,
  nose: 70, glasses: 140, moustache: 160, sunglasses: 260, hearts: 380, bowtie: 90, scarf: 170, backpack: 320, cape: 450, wings: 700, medal: 0
};
const FEATURED = 2, REGULAR = 6; // items a day
const BIG = 250; // anything that costs more is a featured item
const SEED = 2832; // the mixed order. This one gives every day a nice mix of kinds
const DAY = 864e5; // milliseconds
const GRACE = 60000; // a purchase that was on its way at the reset still counts

const shopDay = (now) => Math.floor(now / DAY);
const resetsAt = (now) => (shopDay(now) + 1) * DAY;

// A number for each id that looks random, but is always the same
function mix(id) {
  let h = SEED;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}
// Every day the window moves on by its own width. It is never wider than half the list, so nothing
// is there two days in a row, and everything is back after one trip around the list.
function windowOf(prices, count, day, big) {
  const list = Object.keys(prices).filter((id) => prices[id] > 0 && prices[id] > BIG === big).sort((a, b) => mix(a) - mix(b) || (a < b ? -1 : 1));
  const size = Math.max(1, Math.min(count, Math.floor(list.length / 2))), round = Math.max(2, list.length);
  return Array.from({ length: size }, (_, i) => list[(((day * size + i) % round) + round) % round]).filter(Boolean);
}
const shopOn = (day, prices = PRICES) => ({ featured: windowOf(prices, FEATURED, day, true), regular: windowOf(prices, REGULAR, day, false) });
function forSale(id, day, prices = PRICES) {
  const { featured, regular } = shopOn(day, prices);
  return featured.includes(id) || regular.includes(id);
}
// 0 = in the shop on this day. null = never for sale
function daysUntil(id, day, prices = PRICES) {
  if (!Object.hasOwn(prices, id) || !(prices[id] > 0)) return null;
  let n = 0;
  while (!forSale(id, day + n, prices)) n++;
  return n;
}
// A purchase counts for today's shop, and for yesterday's just after the reset
const dayCounts = (day, now) => day === shopDay(now) || (day === shopDay(now) - 1 && now - shopDay(now) * DAY <= GRACE);

module.exports = { PRICES, shopDay, resetsAt, shopOn, forSale, daysUntil, dayCounts, GRACE };
