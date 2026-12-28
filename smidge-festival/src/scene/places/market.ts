// The night market: noodles, games and paper lanterns under a dusky sky, with a big wheel turning behind the roofs.
import { cloudy, hash, type Builder } from './build';
import { AMBER, awning, barrel, BEAM, bush, crate, CREAM, DARK, fence, hanging, hill, HONEY, house, lamps, lantern, PEACH, picture, pine, post, roofing, scatter, shopfront, stall, steam, stone, tree, tuft, WOOD } from './kit';
import { person } from './people';
import { perch, tower, type Place } from './place';

const ROSE = '#a34f62', MOSS = '#4b7466', PLUM = '#6a5096', STONE = '#5d667e', BLOOM = ['#74444e', '#9a5a66', '#c88088'] as const, LEAF = ['#2f4a4c', '#3f625a', '#5a8268'] as const;
// Who lives next to whom: every house has its own wall, roof and door, so a row has a rhythm
const HOMES = [['#94594a', '#454c70', '#5d6790', '#c08a4c'], ['#4f6a74', '#8a4840', '#a86558', '#8a5a48'], ['#a08058', '#5e4038', '#7c584a', '#4b7466'], ['#555c6e', '#4a5a50', '#64796a', '#b07a4c'], ['#62705a', '#7c4a54', '#99626a', '#6a5096']];
const TRIM = '#38292c', NIGHT = ['#2c2f49', '#34405a', '#3f5061'] as const;

