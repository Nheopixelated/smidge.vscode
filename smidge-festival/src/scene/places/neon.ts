// The rainy city: wet streets that carry the light of every sign, a train on a bridge, and a paper-thin jellyfish of light over the roofs.
import { cloudy, hash, type Builder } from './build';
import { awning, crate, CREAM, DARK, HONEY, house, lamps, picture, scatter } from './kit';
import { perch, tower, type Place } from './place';

// Signs are softer than the notes on purpose
const TEAL = '#4fa8b0', PINK = '#c0628e', LILAC = '#8f78c8', CORAL = '#d9785a', STEEL = '#4f5878', WALL = ['#3a3f60', '#443c62', '#34455f', '#4c3f58'];
const SIGNS: string[][] = [
  ['.#######.', '#.......#', '#.##.##.#', '#.......#', '#..###..#', '.#######.', '...#.#...'], // a smiling screen
  ['...##...', '..####..', '.######.', '########', '..#..#..', '.#....#.'], // an umbrella
  ['#.#.#.#', '#.#.#.#', '#######', '.#####.', '.#####.', '..###..'], // a fork and bowl
  ['..#...', '.##...', '#####.', '..##..', '..#...', '.#....'], // a spark
  ['.##..##.', '########', '########', '.######.', '..####..', '...##...'], // a heart
  ['.####.', '#....#', '#.##.#', '#.##.#', '#....#', '.####.'] // a record
];
const sign = (b: Builder, x: number, y: number, z: number, i: number, color: string, px = 0.2, when = 0.15) => { const s = SIGNS[i % 6], w = s[0].length * px, h = s.length * px; b.box(x, y - 0.16, z - 0.1, w + 0.4, h + 0.32, 0.16, '#262a42'); picture(b, x, y, z, px, s, { '#': color }, when, 0.1); b.light(x, y, z + 1, 5, color, 0.6); };
const upright = (b: Builder, x: number, y: number, z: number, color: string, n = 5, when = 0.2) => { b.box(x, y - 0.1, z, 0.24, n * 0.74 + 0.2, 0.9, '#262a42'); for (let i = 0; i < n; i++) { b.glow(x - 0.02, y + i * 0.74, z, 0.32, 0.5, 0.56, i % 2 ? color : CREAM, when + i * 0.03, i % 2 ? 1 : 0.7); } b.light(x - 0.6, y + 1, z + 0.4, 5, color, 0.6); };
const vending = (b: Builder, x: number, z: number, c: string, face: string) => { b.box(x, 0, z, 1.3, 2.4, 1, c); b.glow(x, 0.95, z + 0.48, 1, 1.2, 0.08, face, 0); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) b.box(x - 0.36 + i * 0.24, 1 + r * 0.38, z + 0.54, 0.14, 0.24, 0.06, [PINK, HONEY, TEAL, CORAL][(i + r) % 4]); b.box(x, 0.3, z + 0.5, 0.9, 0.3, 0.06, DARK); b.box(x, 2.4, z, 1.4, 0.12, 1.1, DARK); b.light(x, 1.4, z + 1.2, 4, face, 0.75); };
const block = (b: Builder, x: number, z: number, i: number, h: number, w = 5, d = 5.4) => {
  house(b, x, z, { w, d, h, wall: WALL[i % 4], trim: '#272b44', roof: '#2c3150', tip: '#3c4266', top: 'flat', glass: ['#ffb464', '#8fc0d0', '#e09ab0', '#ffd08a'], lit: 0.62, size: 1.05 });
  awning(b, x - w / 2 - 0.6, 2.5, z, 1.2, d * 0.8, [PINK, TEAL, LILAC][i % 3], '#d8c8d8'); b.glow(x - w / 2 - 0.08, 0.5, z, 0.1, 1.7, d * 0.62, ['#ffb870', '#9fd0d8', '#e8a8c0'][i % 3], 0.05, 0.85); b.light(x - w / 2 - 1.2, 1.4, z, 5.4, ['#ffa860', '#6fc0cc', '#d87aa0'][i % 3], 0.8);
  upright(b, x - w / 2 - 0.2, 3.6, z + d / 2 - 0.4, [TEAL, PINK, CORAL][i % 3], Math.min(7, Math.floor((h - 3.6) / 0.9)));
  b.box(x + w * 0.2, h + 0.3, z + 1, 0.9, 1.3, 0.9, STEEL); b.box(x - w * 0.25, h + 0.3, z - 0.6, 0.08, 2.4, 0.08, STEEL); b.glow(x - w * 0.25, h + 2.7, z - 0.6, 0.2, 0.2, 0.2, '#e0605a', 0.1); for (let k = 0; k < 3; k++) if (4.6 + k * 1.6 < h) b.box(x - w / 2 - 0.12, 3.8 + k * 1.6, z - 0.4 - k * 0.6, 0.4, 0.5, 0.8, STEEL);
};
const pole = (b: Builder, x: number, z: number) => { b.box(x, 0, z, 0.24, 6.4, 0.24, '#3c4260'); for (const y of [5.3, 5.9]) b.box(x, y, z, 0.12, 0.12, 2, '#3c4260'); b.box(x + 0.3, 4.4, z, 0.5, 0.8, 0.5, STEEL); for (const s of [-0.8, 0.8]) b.box(x + s * 0.04, 5.95, z - 12, 0.04, 0.04, 24, '#2b3050'); b.box(x - 0.5, 4, z, 1.1, 0.1, 0.12, '#3c4260'); b.glow(x - 0.9, 3.86, z, 0.6, 0.14, 0.3, '#ffe0a0', 0.05); b.light(x - 0.9, 3.4, z, 5.4, '#ffd090', 0.75); };
const stand = (b: Builder, x: number, z: number, i: number) => b.at(x, 0, z, () => { b.box(0, 0.3, 0, 3.6, 1, 1.5, ['#6a4870', '#3f6478'][i % 2]); b.box(0, 1.3, 0, 3.8, 0.12, 1.7, STEEL); for (const s of [-1.7, 1.7]) b.box(s, 1.3, -0.5, 0.1, 1.5, 0.1, STEEL); awning(b, 0, 2.8, 0.1, 4, 2, [CORAL, TEAL][i % 2], CREAM); b.glow(0, 1.5, -0.6, 3, 1, 0.08, '#ffb070', 0.05, 0.8); b.box(-0.9, 1.42, 0.1, 0.6, 0.5, 0.5, '#8088a8'); b.box(0.2, 1.42, 0.2, 0.4, 0.24, 0.4, CREAM); b.box(0.9, 1.42, 0.2, 0.4, 0.24, 0.4, CREAM); for (const s of [-1.1, 1.1]) b.box(s, 0, 0.6, 0.6, 0.6, 0.2, DARK); b.light(0, 1.8, 1.2, 5, '#ffa860', 0.85); for (const s of [-0.9, 0.3, 1.4]) { b.box(s, 0, 1.6, 0.44, 0.6, 0.44, STEEL); b.box(s, 0.6, 1.6, 0.5, 0.1, 0.5, PINK); } }, -0.95);
const bike = (b: Builder, x: number, z: number, c: string) => { for (const s of [-0.62, 0.62]) { b.box(x, 0, z + s, 0.16, 0.56, 0.56, '#23263c'); b.box(x, 0.18, z + s, 0.2, 0.2, 0.2, '#8088a8'); } b.box(x, 0.42, z, 0.2, 0.32, 1, c); b.box(x, 0.72, z - 0.2, 0.3, 0.14, 0.5, DARK); b.box(x, 0.7, z + 0.5, 0.7, 0.1, 0.1, '#8088a8'); b.glow(x, 0.56, z + 0.78, 0.18, 0.18, 0.08, '#ffe0a0', 0.3); };
const edge = (b: Builder) => {
  scatter(b, 7, 0.8, 2.5, (x, z, i) => (i % 3 === 0 ? (b.box(x, 0, z, 0.3, 0.7, 0.3, '#5a628a'), b.glow(x, 0.7, z, 0.34, 0.12, 0.34, TEAL, 0.2)) : i % 3 === 1 ? (b.box(x, 0, z, 0.8, 0.45, 0.5, '#4a4f70'), b.soft(() => { b.box(x, 0.45, z, 0.7, 0.4, 0.4, '#3f6a62'); b.box(x + 0.1, 0.8, z, 0.4, 0.24, 0.3, '#5a8c78'); })) : crate(b, x, z, 0.45, 0, '#4d5478', '#626a92')));
};
const towers = (b: Builder, i: number) => { tower(b, 20.6, -8, 6, 13 + (i % 3) * 3, 7, WALL[(i + 2) % 4], '#2c3150', ['#ffb464', '#8fc0d0', '#d88aa8'], 0.5, 1.4, 0); tower(b, 21.4, -19, 6, 11 + (i % 2) * 5, 6, WALL[i % 4], '#2c3150', ['#ffb464', '#ffd08a', '#8fc0d0'], 0.5, 1.4, 0); tower(b, 30, -12, 9, 20, 16, '#30365a', '#262b48', ['#c98a9a', '#ffb464', '#7fa8c0'], 0.4, 1.6, 0); lamps(b, 8.6, 5.6, -8, 9.6, 6.4, -16, 9, 0.35, [HONEY, '#d88aa8', TEAL], 1); for (const [x, z, h] of [[8.6, -8, 5.8], [9.6, -16, 6.6]]) b.box(x, 0, z, 0.18, h, 0.18, STEEL); };
const behind = (b: Builder, i: number) => { block(b, 13, -5.4, i, 6.4 + (i % 3) * 1.8); block(b, 13.4, -17.4, i + 1, 8.6 - (i % 2) * 2); towers(b, i); };

