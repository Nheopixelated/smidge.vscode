// The toy town: somebody emptied the toy box on the carpet and built a town out of it, with a clockwork train and a box that keeps a surprise.
import { hash, type Builder } from './build';
import { crate, CREAM, DARK, HONEY, fence, lamps, lantern, picture, roofing, scatter, steam } from './kit';
import { person } from './people';
import { perch, type Place } from './place';

const RED = '#bc4a40', BLUE = '#4074ac', GREEN = '#50985c', YELLOW = '#dca83e', VIOLET = '#8a5a9c', WOODEN = '#c79a70', PALE = '#ddc6a0', STEEL = '#8c929a', FUR = '#a8785a', PANE = '#ffc070';
const PAINT = [RED, BLUE, GREEN, YELLOW, VIOLET];
const PIPS: string[][] = [['.....', '.#.#.', '#####', '.###.', '..#..'], ['..#..', '.###.', '#####', '.#.#.', '.#.#.'], ['.###.', '#...#', '#.#.#', '#...#', '.###.'], ['..##.', '..#.#', '..#..', '###..', '###..']]; // heart, house, button, note
const round = (b: Builder, x: number, y: number, z: number, w: number, h: number, d: number, c: string, shade = 1) => { b.box(x, y, z, w, h, d * 0.56, c, shade); b.box(x, y, z, w * 0.56, h - 0.01, d, c, shade); b.box(x, y, z, w * 0.82, h - 0.02, d * 0.82, c, shade); };
// A wooden cube with painted edges and a picture on two sides
const cube = (b: Builder, x: number, y: number, z: number, s: number, i: number, turn = 0) => b.at(x, y, z, () => {
  const c = PAINT[i % 5]; b.box(0, 0, 0, s, s, s, PALE); for (const [dx, dy, w, h] of [[0, 0, s, 0.14 * s], [0, 0.86 * s, s, 0.14 * s], [-0.43 * s, 0, 0.14 * s, s], [0.43 * s, 0, 0.14 * s, s]]) { b.box(dx, dy, s / 2, w, h, 0.06 * s, c); b.box(-s / 2, dy, dx, 0.06 * s, h, w, c); }
  picture(b, 0, 0.24 * s, s / 2 + 0.02 * s, 0.105 * s, PIPS[i % 4], { '#': PAINT[(i + 2) % 5] }, -1, 0.05 * s); b.at(-s / 2 - 0.02 * s, 0.24 * s, 0, () => picture(b, 0, 0, 0, 0.105 * s, PIPS[(i + 1) % 4], { '#': PAINT[(i + 3) % 5] }, -1, 0.05 * s), -Math.PI / 2);
}, turn);
const pillar = (b: Builder, x: number, z: number, w: number, h: number, c: string, y = 0) => { round(b, x, y, z, w, h, w, c); round(b, x, y, z, w * 1.2, 0.18, w * 1.2, WOODEN); round(b, x, y + h - 0.18, z, w * 1.2, 0.18, w * 1.2, WOODEN); };
const DARKER = ['#943a34', '#335c8a', '#3f7848', '#ac8030', '#6c467c'];
// A house out of the building box: every floor is one block. `top` is the kind of roof
const home = (b: Builder, x: number, z: number, i: number, h = 4, w = 4, top: 'gable' | 'point' | 'flat' = 'gable') => {
  const c = PAINT[i % 5], roof = PAINT[(i + 1) % 5], dark = DARKER[(i + 1) % 5], wall = i % 2 ? PALE : WOODEN, floors = Math.max(1, Math.floor(h / 2.1)), up = h / floors, big = w > 5 ? 1.3 : 1;
  b.box(x, 0, z, w + 0.3, 0.24, w + 0.3, c); for (let f = 0; f < floors; f++) { b.box(x, f * up, z, w, up, w, f % 2 ? c : wall, f % 2 ? 0.94 : 1); b.box(x, (f + 1) * up - 0.16, z, w + 0.2, 0.16, w + 0.2, f % 2 ? wall : c); }
  for (let f = 0; f < floors; f++) for (const s of [-1, 1]) {
    const y = f * up + 0.65, frame = f % 2 ? CREAM : c, door = !f && s < 0; b.box(x + s * w * 0.23, y - 0.1, z + w / 2, 1.04 * big, 1.14, 0.12, frame); b.glow(x + s * w * 0.23, y, z + w / 2 + 0.04, 0.78 * big, 0.92, 0.12, PANE, b.random() * 0.8); b.box(x + s * w * 0.23, y, z + w / 2 + 0.06, 0.08, 0.92, 0.12, frame);
    b.at(x - w / 2, 0, z + s * w * 0.23, () => { if (door) { b.box(0, 0, 0, 1.2, 1.8, 0.12, CREAM); b.box(0, 0, 0.05, 0.92, 1.64, 0.12, dark); b.box(0.28, 0.76, 0.12, 0.14, 0.14, 0.1, HONEY); b.box(0, 0, 0.4, 1.3, 0.16, 0.7, WOODEN); } else { b.box(0, y - 0.1, 0, 1.04 * big, 1.14, 0.12, frame); b.glow(0, y, 0.04, 0.78 * big, 0.92, 0.12, PANE, b.random() * 0.8); b.box(0, y, 0.06, 0.08, 0.92, 0.12, frame); } }, -Math.PI / 2);
  }
  if (top === 'gable') { roofing(b, x, h, z, w, w, roof, dark, wall, { front: i % 2 === 0, window: PANE }); b.box(x + w * 0.27, h, z - w * 0.2, 0.6, w * 0.7, 0.6, dark); b.box(x + w * 0.27, h + w * 0.7, z - w * 0.2, 0.8, 0.16, 0.8, CREAM); }
  else if (top === 'point') { for (let k = 0; k < 7; k++) b.box(x, h + k * 0.5, z, (w + 0.6) * (1 - k / 7.6), 0.52, (w + 0.6) * (1 - k / 7.6), k % 2 ? dark : roof); b.box(x, h + 3.5, z, 0.5, 0.5, 0.5, HONEY); }
  else { b.box(x, h, z, w + 0.5, 0.3, w + 0.5, roof); for (let k = 0; k < 4; k++) { const t = (k - 1.5) * ((w + 0.1) / 3.4); b.box(x + t, h + 0.3, z + w / 2, 0.7, 0.6, 0.5, k % 2 ? CREAM : roof); b.box(x - w / 2, h + 0.3, z + t, 0.5, 0.6, 0.7, k % 2 ? roof : CREAM); } }
};
// Trees: round wooden discs on a stick, bigger ones below
const lolly = (b: Builder, x: number, z: number, s: number, i: number) => { const c = i % 3 ? GREEN : '#4a8a86', l = i % 3 ? '#79ac84' : '#68a89c'; b.box(x, 0, z, 0.32 * s, 3.8 * s, 0.32 * s, WOODEN); round(b, x, 0, z, 1.1 * s, 0.18 * s, 1.1 * s, WOODEN); for (let k = 0; k < 4; k++) round(b, x, (1.2 + k * 0.62) * s, z, (2.1 - k * 0.45) * s, 0.6 * s, (2.1 - k * 0.45) * s, k % 2 ? l : c); b.box(x, 3.7 * s, z, 0.32 * s, 0.32 * s, 0.32 * s, YELLOW); };
const drum = (b: Builder, x: number, z: number, s: number, c = RED) => { round(b, x, 0, z, 1.6 * s, 1.3 * s, 1.6 * s, c); for (const y of [0, 1.16]) round(b, x, y * s, z, 1.76 * s, 0.18 * s, 1.76 * s, YELLOW); round(b, x, 1.32 * s, z, 1.4 * s, 0.06 * s, 1.4 * s, CREAM); for (const t of [-0.5, 0, 0.5]) { b.box(x + t * s * 0.8, 0.18 * s, z + (t ? 0.66 : 0.8) * s, 0.07 * s, 1 * s, 0.06 * s, CREAM); b.box(x - (t ? 0.66 : 0.8) * s, 0.18 * s, z + t * s * 0.8, 0.06 * s, 1 * s, 0.07 * s, CREAM); } };
const ball = (b: Builder, x: number, z: number, s: number, c: string, d: string, y = 0) => { round(b, x, y, z, 0.8 * s, 1.2 * s, 0.8 * s, c); round(b, x, y + 0.16 * s, z, 1.16 * s, 0.88 * s, 1.16 * s, c); round(b, x, y + 0.42 * s, z, 1.24 * s, 0.36 * s, 1.24 * s, d); };
const top = (b: Builder, x: number, z: number, s: number) => b.move('turn', x, 0, z, () => { b.box(x, 0, z, 0.2 * s, 0.4 * s, 0.2 * s, WOODEN); round(b, x, 0.3 * s, z, 0.8 * s, 0.3 * s, 0.8 * s, VIOLET); round(b, x, 0.58 * s, z, 1.5 * s, 0.24 * s, 1.5 * s, VIOLET); round(b, x, 0.8 * s, z, 1.8 * s, 0.24 * s, 1.8 * s, YELLOW); round(b, x, 1.02 * s, z, 1.2 * s, 0.24 * s, 1.2 * s, RED); b.box(x, 1.25 * s, z, 0.18 * s, 0.7 * s, 0.18 * s, WOODEN); b.box(x, 1.9 * s, z, 0.32 * s, 0.2 * s, 0.32 * s, WOODEN); });
const rings = (b: Builder, x: number, z: number, s: number) => { round(b, x, 0, z, 2.2 * s, 0.16 * s, 2.2 * s, WOODEN); for (let i = 0; i < 5; i++) { const w = (2 - i * 0.3) * s; round(b, x, (0.16 + i * 0.42) * s, z, w, 0.3 * s, w, PAINT[i]); round(b, x, (0.25 + i * 0.42) * s, z, w * 0.86, 0.34 * s, w * 0.86, DARKER[i]); } b.glow(x, 2.26 * s, z, 0.5 * s, 0.5 * s, 0.5 * s, HONEY, 0.1); b.light(x, 2.4 * s, z + 0.4, 4, HONEY, 0.7); };
const lamppost = (b: Builder, x: number, z: number, i: number) => { pillar(b, x, z, 0.36, 2.6, PAINT[i % 5]); b.box(x, 2.6, z, 0.9, 0.16, 0.9, WOODEN); b.glow(x, 2.76, z, 0.6, 0.6, 0.6, HONEY, 0.05 + (i % 4) * 0.12); b.box(x, 3.36, z, 0.9, 0.16, 0.9, PAINT[i % 5]); b.box(x, 3.52, z, 0.4, 0.2, 0.4, PAINT[i % 5]); b.light(x - 0.3, 2.9, z + 0.3, 5, HONEY, 0.8); };
// A crayon that stands on its end, tip up
const crayon = (b: Builder, x: number, z: number, h: number, i: number, s = 0.5) => { round(b, x, 0, z, s, h, s, PAINT[i % 5]); for (const y of [h * 0.12, h * 0.8]) round(b, x, y, z, s * 1.05, 0.1, s * 1.05, DARKER[i % 5]); round(b, x, h * 0.3, z, s * 1.04, h * 0.36, s * 1.04, CREAM); round(b, x, h, z, s * 0.7, s * 0.4, s * 0.7, DARKER[i % 5]); b.box(x, h + s * 0.4, z, s * 0.36, s * 0.4, s * 0.36, PAINT[i % 5]); };
// Books lying on each other, with their backs to the road
const books = (b: Builder, x: number, z: number, n: number, i: number, s = 1) => { let y = 0; for (let k = 0; k < n; k++) { const h = (0.44 + hash(k, i) * 0.22) * s, w = (2.2 - (k % 2) * 0.24) * s, d = (3 - ((k * 2) % 3) * 0.24) * s; b.at(x, y, z, () => { b.box(0, 0, 0, w, h, d, PAINT[(i + k) % 5]); b.box(0.06 * s, 0.07 * s, 0, w, h - 0.14 * s, d + 0.03, CREAM); b.box(-w / 2 - 0.02, 0, 0, 0.06, h, d, DARKER[(i + k) % 5]); for (const t of [-0.32, 0.32]) b.box(-w / 2 - 0.05, 0, t * d, 0.05, h, 0.12, HONEY); }, (hash(k, i + 4) - 0.5) * 0.24); y += h; } return y; };
// A teddy bear that sits on the floor and faces the road
const teddy = (b: Builder, x: number, y: number, z: number, s: number, c = FUR, turn = -Math.PI / 2, bow = RED) => b.at(x, y, z, () => {
  const l = '#cda480'; round(b, 0, 0, 0, 1.5, 1.5, 1.2, c); b.box(0, 0.24, 0.58, 0.84, 0.94, 0.1, l); for (const q of [-1, 1]) { b.box(q * 0.62, 0, 0.8, 0.52, 0.5, 1, c); b.box(q * 0.62, 0.06, 1.28, 0.4, 0.42, 0.08, l); b.box(q * 0.86, 0.62, 0.3, 0.42, 0.72, 0.56, c); b.box(q * 0.8, 0.52, 0.56, 0.4, 0.36, 0.4, c); b.box(q * 0.52, 2.44, 0, 0.44, 0.44, 0.36, c); b.box(q * 0.52, 2.5, 0.17, 0.24, 0.26, 0.06, l); b.box(q * 0.34, 2.12, 0.58, 0.15, 0.2, 0.06, DARK); b.box(q * 0.24, 1.36, 0.62, 0.32, 0.26, 0.12, bow); }
  round(b, 0, 1.4, 0, 1.46, 1.16, 1.16, c); b.box(0, 1.54, 0.6, 0.66, 0.46, 0.28, l); b.box(0, 1.84, 0.74, 0.26, 0.16, 0.08, DARK); b.box(0, 1.4, 0.66, 0.14, 0.18, 0.12, HONEY);
}, turn, s);
const track = (b: Builder, x: number) => { for (let i = 0; i < 24; i++) b.box(x, 0, -i - 0.5, 1.5, 0.08, 0.34, WOODEN); for (const s of [-0.45, 0.45]) b.box(x + s, 0.08, -12, 0.12, 0.1, 24, STEEL); };
const wheel = (b: Builder, x: number, y: number, z: number, r: number, c = YELLOW) => { b.box(x, y - r, z, 0.2, r * 2, r * 1.2, c); b.box(x, y - r * 0.6, z, 0.2, r * 1.2, r * 2, c); b.box(x, y - r * 0.84, z, 0.18, r * 1.68, r * 1.68, c); b.box(x - 0.1, y - r * 0.3, z, 0.1, r * 0.6, r * 0.6, WOODEN); }; // turns towards the road

