// The cloud islands: a wooden pier through a sea of clouds, windmills, and an airship shaped like a whale that swims past.
import { cloudy, hash, type Builder } from './build';
import { barrel, bush, crate, CREAM, fence, flower, HONEY, house, lamps, lantern, picture, scatter, tree, tuft } from './kit';
import { perch, type Place } from './place';

const PUFF = ['#7f7cb4', '#9a92c8', '#bcaed8'] as const, GRASS = ['#4a7a80', '#5f9488', '#86b494'] as const, EARTH = ['#6a5070', '#7e6080'], PLANK = '#a07f78', SAIL = '#dcc4b8', ROSE = '#c0748c', BLUE = '#6488b8', GOLD = '#d8ac68', LEAF = ['#3f7078', '#5a9088', '#8ab898'] as const;
const puff = (b: Builder, x: number, y: number, z: number, s: number) => { b.box(x, y, z, 3 * s, 0.7 * s, 1.8 * s, PUFF[0]); b.box(x - 0.3 * s, y + 0.5 * s, z, 2 * s, 0.7 * s, 1.5 * s, PUFF[1]); b.box(x + 0.9 * s, y + 0.3 * s, z + 0.3 * s, 1.3 * s, 0.7 * s, 1.3 * s, PUFF[1]); b.box(x - 0.2 * s, y + 1.1 * s, z, 1.1 * s, 0.4 * s, 1 * s, PUFF[2]); };
// A piece of land that hangs in the air: grass on top, earth getting smaller below
const island = (b: Builder, x: number, y: number, z: number, w: number, d: number, top = 0.5) => { b.box(x, y, z, w, top, d, GRASS[1]); b.box(x - w * 0.1, y + top - 0.02, z, w * 0.6, 0.12, d * 0.6, GRASS[2]); b.box(x, y - 0.05, z + d * 0.03, w * 1.04, top * 0.6, d, GRASS[0]); for (let i = 0; i < 4; i++) b.box(x + (b.random() - 0.5) * w * 0.1, y - (i + 1) * w * 0.12, z, w * (0.84 - i * 0.2), w * 0.125, d * (0.84 - i * 0.2), EARTH[i % 2]); };
const mill = (b: Builder, x: number, z: number, s: number, turn: number) => b.at(x, 0, z, () => { for (let i = 0; i < 5; i++) b.box(0, i * 1.1, 0, 2.6 - i * 0.26, 1.12, 2.6 - i * 0.26, i % 2 ? SAIL : '#c8aca8'); b.box(0, 5.4, 0, 2.2, 0.5, 2.2, ROSE); b.box(0, 5.9, 0, 1.5, 0.5, 1.5, '#a86078'); b.glow(0.3, 1.4, 1.26, 0.6, 0.8, 0.1, HONEY, 0.1); b.glow(-0.2, 3.4, 1.04, 0.5, 0.6, 0.1, HONEY, 0.4); b.box(0, 4.6, 1.3, 0.5, 0.5, 0.8, PLANK); for (let k = 0; k < 4; k++) { const a = turn + k * Math.PI / 2; for (let r = 1; r < 6; r++) { b.box(Math.cos(a) * r * 0.66, 4.7 + Math.sin(a) * r * 0.66, 1.7, 0.5, 0.5, 0.1, PLANK); if (r > 1) b.box(Math.cos(a) * r * 0.66 - Math.sin(a) * 0.5, 4.7 + Math.sin(a) * r * 0.66 + Math.cos(a) * 0.5, 1.66, 0.66, 0.66, 0.06, SAIL); } } b.light(0, 1.6, 2.2, 4.5, HONEY, 0.7); }, -0.6, s);
const balloon = (b: Builder, x: number, y: number, z: number, s: number, one: string, two: string) => { for (let i = 0; i < 8; i++) { const w = [1.2, 2, 2.7, 3.1, 3.2, 2.9, 2.2, 1.2][i] * s; b.box(x, y + (1.6 + i * 0.48) * s, z, w, 0.5 * s, w * 0.72, i % 2 ? one : two); b.box(x, y + (1.6 + i * 0.48) * s, z, w * 0.72, 0.5 * s, w, i % 2 ? one : two); } for (const t of [-0.4, 0.4]) b.box(x + t * s, y + 0.7 * s, z + 0.3 * s, 0.06 * s, 1 * s, 0.06 * s, PLANK); b.box(x, y, z, 1.1 * s, 0.8 * s, 1 * s, PLANK); b.box(x, y + 0.7 * s, z, 1.2 * s, 0.14 * s, 1.1 * s, CREAM); b.glow(x, y + 1.1 * s, z, 0.36 * s, 0.4 * s, 0.36 * s, HONEY, 0.1); };
const lampPost = (b: Builder, x: number, z: number, when: number) => { b.box(x, 0, z, 0.2, 2.9, 0.2, PLANK); b.box(x - 0.36, 2.7, z, 0.9, 0.12, 0.14, PLANK); lantern(b, x - 0.7, 2.7, z, 0.46, when, '#ffc470', '#f09a60', 5.2); b.soft(() => b.box(x + 0.3, 2.3, z, 0.7, 0.4, 0.05, ROSE)); };
const cottage = (b: Builder, x: number, z: number, i: number, s = 1) => b.at(x, 0, z, () => house(b, 0, 0, { w: 4, d: 4.2, h: 4, wall: [SAIL, '#a8a0c8', '#c8a8a8'][i % 3], trim: '#7a607c', roof: [ROSE, BLUE, GOLD][i % 3], tip: ['#d08a9c', '#7c9cc8', '#e0bc80'][i % 3], door: '#8a5f58', chimney: true, lit: 0.8 }), 0, s);
const edge = (b: Builder) => { scatter(b, 15, 0.7, 2.7, (x, z, i) => (i % 4 === 0 ? puff(b, x, -0.1, z, 0.3 + b.random() * 0.15) : i % 4 === 2 ? flower(b, x, z, 1.1, GRASS[0], [ROSE, GOLD, BLUE][i % 3], CREAM) : tuft(b, x, z, 1.1, GRASS[1], GRASS[2]))); scatter(b, 8, 7.4, 11, (x, z, i) => (i % 2 ? puff(b, x, -0.2, z, 0.7 + b.random() * 0.4) : bush(b, x, z, 1, LEAF[0], LEAF[1], ROSE))); };
const behind = (b: Builder, i: number) => {
  if (i % 2) mill(b, 13.4, -6, 1.2, i * 0.3); else cottage(b, 13.2, -6, i, 1.15); cottage(b, 14, -18, i + 1, 1.3); tree(b, 11.4, -12, 1.4, LEAF, '#6a5068'); puff(b, 17.6, 0, -11, 1.8); puff(b, 18, 0, -22, 2); puff(b, 21, 0, -3, 2.4);
  b.at(24, 3.4 + (i % 3), -9, () => { island(b, 0, 0, 0, 8, 6); cottage(b, 0.6, 0, i + 2, 0.9); tree(b, -2.8, 0.6, 0.9, LEAF, '#6a5068'); for (let k = 0; k < 6; k++) b.box(-3.6 + Math.sin(k) * 0.12, -k * 0.7 - 0.6, 2.4, 0.5, 0.72, 0.2, k % 2 ? '#8ab4d0' : '#a4c8dc'); }); // a waterfall into the clouds
  b.at(29, 6.5 - (i % 2) * 2, -20, () => { island(b, 0, 0, 0, 7, 6); tree(b, 0, 0, 1.5, LEAF, '#6a5068'); }); balloon(b, 19.5, 5 + (i % 3), -15, 1.2, [ROSE, BLUE, GOLD][i % 3], CREAM); puff(b, 31, 0, -8, 4); puff(b, 33, 0, -18, 4.6);
};

