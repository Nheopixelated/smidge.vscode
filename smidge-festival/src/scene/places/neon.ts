// The rainy city: wet streets that carry the light of every sign, a train on a bridge, and a paper-thin jellyfish of light over the roofs.
import { cloudy, hash, type Builder } from './build';
import { awning, crate, CREAM, DARK, grate, HONEY, house, lamps, picture, shopfront, steam, tree } from './kit';
import { person } from './people';
import { perch, tower, type Place } from './place';

// Every stretch is the same street: pavement up to 5.4, then the lane with the tram rails, then the houses from FACE on.
// Signs are softer than the notes on purpose
const TEAL = '#4fa8b0', PINK = '#c0628e', LILAC = '#8f78c8', CORAL = '#d9785a', STEEL = '#4f5878', PALE = '#8088a8', NIGHT = '#262a42', WALL = ['#33455f', '#3c4260', '#2d4a5e', '#46465c'];
const FACE = 11.3, LANE = 7.9, ROADWARD = -Math.PI / 2;
const SIGNS: string[][] = [
  ['.#########.', '#.........#', '#..#...#..#', '#..#...#..#', '#.........#', '#.#.....#.#', '#..#####..#', '.#########.'], // a smiling screen
  ['....#....', '..#####..', '.#######.', '#########', '#.#.#.#.#', '....#....', '....#....', '..#.#....', '...#.....'], // an umbrella
  ['..#..#..#', '...#..#..', '..#..#...', '.........', '#########', '#########', '.#######.', '..#####..', '...###...'], // a steaming bowl
  ['...####', '..####.', '.####..', '#######', '...###.', '..###..', '.###...', '.#.....'], // a spark
  ['.##..##.', '########', '########', '.######.', '..####..', '...##...'], // a heart
  ['..#####..', '.#.....#.', '#..###..#', '#.#...#.#', '#.#.#.#.#', '#.#...#.#', '#..###..#', '.#.....#.', '..#####..'] // a record
];
const sign = (b: Builder, x: number, y: number, z: number, i: number, color: string, px = 0.2, when = 0.15) => { const s = SIGNS[i % 6], w = s[0].length * px, h = s.length * px; b.box(x, y - 0.16, z - 0.1, w + 0.4, h + 0.32, 0.16, NIGHT); b.lights(hash(x + i, z) > 0.45 ? 'blink' : 'steady', () => picture(b, x, y, z, px, s, { '#': color }, when, 0.1)); b.light(x, y, z + 1, 5, color, 0.6); }; // every second one answers the snare
// A sign that sticks out of a house front, on two iron arms, so you can read it from down the street
const blade = (b: Builder, y: number, z: number, i: number, color: string, px = 0.2, when = 0.15) => { const s = SIGNS[i % 6], w = s[0].length * px, h = s.length * px; sign(b, FACE - 0.5 - w / 2, y, z, i, color, px, when); for (const k of [0.15, 0.8]) b.box(FACE - 0.2, y + h * k, z - 0.1, 0.6, 0.12, 0.12, STEEL); };
const upright = (b: Builder, x: number, y: number, z: number, color: string, n = 5, when = 0.2) => { b.box(x, y - 0.1, z, 0.24, n * 0.74 + 0.2, 0.9, NIGHT); b.lights('chase', () => { for (let i = 0; i < n; i++) b.glow(x - 0.02, y + i * 0.74, z, 0.32, 0.5, 0.56, i % 2 ? color : CREAM, when + i * 0.03, i % 2 ? 1 : 0.7); }); b.light(x - 0.6, y + 1, z + 0.4, 5, color, 0.6); };
const vending = (b: Builder, x: number, z: number, c: string, face: string, turn = ROADWARD + 0.35) => b.at(x, 0, z, () => { b.box(0, 0, 0, 1.3, 2.4, 1, c); b.glow(0, 0.95, 0.48, 1, 1.2, 0.08, face, 0); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) b.box(-0.36 + i * 0.24, 1 + r * 0.38, 0.54, 0.14, 0.24, 0.06, [PINK, HONEY, TEAL, CORAL][(i + r) % 4]); b.box(0, 0.3, 0.5, 0.9, 0.3, 0.06, DARK); b.box(0, 2.4, 0, 1.4, 0.12, 1.1, DARK); b.light(0, 1.4, 1.2, 4, face, 0.75); }, turn);
// What stands on a flat roof: a water tank on legs, or an aerial with a red lamp and the box of a fan
const roofTop = (b: Builder, x: number, h: number, z: number, i: number) => {
  if (i % 3 === 0) { for (const s of [-0.6, 0.6]) for (const t of [-0.6, 0.6]) b.box(x + s, h + 0.3, z + t, 0.14, 0.9, 0.14, STEEL); b.box(x, h + 1.2, z, 1.7, 1.5, 1.7, '#565f6b'); b.box(x, h + 1.7, z, 1.8, 0.12, 1.8, '#3c4551'); b.box(x, h + 2.7, z, 1.3, 0.3, 1.3, '#3c4551'); }
  else { b.box(x + 0.6, h + 0.3, z + 0.8, 1.1, 0.8, 1.1, STEEL); b.box(x + 0.6, h + 1.1, z + 0.8, 0.8, 0.08, 0.8, DARK); b.box(x - 0.8, h + 0.3, z - 0.4, 0.08, 2.4, 0.08, STEEL); b.box(x - 0.8, h + 1.9, z - 0.4, 0.9, 0.08, 0.08, STEEL); b.glow(x - 0.8, h + 2.7, z - 0.4, 0.2, 0.2, 0.2, '#e0605a', 0.1); }
};
// A house with flats, and a shop on its ground floor
const GLASS = ['#ffb870', '#9fd0d8', '#e8a8c0', '#ffd8a0'];
const block = (b: Builder, z: number, i: number, h: number, d = 5.8, w = 5) => {
  const x = FACE + w / 2;
  house(b, x, z, { w, d, h, wall: WALL[i % 4], trim: '#272b44', roof: '#2c3150', tip: '#3c4266', top: 'flat', glass: ['#ffb464', '#8fc0d0', '#e09ab0', '#ffd08a'], lit: 0.58, size: 1.05, shop: true });
  shopfront(b, FACE, z, d * 0.84, ['#4a5078', '#445265', '#3f5a70'][i % 3], GLASS[i % 4], [PINK, TEAL, LILAC, CORAL][i % 4], CREAM, 0.05);
  b.box(FACE - 0.05, 3.1, z, 0.2, 0.14, d + 0.1, '#272b44'); roofTop(b, x, h, z, i); for (let k = 0; k < 2; k++) if (5.6 + k * 3 < h) { b.box(FACE - 0.2, 4.7 + k * 3.2, z - 0.9 + k * 1.7, 0.44, 0.5, 0.8, STEEL); b.box(FACE - 0.43, 4.78 + k * 3.2, z - 0.9 + k * 1.7, 0.04, 0.34, 0.5, DARK); }
};
// The mast of the tram wire. It also carries the lamp over the pavement
const pole = (b: Builder) => {
  b.box(5.2, 0, -12, 0.5, 0.4, 0.5, STEEL); b.box(5.2, 0, -12, 0.2, 6, 0.2, '#3c4260'); b.box(6.6, 5.2, -12, 2.8, 0.1, 0.1, '#3c4260'); b.box(LANE, 4.9, -12, 0.08, 0.34, 0.08, '#3c4260'); b.box(LANE, 4.88, -12, 0.04, 0.05, 24, '#1f2338');
  b.box(4.5, 4.7, -12, 1.4, 0.1, 0.12, '#3c4260'); b.glow(3.9, 4.56, -12, 0.7, 0.14, 0.34, '#ffe0a0', 0.05); b.light(3.9, 4.1, -12, 6.4, '#ffd090', 0.8);
};
const bollards = (b: Builder, from: number, to: number) => { for (let z = from; z >= to; z -= 1.5) { b.box(5.1, 0, z, 0.24, 0.7, 0.24, '#5a628a'); b.glow(5.1, 0.7, z, 0.28, 0.1, 0.28, TEAL, 0.2, 0.8); } };
const planter = (b: Builder, x: number, z: number, long = 1.6) => { b.box(x, 0, z, 0.7, 0.46, long, '#4a4f70'); b.box(x, 0.42, z, 0.78, 0.08, long + 0.08, '#5f6690'); b.soft(() => { const n = Math.round(long / 0.5); for (let i = 0; i < n; i++) b.box(x, 0.48, z + (i - (n - 1) / 2) * (long / n), 0.5, 0.3 + (i % 3) * 0.14, long / n - 0.04, i % 2 ? '#5a8c78' : '#3f6a62'); }, 0.4); };
const bench = (b: Builder, x: number, z: number, c = PINK) => { for (const s of [-0.8, 0.8]) b.box(x, 0, z + s, 0.5, 0.42, 0.12, STEEL); b.box(x, 0.42, z, 0.7, 0.1, 2.2, c); b.box(x + 0.32, 0.6, z, 0.08, 0.5, 2.2, c, 0.86); for (const s of [-0.8, 0.8]) b.box(x + 0.32, 0.4, z + s, 0.08, 0.6, 0.12, STEEL); };
// Lamps across the street, from the pavement to a house
const strings = (b: Builder, z: number, colors = [HONEY, '#d88aa8', TEAL]) => { b.box(3.1, 0, z, 0.14, 5.4, 0.14, STEEL); b.box(3.1, 0, z, 0.36, 0.3, 0.36, STEEL); lamps(b, 3.1, 5.2, z, FACE, 5.7, z, 13, 0.3, colors, 0.9); };
const stand = (b: Builder, x: number, z: number, i: number) => b.at(x, 0, z, () => {
  b.box(0, 0.24, 0, 3.6, 1.06, 1.3, ['#6a4870', '#3f6478'][i % 2]); b.box(0, 1.3, 0.1, 3.8, 0.12, 1.6, PALE); for (let k = 0; k < 5; k++) b.box(-1.4 + k * 0.7, 0.4, 0.66, 0.5, 0.7, 0.05, ['#7d5884', '#4d7a90'][i % 2]); for (const s of [-1.7, 1.7]) for (const t of [-0.55, 0.75]) b.box(s, t < 0 ? 0.2 : 1.4, t, 0.1, t < 0 ? 2.7 : 1.5, 0.1, STEEL);
  awning(b, 0, 2.86, 0.2, 4.2, 2.1, [CORAL, TEAL][i % 2], CREAM); b.box(0, 1.4, -0.62, 3.4, 1.5, 0.1, '#394048'); b.glow(0, 1.62, -0.55, 3, 0.9, 0.08, '#ffb070', 0.05, 0.75);
  b.box(-1, 1.42, -0.1, 0.8, 0.6, 0.6, PALE); b.box(-1, 2.02, -0.1, 0.9, 0.08, 0.7, STEEL); steam(b, -1, 2.1, -0.1, '#7f92ac', 1.1); person(b, 'boxbot', '#7fd0cc', 'cook', 0.45, -0.2, 0, 1.25, 0.6); for (const s of [0.1, 0.8, 1.4]) { b.box(s, 1.42, 0.4, 0.36, 0.2, 0.36, CREAM); b.box(s, 1.6, 0.4, 0.26, 0.05, 0.26, CORAL); }
  for (const s of [-1.1, 1.1]) b.box(s, 0, 0.3, 0.2, 0.56, 0.6, DARK); b.light(0, 1.9, 1.2, 5, '#ffa860', 0.85); for (const s of [-1.1, 0.1, 1.3]) { b.box(s, 0, 1.5, 0.16, 0.6, 0.16, STEEL); b.box(s, 0, 1.5, 0.44, 0.08, 0.44, STEEL); b.box(s, 0.6, 1.5, 0.5, 0.12, 0.5, PINK); }
}, ROADWARD + 0.35);
const bike = (b: Builder, x: number, z: number, c: string) => { for (const s of [-0.62, 0.62]) { b.box(x, 0, z + s, 0.14, 0.58, 0.4, '#23263c'); b.box(x, 0.09, z + s, 0.14, 0.4, 0.58, '#23263c'); b.box(x, 0.2, z + s, 0.18, 0.18, 0.18, PALE); } b.box(x, 0.46, z, 0.14, 0.14, 1, c); b.box(x, 0.3, z - 0.1, 0.16, 0.2, 0.4, c); b.box(x, 0.56, z - 0.3, 0.08, 0.3, 0.08, PALE); b.box(x, 0.84, z - 0.3, 0.26, 0.1, 0.42, DARK); b.box(x, 0.56, z + 0.42, 0.08, 0.4, 0.08, PALE); b.box(x, 0.94, z + 0.42, 0.6, 0.08, 0.08, PALE); b.glow(x, 0.74, z + 0.52, 0.16, 0.16, 0.08, '#ffe0a0', 0.3); };
const rack = (b: Builder, z: number, colors: string[]) => { colors.forEach((c, i) => { if (c) b.at(4.3, 0, z - i * 0.8, () => bike(b, 0, 0, c), ROADWARD + 0.25); }); b.box(5, 0, z - (colors.length - 1) * 0.4, 0.08, 0.5, colors.length * 0.8, PALE); }; // side by side, with the front wheel against a rail
const towers = (b: Builder, i: number) => { tower(b, 21.4, -7, 6, 14 + (i % 3) * 3, 8, WALL[(i + 2) % 4], '#2c3150', ['#ffb464', '#8fc0d0', '#d88aa8'], 0.45, 1.4, 0); tower(b, 22, -18, 6, 12 + (i % 2) * 5, 8, WALL[i % 4], '#2c3150', ['#ffb464', '#ffd08a', '#8fc0d0'], 0.45, 1.4, 0); tower(b, 31, -12, 8, 21, 16, '#30365a', '#262b48', ['#c98a9a', '#ffb464', '#7fa8c0'], 0.35, 1.6, 0); };

