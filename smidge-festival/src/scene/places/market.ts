// The night market: noodles, games and paper lanterns under a dusky sky, with a big wheel turning behind the roofs.
import { cloudy, hash, type Builder } from './build';
import { AMBER, awning, barrel, BEAM, bridge, bush, canal, crate, CREAM, DARK, fence, hill, HONEY, house, lamps, lantern, PEACH, picture, pine, post, roofing, scatter, shopfront, stall, stone, tree, tuft, WOOD } from './kit';
import { perch, tower, type Place } from './place';

const ROSE = '#a34f62', MOSS = '#4b7466', PLUM = '#6a5096', STONE = '#6c6088', LEAF = ['#2f4a4c', '#3f625a', '#5a8268'] as const;
const WALLS = ['#6a4a63', '#5b4a72', '#74525a', '#54506e'], ROOFS = [['#7f4458', '#97556a'], ['#4d4a78', '#625e90'], ['#6b4a3f', '#85604e']];

const home = (b: Builder, x: number, z: number, i: number, h = 5.4) => house(b, x, z, { w: 4.6, d: 5, h, wall: WALLS[i % 4], trim: '#40304f', roof: ROOFS[i % 3][0], tip: ROOFS[i % 3][1], door: '#8a5a48', beams: true, chimney: i % 2 === 0, front: i % 3 === 1, lit: 0.75 });
// Lamps between two masts
const garland = (b: Builder, x0: number, z0: number, x1: number, z1: number, h: number, n: number) => { for (const [x, z] of [[x0, z0], [x1, z1]]) { b.box(x, 0, z, 0.4, 0.3, 0.4, STONE); b.box(x, 0.3, z, 0.16, h, 0.16, BEAM); } lamps(b, x0, h, z0, x1, h, z1, n, 0.45, [HONEY, '#ff9a5e'], 1.1); };
const behind = (b: Builder, i: number) => {
  home(b, 13.2, -5.5, i, 4.6 + (i % 3)); home(b, 13.8 + (i % 2), -17, i + 1, 5.6 + ((i + 1) % 2) * 1.6);
  tree(b, 11.4, -11.3, 1.35, LEAF); tree(b, 17.6, -22, 1.6, LEAF);
  home(b, 20.5, -9, i + 2, 8); home(b, 21, -20, i + 3, 7); hill(b, 30, -12, 13, 26, 7 + (i % 3) * 2, ['#2c2f49', '#34405a', '#3f5061']);
  pine(b, 27, -4, 2, LEAF); pine(b, 25.6, -15, 1.7, LEAF);
  garland(b, 9, -5, 9.6, -17, 5.4, 11);
};
const verge = (b: Builder) => {
  scatter(b, 16, 0.6, 2.6, (x, z, i) => { if (i % 3) tuft(b, x, z, 0.9 + b.random() * 0.5, '#4a6a5c', '#6f927a'); else stone(b, x, z, 0.3 + b.random() * 0.25, '#544a6b', '#6d6286'); });
};
const edge = (b: Builder) => {
  verge(b);
  scatter(b, 9, 7, 11, (x, z, i) => (i % 2 ? bush(b, x, z, 0.9, LEAF[0], LEAF[1], i % 4 === 1 ? '#c9686a' : '') : tuft(b, x, z, 1.6, LEAF[1], LEAF[2])));
};
const cabinet = (b: Builder, x: number, z: number, body: string, screen: string) => {
  b.box(x, 0, z, 1.2, 2.5, 1, body); b.box(x, 0, z + 0.1, 1.3, 0.22, 1.1, DARK); b.box(x, 1.02, z + 0.6, 1.1, 0.16, 0.45, BEAM); b.box(x, 2.45, z + 0.1, 1.3, 0.16, 1.1, DARK); b.box(x - 0.28, 1.18, z + 0.65, 0.1, 0.16, 0.1, ROSE);
  b.glow(x, 1.38, z + 0.48, 0.9, 0.62, 0.06, screen, 0.1); b.glow(x, 2.12, z + 0.5, 1, 0.24, 0.05, '#c97a4a', 0.2); b.light(x, 1.6, z + 1, 2.6, screen, 0.4);
};
const shroom = (b: Builder, x: number, z: number, s: number, cap: string) => { b.box(x, 0, z, 0.36 * s, 0.95 * s, 0.36 * s, CREAM); b.box(x, 0.85 * s, z, 1.4 * s, 0.3 * s, 1.4 * s, cap); b.box(x, 1.15 * s, z, 1 * s, 0.24 * s, 1 * s, cap); b.box(x + 0.28 * s, 1.36 * s, z + 0.2 * s, 0.24 * s, 0.07 * s, 0.24 * s, CREAM); };

