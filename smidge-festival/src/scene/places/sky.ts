// The village above the clouds: a wooden way along a mountain ridge. Every stretch is one headland with one thing on it, then a bay
// where you look out over the sea of clouds. Windmills, balloons on ropes, and an airship shaped like a whale that sails past.
import { cloudy, hash, type Builder } from './build';
import { barrel, bridge, bush, crate, CREAM, fence, flower, HONEY, house, lamps, lantern, picture, pine, scatter, steam, stone, tree, tuft } from './kit';
import { person } from './people';
import { perch, type Place } from './place';

type Three = readonly [string, string, string];
// Near things are dark and warm, the middle is mauve, far away is pale: that is how you see the distance
const PUFF: Three = ['#aebdd8', '#d8dfe8', '#f8eee0'], GRASS: Three = ['#437a4c', '#62a058', '#a4c870'], ROCK: Three = ['#605a58', '#7a7068', '#9c8e7c'], LEAF: Three = ['#3f7850', '#5a9a5c', '#98c274'];
const FARGRASS: Three = ['#7ca4a4', '#94bca4', '#b8d0ac'], FARROCK: Three = ['#8a9ab8', '#9cacc6', '#b4c2d4'], FARLEAF: Three = ['#5c8294', '#72989c', '#92b4a8'];
const EARTH = ['#7a5a44', '#8e6c50'], PLANK = '#ad8258', SAIL = '#ecdcc0', ROSE = '#d06a5c', BLUE = '#5c80b4', GOLD = '#d8ac68', TRUNK = '#6a4a38', SLAB = ['#9c9690', '#b0a89e'];
// A bank of cloud: long, flat below and round on top. It lies on the sea of clouds, never on the grass
const puff = (b: Builder, x: number, y: number, z: number, s: number) => b.move('bob', x, 0, z, () => {
  b.box(x, y + 0.1, z, 5 * s, 0.11, 2 * s, PUFF[0]);
  for (const [at, w, h, deep, to] of [[-0.1, 6, 0.16, 1.7, 0.25], [-1.5, 2.2, 0.46, 1.4, 0], [0.1, 2.5, 0.8, 1.5, -0.1], [1.7, 1.7, 0.4, 1.3, 0.1]] as const) { b.box(x + at * s, y + 0.305, z + to * s, w * s, h * s, deep * s, PUFF[1]); b.box(x + (at - 0.08) * s, y + 0.3 + h * s, z + to * s, w * 0.8 * s, 0.16 * s, deep * 0.8 * s, PUFF[2]); } b.box(x, y + 0.42 + 0.8 * s, z - 0.1 * s, 1.1 * s, 0.24 * s, 0.8 * s, PUFF[2]);
}, undefined, 0.14);
// Washing on a line between two posts
const washing = (b: Builder, x: number, z0: number, z1: number) => { for (const z of [z0, z1]) b.box(x, 0, z, 0.16, 2.5, 0.16, PLANK); b.box(x, 2.36, (z0 + z1) / 2, 0.05, 0.05, Math.abs(z1 - z0), CREAM); const n = Math.floor((Math.abs(z1 - z0) - 0.4) / 0.72); b.soft(() => { for (let i = 0; i < n; i++) { const long = [1.1, 0.7, 1.3, 0.9][i % 4]; b.box(x, 2.38 - long, Math.max(z0, z1) - 0.56 - i * 0.72, 0.06, long, 0.58, [CREAM, ROSE, BLUE, GOLD, '#a4d8b8'][i % 5]); } }, 1); };
// A cliff: upright ribs of rock, some shorter with grass on their heads, and a meadow on top that hangs over the edge
const cliffs = (b: Builder, x: number, z: number, w: number, d: number, h: number, top: () => void = () => undefined, tone: Three = ROCK, green: Three = GRASS) => {
  b.box(x, 0, z, w * 0.96, h, d * 0.96, tone[0]);
  const rib = (px: number, pz: number, a: number, c: number, i: number) => { const tall = i % 3 === 1 || h < 1.6 ? h : h * (0.4 + b.random() * 0.4); b.box(px, 0, pz, a, tall, c, tone[i % 2 ? 1 : 0], i % 3 ? 1.08 : 0.94); b.box(px, tall * 0.62, pz, a + 0.08, Math.min(0.2, tall * 0.1), c + 0.08, tone[2]); if (tall < h) { b.box(px, tall, pz, a + 0.1, 0.14, c + 0.1, green[1]); b.box(px, tall + 0.14, pz, a * 0.6, 0.12, c * 0.6, green[2]); } };
  const n = Math.max(2, Math.round(w / 1.5)), m = Math.max(2, Math.round(d / 1.7));
  for (let i = 0; i < n; i++) rib(x + ((i + 0.5) / n - 0.5) * w, z + d / 2, (w / n) * 0.94, 0.5 + b.random() * 0.7, i);
  for (let i = 0; i < m; i++) rib(x - w / 2, z + ((i + 0.5) / m - 0.5) * d, 0.5 + b.random() * 0.6, (d / m) * 0.94, i + 1);
  b.box(x, h, z, w + 0.9, 0.26, d + 0.9, green[0]); b.box(x, h + 0.26, z, w + 0.96, 0.1, d + 0.96, green[2]); b.box(x, h + 0.36, z, w + 0.4, 0.05, d + 0.4, green[1]);
  for (let i = 0; i < n * 2; i += 1 + (i % 2)) b.box(x + ((i + 0.5) / n / 2 - 0.5) * w, h - 0.2 - (i % 3) * 0.12, z + d / 2 + 0.38, 0.4, 0.3 + (i % 3) * 0.12, 0.16, green[0]);
  for (let i = 0; i < m * 2; i += 1 + (i % 2)) b.box(x - w / 2 - 0.38, h - 0.2 - (i % 3) * 0.12, z + ((i + 0.5) / m / 2 - 0.5) * d, 0.16, 0.3 + (i % 3) * 0.12, 0.4, green[0]);
  b.at(x, h + 0.41, z, top);
};
// A peak far out in the clouds, pale with distance
const isle = (b: Builder, x: number, z: number, w: number, h: number, top: () => void = () => undefined) => { cliffs(b, x, z, w, w * 0.8, h, top, FARROCK, FARGRASS); puff(b, x - w * 0.3, 0, z + w * 0.4 + 1.3, w * 0.15); puff(b, x + w * 0.34, 0, z + w * 0.4 + 0.9, w * 0.13); };
// Water that falls down a rock. It looks at the road
const falls = (b: Builder, x: number, z: number, w: number, h: number) => { for (let k = 0; k < 9; k++) b.box(x - k * 0.05, (h * (8 - k)) / 9, z, 0.5, h / 9 + 0.02, w * (0.8 + (k % 3) * 0.08), k % 2 ? '#8ab4d0' : '#a4c8dc'); for (const s of [-1, 1]) b.box(x - 0.1, 0, z + s * w * 0.32, 0.6, h * 0.9, 0.16, '#c8dcec'); b.box(x - 0.9, 0, z, 1.6, 0.16, w * 1.5, '#7fa8c8'); b.box(x - 0.7, 0.1, z, 0.9, 0.3, w * 1.1, '#c8dcec'); };
const mill = (b: Builder, x: number, z: number, s: number, turn: number) => b.at(x, 0, z, () => { for (let i = 0; i < 5; i++) b.box(0, i * 1.1, 0, 2.6 - i * 0.26, 1.12, 2.6 - i * 0.26, i % 2 ? SAIL : '#c8aca8'); b.box(0, 5.4, 0, 2.2, 0.5, 2.2, ROSE); b.box(0, 5.9, 0, 1.5, 0.5, 1.5, '#b45848'); b.glow(0.3, 1.4, 1.26, 0.6, 0.8, 0.1, HONEY, 0.1); b.glow(-0.2, 3.4, 1.04, 0.5, 0.6, 0.1, HONEY, 0.4); b.box(0, 4.6, 1.3, 0.5, 0.5, 0.8, PLANK); b.move('spin', 0, 4.95, 1.7, () => { for (let k = 0; k < 4; k++) { const a = turn + k * Math.PI / 2; for (let r = 1; r < 6; r++) { b.box(Math.cos(a) * r * 0.66, 4.7 + Math.sin(a) * r * 0.66, 1.7, 0.5, 0.5, 0.1, PLANK); if (r > 1) b.box(Math.cos(a) * r * 0.66 - Math.sin(a) * 0.5, 4.7 + Math.sin(a) * r * 0.66 + Math.cos(a) * 0.5, 1.66, 0.66, 0.66, 0.06, SAIL); } } }, Math.floor(hash(x, z) * 10) / 10); b.light(0, 1.6, 2.2, 4.5, HONEY, 0.7); }, -0.6, s);
const balloon = (b: Builder, x: number, y: number, z: number, s: number, one: string, two: string) => { for (let i = 0; i < 8; i++) { const w = [1.2, 2, 2.7, 3.1, 3.2, 2.9, 2.2, 1.2][i] * s; b.box(x, y + (1.6 + i * 0.48) * s, z, w, 0.5 * s, w * 0.72, i % 2 ? one : two); b.box(x, y + (1.6 + i * 0.48) * s, z, w * 0.72, 0.5 * s, w, i % 2 ? one : two); } for (const t of [-0.4, 0.4]) b.box(x + t * s, y + 0.7 * s, z + 0.3 * s, 0.06 * s, 1 * s, 0.06 * s, PLANK); b.box(x, y, z, 1.1 * s, 0.8 * s, 1 * s, PLANK); b.box(x, y + 0.7 * s, z, 1.2 * s, 0.14 * s, 1.1 * s, CREAM); b.glow(x, y + 1.1 * s, z, 0.36 * s, 0.4 * s, 0.36 * s, HONEY, 0.1); };
const lampPost = (b: Builder, x: number, z: number, when: number) => { b.box(x, 0, z, 0.2, 2.9, 0.2, PLANK); b.box(x - 0.36, 2.7, z, 0.9, 0.12, 0.14, PLANK); lantern(b, x - 0.7, 2.7, z, 0.46, when, '#ffc470', '#f09a60', 5.2); b.soft(() => b.box(x + 0.3, 2.3, z, 0.7, 0.4, 0.05, ROSE)); };
// Mountain houses: a foot of stone, wooden beams and a steep colored roof. On the pale peaks they are pale too
const cottage = (b: Builder, x: number, z: number, i: number, s = 1, front = i % 2 === 1) => b.at(x, 0, z, () => { house(b, 0, 0, { w: 4, d: 4.2, h: 4, wall: [SAIL, '#ccb4a4', '#d0bcb8'][i % 3], trim: '#7a5240', roof: [ROSE, BLUE, GOLD][i % 3], tip: ['#e08a74', '#7c9cc8', '#e0bc80'][i % 3], door: '#8a5f58', chimney: true, front, lit: 0.8, beams: true }); b.box(0, 0, 0, 4.3, 0.7, 4.5, SLAB[0]); }, 0, s);
// Stairs up towards +x, and flat stones from one place to another
const steps = (b: Builder, x: number, z: number, h: number, n: number, wide = 1.8) => { for (let i = 0; i < n; i++) b.box(x + i * 0.5, 0, z, 0.52, ((i + 1) * h) / n, wide, SLAB[i % 2]); };
const way = (b: Builder, x0: number, z0: number, x1: number, z1: number) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.95)); for (let i = 0; i <= n; i++) b.box(x0 + ((x1 - x0) * i) / n + (hash(i, 4) - 0.5) * 0.2, 0, z0 + ((z1 - z0) * i) / n, 0.8, 0.07, 0.8, SLAB[i % 2]); };
const paved = (b: Builder, x: number, z: number, nx: number, nz: number) => { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) b.box(x + (i - (nx - 1) / 2) * 1.3, 0, z + (k - (nz - 1) / 2) * 1.3, 1.24, 0.08, 1.24, SLAB[(i + k) % 2], 0.94 + hash(i, k) * 0.12); };
const verge = (b: Builder) => scatter(b, 14, 0.7, 2.7, (x, z, i) => (i % 5 === 0 ? stone(b, x, z, 0.44, ROCK[1], ROCK[2]) : i % 5 < 3 ? flower(b, x, z, 1.2, GRASS[0], [ROSE, GOLD, CREAM][i % 3], CREAM) : tuft(b, x, z, 1.2, GRASS[1], GRASS[2])));
// Clouds that lie against the foot of the headland, and in the bay
const sea = (b: Builder, i: number) => { puff(b, 14.6, 0, -1.6, 0.9 + (i % 3) * 0.15); puff(b, 10.6, 0, -15.4, 0.62); puff(b, 17, 0, -16.6 + (i % 2) * 1.4, 1.1 + (i % 2) * 0.3); puff(b, 22, 0, -6 - (i % 3), 1.5); };
// Balloons are tied down with ropes, and the ropes to pegs
const moored = (b: Builder, x: number, y: number, z: number, s: number, one: string, two: string) => { balloon(b, x, y, z, s, one, two); if (y < 0.05) return; for (const t of [-0.44, 0.44]) { b.box(x + t * s, 0, z + 0.36 * s, 0.07, y + 0.1, 0.07, CREAM); b.box(x + t * s, 0, z + 0.36 * s, 0.3, 0.24, 0.3, EARTH[0]); } };
const bench = (b: Builder, x: number, z: number) => { b.box(x, 0.42, z, 0.6, 0.12, 2, PLANK); b.box(x + 0.3, 0.54, z, 0.1, 0.6, 2, PLANK); for (const s of [-0.8, 0.8]) b.box(x, 0, z + s, 0.5, 0.42, 0.14, PLANK); };
// Sheep with wool like little clouds
const sheep = (b: Builder, x: number, z: number, s: number, turn: number) => b.at(x, 0, z, () => { for (const [lx, lz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) b.box(lx, 0, lz, 0.16, 0.4, 0.16, ROCK[0]); b.box(0, 0.34, 0, 1.4, 0.7, 0.9, '#d4c4c8'); b.box(0, 0.5, 0, 1.1, 0.72, 1.04, '#e0d2d0'); b.box(-0.8, 0.6, 0, 0.44, 0.46, 0.5, ROCK[1]); b.box(-0.74, 1, 0, 0.4, 0.2, 0.56, '#e0d2d0'); }, turn, s);

// 0: the windmill on its own rock, with stairs to the door and sheep behind the fence
const millRock = (b: Builder) => {
  verge(b); sea(b, 0); cliffs(b, 9, -7, 5.6, 7, 1.5, () => { mill(b, 0.3, 0, 1.05, 0.4); crate(b, -1.9, 2.2, 0.7, 0, PLANK, SAIL); crate(b, -1.2, 2.6, 0.5, 0, PLANK, SAIL); });
  steps(b, 4, -9, 1.86, 5); way(b, 0.9, -9, 3.4, -9); lampPost(b, 3, -7.4, 0.1); fence(b, 4.2, -22.6, -17.8, PLANK); b.hop(() => sheep(b, 5.6, -19.2, 1, 0.3), 0.25, 0); b.hop(() => sheep(b, 6.8, -21.4, 0.9, -0.6), 0.25, 0.5); b.hop(() => sheep(b, 5.2, -21.8, 0.7, 0.9), 0.35, 0.5); person(b, 'pilot', '#f0a898', 'carry', 3.8, -10.6, -0.4); person(b, 'cloudlet', '#a8c8f0', 'horn', 4, -16.6, -0.2);
  isle(b, 28, -15, 7, 5, () => { pine(b, -1.4, 0.6, 1.2, FARLEAF); pine(b, 1.2, -0.4, 1.6, FARLEAF); });
};
// 1: a pier that reaches out over the clouds, and the boat that sails on them
const cloudPier = (b: Builder) => {
  verge(b); sea(b, 1); b.box(9, 0.46, -14, 9.4, 0.16, 2, PLANK); for (let i = 0; i < 9; i++) b.box(4.8 + i * 1.05, 0.62, -14, 0.96, 0.04, 2.1, PLANK, i % 2 ? 0.92 : 1.08); for (const x of [6, 9.6, 13.4]) for (const z of [-13.1, -14.9]) { b.box(x, 0, z, 0.24, 1.3, 0.24, TRUNK); b.box(x, 1.3, z, 0.34, 0.1, 0.34, CREAM); } b.box(3.9, 0, -14, 0.8, 0.32, 1.9, PLANK); way(b, 0.9, -14, 3.1, -14);
  b.at(11, 0, -17.8, () => { b.box(0, 0, 0, 4, 0.5, 1.3, '#7a5a62'); b.box(0, 0.5, 0, 4.7, 0.5, 1.7, '#8a6670'); b.box(0, 1, 0, 5, 0.14, 1.9, GOLD); b.box(-2.7, 0.7, 0, 0.8, 0.8, 1.1, '#8a6670'); b.box(1.5, 1.1, 0, 1.4, 0.9, 1.3, SAIL); b.box(1.5, 2, 0, 1.7, 0.2, 1.6, ROSE); b.glow(1.5, 1.36, 0.68, 0.5, 0.4, 0.06, HONEY, 0.05); b.box(-0.3, 1.1, 0, 0.2, 5, 0.2, TRUNK); b.box(-0.3, 5.3, 0, 3.4, 0.14, 0.16, TRUNK); b.box(-0.3, 2, 0, 3.4, 0.14, 0.16, TRUNK); b.soft(() => { for (let i = 0; i < 5; i++) b.box(-0.3, 2.12 + i * 0.64, 0.06, 3 + (i % 4 ? 0.2 : 0), 0.66, 0.12, i % 2 ? SAIL : ROSE); b.box(0.2, 6, 0, 0.9, 0.4, 0.06, GOLD); }, 0.4); b.light(1.4, 1.6, 1.6, 4, HONEY, 0.7); }, 0, 1.25);
  puff(b, 8.4, 0, -16.2, 0.5); puff(b, 13.4, 0, -15.9, 0.5); lampPost(b, 3, -11.8, 0.15); person(b, 'kite', '#a4d8b8', 'fish', 5.8, -10.9, 1.3, 1.1); person(b, 'pilot', '#f0a898', 'carry', 4, -16.2, -0.3); crate(b, 5.2, -9.6, 0.9, 0, PLANK, SAIL); crate(b, 6.2, -9.9, 0.7, 0, PLANK, SAIL); barrel(b, 5.4, -8.2, 0.8, PLANK); tree(b, 7.6, -5, 1.2, LEAF, TRUNK); bush(b, 6, -3.8, 1, LEAF[0], LEAF[1], ROSE);
  isle(b, 29, -10, 8, 4, () => cottage(b, 0, 0, 1, 0.8));
};
// 2: the cable car to the peak on the other side
const cableCar = (b: Builder) => {
  verge(b); sea(b, 2); paved(b, 7.4, -7, 4, 4); way(b, 0.9, -7, 4.4, -7);
  b.at(8, 0, -7, () => { b.box(0, 0, 0, 4.4, 0.5, 4.2, SLAB[0]); b.box(0.2, 0.5, -1.5, 3.6, 3, 0.3, SAIL); for (const [x, z] of [[-1.8, 1.6], [1.8, 1.6], [-1.8, -1.5], [1.8, -1.5]]) b.box(x, 0.5, z, 0.26, 3.1, 0.26, TRUNK); for (let i = 0; i < 4; i++) b.box(0, 3.5 + i * 0.34, 0, 5 - i * 0.2, 0.36, 4.8 - i * 1.25, i > 2 ? '#7c9cc8' : BLUE, i % 2 ? 0.92 : 1.06); b.glow(-0.4, 1.4, -1.32, 1, 0.9, 0.06, HONEY, 0.05); b.box(-1.8, 0.5, 0.2, 0.2, 0.7, 2.4, PLANK); lantern(b, 0, 3.5, 1.4, 0.44, 0.05); b.light(0, 2.4, 1.8, 5.5, HONEY, 0.8); });
  const n = 24, x0 = 9.8, x1 = 25.4, up = (t: number) => 3.1 + 3.1 * t - Math.sin(t * Math.PI) * 0.7; b.box(x0, 0.5, -7, 0.4, 3, 0.4, TRUNK); b.box(x0, 2.7, -7, 0.8, 0.8, 0.5, GOLD);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.box(x0 + (x1 - x0) * t, up(t), -7 - 5 * t, (x1 - x0) / n + 0.05, 0.1, 5 / n + 0.12, '#4a3a34'); }
  { const t = 0.3, x = x0 + (x1 - x0) * t, y = up(t); b.at(x, y, -7 - 5 * t, () => b.move('swing', 0, 0, 0, () => { b.box(0, -0.7, 0, 0.12, 0.8, 0.12, TRUNK); b.box(0, -0.9, 0, 1.9, 0.24, 1.5, GOLD); b.box(0, -2.5, 0, 1.7, 1.6, 1.3, ROSE); b.glow(-0.3, -1.9, 0.62, 0.9, 0.7, 0.1, HONEY, 0.05); b.glow(-0.82, -1.9, 0, 0.1, 0.7, 0.8, HONEY, 0.05); b.box(0, -2.6, 0, 1.9, 0.18, 1.5, GOLD); }, 0), 0, 1.15); } person(b, 'pilot', '#a8c8f0', 'keeper', 6.6, -4, -0.3, 1.1); b.at(8.6, 0.5, -6.4, () => person(b, 'kite', '#f8d888', 'wait', 0, 0, -0.5, 1.1));
  isle(b, 27.6, -12, 7, 4.8, () => { b.box(-2, 0, 0, 0.5, 1.8, 0.5, TRUNK); b.box(-2, 0.9, 0, 1, 0.7, 0.8, GOLD); cottage(b, 1, -0.6, 0, 0.7); }); lampPost(b, 3, -11, 0.15); tree(b, 6, -20.4, 1.3, LEAF, TRUNK); bench(b, 4, -20);
};
// 3: the lookout: tea under a striped roof, right at the edge, and a telescope
const lookout = (b: Builder) => {
  verge(b); sea(b, 3); paved(b, 7.4, -6.4, 5, 5); way(b, 0.9, -6.4, 3.8, -6.4);
  b.at(8.2, 0.08, -7, () => { for (const [x, z] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) b.box(x, 0, z, 0.2, 2.9, 0.2, PLANK); for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) b.box((i - 4) * 0.55, 2.9 + k * 0.26, 0, 0.55, 0.28, 4.4 - k * 1.3, i % 2 ? SAIL : BLUE); b.box(-0.8, 0, 0, 1.2, 0.8, 1.2, PLANK); b.box(-0.8, 0.8, 0, 1.4, 0.1, 1.4, SAIL); b.box(-0.8, 0.9, 0, 0.34, 0.3, 0.34, ROSE); b.box(0.7, 0, 0.2, 0.6, 0.5, 0.6, ROSE); b.box(-0.8, 0, 1.4, 0.6, 0.5, 0.6, ROSE); lantern(b, 0, 2.9, 0.6, 0.5, 0.05); lantern(b, -1.8, 2.9, 1.6, 0.34, 0.3); });
  for (let i = 0; i < 6; i++) { b.box(11, 0, -3.4 - i * 1.2, 0.3, 0.9, 0.3, SLAB[1]); b.box(11, 0.9, -3.4 - i * 1.2, 0.4, 0.1, 1.25, SLAB[1]); } b.box(5.6, 0.08, -3.9, 0.16, 1.2, 0.16, TRUNK); b.box(6, 1.3, -3.9, 1.5, 0.34, 0.34, GOLD); b.box(6.8, 1.26, -3.9, 0.3, 0.44, 0.44, PLANK); b.box(5.2, 1.36, -3.9, 0.3, 0.2, 0.2, TRUNK);
  person(b, 'pilot', '#a8c8f0', 'read', 4.4, -4, 1.4, 1.1); person(b, 'cloudlet', '#f8d888', 'keeper', 8, -6.3, -0.3, 1.1, 0.1); steam(b, 7.4, 1.3, -7, '#e0e4e8', 0.7); washing(b, 4.2, -12.4, -17); lampPost(b, 3, -9.4, 0.2); tree(b, 6.6, -20.6, 1.3, LEAF, TRUNK); bush(b, 5, -18.8, 1, LEAF[0], LEAF[1], ROSE); isle(b, 26, -20, 6, 6.4, () => mill(b, 0, 0, 0.8, 0.9));
};
// 4: a rope bridge over the bay, to somebody who lives alone on a rock
const hermit = (b: Builder) => {
  verge(b); sea(b, 4); const h = 2.4; cliffs(b, 16.2, -14, 6.4, 7, h, () => { cottage(b, 0.7, -0.4, 0, 0.9); pine(b, -2, -2.4, 0.9, LEAF); b.box(-2.4, 0, 2.6, 0.8, 0.4, 0.8, PLANK); }); puff(b, 12.4, 0, -9.4, 0.7);
  steps(b, 3.5, -14, 1.1, 3); for (const z of [-15, -13]) { b.box(5.2, 0, z, 0.3, 2.4, 0.3, TRUNK); b.box(12.6, h - 0.2, z, 0.3, 1.8, 0.3, TRUNK); } b.box(5.2, 2.3, -14, 0.3, 0.24, 2.6, TRUNK); lantern(b, 5.2, 2.3, -14, 0.4, 0.1);
  const n = 18; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = 4.9 + 7.9 * t, y = 1.04 + (h - 0.7) * t - Math.sin(t * Math.PI) * 0.5; b.box(x, y, -14, 0.42, 0.12, 1.7, PLANK, i % 2 ? 0.9 : 1.1); for (const z of [-14.95, -13.05]) { b.box(x, y + 0.86, z, 0.5, 0.12, 0.09, CREAM); b.box(x, y + 0.1, z, 0.06, 0.8, 0.06, CREAM); } }
  way(b, 0.9, -14, 3, -14); lampPost(b, 3, -11.6, 0.2); fence(b, 9.4, -9.6, -3.6, PLANK); scatter(b, 14, 4.4, 8.6, (x, z, i) => { if (z > -10) flower(b, x, z, 1.7, GRASS[0], [ROSE, GOLD][i % 2], CREAM); }); tree(b, 6.4, -20.6, 1.1, LEAF, TRUNK); person(b, 'cloudlet', '#f0a898', 'camera', 4.1, -8.8, 2.4); person(b, 'kite', '#a4d8b8', 'guitar', 4.6, -17.6, -0.3);
};
// 5: the bell tower, with a little square and benches
const belfry = (b: Builder) => {
  verge(b); sea(b, 5); paved(b, 6.8, -7, 5, 6); b.at(8, 0.08, -7.6, () => { b.box(0, 0, 0, 3, 0.8, 3, SLAB[0]); b.box(0, 0.8, 0, 2.5, 4.4, 2.5, SAIL); for (const x of [-1.2, 1.2]) b.box(x, 0.8, 1.2, 0.3, 4.4, 0.3, SLAB[1]); b.box(0, 5.2, 0, 3.1, 0.3, 3.1, '#7a5240'); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x, 5.5, z, 0.34, 1.5, 0.34, SAIL); b.move('swing', 0, 7.05, 0, () => { b.box(0, 6.2, 0, 0.9, 0.7, 0.9, GOLD); b.box(0, 6, 0, 1.2, 0.24, 1.2, GOLD); b.box(0, 6.8, 0, 0.2, 0.3, 0.2, TRUNK); }, 0); person(b, 'pilot', '#a4d8b8', 'sweep', -2.4, 2.4, 0.2, 1.1); person(b, 'cloudlet', '#a8c8f0', 'juggle', -2.6, -1.8, -0.3, 1); for (let i = 0; i < 5; i++) b.box(0, 7 + i * 0.44, 0, 3 - i * 0.62, 0.46, 3 - i * 0.62, i > 3 ? '#e08a74' : ROSE, i % 2 ? 0.92 : 1.06); b.box(0, 0.8, 1.28, 0.9, 1.6, 0.1, '#8a5f58'); b.box(0, 3, 1.3, 1.6, 1.6, 0.1, '#f0e4d8'); b.box(0, 3.76, 1.38, 0.1, 0.6, 0.06, '#5c4638'); b.box(0.2, 3.76, 1.38, 0.4, 0.1, 0.06, '#5c4638'); b.box(-1.3, 3, 0, 0.1, 1.6, 1.6, '#f0e4d8'); b.box(-1.38, 3.76, 0, 0.06, 0.6, 0.1, '#5c4638'); b.glow(0, 5.5, -0.6, 0.8, 0.5, 0.3, HONEY, 0.05); b.light(-0.6, 3.2, 2.6, 6, HONEY, 0.8); });
  bench(b, 4.4, -9.6); bench(b, 4.4, -4.6); lampPost(b, 3, -11.4, 0.1); b.box(9.8, 0, -3.6, 0.2, 3.2, 0.2, PLANK); lamps(b, 6.7, 4.4, -6.2, 9.8, 3.2, -3.6, 6, 0.2, [HONEY, '#f0a070'], 0.5);
  tree(b, 5.8, -20, 1.2, LEAF, TRUNK); tree(b, 7.4, -21.8, 0.9, LEAF, TRUNK); isle(b, 28, -7, 8, 3.4, () => { pine(b, -2, 0, 1.2, FARLEAF); moored(b, 1.2, 1.4, 0, 1, GOLD, ROSE); });
};
// 6: tea fields on terraces, each with a wall of stones, and the farmer's house on top
const terraces = (b: Builder) => {
  verge(b); sea(b, 0); for (let t = 0; t < 3; t++) {
    const x = 5.2 + t * 2.9, h = 1 + t * 1.15, wide = 12.4 - t * 2.9; b.box(x + wide / 2, 0, -8, wide, h, 13.6, ROCK[0]); b.box(x + wide / 2, h, -8, wide + 0.3, 0.16, 13.9, GRASS[2]); b.box(x + wide / 2, h + 0.1, -8, wide, 0.1, 13.4, GRASS[1]);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) b.box(x - 0.08, (r * h) / 2, -1.96 - i * 1.51 + (r ? 0 : 0.0), 0.34, h / 2 - 0.05, 1.42, ROCK[(i + r) % 2 ? 1 : 2], 0.9 + hash(i, r + t) * 0.15); for (let i = 0; i < Math.round(wide / 1.4); i++) b.box(x + 0.7 + i * 1.4, 0, -1.16, 1.3, h - 0.06, 0.3, ROCK[i % 2 ? 1 : 2], 0.94);
    if (t < 2) for (let i = 0; i < 7; i++) if (i !== 3) for (const k of [0, 1]) b.soft(() => { b.box(x + 0.7 + k * 1.05, h + 0.18, -2.5 - i * 1.84, 0.72, 0.46, 1.5, LEAF[0]); b.box(x + 0.7 + k * 1.05, h + 0.6, -2.5 - i * 1.84, 0.52, 0.16, 1.2, LEAF[k ? 1 : 2]); }, 0.3);
    steps(b, x - 1.7, -8.02, h + 0.1, 4, 1.5);
  } b.at(0, 3.46, 0, () => { cottage(b, 14.6, -8.6, 2, 0.95); pine(b, 13, -13, 1, LEAF); b.box(12, 0, -3, 0.16, 1.5, 0.16, PLANK); b.box(12, 1, -3, 1.3, 0.16, 0.16, PLANK); b.box(12, 1.5, -3, 0.4, 0.4, 0.4, GOLD); }); // a scarecrow
  person(b, 'pilot', '#f8d888', 'carry', 4.2, -10.2, -0.3); person(b, 'kite', '#f0a898', 'sweep', 4.1, -4.4, -0.5); way(b, 0.9, -8, 3, -8); lampPost(b, 3, -5.6, 0.1); lampPost(b, 3, -18, 0.2); tree(b, 6.2, -21, 1, LEAF, TRUNK);
};
// 7: a high cliff with a waterfall. The brook runs under a bridge and over the edge, into the clouds
const cliff = (b: Builder) => {
  verge(b); sea(b, 1); cliffs(b, 14.6, -8, 7, 11, 6, () => { cottage(b, 1.4, 1.6, 0, 0.85); pine(b, -1.8, 3.6, 1.1, LEAF); pine(b, 0, -3.6, 1.5, LEAF); }); falls(b, 10.3, -8.6, 2.4, 6.5);
  b.box(7.2, 0, -8.6, 4.6, 0.12, 3.4, '#7fa8c8'); b.box(6.2, 0, -11, 1.7, 0.1, 4.4, '#7fa8c8'); b.box(6.2, 0.02, -12.9, 1.2, 0.12, 0.8, '#c8dcec'); for (const [x, z, s] of [[5, -6.4, 0.9], [7.4, -6.4, 0.7], [4.6, -9, 0.7], [8.4, -11, 1]]) stone(b, x, z, s, ROCK[1], ROCK[2]); bridge(b, 6.2, -11.6, 2.6, PLANK, SAIL, 1.7); way(b, 0.9, -11.6, 4, -11.6);
  lampPost(b, 3, -5, 0.1); tree(b, 5.8, -3, 1.1, LEAF, TRUNK); fence(b, 6.6, -22.4, -18.6, PLANK); bench(b, 4.6, -20.4); washing(b, 4.4, -13.8, -18.2); person(b, 'cloudlet', '#f0a898', 'camera', 4.2, -7, 2.2);
};
// 8: where the balloons come in: a landing stage out over the clouds, boxes to load, and a light to find the way home
const harbour = (b: Builder) => {
  verge(b); sea(b, 2); b.box(9.6, 0.8, -8, 9.6, 0.24, 9.4, TRUNK); for (let i = 0; i < 9; i++) b.box(9.6, 1.04, -3.84 - i * 1.04, 9.6, 0.04, 0.96, PLANK, i % 2 ? 0.9 : 1.08); for (const x of [5.1, 9.6, 14.1]) for (const z of [-3.5, -8, -12.5]) { b.box(x, 0, z, 0.4, 1.8, 0.4, TRUNK); b.box(x, 1.8, z, 0.5, 0.12, 0.5, CREAM); } steps(b, 3.5, -8, 1.06, 3); way(b, 0.9, -8, 3, -8);
  b.at(0, 1.06, 0, () => { b.move('bob', 0, 0, 0, () => balloon(b, 8, 0.08, -6, 1.1, ROSE, CREAM), 0, 0.12); b.move('bob', 0, 0, 0, () => balloon(b, 12.4, 0.08, -10.6, 1, BLUE, GOLD), 0.5, 0.12); person(b, 'pilot', '#a8c8f0', 'keeper', 5.7, -7, -0.4, 1.2); person(b, 'cloudlet', '#f8d888', 'carry', 6.6, -9, -0.5, 1.15); crate(b, 6, -10.6, 0.9, 0, PLANK, SAIL); crate(b, 6, -11.6, 0.9, 0, PLANK, SAIL); crate(b, 6, -11.1, 0.7, 0.9, PLANK, SAIL); barrel(b, 7.4, -11.4, 0.8, PLANK); });
  b.at(6.6, 0, -20.4, () => { b.box(0, 0, 0, 3.4, 0.6, 3.4, SLAB[0]); for (let i = 0; i < 5; i++) b.box(0, 0.6 + i * 1.1, 0, 2.6 - i * 0.2, 1.12, 2.6 - i * 0.2, i % 2 ? SAIL : ROSE); b.box(0, 6.1, 0, 2.5, 0.24, 2.5, '#7a5240'); b.glow(0, 6.34, 0, 1.2, 1.1, 1.2, '#ffe0a0', 0.02); b.box(0, 7.44, 0, 1.9, 0.4, 1.9, BLUE); b.box(0, 7.84, 0, 1, 0.5, 1, BLUE); b.light(-0.4, 6.4, 1, 6, HONEY, 0.8); }); lampPost(b, 3, -11, 0.1);
};
// 9: the village: a square with a well, and stairs up to the houses on the rock behind it
const village = (b: Builder) => {
  verge(b); paved(b, 6.8, -12, 5, 7); const h = 2.2; cliffs(b, 15.6, -12, 6.4, 21, h, () => { cottage(b, 0.6, 6.8, 1, 1, false); cottage(b, 1, -6.6, 0, 1.05, false); tree(b, 1.2, 0.4, 1.2, LEAF, TRUNK); lampPost(b, -2.2, 3, 0.2); }); steps(b, 9.4, -12, h + 0.4, 6, 2.6);
  cottage(b, 8.2, -4, 2, 0.95, true); cottage(b, 8, -20.6, 4, 0.9, true); puff(b, 23, 0, -5, 1.4); puff(b, 23, 0, -17, 1.7);
  b.at(6.2, 0.08, -12, () => { b.box(0, 0, 0, 1.9, 0.8, 1.9, SLAB[1]); b.box(0, 0.8, 0, 2.1, 0.14, 2.1, SAIL); b.box(0, 0.86, 0, 1.3, 0.1, 1.3, '#5a7aa8'); for (const s of [-1, 1]) b.box(0, 0.8, s * 0.9, 0.18, 1.7, 0.18, PLANK); b.box(0, 2.4, 0, 1.9, 0.24, 2.6, ROSE); b.box(0, 2.62, 0, 1.1, 0.3, 2.5, ROSE); }); person(b, 'pilot', '#f0a898', 'guitar', 4.4, -10, -0.3); person(b, 'kite', '#a4d8b8', 'dance', 4.6, -14.4, 0.2, 1.05); washing(b, 5.2, -17, -19.9); lampPost(b, 3.2, -8, 0.08); lampPost(b, 3.2, -16.2, 0.16); lamps(b, 3.2, 2.9, -8, 3.2, 2.9, -16.2, 9, 0.2, [HONEY, '#f0a070']);
};
// The edge of the meadow: a wide headland, then a bay
const SHORE = [8, 9.6, 11, 11.6, 11.4, 10.4, 6.6, 5, 5.2, 7.4, 9, 8.8];
const shore = (v: number) => { const t = (((v % 24) + 24) % 24) / 2, i = Math.floor(t), f = t - i; return SHORE[i] + (SHORE[(i + 1) % 12] - SHORE[i]) * f * f * (3 - 2 * f) + (hash(Math.floor(t * 2.5), 3) - 0.5) * 0.7; };

