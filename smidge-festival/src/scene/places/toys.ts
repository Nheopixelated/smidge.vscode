// The toy town: a carpet world of painted wooden blocks, with a clockwork train and a box that keeps a surprise.
import { hash, type Builder } from './build';
import { crate, CREAM, DARK, HONEY, fence, lamps, lantern, picture, roofing, scatter } from './kit';
import { perch, type Place } from './place';

const RED = '#b8566a', BLUE = '#5277a8', GREEN = '#5c9470', YELLOW = '#d0a25a', VIOLET = '#7e64a8', WOODEN = '#c79a70', PALE = '#ddc6a0';
const PAINT = [RED, BLUE, GREEN, YELLOW, VIOLET];
const PIPS: string[][] = [['.....', '.#.#.', '#####', '.###.', '..#..'], ['..#..', '.###.', '#####', '.#.#.', '.#.#.'], ['.###.', '#...#', '#.#.#', '#...#', '.###.'], ['..##.', '..#.#', '..#..', '###..', '###..']]; // heart, house, button, note
// A wooden cube with painted edges and a picture on two sides
const cube = (b: Builder, x: number, y: number, z: number, s: number, i: number, turn = 0) => b.at(x, y, z, () => {
  const c = PAINT[i % 5]; b.box(0, 0, 0, s, s, s, PALE); for (const [dx, dy, w, h] of [[0, 0, s, 0.14 * s], [0, 0.86 * s, s, 0.14 * s], [-0.43 * s, 0, 0.14 * s, s], [0.43 * s, 0, 0.14 * s, s]]) { b.box(dx, dy, s / 2, w, h, 0.06 * s, c); b.box(-s / 2, dy, dx, 0.06 * s, h, w, c); }
  picture(b, 0, 0.24 * s, s / 2 + 0.02 * s, 0.105 * s, PIPS[i % 4], { '#': PAINT[(i + 2) % 5] }, -1, 0.05 * s);
}, turn);
const pillar = (b: Builder, x: number, z: number, w: number, h: number, c: string, y = 0) => { b.box(x, y, z, w, h, w * 0.72, c); b.box(x, y, z, w * 0.72, h, w, c); b.box(x, y, z, w * 1.16, 0.18, w * 1.16, WOODEN); b.box(x, y + h - 0.18, z, w * 1.16, 0.18, w * 1.16, WOODEN); };
const DARKER = ['#964458', '#425f8a', '#4a785c', '#a88044', '#665088'];
const home = (b: Builder, x: number, z: number, i: number, h = 4, w = 4) => {
  const c = PAINT[i % 5]; b.box(x, 0, z, w, h, w, i % 2 ? PALE : WOODEN); b.box(x, h * 0.48, z, w + 0.12, 0.2, w + 0.12, c); pillar(b, x - w / 2, z + w / 2, 0.7, h, c); pillar(b, x + w / 2, z + w / 2, 0.7, h, c); pillar(b, x - w / 2, z - w / 2, 0.7, h, c); roofing(b, x, h, z, w + 0.7, w + 0.7, PAINT[(i + 1) % 5], DARKER[(i + 1) % 5], i % 2 ? PALE : WOODEN, { front: i % 2 === 0, window: '#ffc070' }); b.box(x + w * 0.25, h, z, 0.6, w * 0.66, 0.6, DARKER[i % 5]);
  for (const y of [0.9, h * 0.48 + 0.6]) { if (y + 1.2 > h) continue; for (const s of [-0.75, 0.75]) { b.box(x + s, y - 0.1, z + w / 2, 1, 1.15, 0.12, c); b.glow(x + s, y, z + w / 2 + 0.05, 0.76, 0.94, 0.12, '#ffc070', b.random() * 0.8); b.box(x - w / 2, y - 0.1, z + s, 0.12, 1.15, 1, c); b.glow(x - w / 2 - 0.05, y, z + s, 0.12, 0.94, 0.76, '#ffc070', b.random() * 0.8); } }
};
const lolly = (b: Builder, x: number, z: number, s: number, i: number) => { // trees out of wooden discs on a stick
  b.box(x, 0, z, 0.36 * s, 3.8 * s, 0.36 * s, WOODEN); b.box(x, 0, z, 1.1 * s, 0.2 * s, 1.1 * s, WOODEN); const c = i % 3 ? GREEN : '#4a8a86', l = i % 3 ? '#79ac84' : '#68a89c'; for (let k = 0; k < 4; k++) b.box(x, (1.3 + k * 0.62) * s, z, (2 - k * 0.42) * s, 0.58 * s, (2 - k * 0.42) * s, k % 2 ? l : c); b.box(x, 3.7 * s, z, 0.3 * s, 0.3 * s, 0.3 * s, YELLOW);
};
const drum = (b: Builder, x: number, z: number, s: number, c = RED) => { b.box(x, 0, z, 1.6 * s, 1.3 * s, 1.1 * s, c); b.box(x, 0, z, 1.1 * s, 1.3 * s, 1.6 * s, c); for (const y of [0, 1.16]) { b.box(x, y * s, z, 1.74 * s, 0.18 * s, 1.24 * s, YELLOW); b.box(x, y * s, z, 1.24 * s, 0.18 * s, 1.74 * s, YELLOW); } b.box(x, 1.32 * s, z, 1.3 * s, 0.06 * s, 1.3 * s, CREAM); for (const t of [-0.3, 0.3]) b.box(x + t * s, 1.4 * s, z, 0.12 * s, 0.12 * s, 1.5 * s, WOODEN); };
const ball = (b: Builder, x: number, z: number, s: number, c: string, d: string) => { b.box(x, 0.2 * s, z, 1.2 * s, 0.8 * s, 1.2 * s, c); b.box(x, 0, z, 0.84 * s, 1.2 * s, 0.84 * s, d); b.box(x, 0.36 * s, z, 1.28 * s, 0.44 * s, 0.9 * s, d); };
const top = (b: Builder, x: number, z: number, s: number) => { b.box(x, 0, z, 0.2 * s, 0.4 * s, 0.2 * s, WOODEN); b.box(x, 0.35 * s, z, 0.9 * s, 0.3 * s, 0.9 * s, VIOLET); b.box(x, 0.65 * s, z, 1.6 * s, 0.35 * s, 1.6 * s, YELLOW); b.box(x, 1 * s, z, 1.1 * s, 0.25 * s, 1.1 * s, RED); b.box(x, 1.25 * s, z, 0.18 * s, 0.7 * s, 0.18 * s, WOODEN); };
const rings = (b: Builder, x: number, z: number, s: number) => { for (let i = 0; i < 5; i++) { const w = (2 - i * 0.3) * s; b.box(x, i * 0.42 * s, z, w, 0.38 * s, w * 0.7, PAINT[i]); b.box(x, i * 0.42 * s, z, w * 0.7, 0.38 * s, w, PAINT[i]); } b.glow(x, 2.1 * s, z, 0.5 * s, 0.5 * s, 0.5 * s, HONEY, 0.1); b.light(x, 2.4 * s, z + 0.4, 4, HONEY, 0.7); };
const lamppost = (b: Builder, x: number, z: number, i: number) => { pillar(b, x, z, 0.36, 2.6, PAINT[i % 5]); b.box(x, 2.6, z, 0.9, 0.16, 0.9, WOODEN); b.glow(x, 2.76, z, 0.6, 0.6, 0.6, HONEY, 0.05 + (i % 4) * 0.12); b.box(x, 3.36, z, 0.9, 0.16, 0.9, PAINT[i % 5]); b.box(x, 3.52, z, 0.4, 0.2, 0.4, PAINT[i % 5]); b.light(x - 0.3, 2.9, z + 0.3, 5, HONEY, 0.8); };
const shop = (b: Builder, x: number, z: number, i: number) => b.at(x, 0, z, () => { for (const s of [-1, 1]) pillar(b, s * 1.7, 0.6, 0.5, 2.7, PAINT[(i + 1) % 5]); b.box(0, 0, 0.6, 3.2, 1, 0.8, WOODEN); b.box(0, 1, 0.6, 3.5, 0.14, 1.1, PALE); b.box(0, 0, -0.8, 3.6, 2.8, 0.3, PAINT[i % 5]); for (let k = 0; k < 8; k++) b.box((k - 3.5) * 0.52, 2.8, 0.1, 0.52, 0.2, 2.5, k % 2 ? CREAM : PAINT[i % 5]); [-1.1, -0.35, 0.4, 1.15].forEach((at, k) => { b.box(at, 1.14, 0.6, 0.42, 0.42, 0.42, PAINT[(k + i) % 5]); b.box(at, 1.56, 0.6, 0.2, 0.14, 0.2, CREAM); }); picture(b, 0, 3.1, 0.6, 0.2, PIPS[i % 4], { '#': HONEY }, 0.15, 0.2); lantern(b, -1.2, 2.7, 1.2, 0.4, 0.1); lantern(b, 1.2, 2.7, 1.2, 0.4, 0.25); }, -0.9);
const edge = (b: Builder) => {
  scatter(b, 9, 0.8, 2.5, (x, z, i) => (i % 3 === 0 ? cube(b, x, 0, z, 0.5, i, b.random() - 0.5) : i % 3 === 1 ? ball(b, x, z, 0.42, PAINT[i % 5], CREAM) : b.box(x, 0, z, 0.3, 0.5, 0.3, PAINT[(i * 2) % 5])));
  scatter(b, 7, 7.4, 11, (x, z, i) => lolly(b, x, z, 0.8 + b.random() * 0.4, i));
};
const behind = (b: Builder, i: number) => {
  home(b, 13.4, -5.6, i, 4.6 + (i % 2)); home(b, 13.8, -17.6, i + 2, 6); lolly(b, 11.6, -11.4, 1.4, i); lolly(b, 17.6, -11.4, 2, i + 1); drum(b, 19.6, -4.6, 3, PAINT[(i + 3) % 5]); drum(b, 19.6, -4.6, 2.2, PAINT[i % 5]);
  for (let k = 0; k < 3; k++) cube(b, 20 + k * 0.3, [0, 3.2, 5.9][k], -17 - k * 0.2, 3.2 - k * 0.5, i + k, k * 0.25); home(b, 27, -8, i + 1, 9, 6); cube(b, 28, 0, -19, 5, i + 4, 0.3); cube(b, 28, 5, -19, 3.6, i + 2, -0.2); for (let k = 0; k < 4; k++) b.box(33 + k * 0.6, 0, -12, 5 - k, 4 + k * 2.4, 24 - k * 4, ['#4f4a78', '#5a5488', '#665f96', '#746ca4'][k]);
};
const track = (b: Builder, x: number) => { for (let i = 0; i < 24; i++) b.box(x, 0, -i - 0.5, 1.5, 0.08, 0.34, WOODEN); for (const s of [-0.45, 0.45]) b.box(x + s, 0.08, -12, 0.12, 0.1, 24, '#8a8aa8'); };

