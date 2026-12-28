// The mushroom forest: a village between giant toadstools. A snail as big as a hill sleeps behind it, with houses on its shell.
import { cloudy, hash, type Builder } from './build';
import { bridge, bush, canal, crate, CREAM, fence, flower, hill, HONEY, lamps, lantern, pine, roofing, scatter, steam, stone, tree, tuft } from './kit';
import { person } from './people';
import { perch, type Place } from './place';

const LEAF = ['#25504c', '#33695a', '#58906a'] as const, TEAL = ['#23495a', '#2f6270', '#5a9490'] as const, STEM = '#cbbca4', SHADE = '#a08f86', BARK = '#3e382e', GLOW = '#8fe0c0';
const PLANK = '#8a6250', TIMBER = '#6a4a48', RAIL = '#7a5f5c', ROCK = ['#4d5a6b', '#5b687c', '#6b8a7c'] as const, WARM = '#ffbe6a';
const CAPS = [['#8a4a8e', '#a864aa', '#f0b0f0'], ['#b4502e', '#d07038', '#ffcf88'], ['#2f7490', '#4496ac', '#a8f4ec'], ['#a03c50', '#c05468', '#ffb8b0']] as const;

// A block with its corners cut off, so stems, caps and trunks look round
const round = (b: Builder, x: number, y: number, z: number, w: number, h: number, d: number, c: string, shade = 1) => { b.box(x, y, z, w, h, d * 0.56, c, shade); b.box(x, y, z, w * 0.56, h - 0.01, d, c, shade); b.box(x, y, z, w * 0.82, h - 0.02, d * 0.82, c, shade); };
// The caps: a wide one like an umbrella, and a tall one like a bell. Each row is width and height
const WIDE = [[3.7, 0.4], [3.4, 0.4], [2.7, 0.36], [1.6, 0.26]], BELL = [[3.1, 0.42], [2.9, 0.5], [2.4, 0.5], [1.7, 0.46], [0.9, 0.36]];
const SPOTS = [[-0.2, 0.17], [0.04], [-0.12, 0.2], [0.02], []];
// A toadstool with gills, dots and a skirt. In the big ones somebody lives: doors and windows always have the size of the people
function toad(b: Builder, x: number, z: number, s: number, kind: number, home = false) {
  const [low, mid, dot] = CAPS[kind % 4], bell = kind % 2 === 1, w = 1.2 * s, h = (home ? 2.5 : 1.6) * s, skirt = h * 0.84;
  round(b, x, 0, z, w, h, w, STEM); round(b, x, 0, z, w * 1.24, 0.3 * s, w * 1.24, SHADE); round(b, x, skirt, z, w * 1.36, 0.1 * s, w * 1.36, '#b8a894');
  let y = h, wide = (bell ? BELL : WIDE)[0][0]; round(b, x, h - 0.12 * s, z, wide * 0.84 * s, 0.14 * s, wide * 0.8 * s, '#e0cba8', 0.78); b.light(x - wide * 0.3 * s, h - 0.4 * s, z + wide * 0.36 * s, 2.6 * s, dot, 0.42);
  (bell ? BELL : WIDE).forEach(([across, tall], k) => {
    wide = across * s; round(b, x, y - (k ? 0 : 0.14 * s), z, wide, (tall + (k ? 0.01 : 0.14)) * s, wide * 0.94, k === 0 ? low : mid, k > 2 ? 1.12 : 1);
    for (const t of SPOTS[k]) { const q = (0.44 - k * 0.06) * s; b.lights('breathe', () => { b.glow(x + t * wide, y + 0.03 * s, z + wide * 0.47, q, q * 0.62, 0.12 * s, dot, 0.02 + k * 0.1, 0.62); b.glow(x - wide / 2, y + 0.03 * s, z + (t + 0.05) * wide, 0.12 * s, q * 0.62, q, dot, 0.02 + k * 0.1, 0.62); }); }
    y += tall * s;
  });
  if (!home) return;
  const door = Math.min(1.9, h * 0.44), a = Math.min(0.84, w * 0.42), face = x - w / 2;
  b.box(face - 0.02, 0, z, 0.14, door + 0.14, door * 0.6 + 0.24, RAIL); b.box(face - 0.06, 0, z, 0.14, door, door * 0.6, '#6b4a42'); b.box(face - 0.14, 0, z, 0.06, door * 0.94, 0.06, TIMBER); b.glow(face - 0.12, door * 0.62, z, 0.06, 0.3, 0.34, HONEY, 0.1);
  b.box(face - 0.42, 0, z, 0.8, 0.16, door * 0.6 + 0.5, '#636e6c'); b.box(face - 0.3, door + 0.14, z, 0.6, 0.1, door * 0.6 + 0.5, low); // a step, and a little roof over the door
  for (let r = 0, up = 1; up + a + 0.12 < skirt; r++, up += 1.9) for (const front of [true, false]) {
    if (!front && up < door + 0.3) continue;
    const px = front ? x : face, pz = front ? z + w / 2 : z;
    b.box(px, up - 0.1, pz, front ? a + 0.2 : 0.1, a + 0.2, front ? 0.1 : a + 0.2, RAIL); b.glow(px, up, pz, front ? a : 0.16, a, front ? 0.16 : a, WARM, 0.05 + b.random() * 0.7); b.box(px, up, pz, front ? 0.07 : 0.2, a, front ? 0.2 : 0.07, RAIL); b.box(px, up - 0.14, pz, front ? a + 0.34 : 0.34, 0.14, front ? 0.34 : a + 0.34, r % 2 ? RAIL : TIMBER);
    if (!r && front) for (const t of [-0.3, 0, 0.3]) b.box(px + t * a * 1.2, up, pz + 0.13, 0.16, 0.14, 0.12, t ? dot : LEAF[2]);
  }
  b.box(x + 0.62 * s, h + 0.8 * s, z - 0.3 * s, 0.44, (bell ? 1.4 : 0.9) * s, 0.44, SHADE); b.box(x + 0.62 * s, h + (bell ? 2.2 : 1.7) * s, z - 0.3 * s, 0.62, 0.14, 0.62, RAIL); b.light(x - 1.2 * s, 1.4, z + 1.1 * s, 5, '#ffb060', 0.7);
}
const sprouts = (b: Builder, x: number, z: number, s: number) => { for (let i = 0; i < 4; i++) { const px = x + (b.random() - 0.5) * 1.4 * s, pz = z + (b.random() - 0.5) * 1.2 * s, h = (0.3 + b.random() * 0.5) * s; b.box(px, 0, pz, 0.12 * s, h, 0.12 * s, STEM); b.lights('breathe', () => b.glow(px, h, pz, 0.42 * s, 0.16 * s, 0.42 * s, i % 2 ? GLOW : '#7ac8d0', 0.02 + b.random() * 0.4, 0.85)); } b.light(x, 0.6, z + 0.2, 2.6 * s, GLOW, 0.4); };
const fern = (b: Builder, x: number, z: number, s: number) => b.soft(() => { for (let i = 0; i < 5; i++) { const a = i * 1.26; b.box(x + Math.cos(a) * 0.3 * s, 0.1 * s, z + Math.sin(a) * 0.3 * s, 0.5 * s, 0.12 * s, 0.5 * s, LEAF[1]); b.box(x + Math.cos(a) * 0.6 * s, 0.28 * s, z + Math.sin(a) * 0.6 * s, 0.34 * s, 0.1 * s, 0.34 * s, LEAF[2]); } });
const brush = (b: Builder, ...at: [number, number][]) => { for (const [x, z] of at) { bush(b, x, z, 1.2, LEAF[0], LEAF[1], '#d08a9a'); fern(b, x - 0.9, z + 1, 1); } };
const pole = (b: Builder, x: number, z: number, h = 2.3) => { b.box(x, 0, z, 0.3, 0.2, 0.3, TIMBER); b.box(x, 0, z, 0.14, h, 0.14, BARK); lantern(b, x, h - 0.1, z, 0.42, 0.1); };
const verge = (b: Builder) => {
  scatter(b, 20, 0.6, 2.7, (x, z, i) => (i % 5 === 0 ? flower(b, x, z, 1, LEAF[1], ['#c98ab8', '#e0c08a', '#8ab8d8'][i % 3], CREAM) : i % 5 === 3 ? stone(b, x, z, 0.35, '#4d5a6b', '#5f7a72') : tuft(b, x, z, 1 + b.random() * 0.6, LEAF[1], LEAF[2])));
};
// Far behind everything: toadstools as high as churches, and hills
const giants = (b: Builder, i: number) => { const s = i % 2 ? -1 : 1; toad(b, 25.5, -12 + s * 6.4, 4.8, i + 3); toad(b, 27.5, -12 - s * 6, 5.4, i); hill(b, 32.6, -12, 10, 23, 6 + (i % 3) * 2, ['#1f4048', '#285052', '#35655c']); };
// The dark wood: only trees, for scenes that want to be quiet
const wood = (b: Builder, i: number) => { giants(b, i); for (const [x, z, s] of [[12.4, -3.4, 1.7], [15.4, -7.4, 2.3], [13.2, -12.6, 1.8], [16.4, -16, 2.5], [12.8, -20.8, 2], [20.4, -11.4, 2.8], [20, -21, 2.6]]) pine(b, x, i % 2 ? -24 - z : z, s, TEAL, BARK); };
// A neighbour lives at the edge of the wood, at z
const neighbour = (b: Builder, i: number, z: number, s = 2.2) => { giants(b, i); toad(b, 14.2, z, s, i, true); const o = z < -12 ? 1 : -1; tree(b, 13, z + o * 8, 1.6, LEAF, BARK); pine(b, 16.4, z + o * 11, 2.2, TEAL, BARK); pine(b, 19.4, z + o * 5, 2.8, TEAL, BARK); for (let k = 0; k < 5; k++) b.box(4.6 + k * 1.5, 0, z + (k % 2) * 0.3, 0.9, 0.08, 0.9, k % 2 ? '#636e6c' : '#707c7b'); };
const lily = (b: Builder, x: number, z: number, s: number, bloom = true) => { b.box(x, 0.13, z, s, 0.06, s * 0.9, LEAF[2]); if (bloom) { b.box(x, 0.18, z, 0.32, 0.16, 0.32, '#e0a8c0'); b.box(x, 0.3, z, 0.14, 0.08, 0.14, HONEY); } };

