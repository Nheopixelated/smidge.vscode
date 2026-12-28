// The dragon's castle: old stone over rivers of lava. The dragon sleeps around the keep and opens one eye when it gets loud.
import { cloudy, hash, type Builder } from './build';
import { barrel, bridge, bush, canal, crate, hill, HONEY, roofing, scatter, stone } from './kit';
import { perch, tower, type Place } from './place';

const ROCK = ['#4a3e5e', '#5a4c70', '#6c5c82'], LAVA = '#e0693a', HOT = '#ff9a4a', IRON = '#3a3448', RED = '#8f3f52', GOLD = '#d0a050', BONE = '#c8b8a8', FIRE = '#ff8a3f';
const wall = (b: Builder, x: number, z: number, w: number, h: number, d: number, i = 0) => { b.box(x, 0, z, w, h, d, ROCK[i % 2]); for (let k = 0; k < (w + d) * h * 0.35; k++) { const front = b.random() < w / (w + d), y = b.random() * (h - 0.6), a = b.random() - 0.5; if (front) b.box(x + a * (w - 0.8), y, z + d / 2, 0.8, 0.4, 0.08, ROCK[1 + (k % 2)]); else b.box(x - w / 2, y, z + a * (d - 0.8), 0.08, 0.4, 0.8, ROCK[1 + (k % 2)]); } const n = Math.floor(w / 1.1), m = Math.floor(d / 1.1); for (let k = 0; k < n; k++) if (k % 2 === 0) b.box(x + (k - (n - 1) / 2) * 1.1, h, z + d / 2 - 0.25, 0.9, 0.6, 0.5, ROCK[1]); for (let k = 0; k < m; k++) if (k % 2 === 0) b.box(x - w / 2 + 0.25, h, z + (k - (m - 1) / 2) * 1.1, 0.5, 0.6, 0.9, ROCK[1]); };
const slit = (b: Builder, x: number, y: number, z: number, front: boolean, when: number) => { b.box(x, y - 0.12, z, front ? 0.7 : 0.1, 1.2, front ? 0.1 : 0.7, IRON); b.glow(x - (front ? 0 : 0.05), y, z + (front ? 0.05 : 0), front ? 0.36 : 0.1, 0.9, front ? 0.1 : 0.36, HOT, when); };
// A pointed roof that grows out of the top of a tower
const cone = (b: Builder, x: number, y: number, z: number, w: number, h: number, one = RED, two = '#7a3a50') => { const n = 8; for (let k = 0; k < n; k++) b.box(x, y + (k * h) / n, z, w * (1 - k / n), h / n + 0.02, w * (1 - k / n), k % 2 ? two : one); };
const keep = (b: Builder, x: number, z: number, w: number, h: number, i: number) => { wall(b, x, z, w, h, w, i); for (let k = 0; k < Math.floor(h / 2.4); k++) { slit(b, x + (k % 2 ? 0.7 : -0.7), 1.6 + k * 2.2, z + w / 2, true, b.random() * 0.8); slit(b, x - w / 2, 1.6 + k * 2.2, z + (k % 2 ? 0.8 : -0.6), false, b.random() * 0.8); } if (i % 2) { b.box(x, h, z, w + 0.7, 0.4, w + 0.7, ROCK[2]); cone(b, x, h + 0.4, z, w + 0.4, w * 0.95); b.box(x, h + w * 0.95 + 0.2, z, 0.12, 1.6, 0.12, IRON); b.soft(() => b.box(x + 0.5, h + w * 0.95 + 1.2, z, 0.9, 0.5, 0.06, GOLD)); } };
const brazier = (b: Builder, x: number, z: number, s = 1, when = 0.02) => { b.box(x, 0, z, 0.9 * s, 0.24 * s, 0.9 * s, ROCK[1]); b.box(x, 0.2 * s, z, 0.24 * s, 1.1 * s, 0.24 * s, IRON); b.box(x, 1.2 * s, z, 0.9 * s, 0.3 * s, 0.9 * s, IRON); b.box(x, 1.5 * s, z, 1.1 * s, 0.14 * s, 1.1 * s, GOLD); b.glow(x, 1.6 * s, z, 0.7 * s, 0.34 * s, 0.7 * s, FIRE, when); b.glow(x, 1.94 * s, z, 0.44 * s, 0.34 * s, 0.44 * s, '#ffb450', when + 0.1); b.glow(x, 2.26 * s, z, 0.2 * s, 0.3 * s, 0.2 * s, '#ffd890', when + 0.25); b.light(x, 2 * s, z, 5.6 * s, FIRE, 0.95); };
const banner = (b: Builder, x: number, y: number, z: number, h: number, c = RED) => { b.box(x, y, z, 1.7, 0.14, 0.14, GOLD); b.soft(() => { b.box(x, y - h, z, 1.4, h, 0.08, c); b.box(x, y - h, z + 0.05, 0.4, h, 0.05, GOLD); b.box(x - 0.45, y - h - 0.4, z, 0.5, 0.42, 0.08, c); b.box(x + 0.45, y - h - 0.4, z, 0.5, 0.42, 0.08, c); }, 0.4); };
const spikes = (b: Builder, x: number, z: number, s: number) => { for (const [dx, dz, h] of [[0, 0, 2.6], [0.8, 0.3, 1.7], [-0.7, 0.4, 1.3], [0.3, -0.8, 1.9]]) for (let k = 0; k < 4; k++) b.box(x + dx * s, (h * k * s) / 4, z + dz * s, (0.8 - k * 0.18) * s, (h * s) / 4 + 0.02, (0.8 - k * 0.18) * s, ['#4c3c66', '#5f4c7e', '#76609a', '#9a80bc'][k]); };
const pool = (b: Builder, x: number, z: number, w: number, d: number) => { b.box(x, 0, z, w + 0.8, 0.12, d + 0.7, IRON); b.glow(x, 0.05, z, w, 0.12, d, LAVA, 0, 0.85); b.glow(x + 0.2, 0.08, z - 0.1, w * 0.6, 0.12, d * 0.56, HOT, 0.2, 0.9); for (let i = 0; i < 9; i++) { const a = i * 0.7; stone(b, x + Math.cos(a) * (w / 2 + 0.3), z + Math.sin(a) * (d / 2 + 0.3), 0.6 + hash(i, 1) * 0.4, ROCK[0], ROCK[1]); } b.light(x, 0.8, z, 5.8, '#ff7a3a', 0.95); };
const cage = (b: Builder, x: number, z: number) => { b.box(x, 0, z, 2, 0.24, 2, IRON); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { b.box(x - 1 + i * 0.4, 0.2, z + s, 0.1, 2.2, 0.1, '#6a6078'); b.box(x + s, 0.2, z - 1 + i * 0.4, 0.1, 2.2, 0.1, '#6a6078'); } b.box(x, 2.4, z, 2.3, 0.24, 2.3, IRON); b.box(x, 2.6, z, 1.2, 0.3, 1.2, IRON); b.box(x - 0.2, 0.2, z, 0.9, 0.5, 0.8, GOLD); b.box(x + 0.4, 0.2, z + 0.4, 0.5, 0.36, 0.5, '#e8c070'); b.glow(x - 0.2, 0.7, z, 0.3, 0.3, 0.3, HONEY, 0.3); }; // somebody's treasure
const edge = (b: Builder) => { scatter(b, 13, 0.7, 2.6, (x, z, i) => (i % 4 === 0 ? spikes(b, x, z, 0.3) : i % 4 === 2 ? b.soft(() => { b.box(x, 0, z, 0.1, 0.6, 0.1, '#6a5a50'); b.box(x + 0.14, 0, z, 0.08, 0.4, 0.08, '#7a6a58'); }) : stone(b, x, z, 0.3 + b.random() * 0.35, ROCK[0], ROCK[2]))); scatter(b, 9, 7.5, 11.5, (x, z, i) => (i % 2 ? spikes(b, x, z, 0.8 + b.random() * 0.5) : bush(b, x, z, 0.9, '#4a3a44', '#6a4c4e'))); };
const behind = (b: Builder, i: number) => { keep(b, 13.4, -5.6, 4.4, 7 + (i % 3) * 1.6, i); wall(b, 14, -12, 1.6, 4.2, 9, 1); keep(b, 13.8, -18.4, 4, 9 - (i % 2) * 2, i + 1); for (const z of [-10, -14]) { b.box(13.1, 2.2, z, 0.3, 0.5, 0.3, IRON); b.glow(13, 2.7, z, 0.4, 0.5, 0.4, FIRE, 0.1 + b.random() * 0.4); b.light(12.4, 3, z, 5, FIRE, 0.8); } spikes(b, 18.6, -10, 2.6); keep(b, 21.6, -5, 5.6, 13, i + 1); keep(b, 21, -19, 5, 11 + (i % 2) * 3, i); spikes(b, 27, -12, 4.6); spikes(b, 30, -3, 5.4); spikes(b, 31, -20, 5); b.glow(26, 0.02, -12, 3.4, 0.2, 24, LAVA, 0, 0.8); };