const noodles = (b: Builder, x: number, z: number) => stall(b, x, z, -0.95, ROSE, CREAM, () => {
  b.box(-1, 1.17, 0.45, 0.62, 0.42, 0.5, STONE); b.box(-1, 1.59, 0.45, 0.68, 0.06, 0.56, '#8a80a4'); for (const [i, c] of [CREAM, ROSE, CREAM].entries()) b.box(-0.2 + i * 0.6, 1.17, 0.55, 0.42, 0.2, 0.42, c);
  for (const s of [-1.2, -0.1, 1]) { b.box(s, 0, 1.8, 0.5, 0.62, 0.5, PLUM); b.box(s, 0.62, 1.8, 0.56, 0.08, 0.56, '#8a70b8'); }
  b.glow(0, 1.9, -0.65, 2.2, 0.5, 0.05, '#a8623c', 0.1); picture(b, 0, 3, 0.6, 0.14, ['##..##..##', '.##..##..#', '##########', '.########.', '..######..'], { '#': HONEY }, 0.1, 0.12);
  lantern(b, -1.4, 2.5, 1.35, 0.46, 0.05); lantern(b, 1.4, 2.5, 1.35, 0.46, 0.15, PEACH, '#d9653a');
});
const prizes = (b: Builder, x: number, z: number) => stall(b, x, z, -0.85, MOSS, CREAM, () => {
  b.box(0, 1.6, -0.4, 3.2, 0.08, 0.5, BEAM); b.box(0, 2.2, -0.45, 3.2, 0.08, 0.4, BEAM);
  [-1.2, -0.4, 0.4, 1.2].forEach((at, i) => { for (const y of [1.68, 2.28]) { const c = ['#a99cc8', '#c07a8c', '#d0b98f', '#7fa89c'][(i + (y > 2 ? 2 : 0)) % 4]; b.box(at, y, -0.35, 0.46, 0.42, 0.4, c); b.box(at - 0.1, y + 0.2, -0.14, 0.07, 0.1, 0.03, DARK); b.box(at + 0.1, y + 0.2, -0.14, 0.07, 0.1, 0.03, DARK); } });
  for (const i of [-1, 0, 1]) b.box(i * 0.8, 1.17, 0.5, 0.3, 0.36, 0.3, ['#c9686a', HONEY, '#7f9fc0'][i + 1]);
  lantern(b, -0.9, 2.75, 1, 0.4, 0.1); lantern(b, 0.9, 2.75, 1, 0.4, 0.2, HONEY);
});
const makers = (b: Builder, x: number, z: number) => stall(b, x, z, -0.9, PLUM, '#a08cc4', () => {
  ['#f5813f', AMBER, '#ff9c6a', HONEY, '#e8705a'].forEach((c, i) => lantern(b, (i - 2) * 0.75, 2.6 - (i % 2) * 0.35, 1.25, 0.36 + (i % 3) * 0.08, 0.05 + i * 0.12, c, PEACH, i % 2 ? 0 : 4));
  for (const i of [-1, 0, 1]) b.glow(i * 0.9, 1.2, 0.5, 0.36, 0.4, 0.36, [AMBER, PEACH, HONEY][i + 1], 0.35);
});
const wishes = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => {
  b.box(0, 0, 0, 0.7, 2.8, 0.7, '#4a3648'); b.box(0, 0, 0, 1.2, 0.3, 1.1, '#4a3648'); b.box(-0.8, 2, 0, 1.2, 0.24, 0.25, '#4a3648'); b.box(0.9, 2.3, 0.1, 1.3, 0.24, 0.25, '#4a3648');
  b.soft(() => { b.box(0, 2.6, 0, 4, 1.1, 3, LEAF[0]); b.box(-0.3, 3.6, 0, 3, 1, 2.3, LEAF[1]); b.box(0.2, 4.5, 0, 1.7, 0.7, 1.4, LEAF[2]); }, 0.4);
  [[-1.5, 0.9, 0.34, HONEY], [-0.5, 1.45, 0.42, AMBER], [0.8, 1.4, 0.34, PEACH], [1.6, 0.6, 0.3, HONEY]].forEach(([lx, lz, s, c], i) => lantern(b, lx as number, 2.5, lz as number, s as number, 0.1 + i * 0.15, c as string));
  for (let i = 0; i < 7; i++) b.soft(() => b.box(-1.5 + i * 0.5, 1.9 + (i % 3) * 0.15, 1.2, 0.12, 0.74 - (i % 3) * 0.15, 0.03, i % 2 ? CREAM : '#e0a0a0')); // paper wishes
  b.box(-1.4, 0.42, 1.8, 1.7, 0.12, 0.5, BEAM); b.box(-2, 0, 1.8, 0.12, 0.42, 0.4, WOOD); b.box(-0.8, 0, 1.8, 0.12, 0.42, 0.4, WOOD);
}, -0.5);
const tent = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => {
  for (let i = 0; i < 7; i++) b.box(0, i * 0.52, 0, 4 - i * 0.56, 0.54, 3.4 - i * 0.46, i % 2 ? '#7b60a4' : '#57448a');
  b.box(0, 3.6, 0, 0.12, 0.9, 0.12, BEAM); b.soft(() => b.box(0.35, 4.1, 0, 0.6, 0.36, 0.06, ROSE)); for (const s of [-1, 1]) b.box(s * 0.66, 0, 1.75, 0.34, 1.6, 0.12, ROSE);
  b.glow(0, 0, 1.72, 1, 1.5, 0.06, '#d07a44', 0.1); b.glow(0, 0.4, 1.78, 0.34, 0.34, 0.06, HONEY, 0.05); b.light(0, 0.8, 2.6, 4, '#ff9a4a', 0.6); for (const s of [-1, 1]) { b.box(s * 1.5, 0, 1.62, 0.1, 2.1, 0.1, BEAM); lantern(b, s * 1.5, 2, 1.74, 0.34, 0.35 + s * 0.05); } crate(b, -2.6, 0.8, 0.6); crate(b, -2.5, 0.8, 0.4, 0.62);
}, -0.8);
const well = (b: Builder, x: number, z: number) => { // a little pond with stepping stones, and mushrooms around it
  b.box(x, 0, z, 3.6, 0.14, 3, '#57516e'); b.glow(x, 0.05, z, 3, 0.12, 2.4, '#3a5674', 0.02, 0.9); b.box(x - 0.6, 0.15, z + 0.3, 0.7, 0.08, 0.6, '#6f8f76'); b.box(x + 0.7, 0.15, z - 0.4, 0.5, 0.08, 0.5, '#6f8f76'); b.box(x + 0.7, 0.23, z - 0.4, 0.2, 0.1, 0.2, '#e0a0b0');
  for (let i = 0; i < 9; i++) { const a = i * 0.7; stone(b, x + Math.cos(a) * 2, z + Math.sin(a) * 1.7, 0.5 + noiseOf(i) * 0.3, '#5d5474', '#7c7296'); }
  shroom(b, x + 2.6, z - 0.6, 1.3, '#a05a6c'); shroom(b, x + 2, z - 1.9, 0.8, '#b8785c'); b.box(x - 1.7, 0, z + 1.9, 0.4, 0.8, 0.4, STONE); b.box(x - 1.7, 0.8, z + 1.9, 0.7, 0.14, 0.7, STONE); b.glow(x - 1.7, 0.92, z + 1.9, 0.36, 0.34, 0.36, HONEY, 0.1); b.box(x - 1.7, 1.26, z + 1.9, 0.8, 0.16, 0.8, STONE); b.light(x - 1.7, 1.1, z + 2.1, 3.6, HONEY, 0.7);
};
const noiseOf = (i: number) => hash(i, 3);