// The key of a clockwork toy. It goes on by a quarter with every beat, like the hand of a watch
const key = (b: Builder, x: number, y: number, z: number, s = 1, axis = -Math.PI / 2) => b.at(x, y, z, () => { b.box(0, -0.09 * s, 0.2 * s, 0.18 * s, 0.18 * s, 0.6 * s, STEEL); b.move('step', 0, 0, 0.5 * s, () => { b.box(0, -0.12 * s, 0.5 * s, 0.3 * s, 0.24 * s, 0.14 * s, YELLOW); for (const q of [-1, 1]) { b.box(q * 0.5 * s, -0.34 * s, 0.5 * s, 0.2 * s, 0.68 * s, 0.12 * s, YELLOW); b.box(q * 0.74 * s, -0.24 * s, 0.5 * s, 0.2 * s, 0.48 * s, 0.12 * s, YELLOW); b.box(q * 0.32 * s, -0.24 * s, 0.5 * s, 0.2 * s, 0.48 * s, 0.12 * s, YELLOW); } }, 0); }, axis);
const verge = (b: Builder) => scatter(b, 7, 0.8, 2.4, (x, z, i) => (i % 3 === 0 ? b.hop(() => cube(b, x, 0, z, 0.5, i, b.random() - 0.5), 0.3) : i % 3 === 1 ? b.hop(() => ball(b, x, z, 0.42, PAINT[i % 5], CREAM), 0.5) : b.box(x, 0, z, 0.3, 0.5, 0.3, PAINT[(i * 2) % 5])));
// The edge of the room: piles of the biggest toys, and steps of the staircase behind them
const pile = (b: Builder, i: number) => {
  const m = (z: number) => (i % 2 ? -24 - z : z), t = i % 3;
  if (t === 0) { drum(b, 22, m(-5), 3, PAINT[i % 5]); cube(b, 21.4, 0, m(-18), 3.6, i, 0.2); cube(b, 21.6, 3.6, m(-18), 2.8, i + 2, -0.1); }
  else if (t === 1) { const y = books(b, 22, m(-6), 5, i, 2.1); cube(b, 22, y, m(-6), 2.4, i + 1, 0.3); rings(b, 21.4, m(-18.6), 2.4); }
  else { for (let k = 0; k < 5; k++) crayon(b, 20.8 + (k % 2) * 1.2, m(-3 - k * 1.6), 5.4 + hash(k, i) * 2.6, i + k, 1.3); ball(b, 22, m(-18.4), 3.4, PAINT[(i + 1) % 5], CREAM); }
  home(b, 28, m(-10), i + 1, 9, 6, (['gable', 'flat', 'point'] as const)[t]); lolly(b, 22, -12.4, 2.2, i);
  for (let k = 0; k < 4; k++) b.box(33 + k * 0.6, 0, -12, 5 - k, 4 + k * 2.4, 23.4, ['#6a4a34', '#7a563c', '#8a6446', '#9c7452'][k]);
};
// The toy box, wide open. A bear, a ball and a sword look out, and some things already got away
const chest = (b: Builder) => {
  verge(b); pile(b, 0); home(b, 14.6, -4, 2, 4.4, 4); lolly(b, 13.4, -20.4, 1.6, 1); lolly(b, 16, -18.4, 2, 0); b.at(8.8, 0, -12, () => {
    b.box(0, 0, 0, 8, 3, 4, RED); for (const y of [0, 1.5]) { b.box(0, y, 0, 8.04, 0.05, 4.04, DARKER[0]); } b.box(0, 0, 0, 8.3, 0.4, 4.3, WOODEN); b.box(0, 2.8, 1.98, 8.3, 0.34, 0.3, WOODEN); b.box(0, 2.8, -1.98, 8.3, 0.34, 0.3, WOODEN); for (const s of [-1, 1]) { b.box(s * 4, 2.8, 0, 0.3, 0.34, 4.2, WOODEN); for (const d of [-1, 1]) b.box(s * 3.95, 0, d * 1.95, 0.44, 3, 0.44, WOODEN); }
    b.box(0, 2.9, 0, 7.6, 0.08, 3.6, DARKER[4]); picture(b, 0, 0.7, 2.06, 0.36, PIPS[0], { '#': CREAM }, -1, 0.1); for (const s of [-1, 1]) picture(b, s * 2.6, 0.9, 2.06, 0.26, PIPS[s < 0 ? 3 : 2], { '#': YELLOW }, -1, 0.1); // the chest
    b.box(0, 3, -2.3, 8.3, 3.8, 0.4, DARKER[0]); b.box(0, 3.3, -2.06, 7.5, 3.1, 0.1, '#d8a0a0'); for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) b.box(-3 + i * 1.5 + (k ? 0.4 : -0.2), 3.8 + k * 1.4, -2, 0.3, 0.3, 0.06, CREAM); b.box(0, 6.8, -2.2, 8.5, 0.3, 0.8, WOODEN); // its lid
    teddy(b, -1.5, 2.2, 0.2, 1.24, FUR, 0, BLUE); ball(b, 1, 0.2, 1.5, YELLOW, CREAM, 2.6); cube(b, 3, 2.8, -0.3, 1.4, 1, 0.3); b.box(2.1, 2.9, -1, 0.44, 3.4, 0.14, PALE); b.box(2.1, 6.3, -1, 0.22, 0.26, 0.14, PALE); b.box(2.1, 4.5, -1, 1.2, 0.26, 0.3, BLUE); b.box(2.1, 3, -1, 0.34, 1.5, 0.24, DARK); for (let i = 0; i < 4; i++) round(b, -3.2, 2.8 + i * 0.44, 0.2, 1.2 - i * 0.24, 0.42, 1.2 - i * 0.24, PAINT[(i + 1) % 5]);
    b.light(0, 5, 3, 7, HONEY, 0.6);
  }, -Math.PI / 2);
  b.hop(() => cube(b, 4.8, 0, -6.6, 1, 2, 0.4), 0.35, 0); b.hop(() => ball(b, 5.8, -17.6, 0.9, GREEN, CREAM), 0.6, 0.5); person(b, 'windup', '#f0cc6c', 'juggle', 3.8, -10, -0.4); drum(b, 5, -19.6, 0.8, BLUE); top(b, 5.2, -4, 0.9); lamppost(b, 3, -2.4, 1); lamppost(b, 3, -21.6, 3);
};
// Somebody is still building: a tower of cubes, with a crane beside it
const crane = (b: Builder) => {
  verge(b); pile(b, 1); home(b, 14.4, -19.6, 3, 5, 4, 'point'); lolly(b, 13.4, -13, 1.5, 2);
  for (const [x, y, z, s, i, t] of [[7.2, 0, -6, 2.1, 0, 0.05], [7, 0, -8.4, 2.1, 1, -0.06], [9.5, 0, -7.1, 2.1, 3, 0.1], [7.2, 2.1, -7.2, 2, 2, -0.12], [9.4, 2.1, -7.2, 1.9, 4, 0.08], [7.8, 4.1, -7.2, 1.8, 1, 0.1]]) cube(b, x, y, z, s, i, t);
  const x = 7.6, z = -14.4; b.box(x, 0, z, 3, 0.5, 3, YELLOW); for (const s of [-1, 1]) b.box(x + s * 1.2, 0, z, 0.8, 0.8, 3.4, DARK); for (let k = 0; k < 6; k++) { for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x + dx * 0.5, 0.5 + k * 1.1, z + dz * 0.5, 0.2, 1.1, 0.2, YELLOW); b.box(x, 0.5 + k * 1.1, z, 1.24, 0.16, 1.24, DARKER[3]); if (k) for (let q = 0; q < 4; q++) b.box(x - 0.5, 0.72 + k * 1.1 + q * 0.2, z - 0.36 + q * 0.24, 0.1, 0.2, 0.26, DARKER[3]); }
  b.box(x, 7.1, z, 1.7, 1.4, 1.7, RED); b.glow(x, 7.5, z + 0.84, 1.1, 0.7, 0.1, PANE, 0.1); b.glow(x - 0.84, 7.5, z, 0.1, 0.7, 1.1, PANE, 0.1); b.box(x, 8.5, z, 1.9, 0.2, 1.9, CREAM); b.box(x, 8.7, z + 2.4, 0.5, 0.3, 10, YELLOW); b.box(x, 9.2, z + 1.6, 0.2, 0.2, 7, YELLOW); for (let k = 0; k < 7; k++) b.box(x, 8.9, z - 1.6 + k * 1.08, 0.16, 0.4, 0.2, DARKER[3]); b.box(x, 8, z - 2.2, 1.2, 1, 1, BLUE); // the arm, with a weight at its back
  key(b, x - 1.6, 0.9, z, 1.1); person(b, 'knight', '#7cacdc', 'carry', 4.4, -13, -0.5); person(b, 'windup', '#e08474', 'smith', 4.6, -8.2, 0.9, 1.05);
  b.move('swing', x + 0.2, 8.72, z + 7.2, () => { b.box(x + 0.2, 7.3, z + 7.2, 0.08, 1.5, 0.08, DARK); b.box(x + 0.2, 7.1, z + 7.2, 0.3, 0.24, 0.3, STEEL); cube(b, x + 0.2, 5.9, z + 7.2, 1.2, 3, 0.4); }, 0); // the next cube, on its way down
  for (let i = 0; i < 5; i++) crayon(b, 4.6, -2.4 - i * 0.7, 1.1 + (i % 2) * 0.2, i, 0.36); b.box(5, 0, -18.4, 1.6, 0.24, 2.4, WOODEN); cube(b, 4.8, 0.24, -18.9, 0.8, 4, 0.1); cube(b, 5.2, 0.24, -17.8, 0.8, 2, -0.2); lamppost(b, 3, -10.6, 2); lamppost(b, 3, -21, 0);
};
// The music corner: a xylophone, a drum with its sticks, and a trumpet
const band = (b: Builder) => {
  verge(b); pile(b, 2); home(b, 14.4, -5.2, 0, 5.6, 4.2); lolly(b, 13, -11.6, 1.5, 1); lolly(b, 14.6, -14, 1.9, 0); home(b, 15, -20, 4, 4.2, 4, 'flat');
  b.at(6.6, 0, -14.6, () => { for (const s of [-1, 1]) { b.box(0, 0, s * 0.9, 8.4, 0.5, 0.3, WOODEN); for (const e of [-1, 1]) b.box(e * 3.9, 0, s * 0.9, 0.5, 0.56, 0.6, DARKER[3]); } for (let i = 0; i < 8; i++) { const d = 3.4 - i * 0.22, c = [RED, '#c97a58', YELLOW, GREEN, '#4a8a86', BLUE, VIOLET, '#a86a98'][i]; b.hop(() => { b.box(-3.5 + i, 0.5, 0, 0.8, 0.2, d, c); for (const s of [-1, 1]) b.box(-3.5 + i, 0.7, s * 0.9, 0.18, 0.08, 0.18, CREAM); }, 0.22, (i % 2) * 0.5); } b.box(-0.2, 0.74, 0.3, 3, 0.14, 0.14, PALE); round(b, -1.8, 0.7, 0.3, 0.5, 0.42, 0.5, RED); b.light(0, 2, 2, 6, HONEY, 0.5); }, -Math.PI / 2);
  drum(b, 7.2, -5.6, 2.1); b.move('strike', 7, 3, -7, () => { b.box(7, 2.94, -5.5, 0.22, 0.18, 3, WOODEN); b.box(7, 2.88, -4, 0.38, 0.34, 0.4, PALE); }, 0, 0, Math.PI / 2); b.box(7.6, 2.94, -5.7, 3, 0.18, 0.22, WOODEN); b.box(6.1, 2.88, -5.7, 0.4, 0.34, 0.38, PALE); person(b, 'duckling', '#f0cc6c', 'horn', 3.9, -18.6, -0.3); person(b, 'knight', '#e08474', 'dance', 4.3, -8.6, 0.2, 1);
  b.at(5, 0, -20.6, () => { for (let k = 0; k < 5; k++) round(b, 0, k * 0.16, 0, 1.7 - k * 0.24, 0.17, 1.7 - k * 0.24, '#e0b45c'); b.box(0, 0.8, 0, 0.34, 2.2, 0.34, '#e0b45c'); b.box(0.42, 1.2, 0, 0.8, 0.22, 0.22, '#e0b45c'); b.box(0.42, 2.2, 0, 0.8, 0.22, 0.22, '#e0b45c'); b.box(0.8, 1.2, 0, 0.22, 1.2, 0.22, '#e0b45c'); for (let k = 0; k < 3; k++) b.box(-0.24, 1.4 + k * 0.36, 0, 0.3, 0.2, 0.2, RED); b.box(0, 2.9, 0, 0.5, 0.2, 0.5, CREAM); }); lamppost(b, 3, -9, 3);
};
// The station: a wooden train waits at the platform
const station = (b: Builder) => {
  verge(b); pile(b, 3); track(b, 5.6); b.box(9.2, 0, -12, 3.4, 0.7, 20, WOODEN); b.box(7.6, 0.7, -12, 0.3, 0.04, 20, CREAM); for (let i = 0; i < 9; i++) b.box(7.46, 0.1, -3.4 - i * 2.15, 0.1, 0.5, 1.6, PAINT[i % 5], 0.9);
  b.at(0, 0, 0, () => { const z = -5; b.box(5.6, 0.5, z - 0.2, 1.7, 0.4, 4.4, DARK); round(b, 5.6, 0.9, z + 0.6, 1.4, 1.4, 2.6, RED); for (const t of [0, 1]) b.box(5.6, 0.9, z + 0.1 + t, 1.48, 1.44, 0.16, YELLOW); b.box(5.6, 0.9, z - 1.5, 1.7, 2, 1.6, BLUE); b.box(5.6, 2.9, z - 1.5, 2, 0.2, 2, RED); b.glow(4.72, 1.9, z - 1.5, 0.1, 0.7, 0.9, PANE, 0.05); b.glow(5.6, 1.9, z - 0.68, 1, 0.6, 0.1, PANE, 0.05); round(b, 5.6, 2.3, z + 1.2, 0.5, 0.7, 0.5, DARK); round(b, 5.6, 2.9, z + 1.2, 0.8, 0.24, 0.8, YELLOW); b.box(5.6, 2.3, z + 0.3, 0.4, 0.3, 0.4, YELLOW); b.glow(5.6, 1.4, z + 1.94, 0.5, 0.5, 0.12, HONEY, 0); b.box(5.6, 0.2, z + 2.1, 1.7, 0.5, 0.3, YELLOW); wheel(b, 4.64, 0.72, z - 1.5, 0.6); wheel(b, 4.64, 0.58, z - 0.1, 0.44); wheel(b, 4.64, 0.58, z + 1, 0.44); b.light(5.4, 1.6, z + 3, 5, HONEY, 0.8); key(b, 4.94, 1.7, z + 0.5, 0.9); steam(b, 5.6, 3.1, z + 1.2, '#d8ccc0', 1.3); }); person(b, 'knight', '#7cacdc', 'keeper', 3.8, -2.4, 0.1); b.at(0, 0.7, 0, () => { person(b, 'duckling', '#f0cc6c', 'wait', 8.4, -7, -0.9); person(b, 'windup', '#8ccc8c', 'read', 8.6, -13.8, -0.9); });
  for (let k = 0; k < 3; k++) { const z = -9.8 - k * 3.9; b.box(5.6, 0.9, z + 1.9, 0.3, 0.2, 0.9, DARK); b.box(5.6, 0.5, z, 1.7, 0.4, 3, DARK); b.box(5.6, 0.9, z, 1.6, 0.5, 3, PAINT[(k + 2) % 5]); wheel(b, 4.64, 0.58, z - 0.9, 0.44); wheel(b, 4.64, 0.58, z + 0.9, 0.44); if (!k) for (const [d, c] of [[-0.85, 2], [0.15, 0], [1, 3]]) cube(b, 5.6, 1.4, z + d, 0.8, c, d * 0.2); else if (k === 1) { teddy(b, 5.6, 1.1, z - 0.3, 0.72, FUR, -1.3, YELLOW); } else for (let q = 0; q < 6; q++) b.box(5.2 + (q % 3) * 0.4, 1.4 + (q > 2 ? 0.38 : 0), z, 0.36, 0.36, 2.6, q % 2 ? PALE : WOODEN); }
  for (const z of [-7.6, -12.6, -17.6]) pillar(b, 9.8, z, 0.44, 3, RED, 0.7); b.box(9.4, 3.7, -12.6, 3.2, 0.24, 12, BLUE); b.box(9.4, 3.94, -12.6, 2.2, 0.24, 11.4, DARKER[1]); for (let i = 0; i < 15; i++) b.box(7.8, 3.46, -7 - i * 0.8, 0.1, 0.34, 0.6, i % 2 ? CREAM : RED); // the roof over the platform
  b.box(7.76, 4, -12.6, 0.16, 1.6, 1.6, WOODEN); b.glow(7.66, 4.16, -12.6, 0.1, 1.28, 1.28, '#f0dcb0', 0, 0.8); b.box(7.58, 4.74, -12.6, 0.08, 0.6, 0.12, DARK); b.box(7.58, 4.74, -12.44, 0.08, 0.12, 0.36, DARK); for (const [y, z] of [[5.28, 0], [4.24, 0], [4.76, 0.54], [4.76, -0.54]]) b.box(7.6, y, -12.6 + z, 0.06, 0.1, 0.1, RED); for (const z of [-9.4, -15.6]) { lantern(b, 8.2, 3.8, z, 0.44, 0.1); b.box(10.2, 1.1, z, 0.8, 0.14, 2, PALE); b.box(10.5, 1.24, z, 0.14, 0.7, 2, PALE); for (const s of [-0.8, 0.8]) b.box(10.2, 0.7, z + s, 0.6, 0.4, 0.16, WOODEN); }
  home(b, 14.6, -7, 1, 4.6, 4); home(b, 14.8, -17, 4, 6.4, 4.2, 'point'); lolly(b, 14, -12, 1.5, 1); lamppost(b, 3, -20.4, 0);
};
// A big bear reads a bedtime story to the little ones, between towers of books
const story = (b: Builder) => {
  verge(b); pile(b, 4); lolly(b, 14, -3.6, 1.7, 0); lolly(b, 16.4, -6.4, 2.1, 1); home(b, 14.8, -19.8, 1, 4.6, 4.2, 'flat'); const z = -11.6;
  b.box(8.2, 0, z, 7, 0.06, 8, '#9a4640'); b.box(8.2, 0.06, z, 6.2, 0.05, 7.2, '#d0a058'); b.box(8.2, 0.1, z, 4.8, 0.04, 5.8, '#9a4640'); teddy(b, 9.6, 0.1, z, 1.9, FUR, -Math.PI / 2, RED); round(b, 11.4, 0.1, z, 1.5, 2, 4.4, VIOLET); // the bear leans on a cushion
  b.at(7.1, 0.56, z, () => { for (const s of [-1, 1]) { b.box(s * 0.86, 0.1 , 0, 1.7, 0.12, 1.5, BLUE); b.box(s * 0.82, 0.2, 0, 1.54, 0.16, 1.34, CREAM); for (let i = 0; i < 4; i++) b.box(s * 0.82, 0.36, -0.42 + i * 0.26, 1.1, 0.02, 0.08, STEEL); } b.box(0, -0.5, 0, 0.9, 0.62, 0.8, DARKER[1]); }, -Math.PI / 2); b.light(6.8, 2.2, z, 5, HONEY, 0.8); // the open book on its knees
  teddy(b, 5.4, 0, z + 2.1, 0.62, '#c9a888', 2.2, BLUE); teddy(b, 5, 0, z + 0.2, 0.54, '#8a6a60', 1.6, YELLOW); b.hop(() => ball(b, 5.4, z - 1.8, 0.8, RED, CREAM), 0.4, 0); person(b, 'duckling', '#f0cc6c', 'wait', 5.5, z + 3.6, 2, 0.95); // who listens
  const y = books(b, 8.4, -5.4, 5, 0); b.box(8.4, y, -5.4, 1, 0.14, 1, WOODEN); b.box(8.4, y, -5.4, 0.2, 0.9, 0.2, WOODEN); b.glow(8.4, y + 0.8, -5.4, 0.7, 0.5, 0.7, HONEY, 0); for (let k = 0; k < 3; k++) round(b, 8.4, y + 1.2 + k * 0.26, -5.4, 1.7 - k * 0.36, 0.28, 1.7 - k * 0.36, k % 2 ? CREAM : RED); b.light(7.4, y + 1, -4.6, 7, HONEY, 0.9); // a reading lamp on a pile of books
  books(b, 8.2, -18.2, 3, 2); books(b, 5.6, -19.8, 2, 4, 0.8); for (let i = 0; i < 4; i++) crayon(b, 5.4 + i * 0.6, -2.6, 1.5 + hash(i, 6) * 0.4, i, 0.4); lamppost(b, 3, -16.4, 4);
};
// Dominoes in a long line, all waiting for the first push
const domino = (b: Builder) => {
  verge(b); pile(b, 5); home(b, 14.4, -4.4, 3, 6, 4.2); home(b, 14.8, -13.6, 0, 4.4, 4, 'flat'); lolly(b, 13.8, -20.4, 1.7, 1); lolly(b, 13, -9, 1.3, 0);
  const DOTS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];
  for (let i = 0; i < 12; i++) { const t = i / 11, c = PAINT[i % 5]; b.at(6.6 + Math.sin(t * Math.PI * 2) * 1.7, 0, -3 - i * 1.42, () => { b.box(0, 0, 0, 1.6, 3, 0.44, CREAM); b.box(0, 0, -0.1, 1.72, 3.1, 0.3, c); b.box(0, 1.46, 0.24, 1.3, 0.08, 0.05, c); for (const [half, n] of [[0.76, (i * 2 + 3) % 7], [2.22, (i * 3 + 1) % 7]]) for (const [dx, dy] of DOTS[n]) b.box(dx * 0.42, half + dy * 0.42 - 0.12, 0.24, 0.24, 0.24, 0.05, DARK); }, -Math.cos(t * Math.PI * 2) * 0.6); }
  top(b, 5, -21.4, 1.1); ball(b, 8.6, -21, 1.2, BLUE, CREAM); person(b, 'windup', '#e08474', 'camera', 3.8, -7.4, 0.9); lamppost(b, 3, -1.6, 1); lamppost(b, 3, -18.6, 2);
};
// A castle out of the building box: two towers, a wall with teeth, and a gate
const fort = (b: Builder) => {
  verge(b); pile(b, 6); b.box(9.4, 0, -12, 5.4, 0.3, 21, PALE); for (let i = 0; i < 7; i++) b.box(6.72, 0.04, -3 - i * 3, 0.1, 0.2, 2.6, PAINT[i % 5], 0.9);
  for (const [z, c, r] of [[-4.6, 1, RED], [-19.4, 0, BLUE]] as const) {
    for (let k = 0; k < 4; k++) { round(b, 9, 0.3 + k * 1.45, z, 3.4, 1.45, 3.4, k % 2 ? PALE : WOODEN); round(b, 9, 0.3 + k * 1.45, z, 3.5, 0.12, 3.5, DARKER[3]); if (k) for (const f of [0, 1]) b.at(9, 0, z, () => { b.box(0, 0.6 + k * 1.45, 1.7, 0.9, 1, 0.12, r); b.glow(0, 0.7 + k * 1.45, 1.74, 0.6, 0.78, 0.12, PANE, 0.1 + k * 0.15); b.box(0, 0.7 + k * 1.45, 1.78, 0.08, 0.78, 0.12, r); }, f ? -Math.PI / 2 : 0); }
    round(b, 9, 6.1, z, 4.2, 0.3, 4.2, WOODEN); for (let k = 0; k < 7; k++) round(b, 9, 6.4 + k * 0.56, z, 4 - k * 0.55, 0.57, 4 - k * 0.55, k % 2 ? DARKER[c ? 0 : 1] : r); b.box(9, 10.2, z, 0.14, 1.5, 0.14, WOODEN); b.soft(() => { b.box(9, 11, z + 0.5, 0.08, 0.6, 1, YELLOW); b.box(9, 11.14, z + 1.1, 0.08, 0.32, 0.3, YELLOW); }, 0.6);
  }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const w = 1.9, z = -7.2 - i * 1.92 - (r % 2 ? 0.3 : 0); if (r < 3 && (i === 2 || i === 3)) continue; b.box(9.4, 0.3 + r * 0.95, z, 1.8, 0.93, w - 0.04, (r + i) % 3 ? PALE : WOODEN, 0.92 + hash(r, i) * 0.12); } b.box(9.6, 0.3, -12, 1.4, 3.7, 11.6, PALE, 0.72);
  for (let i = 0; i < 6; i++) { b.box(9.4, 4.1, -7 - i * 2, 1.9, 0.8, 1, PAINT[i % 5]); } for (const s of [-1, 1]) pillar(b, 8.5, -12 + s * 1.7, 0.7, 3.4, VIOLET, 0.3); b.box(8.5, 3.6, -12, 0.9, 0.8, 4.4, VIOLET); b.box(8.5, 4.4, -12, 0.8, 0.5, 2.6, YELLOW); b.box(8.5, 4.9, -12, 0.7, 0.4, 1.2, RED); b.glow(8.02, 3.8, -12, 0.1, 0.4, 0.4, HONEY, 0.1);
  b.box(8.4, 0.3, -12, 0.3, 3.3, 2.7, DARK); b.glow(8.24, 0.4, -12, 0.08, 3, 2.4, '#ffb868', 0.05, 0.62); for (let k = 0; k < 4; k++) b.box(8.16, 0.3, -12.9 + k * 0.6, 0.1, 3.2, 0.12, WOODEN); for (const y of [1, 2, 3]) b.box(8.14, y, -12, 0.1, 0.12, 2.5, WOODEN); b.light(7, 1.6, -12, 6, HONEY, 0.9);
  for (let i = 0; i < 5; i++) b.box(4.2 + i * 0.86, 0, -12, 0.76, 0.18, 2.6, i % 2 ? WOODEN : PALE); lamppost(b, 3.6, -9.6, 0); lamppost(b, 3.6, -14.4, 0); for (const s of [-1, 1]) person(b, 'knight', '#8f98b4', s > 0 ? 'horn' : 'wait', 5.6, -12 + s * 2.1, -0.6); lolly(b, 5, -5, 0.9, 0); lolly(b, 5, -19, 0.9, 1); home(b, 16.2, -12, 3, 6, 4.4, 'point');
};
// Four painted houses in a line on one long plank
const terrace = (b: Builder) => { verge(b); pile(b, 7); track(b, 4.8); b.box(10.4, 0, -12, 5.8, 0.36, 23.2, WOODEN); b.at(0, 0.36, 0, () => ([[4.4, 'gable'], [6.4, 'point'], [4.2, 'flat'], [5.6, 'gable']] as const).forEach(([h, t], k) => home(b, 10.4, -3.2 - k * 5.85, k, h, 4, t))); person(b, 'duckling', '#8ccc8c', 'sweep', 6.6, -9.4, -0.8); person(b, 'windup', '#7cacdc', 'guitar', 6.4, -15.4, -0.6); for (let k = 0; k < 3; k++) { lolly(b, 6.7, -6.2 - k * 5.85, 0.62, k); } for (const [z, i] of [[-3.2, 0], [-14.9, 2]] as const) crate(b, 7.3, z + 1.7, 0.6, 0.36, PAINT[i], CREAM); lamps(b, 8.2, 4.7, -5.4, 8.2, 4.7, -18.6, 14, 0.2, [HONEY, RED, HONEY, GREEN], 0.5); lamppost(b, 3, -6, 2); lamppost(b, 3, -18, 3); };
// A marble run: one long slide on pillars, from the top of a tower down into a tray
const marbles = (b: Builder) => {
  verge(b); pile(b, 8); home(b, 14.4, -10, 1, 4.6); home(b, 14.6, -19.8, 4, 4.4, 4, 'flat'); lolly(b, 13.4, -4, 1.6, 0); const x = 6.8, N = 44, zz = (i: number) => -4 - i * 0.38, hh = (i: number) => 5.2 - i * 0.104 - Math.sin((i / N) * Math.PI * 4) * 0.34, at = (i: number) => x + Math.sin((i / N) * Math.PI * 2) * 1.1;
  for (let i = 0; i < N; i++) { const y = hh(i), px = at(i); b.box(px, y, zz(i), 1.3, 0.2, 0.42, WOODEN); for (const s of [-1, 1]) b.box(px + s * 0.66, y, zz(i), 0.16, 0.52, 0.42, RED); if (i % 7 === 3) pillar(b, px, zz(i), 0.6, y + 0.02, PAINT[(i / 7) & 3 ? ((i / 7) | 0) % 5 : 3]); }
  for (const [i, c] of [[4, BLUE], [15, GREEN], [27, VIOLET], [38, YELLOW]] as const) { round(b, at(i), hh(i) + 0.2, zz(i), 0.9, 0.86, 0.9, c); round(b, at(i), hh(i) + 0.36, zz(i), 1.04, 0.54, 1.04, c); b.box(at(i) - 0.2, hh(i) + 1.02, zz(i) + 0.14, 0.24, 0.08, 0.24, CREAM); }
  for (let k = 0; k < 3; k++) cube(b, x, k * 1.85, -2.6, 1.85, k + 1, (k - 1) * 0.08); b.box(x, 5.55, -2.9, 2.3, 0.2, 2.2, YELLOW); for (const s of [-1, 1]) { b.box(x + s * 1.1, 5.7, -2.6, 0.16, 0.7, 1.6, RED); for (const e of [0, 1]) b.box(x + s * 0.95, 5.7, -1.95 - e * 1.5, 0.16, 1.9, 0.16, WOODEN); } for (let k = 0; k < 4; k++) b.box(x, 7.5 + k * 0.36, -2.7, 2.7 - k * 0.7, 0.38, 2.6 - k * 0.66, k % 2 ? CREAM : BLUE); round(b, x, 5.75, -2.6, 0.9, 0.86, 0.9, RED); // the start
  b.box(x, 0, -22, 4, 0.3, 2.9, VIOLET); for (const s of [-1, 1]) { b.box(x + s * 1.95, 0, -22, 0.24, 0.9, 2.9, VIOLET); b.box(x, 0, -22 + s * 1.36, 4, s > 0 ? 0.5 : 0.9, 0.24, VIOLET); } for (const [dx, dz, c] of [[-1.2, 0.3, GREEN], [0, -0.5, RED], [1.1, 0.2, BLUE]] as const) ball(b, x + dx, -22 + dz, 0.8, c, CREAM, 0.28); lamppost(b, 3, -8, 1); lamppost(b, 3, -18, 4); // the tray
};
// The farm: a red barn, a white fence, and sheep out of wood
const sheep = (b: Builder, x: number, z: number, turn: number) => b.at(x, 0, z, () => { for (const [dx, dz] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]]) b.box(dx, 0, dz, 0.2, 0.5, 0.2, DARK); round(b, 0, 0.45, 0, 1.6, 0.9, 1.1, CREAM); round(b, 0, 0.6, 0, 1.3, 0.9, 0.86, '#e8dcc8'); b.box(-0.9, 0.8, 0, 0.5, 0.58, 0.5, DARK); b.box(-0.84, 1.32, 0, 0.5, 0.16, 0.56, CREAM); for (const s of [-1, 1]) { b.box(-0.8, 1.06, s * 0.33, 0.2, 0.14, 0.2, DARK); b.box(-1.16, 1.14, s * 0.13, 0.04, 0.12, 0.1, CREAM); } }, turn);
const barnyard = (b: Builder) => {
  verge(b); pile(b, 9); b.box(11.6, 0, -17, 6, 4, 7, RED); for (let i = 0; i < 9; i++) b.box(8.58, 0.4, -20.2 + i * 0.8, 0.06, 3.6, 0.08, DARKER[0]); for (let i = 0; i < 7; i++) b.box(9.2 + i * 0.8, 0.4, -13.48, 0.08, 3.6, 0.06, DARKER[0]); b.box(11.6, 0, -17, 6.2, 0.4, 7.2, WOODEN); roofing(b, 11.6, 4, -17, 6, 7, '#5a4a44', '#6e5c54', RED, { steep: 1.1 });
  b.box(8.54, 0, -17, 0.16, 3, 3.2, CREAM); b.box(8.46, 0.14, -17, 0.12, 2.7, 2.8, DARKER[0]); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) b.box(8.38, 0.2 + k * 0.43, -17 + s * (-1.1 + k * 0.44), 0.08, 0.44, 0.5, CREAM); b.box(8.36, 4.8, -17, 0.12, 1.3, 1.3, CREAM); b.glow(8.28, 5, -17, 0.12, 0.9, 0.9, PANE, 0.1); b.box(11.4, 1.1, -13.46, 1.5, 1.3, 0.12, CREAM); b.glow(11.4, 1.24, -13.42, 1.2, 1, 0.12, PANE, 0.2); b.box(11.4, 1.24, -13.38, 0.1, 1, 0.12, CREAM); b.light(6.8, 2, -17, 5, HONEY, 0.7);
  fence(b, 4.4, -11.4, -2, CREAM, 1); fence(b, 11.2, -11.4, -2, CREAM, 1); for (const z of [-2, -11.4]) for (let i = 0; i < 7; i++) { b.box(4.4 + i * 1.13, 0, z, 0.14, 1, 0.14, CREAM); if (i < 6) for (const y of [0.35, 0.75]) b.box(4.97 + i * 1.13, y, z, 1.13, 0.1, 0.07, CREAM); }
  b.hop(() => sheep(b, 6.2, -4.4, 0.4), 0.2, 0); b.hop(() => sheep(b, 8.8, -6.4, -0.7), 0.2, 0.5); b.hop(() => sheep(b, 6.4, -8.8, 0.1), 0.2, 0); person(b, 'knight', '#e08474', 'carry', 5, -13, -0.4); b.box(9.6, 0, -9.6, 0.9, 0.5, 2, WOODEN); b.box(9.6, 0.46, -9.6, 0.7, 0.1, 1.8, YELLOW); // a trough
  b.at(5.4, 0, -20.4, () => { b.box(0, 0.7, 0.6, 1, 0.8, 1.6, GREEN); b.box(0, 0.5, 0, 0.8, 0.3, 2.6, DARK); b.box(0, 0.7, -0.7, 1.2, 0.5, 1, GREEN); b.box(0, 1.2, -1, 0.9, 0.6, 0.2, DARKER[2]); for (const s of [-1, 1]) for (const d of [-1.1, -0.2]) b.box(s * 0.5, 1.2, d, 0.1, 1.1, 0.1, DARK); b.box(0, 2.3, -0.65, 1.4, 0.14, 1.3, YELLOW); b.box(0.2, 1.5, 0.9, 0.18, 0.8, 0.18, DARK); b.glow(0, 1, 1.42, 0.6, 0.3, 0.06, HONEY, 0.05); for (const s of [-1, 1]) { wheel(b, s * 0.72, 0.8, -0.7, 0.8, RED); wheel(b, s * 0.64, 0.46, 1, 0.46, RED); } }, 0.5); // the tractor
  for (const [x, y] of [[12.9, 0], [14.5, 0], [13.7, 0.9]]) { b.box(x, y, -12.7, 1.5, 0.9, 1.2, YELLOW); for (const d of [-0.4, 0.4]) b.box(x + d, y, -12.7, 0.12, 0.92, 1.24, '#a87a40'); } lolly(b, 14.4, -4, 1.6, 0); lolly(b, 14.8, -9, 1.3, 2); lamppost(b, 3, -13, 2);
};