const verge = (b: Builder) => scatter(b, 10, 0.7, 2.5, (x, z, i) => (i % 5 === 0 ? spikes(b, x, z, 0.3) : stone(b, x, z, 0.3 + b.random() * 0.35, ROCK[0], ROCK[2])));
const far = (b: Builder, i: number) => { keep(b, 21.6, -5, 5.6, 12, i + 1); keep(b, 21, -19, 5, 10 + (i % 2) * 3, i); wall(b, 21.4, -12, 2, 5, 9, 1); spikes(b, 30, -4, 5.4); spikes(b, 31, -20, 5); };
const paving = (b: Builder, x: number, z: number, n: number, wide: number) => { for (let i = 0; i < n; i++) b.box(x + i * 1.2, 0, z, 1.1, 0.1, wide, ROCK[1 + (i % 2)]); };
const facing = (b: Builder, x: number, y: number, z: number, h: number, c = RED) => b.at(x, y, z, () => banner(b, 0, 0, 0, h, c), -Math.PI / 2); // hangs on a wall and looks at the road
// The gatehouse: two towers, a wall between them, and an open portcullis
const gate = (b: Builder) => {
  verge(b); far(b, 1); keep(b, 9.4, -5, 4.6, 8, 1); keep(b, 9.4, -19, 4.6, 8, 1); wall(b, 9.4, -12, 2, 5.4, 9.6, 0); b.box(8.36, 0, -12, 0.16, 3.9, 4.2, ROCK[2]); b.box(8.28, 0, -12, 0.12, 3.5, 3.4, IRON); b.glow(8.22, 0.1, -12, 0.06, 2.4, 3, FIRE, 0.05, 0.45); for (let i = 0; i < 6; i++) b.box(8.14, 2, -13.4 + i * 0.56, 0.12, 1.5, 0.12, '#6a6078'); b.box(8.14, 2.5, -12, 0.12, 0.12, 3.4, '#6a6078');
  facing(b, 7, 6.6, -5, 3.4); facing(b, 7, 6.6, -19, 3.4); facing(b, 8.3, 5.2, -15.4, 2.2, '#6a4a86'); facing(b, 8.3, 5.2, -8.6, 2.2, '#6a4a86'); paving(b, 3.6, -12, 4, 3); brazier(b, 5.6, -9, 1, 0.02); brazier(b, 5.6, -15, 1, 0.1);
};
// The smithy: an open hall, a fire, an anvil, and shields on the wall
const smithy = (b: Builder) => {
  edge(b); far(b, 2); b.box(9, 0, -9, 6, 0.24, 10, ROCK[1]); b.box(11.4, 0.2, -9, 1.2, 4, 10, ROCK[0]); for (const z of [-4.4, -9, -13.6]) b.box(6.5, 0.2, z, 0.44, 4, 0.44, '#5a4048'); b.box(6.5, 4, -9, 0.5, 0.4, 10, '#5a4048'); for (const z of [-4.3, -13.7]) b.box(9, 0.2, z, 5, 4.1, 0.4, ROCK[1]); roofing(b, 9, 4.2, -9, 6, 10, RED, '#a04c60', ROCK[1], { front: true, steep: 0.9 });
  b.box(10.4, 0.2, -11.4, 1.8, 1.2, 2.2, ROCK[2]); b.glow(9.9, 1.4, -11.4, 1.1, 0.36, 1.6, FIRE, 0); b.glow(9.9, 1.76, -11.4, 0.6, 0.4, 0.9, '#ffc060', 0.05); b.box(10.8, 1.4, -11.4, 1, 6.4, 1.6, ROCK[0]); b.box(10.8, 7.8, -11.4, 1.4, 0.3, 2, ROCK[2]); b.light(8.4, 2, -11, 7, FIRE, 1);
  b.box(8, 0.24, -8, 0.8, 0.7, 0.8, '#5a4048'); b.box(8, 0.94, -8, 0.6, 0.3, 1.3, '#7a7488'); b.box(8, 1.24, -8, 0.7, 0.14, 1.7, '#8f89a0'); for (const [z, c] of [[-5.8, RED], [-7.4, '#5a6a9a'], [-9, GOLD]] as const) { b.box(10.74, 1.9, z, 0.14, 1.1, 0.9, c); b.box(10.66, 2.3, z, 0.1, 0.3, 0.3, BONE); } barrel(b, 5.6, -4.6, 0.9); barrel(b, 5.6, -5.6, 0.9);
  keep(b, 9.4, -20, 4, 6.6, 1); crate(b, 5, -16.6, 0.9); crate(b, 5, -17.6, 0.9); crate(b, 5, -17.1, 0.7, 0.9); brazier(b, 3.4, -13, 1, 0.1);
};
// An old hall without a roof: two rows of pillars, some of them broken, and an altar
const pillars = (b: Builder) => {
  verge(b); far(b, 3); b.box(8, 0, -12, 7.6, 0.16, 21, ROCK[0]); for (let i = 0; i < 9; i++) b.box(8, 0.14, -2.6 - i * 2.35, 2.4, 0.08, 2.1, i % 2 ? RED : '#7a3648');
  const tall = [[5, 5, 5, 2.2, 5, 5], [5, 1.4, 5, 5, 5, 3]]; [4.8, 11.2].forEach((x, r) => tall[r].forEach((h, i) => { const z = -2.6 - i * 3.75; b.box(x, 0.14, z, 1.3, 0.4, 1.3, ROCK[2]); b.box(x, 0.5, z, 0.9, h - 0.5, 0.9, ROCK[1]); b.box(x, 0.5, z, 0.64, h - 0.4, 1.02, ROCK[2]); if (h === 5) { b.box(x, h, z, 1.4, 0.4, 1.4, ROCK[2]); if (tall[r][i + 1] === 5) b.box(x, h + 0.4, z - 1.88, 1.1, 0.7, 4.9, ROCK[1]); } else { stone(b, x - 1.4, z + 0.9, 0.9, ROCK[1], ROCK[2]); stone(b, x + 1.3, z - 0.8, 0.6, ROCK[1], ROCK[2]); } }));
  b.box(8, 0.16, -20.6, 3.6, 0.4, 2.4, ROCK[1]); b.box(8, 0.56, -20.6, 2, 1, 1.2, ROCK[2]); b.glow(8, 1.56, -20.6, 0.7, 0.9, 0.7, '#c080d8', 0.05); b.light(8, 2.2, -19.8, 6, '#b070d8', 0.9); brazier(b, 6, -20.4, 0.8, 0.1); brazier(b, 10, -20.4, 0.8, 0.16); brazier(b, 3.2, -11.6, 0.9, 0.05); spikes(b, 15, -8, 2); spikes(b, 15.4, -17, 2.4);
};
// A river of fire in a stone bed, with one bridge over it and a wall behind
const river = (b: Builder) => {
  verge(b); far(b, 0); canal(b, 7.6, 4.6, LAVA, '#ffc070', ROCK[0], ROCK[2], 0.85); bridge(b, 7.6, -12, 6.2, ROCK[1], ROCK[2], 2.4); for (const z of [-3, -8, -16, -21]) b.light(7.6, 0.8, z, 6, '#ff7a3a', 0.9); wall(b, 14, -12, 2, 5, 22, 1); keep(b, 14, -3.4, 4, 8.6, 1); keep(b, 14, -20.6, 4, 7.4, 0); facing(b, 12.9, 4.6, -9.4, 2.8); facing(b, 12.9, 4.6, -14.6, 2.8); for (const z of [-10, -14]) brazier(b, 3.9, z, 0.9, 0.04);
};