// Cars and buses stand along the lane. +z is their back
const car = (b: Builder, x: number, z: number, c: string, taxi = false) => b.at(x, 0, z, () => {
  b.box(0, 0.32, 0, 1.8, 0.62, 4.2, c); b.box(0, 0.9, 0.05, 1.84, 0.1, 4.1, c, 1.15); b.box(0, 1, 0.3, 1.5, 0.72, 2.3, '#2f3554'); b.box(0, 1.7, 0.3, 1.4, 0.12, 1.9, c); for (const t of [-0.5, 0.35, 1.35]) b.box(-0.76, 1, t, 0.06, 0.72, 0.1, c); b.glow(-0.75, 1.1, 0.4, 0.06, 0.46, 1.9, '#8fb0c0', 0.05, 0.5); b.glow(0, 1.1, 1.44, 1.2, 0.46, 0.06, '#8fb0c0', 0.05, 0.5);
  for (const t of [-1.3, 1.35]) { b.box(-0.8, 0, t, 0.3, 0.7, 0.5, '#1f2236'); b.box(-0.8, 0.1, t, 0.3, 0.5, 0.7, '#1f2236'); b.box(-0.96, 0.22, t, 0.06, 0.26, 0.26, PALE); b.box(0.8, 0, t, 0.3, 0.6, 0.6, '#1f2236'); } b.box(0, 0.28, 2.1, 1.7, 0.16, 0.12, STEEL); b.box(0, 0.5, 2.12, 0.5, 0.2, 0.04, CREAM);
  for (const s of [-0.65, 0.65]) { b.glow(s, 0.6, 2.1, 0.34, 0.2, 0.08, '#e0605a', 0.1); b.glow(s, 0.56, -2.1, 0.34, 0.24, 0.08, '#ffe0a0', 0); } if (taxi) { b.box(0, 1.82, 0.3, 0.8, 0.1, 0.3, DARK); b.glow(0, 1.9, 0.3, 0.7, 0.24, 0.26, '#ffe0a0', 0, 0.9); for (let i = 0; i < 6; i++) b.box(-0.92, 0.66, -1.4 + i * 0.5, 0.04, 0.14, 0.25, DARK); } b.light(0, 0.7, -3, 3.6, '#ffe0a0', 0.6); b.light(0, 0.6, 2.9, 2.2, '#e0605a', 0.6);
});
const coach = (b: Builder, z: number, long: number, c: string, dark: string, tail = true) => {
  b.box(LANE, 0.24, z, 2, 0.4, long - 0.8, '#23263c'); b.box(LANE, 0.44, z, 2.4, 1, long, c); b.box(LANE, 1.44, z, 2.3, 1.2, long - 0.1, dark); b.box(LANE, 2.6, z, 2.4, 0.44, long, CREAM); b.box(LANE, 3.04, z, 1.9, 0.16, long - 0.6, PALE); b.box(LANE - 1.21, 0.9, z, 0.04, 0.16, long, CREAM);
  const n = Math.floor(long / 1.5); for (let i = 0; i < n; i++) { const at = z + (i - (n - 1) / 2) * (long / n), door = i === 1 || i === n - 2; if (door) { b.box(LANE - 1.2, 0.5, at, 0.08, 2.1, 1.16, dark); b.glow(LANE - 1.23, 0.7, at - 0.27, 0.08, 1.7, 0.42, '#ffd8a0', 0.02, 0.8); b.glow(LANE - 1.23, 0.7, at + 0.27, 0.08, 1.7, 0.42, '#ffd8a0', 0.02, 0.8); } else b.glow(LANE - 1.18, 1.52, at, 0.08, 0.92, 1.16, '#ffe0b0', 0.02, 0.8); }
  if (tail) { b.glow(LANE, 1.56, z + long / 2, 1.8, 0.86, 0.08, '#8fb0c0', 0.05, 0.55); b.box(LANE, 1.5, z + long / 2 + 0.02, 0.08, 1, 0.1, dark); for (const s of [-0.85, 0.85]) b.glow(LANE + s, 0.7, z + long / 2, 0.36, 0.3, 0.08, '#e0605a', 0.05); b.box(LANE, 0.5, z + long / 2, 2.1, 0.2, 0.1, STEEL); }
  for (const s of [-0.3, 0.3]) b.light(LANE - 2, 1.5, z + s * long, 4.4, '#ffd8a0', 0.75);
};
const wheels = (b: Builder, z: number, at: number[]) => { for (const t of at) { b.box(LANE - 1.06, 0, z + t, 0.3, 0.8, 0.56, '#1f2236'); b.box(LANE - 1.06, 0.12, z + t, 0.3, 0.56, 0.8, '#1f2236'); b.box(LANE - 1.22, 0.26, z + t, 0.06, 0.28, 0.28, PALE); b.box(LANE + 1, 0, z + t, 0.3, 0.8, 0.8, '#1f2236'); } };