const bench = (b: Builder, x: number, z: number, long = 2) => { b.box(x, 0.42, z, 0.6, 0.12, long, BEAM); b.box(x + 0.32, 0.5, z, 0.1, 0.5, long, BEAM); for (const s of [-1, 1]) b.box(x, 0, z + s * (long / 2 - 0.2), 0.5, 0.44, 0.14, WOOD); };
// Four old houses wall to wall, with a shop in each
const shopRow = (b: Builder) => {
  scatter(b, 7, 0.6, 1.8, (x, z) => tuft(b, x, z, 1, '#4a6a5c', '#6f927a'));
  [6.6, 7.8, 5.8, 7.2].forEach((h, k) => {
    const z = -3.05 - k * 5.95, [roof, tip] = ROOFS[(k + 1) % 3];
    house(b, 9.8, z, { w: 5, d: 5.8, h, wall: WALLS[k], trim: '#40304f', roof, tip, beams: true, shop: true, front: k % 2 === 1, chimney: k % 2 === 0, lit: 0.75 });
    shopfront(b, 7.3, z, 5, ['#5a4060', '#46505e', '#553c66', '#5e4644'][k], ['#ffb45e', '#ffcf8a', '#f0a070', '#ffb45e'][k], [ROSE, MOSS, PLUM, '#b07a4c'][k], CREAM, 0.04 + k * 0.1);
  });
  post(b, 2.7, -6, 3.1, 0.1); post(b, 2.7, -18, 3.1, 0.2); bench(b, 4, -12); crate(b, 6.2, -5.3, 0.7); crate(b, 6.2, -4.4, 0.7); crate(b, 6.2, -4.9, 0.55, 0.7); barrel(b, 6.1, -11.2, 0.7); bush(b, 6.2, -17.2, 0.7, LEAF[0], LEAF[1], '#c9686a');
  home(b, 18, -7, 1, 9); home(b, 18.4, -18, 3, 10); hill(b, 30, -12, 13, 26, 9, ['#2c2f49', '#34405a', '#3f5061']); pine(b, 24, -13, 2, LEAF);
};
// Lantern boats on a canal, and an arched bridge over it
const boat = (b: Builder, x: number, z: number, c: string) => { b.box(x, 0.08, z, 1.3, 0.42, 2.8, WOOD); for (const s of [-1, 1]) b.box(x, 0.12, z + s * 1.6, 0.9, 0.56, 0.5, WOOD); b.box(x, 0.5, z, 1.5, 0.12, 2.9, c); b.box(x, 0.5, z - 1, 0.1, 2, 0.1, BEAM); b.box(x, 2.4, z - 0.7, 0.1, 0.1, 0.8, BEAM); lantern(b, x, 2.36, z - 0.4, 0.5, 0.08); };
const waterside = (b: Builder) => {
  verge(b); canal(b, 8.2, 5, '#4677a8', '#ffb45e', STONE, '#8579a2'); bridge(b, 8.2, -12, 6.4, STONE, '#8579a2', 2.2); boat(b, 7.4, -5.8, ROSE); boat(b, 9, -18.4, MOSS);
  post(b, 3.2, -9, 3, 0.1); post(b, 3.2, -15, 3, 0.16); bench(b, 4, -4.4); bench(b, 4, -20); tree(b, 13, -12, 1.3, LEAF);
  for (let k = 0; k < 4; k++) home(b, 16.4, -3.2 - k * 5.9, k + 1, [5.4, 6.6, 5, 6.2][k]);
  hill(b, 30, -12, 13, 26, 8, ['#2c2f49', '#34405a', '#3f5061']); tree(b, 22.6, -8, 1.8, LEAF); pine(b, 22.6, -17, 2, LEAF);
};
// A garden with a gate, a straight way of lanterns, and a tea house at its end
const garden = (b: Builder) => {
  verge(b); for (let i = 0; i < 6; i++) b.box(4.6 + i * 1.15, 0, -12, 1, 0.1, 2.6, i % 2 ? '#6a5f80' : '#746a8c');
  for (const s of [-1, 1]) { b.box(4.2, 0, -12 + s * 2.2, 0.6, 0.4, 0.6, STONE); b.box(4.2, 0.4, -12 + s * 2.2, 0.34, 3.5, 0.34, ROSE); for (const x of [6.2, 8.6]) { b.box(x, 0, -12 + s * 2.1, 0.5, 0.9, 0.5, STONE); b.glow(x, 0.9, -12 + s * 2.1, 0.44, 0.42, 0.44, HONEY, 0.06 + x * 0.02); b.box(x, 1.32, -12 + s * 2.1, 0.74, 0.16, 0.74, STONE); b.light(x, 1.1, -12 + s * 2.1, 3.4, HONEY, 0.6); }
    fence(b, 4.2, s > 0 ? -9 : -22, s > 0 ? -2 : -15, BEAM, 0.9); tree(b, 6.4, -12 + s * 6.4, 1.15, LEAF); tree(b, 10, -12 + s * 6.4, 1.25, LEAF); bush(b, 5.6, -12 + s * 9.6, 1, LEAF[0], LEAF[1], '#c9686a'); bush(b, 8.4, -12 + s * 9.6, 1, LEAF[0], LEAF[1], '#c9686a'); }
  b.box(4.2, 3.7, -12, 0.5, 0.36, 5.8, ROSE); b.box(4.2, 4.06, -12, 0.7, 0.14, 6.4, '#5a3048'); b.box(4.2, 3, -12, 0.26, 0.24, 4.4, ROSE); lantern(b, 4.2, 3, -12, 0.6, 0.05);
  b.box(14, 0, -12, 6, 0.6, 6.4, STONE); b.box(10.7, 0, -12, 0.7, 0.3, 2.4, STONE); for (const z of [-14.6, -9.4]) for (const x of [11.6, 16.4]) b.box(x, 0.6, z, 0.3, 3, 0.3, ROSE); b.box(14.6, 0.6, -12, 3.6, 3, 4.6, WALLS[2]); b.glow(12.76, 0.9, -12, 0.1, 2, 3, '#ffb868', 0.05, 0.8); for (const z of [-13.5, -12, -10.5]) b.box(12.7, 0.6, z, 0.12, 2.6, 0.14, '#40304f'); b.light(12, 2, -12, 6, HONEY, 0.8);
  roofing(b, 14, 3.6, -12, 6, 6.4, ROOFS[1][0], ROOFS[1][1], WALLS[2], { hip: true, steep: 0.8 }); hill(b, 28, -12, 14, 26, 11, ['#2c2f49', '#34405a', '#3f5061']); pine(b, 20, -4, 2, LEAF); pine(b, 20, -20, 2.2, LEAF); pine(b, 22, -12, 2.6, LEAF);
};
// Stalls in a line, and long tables behind them
const foodLane = (b: Builder) => {
  verge(b); behind(b, 6); makers(b, 5.2, -5); noodles(b, 5.2, -12); prizes(b, 5.2, -19); for (const z of [-1.4, -8.6, -15.6, -22.6]) { b.box(2.8, 0, z, 0.3, 0.8, 0.3, STONE); b.glow(2.8, 0.8, z, 0.26, 0.24, 0.26, AMBER, 0.1); b.box(2.8, 1.04, z, 0.4, 0.1, 0.4, STONE); }
};

