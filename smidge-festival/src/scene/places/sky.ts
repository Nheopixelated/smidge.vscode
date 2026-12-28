// The village above the clouds: a wooden way along high meadows, houses on rock terraces, windmills, and an airship shaped like a whale that sails past.
import { cloudy, hash, type Builder } from './build';
import { barrel, bridge, bush, crate, CREAM, fence, flower, HONEY, house, lamps, lantern, picture, pine, scatter, tree, tuft } from './kit';
import { perch, type Place } from './place';

const PUFF = ['#7f7cb4', '#9a92c8', '#bcaed8'] as const, GRASS = ['#4a7a80', '#5f9488', '#86b494'] as const, EARTH = ['#6a5070', '#7e6080'], PLANK = '#a07f78', SAIL = '#dcc4b8', ROSE = '#c0748c', BLUE = '#6488b8', GOLD = '#d8ac68', LEAF = ['#3f7078', '#5a9088', '#8ab898'] as const;
const puff = (b: Builder, x: number, y: number, z: number, s: number) => { b.box(x, y, z, 3 * s, 0.7 * s, 1.8 * s, PUFF[0]); b.box(x - 0.3 * s, y + 0.5 * s, z, 2 * s, 0.7 * s, 1.5 * s, PUFF[1]); b.box(x + 0.9 * s, y + 0.3 * s, z + 0.3 * s, 1.3 * s, 0.7 * s, 1.3 * s, PUFF[1]); b.box(x - 0.2 * s, y + 1.1 * s, z, 1.1 * s, 0.4 * s, 1 * s, PUFF[2]); };
// Rock that rises out of the clouds, in steps, with grass on top. Whatever stands up there stands on this
const crag = (b: Builder, x: number, z: number, w: number, d: number, h: number, top: () => void = () => undefined, rock: readonly string[] = EARTH) => {
  const n = Math.max(2, Math.round(h / 1.3));
  for (let i = 0; i < n; i++) { const wide = 1.4 - (0.38 * i) / (n - 1), off = i ? (b.random() - 0.5) * 0.5 : 0; b.box(x + off, i ? (i * h) / n : -0.5, z, w * wide, h / n + (i ? 0.02 : 0.52), d * wide, rock[i % 2], 0.92 + b.random() * 0.16); if (i && i < n - 1 && i % 2) b.box(x + off - w * wide * 0.36, ((i + 1) * h) / n, z + d * wide * 0.3, w * 0.34, 0.16, d * 0.4, GRASS[1]); }
  b.box(x, h, z, w * 1.04, 0.36, d * 1.04, GRASS[0]); b.box(x, h + 0.3, z, w, 0.14, d, GRASS[1]); b.box(x - w * 0.08, h + 0.42, z, w * 0.62, 0.08, d * 0.6, GRASS[2]); b.at(x, h + 0.44, z, top);
};
// Water that falls down a rock into a pool. It looks at the road
const falls = (b: Builder, x: number, z: number, w: number, h: number) => { for (let k = 0; k < 9; k++) b.box(x - k * 0.05, (h * (8 - k)) / 9, z, 0.5, h / 9 + 0.02, w * (0.8 + (k % 3) * 0.08), k % 2 ? '#8ab4d0' : '#a4c8dc'); b.box(x - 0.9, 0, z, 1.6, 0.16, w * 1.5, '#7fa8c8'); b.box(x - 0.7, 0.1, z, 0.9, 0.3, w * 1.1, '#c8dcec'); };
const mill = (b: Builder, x: number, z: number, s: number, turn: number) => b.at(x, 0, z, () => { for (let i = 0; i < 5; i++) b.box(0, i * 1.1, 0, 2.6 - i * 0.26, 1.12, 2.6 - i * 0.26, i % 2 ? SAIL : '#c8aca8'); b.box(0, 5.4, 0, 2.2, 0.5, 2.2, ROSE); b.box(0, 5.9, 0, 1.5, 0.5, 1.5, '#a86078'); b.glow(0.3, 1.4, 1.26, 0.6, 0.8, 0.1, HONEY, 0.1); b.glow(-0.2, 3.4, 1.04, 0.5, 0.6, 0.1, HONEY, 0.4); b.box(0, 4.6, 1.3, 0.5, 0.5, 0.8, PLANK); for (let k = 0; k < 4; k++) { const a = turn + k * Math.PI / 2; for (let r = 1; r < 6; r++) { b.box(Math.cos(a) * r * 0.66, 4.7 + Math.sin(a) * r * 0.66, 1.7, 0.5, 0.5, 0.1, PLANK); if (r > 1) b.box(Math.cos(a) * r * 0.66 - Math.sin(a) * 0.5, 4.7 + Math.sin(a) * r * 0.66 + Math.cos(a) * 0.5, 1.66, 0.66, 0.66, 0.06, SAIL); } } b.light(0, 1.6, 2.2, 4.5, HONEY, 0.7); }, -0.6, s);
const balloon = (b: Builder, x: number, y: number, z: number, s: number, one: string, two: string) => { for (let i = 0; i < 8; i++) { const w = [1.2, 2, 2.7, 3.1, 3.2, 2.9, 2.2, 1.2][i] * s; b.box(x, y + (1.6 + i * 0.48) * s, z, w, 0.5 * s, w * 0.72, i % 2 ? one : two); b.box(x, y + (1.6 + i * 0.48) * s, z, w * 0.72, 0.5 * s, w, i % 2 ? one : two); } for (const t of [-0.4, 0.4]) b.box(x + t * s, y + 0.7 * s, z + 0.3 * s, 0.06 * s, 1 * s, 0.06 * s, PLANK); b.box(x, y, z, 1.1 * s, 0.8 * s, 1 * s, PLANK); b.box(x, y + 0.7 * s, z, 1.2 * s, 0.14 * s, 1.1 * s, CREAM); b.glow(x, y + 1.1 * s, z, 0.36 * s, 0.4 * s, 0.36 * s, HONEY, 0.1); };
const lampPost = (b: Builder, x: number, z: number, when: number) => { b.box(x, 0, z, 0.2, 2.9, 0.2, PLANK); b.box(x - 0.36, 2.7, z, 0.9, 0.12, 0.14, PLANK); lantern(b, x - 0.7, 2.7, z, 0.46, when, '#ffc470', '#f09a60', 5.2); b.soft(() => b.box(x + 0.3, 2.3, z, 0.7, 0.4, 0.05, ROSE)); };
const cottage = (b: Builder, x: number, z: number, i: number, s = 1, front = i % 2 === 1) => b.at(x, 0, z, () => house(b, 0, 0, { w: 4, d: 4.2, h: 4, wall: [SAIL, '#a8a0c8', '#c8a8a8'][i % 3], trim: '#7a607c', roof: [ROSE, BLUE, GOLD][i % 3], tip: ['#d08a9c', '#7c9cc8', '#e0bc80'][i % 3], door: '#8a5f58', chimney: true, front, lit: 0.8 }), 0, s);
const verge = (b: Builder) => scatter(b, 15, 0.7, 2.7, (x, z, i) => (i % 4 === 0 ? puff(b, x, -0.1, z, 0.3 + b.random() * 0.15) : i % 4 === 2 ? flower(b, x, z, 1.1, GRASS[0], [ROSE, GOLD, BLUE][i % 3], CREAM) : tuft(b, x, z, 1.1, GRASS[1], GRASS[2])));
const edge = (b: Builder) => { verge(b); scatter(b, 8, 7.4, 11, (x, z, i) => (i % 2 ? puff(b, x, -0.2, z, 0.7 + b.random() * 0.4) : bush(b, x, z, 1, LEAF[0], LEAF[1], ROSE))); };
// Balloons are tied down with four ropes
const moored = (b: Builder, x: number, y: number, z: number, s: number, one: string, two: string) => { balloon(b, x, y, z, s, one, two); if (y < 0.05) return; for (const t of [-0.44, 0.44]) { b.box(x + t * s, 0, z + 0.36 * s, 0.07, y + 0.1, 0.07, CREAM); b.box(x + t * s, 0, z + 0.36 * s, 0.3, 0.24, 0.3, EARTH[0]); } };
const far = (b: Builder, i: number) => {
  crag(b, 24, -8, 8, 9, 4.4 + (i % 3) * 1.4, () => { cottage(b, 0.8, -1.4, i + 2, 1); tree(b, -2.4, 1.8, 0.9, LEAF, '#6a5068'); }); crag(b, 29, -20, 9, 8, 8.4 - (i % 2) * 2, () => { if (i % 2) mill(b, 0, 0, 1, i * 0.4); else { pine(b, -2, 0, 1.4, LEAF); pine(b, 1.6, -0.6, 1.8, LEAF); } });
  puff(b, 17.6, 0, -13, 1.6); puff(b, 19, 0, -1.6, 1.8); puff(b, 21, 0, -20, 2.2); puff(b, 33, 0, -8, 4);
};
const behind = (b: Builder, i: number) => { if (i % 2) mill(b, 13.4, -6, 1.2, i * 0.3); else cottage(b, 13.2, -6, i, 1.15); cottage(b, 14, -18, i + 1, 1.3); tree(b, 11.4, -12, 1.4, LEAF, '#6a5068'); if (i % 3 === 0) moored(b, 18.6, 3.4, -13, 1.1, [ROSE, BLUE, GOLD][(i / 3) % 3], CREAM); far(b, i); };