const car = (b: Builder, x: number, z: number, c: string, turn = Math.PI / 2, taxi = false) => b.at(x, 0, z, () => { b.box(0, 0.35, 0, 4.2, 0.85, 1.8, c); b.box(-0.2, 1.2, 0, 2.5, 0.75, 1.6, '#3a4060'); b.box(-0.2, 1.95, 0, 2.3, 0.12, 1.5, c); for (const s of [-1, 1]) { b.glow(-0.2, 1.3, s * 0.82, 2.2, 0.5, 0.06, '#8fb0c0', 0.05, 0.6); for (const t of [-1.3, 1.3]) { b.box(t, 0, s * 0.86, 0.8, 0.74, 0.22, '#1f2236'); b.box(t, 0.24, s * 0.98, 0.3, 0.3, 0.06, '#8088a8'); } b.glow(2.1, 0.68, s * 0.6, 0.1, 0.26, 0.36, '#ffe0a0', 0); b.glow(-2.1, 0.68, s * 0.6, 0.1, 0.22, 0.36, '#e0605a', 0.1); } if (taxi) b.box(-0.2, 2.07, 0, 0.8, 0.28, 0.4, HONEY); b.light(2.8, 0.8, 0, 3.6, '#ffe0a0', 0.6); }, turn);
// Shops under flats, wall to wall, with bicycles in a rack before them
const shops = (b: Builder) => { scatter(b, 4, 0.9, 2, (x, z) => crate(b, x, z, 0.45, 0, '#4d5478', '#626a92')); [7.6, 9.8, 6.6, 8.6].forEach((h, k) => block(b, 11.4, -3 - k * 6, k, h, 5, 5.9)); pole(b, 3, -11); for (let i = 0; i < 3; i++) bike(b, 4.2 + i * 0.75, -13.6, [CORAL, TEAL, LILAC][i]); b.box(4.95, 0.3, -13, 2.4, 0.08, 0.08, '#8088a8'); for (const x of [3.8, 6.1]) b.box(x, 0, -13, 0.08, 0.36, 0.08, '#8088a8'); car(b, 6.2, -5, '#6a7ab0'); car(b, 6.2, -20, HONEY, Math.PI / 2, true); towers(b, 1); };
// A stop of the city train: platform, roof, clock, and a train that waits
const stop = (b: Builder) => {
  scatter(b, 5, 0.9, 2.2, (x, z) => crate(b, x, z, 0.4, 0, '#4d5478', '#626a92'));
  b.box(7, 0, -12, 4.6, 0.8, 21, '#5a628a'); b.box(7, 0.8, -12, 4.7, 0.1, 21.1, '#6c749a'); b.box(8.9, 0.9, -12, 0.3, 0.03, 21, HONEY); for (let i = 0; i < 3; i++) b.box(4.2 - i * 0.4, 0, -12, 0.42, 0.6 - i * 0.2, 3, '#6c749a');
  for (const z of [-4, -9.4, -14.6, -20]) { b.box(6.6, 0.9, z, 0.26, 3.3, 0.26, STEEL); b.box(6.6, 3.9, z, 3.4, 0.16, 0.16, STEEL); } b.box(6.8, 4.15, -12, 4.6, 0.22, 18.6, TEAL); b.box(4.5, 3.95, -12, 0.14, 0.36, 18.6, CREAM); b.box(6.8, 4.37, -12, 3, 0.16, 18.6, '#3f8088');
  b.glow(6.2, 4.05, -12, 0.24, 0.1, 17, '#d8ecf0', 0.02); for (const z of [-6, -12, -18]) b.light(5.4, 3.2, z, 5.4, '#b0d8e4', 0.7); for (const z of [-6.6, -17.4]) { b.box(6, 1.3, z, 0.7, 0.12, 2.4, PINK); b.box(6.3, 1.4, z, 0.1, 0.6, 2.4, PINK); for (const s of [-1, 1]) b.box(6, 0.9, z + s, 0.5, 0.42, 0.12, STEEL); }
  b.box(6.6, 3.1, -9.2, 1.1, 0.9, 0.24, DARK); b.glow(6.6, 3.2, -9.05, 0.84, 0.68, 0.08, '#ffe8c0', 0); b.box(6.6, 3.5, -8.99, 0.08, 0.34, 0.04, DARK); b.box(6.74, 3.5, -8.99, 0.3, 0.08, 0.04, DARK); vending(b, 7.4, -3.4, '#8a4a68', '#ffc890');
  b.box(10.9, 0, -12, 3, 0.1, 24, '#3a4060'); for (const s of [-0.7, 0.7]) b.box(10.9 + s, 0.1, -12, 0.14, 0.1, 24, '#8088a8'); for (const z of [-7, -17.2]) { b.box(10.9, 0.3, z, 2.6, 0.6, 9.4, '#30365a'); b.box(10.9, 0.8, z, 2.8, 2.7, 9.8, '#9098bc'); b.box(9.47, 1.1, z, 0.1, 0.4, 9.8, CORAL); b.box(10.9, 3.5, z, 2.2, 0.3, 9.2, STEEL); for (let i = 0; i < 6; i++) b.glow(9.47, 1.9, z - 3.9 + i * 1.56, 0.1, 1.1, 1.1, i % 3 === 1 ? '#ffc890' : '#ffe0b0', 0.03, 0.85); } b.box(10.9, 0.9, -12.1, 2, 2, 0.6, DARK);
  block(b, 17, -6, 2, 9); block(b, 17, -18, 3, 11); towers(b, 2);
};
// A house that is still being built, with its crane
const site = (b: Builder) => {
  b.box(3.8, 0, -12, 0.1, 1.2, 20, '#5a628a'); for (let i = 0; i < 10; i++) { b.box(3.73, 0.5, -3 - i * 2, 0.08, 0.5, 1, i % 2 ? CORAL : CREAM); } for (const z of [-2.4, -9, -15, -21.6]) b.box(3.8, 0, z, 0.2, 1.7, 0.2, STEEL); for (const z of [-9, -15]) b.glow(3.8, 1.7, z, 0.24, 0.24, 0.24, '#ffb060', 0.05);
  for (const y of [0, 3, 6]) { b.box(10.4, y, -11, 8.6, 0.34, 13.6, y ? '#6c749a' : '#5a628a'); for (const x of [6.6, 10.4, 14.2]) for (const z of [-4.8, -11, -17.2]) if (y < 6 || z > -12) b.box(x, y + 0.3, z, 0.5, y < 6 ? 2.74 : 2, 0.5, '#5a628a'); }
  b.box(9, 3.3, -17.2, 4, 2.5, 0.2, CORAL); b.box(12.4, 3.3, -4.9, 3.2, 1.6, 0.2, CORAL); for (const [x, z] of [[8, -6], [9.2, -6], [8.6, -6.2]] as const) crate(b, x, z, 1, 3.34, '#8a6a58', '#a88468'); for (const [y, x, z] of [[2.7, 8.4, -8], [2.7, 12, -14], [5.7, 8.4, -13]] as const) { b.glow(x, y, z, 0.6, 0.3, 0.3, '#ffe0a0', 0.05); b.light(x, y - 0.6, z, 6, '#ffd090', 0.9); }
  for (let i = 0; i < 13; i++) { for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.box(17.6 + dx, i * 1.3, -11 + dz, 0.16, 1.3, 0.16, HONEY); b.box(17.6, i * 1.3, -10.4, 1.3, 0.14, 0.14, HONEY); b.box(17, i * 1.3, -11, 0.14, 0.14, 1.3, HONEY); } // the mast
  b.box(17.6, 16.8, -11, 1.8, 1.5, 1.8, '#c89a50'); b.glow(16.66, 17.2, -11, 0.1, 0.8, 1.1, '#ffe0a0', 0.1); b.box(14.4, 18.2, -11, 15, 0.24, 0.24, HONEY); b.box(14.4, 19.2, -11, 13, 0.16, 0.16, HONEY); for (let i = 0; i < 9; i++) b.box(8.4 + i * 1.5, 18.2, -11, 0.14, 1.1, 0.14, HONEY); b.box(21.4, 17.2, -11, 1.6, 1.4, 1.2, '#5a628a'); b.glow(7.2, 18.4, -11, 0.4, 0.4, 0.4, '#e0605a', 0);
  b.box(9, 11.2, -11, 0.08, 7.1, 0.08, DARK); b.box(9, 10.9, -11, 0.3, 0.4, 0.3, HONEY); for (const s of [-1, 1]) b.box(9, 10.3, -11 + s * 1.2, 0.06, 0.8, 0.06, DARK); b.box(9, 10.9, -11, 0.1, 0.12, 2.6, DARK); b.box(9, 10, -11, 0.4, 0.4, 5, CORAL); // and what hangs on it
  block(b, 13, -21, 0, 6.4, 5, 4.6); towers(b, 3); pole(b, 2.9, -19.6);
};
// The filling station: a bright roof on two pillars
const pumps = (b: Builder) => {
  scatter(b, 4, 0.9, 2.2, (x, z) => { b.box(x, 0, z, 0.8, 0.45, 0.5, '#4a4f70'); b.soft(() => b.box(x, 0.45, z, 0.7, 0.4, 0.4, '#3f6a62')); });
  b.box(7.4, 0, -10, 1.3, 0.24, 9, '#8088a8'); for (const z of [-13.4, -6.6]) b.box(7.4, 0.2, z, 0.6, 4.4, 0.6, '#9098bc'); b.box(7.4, 4.6, -10, 6.6, 0.7, 11.4, CREAM); b.box(7.4, 4.8, -10, 6.76, 0.28, 11.56, CORAL); b.box(7.4, 5.3, -10, 6, 0.14, 10.8, '#5a628a');
  for (const x of [5.6, 9.2]) for (const z of [-13, -10, -7]) b.glow(x, 4.52, z, 1.1, 0.12, 1.1, '#fff0d0', 0.02); for (const z of [-13, -7]) b.light(5.6, 3.4, z, 7, '#ffe4b8', 0.85);
  for (const [z, c] of [[-11.6, TEAL], [-8.4, CORAL]] as const) { b.box(7.4, 0.24, z, 0.8, 1.7, 1.2, c); b.box(7.4, 1.94, z, 0.9, 0.16, 1.3, CREAM); b.glow(6.98, 1.2, z, 0.08, 0.5, 0.8, '#ffe8c0', 0); b.box(6.94, 0.6, z + 0.4, 0.1, 0.5, 0.14, DARK); } car(b, 5, -11, '#8a5a90');
  block(b, 14, -5, 1, 5.4, 5, 7); b.box(14, 0, -17, 6, 3.4, 9, '#5a628a'); b.box(14, 3.4, -17, 6.4, 0.3, 9.4, CORAL); b.glow(10.96, 0.7, -16.6, 0.1, 2, 6, '#ffe0b0', 0.05, 0.85); for (let i = 0; i < 4; i++) b.box(10.9, 0.6, -14 - i * 1.8, 0.14, 2.2, 0.16, STEEL); b.light(9.8, 1.6, -17, 6, '#ffd8a0', 0.8);
  b.box(3.8, 0, -20.6, 0.4, 4.4, 0.4, '#9098bc'); sign(b, 3.8, 4.4, -20.4, 3, HONEY, 0.32); towers(b, 0);
};

