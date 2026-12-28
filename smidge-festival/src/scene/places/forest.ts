// The mushroom forest: a village between giant toadstools. A snail as big as a hill sleeps behind it, with houses on its shell.
import { cloudy, hash, type Builder } from './build';
import { bridge, bush, canal, crate, CREAM, fence, flower, hill, HONEY, lamps, lantern, pine, scatter, stone, tree, tuft } from './kit';
import { perch, type Place } from './place';

const LEAF = ['#25504c', '#33695a', '#58906a'] as const, TEAL = ['#23495a', '#2f6270', '#5a9490'] as const, STEM = '#cbbca4', SHADE = '#a08f86', BARK = '#4c3a48', GLOW = '#8fe0c0';
const CAPS = [['#7d4f86', '#9a6aa2', '#c9a0cf'], ['#a3573f', '#bf7350', '#e6b48a'], ['#3f6f86', '#568ca0', '#a5d0d0'], ['#8f4560', '#ad5f78', '#e0a8b4']] as const;

// A toadstool with gills, dots and a skirt. Big ones have a door and windows
function toad(b: Builder, x: number, z: number, s: number, kind: number, home = false) {
  const [low, mid, dot] = CAPS[kind % 4], w = 1.15 * s, h = (home ? 2.5 : 1.7) * s;
  b.box(x, 0, z, w, h, w, STEM); b.box(x, 0, z, w * 1.3, 0.35 * s, w * 1.3, SHADE); b.box(x, h * 0.72, z, w * 1.5, 0.14 * s, w * 1.5, SHADE);
  b.box(x, h - 0.12 * s, z, 2.9 * s, 0.14 * s, 2.7 * s, '#e0cba8', 0.8); b.box(x, h, z, 3.6 * s, 0.42 * s, 3.2 * s, low); b.box(x, h - 0.2 * s, z + 1.55 * s, 3 * s, 0.3 * s, 0.2 * s, low); b.box(x - 1.72 * s, h - 0.2 * s, z, 0.2 * s, 0.3 * s, 2.6 * s, low);
  b.box(x, h + 0.42 * s, z, 3 * s, 0.42 * s, 2.7 * s, mid); b.box(x, h + 0.84 * s, z, 2.1 * s, 0.36 * s, 1.9 * s, mid); b.box(x, h + 1.2 * s, z, 1.1 * s, 0.22 * s, 1 * s, low);
  for (const [dx, dy, dz, k] of [[-0.9, 0.12, 1.62, 0.5], [0.7, 0.1, 1.62, 0.36], [0.1, 0.52, 1.37, 0.42], [-1.52, 0.54, 0.3, 0.4], [-1.82, 0.1, -0.5, 0.46], [0.5, 1.2, 0.5, 0.4], [-0.6, 1.2, 0.2, 0.3]]) b.box(x + dx * s, h + dy * s, z + dz * s, k * s, k * 0.6 * s, k * s, dot);
  if (!home) return;
  b.box(x - w / 2 - 0.02, 0, z, 0.14, 1.5 * s * 0.8, 0.8 * s, '#6b4a42'); b.glow(x - w / 2 - 0.12, 0.75 * s, z, 0.06, 0.26 * s, 0.3 * s, HONEY, 0.1); b.box(x - w / 2 - 0.4, 0, z, 0.7, 0.14, 1 * s, '#6f6880');
  for (const [front, y, k] of [[true, 0.7, 0.05], [true, 1.6, 0.4], [false, 1.6, 0.25]] as const) { const ww = 0.42 * s; b.glow(front ? x : x - w / 2, y * s, front ? z + w / 2 : z, front ? ww : 0.12, ww, front ? 0.12 : ww, '#ffbe6a', k); b.box(front ? x : x - w / 2 - 0.04, y * s - 0.1, front ? z + w / 2 + 0.04 : z, front ? ww + 0.2 : 0.24, 0.1, front ? 0.24 : ww + 0.2, BARK); }
  b.box(x + 0.7 * s, h + 0.9 * s, z - 0.2 * s, 0.36 * s, 0.9 * s, 0.36 * s, SHADE); b.light(x - 1.2 * s, 1.2, z + 1.2 * s, 5, '#ffb060', 0.7);
}
const sprouts = (b: Builder, x: number, z: number, s: number) => { for (let i = 0; i < 4; i++) { const px = x + (b.random() - 0.5) * 1.4 * s, pz = z + (b.random() - 0.5) * 1.2 * s, h = (0.3 + b.random() * 0.5) * s; b.box(px, 0, pz, 0.12 * s, h, 0.12 * s, STEM); b.glow(px, h, pz, 0.42 * s, 0.16 * s, 0.42 * s, i % 2 ? GLOW : '#7ac8d0', 0.02 + b.random() * 0.4, 0.85); } b.light(x, 0.6, z + 0.2, 2.6 * s, GLOW, 0.4); };
const fern = (b: Builder, x: number, z: number, s: number) => b.soft(() => { for (let i = 0; i < 5; i++) { const a = i * 1.26; b.box(x + Math.cos(a) * 0.3 * s, 0.1 * s, z + Math.sin(a) * 0.3 * s, 0.5 * s, 0.12 * s, 0.5 * s, LEAF[1]); b.box(x + Math.cos(a) * 0.6 * s, 0.28 * s, z + Math.sin(a) * 0.6 * s, 0.34 * s, 0.1 * s, 0.34 * s, LEAF[2]); } });
const verge = (b: Builder) => {
  scatter(b, 20, 0.6, 2.7, (x, z, i) => (i % 5 === 0 ? flower(b, x, z, 1, LEAF[1], ['#c98ab8', '#e0c08a', '#8ab8d8'][i % 3], CREAM) : i % 5 === 3 ? stone(b, x, z, 0.35, '#4d5a6b', '#5f7a72') : tuft(b, x, z, 1 + b.random() * 0.6, LEAF[1], LEAF[2])));
};
const edge = (b: Builder) => {
  verge(b);
  scatter(b, 12, 6.8, 11.5, (x, z, i) => (i % 3 ? fern(b, x, z, 1.1) : bush(b, x, z, 1.1, LEAF[0], LEAF[1], '#d08a9a')));
};
const behind = (b: Builder, i: number) => {
  toad(b, 13, -6, 2.4, i, true); toad(b, 13.5, -17.6, 2 + (i % 2) * 0.5, i + 1, true); tree(b, 11.2, -12, 1.5, LEAF, BARK); toad(b, 18.4, -11.6, 3.4, i + 2, true); pine(b, 17, -21.6, 2.2, TEAL, BARK); pine(b, 18, -2, 2, TEAL, BARK);
  toad(b, 25, -6, 4.6, i + 3); toad(b, 27, -18, 5.4, i); hill(b, 32, -12, 11, 26, 6 + (i % 3) * 2, ['#1f4048', '#285052', '#35655c']);
};
const pond = (b: Builder, x: number, z: number) => {
  b.glow(x, 0.02, z, 4, 0.1, 3.2, '#2f6a80', 0.02, 0.8); b.glow(x + 0.4, 0.04, z + 0.2, 3, 0.1, 4, '#2f6a80', 0.02, 0.8); for (const [dx, dz, s] of [[-1, 0.8, 0.8], [0.9, -0.6, 0.9], [0.4, 1.2, 0.6]]) { b.box(x + dx, 0.13, z + dz, s, 0.06, s * 0.9, LEAF[2]); if (s > 0.7) { b.box(x + dx, 0.18, z + dz, 0.3, 0.16, 0.3, '#e0a8c0'); b.box(x + dx, 0.3, z + dz, 0.14, 0.08, 0.14, HONEY); } }
  for (let i = 0; i < 12; i++) { const a = i * 0.524; stone(b, x + 0.2 + Math.cos(a) * 2.3, z + Math.sin(a) * 2.1, 0.45 + hash(i, 2) * 0.3, '#4d5a6b', '#6b8a7c'); } for (let i = 0; i < 6; i++) { const px = x + 1.8 + b.random(), pz = z - 1.4 + b.random() * 2.6; b.soft(() => { b.box(px, 0, pz, 0.08, 1.5, 0.08, LEAF[2]); b.box(px, 1.3, pz, 0.16, 0.44, 0.16, '#7a5548'); }); }
};
const swing = (b: Builder, x: number, z: number) => { tree(b, x, z, 1.7, LEAF, BARK); for (const s of [-0.4, 0.4]) b.box(x - 1.3, 0.7, z + 0.9 + s, 0.05, 2, 0.05, '#8a7a70'); b.box(x - 1.3, 0.62, z + 0.9, 0.5, 0.1, 1.1, '#8a6250'); lantern(b, x - 1.5, 2.8, z - 0.5, 0.42, 0.15); lantern(b, x + 0.4, 2.9, z + 1.6, 0.36, 0.35, HONEY); };
const camp = (b: Builder, x: number, z: number) => { for (let i = 0; i < 8; i++) { const a = i * 0.785; stone(b, x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8, 0.4); } b.box(x, 0.05, z, 1, 0.2, 0.24, BARK); b.box(x, 0.12, z, 0.24, 0.2, 1, BARK); b.glow(x, 0.25, z, 0.62, 0.45, 0.62, '#ff8a3f', 0); b.glow(x, 0.62, z, 0.36, 0.4, 0.36, '#ffc060', 0); b.light(x, 0.9, z, 5.5, '#ff9a4a', 0.95); for (const [dx, dz, t] of [[-1.9, 0.6, 0.4], [1.8, 0.3, -0.5], [0.2, -1.9, 1.5]]) b.at(x + dx, 0, z + dz, () => { b.box(0, 0, 0, 0.55, 0.5, 1.7, '#6a4a48'); b.box(0, 0.06, 0.86, 0.42, 0.38, 0.06, '#c9a888'); }, t); };
const stump = (b: Builder, x: number, z: number) => { b.box(x, 0, z, 1.8, 1, 1.7, BARK); b.box(x, 0, z, 2.4, 0.4, 2.1, BARK); b.box(x, 1, z, 1.6, 0.08, 1.5, '#c0a080'); b.box(x, 1.05, z, 0.9, 0.06, 0.8, '#a08060'); b.box(x - 0.3, 1.1, z + 0.2, 0.34, 0.26, 0.34, CREAM); b.box(x + 0.4, 1.1, z - 0.2, 0.3, 0.4, 0.3, '#5a8c90'); b.glow(x + 0.4, 1.5, z - 0.2, 0.2, 0.26, 0.2, HONEY, 0.1); b.light(x + 0.4, 1.8, z + 0.3, 3.4, HONEY, 0.7); sprouts(b, x - 1.3, z + 1, 0.8); };