const steps = (b: Builder, x: number, z: number, h: number, n: number) => { for (let i = 0; i < n; i++) b.box(x + i * 0.5, 0, z, 0.52, ((i + 1) * h) / n, 1.8, i % 2 ? '#8a7a96' : '#9a8aa4'); };
// Fields on terraces, each with a wall of stones, and the farmer's house on top
const terraces = (b: Builder) => {
  verge(b); far(b, 0);
  for (let t = 0; t < 3; t++) { const x = 6.4 + t * 2.9, h = 0.8 + t * 1.05; b.box(x + 4, 0, -12, 10.4 - t * 0.2, h, 22.6, EARTH[t % 2]); b.box(x - 1.25, 0, -12, 0.3, h + 0.12, 22.7, '#8f7f9a'); b.box(x + 4, h, -12, 10, 0.12, 22.4, GRASS[0]); for (let i = 0; i < 10; i++) if (Math.abs(i - 4.5) > 1) { const z = -2 - i * 2.2; b.soft(() => { b.box(x + 0.3, h + 0.1, z, 1.7, 0.5, 0.6, LEAF[1]); b.box(x + 0.2, h + 0.56, z, 1.1, 0.2, 0.4, [ROSE, GOLD, LEAF[2]][t]); }, 0.4); } }
  steps(b, 3.4, -12, 0.92, 4); steps(b, 6.6, -12, 1.98, 4); steps(b, 9.5, -12, 3.02, 4); b.at(0, 3, 0, () => { cottage(b, 15.8, -7, 0, 1.1); mill(b, 15.8, -18, 0.9, 0.7); }); lampPost(b, 2.9, -8, 0.1); lampPost(b, 2.9, -16, 0.2);
};
// A cliff close to the road, with water that falls into a pool, and a bridge over what flows out
const cliff = (b: Builder) => {
  verge(b); far(b, 1); crag(b, 13, -12, 7, 13, 6.6, () => { cottage(b, 1, 2.6, 2, 1); pine(b, 0.6, -4, 1.5, LEAF); pine(b, 2.4, -5.4, 1.1, LEAF); }); falls(b, 7.9, -13.4, 2.6, 6.9); b.box(5, 0, -13.4, 4.4, 0.12, 3, '#7fa8c8'); b.box(3.4, 0, -13.4, 2.2, 0.1, 1.8, '#7fa8c8'); bridge(b, 4.6, -13.4, 1.9, PLANK, SAIL, 4.4);
  tree(b, 5.4, -5, 1.2, LEAF, '#6a5068'); tree(b, 5.8, -20.4, 1.3, LEAF, '#6a5068'); lampPost(b, 2.9, -8.4, 0.1); lampPost(b, 2.9, -18.6, 0.2); bush(b, 7, -8, 1, LEAF[0], LEAF[1], ROSE); bush(b, 7.4, -18, 1, LEAF[0], LEAF[1], ROSE);
};
// Where the balloons come in: a landing stage, a tower with a light, and boxes to load
const harbour = (b: Builder) => {
  verge(b); far(b, 2); b.box(8.4, 0.5, -9.4, 7.6, 0.24, 12, PLANK); for (let i = 0; i < 12; i++) b.box(8.4, 0.74, -3.9 - i, 7.6, 0.03, 0.9, PLANK, i % 2 ? 0.9 : 1.08); for (const x of [4.9, 8.4, 11.9]) for (const z of [-4, -9.4, -14.8]) b.box(x, 0, z, 0.36, 1.2, 0.36, '#7a607c'); b.box(4.3, 0, -9.4, 0.7, 0.36, 2.2, PLANK);
  b.at(0, 0.74, 0, () => { balloon(b, 7.6, 0, -6.4, 1.25, ROSE, CREAM); balloon(b, 10, 0, -12.4, 1.1, BLUE, GOLD); crate(b, 5.6, -11.4, 0.9, 0, PLANK, SAIL); crate(b, 5.6, -12.4, 0.9, 0, PLANK, SAIL); crate(b, 5.6, -11.9, 0.7, 0.9, PLANK, SAIL); barrel(b, 6.8, -13.8, 0.8, PLANK); });
  for (let i = 0; i < 6; i++) b.box(7.4, i * 1.2, -19.6, 3 - i * 0.22, 1.22, 3 - i * 0.22, i % 2 ? SAIL : ROSE); b.box(7.4, 7.2, -19.6, 2.7, 0.24, 2.7, '#7a607c'); b.glow(7.4, 7.44, -19.6, 1.3, 1.2, 1.3, '#ffe0a0', 0.02); b.box(7.4, 8.64, -19.6, 1.9, 0.4, 1.9, BLUE); b.box(7.4, 9.04, -19.6, 1, 0.5, 1, BLUE); b.light(7, 7.6, -18.6, 6, HONEY, 0.8); cottage(b, 14.4, -19, 1, 1.1); lampPost(b, 2.9, -16.4, 0.1);
};
// The village square: houses around a well, all on the same ground
const village = (b: Builder) => {
  verge(b); far(b, 3); for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) b.box(4.6 + i * 1.5, 0, -7.8 - k * 1.5, 1.4, 0.08, 1.4, (i + k) % 2 ? '#8a7a96' : '#9a8aa4');
  cottage(b, 8.4, -3.6, 0, 1.05, true); cottage(b, 13.4, -9, 1, 1.15, false); cottage(b, 13.4, -15, 2, 1.1, false); cottage(b, 8.6, -20.6, 4, 1.05, true);
  b.box(7.4, 0, -11.8, 2, 0.8, 2, '#9a8aa4'); b.box(7.4, 0.8, -11.8, 2.2, 0.14, 2.2, SAIL); b.box(7.4, 0.86, -11.8, 1.4, 0.1, 1.4, '#5a7aa8'); for (const s of [-1, 1]) b.box(7.4, 0.8, -11.8 + s * 0.9, 0.18, 1.7, 0.18, PLANK); b.box(7.4, 2.4, -11.8, 1.9, 0.2, 2.6, ROSE); b.box(7.4, 2.6, -11.8, 1.1, 0.3, 2.5, ROSE); lampPost(b, 3.4, -7.6, 0.08); lampPost(b, 3.4, -16.4, 0.16); lamps(b, 3.4, 2.9, -7.6, 3.4, 2.9, -16.4, 9, 0.2, [HONEY, '#f0a070']);
};