export const sky: Place = {
  id: 'sky',
  sky(p) {
    p.bands(['#1a1c4a', '#23265a', '#30316a', '#403e7a', '#564c88', '#705a92', '#906c98', '#b4809a', '#d49a9a', '#ecb89c']);
    p.stars(170, 80, '#7a7ab8', '#f0e8ff', 21);
    p.disc('#f0d0a0', 150, 100, 9); p.disc('#e0b08a', 150, 100, 9, 2); p.r('#c49ab0', 132, 101, 36, 1); p.r('#e8c4a8', 134, 100, 32, 0.5); // a moon with a ring
    for (const [x, y, w, h] of [[40, 94, 60, 3], [104, 101, 40, 2], [190, 92, 70, 3], [250, 100, 60, 3], [14, 104, 50, 3], [150, 108, 70, 3]] as const) { p.cloud('#a884a8', x, y + 1, w, h); p.cloud('#c89cac', x + 2, y, w * 0.8, h * 0.7); }
    for (let i = 0; i < 24; i++) p.cloud(i % 2 ? '#8a78ae' : '#a08cba', i * 14 - 8, 113 + hash(i, 3) * 4, 26, 4);
  },
  clouds: ['#b894b0', '#d8b0b4'],
  haze: '#8c78ac', above: '#b8b4ec', below: '#70588c', sun: '#ffdcc0', from: [-0.3, 0.8, 0.55], floor: '#7a72ac', lamp: '#ffb890',
  ground(u, v) { // grass near the pier, then nothing but clouds
    const n = cloudy(u, v, 5, 3), shore = 9 + cloudy(u, v, 8, 7) * 5, fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)), c = cloudy(u, v, 3, 5) * 0.6 + cloudy(u, v, 7, 2) * 0.4;
    if (u < shore) { if (u > shore - 0.5) return '#5a5078'; if (n < 0.34 && u > 1) return c > 0.5 ? '#9288c0' : '#8078b0'; return Math.abs(u - 3.6) < 0.55 ? (v % 1.1 < 0.8 ? '#a08a94' : '#5a8a84') : fine > 0.88 ? '#84b494' : n > 0.6 ? '#5f9488' : '#50847f'; }
    return c > 0.62 ? '#b4a8d8' : c > 0.52 ? '#a096ca' : c > 0.42 ? '#8c84bc' : '#7a74ae';
  },
  path(u, v) { const row = Math.floor(v / 0.8), k = hash(row, 5); return v % 0.8 < 0.12 ? '#5a4664' : hash(Math.floor(u / 0.32), row) > 0.93 ? '#6a5068' : k > 0.6 ? '#9a7c80' : k > 0.3 ? '#8e7078' : '#836872'; },
  surface: 5,
  curb(b) { b.box(0.2, 0, -12, 0.4, 0.2, 24, '#836872'); for (let i = 3; i < 10; i++) { b.box(0.24, 0, -i * 2 - 1, 0.26, 0.72, 0.26, PLANK); // open where two stretches meet: in the menus Smidge stands there
     b.box(0.24, 0.72, -i * 2 - 1, 0.34, 0.1, 0.34, CREAM); if (i < 9) b.box(0.24, 0.42, -i * 2 - 2, 0.08, 0.1, 1.8, SAIL); if (i % 3 === 0) { b.glow(0.24, 0.82, -i * 2 - 1, 0.24, 0.24, 0.24, HONEY, 0.1 + i * 0.05); b.light(0.24, 1, -i * 2 - 1, 2.4, HONEY, 0.55); } } },
  stretches: [
    (b) => { edge(b); behind(b, 0); mill(b, 5.8, -6.4, 0.85, 0.4); lampPost(b, 2.9, -11.8, 0.1); balloon(b, 5.6, 0.5, -17.6, 1, ROSE, CREAM); crate(b, 3.8, -20, 0.8, 0, PLANK, SAIL); crate(b, 4.6, -20.4, 0.6, 0, PLANK, SAIL); fence(b, 7.8, -22, -13, PLANK); },
    (b) => { edge(b); behind(b, 1); b.at(5.4, 0, -6.6, () => { b.box(0, 0, 0, 3.6, 0.9, 1.6, PLANK); b.box(0, 0.7, 0, 4, 0.3, 1.9, '#8a6a70'); b.box(2.1, 0.5, 0, 0.8, 0.7, 1.2, PLANK); b.box(0, 1, 0, 0.2, 3.6, 0.2, '#8a6a70'); b.soft(() => { b.box(0.75, 1.6, 0, 1.4, 2.4, 0.08, SAIL); b.box(-0.6, 2, 0, 0.9, 1.7, 0.08, ROSE); b.box(0.4, 4.4, 0, 0.7, 0.36, 0.06, GOLD); }, 0.6); lantern(b, -1.7, 2, 0.6, 0.36, 0.1); b.box(-1.7, 0.9, 0.6, 0.1, 1.1, 0.1, PLANK); }, -0.6); lampPost(b, 2.9, -12.4, 0.2); tree(b, 6, -17.4, 1.3, LEAF, '#6a5068'); b.box(4.3, 0.42, -17, 0.6, 0.12, 2, PLANK); for (const z of [-16.2, -17.8]) b.box(4.3, 0, z, 0.5, 0.42, 0.14, PLANK); },
    (b) => { edge(b); behind(b, 2); balloon(b, 5.8, 0.6, -6, 1.1, BLUE, CREAM); lampPost(b, 2.9, -11, 0.15); b.at(5.6, 0, -17.6, () => { for (let i = 0; i < 5; i++) { b.box(0, i * 0.9, 0, 0.24, 0.9, 0.24, PLANK); } for (const [y, t, c] of [[3.6, 0.5, ROSE], [2.9, -0.4, BLUE], [2.2, 0.4, GOLD]] as const) { b.box(t, y, 0.16, 1.7, 0.5, 0.1, c); b.box(t + Math.sign(t) * 1, y + 0.1, 0.16, 0.4, 0.3, 0.1, c); } b.glow(0, 4.6, 0, 0.5, 0.5, 0.5, HONEY, 0.05); b.light(0, 4, 0.6, 5.4, HONEY, 0.8); }, -0.5); barrel(b, 4, -20.6, 0.9, PLANK); },
    (b) => { edge(b); behind(b, 3); b.at(5.4, 0, -6.4, () => { b.box(0, 0, 0, 4.4, 0.3, 3.4, PLANK); for (const [x, z] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) b.box(x, 0.3, z, 0.18, 2.6, 0.18, PLANK); for (let i = 0; i < 9; i++) b.box((i - 4) * 0.55, 2.9, 0, 0.55, 0.18, 4, i % 2 ? SAIL : BLUE); b.box(-0.8, 0.3, 0, 0.9, 0.8, 0.9, SAIL); b.box(1, 0.3, 0.3, 0.5, 0.5, 0.5, ROSE); b.box(1, 0.3, -0.7, 0.5, 0.5, 0.5, ROSE); lantern(b, 0, 2.8, 0.8, 0.5, 0.05); lantern(b, 1.8, 2.8, 1.8, 0.34, 0.3); }, -0.5); lampPost(b, 2.9, -11.4, 0.25); mill(b, 6, -18, 0.8, 0.9); },
    (b) => { edge(b); behind(b, 4); tree(b, 5.6, -5.4, 1.2, LEAF, '#6a5068'); tree(b, 7.4, -8, 1, LEAF, '#6a5068'); lamps(b, 3, 2.9, -4, 3, 2.9, -11, 8, 0.2, [HONEY, '#f0a070']); b.box(3, 0, -4, 0.16, 3, 0.16, PLANK); b.box(3, 0, -11, 0.16, 3, 0.16, PLANK); balloon(b, 5.6, 0.4, -17.4, 1, GOLD, ROSE); lampPost(b, 2.9, -20.6, 0.2); },
    (b) => { edge(b); behind(b, 5); b.at(5.6, 0, -7, () => { b.box(0, 0, 0, 2.6, 3.4, 2.6, SAIL); b.box(0, 3.4, 0, 3.2, 0.3, 3.2, '#7a607c'); b.box(0, 3.7, 0, 1.6, 1, 1.6, SAIL); b.box(0, 4.7, 0, 2, 0.3, 2, BLUE); b.box(0, 5, 0, 1.2, 0.5, 1.2, BLUE); b.box(0, 5.5, 0, 0.12, 1, 0.12, PLANK); b.glow(0, 3.9, 0.86, 0.9, 0.6, 0.1, HONEY, 0.05); b.box(0, 1.4, 1.36, 1.5, 1.5, 0.1, '#f0e4d8'); b.box(0, 2.1, 1.44, 0.1, 0.6, 0.06, '#5a4664'); b.box(0.2, 2.1, 1.44, 0.4, 0.1, 0.06, '#5a4664'); b.light(0, 3, 2, 5, HONEY, 0.7); }, -0.7); lampPost(b, 2.9, -12, 0.1); puff(b, 5.6, 0.2, -17, 1); puff(b, 7, 0, -20, 1.3); barrel(b, 4, -14.6, 0.8, PLANK); } // the pier's clock
  ],
  skyline(b) {
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (15 + n * 6.4 + b.random() * 3), y = 4 + b.random() * 12, z = -84 - b.random() * 14, w = 9 + b.random() * 6; island(b, x, y, z, w, 6, 0.9); b.at(x, y + 0.9, z, () => { if (i % 3 === 0) { cottage(b, -1, 0, i, 1.2); cottage(b, 3.4, -0.6, i + 1, 0.9); } else if (i % 3 === 1) { tree(b, -1.5, 0, 1.8, LEAF, '#6a5068'); tree(b, 2.6, 0, 1.4, LEAF, '#6a5068'); } else mill(b, 0, 0, 1.3, i); }); }
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; puff(b, s * (5 + (i >> 1) * 6.4 + b.random() * 2), -0.8, -80 - b.random() * 14, 3 + b.random() * 2.6); }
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
    for (const s of [-1, 1]) { b.box(s * 12.6, 0, -3, 0.7, 13.6, 0.7, PLANK); b.box(s * 12.6, 13.4, -3, 1, 0.5, 1, GOLD); for (let i = 0; i < 9; i++) b.soft(() => b.box(s * (12 - i * 0.72 - 0.6), 3.6 + i * 0.72, -3.2, 0.74, 9 - i * 0.86, 0.12, i % 2 ? SAIL : ROSE), 0.4); lamps(b, s * 12.6, 13, -2.4, 0, 11.4, -2.4, 11, 0.05, [HONEY, '#f0a070'], 1.4); }
    for (let i = 0; i < 11; i++) puff(b, (i - 5) * 2.7, -0.2 + Math.abs(i - 5) * 0.34, -4.6, 1.25); for (const s of [-1, 1]) { balloon(b, s * 7.6, 4.2, -4.4, 1.25, s > 0 ? BLUE : GOLD, CREAM); lantern(b, s * 10.4, 5, -1.6, 1, 0.1, '#ffc470', '#f09a60', 7); }
    picture(b, 0, 7.4, -4.6, 0.62, ['....##....', '...####...', '.########.', '##########', '.########.', '...####...', '....##....'], { '#': GOLD }, 0.1, 0.3); // the pier's compass star
    b.box(0, 13, -3, 25, 0.4, 0.4, PLANK); for (let i = 0; i < 13; i++) b.soft(() => b.box((i - 6) * 1.9, 12.2, -3, 0.9, 0.8, 0.08, [ROSE, GOLD, BLUE][i % 3]), 0.5);
  }
};