// Night food: a noodle stand under strings of lamps, and drinks from the machine
const snacks = (b: Builder) => { towers(b, 0); [[-3.1, 0, 7.2], [-9, 1, 9.6], [-15, 2, 6.4], [-20.8, 3, 8.4]].forEach(([z, i, h]) => block(b, z, i, h)); blade(b, 3.7, -6, 2, CORAL, 0.24, 0.05); upright(b, FACE - 0.2, 3.7, -17.9, TEAL, 5); stand(b, 4.1, -8.2, 0); strings(b, -5); strings(b, -15.4); vending(b, 4.5, -17.6, '#5a6290', '#a8d8e0'); vending(b, 4.5, -19.2, '#8a4a68', '#ffc890'); planter(b, 4.9, -2.6); grate(b, 9, -13, '#6f86a4'); person(b, 'telly', '#e8c478', 'read', 4.4, -12.6, -0.4); };
// The bus stands at its stop
const busStop = (b: Builder) => {
  towers(b, 1); [[-3.1, 2, 9.4], [-9, 3, 6.6], [-15, 0, 10.8], [-20.8, 1, 7.4]].forEach(([z, i, h]) => block(b, z, i, h)); blade(b, 3.9, -18, 5, LILAC, 0.2, 0.1); coach(b, -12.6, 9, '#3f7f88', '#2f4560'); wheels(b, -12.6, [-2.9, 2.7]);
  b.at(4.4, 0, -6.6, () => { b.box(0, 0, 0, 4.6, 0.12, 2, '#6c749a'); for (const s of [-2.1, 0, 2.1]) b.box(s, 0.1, -0.7, 0.12, 2.7, 0.12, PALE); for (const s of [-2.1, 2.1]) b.box(s, 0.1, 0.7, 0.12, 2.7, 0.12, PALE); b.box(0, 2.8, 0, 4.9, 0.2, 2.2, TEAL); b.box(0, 3, 0, 4.5, 0.1, 1.8, '#3f8088'); b.box(-1, 0.3, -0.72, 2, 1.1, 0.06, '#5a7a90'); b.box(-1, 0.55, -0.3, 1.8, 0.12, 0.6, PINK); for (const s of [-1.7, -0.3]) b.box(s, 0.1, -0.3, 0.12, 0.5, 0.5, STEEL); b.box(1.06, 0.3, -0.7, 1.7, 2.2, 0.14, STEEL); b.glow(1.06, 0.44, -0.62, 1.4, 1.9, 0.08, '#d88aa8', 0.05, 0.75); b.box(1.06, 1, -0.57, 0.7, 0.7, 0.05, CREAM); b.box(1.06, 0.7, -0.57, 1, 0.12, 0.05, CREAM); b.glow(0, 2.7, 0.3, 3.8, 0.1, 0.24, '#d8ecf0', 0); b.light(0, 2.2, 0.6, 5, '#b0d8e4', 0.85); }, ROADWARD);
  b.box(4.6, 0, -10.2, 0.12, 3, 0.12, PALE); b.box(4.6, 2.5, -10.2, 0.9, 0.9, 0.1, TEAL); b.box(4.6, 2.7, -10.14, 0.6, 0.4, 0.06, CREAM); bollards(b, -13.6, -19.6); planter(b, 4.6, -21.4, 2); person(b, 'telly', '#e08fae', 'horn', 4.2, -11.9, -0.4); person(b, 'boxbot', '#7fd0cc', 'dance', 4, -14.6, 0.3); grate(b, 6.6, -19.4, '#6f86a4');
};
// The game hall: a wide lit door under a roof full of bulbs, with the smiling screen on top
const arcade = (b: Builder) => {
  towers(b, 2); block(b, -3.1, 1, 9.8); block(b, -20.9, 0, 8.2); house(b, 14.3, -12, { w: 6, d: 11.6, h: 5.6, wall: '#313f51', trim: '#272b44', roof: '#2c3150', tip: '#41546d', top: 'flat', glass: ['#e09ab0', '#8fc0d0'], lit: 0.6, shop: true });
  b.box(FACE - 0.1, 0, -12, 0.3, 3.2, 10.8, '#242f3e'); b.glow(FACE - 0.24, 0.1, -12, 0.1, 2.7, 4.4, '#ffd8a0', 0, 0.8); for (const z of [-1.1, 0, 1.1]) b.box(FACE - 0.3, 0, -12 + z, 0.1, 2.8, 0.1, NIGHT); for (const s of [-1, 1]) { b.glow(FACE - 0.24, 0.5, -12 + s * 3.9, 0.1, 2, 2.2, s < 0 ? '#9fd0d8' : '#d88ab0', 0.05, 0.75); for (let i = 0; i < 3; i++) { b.box(FACE - 0.32, 0.4, -12 + s * 3.9 - 0.7 + i * 0.7, 0.06, 1.3, 0.44, NIGHT); b.glow(FACE - 0.36, 1.1, -12 + s * 3.9 - 0.7 + i * 0.7, 0.06, 0.36, 0.3, [HONEY, TEAL, PINK][i], 0.1); } }
  b.box(10.3, 3.2, -12, 2.4, 0.7, 11, '#5a3f70'); b.box(10.3, 3.9, -12, 2.5, 0.12, 11.1, PINK); b.box(10.3, 3.14, -12, 2.5, 0.12, 11.1, PINK); b.lights('chase', () => { for (let i = 0; i < 14; i++) b.glow(9.04, 3.44, -12 + (i - 6.5) * 0.78, 0.12, 0.26, 0.26, i % 2 ? '#ffe0a0' : '#e8a8c0', (i % 4) * 0.12); }); for (let i = 0; i < 3; i++) b.glow(9.5 + i * 0.8, 3.44, -6.46, 0.24, 0.24, 0.12, i % 2 ? '#e8a8c0' : '#ffe0a0', i * 0.12);
  b.at(10.2, 4.2, -11, () => { sign(b, 0, 0.1, 0, 0, TEAL, 0.36, 0.05); for (const s of [-1.3, 1.3]) b.box(s, -0.3, -0.2, 0.16, 2.6, 0.2, STEEL); }, -0.65); b.light(8.6, 1.6, -12, 7, '#ffd0a0', 0.9);
  for (const [z, c, f] of [[-8, '#6a4870', '#a8d8e0'], [-9.4, '#3f6478', '#ffc890']] as const) b.at(4.6, 0, z, () => { b.box(0, 0, 0, 1, 1, 1, c); b.box(0, 1, -0.25, 1, 1.3, 0.5, c); b.box(0, 2.1, 0.05, 1.06, 0.36, 1, c, 1.2); b.glow(0, 2.18, 0.56, 0.8, 0.2, 0.06, HONEY, 0.05); b.glow(0, 1.2, 0.02, 0.76, 0.7, 0.08, f, 0.02, 0.8); b.box(0, 1, 0.2, 1.02, 0.14, 0.7, DARK); b.box(-0.2, 1.14, 0.3, 0.1, 0.22, 0.1, CORAL); b.box(0.2, 1.14, 0.3, 0.14, 0.06, 0.14, TEAL); b.light(0, 1.6, 1, 3.6, f, 0.8); }, ROADWARD + 0.35);
  rack(b, -15.4, [LILAC, HONEY, '', CORAL]); planter(b, 4.9, -3, 2); person(b, 'boxbot', '#e8c478', 'sticks', 3.8, -7.3, 2.2, 1.05); person(b, 'telly', '#e08fae', 'dance', 3.9, -11.4, -0.4, 1.05); grate(b, 8, -18.6, '#6f86a4');
};
// A little park between two houses. Somebody sweeps up the petals. More does not happen here, and that is the point
const park = (b: Builder) => {
  towers(b, 3); block(b, -3.1, 3, 7.4); block(b, -20.9, 2, 10); b.box(15, 0, -12, 8, 0.16, 11.8, '#33504e'); b.box(14.4, 0.12, -12, 6.6, 0.08, 1.8, '#6a7096');
  for (const [z, d] of [[-8.5, 5], [-15.5, 5]]) { b.box(FACE - 0.2, 0, z, 0.5, 0.7, d, '#5a628a'); b.box(FACE - 0.2, 0.7, z, 0.64, 0.14, d + 0.1, '#7a82aa'); b.soft(() => b.box(FACE + 0.4, 0.1, z, 0.6, 1.1, d - 0.4, '#3f6a62'), 0.3); } b.box(18.8, 0, -12, 0.5, 2.6, 11.8, '#4a5078'); for (let i = 0; i < 6; i++) b.soft(() => b.box(18.4, 0.6 + (i % 3) * 0.4, -7.2 - i * 1.9, 0.4, 1.6, 1.3, i % 2 ? '#3f6a62' : '#5a8c78'), 0.2);
  tree(b, 14.8, -15, 1.75, ['#7a4a74', '#9c5c88', '#c87ea2'], '#303a47'); tree(b, 16.6, -8.4, 1.3, ['#6a4670', '#8c5680', '#b87098'], '#303a47'); b.light(12.6, 1, -13.4, 9, '#ffa8c8', 1); b.light(15, 1, -9.4, 6, '#ffb0c0', 0.8);
  bench(b, 13.2, -9.4, '#7c6a5c'); for (const z of [-10.8, -13.2]) { b.box(FACE + 0.6, 0, z, 0.3, 0.2, 0.3, STEEL); b.box(FACE + 0.6, 0, z, 0.12, 2.3, 0.12, STEEL); b.glow(FACE + 0.6, 2.3, z, 0.5, 0.5, 0.5, '#ffe0b0', 0.02); b.box(FACE + 0.6, 2.8, z, 0.3, 0.1, 0.3, STEEL); b.light(FACE + 0.6, 2.4, z, 6, '#ffd8a0', 0.85); }
  for (let i = 0; i < 16; i++) b.box(12.2 + b.random() * 4.6, 0.16, -8 - b.random() * 9, 0.22, 0.05, 0.22, '#c87ea2'); bench(b, 4.7, -7.4); planter(b, 4.8, -4.6, 2); planter(b, 4.8, -17, 2); person(b, 'boxbot', '#8fb8e4', 'sweep', 12.3, -11.6, -0.8, 1.15); person(b, 'telly', '#e8c478', 'read', 4.3, -9.6, -0.3); // fallen petals, and a seat with a view of it
};
// The back wall of a tall house, full of signs, with iron stairs down its side
const signWall = (b: Builder) => {
  towers(b, 4); block(b, -3.1, 2, 6.2); block(b, -20.9, 3, 7.4); house(b, 14.6, -14.6, { w: 6.6, d: 6.4, h: 14, wall: '#354254', trim: '#272b44', roof: '#2c3150', tip: '#3c4266', top: 'flat', glass: ['#ffb464', '#8fc0d0'], lit: 0.5, shop: true }); shopfront(b, FACE, -14.6, 5.4, '#4a5078', '#ffb870', CORAL, CREAM, 0.05); roofTop(b, 14.4, 14, -14.6, 0);
  b.box(14.6, 3.2, -11.34, 6.4, 9.4, 0.14, '#293544'); sign(b, 13, 3.8, -11.1, 2, CORAL, 0.28, 0.05); sign(b, 16.2, 4.4, -11.1, 4, PINK, 0.26, 0.2); sign(b, 13.1, 7.4, -11.1, 5, LILAC, 0.26, 0.3); sign(b, 16.1, 7.4, -11.1, 3, HONEY, 0.3, 0.12); sign(b, 14.5, 10.2, -11.1, 0, TEAL, 0.24, 0.4);
  for (let k = 0; k < 4; k++) { const y = 4.6 + k * 2.2; b.box(FACE - 0.6, y, -14.6, 1.2, 0.12, 4.4, STEEL); b.box(FACE - 1.16, y + 0.7, -14.6, 0.06, 0.08, 4.4, PALE); for (let i = 0; i < 5; i++) b.box(FACE - 1.16, y, -16.7 + i * 1.05, 0.06, 0.74, 0.06, PALE); if (k < 3) for (let i = 0; i < 8; i++) b.box(FACE - 0.7, y + i * 0.275, -14.6 + (k % 2 ? 1 : -1) * (1.4 - i * 0.4), 0.7, 0.2, 0.42, PALE); }
  b.box(13, 0, -8.6, 2.2, 1.3, 1.4, '#4f6a68'); b.box(13, 1.3, -8.6, 2.3, 0.14, 1.5, '#64807c'); for (const s of [-0.7, 0.7]) b.box(13 + s, 0.4, -7.88, 0.1, 0.5, 0.06, '#7a9690'); crate(b, 15, -8.4, 0.9, 0, '#4d5478', '#626a92'); crate(b, 15, -8.4, 0.7, 0.9, '#4d5478', '#626a92'); b.light(13.4, 3.4, -9.4, 8, '#e08aa0', 0.9);
  car(b, 7.4, -18.4, HONEY, true); vending(b, 4.5, -7, '#3f6478', '#ffd8a0'); vending(b, 4.5, -8.6, '#41546d', '#e0a8c8'); bollards(b, -14.4, -20.4); person(b, 'telly', '#7fd0cc', 'camera', 4.1, -12.4, 2.4); person(b, 'boxbot', '#e08fae', 'carry', 6.4, -13.8, -0.4); grate(b, 9, -13, '#6f86a4');
};
// The street of the umbrella maker: his work hangs over it
const brolly = (b: Builder, x: number, y: number, z: number, c: string, s = 1) => { b.box(x, y, z, 1.9 * s, 0.16 * s, 1.3 * s, c); b.box(x, y, z, 1.3 * s, 0.16 * s, 1.9 * s, c); b.box(x, y + 0.16 * s, z, 1.4 * s, 0.2 * s, 1.4 * s, c, 1.12); b.box(x, y + 0.36 * s, z, 0.7 * s, 0.16 * s, 0.7 * s, c, 1.25); b.box(x, y + 0.5 * s, z, 0.1 * s, 0.24 * s, 0.1 * s, DARK); b.box(x, y - 0.9 * s, z, 0.08 * s, 0.95 * s, 0.08 * s, PALE); b.box(x - 0.12 * s, y - 0.94 * s, z, 0.3 * s, 0.1 * s, 0.1 * s, DARK); };
const umbrellas = (b: Builder) => {
  towers(b, 5); [[-3.1, 3, 8.8], [-9, 0, 6.4], [-15, 1, 7.6], [-20.8, 2, 9.8]].forEach(([z, i, h]) => block(b, z, i, h)); blade(b, 3.7, -11.8, 1, PINK, 0.26, 0.05);
  const hues = [CORAL, TEAL, HONEY, PINK, LILAC, '#6a9a80']; [-5, -9, -18].forEach((z, r) => { b.box(3.1, 0, z, 0.14, 6.4, 0.14, STEEL); b.box(3.1, 0, z, 0.36, 0.3, 0.36, STEEL); b.box((3.1 + FACE) / 2, 6.24, z, FACE - 3, 0.05, 0.05, '#1f2338'); for (let i = 0; i < 3; i++) { const x = 4.4 + i * 2.5 + (r % 2) * 0.6; b.move('swing', x, 6.26, z, () => brolly(b, x, 5.54, z, hues[(i * 2 + r) % 6], 1)); } });
  b.box(4.5, 0, -14.65, 0.8, 0.5, 2, '#445265'); b.box(4.5, 0.5, -14.65, 0.9, 0.1, 2.1, PALE); for (let i = 0; i < 4; i++) { const z = -13.9 - i * 0.5; b.box(4.5, 0.6, z, 0.12, 0.3, 0.12, hues[i]); b.box(4.5, 0.9, z, 0.24, 0.5, 0.24, hues[i]); b.box(4.5, 1.4, z, 0.06, 0.4, 0.06, PALE); b.box(4.42, 1.74, z, 0.22, 0.08, 0.08, DARK); } bench(b, 4.7, -15.6 - 5, '#7c6a5c'); person(b, 'boxbot', '#8fb8e4', 'camera', 4, -7, 0.7); grate(b, 8.4, -13.4, '#6f86a4'); b.box(4.3, 0, -20.6, 0.1, 2, 0.1, PALE); brolly(b, 4.3, 2.5, -20.6, TEAL, 1.3); planter(b, 4.8, -3, 2);
};
// Shops under flats, wall to wall, with bicycles before them
const shops = (b: Builder) => { towers(b, 1); [[-3.1, 0, 7.6], [-9, 1, 10.2], [-14.9, 2, 6.4], [-20.8, 3, 8.8]].forEach(([z, i, h]) => block(b, z, i, h)); blade(b, 3.7, -6, 4, PINK, 0.24, 0.1); blade(b, 3.7, -17.8, 3, HONEY, 0.2, 0.3); upright(b, FACE - 0.2, 3.7, -11.6, TEAL, 7); car(b, 7.5, -6.6, '#6a7ab0'); car(b, 7.5, -17.4, HONEY, true); rack(b, -8, [CORAL, TEAL, LILAC]); planter(b, 4.8, -5, 1.6); person(b, 'telly', '#8fb8e4', 'sweep', 4.2, -12.6, -0.6); grate(b, 8.4, -12, '#6f86a4'); bollards(b, -14.4, -20.4); };
// The tram waits at its stop: a low platform, a roof, a clock
const stop = (b: Builder) => {
  towers(b, 2); [[-3.1, 1, 8], [-9, 2, 10.4], [-15, 3, 7], [-20.8, 0, 9]].forEach(([z, i, h]) => block(b, z, i, h));
  b.box(4.5, 0, -11.4, 2.4, 0.34, 17, '#5a628a'); b.box(4.5, 0.34, -11.4, 2.5, 0.08, 17.1, '#767ea6'); b.box(5.5, 0.42, -11.4, 0.26, 0.03, 17, HONEY); for (const s of [-1, 1]) b.box(4.5, 0, -11.4 + s * 8.8, 2, 0.2, 0.7, '#6c749a');
  for (const z of [-5, -8.6, -14.2, -17.8]) { b.box(4.7, 0.4, z, 0.2, 2.9, 0.2, PALE); b.box(4.6, 3.1, z, 2.2, 0.14, 0.14, PALE); } b.box(4.5, 3.24, -11.4, 2.7, 0.16, 14.6, TEAL); b.box(4.6, 3.4, -11.4, 1.9, 0.12, 14.6, '#3f8088'); b.box(3.14, 3.14, -11.4, 0.1, 0.3, 14.6, CREAM); b.glow(4.3, 3.12, -11.4, 0.2, 0.1, 13.6, '#d8ecf0', 0.02); for (const z of [-6, -11.4, -17]) b.light(4, 2.6, z, 5, '#b0d8e4', 0.8);
  b.at(0, 0.42, 0, () => { bench(b, 4.4, -6.8); bench(b, 4.4, -16); person(b, 'telly', '#7fd0cc', 'read', 3.8, -11.8, 0.2); person(b, 'boxbot', '#e08fae', 'guitar', 4.1, -13.3, -0.3); person(b, 'telly', '#e8c478', 'keeper', 3.9, -5, 0.2); }); grate(b, 6.5, -21.8, '#6f86a4'); b.box(4.5, 2.2, -10, 0.1, 1, 0.1, STEEL); b.box(4.5, 1.9, -10, 1, 1, 0.2, DARK); b.glow(4.5, 2, -9.88, 0.8, 0.8, 0.06, '#e8c890', 0, 0.8); b.box(4.5, 2.36, -9.84, 0.08, 0.34, 0.04, DARK); b.box(4.62, 2.36, -9.84, 0.28, 0.08, 0.04, DARK);
  for (const z of [-7.2, -15.8]) { coach(b, z, 8, CORAL, '#3a4060', z > -9); wheels(b, z, [-2.7, 2.7]); } b.box(LANE, 0.5, -11.5, 1.9, 2.2, 0.8, '#23263c'); b.box(LANE, 3.2, -7.6, 1, 0.12, 0.7, STEEL); for (const s of [-1, 1]) b.box(LANE, 3.3, -7.6 + s * 0.3, 0.1, 0.8, 0.1, STEEL); b.box(LANE, 4.1, -7.6, 0.1, 0.72, 0.1, STEEL); b.box(LANE, 4.8, -7.6, 1.2, 0.08, 0.14, STEEL); b.glow(LANE, 2.68, -3.18, 1.4, 0.26, 0.06, HONEY, 0.02);
};
// A house that is still being built, with its crane, and a digger before it
const site = (b: Builder) => {
  towers(b, 3); block(b, -20.9, 0, 6.4); const X = [12.2, 15.4, 18.6], Z = [-8, -12.3, -16.8];
  for (const [y, z0, z1] of [[0, -7.4, -17.4], [2.8, -7.4, -17.4], [5.6, -11.6, -17.4]]) b.box(15.4, y, (z0 + z1) / 2, 7.4, 0.3, z0 - z1, y ? '#767ea6' : '#5a628a'); for (const [y, n] of [[0.3, 0], [3.1, 1]]) for (const x of X) for (const z of Z.slice(n)) b.box(x, y, z, 0.5, 2.5, 0.5, '#5a628a'); for (const x of X) for (const z of Z.slice(1)) { b.box(x, 5.9, z, 0.5, 1.1, 0.5, '#5a628a'); for (const s of [-0.12, 0.12]) b.box(x + s, 7, z, 0.06, 0.6, 0.06, CORAL); }
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - r; i++) b.box(12.2, 0.3 + r * 0.5, -8.3 - i * 0.64 - (r % 2) * 0.1, 0.4, 0.46, 0.6, (i + r) % 3 ? '#8a5a58' : '#a06a60'); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) b.box(16 + i * 0.64 + (r % 2) * 0.1, 3.1 + r * 0.5, -16.8, 0.6, 0.46, 0.4, (i + r) % 3 ? '#8a5a58' : '#a06a60'); // walls that have just begun
  for (const z of [-12.6, -14.6, -16.6]) b.box(11.1, 0, z, 0.12, 6.6, 0.12, PALE); for (const y of [2.4, 4.8]) { b.box(11.5, y, -14.6, 0.9, 0.12, 4.6, '#a08058'); b.box(11.1, y + 0.8, -14.6, 0.08, 0.1, 4.4, PALE); } b.soft(() => b.box(11.06, 2.6, -13.6, 0.05, 2.1, 1.8, CORAL), 0.2); for (const [y, z] of [[2.5, -8.3], [5.3, -12.4]]) { b.glow(12.4, y, z, 0.6, 0.3, 0.3, '#ffe0a0', 0.05); b.light(11.8, y - 0.8, z, 6, '#ffd090', 0.9); }
  b.at(16.4, 0, -4.8, () => { for (let i = 0; i < 12; i++) { for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.box(dx, i * 1.3, dz, 0.16, 1.3, 0.16, HONEY); b.box(0, i * 1.3, 0.6, 1.3, 0.14, 0.14, HONEY); b.box(-0.6, i * 1.3, 0, 0.14, 0.14, 1.3, HONEY); for (let k = 0; k < 3; k++) b.box((i % 2 ? -1 : 1) * (-0.4 + k * 0.4), i * 1.3 + 0.14 + k * 0.4, 0.6, 0.42, 0.42, 0.1, HONEY); } // the mast
    b.box(0, 15.6, 0, 1.8, 1.5, 1.8, '#c89a50'); b.glow(-0.92, 16, 0, 0.1, 0.8, 1.1, '#ffe0a0', 0.1); b.box(-3, 17.1, 0, 15, 0.24, 0.24, HONEY); b.box(-2.4, 18.1, 0, 12, 0.16, 0.16, HONEY); for (let i = 0; i < 9; i++) b.box(-8.4 + i * 1.5, 17.1, 0, 0.14, 1.1, 0.14, HONEY); b.box(4, 16.1, 0, 1.6, 1.4, 1.2, '#5a628a'); b.glow(-10.3, 17.3, 0, 0.4, 0.4, 0.4, '#e0605a', 0); b.box(-7, 13.4, 0, 0.08, 3.8, 0.08, DARK); b.move('swing', -7, 13.5, 0, () => { b.box(-7, 10.6, 0, 0.08, 2.9, 0.08, DARK); b.box(-7, 10.3, 0, 0.3, 0.4, 0.3, HONEY); for (const s of [-1, 1]) b.box(-7 + s * 1.2, 9.6, 0, 0.06, 0.8, 0.06, DARK); b.box(-7, 10.3, 0, 2.6, 0.12, 0.1, DARK); b.box(-7, 9.3, 0, 4, 0.4, 0.4, CORAL); }, 0); }); // and what hangs on it
  for (let i = 0; i < 7; i++) { const z = -3 - i * 2.2; b.box(5.9, 0, z, 0.3, 0.12, 0.6, STEEL); b.box(5.9, 0, z, 0.1, 1, 0.1, STEEL); if (i < 6) b.box(5.9, 0.6, z - 1.1, 0.08, 0.36, 2, i % 2 ? CORAL : CREAM); if (i % 3 === 0) b.glow(5.9, 1, z, 0.24, 0.24, 0.24, '#ffb060', 0.05); }
  b.at(8.3, 0, -7.6, () => { for (const s of [-0.8, 0.8]) { b.box(s, 0, 0, 0.6, 0.7, 2.6, '#23263c'); b.box(s, 0.14, 0, 0.64, 0.4, 2.9, '#23263c'); for (let i = 0; i < 3; i++) b.box(s - 0.32, 0.22, -0.9 + i * 0.9, 0.06, 0.3, 0.3, PALE); } b.box(0, 0.6, 0, 1.4, 0.24, 1.6, STEEL); b.box(0, 0.84, 0.3, 1.9, 0.8, 2.2, '#d0a050'); b.box(0, 0.8, 1.35, 2, 1.04, 0.6, '#a87c40'); b.box(-0.45, 1.6, -0.2, 0.92, 1.1, 1.2, '#d0a050'); b.glow(-0.92, 1.8, -0.2, 0.06, 0.7, 0.9, '#8fb0c0', 0.05, 0.6); b.glow(-0.45, 1.8, 0.42, 0.7, 0.6, 0.06, '#8fb0c0', 0.05, 0.6); b.box(-0.45, 2.7, -0.2, 1.05, 0.14, 1.3, '#a87c40'); for (let i = 0; i < 7; i++) b.box(0.45, 1.5 + i * 0.36, -0.9 - i * 0.3, 0.34, 0.5, 0.5, HONEY); for (let i = 0; i < 6; i++) b.box(0.45, 3.4 - i * 0.44, -3 - i * 0.22, 0.28, 0.56, 0.36, HONEY); b.box(0.45, 0.4, -4.3, 1, 0.8, 0.8, STEEL); for (const s of [-0.35, 0, 0.35]) b.box(0.45 + s, 0.2, -4.6, 0.14, 0.3, 0.14, PALE); }, 0.35, 1.05);
  for (const [x, z, s] of [[7.6, -13.6, 1.2], [8.6, -14, 0.8], [7.4, -14.6, 0.7]]) for (let k = 0; k < 3; k++) b.box(x, k * 0.4 * s, z, (2 - k * 0.6) * s, 0.42 * s, (1.8 - k * 0.55) * s, ['#494f58', '#575e67', '#676e77'][k]); planter(b, 4.6, -17.6, 2); person(b, 'boxbot', '#e8c478', 'smith', 10.2, -14.6, -0.7, 1.15); person(b, 'telly', '#e8c478', 'carry', 9.8, -11.8, -0.5, 1.1); // earth it has dug up
};
// The filling station: a bright roof on two pillars
const pumps = (b: Builder) => {
  towers(b, 0); block(b, -2.7, 1, 6.4, 5); b.box(14.4, 0, -13.6, 8.8, 0.1, 16.4, '#5f6790'); b.box(12, 0.1, -12.4, 1.3, 0.2, 9, PALE); for (const z of [-15.8, -9]) b.box(12, 0.2, z, 0.6, 4.2, 0.6, '#9098bc'); b.box(12, 4.4, -12.4, 6.6, 0.7, 11.4, CREAM); b.box(12, 4.6, -12.4, 6.76, 0.28, 11.56, CORAL); b.box(12, 5.1, -12.4, 6, 0.14, 10.8, '#5a628a');
  for (const x of [10.2, 13.8]) for (const z of [-15.4, -12.4, -9.4]) b.glow(x, 4.32, z, 1.1, 0.12, 1.1, '#fff0d0', 0.02, 0.9); for (const z of [-15.4, -9.4]) b.light(10.2, 3.2, z, 7, '#ffe4b8', 0.9);
  for (const [z, c] of [[-14, TEAL], [-10.8, CORAL]] as const) { b.box(12, 0.24, z, 0.8, 1.7, 1.2, c); b.box(12, 1.94, z, 0.9, 0.16, 1.3, CREAM); b.glow(11.58, 1.2, z, 0.08, 0.5, 0.8, '#ffe8c0', 0); b.glow(12, 1.3, z + 0.6, 0.5, 0.4, 0.06, '#ffe8c0', 0); b.box(11.54, 0.6, z + 0.4, 0.1, 0.5, 0.14, DARK); b.box(11.5, 0.3, z + 0.52, 0.08, 0.9, 0.08, DARK); } car(b, 9.7, -12.6, '#586d88');
  b.box(18.4, 0, -14, 3, 3.4, 13, '#5a628a'); b.box(18.2, 3.4, -14, 3.6, 0.3, 13.4, CORAL); b.glow(16.86, 0.6, -13, 0.1, 2.1, 9, '#ffe0b0', 0.05, 0.8); for (let i = 0; i < 6; i++) b.box(16.8, 0.5, -8.8 - i * 1.7, 0.14, 2.3, 0.16, STEEL); b.box(16.8, 1.3, -13, 0.12, 0.1, 9, STEEL); b.light(15.8, 1.6, -14, 6, '#ffd8a0', 0.8);
  b.box(5, 0, -20.6, 0.5, 5, 0.4, '#9098bc'); b.box(5, 0, -20.6, 1.2, 0.3, 1, STEEL); sign(b, 5, 3.4, -20.3, 3, HONEY, 0.26); planter(b, 4.6, -5, 2); planter(b, 4.6, -8, 2); person(b, 'boxbot', '#e08fae', 'sweep', 7, -9, -0.6, 1.2); person(b, 'telly', '#e8c478', 'dance', 4.4, -12, -0.2); person(b, 'boxbot', '#7fd0cc', 'keeper', 10.4, -15.2, -0.8, 1.2);
};

