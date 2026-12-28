// The back street: brick walls full of paint, garages with amplifiers, and a black cat as big as a house on top of the water tower.
import { cloudy, hash, type Builder } from './build';
import { AMBER, awning, barrel, bush, crate, CREAM, DARK, fence, HONEY, house, lamps, lantern, picture, scatter, shopfront, stone, tree, tuft } from './kit';
import { perch, tower, type Place } from './place';

const BRICK = ['#7a4a4c', '#6a4450', '#5c4a5c', '#80563f'], EDGE = '#3f3040', IRON = '#4c4a60', RUST = '#9a5c44', TEAL = '#4c8288', OCHRE = '#c08f4c', PLUM = '#6e4c78', LEAF = ['#35504c', '#456a5c', '#648a68'] as const;
const ART: string[][] = [
  ['...##.....', '..####..#.', '.######.##', '##o####.##', '######.##.', '.####..#..', '..#.#.....'], // a fish with a big mouth
  ['#.......#', '##.....##', '#########', '#o#####o#', '#########', '.###o###.', '..#####..'], // a cat
  ['....#....', '...###...', '.#######.', '..#####..', '..#####..', '.##...##.'], // a star
  ['..#####..', '.#.....#.', '#..###..#', '#..#o#..#', '#..###..#', '.#.....#.', '..#####..'] // a record
];
const bricks = (b: Builder, x: number, z: number, w: number, h: number, d: number) => { for (let k = 0; k < (w + d) * h * 0.4; k++) { const y = Math.floor(b.random() * h * 3) / 3; if (b.random() < w / (w + d)) b.box(x + (b.random() - 0.5) * (w - 0.7), y, z + d / 2, 0.6, 0.22, 0.05, b.pick(BRICK)); else b.box(x - w / 2, y, z + (b.random() - 0.5) * (d - 0.7), 0.05, 0.22, 0.6, b.pick(BRICK)); } };
const flats = (b: Builder, x: number, z: number, i: number, h: number) => {
  house(b, x, z, { w: 5, d: 5.6, h, wall: BRICK[i % 4], trim: EDGE, roof: '#4a3a48', tip: '#5a4858', top: 'flat', glass: ['#ffb45e', '#ffcf8a', '#e8905a'], lit: 0.72, door: '#5a4a68' }); bricks(b, x, z, 5, h, 5.6);
  for (let k = 0; k < Math.floor((h - 3) / 1.6); k++) { const y = 2.9 + k * 1.6; b.box(x - 3, y, z - 0.6, 1, 0.08, 3.4, IRON); for (let r = 0; r < 5; r++) b.box(x - 3.46, y, z - 2.1 + r * 0.76, 0.06, 0.6, 0.06, IRON); b.box(x - 3.46, y + 0.58, z - 0.6, 0.07, 0.07, 3.4, IRON); b.at(x - 3, y - 1.5, z + 0.6 - (k % 2) * 2, () => { for (let r = 0; r < 6; r++) b.box(0, r * 0.26, (k % 2 ? 1 : -1) * (r - 2.5) * 0.3, 0.6, 0.2, 0.32, IRON); }); } // fire stairs
  picture(b, x + 0.2, 1, z + 2.92, 0.32, ART[i % 4], { '#': [TEAL, OCHRE, '#a85a68', PLUM][i % 4], o: CREAM }, -1, 0.05);
};
const garage = (b: Builder, x: number, z: number, i: number) => b.at(x, 0, z, () => { // the door is up, and somebody left the amplifiers on
  b.box(0, 0, -1.3, 4.6, 3.2, 0.2, '#4a3a4a'); for (const s of [-1, 1]) b.box(s * 2.3, 0, 0, 0.3, 3.2, 2.8, BRICK[i % 4]); b.box(0, 3.2, 0, 5, 0.3, 3, '#4a3a48'); b.box(0, 2.6, 1.3, 4.4, 0.6, 0.16, [RUST, TEAL][i % 2]); b.glow(0, 3, 0.2, 2.4, 0.12, 0.3, '#ffe0a8', 0); b.light(0, 2.2, 1.6, 6, '#ffb868', 0.95);
  const amp = (ax: number, y: number, s: number, c: string) => { b.box(ax, y, -0.7, 1.3 * s, 1.2 * s, 0.8, DARK); b.box(ax, y + 0.12 * s, -0.28, 1.06 * s, 0.72 * s, 0.08, c); b.box(ax, y + 0.92 * s, -0.28, 1.06 * s, 0.16 * s, 0.08, '#8a8098'); b.glow(ax + 0.4 * s, y + 0.94 * s, -0.22, 0.12, 0.12, 0.06, '#ff8a5a', 0.1); };
  amp(-1.4, 0, 1, '#a88a78'); amp(-1.4, 1.2, 0.9, '#7a94a0'); amp(1.3, 0, 1.1, '#a88a78'); b.box(0.1, 0, -0.4, 1, 0.8, 0.7, '#a84a50'); b.box(0.1, 0.12, -0.02, 0.6, 0.6, 0.06, CREAM); b.box(-0.6, 0.9, -0.4, 0.7, 0.08, 0.7, OCHRE); b.box(-0.6, 0, -0.4, 0.08, 0.9, 0.08, '#8a8098'); b.box(0.9, 1.1, -0.2, 0.7, 0.08, 0.7, OCHRE); b.box(0.9, 0, -0.2, 0.08, 1.1, 0.08, '#8a8098'); picture(b, 0, 1.7, -1.16, 0.16, ART[2], { '#': HONEY }, 0.2, 0.06);
}, -0.85);
const stoop = (b: Builder, x: number, z: number) => { b.box(x, 0, z, 1.8, 0.7, 1.4, '#6a6078'); b.box(x - 1.1, 0, z, 0.6, 0.35, 1.4, '#7a7088'); b.box(x + 0.4, 0.7, z, 0.8, 0.5, 0.6, '#5c4a5c'); };
const bins = (b: Builder, x: number, z: number) => { for (const [dx, c] of [[0, TEAL], [0.95, IRON]] as const) { barrel(b, x + dx, z, 0.8, c, '#6a7088'); b.box(x + dx, 0.96, z, 0.9, 0.12, 0.9, '#6a7088'); b.box(x + dx, 1.08, z, 0.3, 0.1, 0.1, '#6a7088'); } b.box(x + 0.3, 0, z + 0.8, 0.5, 0.5, 0.4, '#3f3850'); };
const lamppost = (b: Builder, x: number, z: number, when: number) => { b.box(x, 0, z, 0.36, 0.5, 0.36, IRON); b.box(x, 0.4, z, 0.16, 3.4, 0.16, IRON); b.box(x - 0.4, 3.7, z, 1, 0.12, 0.16, IRON); b.box(x - 0.8, 3.5, z, 0.6, 0.2, 0.5, IRON); b.glow(x - 0.8, 3.36, z, 0.46, 0.16, 0.4, '#ffd890', when); b.light(x - 0.8, 3, z, 5.8, '#ffb868', 0.95); };
const hoop = (b: Builder, x: number, z: number) => { b.box(x, 0, z, 0.2, 3.4, 0.2, IRON); b.box(x - 0.2, 2.8, z, 0.1, 1.2, 1.7, CREAM); b.box(x - 0.27, 3, z, 0.06, 0.5, 0.6, '#a85a50'); b.box(x - 0.6, 2.8, z, 0.7, 0.07, 0.07, '#c0704a'); b.box(x - 0.92, 2.8, z, 0.07, 0.07, 0.6, '#c0704a'); };
const couch = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => { b.box(0, 0.15, 0, 2.6, 0.5, 1.1, PLUM); b.box(0, 0.6, -0.45, 2.6, 0.7, 0.3, '#805a8a'); for (const s of [-1, 1]) b.box(s * 1.3, 0.15, 0, 0.36, 0.8, 1.2, '#805a8a'); b.box(-0.5, 0.65, 0.05, 0.7, 0.16, 0.7, OCHRE); b.box(2.3, 0, 0, 0.8, 0.6, 0.8, crateColor); b.box(2.3, 0.6, 0, 0.14, 0.9, 0.14, IRON); b.box(2.3, 1.4, 0, 0.8, 0.14, 0.8, OCHRE); b.glow(2.3, 1.2, 0, 0.6, 0.24, 0.6, '#ffd890', 0.05); b.box(2.3, 1.5, 0, 0.5, 0.2, 0.5, OCHRE); b.light(2.2, 1.6, 0.6, 4.6, '#ffb868', 0.85); }, -0.8);
const crateColor = '#7a5a58';
const edge = (b: Builder) => { scatter(b, 13, 0.7, 2.6, (x, z, i) => (i % 4 === 0 ? tuft(b, x, z, 1.1, LEAF[1], LEAF[2]) : i % 4 === 1 ? b.box(x, 0, z, 0.3, 0.1, 0.4, CREAM) : i % 4 === 2 ? stone(b, x, z, 0.3, '#6a6078', '#8a8098') : b.box(x, 0, z, 0.18, 0.34, 0.18, [TEAL, OCHRE, RUST][i % 3]))); scatter(b, 6, 7.6, 10, (x, z, i) => (i % 2 ? bush(b, x, z, 0.9, LEAF[0], LEAF[1]) : crate(b, x, z, 0.8, 0, crateColor, '#9a7870'))); };
const blocks = (b: Builder, i: number) => { tower(b, 21, -8, 6.4, 12 + (i % 3) * 2, 7, BRICK[(i + 2) % 4], EDGE, ['#ffb45e', '#ffcf8a'], 0.45, 1.6, 0); tower(b, 21.6, -19.4, 6, 10 + (i % 2) * 4, 6, BRICK[(i + 1) % 4], EDGE, ['#ffb45e', '#e8905a'], 0.45, 1.6, 0); tower(b, 30, -12, 9, 17, 18, '#4e4058', EDGE, ['#ffb45e', '#c88a78'], 0.4, 1.7, 0); };
const behind = (b: Builder, i: number) => { flats(b, 13.6, -5.6, i, 6.2 + (i % 3) * 1.7); flats(b, 14, -18, i + 1, 8 - (i % 2) * 1.7); b.box(13.4, 0, -11.9, 0.3, 2.6, 6.4, BRICK[2]); b.at(13.22, 0.5, -11.9, () => picture(b, 0, 0, 0, 0.26, ART[(i + 2) % 4], { '#': OCHRE, o: DARK }, -1, 0.05), -Math.PI / 2); lamps(b, 11, 6, -8, 11.4, 6, -15.4, 9, 0.3, [HONEY, '#ff9a5e'], 0.9); for (const [x, z] of [[11, -8], [11.4, -15.4], [9.4, -8.6], [9.4, -15]]) b.box(x, 0, z, 0.14, x > 10 ? 6.2 : 5, 0.14, IRON); lamps(b, 9.4, 4.8, -8.6, 9.4, 4.8, -15, 6, 0.3, ['#c8a8a0', TEAL, OCHRE, '#a85a68'], 0.4, true); // washing lines
  blocks(b, i); };