export const sky: Place = {
  id: 'sky',
  sky(p) {
    p.bands(['#1a1c4a', '#23265a', '#30316a', '#403e7a', '#564c88', '#705a92', '#906c98', '#b4809a', '#d49a9a', '#ecb89c']);
    p.stars(170, 80, '#7a7ab8', '#f0e8ff', 21);
    p.disc('#f0d0a0', 150, 100, 9); p.disc('#e0b08a', 150, 100, 9, 2); p.r('#c49ab0', 132, 101, 36, 1); p.r('#e8c4a8', 134, 100, 32, 0.5); // a moon with a ring
    for (const [x, y, w, h] of [[40, 94, 60, 3], [104, 101, 40, 2], [190, 92, 70, 3], [250, 100, 60, 3], [14, 104, 50, 3], [150, 108, 70, 3]] as const) { p.cloud('#a884a8', x, y + 1, w, h); p.cloud('#c89cac', x + 2, y, w * 0.8, h * 0.7); }
    p.ridge('#a88cb4', 112, 20, 3, true); p.ridge('#8f7cac', 117, 13, 6, true);
    for (let i = 0; i < 24; i++) p.cloud(i % 2 ? '#8a78ae' : '#a08cba', i * 14 - 8, 113 + hash(i, 3) * 4, 26, 4);
  },
  clouds: ['#b894b0', '#d8b0b4'],
  haze: '#8c78ac', above: '#b8b4ec', below: '#70588c', sun: '#ffdcc0', from: [-0.3, 0.8, 0.55], floor: '#7a72ac', lamp: '#ffb890',
  ground(u, v) { // grass near the pier, then nothing but clouds
    const n = cloudy(u, v, 5, 3), shore = 17 + cloudy(u, v, 8, 7) * 6, fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)), c = cloudy(u, v, 3, 5) * 0.6 + cloudy(u, v, 7, 2) * 0.4;
    if (u < shore) { if (u > shore - 0.5) return '#5a5078'; if (n < 0.34 && u > 1) return c > 0.5 ? '#9288c0' : '#8078b0'; return Math.abs(u - 3.6) < 0.55 ? (v % 1.1 < 0.8 ? '#a08a94' : '#5a8a84') : fine > 0.88 ? '#84b494' : n > 0.6 ? '#5f9488' : '#50847f'; }
    return c > 0.62 ? '#b4a8d8' : c > 0.52 ? '#a096ca' : c > 0.42 ? '#8c84bc' : '#7a74ae';
  },
  path(u, v) { const row = Math.floor(v / 0.8), k = hash(row, 5); return v % 0.8 < 0.12 ? '#5a4664' : hash(Math.floor(u / 0.32), row) > 0.93 ? '#6a5068' : k > 0.6 ? '#9a7c80' : k > 0.3 ? '#8e7078' : '#836872'; },
  surface: 5,
  curb(b) { b.box(0.2, 0, -12, 0.4, 0.2, 24, '#836872'); for (let i = 3; i < 10; i++) { b.box(0.24, 0, -i * 2 - 1, 0.26, 0.72, 0.26, PLANK); // open where two stretches meet: in the menus Smidge stands there
     b.box(0.24, 0.72, -i * 2 - 1, 0.34, 0.1, 0.34, CREAM); if (i < 9) b.box(0.24, 0.42, -i * 2 - 2, 0.08, 0.1, 1.8, SAIL); if (i % 3 === 0) { b.glow(0.24, 0.82, -i * 2 - 1, 0.24, 0.24, 0.24, HONEY, 0.1 + i * 0.05); b.light(0.24, 1, -i * 2 - 1, 2.4, HONEY, 0.55); } } },
  stretches: [
    (b) => { edge(b); behind(b, 0); mill(b, 5.8, -6.4, 0.85, 0.4); lampPost(b, 2.9, -11.8, 0.1); moored(b, 5.6, 0, -17.6, 1, ROSE, CREAM); crate(b, 3.8, -20, 0.8, 0, PLANK, SAIL); crate(b, 4.6, -20.4, 0.6, 0, PLANK, SAIL); fence(b, 7.8, -22, -13, PLANK); },
    (b) => { edge(b); behind(b, 1); b.at(5.4, 0, -6.6, () => { b.box(0, 0, 0, 3.6, 0.9, 1.6, PLANK); b.box(0, 0.7, 0, 4, 0.3, 1.9, '#8a6a70'); b.box(2.1, 0.5, 0, 0.8, 0.7, 1.2, PLANK); b.box(0, 1, 0, 0.2, 3.6, 0.2, '#8a6a70'); b.soft(() => { b.box(0.75, 1.6, 0, 1.4, 2.4, 0.08, SAIL); b.box(-0.6, 2, 0, 0.9, 1.7, 0.08, ROSE); b.box(0.4, 4.4, 0, 0.7, 0.36, 0.06, GOLD); }, 0.6); lantern(b, -1.7, 2, 0.6, 0.36, 0.1); b.box(-1.7, 0.9, 0.6, 0.1, 1.1, 0.1, PLANK); }, -0.6); lampPost(b, 2.9, -12.4, 0.2); tree(b, 6, -17.4, 1.3, LEAF, '#6a5068'); b.box(4.3, 0.42, -17, 0.6, 0.12, 2, PLANK); for (const z of [-16.2, -17.8]) b.box(4.3, 0, z, 0.5, 0.42, 0.14, PLANK); },
    (b) => { edge(b); behind(b, 2); moored(b, 5.8, 1.2, -6, 1.1, BLUE, CREAM); lampPost(b, 2.9, -11, 0.15); b.at(5.6, 0, -17.6, () => { for (let i = 0; i < 5; i++) { b.box(0, i * 0.9, 0, 0.24, 0.9, 0.24, PLANK); } for (const [y, t, c] of [[3.6, 0.5, ROSE], [2.9, -0.4, BLUE], [2.2, 0.4, GOLD]] as const) { b.box(t, y, 0.16, 1.7, 0.5, 0.1, c); b.box(t + Math.sign(t) * 1, y + 0.1, 0.16, 0.4, 0.3, 0.1, c); } b.glow(0, 4.6, 0, 0.5, 0.5, 0.5, HONEY, 0.05); b.light(0, 4, 0.6, 5.4, HONEY, 0.8); }, -0.5); barrel(b, 4, -20.6, 0.9, PLANK); },
    (b) => { edge(b); behind(b, 3); b.at(5.4, 0, -6.4, () => { b.box(0, 0, 0, 4.4, 0.3, 3.4, PLANK); for (const [x, z] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) b.box(x, 0.3, z, 0.18, 2.6, 0.18, PLANK); for (let i = 0; i < 9; i++) b.box((i - 4) * 0.55, 2.9, 0, 0.55, 0.18, 4, i % 2 ? SAIL : BLUE); b.box(-0.8, 0.3, 0, 0.9, 0.8, 0.9, SAIL); b.box(1, 0.3, 0.3, 0.5, 0.5, 0.5, ROSE); b.box(1, 0.3, -0.7, 0.5, 0.5, 0.5, ROSE); lantern(b, 0, 2.8, 0.8, 0.5, 0.05); lantern(b, 1.8, 2.8, 1.8, 0.34, 0.3); }, -0.5); lampPost(b, 2.9, -11.4, 0.25); mill(b, 6, -18, 0.8, 0.9); },
    (b) => { edge(b); behind(b, 4); tree(b, 5.6, -5.4, 1.2, LEAF, '#6a5068'); tree(b, 7.4, -8, 1, LEAF, '#6a5068'); lamps(b, 3, 2.9, -4, 3, 2.9, -11, 8, 0.2, [HONEY, '#f0a070']); b.box(3, 0, -4, 0.16, 3, 0.16, PLANK); b.box(3, 0, -11, 0.16, 3, 0.16, PLANK); moored(b, 5.6, 0, -17.4, 1, GOLD, ROSE); lampPost(b, 2.9, -20.6, 0.2); },
    (b) => { edge(b); behind(b, 5); b.at(5.6, 0, -7, () => { b.box(0, 0, 0, 2.6, 3.4, 2.6, SAIL); b.box(0, 3.4, 0, 3.2, 0.3, 3.2, '#7a607c'); b.box(0, 3.7, 0, 1.6, 1, 1.6, SAIL); b.box(0, 4.7, 0, 2, 0.3, 2, BLUE); b.box(0, 5, 0, 1.2, 0.5, 1.2, BLUE); b.box(0, 5.5, 0, 0.12, 1, 0.12, PLANK); b.glow(0, 3.9, 0.86, 0.9, 0.6, 0.1, HONEY, 0.05); b.box(0, 1.4, 1.36, 1.5, 1.5, 0.1, '#f0e4d8'); b.box(0, 2.1, 1.44, 0.1, 0.6, 0.06, '#5a4664'); b.box(0.2, 2.1, 1.44, 0.4, 0.1, 0.06, '#5a4664'); b.light(0, 3, 2, 5, HONEY, 0.7); }, -0.7); lampPost(b, 2.9, -12, 0.1); puff(b, 5.6, 0.2, -17, 1); puff(b, 7, 0, -20, 1.3); barrel(b, 4, -14.6, 0.8, PLANK); }, // the pier's clock
    terraces, cliff, harbour, village
  ],
  skyline(b) {
    // Mountains with snow on them. On every other one a village stands on a terrace, halfway up
    const rock = ['#7a6690', '#8874a0'], snow = ['#b8a8cc', '#d4c8dc'];
    for (let i = 0; i < 18; i++) {
      const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (17 + n * 8.4 + b.random() * 2.4), z = -92 - b.random() * 7, h = 12 + b.random() * 7 + Math.min(n, 3) * 1.6, w = 13 + b.random() * 3, steps = 9;
      for (let k = 0; k < steps; k++) { const t = 1 - k / steps; b.box(x + (b.random() - 0.5) * 0.9, k ? (k * h) / steps : -1, z, w * (0.16 + 0.84 * t), h / steps + (k ? 0.02 : 1.02), 9 * (0.2 + 0.8 * t), k > steps - 4 ? snow[k % 2] : rock[k % 2], 0.94 + b.random() * 0.12); }
      if (i % 3 < 2) crag(b, x - s * 2, -83.6, 7.4, 4, 3 + (i % 4) * 1.3, () => { if (i % 3) { mill(b, 0, 0, 0.95, i); pine(b, 2.8, 0, 0.9, LEAF); } else { cottage(b, -1.7, 0, i, 0.86, true); cottage(b, 2.2, -0.3, i + 1, 0.7, false); } }, rock);
      else for (let k = 0; k < 3; k++) pine(b, x - 3 + k * 3, -82 - (k % 2), 1.7 + b.random() * 0.8, LEAF);
    }
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; puff(b, s * (5 + (i >> 1) * 6.4 + b.random() * 2), -0.8, -78 - b.random() * 3, 2 + b.random() * 1.6); }
  },
  actors: [
    { // the whale: patched cloth over a wooden frame, with a long cabin below
      build(b) {
        for (let i = 0; i < 16; i++) { const t = i / 15, w = 1.6, h = 2 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) * 6.4 * (t > 0.8 ? 1 - (t - 0.8) * 1.4 : 1); b.box(11 - t * 24, -h / 2, 0, w + 0.05, h, h * 0.86, i % 4 === 1 ? '#6a80c0' : '#566cae'); b.box(11 - t * 24, -h / 2 - 0.05, 0.1, w + 0.05, h * 0.32, h * 0.88, '#d8cce0'); if (i % 3 === 0) b.box(11 - t * 24, h / 2, 0, 0.5, 0.5, 1.6, GOLD); }
        b.box(-13.4, -2, 0, 1, 1.8, 6, '#d8cce0'); b.box(-8.6, 0.5, 3.4, 0.9, 1.1, 0.5, '#2c2a48'); b.box(-8.8, 1, 3.6, 0.4, 0.4, 0.4, '#f0f0ff'); b.box(-9.4, -0.9, 3.3, 2.4, 0.24, 0.6, '#2c2a48'); b.box(-7, -0.6, 3.5, 1, 0.5, 0.3, ROSE);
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
  folk: ['cloudlet', 'pilot', 'kite'], tints: ['#c8c4f0', '#f0c0c8', '#b8dce0', '#f0d8a8'],
  air: { kind: 'drift', colors: ['#f0e0f0', '#ffd8a8'], count: 90, size: 0.085 }, flyers: '#e0d0e8',
  boards: ['#836872', '#a07f78', '#ffc470'],
  stage(b) {
    for (const s of [-1, 1]) { b.box(s * 12.6, 0, -3, 0.7, 13.6, 0.7, PLANK); b.box(s * 12.6, 13.4, -3, 1, 0.5, 1, GOLD); for (let i = 0; i < 9; i++) b.soft(() => b.box(s * (12 - i * 0.72 - 0.6), 3.6 + i * 0.72, -3.2, 0.74, 9 - i * 0.86, 0.12, i % 2 ? SAIL : ROSE), 0.4); lamps(b, s * 12.6, 13, -2.78, 0, 11.4, -2.78, 11, 0.05, [HONEY, '#f0a070'], 1.4); }
    for (let i = 0; i < 11; i++) puff(b, (i - 5) * 2.7, -0.2 + Math.abs(i - 5) * 0.34, -4.6, 1.25); for (const s of [-1, 1]) { balloon(b, s * 7.6, 4.2, -4.4, 1.25, s > 0 ? BLUE : GOLD, CREAM); b.box(s * 11.5, 5, -2.9, 2.4, 0.16, 0.16, PLANK); lantern(b, s * 10.4, 5, -2.9, 1, 0.1, '#ffc470', '#f09a60', 7); }
    for (const s of [-1, 1]) b.box(s * 0.6, 11.6, -4.2, 0.06, 1.6, 0.06, CREAM); picture(b, 0, 7.4, -4.2, 0.62, ['....##....', '...####...', '.########.', '##########', '.########.', '...####...', '....##....'], { '#': GOLD }, 0.1, 0.3); // the pier's compass star
    b.box(0, 13, -3, 25, 0.4, 0.4, PLANK); b.box(0, 13, -3.7, 1.6, 0.24, 1.4, PLANK); for (let i = 0; i < 13; i++) b.soft(() => b.box((i - 6) * 1.9, 12.2, -3, 0.9, 0.8, 0.08, [ROSE, GOLD, BLUE][i % 3]), 0.5);
  }
};