export const market: Place = {
  id: 'market',
  sky(p) {
    p.bands(['#0d0a1c', '#120e26', '#191331', '#221840', '#2e204d', '#3d2a5b', '#503664', '#69456a', '#86586c', '#a36c69']);
    p.stars(260, 96, '#6f6590', '#d9cfe6');
    p.disc('#d9b27f', 160, 98, 9.4); p.disc('#c5966d', 160, 98, 9.4, 1); for (const [x, y, w, h] of [[-5, -4, 4, 3], [2, 2, 4, 2], [-3, 5, 3, 1], [4, -6, 2, 2]]) p.r('#b08160', 160 + x, 98 + y, w, h);
    for (const [x, y, w] of [[60, 88, 40], [96, 92, 22], [226, 90, 52], [250, 95, 26], [20, 100, 34], [186, 86, 18]]) p.cloud('#7a5474', x, y, w, 1);
    p.ridge('#4a3358', 113, 9, 1); p.ridge('#33254a', 118, 7, 5);
  },
  clouds: ['#5e4468', '#8a6078'],
  haze: '#4a3459', above: '#9d8fd0', below: '#4a3350', sun: '#ffd9b0', from: [-0.5, 0.75, 0.55], floor: '#33304a', lamp: '#ffa050',
  ground(u, v) {
    const n = cloudy(u, v, 4, 1), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32));
    const lane = u > 2.7 && u < 9.5 + cloudy(u, v, 6, 3) * 2 && n > 0.34; // trodden paths and old paving between the stalls
    if (lane) { const row = Math.floor(v / 0.8), off = row % 2 ? 0.55 : 0, x = (u + off) % 1.12, y = v % 0.8; return x < 0.16 || y < 0.16 ? '#3a3049' : fine > 0.78 ? '#675a74' : hash(Math.floor((u + off) / 1.12), row) > 0.5 ? '#574b66' : '#50455f'; }
    return fine > 0.9 ? '#5c7a68' : n > 0.62 ? '#3c5150' : n > 0.4 || fine > 0.6 ? '#35464b' : '#2f3d46';
  },
  path(u, v) { const row = Math.floor(v / 0.64), x = (u + (row % 2 ? 0.4 : 0)) % 0.8, y = v % 0.64, k = hash(Math.floor((u + (row % 2 ? 0.4 : 0)) / 0.8), row); return x < 0.12 || y < 0.12 ? '#352b46' : k > 0.7 ? '#5d5070' : k > 0.35 ? '#524664' : '#4a3f5c'; },
  surface: 0,
  curb(b) { for (let i = 0; i < 24; i++) { b.box(0.18, 0, -i - 0.5, 0.36, 0.16 + (i % 3) * 0.03, 0.92, i % 2 ? '#6a5a78' : '#5e4f6d'); } for (let i = 0; i < 4; i++) { b.box(0.5, 0, -i * 6 - 3, 0.2, 0.62, 0.2, '#574b6e'); b.glow(0.5, 0.6, -i * 6 - 3, 0.22, 0.2, 0.22, AMBER, 0.08 + i * 0.12); b.box(0.5, 0.8, -i * 6 - 3, 0.32, 0.08, 0.32, '#574b6e'); b.light(0.5, 0.75, -i * 6 - 3, 2, AMBER, 0.5); } },
  stretches: [
    (b) => { edge(b); behind(b, 0); noodles(b, 5, -6); post(b, 2.7, -12.5, 3.1, 0.12); prizes(b, 5.4, -17.4); barrel(b, 3.2, -9.6, 0.7); barrel(b, 3.9, -10, 0.6); crate(b, 3.6, -21.5, 0.8); crate(b, 3.5, -21.5, 0.5, 0.8); },
    (b) => { edge(b); behind(b, 1); well(b, 5.6, -7); b.at(5.4, 0, -17.5, () => { awning(b, 0, 3.1, 0.1, 3.7, 1.7, PLUM, '#a08cc4'); cabinet(b, -0.8, 0, '#4c3870', '#e0a070'); cabinet(b, 0.75, -0.1, '#5e3c58', '#8fb0c8'); for (const s of [-1, 1]) b.box(s * 1.75, 0, -0.6, 0.14, 3.1, 0.14, BEAM); lantern(b, 1.6, 2.85, 1.05, 0.36, 0.15, HONEY); }, -0.9); post(b, 2.8, -13, 3.1, 0.3); bush(b, 3, -21.6, 1, LEAF[0], LEAF[1], '#c9686a'); },
    (b) => { edge(b); behind(b, 2); tent(b, 5.6, -6.4); wishes(b, 5.8, -16.8); fence(b, 2.9, -12.4, -9.4); post(b, 2.7, -21.4, 3, 0.25); },
    (b) => { edge(b); behind(b, 3); makers(b, 5.2, -6.6); b.at(5.4, 0, -17, () => { b.box(0, 0, 0, 4.2, 0.3, 3.2, BEAM); for (const [x, z] of [[-1.9, -1.4], [1.9, -1.4], [-1.9, 1.4], [1.9, 1.4]]) b.box(x, 0.3, z, 0.18, 2.5, 0.18, WOOD); b.box(0, 2.8, 0, 5, 0.22, 4, ROSE); b.box(0, 3, 0, 3.8, 0.4, 2.8, '#b8607a'); b.box(0, 3.4, 0, 2, 0.4, 1.4, ROSE); b.box(0, 0.7, 0, 1.4, 0.14, 1.1, WOOD); b.box(0, 0.3, 0, 0.3, 0.4, 0.3, WOOD); b.box(-0.2, 0.84, 0, 0.36, 0.3, 0.36, CREAM); for (const s of [-1, 1]) b.box(s * 1.2, 0.3, 0.2, 0.55, 0.16, 0.55, '#c9686a'); lantern(b, 0, 2.7, 0.9, 0.5, 0.1); lantern(b, -1.8, 2.7, 1.9, 0.32, 0.4, HONEY); lantern(b, 1.8, 2.7, 1.9, 0.32, 0.5, HONEY); }, -0.4); post(b, 2.7, -11.8, 3.1, 0.18); barrel(b, 3.1, -21.6, 0.8); },
    (b) => { edge(b); behind(b, 4); prizes(b, 5.3, -6.2); noodles(b, 5.2, -17.6); post(b, 2.7, -11.8, 3.1, 0.2); crate(b, 3.3, -22, 0.8); crate(b, 4.1, -22.3, 0.6); },
    (b) => { edge(b); behind(b, 5); wishes(b, 5.9, -6.6); pine(b, 5, -14.6, 1.2, LEAF); tree(b, 7.2, -18.8, 1.2, LEAF); shroom(b, 3.6, -17.4, 1.2, '#a05a6c'); shroom(b, 4.6, -20.2, 0.9, '#b8785c'); shroom(b, 3.2, -19.6, 0.6, '#a05a6c'); post(b, 2.8, -12, 3, 0.15); b.box(3.6, 0.42, -13.8, 0.6, 0.12, 2, BEAM); b.box(3.9, 0.54, -13.8, 0.12, 0.5, 2, BEAM); },
    shopRow, waterside, garden, foodLane
  ],
  skyline(b) {
    const glass = ['#ffb060', '#ff9050', '#ffd08a', '#c98a9a'];
    for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (13 + n * 4.7 + b.random() * 2), h = 7 + b.random() ** 1.5 * 12, z = -92 - b.random() * 8; tower(b, x, z, 4 + b.random() * 2, h, 4, b.pick(['#3c2c52', '#46324f', '#352a50']), '#2c2140', glass, 0.42); if (i % 3 === 0) b.box(x, h - 0.4, z, 0.3, 2.4, 0.3, '#2c2140'); }
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; hill(b, s * (9 + (i >> 1) * 7), -84, 9, 5, 2.4 + b.random() * 2.4, ['#30304c', '#364058', '#3f4c5f']); }
  },
  actors: [
    { // the legs of the big wheel
      build(b) { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.box(s * (7 - i * 0.78), i * 1.75 - 1, 0, 1.1, 1.9, 0.9, '#8f6f9c'); b.box(0, 13.6, 0, 2.4, 2.4, 1.6, '#a884ae'); b.box(0, -1, 0, 17, 1.4, 4, '#4a3860'); },
      move(o, s) { perch(o, s, -12.6, -2, 0.72, -77); }
    },
    { // and the wheel, with a lantern in every cabin
      build(b) {
        for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; b.box(Math.cos(a) * 12, Math.sin(a) * 12 - 0.6, 0, 1.75, 1.6, 0.8, i % 2 ? '#b0789c' : '#94689c'); if (i % 2) b.glow(Math.cos(a) * 11.2, Math.sin(a) * 11.2 - 0.2, 0.6, 0.6, 0.6, 0.3, i % 4 === 1 ? HONEY : '#ff9a6a', (i / 48) * 0.6); }
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; for (let r = 1; r < 15; r++) b.box(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8 - 0.3, 0, 0.66, 0.66, 0.42, '#8a6a98'); b.glow(Math.cos(a) * 13.4, Math.sin(a) * 13.4 - 0.9, 0.3, 1.9, 1.9, 1.5, [AMBER, '#ff8a5a', HONEY][i % 3], 0.05 + (i % 4) * 0.12); b.box(Math.cos(a) * 13.4, Math.sin(a) * 13.4 + 1, 0.3, 2.2, 0.4, 1.8, '#4a3860'); }
      },
      move(o, s) { perch(o, s, -12.6, 8, 0.72); o.rotation.z = s.calm ? 0.2 : s.time * 0.09; }
    },
    { // in a chorus a big star of light opens in its middle and turns the other way
      build(b) { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, far = i % 2 ? 6 : 9.4; for (let r = 1.4; r < far; r += 1) b.glow(Math.cos(a) * r, Math.sin(a) * r - 0.4, 0.9, 1.5 - r * 0.1, 1.5 - r * 0.1, 0.3, r > 5 ? AMBER : HONEY, 0, 0.9); } b.glow(0, -1.3, 1, 2.6, 2.6, 0.4, '#ffe6b0', 0); },
      move(o, s) { perch(o, s, -12.6, 8, 0.72 * Math.max(0.01, s.party) * (s.calm ? 1 : 1 + 0.07 * Math.cos(s.beat * Math.PI / 2))); o.rotation.z = s.calm ? 0 : -s.time * 0.14; o.visible = s.party > 0.03; }
    }
  ],
  folk: ['puff', 'fan', 'scruff'], tints: ['#b5a9dc', '#d9b0c8', '#b0b8e6', '#e0c8a8'],
  air: { kind: 'drift', colors: ['#ffd08a', '#ff9e6a'], count: 90, size: 0.07 }, flyers: '#6f5c8c',
  boards: ['#4a3352', '#6b4c6e', '#ffb45e'],
  stage(b) {
    for (let i = 0; i < 27; i++) b.box(i - 13, 0, -4.4 + (i % 2) * 0.24, 1, 11.6, 0.3, ['#5a2c48', '#4c2540', '#673450'][i % 3]);
    for (const s of [-1, 1]) { b.box(s * 13.4, 0, -3, 1.2, 12, 1.2, '#7a5880'); for (let i = 0; i < 9; i++) b.glow(s * 13.4, 0.8 + i * 1.25, -2.35, 0.36, 0.36, 0.1, HONEY, 0.05 + i * 0.08); for (let i = 0; i < 3; i++) b.box(s * (11.6 - i * 0.8), 8.4 + i * 1.1, -3.4, 2.6 - i * 0.5, 1.2, 0.3, '#8a4460'); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 3.2; b.box(x, 11.4 - (i % 2) * 0.5, -3.2, 3.3, 1.8, 0.8, i % 2 ? CREAM : ROSE); } b.box(0, 12.8, -3, 28.6, 1, 1.6, '#7a5880'); b.box(0, 13.7, -3, 12, 1, 1.2, '#96648c');
    for (let i = 0; i < 22; i++) b.glow((i - 10.5) * 1.24, 13.1, -2.15, 0.32, 0.32, 0.1, '#ffb45e', (i % 4) * 0.2);
    picture(b, 5.6, 5.4, -3.98, 0.5, ['..####.', '.###...', '###....', '###....', '###....', '.###..#', '..####.'], { '#': '#e0b070' }, 0.2, 0.14); // hangs on the curtain
    for (const [x, y] of [[-10.5, 8.6], [-8, 7.4], [-5.6, 8.8], [9.4, 8.2], [11, 6.8]]) { b.box(x, y + 1.6, -2.6, 0.08, 11.3 - y, 0.08, DARK); lantern(b, x, y + 1.6, -2.6, 1.2, 0.15, AMBER, PEACH, 7); }
  }
};