const home = (b: Builder, x: number, z: number, i: number, h = 5.4, d = 5) => {
  const [wall, roof, tip, door] = HOMES[i % 5], f = x - 2.3;
  house(b, x, z, { w: 4.6, d, h, wall, trim: TRIM, roof, tip, door, beams: i % 5 !== 1 && i % 5 !== 3, chimney: i % 2 === 0, front: i % 3 === 1, lit: 0.62, size: 1.2 });
  if (x > 17) return; // too far away to see the small things
  if (i % 5 === 0) { b.box(f - 0.45, 2.3, z, 0.95, 0.14, d - 1.2, BEAM); b.box(f - 0.86, 2.95, z, 0.1, 0.1, d - 1.2, BEAM); for (let k = 0; k < 7; k++) b.box(f - 0.86, 2.4, z + (k - 3) * (d - 1.3) / 6, 0.08, 0.58, 0.08, BEAM); for (const s of [-1, 1]) b.box(f - 0.3, 1.9, z + s * (d / 2 - 0.9), 0.6, 0.42, 0.14, TRIM); lantern(b, f - 0.7, 2.2, z, 0.4, 0.12); } // a balcony
  if (i % 5 === 1) b.soft(() => { for (let k = 0; k < 8; k++) b.box(x + 2.1 - (k % 3) * 0.35, k * (h - 0.8) / 8, z + d / 2 + 0.1, 1.1 - k * 0.08, (h - 0.8) / 8 + 0.1, 0.2, LEAF[1 + (k % 2)]); }, 0.15); // ivy
  if (i % 5 === 2) for (const s of [-1, 1]) { b.box(f - 0.18, 2.12, z + s * d / 4, 0.36, 0.26, 1.2, WOOD); b.box(x + s * 1.15, 2.12, z + d / 2 + 0.18, 1.2, 0.26, 0.36, WOOD); for (const k of [-1, 0, 1]) { b.box(f - 0.18, 2.36, z + s * d / 4 + k * 0.36, 0.3, 0.2 + (k ? 0 : 0.08), 0.28, k ? '#c9686a' : LEAF[2]); b.box(x + s * 1.15 + k * 0.36, 2.36, z + d / 2 + 0.18, 0.28, 0.2 + (k ? 0 : 0.08), 0.3, k ? '#c9686a' : LEAF[2]); } } // flowers at the windows
  if (i % 5 === 3) { b.box(f - 0.5, 2.7, z + 0.2, 1, 0.12, 0.12, TRIM); b.move('swing', f - 0.55, 2.72, z + 0.2, () => { b.box(f - 0.55, 1.95, z + 0.2, 0.72, 0.62, 0.1, '#b07a4c'); b.box(f - 0.55, 2.5, z + 0.2, 0.08, 0.24, 0.08, TRIM); b.box(f - 0.55, 2.12, z + 0.27, 0.3, 0.3, 0.06, CREAM); }); b.light(f - 0.7, 1.9, z + 0.9, 2.6, AMBER, 0.6); } // the sign of an inn
  if (i % 5 === 4) { b.at(f, 0, z + d / 4, () => awning(b, 0, 1.85, 0.5, 1.8, 1, MOSS, CREAM), -Math.PI / 2); lantern(b, f - 0.5, 1.85, z + d / 4 - 0.7, 0.34, 0.1); } // a roof over the door
};
// Lamps between two masts
const garland = (b: Builder, x0: number, z0: number, x1: number, z1: number, h: number, n: number) => { for (const [x, z] of [[x0, z0], [x1, z1]]) { b.box(x, 0, z, 0.4, 0.3, 0.4, STONE); b.box(x, 0.3, z, 0.16, h, 0.16, BEAM); } lamps(b, x0, h, z0, x1, h, z1, n, 0.45, [HONEY, '#ff9a5e'], 1.1); };
// Three ways a street can look behind the stalls: two houses with a tree, a row wall to wall, or one house next to its garden
const behind = (b: Builder, i: number, lay = 0) => {
  if (lay === 0) { home(b, 13.4, -5.6, i, 5); home(b, 14, -17.4, i + 1, 6.8); tree(b, 12, -11.5, 1.4, LEAF); garland(b, 9, -5, 9.6, -17, 5.4, 11); }
  if (lay === 1) { [5, 7, 5.6].forEach((h, k) => home(b, 13.6, -3.4 - k * 5.6, i + k, h, 5.6)); tree(b, 13, -20.6, 1.6, LEAF); }
  if (lay === 2) { home(b, 13.8, -18.6, i, 6); b.box(12, 0, -8, 0.5, 1.5, 14.6, STONE); b.box(12, 1.5, -8, 0.7, 0.18, 14.8, '#767f98'); tree(b, 15, -4, 1.7, LEAF); tree(b, 14.6, -11, 1.4, LEAF); garland(b, 9.4, -2, 9.4, -13, 5, 10); }
  home(b, 20.6, -9, i + 3, 8); home(b, 21, -20, i + 4, 7); hill(b, 30, -12, 13, 26, 7 + (i % 3) * 2, NIGHT);
  pine(b, 27, -4, 2, LEAF); pine(b, 25.6, -15, 1.7, LEAF);
};
const verge = (b: Builder) => {
  scatter(b, 16, 0.6, 2.6, (x, z, i) => { if (i % 3) tuft(b, x, z, 0.9 + b.random() * 0.5, '#4a6a5c', '#6f927a'); else stone(b, x, z, 0.3 + b.random() * 0.25, '#474e68', '#626b88'); });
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
  b.box(-1, 1.17, 0.45, 0.62, 0.42, 0.5, STONE); b.box(-1, 1.59, 0.45, 0.68, 0.06, 0.56, '#7d859c'); for (const [i, c] of [CREAM, ROSE, CREAM].entries()) b.box(-0.2 + i * 0.6, 1.17, 0.55, 0.42, 0.2, 0.42, c);
  for (const s of [-1.2, -0.1, 1]) { b.box(s, 0, 1.8, 0.5, 0.62, 0.5, PLUM); b.box(s, 0.62, 1.8, 0.56, 0.08, 0.56, '#8a70b8'); }
  b.glow(0, 1.9, -0.65, 2.2, 0.5, 0.05, '#a8623c', 0.1); picture(b, 0, 3, 0.6, 0.14, ['##..##..##', '.##..##..#', '##########', '.########.', '..######..'], { '#': HONEY }, 0.1, 0.12);
  person(b, 'puff', '#d8a070', 'cook', 0.3, -0.1, 0, 1.3, 0.5); steam(b, -1, 1.66, 0.45, '#c8c4c0'); // the cook tosses his noodles on the beat
  lantern(b, -1.4, 2.5, 1.35, 0.46, 0.05); lantern(b, 1.4, 2.5, 1.35, 0.46, 0.15, PEACH, '#d9653a');
});
const prizes = (b: Builder, x: number, z: number) => stall(b, x, z, -0.85, MOSS, CREAM, () => {
  b.box(0, 1.6, -0.4, 3.2, 0.08, 0.5, BEAM); b.box(0, 2.2, -0.45, 3.2, 0.08, 0.4, BEAM);
  [-1.2, -0.4, 0.4, 1.2].forEach((at, i) => { for (const y of [1.68, 2.28]) { const c = ['#a99cc8', '#c07a8c', '#d0b98f', '#7fa89c'][(i + (y > 2 ? 2 : 0)) % 4]; b.hop(() => { b.box(at, y, -0.35, 0.46, 0.42, 0.4, c); b.box(at - 0.1, y + 0.2, -0.14, 0.07, 0.1, 0.03, DARK); b.box(at + 0.1, y + 0.2, -0.14, 0.07, 0.1, 0.03, DARK); }, 0.12, ((i + (y > 2 ? 1 : 0)) % 2) * 0.5); } });
  for (const i of [-1, 0, 1]) b.box(i * 0.8, 1.17, 0.5, 0.3, 0.36, 0.3, ['#c9686a', HONEY, '#7f9fc0'][i + 1]);
  person(b, 'fan', '#8fa8d8', 'keeper', 1.3, 1.5, 0.2, 1.1); lantern(b, -0.9, 2.75, 1, 0.4, 0.1); lantern(b, 0.9, 2.75, 1, 0.4, 0.2, HONEY);
});
const makers = (b: Builder, x: number, z: number) => stall(b, x, z, -0.9, PLUM, '#a08cc4', () => {
  ['#f5813f', AMBER, '#ff9c6a', HONEY, '#e8705a'].forEach((c, i) => lantern(b, (i - 2) * 0.75, 2.6 - (i % 2) * 0.35, 1.25, 0.36 + (i % 3) * 0.08, 0.05 + i * 0.12, c, PEACH, i % 2 ? 0 : 4));
  for (const i of [-1, 0, 1]) b.glow(i * 0.9, 1.2, 0.5, 0.36, 0.4, 0.36, [AMBER, PEACH, HONEY][i + 1], 0.35); person(b, 'scruff', '#c8a878', 'read', 0.2, -0.15, 0, 1.2, 0.5);
});
const wishes = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => {
  b.box(0, 0, 0, 0.7, 2.8, 0.7, '#4c392c'); b.box(0, 0, 0, 1.2, 0.3, 1.1, '#4c392c'); b.box(-0.8, 2, 0, 1.2, 0.24, 0.25, '#4c392c'); b.box(0.9, 2.3, 0.1, 1.3, 0.24, 0.25, '#4c392c');
  b.soft(() => { b.box(0, 2.6, 0, 4, 1.1, 3, LEAF[0]); b.box(-0.3, 3.6, 0, 3, 1, 2.3, LEAF[1]); b.box(0.2, 4.5, 0, 1.7, 0.7, 1.4, LEAF[2]); b.box(-1.6, 2.35, 0.9, 1.5, 0.8, 1.6, LEAF[1]); b.box(1.7, 2.8, 0.6, 1.4, 1, 1.9, LEAF[1]); b.box(-0.4, 3.1, 1.3, 1.9, 0.8, 0.9, LEAF[2]); }, 0.4);
  [[-1.5, 0.9, 0.34, HONEY], [-0.5, 1.45, 0.42, AMBER], [0.8, 1.4, 0.34, PEACH], [1.6, 0.6, 0.3, HONEY]].forEach(([lx, lz, s, c], i) => lantern(b, lx as number, 2.5, lz as number, s as number, 0.1 + i * 0.15, c as string));
  for (let i = 0; i < 7; i++) b.soft(() => b.box(-1.5 + i * 0.5, 1.9 + (i % 3) * 0.15, 1.2, 0.12, 0.74 - (i % 3) * 0.15, 0.03, i % 2 ? CREAM : '#e0a0a0')); // paper wishes
  b.box(-1.4, 0.42, 1.8, 1.7, 0.12, 0.5, BEAM); b.box(-2, 0, 1.8, 0.12, 0.42, 0.4, WOOD); b.box(-0.8, 0, 1.8, 0.12, 0.42, 0.4, WOOD);
}, -0.5);
const tent = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => { // somebody in here can tell what happens tomorrow
  for (let i = 0; i < 7; i++) b.box(0, i * 0.52, 0, 4 - i * 0.56, 0.54, 3.4 - i * 0.46, i % 2 ? '#8468ae' : '#57448a');
  b.box(0, 3.6, 0, 0.12, 0.9, 0.12, BEAM); b.soft(() => b.box(0.35, 4.1, 0, 0.6, 0.36, 0.06, ROSE)); for (const s of [-1, 1]) b.box(s * 0.66, 0, 1.75, 0.34, 1.6, 0.12, ROSE);
  b.glow(0, 0, 1.72, 1, 1.5, 0.06, '#d07a44', 0.1); b.glow(0, 0.4, 1.78, 0.34, 0.34, 0.06, HONEY, 0.05); b.light(0, 0.8, 2.6, 4, '#ff9a4a', 0.6); for (const s of [-1, 1]) { b.box(s * 1.5, 0, 1.62, 0.1, 2.1, 0.1, BEAM); lantern(b, s * 1.5, 2, 1.74, 0.34, 0.35 + s * 0.05); }
  b.box(0, 1.9, 1.6, 1.6, 1.1, 0.12, TRIM); picture(b, 0, 1.98, 1.7, 0.16, ['..##...', '.##..o.', '.##....', '.##....', '..##...'], { '#': HONEY, o: CREAM }, 0.05, 0.06);
  b.box(-2.5, 0, 1.9, 0.12, 1.5, 0.12, BEAM); b.box(-2.5, 0.7, 1.96, 1, 0.8, 0.1, CREAM); b.box(-2.5, 0.95, 2.03, 0.34, 0.3, 0.04, PLUM); // the board with the price
}, -0.8, 1.35);
const table = (b: Builder, x: number, z: number, long: number) => { // a long table with bowls on it, and somebody's seat on both sides
  b.box(x, 0.72, z, 1.1, 0.12, long, '#8a6450'); for (const s of [-1, 1]) { b.box(x, 0, z + s * (long / 2 - 0.4), 0.8, 0.72, 0.16, WOOD); b.box(x + s * 1, 0.36, z, 0.42, 0.1, long - 0.3, BEAM); for (const k of [-1, 1]) b.box(x + s * 1, 0, z + k * (long / 2 - 0.6), 0.34, 0.36, 0.14, WOOD); }
  for (let i = 0; i < 4; i++) { const at = z + (i - 1.5) * (long / 4.4); b.box(x + (i % 2 ? 0.26 : -0.26), 0.84, at, 0.36, 0.18, 0.36, i % 2 ? ROSE : CREAM); } b.glow(x, 0.84, z, 0.2, 0.26, 0.2, HONEY, 0.05); b.light(x, 1.2, z, 3.4, HONEY, 0.6);
};
const sweets = (b: Builder, x: number, z: number) => stall(b, x, z, -0.9, '#b07a4c', CREAM, () => { // clouds of sugar on sticks, and apples in a row
  [-1.3, -0.45, 0.4].forEach((at, i) => { b.box(at, 1.17, 0.5, 0.07, 0.5, 0.07, CREAM); b.box(at, 1.6, 0.5, 0.62, 0.42, 0.5, ['#d3a0b4', '#9db4cc', '#d9c49a'][i]); b.box(at, 1.96, 0.5, 0.4, 0.22, 0.34, ['#e2b8c8', '#b4c8da', '#e6d4b0'][i]); });
  for (let i = 0; i < 3; i++) { b.box(1.05 + (i % 2) * 0.36, 1.17, 0.35 + i * 0.2, 0.26, 0.26, 0.2, '#b8484e'); b.box(1.05 + (i % 2) * 0.36, 1.42, 0.35 + i * 0.2, 0.05, 0.2, 0.05, CREAM); }
  person(b, 'puff', '#e8d4a4', 'keeper', 0.1, -0.1, 0, 1.25, 0.5); b.glow(0, 1.5, -0.66, 2.6, 0.7, 0.05, '#a8623c', 0.1); lantern(b, -1.4, 2.5, 1.35, 0.42, 0.1, HONEY); lantern(b, 1.4, 2.5, 1.35, 0.42, 0.2, HONEY);
});
const dumplings = (b: Builder, x: number, z: number) => stall(b, x, z, -0.9, '#4f6a84', CREAM, () => { // steamers of bamboo in high piles
  [-1.1, -0.25, 0.6].forEach((at, i) => { for (let k = 0; k < 4 - i; k++) { b.box(at, 1.17 + k * 0.26, 0.5, 0.7, 0.2, 0.62, '#b08c5c'); b.box(at, 1.35 + k * 0.26, 0.5, 0.76, 0.07, 0.68, '#7c5c40'); } }); for (let i = 0; i < 3; i++) b.box(0.36 + i * 0.24, 1.7, 0.5 + (i % 2) * 0.12, 0.2, 0.15, 0.2, CREAM);
  steam(b, -1.1, 2.28, 0.5, '#c8c4c0'); person(b, 'fan', '#b8907a', 'wait', 1, -0.1, 0, 1.25, 0.5); b.box(1.4, 1.17, 0.5, 0.4, 0.5, 0.4, TRIM); b.glow(0, 1.95, -0.65, 2.4, 0.4, 0.05, '#a8623c', 0.1); lantern(b, -1.4, 2.5, 1.35, 0.42, 0.1); lantern(b, 1.4, 2.5, 1.35, 0.42, 0.2);
});
// Hit the plate with the hammer: when you are strong enough, the bell on top rings
const striker = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => {
  b.box(0, 0, 0, 2.4, 0.3, 2, WOOD); b.box(0, 0.3, 0.6, 0.8, 0.2, 0.7, ROSE); b.box(0, 0.3, -0.5, 1.3, 5.2, 0.3, TRIM); for (const s of [-1, 1]) b.box(s * 0.7, 0.3, -0.5, 0.16, 5.4, 0.42, '#b07a4c');
  for (let i = 0; i < 8; i++) { b.box(0, 0.6 + i * 0.58, -0.32, 0.96, 0.48, 0.08, [MOSS, MOSS, '#5f8a86', '#5f8a86', '#b8904c', '#b8904c', ROSE, ROSE][i]); b.lights('chase', () => b.glow(i % 2 ? 0.7 : -0.7, 0.74 + i * 0.58, -0.26, 0.2, 0.2, 0.06, HONEY, i * 0.11)); }
  b.box(0, 5.5, -0.5, 1.9, 0.2, 0.7, '#b07a4c'); b.box(0, 5.7, -0.5, 0.7, 0.5, 0.6, '#d9b05c'); b.box(0, 6.2, -0.5, 0.4, 0.2, 0.4, '#d9b05c'); b.glow(0, 5, -0.28, 0.3, 0.3, 0.1, '#ffe6b0', 0.4); b.light(0, 3.6, 1.2, 5, HONEY, 0.7);
  person(b, 'scruff', '#d08a6e', 'smith', -0.5, 1.2, 0.5, 1.2, 0.3); // and somebody tries it, on every snare
}, -0.75);
// The big drum on its tower, with strings of lamps down to the four corners of the dancing ground
const drums = (b: Builder, x: number, z: number) => {
  for (const [dx, dz] of [[-1.4, 1.4], [1.4, 1.4], [-1.4, -1.4], [1.4, -1.4]]) { b.box(x + dx, 0, z + dz, 0.5, 0.3, 0.5, STONE); b.box(x + dx, 0.3, z + dz, 0.26, 5.6, 0.26, ROSE); }
  for (const y of [1.1, 2.2]) { b.box(x, y, z + 1.4, 2.8, 0.16, 0.14, '#7a3c4c'); b.box(x - 1.4, y, z, 0.14, 0.16, 2.8, '#7a3c4c'); }
  b.box(x, 2.5, z, 3.7, 0.24, 3.7, BEAM); for (let i = 0; i < 7; i++) { const c = i % 2 ? CREAM : ROSE; b.box(x + (i - 3) * 0.52, 1.95, z + 1.86, 0.52, 0.6, 0.08, c); b.box(x - 1.86, 1.95, z + (i - 3) * 0.52, 0.08, 0.6, 0.52, c); } // cloth in red and white
  b.box(x, 3.3, z + 1.7, 3.4, 0.1, 0.1, ROSE); b.box(x - 1.7, 3.3, z, 0.1, 0.1, 3.4, ROSE); for (const s of [-1, 0, 1]) { b.box(x + s * 1.6, 2.7, z + 1.7, 0.1, 0.62, 0.1, ROSE); b.box(x - 1.7, 2.7, z + s * 1.6, 0.1, 0.62, 0.1, ROSE); }
  b.at(x, 2.74, z, () => { b.box(0, 0, 0, 0.9, 0.5, 0.8, WOOD); b.box(0, 0.42, 0, 1.6, 1.7, 1.2, '#8a4a40'); b.box(0, 0.62, 0, 1.9, 1.3, 1.1, '#8a4a40'); b.move('pump', 0, 1.27, 0.62, () => { b.box(0, 0.56, 0.62, 1.3, 1.42, 0.08, CREAM); b.box(0, 0.76, 0.63, 1.56, 1, 0.08, CREAM); b.box(0, 1.1, 0.7, 0.36, 0.36, 0.04, ROSE); }); person(b, 'puff', '#e0b078', 'sticks', 1.2, 0.75, -1.9, 1.15); }, -0.6); // the skin of the drum, and the drummer
  roofing(b, x, 5.8, z, 4, 4, HOMES[0][1], HOMES[0][2], ROSE, { hip: true, steep: 0.7 }); b.light(x - 0.8, 4.9, z + 1.4, 6, HONEY, 0.9); lantern(b, x - 1.4, 5.8, z + 1.4, 0.46, 0.05);
  for (const [px, pz] of [[3, 6.6], [9.8, 6.6], [3, -6.6], [9.8, -6.6]]) { b.box(px, 0, z + pz, 0.4, 0.3, 0.4, STONE); b.box(px, 0.3, z + pz, 0.16, 5.7, 0.16, BEAM); lamps(b, px, 5.9, z + pz, x + Math.sign(px - x) * 1.9, 5.9, z + Math.sign(pz) * 1.9, 8, 0.1, [HONEY, '#ff9a5e'], 0.35); }
};
const well = (b: Builder, x: number, z: number) => { // a little pond with stepping stones, and mushrooms around it
  b.box(x, 0, z, 3.6, 0.14, 3, '#4e5566'); b.glow(x, 0.05, z, 3, 0.12, 2.4, '#3f6f98', 0.02, 0.8); b.box(x - 0.6, 0.15, z + 0.3, 0.7, 0.08, 0.6, '#6f8f76'); b.box(x + 0.7, 0.15, z - 0.4, 0.5, 0.08, 0.5, '#6f8f76'); b.box(x + 0.7, 0.23, z - 0.4, 0.2, 0.1, 0.2, '#e0a0b0');
  for (let i = 0; i < 9; i++) { const a = i * 0.7; stone(b, x + Math.cos(a) * 2, z + Math.sin(a) * 1.7, 0.5 + noiseOf(i) * 0.3, '#51596c', '#6f778d'); }
  shroom(b, x + 2.6, z - 0.6, 1.3, '#a05a6c'); shroom(b, x + 2, z - 1.9, 0.8, '#b8785c'); b.box(x - 1.7, 0, z + 1.9, 0.4, 0.8, 0.4, STONE); b.box(x - 1.7, 0.8, z + 1.9, 0.7, 0.14, 0.7, STONE); b.glow(x - 1.7, 0.92, z + 1.9, 0.36, 0.34, 0.36, HONEY, 0.1); b.box(x - 1.7, 1.26, z + 1.9, 0.8, 0.16, 0.8, STONE); b.light(x - 1.7, 1.1, z + 2.1, 3.6, HONEY, 0.7);
};
const noiseOf = (i: number) => hash(i, 3);