// A camp in the dark wood: a tent, a fire with a kettle, and logs to sit on
const camp = (b: Builder) => {
  verge(b); wood(b, 0); const x = 5.6, z = -11.4;
  for (let i = 0; i < 9; i++) { const a = i * 0.698; stone(b, x + Math.cos(a) * 0.95, z + Math.sin(a) * 0.95, 0.44); } b.box(x, 0.05, z, 1.2, 0.2, 0.26, BARK); b.box(x, 0.12, z, 0.26, 0.2, 1.2, BARK);
  b.lights('fire', () => { b.glow(x, 0.25, z, 0.8, 0.4, 0.8, '#ff8a3f', 0); b.glow(x, 0.6, z, 0.5, 0.36, 0.5, '#ffa850', 0); b.glow(x, 0.92, z, 0.24, 0.3, 0.24, '#ffd080', 0); }); steam(b, x, 1.88, z, '#8aa89c', 1.1); person(b, 'capling', '#9ccaa4', 'guitar', 4.6, z + 1.9, 0.3); person(b, 'sprig', '#dcc894', 'wait', 4.4, z - 1.7, 0.9, 1); b.light(x, 1, z, 7, '#ff9a4a', 1);
  for (const s of [-1, 1]) { b.box(x, 0, z + s * 1.15, 0.12, 2.2, 0.12, TIMBER); b.box(x, 2.1, z + s * 1.15, 0.12, 0.3, 0.24, TIMBER); } b.box(x, 2.06, z, 0.12, 0.12, 2.6, TIMBER); b.box(x, 1.8, z, 0.05, 0.3, 0.05, '#2c3440'); b.box(x, 1.36, z, 0.6, 0.46, 0.6, '#3c4654'); b.box(x, 1.8, z, 0.66, 0.08, 0.66, '#55627a'); // the kettle
  for (const [dx, dz, t] of [[-0.3, 2.9, 1.5], [-0.3, -2.9, 1.65]]) b.at(x + dx, 0, z + dz, () => { b.box(0, 0.05, 0, 0.62, 0.56, 2.3, TIMBER); b.box(0, 0.12, 1.16, 0.46, 0.42, 0.06, '#c9a888'); b.box(0.1, 0.6, -0.5, 0.4, 0.06, 0.7, LEAF[1]); }, t);
  b.at(9.4, 0, z, () => { // the tent opens towards the fire
    for (let i = 0; i < 9; i++) { const w = 4 * (1 - i / 9.6); b.box(0, i * 0.3, -0.2, w, 0.32, 3.6, i % 3 === 2 ? '#c9b896' : '#a8644e', i % 2 ? 0.95 : 1.05); if (i < 7) b.glow(0, i * 0.3, 1.6, w - 0.9, 0.31, 0.1, i < 2 ? '#e08a48' : '#b86a40', 0.05, 0.62); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box(s * (1.72 - i * 0.2), i * 0.3, 1.66, 0.3, 0.32, 0.12, '#c9b896'); b.box(0, 0, 1.7, 0.1, 3, 0.1, TIMBER); b.box(0, 0, 2.3, 2, 0.08, 1.2, '#5a7c78'); b.soft(() => b.box(0.35, 2.7, 1.7, 0.6, 0.3, 0.06, '#d8b060')); b.light(0, 1, 2, 3.4, '#ffa050', 0.6);
  }, -Math.PI / 2);
  crate(b, 8, -7.6, 0.8, 0, TIMBER, PLANK); crate(b, 8.9, -7.4, 0.7, 0, TIMBER, PLANK); for (let i = 0; i < 6; i++) b.box(7.4 + (i % 3) * 0.44, i > 2 ? 0.4 : 0, -16.4, 0.4, 0.4, 1.4, i % 2 ? TIMBER : '#7a5650'); // firewood
  brush(b, [9.6, -3.4], [8.8, -20.6]); toad(b, 5, -20.6, 0.7, 2); toad(b, 6.2, -21.6, 0.5, 2); sprouts(b, 6.4, -3.6, 1);
};
// A pond with a jetty and a rowing boat, under a willow
const pond = (b: Builder) => {
  verge(b); neighbour(b, 1, -19.4, 1.9); const x = 8, z = -9;
  for (const [w, d, k] of [[7, 4.4, 0], [5.8, 7, 0.01], [3.6, 8.4, 0.02]]) b.glow(x, 0.01 + k, z, w, 0.1, d, '#2f6a80', 0.02, 0.8); for (let i = 0; i < 9; i++) b.glow(x + (hash(i, 5) - 0.5) * 4.4, 0.08, z + (hash(i, 8) - 0.5) * 6, 0.6 + hash(i, 3) * 0.6, 0.07, 0.12, '#8fd0d0', hash(i, 1) * 0.6, 0.8);
  for (let i = 0; i < 22; i++) { const a = i * 0.2856 + 0.1, c = Math.cos(a); if (c < -0.86) continue; stone(b, x + c * 3.6, z + Math.sin(a) * 4.2, 0.5 + hash(i, 2) * 0.45, ROCK[0], ROCK[2]); }
  for (const [dx, dz, s] of [[1.6, 2, 0.9], [2.2, 1.2, 0.6], [0.4, 2.9, 0.7], [1.4, -2.6, 0.9], [2.4, -1.9, 0.6]]) lily(b, x + dx, z + dz, s, s > 0.8);
  for (let i = 0; i < 6; i++) b.box(4 + i * 0.52, 0.34, z, 0.48, 0.12, 1.5, i % 2 ? PLANK : '#9a7058'); for (const px of [4.4, 6.7]) for (const s of [-1, 1]) b.box(px, 0, z + s * 0.72, 0.18, px > 5 ? 1.1 : 0.7, 0.18, TIMBER); b.box(3.8, 0, z, 0.5, 0.2, 1.4, TIMBER); b.box(6.7, 0, z - 0.72, 0.14, 2.3, 0.14, TIMBER); lantern(b, 6.7, 2.2, z - 0.72, 0.42, 0.1);
  b.at(7.7, 0.06, z + 1.75, () => { b.box(0, 0, 0, 2.3, 0.2, 0.9, TIMBER); for (const s of [-1, 1]) { b.box(0, 0.1, s * 0.5, 2.4, 0.42, 0.12, '#a3573f'); b.box(s * 1.24, 0.12, 0, 0.16, 0.5, 0.8, '#a3573f'); } b.box(-1.44, 0.3, 0, 0.3, 0.36, 0.4, '#a3573f'); for (const t of [-0.45, 0.5]) b.box(t, 0.3, 0, 0.34, 0.08, 0.94, PLANK); b.box(0.1, 0.52, 0.1, 0.1, 0.07, 2.1, CREAM); }, 0.2);
  b.box(11.9, 0, -5.4, 0.8, 3.8, 0.8, BARK); round(b, 11.9, 0, -5.4, 1.5, 0.3, 1.4, BARK); b.soft(() => { round(b, 11.7, 3.5, -5.4, 4.6, 0.9, 4.2, LEAF[1]); round(b, 11.8, 4.3, -5.4, 3.4, 0.7, 3.2, LEAF[2]); for (let i = 0; i < 17; i++) { const a = 1.35 + i * 0.26, h = 1.2 + hash(i, 6) * 1.7; b.box(11.7 + Math.cos(a) * 2.1, 3.7 - h, -5.4 + Math.sin(a) * 1.95, 0.3, h, 0.3, LEAF[i % 3 ? 1 : 2], 0.92); } }, 0.5); // the willow
  for (let i = 0; i < 7; i++) { const px = 9.4 + b.random() * 1.6, pz = -13.6 + b.random(); b.soft(() => { b.box(px, 0, pz, 0.09, 1.6, 0.09, LEAF[2]); b.box(px, 1.35, pz, 0.18, 0.46, 0.18, '#7a5548'); }); }
  brush(b, [9.8, -21.8]); toad(b, 4.8, -16.6, 0.8, 0); toad(b, 5.8, -15.8, 0.5, 0); b.at(0, 0.44, 0, () => person(b, 'sprig', '#d09478', 'fish', 5.6, -8.7, 0.9, 1.05));
};
// A tea party at a long table, with little toadstools as chairs
const tea = (b: Builder) => {
  verge(b); neighbour(b, 2, -5.4, 2.1); const x = 6.6, z = -13.4;
  b.box(x, 0.98, z, 1.9, 0.2, 7, PLANK); b.box(x, 1.18, z, 0.9, 0.03, 7.3, CREAM); for (const s of [-2.4, 2.4]) { round(b, x, 0, z + s, 1.1, 1, 1.1, TIMBER); round(b, x, 0, z + s, 1.5, 0.24, 1.4, BARK); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const pz = z - 2.55 + i * 1.7, [low, mid] = CAPS[(i + (s > 0 ? 2 : 0)) % 4], px = x + s * 1.65; b.box(px, 0, pz, 0.34, 0.5, 0.34, STEM); round(b, px, 0.46, pz, 0.94, 0.16, 0.94, low); round(b, px, 0.6, pz, 0.66, 0.1, 0.66, mid); b.box(x + s * 0.68, 1.18, pz, 0.36, 0.04, 0.36, CREAM); b.box(x + s * 0.68, 1.22, pz, 0.2, 0.18, 0.2, ['#c9686a', '#7ac8d0'][(i + s + 2) % 2]); }
  person(b, 'moth', '#b4a8d8', 'wait', x + 1.7, z - 0.85, -1.2, 1, 0.3); person(b, 'capling', '#dcc894', 'keeper', x - 2.5, z + 3, 0.2, 1.1); steam(b, x, 1.8, z + 0.9, '#a8c8b8', 0.7); round(b, x, 1.2, z + 0.9, 0.6, 0.5, 0.6, '#7a9ab8'); b.box(x, 1.7, z + 0.9, 0.3, 0.12, 0.3, '#5277a8'); b.box(x - 0.42, 1.4, z + 0.9, 0.3, 0.12, 0.14, '#7a9ab8'); // the pot, and a cake with a candle
  round(b, x, 1.2, z - 0.9, 0.9, 0.34, 0.9, '#c98a7a'); round(b, x, 1.5, z - 0.9, 0.66, 0.26, 0.66, CREAM); b.box(x, 1.74, z - 0.9, 0.1, 0.24, 0.1, '#c9686a'); b.glow(x, 1.98, z - 0.9, 0.12, 0.16, 0.12, HONEY, 0); round(b, x, 1.2, z + 2.8, 0.7, 0.2, 0.7, '#d8b060'); round(b, x, 1.2, z - 2.7, 0.6, 0.3, 0.6, '#ad5f78');
  for (const [px, pz] of [[4.2, z + 4.3], [9, z + 4.3], [4.2, z - 4.3], [9, z - 4.3]]) { b.box(px, 0, pz, 0.34, 0.24, 0.34, TIMBER); b.box(px, 0, pz, 0.16, 3.5, 0.16, BARK); } for (const px of [4.2, 9]) lamps(b, px, 3.4, z - 4.3, px, 3.4, z + 4.3, 12, 0.15, px > 5 ? [HONEY, GLOW] : [HONEY, '#ff9a5e']); for (const s of [-1, 1]) lamps(b, 4.2, 3.4, z + s * 4.3, 9, 3.4, z + s * 4.3, 7, 0.3, undefined, 0.5); b.light(x, 2.6, z, 6, '#ffc070', 0.8);
  brush(b, [10.4, -21], [9, -2.4]); sprouts(b, 10.6, -13.4, 1.1);
};
// A shop below a big toadstool: its cap is the roof
const stand = (b: Builder) => {
  verge(b); wood(b, 3); const z = -11.6, x = 7.9; toad(b, x, z, 2.2, 1);
  b.at(5.7, 0, z, () => {
    b.box(0, 0, 0, 5, 1.05, 0.8, TIMBER); b.box(0, 1.05, 0.05, 5.3, 0.14, 1.1, PLANK); for (let i = 0; i < 7; i++) b.box((i - 3) * 0.72, 0.1, 0.42, 0.56, 0.82, 0.06, '#7a5650');
    for (const [i, c] of ['#c9686a', '#7ac8d0', '#d8b060', '#7fa890', '#a07ab0', '#c98a5a'].entries()) { const h = 0.3 + (i % 3) * 0.12; b.box((i - 2.5) * 0.78, 1.19, 0.1, 0.4, h, 0.4, c); b.box((i - 2.5) * 0.78, 1.19 + h, 0.1, 0.18, 0.16, 0.18, CREAM); }
    for (const s of [-1, 1]) { b.box(s * 2.5, 0, -0.5, 0.16, 3.5, 0.16, BARK); b.box(s * 2.3, 1.19, -0.1, 0.1, 2.3, 0.1, BARK); } b.box(0, 3.28, -0.3, 5.3, 0.16, 0.16, BARK); for (const y of [1.75, 2.5]) { b.box(0, y, -1.0, 4.9, 0.1, 0.6, PLANK); for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 0) b.box((i - 4) * 0.52, y + 0.1, -0.95, 0.3, 0.26 + hash(i, y) * 0.2, 0.3, ['#c9686a', '#5a8c90', '#d8b060', '#a07ab0'][(i + (y > 2 ? 1 : 0)) % 4]); }
    for (const s of [-1, 1]) b.box(s * 2.44, 0, -1, 0.12, 2.7, 0.6, TIMBER); person(b, 'sprig', '#9ccaa4', 'keeper', 0.3, -0.42, 0, 1.2, 0.5); for (const [t, w] of [[-1.7, 0.1], [0, 0.25], [1.7, 0.15]]) lantern(b, t, 3.3, 0, 0.42, w); b.light(0, 2, 1.6, 6, '#ffb860', 0.8);
  }, -Math.PI / 2);
  crate(b, 5, -16.2, 0.9, 0, TIMBER, PLANK); crate(b, 5.2, -17.2, 0.8, 0, TIMBER, PLANK); crate(b, 5.1, -16.7, 0.7, 0.86, TIMBER, PLANK); for (let i = 0; i < 3; i++) { const pz = -6.4 + i * 0.86; b.box(4.9, 0, pz, 0.7, 0.4, 0.7, PLANK); for (let k = 0; k < 4; k++) b.box(4.74 + (k % 2) * 0.32, 0.38, pz - 0.16 + (k >> 1) * 0.32, 0.26, 0.16, 0.26, CAPS[i + 1][1]); } // baskets
  pole(b, 3.9, -21); brush(b, [8.6, -21.6], [9.4, -3]); sprouts(b, 5.2, -2.8, 0.9);
};
// Nobody knows who built this gate. At night it still shines
const gate = (b: Builder) => {
  verge(b); wood(b, 4); b.at(7.9, 0, -12, () => {
    round(b, 0, 0, 0, 8.4, 0.3, 5.6, ROCK[0]); round(b, 0, 0.3, -0.2, 6.6, 0.3, 4.2, ROCK[1]); for (const [w, y, d] of [[3.4, 0, 3.4], [2.8, 0.3, 2.5]]) b.box(0, y, d - 0.5, w, 0.28, 1, ROCK[2], 0.95);
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) b.box(s * (1.9 + (i % 2) * 0.06), 0.6 + i * 0.72, 0, 1.06 - (i % 2) * 0.1, 0.72, 1.1, ROCK[i % 2]); b.box(s * 1.9, 0.6, 0, 1.4, 0.24, 1.4, ROCK[0]); for (const [y, w, h] of [[1.3, 0.12, 0.5], [1.52, 0.36, 0.12], [2.2, 0.36, 0.12], [2.2, 0.12, 0.46]]) b.glow(s * 1.9, y, 0.56, w, h, 0.06, GLOW, 0.1); }
    for (const [dx, y, w] of [[1.72, 3.48, 1.2], [1.16, 3.96, 1.1], [0.5, 4.3, 0.76]]) for (const s of [-1, 1]) b.box(s * dx, y, 0, w, 0.62, 1.04, ROCK[dx > 1.5 ? 0 : 1]); b.box(0, 4.26, 0, 0.66, 0.86, 1.2, ROCK[2]); b.glow(0, 4.5, 0.62, 0.26, 0.26, 0.06, GLOW, 0.05);
    b.lights('breathe', () => { for (let i = 0; i < 12; i++) b.glow(0, 0.6 + i * 0.3, -0.1, i > 10 ? 1.4 : i > 9 ? 2 : 2.9, 0.3, 0.1, ['#2f7a88', '#3f929a', '#378690'][i % 3], 0.12, 0.75); }); person(b, 'moth', '#d8c8a0', 'camera', 1.7, 4, 2.7); for (const [x, y] of [[-0.8, 1.2], [0.5, 1.9], [-0.2, 2.8], [0.9, 3.1], [-1, 2.3]]) b.glow(x, y, 0, 0.2, 0.2, 0.06, '#d0fff0', 0.3 + y * 0.15);
    b.soft(() => { b.box(-2.2, 3.98, 0.2, 1, 0.16, 0.9, LEAF[2]); b.box(-2.4, 2.9, 0.62, 0.3, 1.1, 0.12, LEAF[2]); b.box(-1.96, 3.3, 0.62, 0.24, 0.7, 0.12, LEAF[1]); b.box(1.3, 4.56, 0.1, 0.8, 0.14, 0.9, LEAF[1]); }, 0.3); b.light(0, 1.8, 2, 7, GLOW, 0.9);
  }, -Math.PI / 2);
  for (const [x, z, h] of [[5.4, -4.6, 1.9], [9.4, -3.4, 2.7], [5.2, -19.2, 2.3], [9.2, -20.8, 1.7]]) { b.box(x, 0, z, 1, h, 0.7, ROCK[1]); b.box(x + 0.05, 0, z, 1.4, h * 0.3, 1, ROCK[0]); b.box(x, h, z, 0.84, 0.14, 0.62, LEAF[2]); b.glow(x - 0.51, h * 0.55, z, 0.06, 0.4, 0.14, GLOW, 0.35); b.glow(x, h * 0.55, z + 0.36, 0.14, 0.4, 0.06, GLOW, 0.35); } // the old stones around it
  sprouts(b, 3.9, -8.4, 0.9); sprouts(b, 4, -15.8, 0.9);
};
// A house up in a tree, with a ladder and a swing
const treehouse = (b: Builder) => {
  verge(b); neighbour(b, 5, -20, 1.7); const z = -11, OLD = '#5e4650', y = 3.4;
  round(b, 9.2, 0, z, 1.9, 7, 1.8, OLD); round(b, 9.2, 0, z, 2.7, 0.5, 2.5, OLD, 0.9); for (const [dx, dz] of [[-1.5, 0.5], [0.3, 1.6], [-0.7, -1.5]]) b.box(9.2 + dx, 0, z + dz, 0.9, 0.3, 0.7, OLD, 0.9);
  b.box(7.1, y, z, 4.4, 0.2, 5, PLANK); for (let i = 0; i < 6; i++) b.box(7.1, y + 0.2, z - 2.08 + i * 0.83, 4.4, 0.03, 0.78, i % 2 ? '#9a7058' : PLANK); for (const s of [-1.6, 1.6]) { b.box(6.9, y - 0.24, z + s, 4.4, 0.26, 0.24, TIMBER); b.box(5.3, 0, z + s, 0.26, y - 0.2, 0.26, TIMBER); b.box(8, y - 0.5, z + s * 0.4, 0.9, 0.3, 0.2, TIMBER); }
  b.box(7.5, y + 0.2, z, 2.6, 2.1, 3, '#a07a62'); for (let i = 0; i < 4; i++) { b.box(6.18, y + 0.36 + i * 0.5, z, 0.06, 0.06, 3, TIMBER); b.box(7.5, y + 0.36 + i * 0.5, z + 1.5, 2.6, 0.06, 0.06, TIMBER); } roofing(b, 7.5, y + 2.3, z, 2.6, 3, '#8f4560', '#ad5f78', '#a07a62', { front: true, window: WARM });
  b.box(6.14, y + 0.2, z - 0.6, 0.12, 1.6, 0.94, TIMBER); b.box(6.08, y + 0.2, z - 0.6, 0.12, 1.45, 0.74, '#5a8c90'); b.box(6.14, y + 0.8, z + 0.75, 0.12, 0.96, 0.96, TIMBER); b.glow(6.08, y + 0.9, z + 0.75, 0.12, 0.76, 0.76, WARM, 0.05); b.box(7.4, y + 0.8, z + 1.5, 0.96, 0.96, 0.12, TIMBER); b.glow(7.4, y + 0.9, z + 1.56, 0.76, 0.76, 0.12, WARM, 0.15);
  for (const pz of [-2.4, -0.9, 0.9, 2.4]) b.box(5, y + 0.2, z + pz, 0.12, 0.8, 0.12, RAIL); for (const s of [-1, 1]) { b.box(5, y + 0.86, z + s * 1.65, 0.12, 0.12, 1.6, RAIL); b.box(5, y + 0.5, z + s * 1.65, 0.08, 0.08, 1.6, RAIL); b.box(7, y + 0.86, z + s * 2.4, 4, 0.12, 0.12, RAIL); } for (const px of [6.2, 7.6, 8.9]) b.box(px, y + 0.2, z + 2.4, 0.12, 0.8, 0.12, RAIL);
  for (const s of [-0.4, 0.4]) b.box(4.8, 0, z + s, 0.12, y + 0.9, 0.12, PLANK); for (let i = 0; i < 9; i++) b.box(4.8, 0.3 + i * 0.4, z, 0.1, 0.1, 0.8, PLANK); // the ladder
  b.soft(() => { round(b, 10.4, 6.3, z, 7, 1.2, 8, LEAF[0]); round(b, 10.4, 7.5, z + 0.3, 6.2, 1.1, 7, LEAF[1]); round(b, 10.4, 8.6, z - 0.2, 4.4, 0.9, 5, LEAF[2]); round(b, 9.6, 5.5, z + 4.2, 2.6, 1, 2.4, LEAF[1]); round(b, 10.6, 5.6, z - 4, 3, 1.1, 2.6, LEAF[0]); for (const [y, dz, w] of [[6.9, -1.5, 0.5], [6.6, 0.3, 0.36], [7.1, 1.4, 0.4]]) b.box(6.9, y, z + dz, 0.16, 0.24, w, LEAF[2]); for (const [y, dz, w] of [[7.9, -0.7, 0.5], [8.1, 1.1, 0.36], [7.7, 0.4, 0.3]]) b.box(7.3, y, z + 0.3 + dz, 0.16, 0.24, w, LEAF[2]); }, 0.35);
  b.box(9.2, 4.9, z + 3, 0.5, 0.5, 5, OLD); b.move('swing', 9.2, 5, z + 4.4, () => { for (const s of [-0.45, 0.45]) b.box(9.2, 0.8, z + 4.4 + s, 0.05, 4.2, 0.05, '#b8a090'); b.box(9.2, 0.72, z + 4.4, 0.5, 0.1, 1.2, PLANK); }, 0); person(b, 'sprig', '#9ccaa4', 'read', 4.6, z + 3.2, 0.2, 1.05); // the swing hangs from a branch
  lantern(b, 5.3, y - 0.1, z + 1.4, 0.44, 0.08); lantern(b, 5.3, y - 0.1, z - 1.4, 0.4, 0.3, HONEY); b.light(5.4, y + 1.2, z + 0.6, 4, WARM, 0.6);
  brush(b, [10.6, -2.6]); toad(b, 5.4, -17.4, 0.7, 1); toad(b, 6.4, -18.2, 0.5, 1); sprouts(b, 5.6, -3.4, 1);
};
const mailbox = (b: Builder, x: number, z: number, c: string) => { b.box(x, 0, z, 0.1, 0.8, 0.1, BARK); b.box(x, 0.8, z, 0.34, 0.3, 0.5, c); b.box(x, 1.1, z, 0.4, 0.06, 0.54, CREAM); };
const far = (b: Builder, i: number) => { giants(b, i); pine(b, 16.4, -3.6, 2.4, TEAL, BARK); pine(b, 18, -20.4, 2.6, TEAL, BARK); pine(b, 19.4, -11.6, 2.9, TEAL, BARK); };
// Four toadstool houses in a row. Each one has its own path, its own fence and its own letterbox
const village = (b: Builder) => {
  verge(b); far(b, 6);
  [1.6, 1.9, 1.5, 1.8].forEach((s, k) => { const z = -3 - k * 6, x = 9.6 + (k % 2) * 0.9; toad(b, x, z, s, k, true); for (let i = 0; i * 0.95 < x - s - 4.4; i++) b.box(4 + i * 0.95, 0, z, 0.76, 0.08, 1, i % 2 ? '#636e6c' : '#707c7b'); mailbox(b, 3.9, z + 0.9, ['#c9686a', '#d8b060', '#5a9490', '#a07ab0'][k]); fence(b, 4.6, z - 2.7, z - 0.9, RAIL, 0.8); fence(b, 4.6, z + 0.9, z + 2.7, RAIL, 0.8); for (let i = 0; i < 3; i++) flower(b, 5.4 + (i % 2) * 0.5, z + 1.3 + i * 0.5, 1.4, LEAF[1], [['#c98ab8', '#e0c08a'], ['#8ab8d8', CREAM], ['#e0c08a', '#d08a9a'], ['#d08a9a', '#c98ab8']][k][i % 2], CREAM); if (k % 2) bush(b, 6.4, z - 1.9, 0.9, LEAF[0], LEAF[1], '#d08a9a'); else sprouts(b, 6.2, z - 1.9, 0.7); }); person(b, 'capling', '#9ccaa4', 'sweep', 3.7, -9.8, -0.4); person(b, 'sprig', '#dcc894', 'juggle', 3.6, -17.4, 0.4, 0.95);
};
// A brook with a stone bridge, and a mill with its wheel in the water
const brook = (b: Builder) => {
  verge(b); far(b, 7); canal(b, 7.8, 4.4, '#3f8a9c', '#a5e0d8', '#4d5a6b', '#5f8c6e', 0.8); bridge(b, 7.8, -15.4, 5.8, '#55627a', '#6d8a7c'); toad(b, 13, -8, 2, 3, true); tree(b, 13, -19.4, 1.7, LEAF, BARK); tree(b, 12.6, -1.9, 1.1, LEAF, BARK);
  b.move('spin', 9.2, 1.92, -8, () => { for (let i = 0; i < 32; i++) { const a = (i / 16) * Math.PI, c = Math.cos(a), s = Math.sin(a); for (const e of [-0.42, 0.42]) b.box(9.2 + e, 1.72 + s * 1.72, -8 + c * 1.72, 0.12, 0.4, 0.4, PLANK); if (i % 4 === 0) { b.box(9.2, 1.84 + s * 1.9, -8 + c * 1.9, 0.96, 0.18, 0.5, '#a87c62'); } } for (const e of [-0.42, 0.42]) { b.box(9.2 + e, 0.1, -8, 0.1, 3.5, 0.24, TIMBER); b.box(9.2 + e, 1.8, -8, 0.1, 0.24, 3.5, TIMBER); } }, 0, 0, -Math.PI / 2); person(b, 'capling', '#d09478', 'carry', 4.3, -9.2, -0.4); b.box(8.76, 1.62, -8, 0.16, 0.6, 0.6, '#a87c62');
  b.box(10.7, 1.6, -8, 3.4, 0.4, 0.4, BARK); b.box(8.68, 1.52, -8, 0.14, 0.56, 0.56, '#9a7058'); b.box(10.4, 0, -8, 0.5, 1.6, 0.9, ROCK[1]); // the wheel, its axle, and the stone that holds it
  lily(b, 6.8, -4.6, 0.9); lily(b, 7.2, -5.8, 0.6, false); lily(b, 7.4, -19.2, 0.9); lily(b, 8.6, -20.4, 0.7, false); for (const z of [-13.4, -17.4]) pole(b, 4.3, z, 2.4); for (const [z, h] of [[-10.8, 1], [-11.6, 0.8]]) { b.box(4.6, 0, z, 0.8, h * 0.8, 0.66, '#b8a684'); b.box(4.6, h * 0.8, z, 0.5, 0.14, 0.4, '#b8a684'); b.box(4.6, h * 0.8 + 0.12, z, 0.34, 0.08, 0.28, '#a3573f'); b.box(4.6, h * 0.8 + 0.2, z, 0.5, 0.16, 0.4, '#c9b896'); } // two sacks of flour
};
// Somebody grows little mushrooms in straight beds
const farm = (b: Builder) => {
  verge(b); far(b, 8);
  for (let r = 0; r < 3; r++) { const x = 5.4 + r * 2; b.box(x, 0, -8.6, 1.3, 0.34, 12.4, '#4a4034'); b.box(x, 0.3, -8.6, 1.06, 0.1, 12.2, '#332c26'); for (let i = 0; i < 8; i++) { const z = -3.2 - i * 1.55, [low, mid, dot] = CAPS[r], k = 0.8 + hash(i, r) * 0.35; b.box(x, 0.36, z, 0.24, 0.42 * k, 0.24, STEM); round(b, x, 0.36 + 0.38 * k, z, 0.86 * k, 0.22, 0.82 * k, low); round(b, x, 0.57 + 0.38 * k, z, 0.52 * k, 0.14, 0.5 * k, mid); b.box(x - 0.1, 0.7 + 0.38 * k, z, 0.16, 0.05, 0.16, dot); } }
  fence(b, 4, -15.4, -1.8, RAIL, 0.7); toad(b, 8.6, -19.4, 1.9, 1, true); for (let i = 0; i < 3; i++) b.box(4.4 + i * 1.1, 0, -19.4, 0.8, 0.08, 1, i % 2 ? '#636e6c' : '#707c7b');
  b.at(12, 0, -8.4, () => { b.box(0, 0, 0, 0.2, 3.2, 0.2, TIMBER); b.box(0, 2.1, 0, 3, 0.18, 0.18, TIMBER); b.box(0, 1.3, 0, 1, 1.1, 0.5, '#5a8c90'); b.box(0, 1.9, 0, 2, 0.46, 0.44, '#5a8c90'); for (const s of [-1, 1]) b.box(s * 1.16, 1.94, 0, 0.4, 0.34, 0.3, '#d8b060'); b.box(0, 1.1, 0, 1.1, 0.24, 0.56, '#d8b060'); b.box(0.2, 1.5, 0.26, 0.34, 0.34, 0.05, '#c9686a'); b.box(0, 2.5, 0, 0.78, 0.7, 0.66, CREAM); for (const s of [-1, 1]) b.box(s * 0.2, 2.84, 0.34, 0.12, 0.14, 0.04, BARK); b.box(0, 2.66, 0.34, 0.36, 0.07, 0.04, BARK); round(b, 0, 3.18, 0, 1.5, 0.14, 1.4, '#a3573f'); round(b, 0, 3.3, 0, 0.84, 0.5, 0.8, '#bf7350'); }, -0.9); // the scarecrow
  b.at(4.9, 0, -17.2, () => { b.box(0, 0.4, 0, 1, 0.5, 1.3, '#5a8c90'); b.box(0, 0.86, 0, 0.8, 0.1, 1.1, '#332c26'); for (const [x, z] of [[-0.2, 0.2], [0.2, -0.2], [0.1, 0.36]]) round(b, x, 0.92, z, 0.4, 0.2, 0.4, CAPS[1][1]); b.box(0, 0, 0.8, 0.2, 0.5, 0.5, BARK); for (const s of [-0.4, 0.4]) { b.box(s, 0.46, -1, 0.1, 0.1, 0.9, PLANK); b.box(s, 0, -0.5, 0.1, 0.44, 0.1, PLANK); } }, 0.5); // a wheelbarrow with the harvest
  pole(b, 3.4, -21.8); brush(b, [12.4, -14.4]); person(b, 'moth', '#dcc894', 'carry', 6.4, -17, -0.6);
};
// An old giant of a tree fell here long ago. Now it is a house
const log = (b: Builder) => {
  verge(b); far(b, 9); const z = -12.6, x = 8.4, near = x - 2.3, B1 = '#7a5c60', B2 = '#664c54';
  b.box(x, 0, z, 3.2, 4.2, 16, B2); b.box(x, 0.45, z, 4.1, 3.3, 15.9, B2); b.box(x, 1.05, z, 4.6, 2.1, 15.8, B1);
  for (let i = 0; i < 20; i++) { const y = [0.55, 1.2, 1.75, 2.3, 2.85, 3.3][i % 6], out = [2.05, 2.3, 2.3, 2.3, 2.3, 2.05][i % 6], pz = z - 7 + ((i * 5.3) % 14); if (Math.abs(pz - z) < 1.6 && y < 2.9) continue; b.box(x - out, y, pz, 0.12, 0.14, 1.8 + hash(i, 4) * 1.4, i % 2 ? '#8c6c6e' : '#5a424a'); } // bark
  for (const [y, w, h, c] of [[0.35, 3, 3.5, '#8a6a5c'], [0.7, 3.7, 2.8, '#8a6a5c'], [0.75, 2.7, 2.7, '#c0a080'], [1.1, 1.9, 2, '#a5835f'], [1.45, 1.2, 1.3, '#c0a080'], [1.85, 0.5, 0.5, '#a5835f']] as const) b.box(x, y, z + 8 + (3.8 - w) * 0.04, w, h, 0.1, c); // the rings at the end where it broke
  for (const [dy, dz, w, h] of [[0, -8.4, 5.2, 1.3], [1.1, -8.7, 6, 1.6], [2.6, -8.3, 5, 1.4]]) b.box(x, dy, z + dz, w, h, 1.4, B2, 0.92); for (const [px, y, h] of [[x - 2.6, 2.4, 2.6], [x + 0.4, 3.9, 1.9], [x + 2.4, 2.2, 2.6], [x - 3, 0, 1]]) b.box(px, y, z - 8.6, 0.6, h, 0.6, B1); // and its roots
  b.soft(() => { for (const [pz, w, d] of [[6, 2.4, 2.8], [2.6, 3, 2.4], [-1.4, 2.6, 3.4], [-5.8, 3, 2.6]]) { b.box(x, 4.18, z + pz, w, 0.18, d, LEAF[1]); b.box(x + 0.2, 4.34, z + pz, w * 0.6, 0.14, d * 0.6, LEAF[2]); b.box(x - 1.85, 3.72, z + pz, 0.7, 0.16, d * 0.7, LEAF[1]); } }, 0.1);
  for (const at of [-5.4, -3, 3, 5.4]) { b.box(near, 1.35, z + at, 0.14, 1.3, 1.3, RAIL); b.glow(near - 0.05, 1.5, z + at, 0.14, 1, 1, WARM, 0.05 + Math.abs(at) * 0.06); b.box(near - 0.1, 1.5, z + at, 0.1, 1, 0.08, RAIL); b.box(near - 0.1, 1.96, z + at, 0.1, 0.08, 1, RAIL); b.box(near - 0.16, 1.2, z + at, 0.4, 0.22, 1.4, PLANK); for (const t of [-0.4, 0, 0.4]) b.box(near - 0.2, 1.42, z + at + t, 0.2, 0.16, 0.2, t ? '#c98ab8' : LEAF[2]); }
  b.box(near, 0, z, 0.3, 2.8, 1.9, RAIL); b.box(near - 0.12, 0, z, 0.2, 2.1, 1.3, '#a3573f'); b.box(near - 0.12, 2.1, z, 0.2, 0.3, 0.9, '#a3573f'); b.glow(near - 0.22, 1.4, z, 0.08, 0.5, 0.5, HONEY, 0.05); b.box(near - 0.24, 1, z + 0.45, 0.1, 0.14, 0.14, HONEY); b.box(near - 0.7, 0, z, 1.4, 0.18, 2.3, '#636e6c'); b.box(near - 0.7, 2.8, z, 1.5, 0.14, 2.5, PLANK); b.box(near - 0.6, 2.94, z, 1.1, 0.14, 2, LEAF[1]); for (const s of [-1, 1]) b.box(near - 1.3, 0, z + s * 1.1, 0.16, 2.8, 0.16, TIMBER); lantern(b, near - 1.3, 2.76, z, 0.42, 0.05); b.light(near - 1.4, 1.6, z, 6, '#ffb060', 0.9);
  b.box(x + 0.4, 4.1, z - 4, 0.8, 1.9, 0.8, '#636e6c'); b.box(x + 0.4, 6, z - 4, 1.1, 0.2, 1.1, '#515a58'); b.box(x, 4.1, z + 4.2, 0.9, 1.7, 0.9, B1); b.box(x - 0.4, 5.4, z + 4.2, 1.6, 0.4, 0.5, B1); b.soft(() => { round(b, x - 1, 5.6, z + 4.2, 1.6, 0.7, 1.5, LEAF[2]); }, 0.4); // a branch that is still green
  toad(b, 4.6, -22, 0.6, 0); toad(b, 5.4, -2.4, 0.5, 1); sprouts(b, 5, z - 5, 0.8); brush(b, [10.4, -2.2]);
};