const far = (b: Builder, i: number) => { pine(b, 16, -4, 2.4, TEAL, BARK); pine(b, 17.6, -20, 2.6, TEAL, BARK); toad(b, 19, -12, 3.6, i + 2, true); toad(b, 26, -5, 5, i); toad(b, 26.5, -19, 4.6, i + 1); hill(b, 33, -12, 11, 26, 8, ['#1f4048', '#285052', '#35655c']); };
const mailbox = (b: Builder, x: number, z: number, c: string) => { b.box(x, 0, z, 0.1, 0.8, 0.1, BARK); b.box(x, 0.8, z, 0.34, 0.3, 0.5, c); b.box(x, 1.1, z, 0.4, 0.06, 0.54, CREAM); };
// Four toadstool houses in a row. Each one has its own path, its own fence and its own letterbox
const village = (b: Builder) => {
  verge(b); far(b, 0);
  [1.6, 1.9, 1.55, 1.8].forEach((s, k) => { const z = -3 - k * 6; toad(b, 9.2, z, s, k, true); for (let i = 0; i < 4; i++) b.box(4 + i * 0.95, 0, z, 0.76, 0.08, 1, i % 2 ? '#6f6880' : '#7d7690'); mailbox(b, 3.9, z + 0.9, ['#c9686a', '#d8b060', '#5a9490', '#a07ab0'][k]); fence(b, 4.6, z - 2.7, z - 0.9, '#7a5f5c', 0.8); fence(b, 4.6, z + 0.9, z + 2.7, '#7a5f5c', 0.8); sprouts(b, 6.4, z - 1.9, 0.7); flower(b, 5.6, z + 1.8, 1.4, LEAF[1], '#c98ab8', CREAM); flower(b, 6.2, z + 2.1, 1.2, LEAF[1], '#e0c08a', CREAM); });
};
// A brook with a stone bridge, and trees that lean over the water
const brook = (b: Builder) => {
  verge(b); far(b, 1); canal(b, 7.8, 4.4, '#3f8a9c', '#a5e0d8', '#4d5a6b', '#5f8c6e', 0.8); bridge(b, 7.8, -12.4, 5.8, '#55627a', '#6d8a7c'); tree(b, 12.6, -5, 1.6, LEAF, BARK); tree(b, 12.8, -18.6, 1.7, LEAF, BARK); toad(b, 12.4, -12.2, 1.5, 3, true);
  for (const [x, z] of [[6.8, -5.6], [8.8, -8], [7, -17.6], [8.6, -20.4]]) { b.box(x, 0.12, z, 0.9, 0.06, 0.8, LEAF[2]); b.box(x, 0.18, z, 0.3, 0.16, 0.3, '#e0a8c0'); } for (const z of [-9.8, -15]) { b.box(4.3, 0, z, 0.14, 2.4, 0.14, BARK); lantern(b, 4.3, 2.36, z + 0.2, 0.42, 0.1); }
};
// Somebody grows little mushrooms in straight beds
const farm = (b: Builder) => {
  verge(b); far(b, 2);
  for (let r = 0; r < 3; r++) { const x = 5.2 + r * 1.9; b.box(x, 0, -8.6, 1.3, 0.34, 12.4, '#5a4550'); b.box(x, 0.3, -8.6, 1.06, 0.1, 12.2, '#3f3038'); for (let i = 0; i < 8; i++) { const z = -3.2 - i * 1.55, [low, mid] = CAPS[r]; b.box(x, 0.36, z, 0.24, 0.42, 0.24, STEM); b.box(x, 0.74, z, 0.8, 0.22, 0.74, low); b.box(x, 0.96, z, 0.5, 0.14, 0.46, mid); } }
  fence(b, 4, -15.4, -1.8, '#7a5f5c', 0.9); toad(b, 7.8, -19.6, 1.9, 1, true); crate(b, 4.6, -17.4, 0.8, 0, '#6a4a48', '#8a6250'); crate(b, 4.6, -18.3, 0.8, 0, '#6a4a48', '#8a6250'); crate(b, 4.6, -17.8, 0.6, 0.8, '#6a4a48', '#8a6250'); b.box(10.8, 0, -8, 0.16, 2, 0.16, BARK); b.box(10.8, 1.3, -8, 0.14, 0.14, 1.6, BARK); b.box(10.8, 1.9, -8, 0.5, 0.5, 0.5, CREAM); b.box(10.8, 2.4, -8, 0.9, 0.14, 0.9, '#a3573f'); b.box(10.8, 2.5, -8, 0.5, 0.3, 0.5, '#a3573f'); // and a scarecrow
  b.box(3, 0, -21.4, 0.14, 2.3, 0.14, BARK); lantern(b, 3, 2.2, -21.4, 0.4, 0.2);
};
// An old giant of a tree fell here long ago. Now it is a house
const log = (b: Builder) => {
  verge(b); far(b, 3); const z = -12.6;
  b.box(8, 0, z, 3.4, 3.6, 17, BARK); b.box(8, 0.5, z, 4.2, 2.6, 16.8, '#5a4654'); for (let i = 0; i < 9; i++) b.box(5.88, 0.5 + (i % 3) * 0.8, z - 7.4 + i * 1.8, 0.14, 0.3, 1.5, i % 2 ? '#6a5260' : BARK);
  b.box(8, 3.6, z, 2.6, 0.3, 16.6, LEAF[1]); b.box(8.2, 3.86, z, 1.6, 0.2, 15, LEAF[2]); b.box(8, 0.5, z + 8.5, 2.9, 2.6, 0.12, '#c0a080'); b.box(8, 0.95, z + 8.58, 2, 1.7, 0.1, '#a08060'); b.box(8, 1.35, z + 8.64, 1.1, 0.9, 0.1, '#c0a080');
  for (const at of [-6, -3.4, 3.4, 6]) { b.box(5.84, 1.05, z + at, 0.16, 1.2, 1.2, '#7a5f5c'); b.glow(5.78, 1.2, z + at, 0.12, 0.9, 0.9, '#ffbe6a', 0.05 + Math.abs(at) * 0.05); b.box(5.74, 1.2, z + at, 0.1, 0.9, 0.08, '#7a5f5c'); } b.box(5.8, 0, z, 0.24, 2.2, 1.5, '#7a5f5c'); b.box(5.72, 0, z, 0.2, 1.9, 1.1, '#a3573f'); b.glow(5.62, 1.2, z, 0.08, 0.4, 0.4, HONEY, 0.05); b.box(5.2, 0, z, 0.9, 0.16, 1.7, '#6f6880'); b.light(4.8, 1.6, z, 6, '#ffb060', 0.9);
  b.box(8.4, 3.6, z - 4, 0.8, 1.9, 0.8, '#6f6880'); b.box(8.4, 5.5, z - 4, 1.1, 0.2, 1.1, '#5a5568'); toad(b, 5, -2, 0.7, 1); toad(b, 4.4, -22.4, 0.6, 0); sprouts(b, 5, z + 5, 0.9); sprouts(b, 5, z - 5, 0.9); b.box(3, 0, -9.6, 0.14, 2.3, 0.14, BARK); lantern(b, 3, 2.2, -9.6, 0.4, 0.1);
};