const bench = (b: Builder, x: number, z: number, long = 2) => { b.box(x, 0.42, z, 0.6, 0.12, long, BEAM); b.box(x + 0.32, 0.5, z, 0.1, 0.5, long, BEAM); for (const s of [-1, 1]) b.box(x, 0, z + s * (long / 2 - 0.2), 0.5, 0.44, 0.14, WOOD); };
// Four old houses wall to wall, with a shop in each
const shopRow = (b: Builder) => {
  scatter(b, 7, 0.6, 1.8, (x, z) => tuft(b, x, z, 1, '#4a6a5c', '#6f927a'));
  [6.6, 7.8, 5.8, 7.2].forEach((h, k) => {
    const z = -3.05 - k * 5.95, [wall, roof, tip] = HOMES[k];
    house(b, 9.8, z, { w: 5, d: 5.8, h, wall, trim: TRIM, roof, tip, beams: true, shop: true, front: k % 2 === 1, chimney: k % 2 === 0, lit: 0.75 });
    shopfront(b, 7.3, z, 5, ['#5c4234', '#46505e', '#4c4440', '#5e4644'][k], ['#ffb45e', '#ffcf8a', '#f0a070', '#ffb45e'][k], [ROSE, MOSS, PLUM, '#b07a4c'][k], CREAM, 0.04 + k * 0.1);
  });
  post(b, 2.7, -6, 3.1, 0.1); post(b, 2.7, -18, 3.1, 0.2); bench(b, 4, -12); person(b, 'fan', '#c8a078', 'sweep', 4.9, -8.6, -0.7); hanging(b, 6.62, 3.9, -9, ROSE, ['.##.', '####', '####', '.##.'], { '#': HONEY }); hanging(b, 6.62, 3.9, -21, MOSS, ['#..#', '####', '.##.', '.##.'], { '#': CREAM }); crate(b, 6.2, -5.3, 0.7); crate(b, 6.2, -4.4, 0.7); crate(b, 6.2, -4.9, 0.55, 0.7); barrel(b, 6.1, -11.2, 0.7); bush(b, 6.2, -17.2, 0.7, LEAF[0], LEAF[1], '#c9686a');
  home(b, 18, -7, 4, 9); home(b, 18.4, -18, 1, 10); hill(b, 30, -12, 13, 26, 9, NIGHT); pine(b, 24, -13, 2, LEAF);
};
// A quiet canal: houses with their feet in the water, market boats, and one bridge
const boat = (b: Builder, x: number, z: number, c: string, load: string[]) => { // a flat boat with a striped roof, and what it sells in front
  b.box(x, 0.1, z, 1.7, 0.4, 3.4, '#8a5f48'); b.box(x, 0.46, z, 1.86, 0.12, 3.5, '#b0855c'); for (const s of [-1, 1]) { b.box(x, 0.16, z + s * 1.9, 1.2, 0.5, 0.5, '#8a5f48'); b.box(x, 0.3, z + s * 2.2, 0.7, 0.5, 0.3, '#b0855c'); }
  for (const s of [-1, 1]) for (const k of [-1.5, 0.1]) b.box(x + s * 0.74, 0.5, z + k, 0.1, 1.5, 0.1, BEAM); awning(b, x, 2, z - 0.7, 1.9, 2, c, CREAM); lantern(b, x - 0.4, 1.95, z + 0.36, 0.44, 0.08);
  load.forEach((l, i) => { const lx = x + (i % 2 ? 0.42 : -0.42), lz = z + 0.75 + (i >> 1) * 0.6; b.box(lx, 0.56, lz, 0.6, 0.24, 0.5, WOOD); b.box(lx, 0.78, lz, 0.5, 0.18, 0.4, l); });
};
const arch = (b: Builder, x: number, z: number, w: number) => { // open below, so you see the water go on
  const n = 13, wide = 2.2; for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1, y = 1.7 * (1 - t * t), at = x + (t * w) / 2, foot = Math.abs(t) > 0.7; b.box(at, foot ? 0 : y - 0.2, z, w / n + 0.1, foot ? y + 0.3 : 0.5, wide, '#85868e', i % 2 ? 0.94 : 1.05); for (const s of [-1, 1]) b.box(at, y + 0.3, z + s * (wide / 2 - 0.1), w / n + 0.1, 0.42, 0.22, '#a4a29e'); }
  for (const s of [-1, 1]) { b.box(x + s * w * 0.27, 1.2, z + wide / 2 - 0.1, 0.36, 1.4, 0.36, '#85868e'); b.glow(x + s * w * 0.27, 2.6, z + wide / 2 - 0.1, 0.4, 0.42, 0.4, AMBER, 0.05); b.box(x + s * w * 0.27, 3.02, z + wide / 2 - 0.1, 0.56, 0.14, 0.56, TRIM); b.light(x + s * w * 0.27, 2.6, z + 1.6, 5, AMBER, 0.8); }
};
const waterside = (b: Builder) => {
  verge(b); const x = 8.5, w = 6.6; b.glow(x, 0.02, -12, w, 0.1, 23, '#3f6f98', 0.02, 0.8);
  for (let i = 0; i < 22; i++) b.glow(5.8 + b.random() * 5.2, 0.05, -1.4 - i, 0.5 + b.random() * 0.8, 0.08, 0.12, '#6f9fc0', 0.05, 0.8); // small waves
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) b.glow(11.3 - i * 0.5 + (k % 2) * 0.2, 0.06, -3.6 - k * 5.6 + (i % 3) * 0.7, 0.16, 0.08, 1.1 - i * 0.12, i % 2 ? '#ff9a5e' : '#ffb45e', 0.05 + i * 0.12, 0.7); // the windows shine back out of the water
  for (let i = 0; i < 12; i++) { b.box(5, 0, -i * 1.96 - 1.2, 0.6, 0.24, 1.9, STONE, i % 2 ? 0.94 : 1.04); b.box(5, 0.24, -i * 1.96 - 1.2, 0.72, 0.08, 1.86, '#767f98'); }
  for (const z of [-0.5, -23.5]) { b.box(x, 0, z, w + 1, 0.5, 0.7, STONE); b.box(x, 0.5, z, w + 1.2, 0.12, 0.9, '#767f98'); b.box(x, 0, z + 0.34, w * 0.7, 0.4, 0.06, DARK); } // here it goes on under the street
  [5, 6.8, 5.4, 6.2].forEach((h, k) => home(b, 14.2, -3.2 - k * 5.85, [2, 1, 0, 3][k], h, 5.8)); b.box(12, 0, -12, 0.6, 0.4, 23, '#767f98');
  arch(b, x, -12.6, 8); b.move('bob', 0, 0, 0, () => boat(b, 7.4, -6.2, ROSE, ['#c9686a', HONEY, '#7f9f78', '#c08a4c']), 0, 0.07); b.move('bob', 0, 0, 0, () => boat(b, 9.2, -19, MOSS, ['#a99cc8', '#d3a0b4']), 0.4, 0.07); person(b, 'puff', '#8fa8d8', 'fish', 4.6, -15.4, 1.5, 1.1);
  post(b, 3.4, -8.4, 3, 0.1); post(b, 3.4, -17.6, 3, 0.16); bench(b, 3.6, -21); for (let i = 0; i < 3; i++) bush(b, 3.8, -2 - i * 1.3, 0.6, LEAF[0], LEAF[1], '#c9686a');
  hill(b, 30, -12, 13, 26, 8, NIGHT); tree(b, 21.6, -8, 1.8, LEAF); pine(b, 21.6, -17, 2, LEAF);
};
// A garden with a gate, a straight way of lanterns, and a tea house at its end
const garden = (b: Builder) => {
  verge(b); for (let i = 0; i < 6; i++) b.box(4.6 + i * 1.15, 0, -12, 1, 0.1, 2.6, i % 2 ? '#5d6479' : '#676f84');
  for (const s of [-1, 1]) { b.box(4.2, 0, -12 + s * 2.2, 0.6, 0.4, 0.6, STONE); b.box(4.2, 0.4, -12 + s * 2.2, 0.34, 3.5, 0.34, ROSE); for (const x of [6.2, 8.6]) { b.box(x, 0, -12 + s * 2.1, 0.5, 0.9, 0.5, STONE); b.glow(x, 0.9, -12 + s * 2.1, 0.44, 0.42, 0.44, HONEY, 0.06 + x * 0.02); b.box(x, 1.32, -12 + s * 2.1, 0.74, 0.16, 0.74, STONE); b.light(x, 1.1, -12 + s * 2.1, 3.4, HONEY, 0.6); }
    fence(b, 4.2, s > 0 ? -9 : -22, s > 0 ? -2 : -15, BEAM, 0.9); tree(b, s > 0 ? 10.4 : 7, -12 + s * 7.6, 1.2, BLOOM); bush(b, 5.6, -12 + s * 9.6, 1, LEAF[0], LEAF[1], '#c9686a'); bush(b, 8.4, -12 + s * 9.6, 1, LEAF[0], LEAF[1], '#c9686a'); }
  b.box(4.2, 3.7, -12, 0.5, 0.36, 5.8, ROSE); b.box(4.2, 4.06, -12, 0.7, 0.14, 6.4, '#4a2a26'); b.box(4.2, 3, -12, 0.26, 0.24, 4.4, ROSE); lantern(b, 4.2, 3, -12, 0.6, 0.05);
  b.box(14, 0, -12, 6, 0.6, 6.4, STONE); b.box(10.7, 0, -12, 0.7, 0.3, 2.4, STONE); for (const z of [-14.6, -9.4]) for (const x of [11.6, 16.4]) b.box(x, 0.6, z, 0.3, 3, 0.3, ROSE); b.box(14.6, 0.6, -12, 3.6, 3, 4.6, HOMES[2][0]); b.glow(12.76, 0.9, -12, 0.1, 2, 3, '#ffb868', 0.05, 0.8); for (const z of [-13.5, -12, -10.5]) b.box(12.7, 0.6, z, 0.12, 2.6, 0.14, '#38292c'); b.light(12, 2, -12, 6, HONEY, 0.8);
  roofing(b, 14, 3.6, -12, 6, 6.4, HOMES[0][1], HOMES[0][2], HOMES[2][0], { hip: true, steep: 0.8 }); hill(b, 28, -12, 14, 26, 11, NIGHT); pine(b, 20, -4, 2, LEAF); pine(b, 20, -20, 2.2, LEAF); pine(b, 22, -12, 2.6, LEAF);
};
// A little house to drink tea in
const tea = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => { b.box(0, 0, 0, 4.2, 0.3, 3.2, BEAM); for (const [x, z] of [[-1.9, -1.4], [1.9, -1.4], [-1.9, 1.4], [1.9, 1.4]]) b.box(x, 0.3, z, 0.18, 2.5, 0.18, WOOD); b.box(0, 2.8, 0, 5, 0.22, 4, ROSE); b.box(0, 3, 0, 3.8, 0.4, 2.8, '#b8607a'); b.box(0, 3.4, 0, 2, 0.4, 1.4, ROSE); b.box(0, 0.7, 0, 1.4, 0.14, 1.1, WOOD); b.box(0, 0.3, 0, 0.3, 0.4, 0.3, WOOD); b.box(-0.2, 0.84, 0, 0.36, 0.3, 0.36, CREAM); for (const s of [-1, 1]) b.box(s * 1.2, 0.3, 0.2, 0.55, 0.16, 0.55, '#c9686a'); lantern(b, 0, 2.7, 0.9, 0.5, 0.1); lantern(b, -1.8, 2.7, 1.9, 0.32, 0.4, HONEY); lantern(b, 1.8, 2.7, 1.9, 0.32, 0.5, HONEY); }, -0.4);
// Everything to eat, stall next to stall
const foodLane = (b: Builder) => {
  verge(b); behind(b, 6, 1); sweets(b, 5.2, -5); noodles(b, 5.2, -12); dumplings(b, 5.2, -19); person(b, 'scruff', '#8fa8d8', 'guitar', 3.9, -15.3, -0.5); for (const z of [-1.4, -8.6, -15.6, -22.6]) { b.box(2.8, 0, z, 0.3, 0.8, 0.3, STONE); b.glow(2.8, 0.8, z, 0.26, 0.24, 0.26, AMBER, 0.1); b.box(2.8, 1.04, z, 0.4, 0.1, 0.4, STONE); }
};