export const castle: Place = {
  id: 'castle',
  sky(p) {
    p.bands(['#120a1c', '#190d26', '#231130', '#30173a', '#421e42', '#5a2846', '#783746', '#9a4c44', '#bc6844', '#d88a4e']);
    p.stars(120, 74, '#7a5a78', '#f0c8b0', 13);
    p.disc('#e8a868', 176, 96, 8.5); p.disc('#cc8252', 176, 96, 8.5, 2.5); for (const [x, y, w, h] of [[-4, -3, 3, 2], [3, 1, 2, 3], [-1, 4, 4, 1]]) p.r('#a8603f', 176 + x, 96 + y, w, h);
    for (const [x, y, w] of [[50, 92, 60], [130, 88, 40], [204, 86, 64], [250, 97, 50], [100, 100, 40]]) p.cloud('#58304a', x, y, w, 1.5);
    p.ridge('#5a3048', 116, 22, 2, true); p.ridge('#40243e', 120, 16, 5, true);
  },
  clouds: ['#482a48', '#6e3c4c'],
  haze: '#593248', above: '#a088b8', below: '#6a3a38', sun: '#ffc090', from: [0.5, 0.7, 0.5], floor: '#38283e', lamp: '#ff8a4a',
  ground(u, v) {
    const n = cloudy(u, v, 4, 6), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)), crack = Math.abs(cloudy(u, v, 3, 9) - 0.5);
    if (u > 2.9 && crack < 0.022) return '#c86038'; if (u > 2.9 && crack < 0.045) return '#5e3038';
    if (u > 2.6 && u < 8.4 && n > 0.36) { const row = Math.floor(v / 1.2), x = (u + (row % 2) * 0.7) % 1.44, y = v % 1.2; return x < 0.16 || y < 0.16 ? '#352a42' : fine > 0.8 ? '#64546e' : hash(Math.floor((u + (row % 2) * 0.7) / 1.44), row) > 0.5 ? '#584864' : '#4e405a'; }
    return fine > 0.9 ? '#6a5264' : n > 0.55 ? '#4a3850' : '#3e3046';
  },
  wet(u, v) { return u > 2.9 && Math.abs(cloudy(u, v, 3, 9) - 0.5) < 0.022 ? 1 : 0; },
  path(u, v) { const row = Math.floor(v / 0.96), x = (u + (row % 2) * 0.5) % 1.12, y = v % 0.96, k = hash(Math.floor((u + (row % 2) * 0.5) / 1.12), row); return x < 0.14 || y < 0.14 ? '#30263c' : k > 0.7 ? '#66546e' : k > 0.35 ? '#5a4a64' : '#50425a'; },
  surface: 4,
  curb(b) { for (let i = 0; i < 12; i++) { b.box(0.22, 0, -i * 2 - 1, 0.44, 0.26, 1.94, ROCK[i % 2]); b.box(0.22, 0.26, -i * 2 - 0.6, 0.4, 0.22, 0.8, ROCK[1]); } for (let i = 0; i < 3; i++) { b.box(0.62, 0, -i * 8 - 4, 0.26, 0.8, 0.26, IRON); b.glow(0.62, 0.8, -i * 8 - 4, 0.26, 0.3, 0.26, FIRE, i * 0.15); b.light(0.62, 1, -i * 8 - 4, 2.6, FIRE, 0.6); } },
  stretches: [
    (b) => { edge(b); behind(b, 0); brazier(b, 3.6, -5.4, 1.1); pool(b, 6.4, -9.4, 3, 3.6); wall(b, 5.4, -17.6, 3, 2.6, 1.2, 1); banner(b, 5.4, 2.5, -16.9, 1.7); brazier(b, 3.3, -19.4, 0.9, 0.2); },
    (b) => { edge(b); behind(b, 1); cage(b, 5.2, -6); spikes(b, 7.4, -9.6, 1.1); brazier(b, 3.3, -11.8, 1, 0.1); b.at(5.6, 0, -18, () => { for (const s of [-1, 1]) { b.box(s * 1.9, 0, 0, 1.1, 3.6, 1.1, ROCK[0]); b.box(s * 1.9, 3.6, 0, 1.3, 0.3, 1.3, ROCK[2]); } b.box(0, 3.4, 0, 4.4, 1, 0.9, ROCK[1]); b.box(0, 4.4, 0, 2.6, 0.5, 0.8, ROCK[0]); for (let i = 0; i < 5; i++) b.box(-1 + i * 0.5, 2.6, 0, 0.14, 0.9, 0.14, IRON); banner(b, 0, 4, 0.55, 1.3); }, -0.6); },
    (b) => { edge(b); behind(b, 2); pool(b, 6.2, -6.6, 3.6, 3); b.box(5.8, 0.14, -6.6, 1, 0.14, 5, '#6a4a48'); brazier(b, 3.4, -11.6, 1.1); b.at(5.4, 0, -17.4, () => { b.box(0, 0, 0, 1.8, 0.8, 1.8, ROCK[1]); b.box(0, 0.8, 0, 1.2, 1.4, 1, ROCK[2]); b.box(0, 2.2, 0.1, 1.4, 1.1, 1.2, ROCK[2]); for (const s of [-1, 1]) { b.box(s * 0.55, 3.2, 0, 0.3, 0.6, 0.3, ROCK[1]); b.box(s * 1.1, 1, -0.3, 0.9, 1.4, 0.24, ROCK[1]); b.glow(s * 0.3, 2.7, 0.72, 0.24, 0.24, 0.06, HOT, 0.15); } }, -0.6); crate(b, 3.4, -21, 0.8); }, // a stone watchman
    (b) => { edge(b); behind(b, 3); brazier(b, 3.4, -5, 1); wall(b, 6, -7.4, 4.4, 1.5, 1.2, 0); wall(b, 7.4, -10, 1.2, 2.4, 4, 1); barrel(b, 4.2, -9.6, 0.9); barrel(b, 5.2, -9.9, 0.8); brazier(b, 3.5, -14.6, 0.9, 0.15); cage(b, 5.4, -18.6); },
    (b) => { edge(b); behind(b, 4); spikes(b, 5, -5.6, 1.2); spikes(b, 7, -7.6, 1.6); pool(b, 6, -17, 3.2, 3.8); brazier(b, 3.4, -11.4, 1.1, 0.05); banner(b, 5.4, 3.2, -11.6, 2.2); b.box(4.5, 0, -11.6, 0.16, 3.3, 0.16, IRON); b.box(6.3, 0, -11.6, 0.16, 3.3, 0.16, IRON); },
    (b) => { edge(b); behind(b, 5); b.at(5.4, 0, -6.8, () => { b.box(0, 0, 0, 3.6, 0.3, 3, ROCK[1]); b.box(0, 0.3, 0, 2.6, 0.3, 2.2, ROCK[2]); for (const [x, z] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) { b.box(x, 0.3, z, 0.4, 2.6, 0.4, ROCK[2]); } b.box(0, 2.9, -0.2, 4, 0.4, 3.2, ROCK[0]); b.box(0, 0.6, 0, 0.9, 0.9, 0.9, BONE); b.glow(0, 1.5, 0, 0.6, 0.7, 0.6, '#c080d8', 0.1); b.light(0, 1.8, 0.6, 5, '#b070d8', 0.8); }, -0.6); brazier(b, 3.3, -12, 1, 0.1); wall(b, 5.6, -18.4, 3.4, 2, 1.2, 0); banner(b, 5.6, 2, -17.7, 1.2); },
    gate, smithy, pillars, river
  ],
  skyline(b) {
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (11 + n * 5 + b.random() * 2); if (i % 3 === 0) spikes(b, x, -88, 6 + b.random() * 3); else { const h = 9 + b.random() * 9, z = -92 - b.random() * 6; tower(b, x, z, 4.4, h, 4.4, ROCK[i % 2], IRON, [HOT, '#ff7a4a'], 0.3, 2); cone(b, x, h - 0.2, z, 5, 5.4, '#7a3a4e', '#6a3448'); } }
    for (const s of [-1, 1]) { b.glow(s * 12, -0.4, -78, 16, 0.3, 3, LAVA, 0, 0.8); for (let k = 0; k < 9; k++) b.glow(s * 41, k * 1.4 - 0.4, -83, 2.4 - k * 0.12, 1.4, 0.6, k % 2 ? LAVA : HOT, 0, 0.85); hill(b, s * 41, -86, 12, 6, 13, ['#40283e', '#4e3048', '#5e3a50']); }
  },
  actors: [
    { // the keep and the dragon lying around it
      build(b) {
        b.at(0, 0, -5, () => { keep(b, 0, 0, 8, 19, 1); keep(b, -8, 1, 5, 13, 0); keep(b, 8, 1, 5, 14, 1); });
        for (let i = 0; i < 22; i++) { const t = i / 21, x = 13 - t * 24, big = 1.6 + Math.sin(t * Math.PI) * 3.6; b.box(x, 0, 1 + Math.sin(t * 3) * 0.6, 1.8, big * 1.25, big * 1.2, i % 2 ? '#6f4a7e' : '#7d568c'); if (i % 2) b.box(x, big * 1.2, 1, 0.9, 1.1 + big * 0.14, 0.7, '#d09060'); b.box(x, 0, 1 + big * 0.62, 1.7, big * 0.6, 0.4, '#b88a90'); }
        for (let i = 0; i < 10; i++) b.box(14.6 + i * 0.9, i * 0.25, 1.4 + i * 0.1, 1.2, 1.4 - i * 0.1, 1.3 - i * 0.08, '#7d568c'); b.box(24, 2.4, 2.2, 1.4, 1.6, 0.6, '#d09060');
        for (let k = 0; k < 5; k++) b.box(3 + k * 1.5, 5 + k * 0.9, 1.6 - k * 0.4, 1.6, 3.6 - k * 0.5, 0.5, k % 2 ? '#8a5a80' : '#99688c'); // a folded wing
      },
      move(o, s) { perch(o, s, -17, -0.4, 0.8, -80); if (!s.calm) o.scale.y *= 1 + Math.sin(s.time * 0.9) * 0.01; }
    },
    { // its head, with the lid of one eye
      build(b) { b.box(0, 0, 0, 6.4, 3.8, 5, '#a070b4'); b.box(4.2, 0, 0.2, 4.4, 2.4, 3.8, '#b484c4'); b.box(4.6, 0, 0.3, 4, 0.9, 4, '#d8a8a8'); b.box(5.8, 2.2, 1.2, 0.8, 0.5, 0.6, '#4a3050'); for (const z of [-1.2, 1.6]) { b.box(-2.6, 3.4, z, 1, 1.2, 0.9, BONE); b.box(-3.4, 4.4, z, 1, 1.2, 0.8, BONE); b.box(-4.2, 5.2, z, 0.8, 1, 0.6, BONE); } b.box(-3.6, 0.4, 2, 2, 2.6, 1.4, '#6f4a7e'); b.box(1.4, 2, 2.52, 2, 0.24, 0.16, '#4a3050'); for (let i = 0; i < 4; i++) b.box(2.8 + i * 1.1, 0.7, 2.2, 0.4, 0.6, 0.2, BONE);
        for (let i = 0; i < 8; i++) { b.box(-2.6 - i * 0.9, -1.5 * (i + 1), -0.4, 3.8, 1.7, 3.6, i % 2 ? '#8a5e9c' : '#9a6cac'); b.box(-1.2 - i * 0.9, -1.5 * (i + 1), 1.2, 1.2, 1.5, 0.8, '#b88a90'); } }, // the neck stays under the ground until it looks up
      move(o, s) { const up = s.party; perch(o, s, -6.6 + up, -0.4 + up * 7, 1.05); o.rotation.z = up * 0.12 + (s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.07 * up); }
    },
    { build(b) { b.glow(1.4, 1.8, 2.6, 1.9, 1.3, 0.16, '#ffd060', 0); b.box(1.5, 1.8, 2.72, 0.4, 1.3, 0.1, '#2a1830'); b.glow(6, 2, 3, 0.5, 0.4, 0.3, HOT, 0); }, move(o, s) { const up = s.party; perch(o, s, -6.6 + up, -0.4 + up * 7, 1.05); o.rotation.z = up * 0.12 + (s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.07 * up); o.visible = up > 0.03; } },
    { // and it hums a warm cloud of sparks, never a real fire
      build(b) { for (let i = 0; i < 16; i++) { const t = i / 15; b.glow(1 + t * 9, Math.sin(i * 2.4) * t * 3.2, Math.cos(i * 1.7) * t * 2, 0.8 + t * 1.3, 0.8 + t * 1.3, 0.6, [HOT, '#ffc060', LAVA][i % 3], 0, 1.05 - t * 0.35); } },
      move(o, s) { const up = s.party; perch(o, s, 2.4 + up, 1 + up * 8.4, 0.62 * Math.max(0.01, up) * (s.calm ? 1 : 0.86 + 0.14 * Math.sin(s.beat * Math.PI / 4)), -75); o.rotation.z = 0.3; o.visible = up > 0.05; }
    }
  ],
  folk: ['imp', 'ember', 'bones'], tints: ['#c08ab0', '#e0a080', '#b0a0c8', '#d0b8a0'],
  air: { kind: 'rise', colors: ['#ff9a50', '#ffc870'], count: 130, size: 0.07 }, flyers: '#4a2c46',
  boards: ['#4a3e5e', '#6c5c82', '#ff9a4a'],
  stage(b) {
    wall(b, 0, -5, 27, 9.6, 0.8, 0); for (const x of [-9.6, -5.4, 5.4, 9.6]) { b.box(x, 1.4, -4.4, 2.4, 5.4, 0.16, IRON); b.box(x, 6.6, -4.4, 1.5, 0.9, 0.16, IRON); for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) b.glow(x - 0.5 + c, 1.7 + r * 1, -4.3, 0.84, 0.84, 0.1, [HOT, '#c06a8a', '#8a6ac0', '#e0a050'][(r + c * 2 + (x > 0 ? 1 : 0)) % 4], 0.05 + r * 0.14, 0.8); } // painted windows
    for (const s of [-1, 1]) { keep(b, s * 13, -3.4, 3.4, 12.4, 1); banner(b, s * 7.5, 9.4, -4.44, 4); b.at(s * 11, 0, 0.6, () => brazier(b, 0, 0, 1.7, 0.02)); }
    for (let i = 0; i < 5; i++) b.box(0, 9.6 + i * 0.9, -4.6, 9 - i * 1.7, 0.92, 1, ROCK[i % 2]); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) b.box(s * (2.6 + k * 0.9), 9 + k * 0.8, -3.8, 0.9, 0.9, 0.8, BONE); b.glow(0, 9.8, -3.9, 1.8, 1.8, 0.3, '#ffc060', 0.1);
  }
};