export const forest: Place = {
  id: 'forest',
  sky(p) {
    p.bands(['#0b1026', '#0f1733', '#15203f', '#1c2c4c', '#263b58', '#335063', '#46676c', '#5f8073', '#7f9a7a', '#a3b083']);
    p.stars(320, 100, '#6a86a0', '#d8f0e0', 9);
    p.disc('#e8e6bc', 172, 97, 7); p.disc('#1f3150', 175.5, 95.5, 6.4); p.disc('#263b58', 175.5, 95.5, 6.4, 1.4); // a thin moon
    for (const [x, y, w] of [[80, 92, 44], [214, 88, 40], [120, 100, 30], [240, 101, 44]]) p.cloud('#5a7c78', x, y, w, 1);
    p.ridge('#35585c', 114, 12, 3); p.ridge('#26454c', 119, 9, 7);
  },
  clouds: ['#48686f', '#6d8c80'],
  haze: '#35575c', above: '#86b0b8', below: '#33463f', sun: '#e6f0c0', from: [0.45, 0.8, 0.4], floor: '#26443f', lamp: '#ffb868',
  ground(u, v) {
    const n = cloudy(u, v, 5, 2), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)), trail = Math.abs(u - 3.4 - Math.sin((v / 24) * Math.PI * 4) * 0.9);
    if (trail < 0.85) return fine > 0.7 ? '#7a6a5c' : trail > 0.65 ? '#5a5248' : '#6a5c52';
    if (hash(Math.floor(u / 0.48), Math.floor(v / 0.48)) > 0.982) return ['#b88ab0', '#d0b878', '#88b0c8'][Math.floor(u) % 3];
    return fine > 0.88 ? '#5f8c66' : n > 0.6 ? '#3f6e56' : n > 0.38 || fine > 0.55 ? '#335c4f' : '#2a4e4a';
  },
  path(u, v) { const n = cloudy(u, v, 2, 5), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)); return fine > 0.9 ? '#8a7a68' : n > 0.62 ? '#4c6650' : n > 0.45 ? '#6b5c50' : '#5c4f49'; },
  surface: 1,
  curb(b) { for (let i = 0; i < 12; i++) { b.box(0.2, 0, -i * 2 - 1, 0.42, 0.24, 1.86, '#5a4550'); b.box(0.2, 0.22, -i * 2 - 1, 0.34, 0.07, 1.4, '#4f8060'); if (i % 3 === 1) sprouts(b, 0.62, -i * 2 - 1, 0.62); } },
  stretches: [
    (b) => { edge(b); behind(b, 0); toad(b, 5.6, -6, 1.5, 1, true); camp(b, 5, -17); lantern(b, 3, 2.2, -11.6, 0.4, 0.2); b.box(3, 0, -11.6, 0.14, 2.3, 0.14, BARK); sprouts(b, 7.6, -11, 1.4); },
    (b) => { edge(b); behind(b, 1); pond(b, 6, -7); swing(b, 6.2, -17.5); toad(b, 3.4, -12.6, 0.7, 0); toad(b, 4.2, -13.4, 0.5, 2); },
    (b) => { edge(b); behind(b, 2); stump(b, 4.8, -5.8); toad(b, 6, -16.6, 1.8, 3, true); toad(b, 3.3, -20.8, 0.65, 1); sprouts(b, 4.4, -11, 1.3); lamps(b, 3, 2.7, -10, 8, 3.4, -13, 8, 0.25); b.box(3, 0, -10, 0.16, 2.8, 0.16, BARK); b.box(8, 0, -13, 0.16, 3.6, 0.16, BARK); },
    (b) => { edge(b); behind(b, 3); toad(b, 5.4, -5, 1.2, 2); toad(b, 6.8, -7.4, 1.6, 0); toad(b, 4, -8, 0.7, 2); sprouts(b, 4.6, -6.6, 1.2); b.at(5.4, 0, -17.4, () => { b.box(0, 0, 0, 3, 1.1, 1, '#6a4a48'); b.box(0, 1.1, 0, 3.3, 0.12, 1.2, '#8a6250'); for (const [i, c] of ['#c9686a', '#d8b060', '#7fa890', '#a07ab0'].entries()) { b.box((i - 1.5) * 0.7, 1.22, 0, 0.4, 0.42, 0.4, c); b.box((i - 1.5) * 0.7, 1.64, 0, 0.2, 0.12, 0.2, CREAM); } for (const s of [-1, 1]) b.box(s * 1.5, 0, -0.4, 0.14, 2.8, 0.14, BARK); b.soft(() => { b.box(0, 2.7, 0, 3.8, 0.2, 1.8, LEAF[1]); b.box(0, 2.9, 0, 2.6, 0.2, 1.4, LEAF[2]); }, 0.4); lantern(b, -1.1, 2.6, 0.7, 0.4, 0.1); lantern(b, 1.1, 2.6, 0.7, 0.34, 0.3, HONEY); }, -0.9); },
    (b) => { edge(b); behind(b, 4); swing(b, 6, -6.6); b.at(5.6, 0, -17, () => { for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; b.box(Math.cos(a) * 1.9, Math.sin(a) * 2.4, 0, 0.62, 0.62, 0.7, i % 2 ? '#55627a' : '#66748a'); } b.glow(0, 0.05, 0, 3, 2.1, 0.06, '#3f9aa0', 0.15, 0.7); b.light(0, 1.3, 0.8, 5, GLOW, 0.8); b.box(-0.9, 2.5, 0.1, 0.8, 0.2, 0.8, LEAF[2]); }, -0.7); sprouts(b, 3.4, -13, 1); }, // an old door made of stones
    (b) => { edge(b); behind(b, 5); stump(b, 5.4, -17.2); pond(b, 6.2, -7.2); lantern(b, 3, 2.2, -12.4, 0.4, 0.2); b.box(3, 0, -12.4, 0.14, 2.3, 0.14, BARK); toad(b, 3.6, -21.6, 0.8, 3); },
    village, brook, farm, log
  ],
  skyline(b) {
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (12 + n * 5 + b.random() * 2); if (i % 3) pine(b, x, -92 - b.random() * 8, 4 + b.random() * 2.4, ['#264a50', '#2f5a5a', '#3f7068'], '#2c3844'); else toad(b, x, -90, 4.4 + b.random() * 2, i, true); }
    for (let i = 0; i < 14; i++) hill(b, (i % 2 ? 1 : -1) * (8 + (i >> 1) * 8), -82, 10, 5, 2 + b.random() * 2.6, ['#244a4a', '#2f5a52', '#3f6e5a']);
  },
  actors: [
    { // the snail: body and a shell with a little village on it
      build(b) {
        b.box(2, 0, 0, 23, 2.6, 7, '#7d9a86'); b.box(3, 2.4, 0, 17, 1.4, 6, '#8caa92'); b.box(-12, 0, 0, 6, 1.4, 5, '#6d8a7a');
        for (let i = 0; i < 9; i++) { const a = i / 9, w = 15 * Math.sqrt(1 - a * a); b.box(3.5, 3 + i * 1.35, -0.4, w, 1.4, 8 * Math.sqrt(1 - a * a), i % 2 ? '#a8708c' : '#8e5c7a'); }
        for (let i = 0; i < 30; i++) { const a = i * 0.42, r = 5.6 - i * 0.17; b.box(3.5 + Math.cos(a) * r, 7.6 + Math.sin(a) * r * 0.86, 3.6 + i * 0.03, 1.1, 1.1, 0.5, '#dcaab0'); }
        for (const [x, y] of [[-1, 12.6], [3.2, 15], [7.6, 12.8]]) { b.box(x, y, 0.8, 1.9, 2, 1.8, STEM); b.box(x, y + 2, 0.8, 2.9, 0.6, 2.7, '#a3573f'); b.box(x, y + 2.6, 0.8, 1.9, 0.6, 1.8, '#bf7350'); b.glow(x, y + 0.7, 1.75, 0.6, 0.7, 0.1, HONEY, 0.05 + y * 0.02); }
        b.soft(() => { for (let i = 0; i < 14; i++) b.box(-3 + i, 11.8 + Math.sin(i / 4.2) * 2.6, 2.4, 1.1, 0.7, 1, LEAF[2]); }, 0.3);
      },
      move(o, s) { perch(o, s, 13, -0.6, 0.86); if (!s.calm) o.scale.y *= 1 + Math.sin(s.time * 0.8) * 0.012; } // breathes
    },
    { // its head, which comes out to listen when the song opens up
      build(b) { b.box(0, 0, 0, 5, 5, 5, '#a8c8a8'); b.box(-0.6, 0.8, 1, 5, 2.6, 4, '#b8d4b0'); for (const x of [-1.9, 1.3]) { b.box(x, 4.8, 0.8, 0.7, 3, 0.7, '#a8c8a8'); b.box(x, 7.6, 0.8, 1.9, 1.9, 1.9, '#f0ecc8'); b.box(x - 0.2, 8, 1.8, 0.8, 1.1, 0.2, '#2c3a40'); } for (const x of [-2, 1.6]) b.box(x, 1.7, 3.02, 0.9, 0.5, 0.1, '#e0a098'); b.box(-0.3, 1.2, 3.04, 1.8, 0.36, 0.1, '#4d6a5e') },
      move(o, s) { const up = 0.2 + 0.8 * s.party; perch(o, s, 13 - (13 + up * 1.6) * 0.86, -1.6 + up * 3.8, 0.96, -74); o.rotation.z = (1 - up) * 0.3 + (s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.09 * s.party); }
    },
    { // and then every window on its shell gets a garland of light
      build(b) { for (let i = 0; i < 26; i++) { const t = i / 25, a = t * Math.PI; b.glow(3.5 - Math.cos(a) * 8.6, 3 + Math.sin(a) * 13.4 - Math.abs(Math.sin(t * 15.7)) * 1.4, 3, 0.8, 0.8, 0.5, i % 2 ? HONEY : GLOW, 0); } },
      move(o, s) { perch(o, s, 13, -0.6, 0.86); o.scale.y *= Math.max(0.01, s.party); o.visible = s.party > 0.03; }
    }
  ],
  folk: ['capling', 'sprig', 'moth'], tints: ['#e0c8a8', '#b8d0b0', '#c8b0d8', '#d8b0a8'],
  air: { kind: 'drift', colors: ['#b8f0b0', '#ffe08a'], count: 130, size: 0.075 }, flyers: '#7fa8a0',
  boards: ['#4a3a44', '#5f8060', '#ffcf7a'],
  stage(b) {
    for (let i = 0; i < 26; i++) b.box(i - 12.5, 0, -4.6 + (i % 3) * 0.2, 1, 8 + hash(i, 4) * 4.5, 0.5, [LEAF[0], '#1f4348', LEAF[1]][i % 3]);
    b.at(-11.6, 0, -2.4, () => toad(b, 0, 0, 3.6, 0)); b.at(11.6, 0, -2.4, () => toad(b, 0, 0, 3.6, 1)); b.at(-7.6, 0, -3.6, () => toad(b, 0, 0, 1.7, 2)); b.at(7.8, 0, -3.6, () => toad(b, 0, 0, 1.9, 3));
    b.at(0, 8.2, -4, () => { b.box(0, 0, 0, 13, 1.4, 3, CAPS[0][0]); b.box(0, 1.3, 0, 10.4, 1.3, 2.6, CAPS[0][1]); b.box(0, 2.5, 0, 6, 1, 2.2, CAPS[0][1]); for (const x of [-4.6, -1.4, 2.2, 5]) b.box(x, 0.8, 1.4, 1.3, 0.9, 0.3, CAPS[0][2]); b.box(0, -0.3, 0, 11, 0.4, 2.6, '#e0cba8'); });
    for (let i = 0; i < 16; i++) { const x = (i - 7.5) * 1.5; b.soft(() => b.box(x, 7.4 - Math.abs(Math.sin(i * 1.7)) * 1.8, -3, 0.14, 1.2 + Math.abs(Math.sin(i * 1.7)) * 1.8, 0.14, LEAF[2]), 0.5); b.glow(x, 7.1 - Math.abs(Math.sin(i * 1.7)) * 1.8, -3, 0.5, 0.5, 0.5, i % 2 ? GLOW : HONEY, (i % 5) * 0.18); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.glow(s * (4 + i * 1.7), 0, -3.4, 0.6, 0.5 + (i % 2) * 0.4, 0.6, '#7ac8d0', i * 0.15, 0.9);
  }
};