export const market: Place = {
  id: 'market',
  sky(p) { // deep blue above, and at the bottom the glow of a thousand lanterns
    p.bands(['#060a1a', '#091024', '#0c1630', '#111e3e', '#18284e', '#20325e', '#2a3a6a', '#3a426e', '#6e5264', '#b87a4c']);
    p.stars(260, 96, '#51658f', '#dfe6f6');
    p.disc('#e8bf7a', 160, 98, 9.4); p.disc('#cf9c5e', 160, 98, 9.4, 1); for (const [x, y, w, h] of [[-5, -4, 4, 3], [2, 2, 4, 2], [-3, 5, 3, 1], [4, -6, 2, 2]]) p.r('#b5834e', 160 + x, 98 + y, w, h);
    for (const [x, y, w] of [[60, 88, 40], [96, 92, 22], [226, 90, 52], [250, 95, 26], [20, 100, 34], [186, 86, 18]]) p.cloud('#4c4c72', x, y, w, 1);
    p.ridge('#2c365e', 113, 9, 1); p.ridge('#1f2a4c', 118, 7, 5);
  },
  clouds: ['#2f3a62', '#565478'],
  glow: 1.7, haze: '#2b3560', above: '#5f78bc', below: '#3a2c38', sun: '#dc9c60', from: [-0.5, 0.75, 0.55], floor: '#232e48', lamp: '#ff9d3c', pool: '#ff8c28', posts: [6, 3],
  ground(u, v) {
    const n = cloudy(u, v, 4, 1), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32));
    const lane = u > 2.7 && u < 9.5 + cloudy(u, v, 6, 3) * 2 && n > 0.34; // trodden paths and old paving between the stalls
    if (lane) { const row = Math.floor(v / 0.8), off = row % 2 ? 0.55 : 0, x = (u + off) % 1.12, y = v % 0.8; return x < 0.16 || y < 0.16 ? '#2f3348' : fine > 0.78 ? '#6c6870' : hash(Math.floor((u + off) / 1.12), row) > 0.5 ? '#5b5a68' : '#4f5060'; }
    return fine > 0.93 && n > 0.5 ? '#4a6460' : n > 0.62 ? '#38504e' : n > 0.4 || fine > 0.6 ? '#304549' : '#2a3b44';
  },
  path(u, v) { const row = Math.floor(v / 0.64), x = (u + (row % 2 ? 0.4 : 0)) % 0.8, y = v % 0.64, k = hash(Math.floor((u + (row % 2 ? 0.4 : 0)) / 0.8), row); return x < 0.12 || y < 0.12 ? '#2a2c40' : k > 0.7 ? '#6a6468' : k > 0.35 ? '#5a575f' : '#4f4e59'; },
  surface: 0,
  curb(b) { for (let i = 0; i < 24; i++) { b.box(0.18, 0, -i - 0.5, 0.36, 0.16 + (i % 3) * 0.03, 0.92, i % 2 ? '#596073' : '#4e5568'); } for (let i = 0; i < 4; i++) { b.box(0.5, 0, -i * 6 - 3, 0.2, 0.62, 0.2, '#495166'); b.glow(0.5, 0.6, -i * 6 - 3, 0.22, 0.2, 0.22, AMBER, 0.08 + i * 0.12); b.box(0.5, 0.8, -i * 6 - 3, 0.32, 0.08, 0.32, '#495166'); b.light(0.5, 0.9, -i * 6 - 3, 3.2, AMBER, 0.75); } },
  stretches: [
    (b) => { edge(b); behind(b, 0); noodles(b, 5.2, -5.6); table(b, 4.9, -14.6, 5); table(b, 7.9, -16.4, 5); garland(b, 6.4, -11, 6.4, -21, 3.4, 9); barrel(b, 3.4, -20.6, 0.7); crate(b, 3.4, -21.8, 0.8); }, // noodles, and long tables to eat them at
    (b) => { edge(b); behind(b, 1, 2); striker(b, 5.4, -5.6); prizes(b, 5.4, -12.4); b.at(5.4, 0, -19.2, () => { awning(b, 0, 3.1, 0.1, 3.7, 1.7, PLUM, '#a08cc4'); cabinet(b, -0.8, 0, '#3c4a78', '#e0a070'); cabinet(b, 0.75, -0.1, '#7a3c38', '#8fb0c8'); for (const s of [-1, 1]) b.box(s * 1.75, 0, -0.6, 0.14, 3.1, 0.14, BEAM); lantern(b, 1.6, 2.85, 1.05, 0.36, 0.15, HONEY); }, -0.9); }, // the corner with the games
    (b) => { edge(b); behind(b, 2, 1); tent(b, 6.2, -9); post(b, 2.8, -16.4, 3.1, 0.12); person(b, 'puff', '#b89ad0', 'juggle', 3.7, -12.8, -0.3); fence(b, 3, -23, -18.4); bush(b, 4.4, -20, 1, LEAF[0], LEAF[1], '#c9686a'); }, // the tent of the fortune teller
    (b) => { edge(b); behind(b, 3, 2); makers(b, 5.2, -5.4); post(b, 2.7, -10.6, 3.1, 0.18); tea(b, 6.8, -18.4); well(b, 5, -13.8); person(b, 'fan', '#d08a6e', 'camera', 3.4, -8.2, 0.6); }, // a tea house at a pond
    (b) => { verge(b); behind(b, 4, 2); drums(b, 6.4, -9.6); bench(b, 4.2, -20.4); bush(b, 4.6, -22.6, 1, LEAF[0], LEAF[1], '#c9686a'); },
    (b) => { edge(b); behind(b, 5, 1); b.at(6.2, 0, -9.4, () => { wishes(b, 0, 0); shroom(b, -2.2, -1.6, 1, '#a05a6c'); shroom(b, -1.7, -2.4, 0.6, '#b8785c'); shroom(b, 2, 1.6, 0.8, '#a05a6c'); }, 0, 1.45); post(b, 2.8, -17, 3, 0.15); bench(b, 4, -19.4); pine(b, 7.6, -20, 1.2, LEAF); }, // the wishing tree
    shopRow, waterside, garden, foodLane
  ],
  skyline(b) {
    const glass = ['#ffb060', '#ff9050', '#ffd08a', '#c98a9a'];
    for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (13 + n * 4.7 + b.random() * 2), h = 7 + b.random() ** 1.5 * 12, z = -92 - b.random() * 8; tower(b, x, z, 4 + b.random() * 2, h, 4, b.pick(['#2b334a', '#33394b', '#283046']), '#202638', glass, 0.42); if (i % 3 === 0) b.box(x, h - 0.4, z, 0.3, 2.4, 0.3, '#202638'); }
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; hill(b, s * (9 + (i >> 1) * 7), -84, 9, 5, 2.4 + b.random() * 2.4, ['#2d3243', '#364058', '#3f4c5f']); }
  },
  actors: [
    { // the legs of the big wheel: two big triangles, with a lamp on every step
      build(b) { for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { b.box(s * (8.4 - i * 0.56), i - 0.6, 1.5, 1, 1.1, 0.8, i % 2 ? '#cfa878' : '#a8604a'); if (i % 2) b.glow(s * (8.4 - i * 0.56), i - 0.3, 2, 0.4, 0.4, 0.2, HONEY, i * 0.05); } for (const [y, w] of [[4.2, 11], [8.4, 6.4]]) b.box(0, y, 1.4, w, 0.6, 0.5, '#a8604a'); b.box(0, 13.6, 0.6, 2.6, 2.6, 2.4, '#cfa878'); b.glow(0, 14.3, 1.9, 1.2, 1.2, 0.2, AMBER, 0); b.box(0, -1.6, 0, 20, 1.6, 5, '#434d68'); },
      move(o, s) { perch(o, s, -13, -0.4, 0.62, -77); }
    },
    { // and the wheel, with a lantern in every cabin
      build(b) {
        for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; b.box(Math.cos(a) * 12, Math.sin(a) * 12 - 0.6, 0, 1.75, 1.6, 0.8, i % 2 ? '#d0b48c' : '#a85a48'); if (i % 2) b.glow(Math.cos(a) * 11.2, Math.sin(a) * 11.2 - 0.2, 0.6, 0.6, 0.6, 0.3, i % 4 === 1 ? HONEY : '#ff9a6a', (i / 48) * 0.6); }
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; for (let r = 1; r < 15; r++) b.box(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8 - 0.3, 0, 0.66, 0.66, 0.42, '#8c745c'); b.glow(Math.cos(a) * 13.4, Math.sin(a) * 13.4 - 0.9, 0.3, 1.9, 1.9, 1.5, [AMBER, '#ff8a5a', HONEY][i % 3], 0.05 + (i % 4) * 0.12); b.box(Math.cos(a) * 13.4, Math.sin(a) * 13.4 + 1, 0.3, 2.2, 0.4, 1.8, '#3a2c30'); }
      },
      move(o, s) { perch(o, s, -13, 8.8, 0.62); o.rotation.z = s.calm ? 0.2 : (s.flow * Math.PI) / 80; }
    },
    { // in a chorus a big star of light opens in its middle and turns the other way
      build(b) { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, far = i % 2 ? 6 : 9.4; for (let r = 1.4; r < far; r += 1) b.glow(Math.cos(a) * r, Math.sin(a) * r - 0.4, 0.9, 1.5 - r * 0.1, 1.5 - r * 0.1, 0.3, r > 5 ? AMBER : HONEY, 0, 0.9); } b.glow(0, -1.3, 1, 2.6, 2.6, 0.4, '#ffe6b0', 0); },
      move(o, s) { perch(o, s, -13, 8.8, 0.62 * Math.max(0.01, s.party) * (s.calm ? 1 : 1 + 0.07 * Math.cos(s.beat * Math.PI / 2))); o.rotation.z = s.calm ? 0 : -s.time * 0.14; o.visible = s.party > 0.03; }
    }
  ],
  folk: ['puff', 'fan', 'scruff'], tints: ['#e0b078', '#d08a6e', '#8fa8d8', '#e8d4a4'],
  air: { kind: 'drift', colors: ['#ffd08a', '#ff9e6a'], count: 90, size: 0.07 }, flyers: '#5a6482',
  boards: ['#54382c', '#7c5638', '#ffb45e'],
  stage(b) {
    for (let i = 0; i < 27; i++) b.box(i - 13, 0, -4.4 + (i % 2) * 0.24, 1, 11.6, 0.3, ['#6a2430', '#581c28', '#7a2c36'][i % 3]);
    for (const s of [-1, 1]) { b.box(s * 13.4, 0, -3, 1.2, 12, 1.2, '#8a5a3c'); for (let i = 0; i < 9; i++) b.glow(s * 13.4, 0.8 + i * 1.25, -2.35, 0.36, 0.36, 0.1, HONEY, 0.05 + i * 0.08); for (let i = 0; i < 3; i++) b.box(s * (11.6 - i * 0.8), 8.4 + i * 1.1, -3.4, 2.6 - i * 0.5, 1.2, 0.3, '#94402f'); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 3.2; b.box(x, 11.4 - (i % 2) * 0.5, -3.2, 3.3, 1.8, 0.8, i % 2 ? CREAM : ROSE); } b.box(0, 12.8, -3, 28.6, 1, 1.6, '#8a5a3c'); b.box(0, 13.7, -3, 12, 1, 1.2, '#a87048');
    for (let i = 0; i < 22; i++) b.glow((i - 10.5) * 1.24, 13.1, -2.15, 0.32, 0.32, 0.1, '#ffb45e', (i % 4) * 0.2);
    picture(b, 5.6, 5.4, -3.98, 0.5, ['..####.', '.###...', '###....', '###....', '###....', '.###..#', '..####.'], { '#': '#e0b070' }, 0.2, 0.14); // hangs on the curtain
    for (const [x, y] of [[-10.5, 8.6], [-8, 7.4], [-5.6, 8.8], [9.4, 8.2], [11, 6.8]]) { b.box(x, y + 1.6, -2.6, 0.08, 11.3 - y, 0.08, DARK); lantern(b, x, y + 1.6, -2.6, 1.2, 0.15, AMBER, PEACH, 7); }
  }
};