export const neon: Place = {
  id: 'neon',
  sky(p) { // rain clouds, lit from below by the whole city
    p.bands(['#040916', '#060d1e', '#081328', '#0b1a35', '#0f2444', '#143054', '#1a3d64', '#235074', '#3a7088', '#6a9ca4']);
    p.stars(40, 60, '#3c5680', '#a8c0e0', 5);
    p.disc('#a8ccd0', 172, 96, 6); p.r('#235074', 160, 93, 26, 1.5); p.r('#235074', 164, 98, 22, 1); // the moon behind the clouds
    for (const [x, y, w] of [[40, 90, 60], [110, 86, 46], [196, 90, 70], [262, 96, 50], [90, 98, 40]]) p.cloud('#1c4464', x, y, w, 2); for (const [x, y, w] of [[20, 104, 50], [140, 106, 60], [230, 104, 44]]) p.cloud('#2c5c78', x, y, w, 1.5);
  },
  clouds: ['#143050', '#2c5674'],
  glow: 1.35, haze: '#1f4468', above: '#7aa8e4', below: '#26344e', sun: '#b8d8f4', from: [0.3, 0.85, 0.45], floor: '#1a2c48', lamp: '#86c8ff', pool: '#5fb8e8',
  ground(u, v) {
    const n = cloudy(u, v, 4, 4), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32));
    if (u < 5.4) { const a = u % 1.08, c = v % 1; if (u > 3.24 && u < 3.6) return v % 0.48 < 0.16 ? '#5c6a78' : '#74828a'; const slab = hash(Math.floor(u / 1.08), Math.floor(v)); return a < 0.1 || c < 0.1 ? '#2f4460' : slab > 0.86 ? '#4e6888' : slab > 0.4 ? '#425a7a' : fine > 0.94 ? '#36506e' : '#3b5372'; } // a raised line shows the way to those who cannot see
    if (u < 5.76 || (u >= 10.08 && u < 10.4)) return '#566e90';
    if (u < 10.08) {
      if (v > 0.6 && v < 2.6 && (u - 5.76) % 0.96 < 0.5) return fine > 0.8 ? '#50688a' : '#64809c'; // where people cross
      return Math.abs(u - 7.12) < 0.09 || Math.abs(u - 8.72) < 0.09 ? '#5a7a9a' : fine > 0.88 ? '#2e4460' : n > 0.55 ? '#243854' : '#1e304a'; // the rails of the tram
    }
    return u % 1.2 < 0.16 || v % 1.2 < 0.16 ? '#2a3e5a' : '#374e6e';
  },
  wet(u, v) { const n = cloudy(u, v, 3.4, 8); return u > 5.7 && u < 10.1 ? 0.7 + (n > 0.55 ? 0.3 : 0) : n > 0.6 ? 0.95 : n > 0.4 ? 0.5 : 0.25; },
  path(u, v) { const a = u % 0.8, c = v % 0.8; return a < 0.12 || c < 0.12 ? '#26394f' : hash(Math.floor(u / 0.8), Math.floor(v / 0.8)) > 0.6 ? '#44607e' : '#3a526e'; },
  surface: 3,
  curb(b) { b.box(0.16, 0, -12, 0.32, 0.2, 24, '#6c749a'); for (let i = 0; i < 12; i++) b.box(0.16, 0.2, -i * 2 - 0.5, 0.33, 0.04, 1, '#a08a8a'); for (let i = 0; i < 6; i++) b.glow(0.4, 0.04, -i * 4 - 2, 0.1, 0.12, 1.6, i % 2 ? TEAL : LILAC, 0.1 + i * 0.1, 0.8); },
  stretches: [snacks, busStop, arcade, park, signWall, umbrellas, shops, stop, site, pumps].map((draw) => (b: Builder) => { pole(b); draw(b); }),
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
  folk: ['boxbot', 'telly', 'brolly'], tints: ['#8fb8e4', '#e08fae', '#7fd0cc', '#e8c478'],
  air: { kind: 'rain', colors: ['#8fa8d8', '#9dafc7'], count: 260, size: 0.05 }, flyers: '#7078a8',
  boards: ['#263c58', '#4a6484', '#8fd0d8'],
  stage(b) {
    b.box(0, 0, -4.7, 27, 11.6, 0.3, '#23273f'); for (let i = 0; i < 12; i++) for (let k = 0; k < 5; k++) if (Math.abs(i - 5.5) > 1.4 || k > 3) b.glow((i - 5.5) * 2.1, 1 + k * 2, -4.5, 1.7, 1.6, 0.1, [LILAC, TEAL, PINK, '#5a6ab0'][Math.floor(hash(i, k) * 4)], 0.15 + hash(k, i) * 0.8, 0.5); // a wall of screens
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { b.box(s * 12.6, i * 1.24, -2.4, 0.24, 1.2, 0.24, '#7078a0'); b.box(s * 14, i * 1.24, -2.4, 0.24, 1.2, 0.24, '#7078a0'); b.at(s * 13.3, i * 1.24 + 0.5, -2.4, () => b.box(0, 0, 0, 1.4, 0.14, 0.14, '#7078a0')); if (i % 2) b.glow(s * 13.3, i * 1.24, -2.2, 0.8, 0.7, 0.2, i % 4 === 1 ? PINK : TEAL, i * 0.08); }
    for (const y of [11.4, 12.8]) b.box(0, y, -2.4, 28.4, 0.24, 0.24, '#7078a0'); for (let i = 0; i < 20; i++) b.box((i - 9.5) * 1.42, 11.5, -2.4, 0.14, 1.4, 0.14, '#7078a0'); for (let i = 0; i < 9; i++) { b.box((i - 4) * 2.8, 10.6, -2.2, 0.8, 0.9, 0.8, '#3a4066'); b.glow((i - 4) * 2.8, 10.5, -2.1, 0.6, 0.2, 0.7, '#ffe0b0', i * 0.08); }
    sign(b, -7.6, 6.4, -4.3, 0, TEAL, 0.5); sign(b, 7.8, 6.2, -4.3, 5, PINK, 0.5);
  }
};