const verge = (b: Builder) => scatter(b, 9, 0.7, 2.4, (x, z, i) => (i % 3 ? tuft(b, x, z, 1.1, LEAF[1], LEAF[2]) : stone(b, x, z, 0.3, '#6a6078', '#8a8098')));
const bench = (b: Builder, x: number, z: number) => { b.box(x, 0.42, z, 0.6, 0.12, 2.2, crateColor); b.box(x + 0.32, 0.5, z, 0.1, 0.5, 2.2, crateColor); for (const s of [-1, 1]) b.box(x, 0, z + s * 0.9, 0.5, 0.44, 0.14, IRON); };
// Brick houses wall to wall, with a shop in each: bread, records, washing, flowers
const shops = (b: Builder) => {
  verge(b); blocks(b, 0);
  [6.8, 8.6, 6, 7.8].forEach((h, k) => { const z = -3.05 - k * 5.95; house(b, 10, z, { w: 5, d: 5.8, h, wall: BRICK[k], trim: EDGE, roof: '#4a3a48', tip: '#5a4858', top: 'flat', shop: true, glass: ['#ffb45e', '#ffcf8a', '#e8905a'], lit: 0.72 }); bricks(b, 10, z, 5, h, 5.8); shopfront(b, 7.5, z, 5.2, ['#5a4650', '#3f4a5e', '#4a5a5a', '#5e4a42'][k], ['#ffb860', '#ffcf8a', '#c8e0e0', '#ffc478'][k], [RUST, PLUM, TEAL, OCHRE][k], CREAM, 0.04 + k * 0.08); });
  for (let k = 0; k < 3; k++) { b.box(6.4, 0, -13.6 - k * 0.9, 0.5, 0.6, 0.7, crateColor); b.box(6.4, 0.6, -13.6 - k * 0.9, 0.44, 0.24, 0.6, [RUST, OCHRE, LEAF[2]][k]); } for (let k = 0; k < 3; k++) bush(b, 6.2, -19.6 - k * 1.1, 0.5, LEAF[1], LEAF[2], ['#c9686a', HONEY, '#b080b8'][k]); lamppost(b, 2.9, -6, 0.1); lamppost(b, 2.9, -18, 0.16); bench(b, 4, -12);
};
// The court behind its high fence, with two hoops, lines on the ground and big lights
const court = (b: Builder) => {
  verge(b); blocks(b, 1); b.box(7.9, 0, -12, 7, 0.05, 20, '#7a4f4e'); for (const x of [4.6, 11.2]) b.box(x, 0.04, -12, 0.14, 0.04, 19.6, CREAM); for (const z of [-2.3, -12, -21.7]) b.box(7.9, 0.04, z, 6.6, 0.04, 0.14, CREAM); for (const z of [-4, -20]) { b.box(7.9, 0.04, z, 2.6, 0.03, 3.4, '#95625a'); }
  for (const s of [-1, 1]) b.at(7.9, 0, -12 + s * 9.4, () => hoop(b, 0, 0), (s * Math.PI) / 2); for (let i = 0; i <= 10; i++) { const z = -2 - i * 2; b.box(12.2, 0, z, 0.14, 3.8, 0.14, IRON); if (Math.abs(i - 5) > 1) b.box(3.9, 0, z, 0.12, 2, 0.12, IRON); } for (const y of [0.9, 1.9, 2.8, 3.7]) b.box(12.2, y, -12, 0.06, 0.07, 20, IRON); for (const y of [1, 1.94]) for (const s of [-1, 1]) b.box(3.9, y, -12 + s * 7, 0.06, 0.07, 6.2, IRON);
  for (const z of [-7, -17]) { b.box(12.6, 0, z, 0.24, 6.4, 0.24, IRON); b.box(12.3, 6.2, z, 0.8, 0.24, 1.7, IRON); b.glow(11.95, 6, z, 0.3, 0.4, 1.5, '#ffe8c0', 0.02); b.light(9, 3.2, z, 8, '#ffd8a0', 0.8); } b.box(6.6, 0.06, -9.4, 0.5, 0.5, 0.5, '#d07a45'); bench(b, 11.4, -12); flats(b, 17, -5, 1, 7.6); flats(b, 17.2, -18.6, 2, 6.2);
};
// A row of garages, all the same, but every door has its own color
const lockups = (b: Builder) => {
  verge(b); blocks(b, 2); b.box(10, 0, -12, 5, 3.4, 22, BRICK[1]); b.box(10, 3.4, -12, 5.4, 0.36, 22.4, '#4a3a48'); bricks(b, 10, -12, 5, 3.4, 22);
  for (let k = 0; k < 5; k++) { const z = -3.4 - k * 4.3; b.box(7.46, 0, z, 0.16, 2.9, 3.5, EDGE); if (k === 2) { b.glow(7.4, 0.1, z, 0.1, 2.5, 3.1, '#ffc478', 0.03, 0.75); b.box(7.36, 2.2, z, 0.2, 0.5, 3.1, TEAL); b.box(7.1, 0, z + 0.8, 0.8, 1.2, 1, DARK); b.box(6.68, 0.14, z + 0.8, 0.06, 0.8, 0.8, '#a88a78'); b.box(7, 0, z - 0.7, 0.7, 0.8, 0.9, '#a84a50'); b.light(6.2, 1.6, z, 6, '#ffb868', 0.95); } else { for (let r = 0; r < 6; r++) b.box(7.38, 0.06 + r * 0.44, z, 0.12, 0.4, 3.1, [RUST, TEAL, '', OCHRE, PLUM][k], r % 2 ? 0.92 : 1.05); if (k % 3 === 1) b.at(7.3, 0.7, z, () => picture(b, 0, 0, 0, 0.24, ART[k % 4], { '#': CREAM, o: DARK }, -1, 0.05), -Math.PI / 2); } b.box(7.3, 3, z, 0.4, 0.14, 0.5, IRON); b.glow(7.16, 2.9, z, 0.2, 0.12, 0.4, '#ffd890', 0.1 + k * 0.1); }
  for (let i = 0; i < 3; i++) b.box(6.4, i * 0.3, -21.8, 0.9, 0.28, 0.9, i % 2 ? '#33303e' : '#2a2834'); bins(b, 5.6, -9.9); lamppost(b, 2.9, -8, 0.1); lamppost(b, 2.9, -19, 0.2); flats(b, 17.4, -6, 3, 8);
};
// The diner: an old railway car with a sign on its roof, and tables outside
const diner = (b: Builder) => {
  verge(b); blocks(b, 0); const z = -10.4; b.box(9, 0, z, 4, 0.5, 14, '#5a5468'); b.box(9, 0.5, z, 4.2, 3, 14.2, CREAM); b.box(9, 0.9, z, 4.34, 0.5, 14.34, '#a84a50'); b.box(9, 3.1, z, 4.34, 0.24, 14.34, TEAL); b.box(9, 3.5, z, 3.4, 0.34, 13.4, '#8a8098'); b.box(9, 3.84, z, 2, 0.2, 12, '#a098b0');
  for (let i = 0; i < 7; i++) if (i !== 3) { b.box(6.84, 1.55, z + 5.7 - i * 1.9, 0.12, 1.4, 1.6, '#8a8098'); b.glow(6.78, 1.66, z + 5.7 - i * 1.9, 0.1, 1.18, 1.38, '#ffcf8a', 0.02 + i * 0.03, 0.9); } b.box(6.8, 0.5, z, 0.16, 2.5, 1.3, TEAL); b.glow(6.72, 1.6, z, 0.1, 1, 0.8, '#ffe0a8', 0.02); for (let i = 0; i < 3; i++) b.box(6.4 - i * 0.4, 0, z, 0.44, 0.5 - i * 0.16, 1.7, '#8a8098'); for (const s of [-1, 1]) b.light(5.6, 2, z + s * 4, 6, '#ffc478', 0.9);
  for (const s of [-1.6, 1.6]) b.box(8, 3.9, z + s, 0.16, 0.9, 0.16, IRON); b.at(8, 4.7, z, () => { b.box(0, 0, -0.12, 4.6, 2.3, 0.16, DARK); picture(b, 0, 0.12, 0, 0.29, ART[3], { '#': '#ff9a5a', o: HONEY }, 0.03, 0.12); }, -Math.PI / 2 + 0.5); b.light(7, 5, z + 1, 5, '#ff9a5a', 0.6);
  for (const at of [-19.4, -22]) { b.box(6.4, 0, at, 0.16, 2.6, 0.16, IRON); b.box(6.4, 0.7, at, 1.3, 0.1, 1.3, CREAM); b.box(6.4, 2.4, at, 2.2, 0.16, 2.2, at < -20 ? TEAL : '#a84a50'); b.box(6.4, 2.56, at, 1.2, 0.16, 1.2, CREAM); for (const s of [-1, 1]) b.box(6.4 + s, 0, at, 0.5, 0.5, 0.5, RUST); } lamppost(b, 2.9, -16, 0.1); flats(b, 17, -6, 0, 7); flats(b, 17.2, -19, 2, 8.6);
};