export const toys: Place = {
  id: 'toys',
  sky(p) { // the wall of the bedroom: striped paper in the light of the bedside lamp, with stars cut out of card
    p.bands(['#3c2a26', '#4a342c', '#594034', '#694c3c', '#795844', '#8a664c', '#9a7452', '#aa8258', '#bc925e', '#cea268']);
    for (let i = 0; i < 27; i++) for (let k = 0; k < 10; k++) p.r(['#43302a', '#523a30', '#624638', '#735440', '#836048', '#956f50', '#a57d57', '#b58c5e', '#c69b65', '#d6ab70'][k], i * 12, k * 12.4, 5, 12.4);
    for (let i = 0; i < 90; i++) { const x = hash(i, 1) * 320, y = hash(i, 2) * 100; p.r('#e8d2a0', x, y, 1.5, 0.5); p.r('#e8d2a0', x + 0.5, y - 0.5, 0.5, 1.5); }
    p.disc('#f4dc96', 150, 97, 8); p.disc('#dcb872', 150, 97, 8, 2); p.r('#8a5a48', 147, 95, 1, 2); p.r('#8a5a48', 152, 95, 1, 2); p.r('#8a5a48', 148, 99.5, 4, 0.5); p.r('#8a5a48', 147.5, 99, 0.5); p.r('#8a5a48', 152, 99, 0.5); p.r('#e8d2a0', 150, 0, 0.5, 89); // the moon hangs on a thread
    for (const [x, y, w] of [[70, 94, 36], [200, 90, 40], [250, 99, 40], [30, 100, 30]]) { p.cloud('#e0ccaa', x, y, w, 1.5); p.r('#c8ae86', x + w * 0.4, 0, 0.5, y - 2); }
    p.ridge('#4f7ea6', 114, 9, 2); p.ridge('#3e6890', 119, 8, 8); // the blanket hangs over the bed in hills
  },
  glow: 1.1, haze: '#8f7458', above: '#d8d0c4', below: '#6a4c3e', sun: '#ffe2ac', from: [-0.4, 0.8, 0.5], floor: '#3a5a80', lamp: '#ffc878', thick: 0.85,
  ground(u, v) { // a woven rug: big squares with a pattern in them
    const a = Math.floor(u / 2), c = Math.floor(v / 2), fu = (u % 2) / 2, fv = (v % 2) / 2, d = Math.abs(fu - 0.5) + Math.abs(fv - 0.5), thread = hash(Math.floor(u / 0.16), Math.floor(v / 0.32)) > 0.5, flip = (a + c) % 2;
    if (u > 2.4 && u < 2.9) return Math.floor(v / 0.5) % 2 ? '#c8a468' : '#a04a40';
    if (d < 0.16) return '#c4a06a'; if (d < 0.3) return flip ? '#5a86a8' : '#a0564a';
    return flip ? (thread ? '#3c6088' : '#36587e') : thread ? '#3a7078' : '#34666e';
  },
  path(_u, v) { const row = Math.floor(v / 1.2), k = hash(row, 7); return v % 1.2 < 0.12 ? '#6a4630' : k > 0.66 ? '#a87a4c' : k > 0.33 ? '#9c6f44' : '#90653e'; },
  surface: 2,
  curb(b) { for (let i = 0; i < 24; i++) { b.box(0.2, 0, -i - 0.5, 0.4, 0.26, 0.94, PAINT[i % 5]); b.box(0.2, 0.26, -i - 0.5, 0.26, 0.05, 0.7, PALE); } },
  stretches: [chest, crane, band, station, story, domino, fort, terrace, marbles, barnyard],
  skyline(b) {
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, kind = (n + (i % 2) * 2) % 4, x = s * (13 + n * 5 + b.random()), z = -90 - b.random() * 6; if (kind === 0) { let y = 0; for (let k = 0; k < 4; k++) { const q = 5 - k * 0.9; cube(b, x + (b.random() - 0.5) * 0.8, y, z, q, i + k, (b.random() - 0.5) * 0.4); y += q; } } else if (kind === 1) home(b, x, z, i, 7 + b.random() * 5, 5.4); else if (kind === 2) { const h = 9 + b.random() * 6; pillar(b, x, z, 2.6, h, PAINT[i % 5]); b.box(x, h, z, 4, 0.6, 4, YELLOW); for (let k = 0; k < 5; k++) b.box(x, h + 0.6 + k * 0.7, z, 3.6 - k * 0.7, 0.72, 3.6 - k * 0.7, PAINT[(i + 1) % 5]); } else drum(b, x, z, 4 + b.random(), PAINT[(i + 1) % 5]); }
    for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (8 + (i >> 1) * 8.5); for (let k = 0; k < 4; k++) b.box(x, k * 0.9, -82, 9 - k * 2, 0.92, 4, ['#3f6288', '#4a7098', '#567ea6', '#6690b6'][k]); }
  },
  actors: [
    { // the box, and what lives in it: it pops up for every chorus
      build(b) { cube(b, 0, 0, 0, 9, 0); b.box(0, 8.8, 0, 9.6, 0.6, 9.6, YELLOW); b.box(5, 3.6, 1, 1, 0.8, 0.8, WOODEN); b.box(5.8, 3.6, 1, 0.8, 2.6, 0.8, WOODEN); b.box(6.4, 5.6, 1, 1.6, 0.8, 0.8, RED); },
      move(o, s) { perch(o, s, -13.4, -1.6, 0.84, -77); }
    },
    {
      build(b) { // a star on a spring, with a sleepy face
        for (let i = 0; i < 12; i++) b.box((i % 2 ? 1 : -1) * 0.5, -10 + i * 0.86, 0, 4, 0.46, 4, i % 2 ? '#8c94a0' : '#aab2bc');
        for (const [w, y, h] of [[2, 9.4, 2], [3.6, 7.6, 2], [11, 5.2, 2.6], [8.6, 3.2, 2.2], [7.4, 1.6, 1.8]] as const) b.box(0, y, 0, w, h, 3, '#e8bf6a'); for (const s of [-1, 1]) { b.box(s * 3.2, 0, 0, 2.8, 2, 3, '#e8bf6a'); b.box(s * 1.6, 4.6, 1.6, 0.8, 1.4, 0.3, DARK); b.box(s * 3, 3.6, 1.6, 1.1, 0.7, 0.2, '#d98a7a'); } b.box(0, 3.7, 1.6, 1.6, 0.5, 0.3, DARK); b.glow(0, 9.8, 1.6, 1, 1, 0.2, '#fff0c0', 0.5);
      },
      move(o, s) { const up = s.party + s.cheer * 0.2; perch(o, s, -13.4, -4.4 + up * 11.6, 0.84, -77); o.rotation.z = s.calm ? 0 : Math.sin(s.beat * Math.PI / 2) * 0.13 * s.party; o.visible = up > 0.02; }
    },
    { // a clockwork train that drives round behind the town
      build(b) {
        b.box(0, 0.9, 0, 6, 2.4, 3, RED); b.box(-1.8, 3.2, 0, 2.6, 2.4, 3, CREAM); b.glow(-1.8, 3.7, 1.55, 1.6, 1.2, 0.1, '#ffc070', 0); b.box(-1.8, 5.6, 0, 3.4, 0.5, 3.6, BLUE); b.box(2, 3.2, 0, 1, 1.8, 1, DARK); b.box(2, 4.8, 0, 1.6, 0.5, 1.6, YELLOW); b.glow(3.1, 1.6, 0.6, 0.2, 1, 1, HONEY, 0); for (const x of [-2, 0.2, 2.2]) b.box(x, 0, 1.5, 1.7, 1.7, 0.4, YELLOW);
        for (let k = 1; k < 5; k++) { const x = -k * 6.6; b.box(x, 0.9, 0, 5.4, 1.4, 3, PAINT[k % 5]); b.box(x, 2.2, 0, 4.4, 0.8, 2.4, PALE); for (let i = 0; i < 3; i++) { b.box(x - 1.4 + i * 1.4, 2.8, 0.2, 1, 1.2, 1, PAINT[(k + i + 1) % 5]); b.box(x - 1.4 + i * 1.4, 3.4, 0.74, 0.6, 0.2, 0.06, DARK); } for (const w of [-1.6, 1.6]) b.box(x + w, 0, 1.5, 1.5, 1.5, 0.4, YELLOW); b.box(x + 3.2, 1.2, 0, 1.2, 0.4, 0.4, DARK); }
      },
      move(o, s) { o.position.set(((s.time * 7 + 20) % 150) - 60, 2.4, -72); o.scale.setScalar(0.72); if (s.calm) o.position.x = 22; }
    },
    { build(b) { b.box(0, 2.2, 0, 180, 0.7, 4, WOODEN); for (let i = 0; i < 30; i++) if (Math.abs(i - 14.5) > 1.6) { pillar(b, (i - 14.5) * 6, 0, 1.5, 2.8, PAINT[i % 5]); } }, move(o) { o.position.set(0, -0.5, -72); o.scale.set(1, 0.8, 0.8); } }
  ],
  folk: ['windup', 'duckling', 'knight'], tints: ['#e08474', '#7cacdc', '#8ccc8c', '#f0cc6c'],
  air: { kind: 'fall', colors: ['#e8c88a', '#c5b0a2'], count: 70, size: 0.09 }, flyers: '#b29e90',
  boards: ['#7e5a50', '#c79a70', '#ffcf7a'],
  stage(b) {
    for (let i = 0; i < 14; i++) for (let k = 0; k < 6; k++) b.box((i - 6.5) * 2, k * 2, -4.6, 1.94, 1.94, 0.4, (i + k) % 2 ? '#3f6c74' : '#38626c');
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) cube(b, s * (12.4 - (k % 2) * 0.3), k * 2.7, -2.8, 2.7, k + (s > 0 ? 2 : 0), (k - 1.5) * 0.08); pillar(b, s * 9, -3.6, 1.2, 8, s > 0 ? BLUE : RED); }
    b.box(0, 10.8, -3, 29, 1.6, 2.4, YELLOW); for (let i = 0; i < 15; i++) b.box((i - 7) * 2, 10.2 - (i % 2) * 0.5, -1.9, 2, 1.4, 0.4, i % 2 ? CREAM : RED); for (let i = 0; i < 6; i++) b.box(0, 12.4 + i * 0.6, -3, 13 - i * 2.2, 0.62, 2, i % 2 ? '#425f8a' : BLUE); picture(b, 0, 13, -1.9, 0.62, PIPS[3], { '#': HONEY }, 0.1, 0.3);
    for (let i = 0; i < 20; i++) b.glow((i - 9.5) * 1.4, 11.5, -1.75, 0.4, 0.4, 0.1, HONEY, (i % 4) * 0.2); for (const [x, c] of [[-6, VIOLET], [6.2, GREEN], [-3.6, YELLOW]] as const) { b.box(x, 5 + Math.abs(x) * 0.3, -4.2, 2, 2, 0.3, c); b.box(x, 7 + Math.abs(x) * 0.3, -4.2, 0.08, 4, 0.08, CREAM); }
  }
};