const verge = (b: Builder) => scatter(b, 7, 0.8, 2.4, (x, z, i) => (i % 3 === 0 ? cube(b, x, 0, z, 0.5, i, b.random() - 0.5) : i % 3 === 1 ? ball(b, x, z, 0.42, PAINT[i % 5], CREAM) : b.box(x, 0, z, 0.3, 0.5, 0.3, PAINT[(i * 2) % 5])));
const far = (b: Builder, i: number) => { drum(b, 21, -5, 3, PAINT[i % 5]); cube(b, 20.6, 0, -18, 3.6, i, 0.2); cube(b, 20.8, 3.6, -18, 2.8, i + 2, -0.1); home(b, 27, -9, i + 1, 9, 6); lolly(b, 22, -12, 2.2, i); for (let k = 0; k < 4; k++) b.box(33 + k * 0.6, 0, -12, 5 - k, 4 + k * 2.4, 24 - k * 4, ['#4f4a78', '#5a5488', '#665f96', '#746ca4'][k]); };
// A castle out of the building box: two towers, a wall with teeth, and a gate
const fort = (b: Builder) => {
  verge(b); far(b, 0); b.box(9.4, 0, -12, 5, 0.3, 20, PALE);
  for (const [z, c, r] of [[-4.6, 1, RED], [-19.4, 0, BLUE]] as const) { pillar(b, 9, z, 3.2, 5.6, WOODEN, 0.3); for (let k = 0; k < 3; k++) { b.box(7.3, 1.1 + k * 1.5, z, 0.16, 0.9, 0.7, r); b.glow(7.22, 1.2 + k * 1.5, z, 0.14, 0.7, 0.5, '#ffc070', 0.1 + k * 0.2); } for (let k = 0; k < 7; k++) b.box(9, 5.9 + k * 0.52, z, 4 - k * 0.55, 0.54, 4 - k * 0.55, k % 2 ? DARKER[c ? 0 : 1] : r); b.box(9, 9.5, z, 0.14, 1.4, 0.14, WOODEN); b.soft(() => b.box(9, 10.2, z + 0.5, 0.08, 0.6, 1, YELLOW), 0.6); }
  b.box(9.4, 0.3, -12, 1.8, 3.4, 11.6, PALE); for (let i = 0; i < 6; i++) b.box(9.4, 3.7, -7 - i * 2, 1.9, 0.8, 1, PAINT[i % 5]); b.box(8.44, 0.3, -12, 0.2, 2.8, 3.2, VIOLET); b.box(8.36, 0.3, -12, 0.16, 2.3, 2.4, DARK); b.glow(8.26, 0.5, -12, 0.08, 1.7, 1.8, '#ffb868', 0.05, 0.7); for (const z of [-12.6, -12, -11.4]) b.box(8.2, 0.3, z, 0.1, 2.2, 0.12, WOODEN); picture(b, 9.4, 4.4, -11, 0.2, PIPS[0], { '#': RED }, -1, 0.14); b.light(7, 1.6, -12, 5.4, HONEY, 0.8);
  for (let i = 0; i < 5; i++) b.box(3.6 + i * 0.9, 0, -12, 0.8, 0.14, 2.4, i % 2 ? WOODEN : PALE); lamppost(b, 3.2, -9.4, 0); lamppost(b, 3.2, -14.6, 0); lolly(b, 5.2, -4, 0.9, 0); lolly(b, 5.2, -20, 0.9, 1);
};
// Four painted houses in a line on one long plank
const terrace = (b: Builder) => { verge(b); far(b, 2); track(b, 4.6); b.box(10.4, 0, -12, 5.6, 0.36, 23.6, WOODEN); b.at(0, 0.36, 0, () => [3.6, 4.6, 3.4, 5].forEach((h, k) => home(b, 10.6, -3 - k * 6, k, h, 4))); for (let k = 0; k < 4; k++) lolly(b, 6.6, -6 - k * 5.4, 0.6, k); lamppost(b, 2.9, -6, 2); lamppost(b, 2.9, -18, 3); };
// A marble run on pillars, each one a bit lower than the one before
const marbles = (b: Builder) => {
  verge(b); far(b, 3); home(b, 13.6, -6, 1, 5); home(b, 13.8, -18, 4, 4.4); const at = (i: number) => 5.2 - i * 0.55;
  for (let i = 0; i < 8; i++) { const z = -3 - i * 2.3; pillar(b, 6.4, z, 0.8, at(i), PAINT[i % 5]); b.box(6.4, at(i) - 0.04, z - 1.15, 1.5, 0.2, 2.34, WOODEN); for (const s of [-1, 1]) b.box(6.4 + s * 0.7, at(i) + 0.14, z - 1.15, 0.14, 0.34, 2.34, PALE); }
  for (const [i, c] of [[1, RED], [4, BLUE], [6, YELLOW]] as const) { b.box(6.4, at(i) + 0.14, -3.8 - i * 2.3, 0.8, 0.8, 0.8, c); b.box(6.2, at(i) + 0.8, -3.7 - i * 2.3, 0.24, 0.18, 0.24, CREAM); }
  b.box(6.4, 0, -22, 2.8, 0.7, 2.6, VIOLET); b.box(6.4, 0.7, -22, 2.2, 0.08, 2, DARK); for (const [x, c] of [[5.9, GREEN], [6.8, RED]] as const) b.box(x, 0.7, -22, 0.7, 0.6, 0.7, c); for (let k = 0; k < 5; k++) b.box(6.4, k * 1.04, -1.4 + k * 0.001, 1.6 - k * 0.1, 1.06, 0.8, k % 2 ? PALE : WOODEN); rings(b, 9.4, -12, 1); lamppost(b, 2.9, -8, 1); lamppost(b, 2.9, -18, 4);
};
// The farm: a red barn, a white fence, and sheep out of wood
const sheep = (b: Builder, x: number, z: number, turn: number) => b.at(x, 0, z, () => { for (const [dx, dz] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]]) b.box(dx, 0, dz, 0.2, 0.5, 0.2, DARK); b.box(0, 0.45, 0, 1.4, 0.8, 0.9, CREAM); b.box(0, 0.6, 0, 1.2, 0.8, 0.7, '#e8dcc8'); b.box(-0.85, 0.8, 0, 0.5, 0.55, 0.5, DARK); b.box(-0.8, 1.3, 0, 0.5, 0.14, 0.56, CREAM); }, turn);
const barnyard = (b: Builder) => {
  verge(b); far(b, 4); b.box(11.6, 0, -17, 6, 4, 7, RED); b.box(11.6, 0, -17, 6.2, 0.4, 7.2, WOODEN); roofing(b, 11.6, 4, -17, 6, 7, '#6a5a78', '#7d6c8c', RED, { steep: 1.1 }); b.box(8.54, 0, -17, 0.16, 3, 3.2, CREAM); b.box(8.46, 0.14, -17, 0.12, 2.7, 2.8, DARKER[0]); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) b.box(8.38, 0.2 + k * 0.43, -17 + s * (-1.1 + k * 0.44), 0.08, 0.44, 0.5, CREAM); b.glow(8.26, 5, -17, 0.12, 0.9, 0.9, '#ffc070', 0.1); b.light(6.8, 2, -17, 5, HONEY, 0.7);
  fence(b, 4.2, -12, -2, CREAM, 1); fence(b, 11, -12, -2, CREAM, 1); for (const z of [-2, -12]) for (let i = 0; i < 7; i++) { b.box(4.2 + i * 1.13, 0, z, 0.14, 1, 0.14, CREAM); if (i < 6) for (const y of [0.35, 0.75]) b.box(4.77 + i * 1.13, y, z, 1.13, 0.1, 0.07, CREAM); }
  sheep(b, 6, -4.6, 0.4); sheep(b, 8.4, -7, -0.6); sheep(b, 6.2, -9.4, 0.1); for (const [x, y, z] of [[5.6, 0, -15], [5.6, 0, -16.6], [5.6, 0.9, -15.8]]) { b.box(x, y, z, 1.2, 0.9, 1.5, YELLOW); b.box(x, y, z, 1.24, 0.92, 0.12, '#a87a40'); } lolly(b, 13.4, -5, 1.6, 0); lolly(b, 14.8, -9.6, 1.4, 2); lamppost(b, 2.9, -13.6, 2);
};