export const forest: Place = {
  id: 'forest',
  sky(p) {
    p.bands(['#04100f', '#071716', '#0a1f1d', '#0e2a27', '#133733', '#1a463f', '#22564b', '#2f6a59', '#4c8668', '#86b27c']);
    p.stars(320, 100, '#4f8a80', '#d8f6e0', 9);
    p.disc('#c0d4a0', 172, 97, 7); p.disc('#22564b', 175.5, 95.5, 6.4); p.disc('#2f6a59', 175.5, 95.5, 6.4, 3.7); // a thin moon
    for (const [x, y, w] of [[80, 92, 44], [214, 88, 40], [120, 100, 30], [240, 101, 44]]) p.cloud('#447a68', x, y, w, 1);
    p.ridge('#256052', 114, 12, 3); p.ridge('#184a42', 119, 9, 7);
  },
  clouds: ['#2f6458', '#558a70'],
  glow: 1.4, haze: '#1f5a50', above: '#74a8a8', below: '#26423a', sun: '#d8f0b8', from: [0.45, 0.8, 0.4], floor: '#1b423a', lamp: '#ffc070', pool: '#6fe6b4', posts: [6, 3], thick: 1.25,
  ground(u, v) {
    const n = cloudy(u, v, 5, 2), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)), trail = Math.abs(u - 3.4 - Math.sin((v / 24) * Math.PI * 4) * 0.9);
    if (trail < 0.85) return fine > 0.7 ? '#66685a' : trail > 0.65 ? '#46524a' : '#56594e';
    if (hash(Math.floor(u / 0.48), Math.floor(v / 0.48)) > 0.982) return ['#b88ab0', '#d0b878', '#88c0c8'][Math.floor(u) % 3];
    return fine > 0.88 ? '#5a9268' : n > 0.6 ? '#377058' : n > 0.38 || fine > 0.55 ? '#2c5e50' : '#235048';
  },
  path(u, v) { const n = cloudy(u, v, 2, 5), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)); return fine > 0.9 ? '#6e7a62' : n > 0.62 ? '#3f6a54' : n > 0.45 ? '#4c584a' : '#424e44'; },
  surface: 1,
  curb(b) { for (let i = 0; i < 12; i++) { b.box(0.2, 0, -i * 2 - 1, 0.42, 0.24, 1.86, '#4a4034'); b.box(0.2, 0.22, -i * 2 - 1, 0.34, 0.07, 1.4, '#4f8060'); if (i % 3 === 1) sprouts(b, 0.62, -i * 2 - 1, 0.62); } },
  stretches: [camp, pond, tea, stand, gate, treehouse, village, brook, farm, log],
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
  folk: ['capling', 'sprig', 'moth'], tints: ['#f0d8a0', '#e89878', '#c0a8e8', '#a8d8a0'],
  air: { kind: 'drift', colors: ['#b8f0b0', '#ffe08a'], count: 130, size: 0.075 }, flyers: '#7fa8a0',
  boards: ['#3e3a30', '#5f8060', '#ffcf7a'],
  stage(b) {
    for (let i = 0; i < 26; i++) b.box(i - 12.5, 0, -4.6 + (i % 3) * 0.2, 1, 8 + hash(i, 4) * 4.5, 0.5, [LEAF[0], '#1f4348', LEAF[1]][i % 3]);
    b.at(-11.6, 0, -2.4, () => toad(b, 0, 0, 3.6, 0)); b.at(11.6, 0, -2.4, () => toad(b, 0, 0, 3.6, 1)); b.at(-7.6, 0, -3.6, () => toad(b, 0, 0, 1.7, 2)); b.at(7.8, 0, -3.6, () => toad(b, 0, 0, 1.9, 3));
    b.at(0, 8.2, -4, () => { b.box(0, 0, 0, 13, 1.4, 3, CAPS[0][0]); b.box(0, 1.3, 0, 10.4, 1.3, 2.6, CAPS[0][1]); b.box(0, 2.5, 0, 6, 1, 2.2, CAPS[0][1]); for (const x of [-4.6, -1.4, 2.2, 5]) b.box(x, 0.8, 1.4, 1.3, 0.9, 0.3, CAPS[0][2]); b.box(0, -0.3, 0, 11, 0.4, 2.6, '#e0cba8'); });
    for (let i = 0; i < 16; i++) { const x = (i - 7.5) * 1.5; b.soft(() => b.box(x, 7.4 - Math.abs(Math.sin(i * 1.7)) * 1.8, -3, 0.14, 1.2 + Math.abs(Math.sin(i * 1.7)) * 1.8, 0.14, LEAF[2]), 0.5); b.glow(x, 7.1 - Math.abs(Math.sin(i * 1.7)) * 1.8, -3, 0.5, 0.5, 0.5, i % 2 ? GLOW : HONEY, (i % 5) * 0.18); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.glow(s * (4 + i * 1.7), 0, -3.4, 0.6, 0.5 + (i % 2) * 0.4, 0.6, '#7ac8d0', i * 0.15, 0.9);
  }
};