export const sky: Place = {
  id: 'sky',
  sky(p) { // the sun has just gone. The only place where the sky is still bright
    p.bands(['#2c4a86', '#34559a', '#4066a8', '#4e78b4', '#608cc0', '#74a0ca', '#8ab2d0', '#a6c2d2', '#e0c4ac', '#f4c284']);
    p.stars(60, 60, '#7ca0d4', '#f0f4ff', 21);
    p.disc('#f8e2b0', 150, 100, 9); p.disc('#f0cc90', 150, 100, 9, 2); p.r('#cfc0b8', 132, 101, 36, 1); p.r('#f0dcb4', 134, 100, 32, 0.5); // a moon with a ring
    for (const [x, y, w, h] of [[40, 94, 60, 2], [190, 92, 70, 2], [250, 99, 60, 2], [14, 104, 50, 2]] as const) { p.cloud('#c4c4cc', x, y + 1, w, h); p.cloud('#ecd8c4', x + 2, y, w * 0.8, h * 0.7); }
    p.ridge('#a8b8cc', 114, 9, 3, true);
    for (let i = 0; i < 24; i++) p.cloud(i % 2 ? '#b8c4d8' : '#d8d4d4', i * 14 - 8, 113 + hash(i, 3) * 4, 26, 3);
  },
  clouds: ['#c8c8d0', '#f0dcc8'],
  haze: '#a9bcd2', above: '#c4dcf4', below: '#6e7c98', sun: '#ffdca4', from: [-0.3, 0.8, 0.55], floor: '#c8d0dc', lamp: '#ffc07c', thick: 0.9,
  ground(u, v) { // a meadow with a sharp edge. Below it a wall of rock, and then only clouds
    const edge = shore(v), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32));
    if (u < edge) {
      if (u > edge - 0.34) return GRASS[2]; if (u > edge - 0.8) return fine > 0.5 ? GRASS[2] : GRASS[1];
      const n = cloudy(u, v, 5, 3); return fine > 0.9 ? GRASS[2] : n > 0.62 ? '#6ca85e' : n > 0.36 ? GRASS[1] : '#549254';
    }
    for (let k = 0.3; k < 5; k += 0.3) if (u < shore(v + k)) { // the side of the next headland, seen from here
      const rib = hash(Math.floor(u / 0.8), 7), deep = k + (rib - 0.5) * 1.2; if (k < 0.7) return GRASS[0]; if (deep > 4) return PUFF[0];
      return Math.floor(k / 0.9) % 2 && fine > 0.4 ? ROCK[2] : rib > 0.5 ? ROCK[1] : ROCK[0];
    }
    const at = (a: number, c: number) => cloudy(a, c, 4, 5) * 0.65 + cloudy(a, c, 2, 2) * 0.35, c = at(u, v), rise = c - at(u, v + 0.9);
    return rise > 0.08 ? PUFF[2] : rise > -0.02 ? '#e4e2de' : c > 0.42 ? PUFF[1] : '#bccadc';
  },
  path(u, v) { const row = Math.floor(v / 0.8), k = hash(row, 5); return v % 0.8 < 0.12 ? '#6a4e38' : hash(Math.floor(u / 0.32), row) > 0.93 ? '#80603e' : k > 0.6 ? '#a8845a' : k > 0.3 ? '#9c7850' : '#906e4a'; },
  surface: 5,
  curb(b) { b.box(0.2, 0, -12, 0.4, 0.2, 24, '#836872'); for (let i = 3; i < 10; i++) { b.box(0.24, 0, -i * 2 - 1, 0.26, 0.72, 0.26, PLANK); // open where two stretches meet: in the menus Smidge stands there
     b.box(0.24, 0.72, -i * 2 - 1, 0.34, 0.1, 0.34, CREAM); if (i < 9) b.box(0.24, 0.42, -i * 2 - 2, 0.08, 0.1, 1.8, SAIL); if (i % 3 === 0) { b.glow(0.24, 0.82, -i * 2 - 1, 0.24, 0.24, 0.24, HONEY, 0.1 + i * 0.05); b.light(0.24, 1, -i * 2 - 1, 2.4, HONEY, 0.55); } } },
  stretches: [millRock, cloudPier, cableCar, lookout, hermit, belfry, terraces, cliff, harbour, village],
  skyline(b) {
    // Mountains with clean tops of snow, a window for the moon between them, and a few villages on the rocks in front
    const rock = ['#40447a', '#565a90'], snow = ['#a9b9ce', '#fff0ee'];
    const peak = (x: number, z: number, h: number, w: number) => {
      const n = 15; for (let k = 0; k < n; k++) { const t = 1 - k / n, wide = w * (0.06 + 0.94 * t ** 1.15), y = k ? (k * h) / n : -1, tall = h / n + (k ? 0.02 : 1.02), white = k > n * 0.52, lean = w * 0.05 * (k / n);
        for (const s of [-1, 1]) b.box(x + lean + s * wide * 0.25, y, z, wide / 2 + 0.02, tall, 6 * (0.2 + 0.8 * t), (white ? snow : rock)[s < 0 ? 1 : 0], k % 2 ? 1 : 0.95); // one side in the light, one in the shade
        if (!white && k > n * 0.3) for (const s of [-1, 1]) b.box(x + lean + s * wide * (0.14 + 0.1 * (k % 3)), y, z + 0.1, wide * 0.09 * (k - n * 0.3) * 0.6, tall, 6 * (0.2 + 0.8 * t), snow[s < 0 ? 1 : 0]); } // tongues of snow
    };
    for (const s of [-1, 1]) { peak(s * 33 - 2, -94, s < 0 ? 18.5 : 17, 30); peak(s * 56, -97, s < 0 ? 15 : 19, 32); peak(s * 80, -95, 16, 30); peak(s * 104, -96, 19, 34); peak(s * 20, -90, 8, 15); peak(s * 45, -89, 9.5, 17); peak(s * 68, -89, 8, 18); }
    for (const [x, h, i] of [[-24, 3, 0], [27, 3.4, 1], [-50, 4, 2], [54, 3, 3], [-76, 3, 4], [80, 4, 5]] as const) cliffs(b, x, -83, 8, 4, h, () => { if (i % 2) { mill(b, -1.6, 0, 0.9, i); cottage(b, 2, 0, i, 0.7, true); } else { cottage(b, -1.8, 0, i, 0.85, true); cottage(b, 2, -0.3, i + 1, 0.7, false); } }, FARROCK, FARGRASS);
    for (let i = 0; i < 28; i++) { const s = i % 2 ? 1 : -1; puff(b, s * (6 + (i >> 1) * 7 + b.random() * 2), -0.4, -78 - b.random() * 3, 1.5 + b.random() * 0.9); }
  },
  actors: [
    { // the whale: patched cloth over a wooden frame, with a long cabin below
      build(b) {
        for (let i = 0; i < 16; i++) { const t = i / 15, w = 1.6, h = 2 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) * 6.4 * (t > 0.8 ? 1 - (t - 0.8) * 1.4 : 1); b.box(11 - t * 24, -h / 2, 0, w + 0.05, h, h * 0.86, i % 4 === 1 ? '#6a80c0' : '#566cae'); b.box(11 - t * 24, -h / 2 - 0.05, 0.1, w + 0.05, h * 0.32, h * 0.88, '#d8cce0'); if (i % 3 === 0) b.box(11 - t * 24, h / 2, 0, 0.5, 0.5, 1.6, GOLD); }
        b.box(-13.4, -2, 0, 1, 1.8, 6, '#d8cce0'); b.box(-8.6, 0.5, 3.4, 0.9, 1.1, 0.5, '#232e3c'); b.box(-8.8, 1, 3.6, 0.4, 0.4, 0.4, '#f0f0ff'); b.box(-9.4, -0.9, 3.3, 2.4, 0.24, 0.6, '#232e3c'); b.box(-7, -0.6, 3.5, 1, 0.5, 0.3, ROSE);
        b.box(1, -7.2, 0, 12, 1.8, 3, PLANK); b.box(1, -5.5, 0, 12.6, 0.4, 3.4, GOLD); for (let i = 0; i < 7; i++) b.glow(-4 + i * 1.7, -6.6, 1.5, 0.9, 0.8, 0.12, HONEY, i * 0.05); for (const x of [-4, 1, 6]) b.box(x, -5.2, 1, 0.24, 2.4, 0.24, PLANK); b.box(7.4, -6.8, 0, 1.4, 1.2, 1.2, GOLD);
        lamps(b, -8, -4.4, 3, 9, -3.4, 3, 12, 0.3, [HONEY, '#f0a070'], 1.2);
      },
      move(o, s) { perch(o, s, (s.calm ? -9 : -9 + Math.sin(s.time * 0.07) * 5), 10.2 + (s.calm ? 0 : Math.sin(s.time * 0.35) * 0.6 + Math.sin(s.beat * Math.PI / 4) * 0.5 * s.party), 0.78); o.scale.x *= -1; o.rotation.z = s.calm ? 0 : Math.sin(s.time * 0.35 + 1) * 0.04; }
    },
    { // its tail and fins row with the bars
      build(b) { for (let i = 0; i < 5; i++) b.box(13 + i * 1.3, i * 0.6 - 0.6, 0, 1.5, 1.8 - i * 0.2, 2.2 - i * 0.2, '#6e82b6'); for (const z of [-1, 1]) for (let i = 0; i < 4; i++) b.box(19 + i * 0.7, 2 + i * 0.5, z * (1 + i * 0.9), 1.8, 0.6, 1.2, '#7f93c4'); for (let i = 0; i < 4; i++) b.box(-3 + i * 0.6, -3 - i * 0.7, 4 + i * 0.7, 3 - i * 0.4, 0.6, 1.4, '#7f93c4'); },
      move(o, s) { perch(o, s, (s.calm ? -9 : -9 + Math.sin(s.time * 0.07) * 5), 10.2 + (s.calm ? 0 : Math.sin(s.time * 0.35) * 0.6 + Math.sin(s.beat * Math.PI / 4) * 0.5 * s.party), 0.78); o.scale.x *= -1; o.rotation.z = s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * (0.05 + s.party * 0.1); }
    },
    { // in a chorus it blows a fountain of stars
      build(b) { for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, t = (i >> 1) / 12, x = side * t * 6.4 * (0.6 + (i % 3) * 0.2); b.glow(-4 + x, 4.4 + Math.sin(t * Math.PI * 0.82) * 5.6, (i % 3) - 1, 0.95 - t * 0.35, 0.95 - t * 0.35, 0.5, [HONEY, '#f4b0c0', '#c8e0f4'][i % 3], 0, 1); } for (let i = 0; i < 5; i++) b.glow(-4, 4 + i, 0, 0.7, 0.8, 0.5, '#ffe8c0', 0); },
      move(o, s) { perch(o, s, (s.calm ? -9 : -9 + Math.sin(s.time * 0.07) * 5), 10.2 + (s.calm ? 0 : Math.sin(s.time * 0.35) * 0.6 + Math.sin(s.beat * Math.PI / 4) * 0.5 * s.party), 0.78); o.scale.x *= -1; o.scale.y *= Math.max(0.01, s.party) * (s.calm ? 1 : 1 + 0.08 * Math.sin(s.beat * Math.PI / 2)); o.visible = s.party > 0.03; }
    }
  ],
  folk: ['cloudlet', 'pilot', 'kite'], tints: ['#a8c8f0', '#f0a898', '#a4d8b8', '#f8d888'],
  air: { kind: 'drift', colors: ['#f0e0f0', '#ffd8a8'], count: 90, size: 0.085 }, flyers: '#ccd6e4',
  boards: ['#8a6844', '#ad8258', '#ffc470'],
  stage(b) {
    for (const s of [-1, 1]) { b.box(s * 12.6, 0, -3, 0.7, 13.6, 0.7, PLANK); b.box(s * 12.6, 13.4, -3, 1, 0.5, 1, GOLD); for (let i = 0; i < 9; i++) b.soft(() => b.box(s * (12 - i * 0.72 - 0.6), 3.6 + i * 0.72, -3.2, 0.74, 9 - i * 0.86, 0.12, i % 2 ? SAIL : ROSE), 0.4); lamps(b, s * 12.6, 13, -2.78, 0, 11.4, -2.78, 11, 0.05, [HONEY, '#f0a070'], 1.4); }
    for (let i = 0; i < 11; i++) puff(b, (i - 5) * 2.7, -0.2 + Math.abs(i - 5) * 0.34, -4.6, 1.25); for (const s of [-1, 1]) { balloon(b, s * 7.6, 4.2, -4.4, 1.25, s > 0 ? BLUE : GOLD, CREAM); b.box(s * 11.5, 5, -2.9, 2.4, 0.16, 0.16, PLANK); lantern(b, s * 10.4, 5, -2.9, 1, 0.1, '#ffc470', '#f09a60', 7); }
    for (const s of [-1, 1]) b.box(s * 0.6, 11.6, -4.2, 0.06, 1.6, 0.06, CREAM); picture(b, 0, 7.4, -4.2, 0.62, ['....##....', '...####...', '.########.', '##########', '.########.', '...####...', '....##....'], { '#': GOLD }, 0.1, 0.3); // the pier's compass star
    b.box(0, 13, -3, 25, 0.4, 0.4, PLANK); b.box(0, 13, -3.7, 1.6, 0.24, 1.4, PLANK); for (let i = 0; i < 13; i++) b.soft(() => b.box((i - 6) * 1.9, 12.2, -3, 0.9, 0.8, 0.08, [ROSE, GOLD, BLUE][i % 3]), 0.5);
  }
};