export const toys: Place = {
  id: 'toys',
  sky(p) {
    p.bands(['#1b1740', '#231d4e', '#2d255c', '#392e6a', '#483876', '#5c4580', '#775488', '#96678c', '#b8808c', '#d69e8e']);
    for (let i = 0; i < 90; i++) { const x = hash(i, 1) * 320, y = hash(i, 2) * 100; p.r('#c9b8e8', x, y, 1.5, 0.5); p.r('#c9b8e8', x + 0.5, y - 0.5, 0.5, 1.5); } // stars out of paper
    p.disc('#f0cf8a', 150, 97, 8); p.disc('#d8ae72', 150, 97, 8, 2); p.r('#8a5a58', 147, 95, 1, 2); p.r('#8a5a58', 152, 95, 1, 2); p.r('#8a5a58', 148, 99.5, 4, 0.5); p.r('#8a5a58', 147.5, 99, 0.5); p.r('#8a5a58', 152, 99, 0.5); p.r('#c9b8e8', 150, 0, 0.5, 89); // the moon hangs on a thread
    for (const [x, y, w] of [[70, 94, 36], [200, 90, 40], [250, 99, 40], [30, 100, 30]]) { p.cloud('#c09ab0', x, y, w, 1.5); p.r('#a586a8', x + w * 0.4, 0, 0.5, y - 2); }
    p.ridge('#6a5490', 114, 9, 2); p.ridge('#544680', 119, 8, 8);
  },
  haze: '#65528a', above: '#b0a0dc', below: '#5c4460', sun: '#ffdcb0', from: [-0.4, 0.8, 0.5], floor: '#4a4278', lamp: '#ffb868',
  ground(u, v) { // a woven rug: big squares with a pattern in them
    const a = Math.floor(u / 2), c = Math.floor(v / 2), fu = (u % 2) / 2, fv = (v % 2) / 2, d = Math.abs(fu - 0.5) + Math.abs(fv - 0.5), thread = hash(Math.floor(u / 0.16), Math.floor(v / 0.32)) > 0.5, flip = (a + c) % 2;
    if (u > 2.4 && u < 2.9) return Math.floor(v / 0.5) % 2 ? '#a07a74' : '#7a5a80';
    if (d < 0.16) return '#a88a7a'; if (d < 0.3) return flip ? '#6a5a9c' : '#8a5a80';
    return flip ? (thread ? '#554c88' : '#4e467e') : thread ? '#604f88' : '#58487e';
  },
  path(_u, v) { const row = Math.floor(v / 1.2), k = hash(row, 7); return v % 1.2 < 0.12 ? '#6a4c50' : k > 0.66 ? '#a07a62' : k > 0.33 ? '#94705c' : '#8a6858'; },
  surface: 2,
  curb(b) { for (let i = 0; i < 24; i++) { b.box(0.2, 0, -i - 0.5, 0.4, 0.26, 0.94, PAINT[i % 5]); b.box(0.2, 0.26, -i - 0.5, 0.26, 0.05, 0.7, PALE); } },
  stretches: [
    (b) => { edge(b); behind(b, 0); track(b, 9.6); shop(b, 5, -6, 0); rings(b, 5.2, -16.6, 1.1); lamppost(b, 2.9, -11.6, 1); drum(b, 3.8, -20.4, 0.8); },
    (b) => { edge(b); behind(b, 1); track(b, 9.6); for (const [x, y, s, i] of [[5, 0, 1.6, 0], [6.8, 0, 1.6, 1], [5.9, 1.6, 1.5, 2], [5.8, 3.1, 1.2, 3]]) cube(b, x, y, -7, s, i, (i - 1) * 0.12); top(b, 4, -10.4, 1); lamppost(b, 2.9, -13, 2); shop(b, 5.2, -18, 2); },
    (b) => { edge(b); behind(b, 2); track(b, 9.6); drum(b, 5, -6, 1.5); drum(b, 5, -6, 1.2, BLUE); ball(b, 7, -8.2, 1.2, BLUE, CREAM); lamppost(b, 2.9, -11.2, 3); b.at(5.6, 0, -17.4, () => { for (const s of [-1, 1]) pillar(b, s * 1.8, 0, 0.9, 3.4, s > 0 ? BLUE : RED); b.box(0, 3.4, 0, 5, 0.9, 1.2, YELLOW); b.box(0, 4.3, 0, 3, 0.6, 1, WOODEN); lamps(b, -1.4, 3.2, 0.4, 1.4, 3.2, 0.4, 5, 0.15); }, -0.6); },
    (b) => { edge(b); behind(b, 3); track(b, 9.6); lolly(b, 4.8, -5, 1.1, 0); lolly(b, 6.4, -7, 1.4, 1); lolly(b, 4.4, -8.4, 0.8, 2); lamppost(b, 2.9, -12.4, 0); b.at(5.4, 0, -17.6, () => { b.box(0, 0.5, 0, 3.4, 1, 1.4, RED); b.box(-0.8, 1.5, 0, 1.5, 1.2, 1.3, CREAM); b.glow(-0.8, 1.7, 0.66, 1, 0.6, 0.08, '#ffc070', 0.2); b.box(-0.8, 2.7, 0, 1.8, 0.2, 1.6, BLUE); b.box(1, 1.5, 0, 0.5, 0.8, 0.5, DARK); for (const x of [-1.1, 0.1, 1.2]) { b.box(x, 0, 0.75, 0.9, 0.9, 0.2, YELLOW); b.box(x, 0.3, 0.86, 0.3, 0.3, 0.1, WOODEN); } b.glow(1.72, 0.9, 0, 0.1, 0.5, 0.5, HONEY, 0.05); b.light(1.6, 1.2, 1.2, 4, HONEY, 0.7); }, -0.5); },
    (b) => { edge(b); behind(b, 4); track(b, 9.6); shop(b, 5, -6.4, 3); top(b, 4.2, -10.6, 1.2); rings(b, 6.4, -13, 0.8); lamppost(b, 2.9, -15, 4); cube(b, 5.4, 0, -19.6, 2, 1, 0.3); cube(b, 5.3, 2, -19.6, 1.4, 3, -0.3); },
    (b) => { edge(b); behind(b, 5); track(b, 9.6); rings(b, 4.8, -5.4, 1.2); lolly(b, 7, -7.6, 1.2, 1); b.at(5.6, 0, -17, () => { for (let i = 0; i < 6; i++) b.box(-1.8 + i * 0.72, 0, 0, 0.62, 1 + i * 0.42, 1.2, PAINT[i % 5]); for (let i = 0; i < 6; i++) b.box(-1.8 + i * 0.72, 1 + i * 0.42, 0, 0.4, 0.14, 0.9, CREAM); }, -0.7); crate(b, 4, -21, 0.9, 0, WOODEN, PALE); lamppost(b, 2.9, -11.6, 1); },
    fort, terrace, marbles, barnyard
  ],
  skyline(b) {
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (13 + n * 5 + b.random()), z = -90 - b.random() * 6; if (i % 4 === 0) { let y = 0; for (let k = 0; k < 4; k++) { const q = 5 - k * 0.9; cube(b, x + (b.random() - 0.5) * 0.8, y, z, q, i + k, (b.random() - 0.5) * 0.4); y += q; } } else if (i % 4 === 1) home(b, x, z, i, 7 + b.random() * 5, 5.4); else if (i % 4 === 2) { const h = 9 + b.random() * 6; pillar(b, x, z, 2.6, h, PAINT[i % 5]); b.box(x, h, z, 4, 0.6, 4, YELLOW); for (let k = 0; k < 5; k++) b.box(x, h + 0.6 + k * 0.7, z, 3.6 - k * 0.7, 0.72, 3.6 - k * 0.7, PAINT[(i + 1) % 5]); } else drum(b, x, z, 4 + b.random(), PAINT[(i + 1) % 5]); }
    for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (8 + (i >> 1) * 8.5); for (let k = 0; k < 4; k++) b.box(x, k * 0.9, -82, 9 - k * 2, 0.92, 4, ['#5a5490', '#665e9c', '#746aa8', '#8478b4'][k]); }
  },
  actors: [
    { // the box, and what lives in it: it pops up for every chorus
      build(b) { cube(b, 0, 0, 0, 9, 0); b.box(0, 8.8, 0, 9.6, 0.6, 9.6, YELLOW); b.box(5, 3.6, 1, 1, 0.8, 0.8, WOODEN); b.box(5.8, 3.6, 1, 0.8, 2.6, 0.8, WOODEN); b.box(6.4, 5.6, 1, 1.6, 0.8, 0.8, RED); },
      move(o, s) { perch(o, s, -13.4, -1.6, 0.84, -77); }
    },
    {
      build(b) { // a star on a spring, with a sleepy face
        for (let i = 0; i < 12; i++) b.box((i % 2 ? 1 : -1) * 0.5, -10 + i * 0.86, 0, 4, 0.46, 4, i % 2 ? '#8a8ab0' : '#a8a8c8');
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
  folk: ['windup', 'duckling', 'knight'], tints: ['#d89aa0', '#9ab4d8', '#a8d0a8', '#e8cc90'],
  air: { kind: 'fall', colors: ['#e8c88a', '#c9a8d8'], count: 70, size: 0.09 }, flyers: '#b098c8',
  boards: ['#7e5a50', '#c79a70', '#ffcf7a'],
  stage(b) {
    for (let i = 0; i < 14; i++) for (let k = 0; k < 6; k++) b.box((i - 6.5) * 2, k * 2, -4.6, 1.94, 1.94, 0.4, (i + k) % 2 ? '#54488c' : '#4a3f7e');
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) cube(b, s * (12.4 - (k % 2) * 0.3), k * 2.7, -2.8, 2.7, k + (s > 0 ? 2 : 0), (k - 1.5) * 0.08); pillar(b, s * 9, -3.6, 1.2, 8, s > 0 ? BLUE : RED); }
    b.box(0, 10.8, -3, 29, 1.6, 2.4, YELLOW); for (let i = 0; i < 15; i++) b.box((i - 7) * 2, 10.2 - (i % 2) * 0.5, -1.9, 2, 1.4, 0.4, i % 2 ? CREAM : RED); for (let i = 0; i < 6; i++) b.box(0, 12.4 + i * 0.6, -3, 13 - i * 2.2, 0.62, 2, i % 2 ? '#425f8a' : BLUE); picture(b, 0, 13, -1.9, 0.62, PIPS[3], { '#': HONEY }, 0.1, 0.3);
    for (let i = 0; i < 20; i++) b.glow((i - 9.5) * 1.4, 11.5, -1.75, 0.4, 0.4, 0.1, HONEY, (i % 4) * 0.2); for (const [x, c] of [[-6, VIOLET], [6.2, GREEN], [-3.6, YELLOW]] as const) { b.box(x, 5 + Math.abs(x) * 0.3, -4.2, 2, 2, 0.3, c); b.box(x, 7 + Math.abs(x) * 0.3, -4.2, 0.08, 4, 0.08, CREAM); }
  }
};