export const neon: Place = {
  id: 'neon',
  sky(p) {
    p.bands(['#0a0c22', '#0f122e', '#15183a', '#1d1f47', '#292854', '#3a3160', '#50396a', '#6c4272', '#8d4f74', '#b06472']);
    p.stars(70, 70, '#5a5f8c', '#c0c8e8', 5);
    p.disc('#e0906a', 164, 105, 13); for (const y of [101, 105, 108.5, 112]) p.r('#8d4f74', 148, y, 34, 1); // a low sun behind rain clouds
    for (const [x, y, w] of [[40, 90, 60], [110, 86, 46], [196, 90, 70], [262, 96, 50], [90, 98, 40]]) p.cloud('#4b3a68', x, y, w, 2);
  },
  clouds: ['#343058', '#574370'],
  haze: '#40406c', above: '#8f9ad4', below: '#3c3458', sun: '#d8c0e0', from: [0.3, 0.85, 0.45], floor: '#2c3050', lamp: '#ff9ab0',
  ground(u, v) {
    const n = cloudy(u, v, 4, 4), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32));
    if (u < 3) { const a = u % 1, c = v % 1; return a < 0.16 || c < 0.16 ? '#3a4060' : (Math.floor(u) + Math.floor(v)) % 2 ? '#565e84' : '#4e567a'; }
    if (u < 3.3) return '#6c749a';
    if (u < 9.4) return Math.abs(u - 6.4) < 0.14 && v % 3 < 1.7 ? '#a89a88' : fine > 0.86 ? '#43496a' : n > 0.55 ? '#33385a' : '#2d3252';
    return u % 1.2 < 0.16 || v % 1.2 < 0.16 ? '#383d5e' : '#474e72';
  },
  wet(u, v) { const n = cloudy(u, v, 3.4, 8); return u > 3.3 && u < 9.4 ? 0.55 + (n > 0.55 ? 0.45 : 0) : n > 0.66 ? 0.8 : 0.2; },
  path(u, v) { const a = u % 0.8, c = v % 0.8; return a < 0.12 || c < 0.12 ? '#333858' : hash(Math.floor(u / 0.8), Math.floor(v / 0.8)) > 0.6 ? '#525a80' : '#474e72'; },
  surface: 3,
  curb(b) { b.box(0.16, 0, -12, 0.32, 0.2, 24, '#6c749a'); for (let i = 0; i < 12; i++) b.box(0.16, 0.2, -i * 2 - 0.5, 0.33, 0.04, 1, '#a08a8a'); for (let i = 0; i < 6; i++) { b.glow(0.4, 0.04, -i * 4 - 2, 0.1, 0.12, 1.6, i % 2 ? TEAL : LILAC, 0.1 + i * 0.1, 0.8); } },
  stretches: [
    (b) => { edge(b); behind(b, 0); vending(b, 4.2, -5, '#5a6290', '#a8d8e0'); vending(b, 5.6, -5.2, '#8a4a68', '#ffc890'); stand(b, 5.6, -15.6, 0); pole(b, 3, -10.6); bike(b, 3.9, -20.6, CORAL); sign(b, 8.6, 3, -11, 0, TEAL, 0.24); b.box(8.6, 0, -11.2, 0.2, 3, 0.2, STEEL); },
    (b) => { edge(b); behind(b, 1); b.at(5.4, 0, -6.6, () => { b.box(0, 0, -0.9, 4.2, 3, 0.16, '#5a7a90'); b.box(0, 3, 0, 4.6, 0.2, 2.4, STEEL); for (const s of [-2.1, 2.1]) b.box(s, 0, 0, 0.14, 3, 1.8, '#4a5a78'); b.box(0, 0.5, -0.3, 3, 0.14, 0.7, '#8088a8'); b.glow(1.2, 1, -0.78, 1.3, 1.6, 0.06, '#d88aa8', 0.1, 0.85); b.glow(0, 2.86, 0.4, 3.6, 0.12, 0.3, '#c8e0e8', 0); b.light(0, 2.2, 1, 5, '#a8d0e0', 0.8); }, -0.95); pole(b, 3, -13.4); sign(b, 5.6, 2, -18.4, 1, PINK, 0.3); b.box(5.6, 0, -18.6, 0.2, 2, 0.2, STEEL); crate(b, 4, -19.4, 0.8, 0, '#4d5478', '#626a92'); crate(b, 4.9, -19.8, 0.6, 0, '#4d5478', '#626a92'); },
    (b) => { edge(b); behind(b, 2); stand(b, 5.4, -6.4, 1); pole(b, 3, -11.6); vending(b, 4.4, -16, '#3f6478', '#ffd8a0'); vending(b, 5.8, -16.2, '#5a4a80', '#e0a8c8'); vending(b, 7.2, -16.4, '#5a6290', '#a8d8e0'); bike(b, 4, -19.8, TEAL); sign(b, 8.8, 2.9, -11.2, 3, HONEY, 0.3, 0.3); b.box(8.8, 0, -11.4, 0.2, 2.9, 0.2, STEEL); },
    (b) => { edge(b); behind(b, 3); b.at(5.6, 0, -6, () => { b.box(0, 0.35, 0, 4.4, 1, 1.9, CORAL); b.box(-0.2, 1.35, 0, 2.6, 0.8, 1.7, '#3a4060'); b.glow(-0.2, 1.45, 0.86, 2.3, 0.56, 0.06, '#8fb0c0', 0.05, 0.6); for (const s of [-1.4, 1.4]) { b.box(s, 0, 0.9, 0.9, 0.8, 0.24, '#1f2236'); b.box(s, 0.25, 1.02, 0.34, 0.34, 0.08, '#8088a8'); } b.glow(2.2, 0.7, 0.6, 0.1, 0.3, 0.4, '#ffe0a0', 0); b.box(-0.2, 2.15, 0, 0.9, 0.3, 0.5, HONEY); b.light(2.8, 0.8, 1, 4, '#ffe0a0', 0.7); }, -1.5); pole(b, 3, -11); sign(b, 5.8, 2.4, -17.6, 4, PINK, 0.32); b.box(5.8, 0, -17.8, 0.24, 2.4, 0.24, STEEL); bike(b, 3.8, -16, LILAC); bike(b, 4.6, -16, HONEY); },
    (b) => { edge(b); behind(b, 4); vending(b, 4.4, -5.4, '#8a4a68', '#ffc890'); b.box(6.4, 0, -6, 1.4, 1.1, 1, '#4f6a68'); b.box(6.4, 1.1, -6, 1.5, 0.12, 1.1, '#64807c'); sign(b, 8.8, 3, -8, 2, CORAL, 0.28); b.box(8.8, 0, -8.2, 0.2, 3, 0.2, STEEL); pole(b, 3, -13); stand(b, 5.6, -18, 0); },
    (b) => { edge(b); behind(b, 5); b.at(5.6, 0, -7, () => { for (let i = 0; i < 7; i++) b.box(0, 0, -i * 0.5 + 1.2, 3, 0.26 * i, 0.5, '#565e84'); for (const s of [-1.6, 1.6]) { b.box(s, 0, 0, 0.2, 2.6, 3.4, STEEL); } b.box(0, 3.4, 0, 3.8, 0.3, 3.8, TEAL); b.box(0, 2.4, -1.8, 3.4, 1.2, 0.2, '#262a42'); b.glow(0, 2.7, -1.66, 2.6, 0.5, 0.06, '#ffd8a0', 0.05); b.light(0, 2, 1, 5, '#ffd090', 0.8); }, -0.8); pole(b, 3, -12); sign(b, 5.8, 2.2, -17.4, 5, LILAC, 0.32); b.box(5.8, 0, -17.6, 0.24, 2.2, 0.24, STEEL); vending(b, 4.2, -19.4, '#5a6290', '#a8d8e0'); },
    shops, stop, site, pumps
  ],
  skyline(b) {
    const glass = ['#ffb464', '#8fc0d0', '#d88aa8', '#ffd08a'];
    for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (9 + n * 3.9 + b.random() * 1.6), h = 11 + b.random() * 15 - Math.max(0, 3 - n) * 2, z = -86 - b.random() * 14, w = 3.6 + b.random() * 1.8; tower(b, x, z, w, h, 4, WALL[i % 4], '#262b48', glass, 0.42, 1.4); if (i % 3 === 0) { b.box(x, h - 0.4, z, 0.2, 4.4, 0.2, STEEL); b.glow(x, h + 3.8, z, 0.5, 0.5, 0.5, '#d8605a', 0); } if (i % 5 === 1) for (let k = 0; k < 6; k++) if (k * 1.5 + 4.5 < h) b.glow(x - s * (w / 2 + 0.3), 3 + k * 1.5, z + 1.6, 0.7, 1, 0.4, [PINK, TEAL, LILAC][i % 3], 0.1 + k * 0.08, 0.8); }
    b.box(0, 7, -72, 200, 1.1, 4.4, '#454c74'); b.box(0, 8, -70, 200, 0.5, 0.3, '#5a628a'); for (let i = 0; i < 18; i++) if (i !== 8 && i !== 9) { b.box((i - 8.5) * 10, -0.5, -72, 1.8, 7.6, 2.4, '#3a4066'); b.glow((i - 8.5) * 10, 6.8, -69.9, 1, 0.24, 0.3, HONEY, 0.1); } // the bridge
  },
  actors: [
    { build(b) { for (let k = 0; k < 6; k++) { const x = -k * 11; b.box(x, 0, 0, 10.4, 3.6, 3.2, '#8890b4'); b.box(x, 0.6, 1.62, 10.4, 0.5, 0.1, CORAL); b.box(x, 3.6, 0, 9.6, 0.4, 2.6, STEEL); for (let i = 0; i < 6; i++) b.glow(x - 4 + i * 1.6, 1.5, 1.6, 1.2, 1.3, 0.12, i % 3 === 1 ? '#ffc890' : '#ffe0b0', 0); } b.glow(5.3, 1.2, 0, 0.2, 0.8, 2, '#fff0c8', 0); }, move(o, s) { o.position.set(s.calm ? 26 : ((s.time * 17) % 230) - 80, 6.4, -72); o.scale.setScalar(0.8); } }, // the evening train
    { // the jellyfish: a big show of light above the roofs, floating with the bars
      build(b) { for (let i = 0; i < 6; i++) { const w = 11 * Math.sqrt(1 - (i / 6) ** 2); b.glow(0, i * 1.1, 0, w, 1.05, w * 0.6, i % 2 ? '#6a7cc0' : '#7f6ab8', 0.05 + i * 0.06, 0.72); } for (let i = 0; i < 9; i++) b.glow((i - 4) * 1.15, -0.6, 2.2, 0.6, 0.6, 0.4, '#b0a0e0', 0.1, 0.8); for (const s of [-1, 1]) b.glow(s * 1.7, 2, 3.1, 0.7, 1.2, 0.3, '#dce4ff', 0.02, 0.9); b.soft(() => { for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) b.glow((i - 2.5) * 1.6 + Math.sin(k * 0.9 + i) * 0.5, -1.6 - k * 1.1, 0.6, 0.5, 0.9, 0.4, k % 2 ? '#6a9cc0' : '#9a7ac8', 0.1 + k * 0.08, 0.68 - k * 0.05); }); },
      move(o, s) { const pump = s.calm ? 0 : Math.sin(s.beat * Math.PI / 4), big = 0.74 + 0.14 * s.party; perch(o, s, -11.6 + (s.calm ? 0 : Math.sin(s.time * 0.1) * 1.6), 11 + s.party + pump * (0.4 + s.party * 0.6), big); o.scale.set(big * (1 + pump * (0.04 + s.party * 0.07)), big * (1 - pump * (0.05 + s.party * 0.07)), big); }
    },
    { // in a chorus rings of light spread out from it
      build(b) { for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; b.glow(Math.cos(a) * 11.4, Math.sin(a) * 9 + 1, -1, 1.1, 0.7, 0.3, i % 2 ? TEAL : PINK, 0, 1); if (i % 2) b.glow(Math.cos(a) * 14.6, Math.sin(a) * 11.6 + 1, -1, 0.7, 0.7, 0.3, '#b0a0e0', 0, 1); } },
      move(o, s) { const big = 0.72 * Math.max(0.01, s.party) * (s.calm ? 1 : 1 + 0.08 * Math.sin(s.beat * Math.PI / 2)); perch(o, s, -11.6 + (s.calm ? 0 : Math.sin(s.time * 0.1) * 1.6), 11.6, big, -77); o.visible = s.party > 0.03; }
    }
  ],
  folk: ['boxbot', 'telly', 'brolly'], tints: ['#9aa8d8', '#d0a0c0', '#90c0c8', '#d8b898'],
  air: { kind: 'rain', colors: ['#8fa8d8', '#b0a8d8'], count: 260, size: 0.05 }, flyers: '#7078a8',
  boards: ['#30365a', '#5a628a', '#8fd0d8'],
  stage(b) {
    b.box(0, 0, -4.7, 27, 11.6, 0.3, '#23273f'); for (let i = 0; i < 12; i++) for (let k = 0; k < 5; k++) if (Math.abs(i - 5.5) > 1.4 || k > 3) b.glow((i - 5.5) * 2.1, 1 + k * 2, -4.5, 1.7, 1.6, 0.1, [LILAC, TEAL, PINK, '#5a6ab0'][Math.floor(hash(i, k) * 4)], 0.15 + hash(k, i) * 0.8, 0.5); // a wall of screens
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { b.box(s * 12.6, i * 1.24, -2.4, 0.24, 1.2, 0.24, '#7078a0'); b.box(s * 14, i * 1.24, -2.4, 0.24, 1.2, 0.24, '#7078a0'); b.at(s * 13.3, i * 1.24 + 0.5, -2.4, () => b.box(0, 0, 0, 1.4, 0.14, 0.14, '#7078a0')); if (i % 2) b.glow(s * 13.3, i * 1.24, -2.2, 0.8, 0.7, 0.2, i % 4 === 1 ? PINK : TEAL, i * 0.08); }
    for (const y of [11.4, 12.8]) b.box(0, y, -2.4, 28.4, 0.24, 0.24, '#7078a0'); for (let i = 0; i < 20; i++) b.box((i - 9.5) * 1.42, 11.5, -2.4, 0.14, 1.4, 0.14, '#7078a0'); for (let i = 0; i < 9; i++) { b.box((i - 4) * 2.8, 10.6, -2.2, 0.8, 0.9, 0.8, '#3a4066'); b.glow((i - 4) * 2.8, 10.5, -2.1, 0.6, 0.2, 0.7, '#ffe0b0', i * 0.08); }
    sign(b, -7.6, 6.4, -4.3, 0, TEAL, 0.5); sign(b, 7.8, 6.2, -4.3, 5, PINK, 0.5);
  }
};