export const street: Place = {
  id: 'street',
  sky(p) {
    p.bands(['#101226', '#171830', '#20203c', '#2c2a49', '#3c3454', '#50405c', '#6a4e60', '#885e60', '#a8725e', '#c48a60']);
    p.stars(150, 88, '#6a6a88', '#f0e0d0', 31);
    p.disc('#f0d8a0', 150, 96, 9); p.disc('#dcb880', 150, 96, 9, 3); for (const [x, y, w, h] of [[-5, -3, 3, 3], [2, -5, 3, 2], [1, 3, 5, 2]]) p.r('#c8a070', 150 + x, 96 + y, w, h);
    for (const [x, y, w] of [[60, 92, 50], [180, 88, 40], [230, 95, 60], [20, 99, 40]]) p.cloud('#6e5464', x, y, w, 1);
    p.ridge('#584860', 115, 7, 4); p.ridge('#44384e', 119, 6, 6);
  },
  clouds: ['#5a4858', '#8a6a68'],
  haze: '#58485c', above: '#9c98c4', below: '#5c4244', sun: '#ffd8a8', from: [-0.45, 0.75, 0.5], floor: '#3c3444', lamp: '#ffb060',
  ground(u, v) {
    const n = cloudy(u, v, 4, 11), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)), a = u % 1.6, c = v % 1.6;
    if (u < 3.2) return a < 0.14 || c < 0.14 ? '#4a4258' : fine > 0.93 ? '#807890' : n > 0.6 ? '#6e667e' : '#645c74';
    if (u < 3.5) return '#837b92';
    if (u < 9.6) { const court = Math.abs(((v + 6) % 24) - 12) < 0.1 || Math.abs(u - 8.6) < 0.09; return court ? '#a09080' : fine > 0.87 ? '#5a5264' : n > 0.6 ? '#463f52' : '#3e384a'; }
    return fine > 0.8 ? '#5c6a58' : n > 0.5 ? '#4e5a52' : '#504858';
  },
  wet(u, v) { return u > 3.6 && u < 9.4 && cloudy(u, v, 3.4, 8) > 0.72 ? 0.7 : 0; },
  path(u, v) { const row = Math.floor(v / 0.48), x = (u + (row % 2) * 0.5) % 1, y = v % 0.48, k = hash(Math.floor((u + (row % 2) * 0.5)), row); return x < 0.12 || y < 0.12 ? '#473844' : k > 0.7 ? '#84585a' : k > 0.35 ? '#785052' : '#6c4a50'; },
  surface: 6,
  curb(b) { b.box(0.18, 0, -12, 0.36, 0.22, 24, '#7a7088'); for (let i = 0; i < 8; i++) b.box(0.18, 0.22, -i * 3 - 1.5, 0.37, 0.03, 1.5, OCHRE); for (let i = 0; i < 4; i++) { b.box(0.62, 0, -i * 6 - 5, 0.3, 0.7, 0.3, '#a85a50'); b.box(0.62, 0.7, -i * 6 - 5, 0.4, 0.14, 0.4, '#c07a60'); } },
  stretches: [
    (b) => { edge(b); behind(b, 0); garage(b, 5.6, -6.4, 0); lamppost(b, 2.9, -11.8, 0.1); hoop(b, 7.4, -13); couch(b, 5, -18.6); bins(b, 3.4, -21.6); },
    (b) => { edge(b); behind(b, 1); b.at(5.4, 0, -6, () => { b.box(0, 0.4, 0, 4.2, 2, 1.9, OCHRE); b.box(0, 2.4, 0, 4, 0.24, 1.8, CREAM); b.glow(-0.4, 1.4, 0.94, 2.2, 0.8, 0.08, '#ffc478', 0.05); awning(b, -0.4, 2.3, 1.3, 2.6, 0.9, '#a85a50', CREAM); for (const s of [-1.3, 1.3]) b.box(s, 0, 0.9, 0.8, 0.8, 0.24, '#2a2434'); b.box(2.2, 0.7, 0, 0.6, 1, 1.7, OCHRE); lantern(b, -1.8, 2.3, 1.4, 0.36, 0.2); b.light(-0.4, 1.8, 1.8, 5, '#ffb868', 0.9); }, -1); lamppost(b, 2.9, -12.6, 0.15); stoop(b, 6, -13); garage(b, 5.6, -18.4, 1); }, // the snack van
    (b) => { edge(b); behind(b, 2); b.at(5.8, 0, -6, () => { for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; b.box(Math.cos(a) * 2.6, 2.4 - Math.sin(a) * 2.2, 0, 0.8, 0.5, 2.6, '#8a7080'); } b.box(0, 0, 0, 5.8, 0.24, 2.7, '#6a6078'); for (const s of [-1, 1]) b.box(s * 2.7, 0, 0, 0.6, 2.6, 2.6, '#7a6274'); picture(b, 0, 0.3, 1.36, 0.2, ART[2], { '#': TEAL }, -1, 0.06); }, -0.9); lamppost(b, 2.9, -10.6, 0.1); fence(b, 3.4, -20, -13, IRON, 1.6); tree(b, 6, -17, 1.2, LEAF); couch(b, 4.8, -21); }, // a skate bowl
    (b) => { edge(b); behind(b, 3); garage(b, 5.6, -5.8, 1); bins(b, 3.2, -10); lamppost(b, 2.9, -13, 0.1); b.at(5.6, 0, -18, () => { b.box(0, 0, 0, 4, 0.6, 2.6, crateColor); b.box(0, 0.6, 0, 4.2, 0.1, 2.8, '#9a7870'); b.box(-1.3, 0.7, -0.6, 1, 1.2, 0.8, DARK); b.box(-1.3, 0.8, -0.18, 0.8, 0.7, 0.06, '#a88a78'); b.box(1.4, 0.7, -0.6, 1, 1.2, 0.8, DARK); b.box(1.4, 0.8, -0.18, 0.8, 0.7, 0.06, '#a88a78'); b.box(0, 0.7, 0.4, 0.07, 1.3, 0.07, '#8a8098'); b.box(0, 2, 0.4, 0.2, 0.24, 0.2, IRON); for (const s of [-1, 1]) b.box(s * 2, 0.7, -1.1, 0.14, 2.6, 0.14, IRON); lamps(b, -2, 3.2, -1, 2, 3.2, -1, 7, 0.1); b.light(0, 2.4, 0.8, 5.4, '#ffb868', 0.8); }, -0.8); }, // a stage out of pallets
    (b) => { edge(b); behind(b, 4); couch(b, 5, -5.4); hoop(b, 7.6, -9); lamppost(b, 2.9, -11.4, 0.1); bins(b, 3.6, -14); b.at(5.8, 0, -18.4, () => { for (let i = 0; i < 4; i++) { b.box(0, i * 0.8, 0, 4 - (i % 2) * 0.3, 0.12, 1.4, crateColor); for (const s of [-1.8, 0, 1.8]) b.box(s, i * 0.8, 0, 0.12, 0.8, 1.2, crateColor); for (let k = 0; k < 5; k++) b.box(-1.5 + k * 0.74, i * 0.8 + 0.12, 0.2, 0.5, 0.5, 0.4, [TEAL, OCHRE, RUST, PLUM, CREAM][(k + i) % 5]); } b.box(0, 3.2, 0, 4.4, 0.16, 1.8, RUST); lantern(b, -1.8, 3.1, 0.8, 0.4, 0.1); }, -0.85); }, // records and old things
    (b) => { edge(b); behind(b, 5); tree(b, 5.8, -5.6, 1.3, LEAF); stoop(b, 5.4, -9.6); lamppost(b, 2.9, -12, 0.12); garage(b, 5.6, -18, 0); fence(b, 3.6, -9, -3, IRON, 1.4); bins(b, 3.4, -22); },
    shops, court, lockups, diner
  ],
  skyline(b) {
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (10 + n * 4.4 + b.random() * 1.6), h = 8 + b.random() * 11, z = -86 - b.random() * 12; tower(b, x, z, 4 + b.random() * 1.8, h, 4, ['#5a4658', '#64484e', '#4c4460'][i % 3], EDGE, ['#ffb45e', '#ffcf8a', '#e8905a'], 0.42, 1.5); if (i % 4 === 0) { for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) b.box(x + dx, h - 0.2, z + dz, 0.2, 1.4, 0.2, IRON); b.box(x, h + 1.1, z, 2.1, 0.2, 2.1, IRON); b.box(x, h + 1.3, z, 1.8, 2, 1.8, RUST); b.box(x, h + 3.3, z, 1.3, 0.5, 1.3, EDGE); } }
    for (let i = 0; i < 15; i++) b.box((i - 7) * 13, 0, -78, 0.4, 8, 0.4, EDGE); for (const y of [7, 7.6]) b.box(0, y, -78, 190, 0.1, 0.1, EDGE);
  },
  actors: [
    { build(b) { for (const [x, z] of [[-3.4, 2], [3.4, 2], [-3.4, -2], [3.4, -2]]) b.box(x, 0, z, 0.7, 10, 0.7, IRON); for (const y of [3, 6.4]) { b.box(0, y, 2, 7, 0.4, 0.4, IRON); } b.box(0, 9.8, 0, 9.4, 0.6, 6.6, IRON); b.box(0, 10.4, 0, 8.4, 5.6, 6, RUST); b.box(0, 10.4, 0.2, 7, 5.6, 6.6, '#a86a4e'); for (const y of [11.4, 14.4]) b.box(0, y, 0.2, 8.7, 0.4, 6.8, EDGE); b.box(0, 16, 0, 8.8, 0.5, 6.8, EDGE); picture(b, 0, 11.9, 3.62, 0.5, ['.##..#', '#######', '#.####', '.##..#'], { '#': CREAM }, 0.2, 0.1); }, move(o, s) { perch(o, s, -9, -6, 0.78, -77); } },
    { // the cat sits up there and minds its own business
      build(b) { const C = '#3a3350', D = '#4a4264'; b.box(0, 0, 0, 5.4, 4.6, 3.8, C); b.box(0, 0, 0.6, 6, 1.6, 4, C); b.box(0, 4.2, 0.5, 4.8, 3.8, 3.6, C); for (const s of [-1, 1]) { b.box(s * 1.7, 7.8, 0.4, 1.3, 1.1, 0.9, C); b.box(s * 1.9, 8.8, 0.4, 0.7, 0.7, 0.8, C); b.box(s * 1.7, 7.9, 0.9, 0.7, 0.8, 0.1, '#7a5a78'); b.box(s * 1.5, 0, 2.4, 1.3, 1, 1.4, D); b.box(s * 1.05, 5.9, 2.34, 1.1, 0.24, 0.1, '#1e1a2c'); b.box(s * 2.7, 5, 2.2, 1.6, 0.14, 0.1, '#6a628a'); } b.box(0, 5.1, 2.34, 0.6, 0.4, 0.2, '#a86a78'); },
      move(o, s) { perch(o, s, -9, 6.8, 0.78, -77); o.rotation.z = s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.08 * s.party; }
    },
    { build(b) { for (const s of [-1, 1]) { b.glow(s * 1.05, 5.6, 2.42, 1.2, 1, 0.12, '#ffd060', 0); b.box(s * 1.05, 5.6, 2.52, 0.34, 1, 0.1, '#1e1a2c'); } }, move(o, s) { perch(o, s, -9, 6.8, 0.78, -77); o.rotation.z = s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.08 * s.party; o.visible = s.party > 0.3; } },
    { build(b) { for (let i = 0; i < 9; i++) b.box(Math.sin(i * 0.45) * 1.4, -i * 0.95, 0, 0.95, 1.05, 0.95, i > 6 ? '#5a5278' : '#3a3350'); }, move(o, s) { perch(o, s, -6, 7.6, 0.78, -74.4); o.rotation.z = s.calm ? 0.1 : Math.sin(s.beat * Math.PI / 2) * (0.1 + 0.34 * s.party); } }, // its tail keeps time
    { // and in a chorus one paw holds up a paper lantern it found
      build(b) { for (let i = 0; i < 5; i++) b.box(0, i * 0.9, 0, 1.2, 1, 1.2, i > 3 ? '#5a5278' : '#3a3350'); b.box(0, 4.8, 0.2, 0.16, 1, 0.16, '#6a628a'); b.glow(0, 5.7, 0.2, 2.1, 2.1, 1.6, AMBER, 0); b.box(0, 7.8, 0.2, 1.4, 0.3, 1.2, '#4c4a60'); b.box(0, 5.4, 0.2, 1.4, 0.3, 1.2, '#4c4a60'); },
      move(o, s) { const up = s.party; perch(o, s, -12, 7.2 + up * 1.4, 0.8 * Math.max(0.01, up), -75); o.rotation.z = 0.3 + (s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.2 * up); o.visible = up > 0.03; } }
  ],
  folk: ['alleycat', 'rat', 'hoodie'], tints: ['#c0a8b8', '#a8b4c8', '#d8b090', '#a8c0a8'],
  air: { kind: 'fall', colors: ['#d09a60', '#b87850'], count: 60, size: 0.09 }, flyers: '#54465c',
  boards: ['#5a4452', '#7a5a58', '#ffb868'],
  stage(b) {
    for (let k = 0; k < 11; k++) for (let i = 0; i < 14; i++) b.box((i - 6.5) * 2 + (k % 2) * 0.6, k * 1.05, -4.7, 1.92, 0.97, 0.3, BRICK[Math.floor(hash(i, k) * 4)]);
    picture(b, -7.6, 4.6, -4.4, 0.62, ART[1], { '#': TEAL, o: CREAM }, -1, 0.1); picture(b, 7.8, 5, -4.4, 0.62, ART[2], { '#': OCHRE }, -1, 0.1);
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { for (const x of [11.6, 14]) b.box(s * x, i * 1.4, -2, 0.2, 1.4, 0.2, '#7a7890'); b.box(s * 12.8, i * 1.4 + 1.2, -2, 2.6, 0.14, 0.14, '#7a7890'); if (i % 2) b.box(s * 12.8, i * 1.4, -2, 2.6, 0.12, 1.6, crateColor); } for (let k = 0; k < 3; k++) for (let i = 0; i < 2; i++) { const x = s * (5.6 + i * 1.9), y = k * 1.6; b.box(x, y, -3.4, 1.8, 1.54, 1.2, DARK); b.box(x, y + 0.14, -2.78, 1.5, 0.96, 0.08, '#a88a78'); b.box(x, y + 1.2, -2.78, 1.5, 0.2, 0.08, '#8a8098'); b.glow(x + 0.6, y + 1.22, -2.72, 0.16, 0.16, 0.06, '#ff8a5a', 0.1 * k); } }
    b.box(0, 12.6, -2, 29, 0.24, 0.24, '#7a7890'); b.box(0, 11.4, -2, 29, 0.2, 0.2, '#7a7890'); for (let i = 0; i < 9; i++) { b.box((i - 4) * 3, 10.5, -1.9, 0.9, 1, 0.9, IRON); b.glow((i - 4) * 3, 10.4, -1.8, 0.7, 0.2, 0.7, AMBER, i * 0.09); } lamps(b, -13, 11.4, -1.6, 13, 11.4, -1.6, 26, 0.2, [HONEY, '#ff9a5e'], 2.4);
  }
};
