// The back street: brick walls full of paint, garages with amplifiers, and a black cat as big as a house on top of the water tower.
import { cloudy, hash, type Builder } from './build';
import { AMBER, awning, barrel, bush, crate, CREAM, DARK, fence, grate, hanging, HONEY, house, lamps, lantern, picture, scatter, shopfront, steam, stone, tree, tuft } from './kit';
import { person } from './people';
import { perch, tower, type Place } from './place';

const BRICK = ['#8a4434', '#743c2e', '#5c4034', '#985c38'], EDGE = '#383432', IRON = '#45474d', RUST = '#9a5c44', TEAL = '#4c8288', OCHRE = '#c08f4c', PLUM = '#6e4c78', LEAF = ['#35504c', '#456a5c', '#648a68'] as const;
const WALLS = ['#8c4a38', '#94744c', '#56646a', '#7c3e34', '#5e6a50']; // two of them brick, three of them painted
const ART: string[][] = [
  ['...##.....', '..####..#.', '.######.##', '##o####.##', '######.##.', '.####..#..', '..#.#.....'], // a fish with a big mouth
  ['#.......#', '##.....##', '#########', '#o#####o#', '#########', '.###o###.', '..#####..'], // a cat
  ['....#....', '...###...', '.#######.', '..#####..', '..#####..', '.##...##.'], // a star
  ['..#####..', '.#.....#.', '#..###..#', '#..#o#..#', '#..###..#', '.#.....#.', '..#####..'] // a record
];
const bricks = (b: Builder, x: number, z: number, w: number, h: number, d: number) => { for (let k = 0; k < (w + d) * h * 0.4; k++) { const y = Math.floor(b.random() * h * 3) / 3; if (b.random() < w / (w + d)) b.box(x + (b.random() - 0.5) * (w - 0.7), y, z + d / 2, 0.6, 0.22, 0.05, b.pick(BRICK)); else b.box(x - w / 2, y, z + (b.random() - 0.5) * (d - 0.7), 0.05, 0.22, 0.6, b.pick(BRICK)); } };
const tank = (b: Builder, x: number, y: number, z: number) => { for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.box(x + dx, y, z + dz, 0.16, 1.1, 0.16, IRON); b.box(x, y + 1, z, 1.7, 0.16, 1.7, IRON); b.box(x, y + 1.16, z, 1.5, 1.5, 1.5, RUST); b.box(x, y + 1.6, z, 1.58, 0.14, 1.58, EDGE); b.box(x, y + 2.66, z, 1.1, 0.4, 1.1, EDGE); };
const flats = (b: Builder, x: number, z: number, i: number, h: number, d = 5.6) => {
  const f = x - 2.5, brick = i % 5 === 0 || i % 5 === 3;
  house(b, x, z, { w: 5, d, h, wall: WALLS[i % 5], trim: EDGE, roof: '#423e3c', tip: '#514d4a', top: 'flat', glass: ['#ffb45e', '#ffcf8a', '#e8905a'], lit: 0.6, size: 1.2, door: '#554f4b' }); if (brick) bricks(b, x, z, 5, h, d);
  if (brick) for (let k = 0; k < Math.floor((h - 3) / 1.8); k++) { const y = 2.5 + k * 1.8; b.box(x - 3, y, z - 0.6, 1, 0.08, 3.4, IRON); for (let r = 0; r < 5; r++) b.box(x - 3.46, y, z - 2.1 + r * 0.76, 0.06, 0.6, 0.06, IRON); b.box(x - 3.46, y + 0.58, z - 0.6, 0.07, 0.07, 3.4, IRON); b.at(x - 3, y - 1.7, z + 0.6 - (k % 2) * 2, () => { for (let r = 0; r < 6; r++) b.box(0, r * 0.29, (k % 2 ? 1 : -1) * (r - 2.5) * 0.3, 0.6, 0.2, 0.32, IRON); }); } // fire stairs
  if (i % 5 === 1) { for (const s of [-1, 1]) b.at(f, 0, z + s * d / 4, () => awning(b, 0, 3.2, 0.4, 1.7, 0.8, '#a85a50', CREAM), -Math.PI / 2); tank(b, x - 0.4, h + 0.3, z + 0.6); } // sun blinds
  if (i % 5 === 2) for (const s of [-1, 1]) { b.box(f - 0.4, 2.2, z + s * d / 4, 0.8, 0.14, 1.9, IRON); b.box(f - 0.78, 2.3, z + s * d / 4, 0.08, 0.56, 1.9, '#6a7088'); for (const k of [-0.5, 0.1, 0.6]) b.box(f - 0.5, 2.34, z + s * d / 4 + k, 0.3, 0.7, 0.3, LEAF[k > 0 ? 2 : 1]); } // plants on the balconies
  if (i % 5 === 4) { b.box(x, 0, z + d / 2 + 0.05, 5, 1.5, 0.14, OCHRE); b.box(f - 0.04, 0, z, 0.1, 1.5, d, OCHRE); b.box(f - 0.3, 0, z + d / 4, 0.6, 0.14, 1.1, EDGE); tank(b, x + 0.6, h + 0.3, z); } // somebody painted the lower half
  if (i % 5 === 3) picture(b, x + 0.2, 1, z + d / 2 + 0.12, 0.34, ART[1], { '#': TEAL, o: CREAM }, -1, 0.05);
};
const garage = (b: Builder, x: number, z: number, i: number) => b.at(x, 0, z, () => { // the door is up, and the band is practising
  b.box(0, 0, -1.3, 4.6, 3.2, 0.2, '#423f3c'); for (const s of [-1, 1]) b.box(s * 2.3, 0, 0, 0.3, 3.2, 2.8, BRICK[i % 4]); b.box(0, 3.2, 0, 5, 0.3, 3, '#423e3c'); b.box(0, 2.6, 1.3, 4.4, 0.6, 0.16, [RUST, TEAL][i % 2]); b.glow(0, 3, 0.2, 2.4, 0.12, 0.3, '#ffe0a8', 0); b.light(0, 2.2, 1.6, 6, '#ffb868', 0.95);
  const amp = (ax: number, y: number, s: number, c: string) => { b.box(ax, y, -0.7, 1.3 * s, 1.2 * s, 0.8, DARK); b.move('pump', ax, y + 0.48 * s, -0.36, () => { b.box(ax, y + 0.12 * s, -0.28, 1.06 * s, 0.72 * s, 0.08, c); b.box(ax, y + 0.26 * s, -0.22, 0.5 * s, 0.44 * s, 0.06, '#5c5048'); }); b.box(ax, y + 0.92 * s, -0.28, 1.06 * s, 0.16 * s, 0.08, '#8c8a88'); b.glow(ax + 0.4 * s, y + 0.94 * s, -0.22, 0.12, 0.12, 0.06, '#ff8a5a', 0.1); };
  amp(-1.4, 0, 1, '#a88a78'); amp(-1.4, 1.2, 0.9, '#7a94a0'); amp(1.3, 0, 1.1, '#a88a78'); b.box(0.1, 0, -0.4, 1, 0.8, 0.7, '#a84a50'); b.box(0.1, 0.12, -0.02, 0.6, 0.6, 0.06, CREAM); b.box(-0.6, 0.9, -0.4, 0.7, 0.08, 0.7, OCHRE); b.box(-0.6, 0, -0.4, 0.08, 0.9, 0.08, '#8c8a88'); b.box(0.9, 1.1, -0.2, 0.7, 0.08, 0.7, OCHRE); b.box(0.9, 0, -0.2, 0.08, 1.1, 0.08, '#8c8a88'); person(b, 'alleycat', '#d8965c', 'sticks', 0.1, -1.02, 0, 1.1, 0.5); person(b, 'rat', '#94a8b0', 'guitar', -0.9, 1.3, 0.1, 1.1); person(b, 'hoodie', '#98b080', 'guitar', 1.1, 1.2, -0.3, 1.1); picture(b, 0, 1.7, -1.16, 0.16, ART[2], { '#': HONEY }, 0.2, 0.06);
}, -0.85);
const bins = (b: Builder, x: number, z: number) => { for (const [dx, c] of [[0, TEAL], [0.95, IRON]] as const) { barrel(b, x + dx, z, 0.8, c, '#6a7088'); b.box(x + dx, 0.96, z, 0.9, 0.12, 0.9, '#6a7088'); b.box(x + dx, 1.08, z, 0.3, 0.1, 0.1, '#6a7088'); } b.box(x + 0.3, 0, z + 0.8, 0.5, 0.5, 0.4, '#3f3b37'); };
const lamppost = (b: Builder, x: number, z: number, when: number) => { b.box(x, 0, z, 0.36, 0.5, 0.36, IRON); b.box(x, 0.4, z, 0.16, 3.4, 0.16, IRON); b.box(x - 0.4, 3.7, z, 1, 0.12, 0.16, IRON); b.box(x - 0.8, 3.5, z, 0.6, 0.2, 0.5, IRON); b.glow(x - 0.8, 3.36, z, 0.46, 0.16, 0.4, '#ffd890', when); b.light(x - 0.8, 3, z, 5.8, '#ffb868', 0.95); };
const hoop = (b: Builder, x: number, z: number) => { b.box(x, 0, z, 0.2, 3.4, 0.2, IRON); b.box(x - 0.2, 2.8, z, 0.1, 1.2, 1.7, CREAM); b.box(x - 0.27, 3, z, 0.06, 0.5, 0.6, '#a85a50'); b.box(x - 0.6, 2.8, z, 0.7, 0.07, 0.07, '#c0704a'); b.box(x - 0.92, 2.8, z, 0.07, 0.07, 0.6, '#c0704a'); };
const couch = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => { b.box(0, 0.15, 0, 2.6, 0.5, 1.1, PLUM); b.box(0, 0.6, -0.45, 2.6, 0.7, 0.3, '#805a8a'); for (const s of [-1, 1]) b.box(s * 1.3, 0.15, 0, 0.36, 0.8, 1.2, '#805a8a'); b.box(-0.5, 0.65, 0.05, 0.7, 0.16, 0.7, OCHRE); b.box(2.3, 0, 0, 0.8, 0.6, 0.8, crateColor); b.box(2.3, 0.6, 0, 0.14, 0.9, 0.14, IRON); b.box(2.3, 1.4, 0, 0.8, 0.14, 0.8, OCHRE); b.glow(2.3, 1.2, 0, 0.6, 0.24, 0.6, '#ffd890', 0.05); b.box(2.3, 1.5, 0, 0.5, 0.2, 0.5, OCHRE); b.light(2.2, 1.6, 0.6, 4.6, '#ffb868', 0.85); }, -0.8);
const crateColor = '#7a5a58';
const edge = (b: Builder) => { verge(b); scatter(b, 5, 7.6, 10, (x, z, i) => (i % 2 ? bush(b, x, z, 0.9, LEAF[0], LEAF[1]) : crate(b, x, z, 0.8, 0, crateColor, '#9a7870'))); };
const blocks = (b: Builder, i: number) => { tower(b, 21, -8, 6.4, 12 + (i % 3) * 2, 7, BRICK[(i + 2) % 4], EDGE, ['#ffb45e', '#ffcf8a'], 0.45, 1.6, 0); tower(b, 21.6, -19.4, 6, 10 + (i % 2) * 4, 6, BRICK[(i + 1) % 4], EDGE, ['#ffb45e', '#e8905a'], 0.45, 1.6, 0); tower(b, 30, -12, 9, 17, 18, '#494541', EDGE, ['#ffb45e', '#c88a78'], 0.4, 1.7, 0); };
// Three ways the street can go on behind: two houses with a painted wall between, a row wall to wall, or one house next to an open yard
const mural = (b: Builder, x: number, z: number, wide: number, i: number, c: string, px = 0.42) => { b.box(x, 0, z, 0.4, 3.5, wide, BRICK[2]); b.box(x, 3.5, z, 0.6, 0.18, wide + 0.1, EDGE); b.at(x - 0.22, 0.28, z, () => { b.box(0, 0, -0.02, px * 10.4, 2.98, 0.04, EDGE); picture(b, 0, 0.02, 0.02, px, ART[i % 4], { '#': c, o: CREAM }, -1, 0.06); }, -Math.PI / 2); b.light(x - 2, 3, z, 5.4, '#ffb868', 0.7); };
const line = (b: Builder, x: number, z0: number, z1: number, h: number, wash = false) => { for (const z of [z0, z1]) b.box(x, 0, z, 0.14, h + 0.2, 0.14, IRON); if (wash) lamps(b, x, h, z0, x, h, z1, 7, 0.3, ['#c8a8a0', TEAL, OCHRE, '#a85a68'], 0.4, true); else lamps(b, x, h, z0, x, h, z1, 9, 0.2, [HONEY, '#ff9a5e'], 0.7); };
const behind = (b: Builder, i: number, lay = 0) => {
  if (lay === 0) { flats(b, 13.6, -4.6, i, 6.4); flats(b, 14, -19, i + 1, 8.2); mural(b, 13, -11.8, 8.6, i, [TEAL, OCHRE, '#a85a68'][i % 3]); line(b, 10.6, -8, -15.6, 5); }
  if (lay === 1) { [6.4, 8.2, 5.4].forEach((h, k) => flats(b, 13.8, -3.3 - k * 5.8, i + k, h, 5.7)); tree(b, 13, -20.8, 1.6, LEAF); line(b, 10, -4, -14, 4.6, true); }
  if (lay === 2) { mural(b, 12.8, -7.6, 14.4, i, [OCHRE, '#a85a68', TEAL][i % 3], 0.44); flats(b, 14, -18.8, i + 2, 7.4); tree(b, 15.4, -5, 1.6, LEAF); tree(b, 15.2, -11.4, 1.8, LEAF); }
  blocks(b, i);
};
const verge = (b: Builder) => scatter(b, 9, 0.7, 2.4, (x, z, i) => (i % 3 ? tuft(b, x, z, 1.1, LEAF[1], LEAF[2]) : stone(b, x, z, 0.3, '#68635f', '#8c8a88')));
const bench = (b: Builder, x: number, z: number) => { b.box(x, 0.42, z, 0.6, 0.12, 2.2, crateColor); b.box(x + 0.32, 0.5, z, 0.1, 0.5, 2.2, crateColor); for (const s of [-1, 1]) b.box(x, 0, z + s * 0.9, 0.5, 0.44, 0.14, IRON); };
const parasol = (b: Builder, x: number, z: number, c: string) => { b.box(x, 0, z, 0.16, 2.6, 0.16, IRON); b.box(x, 0.7, z, 1.3, 0.1, 1.3, CREAM); b.box(x, 2.4, z, 2.2, 0.16, 2.2, c); b.box(x, 2.56, z, 1.2, 0.16, 1.2, CREAM); for (const s of [-1, 1]) b.box(x + s, 0, z, 0.5, 0.5, 0.5, RUST); b.glow(x + 0.3, 0.8, z + 0.3, 0.16, 0.22, 0.16, HONEY, 0.05); };
// The snack van, with a fish on its roof
const van = (b: Builder, x: number, z: number) => b.at(x, 0, z, () => {
  b.box(0, 0.4, 0, 4.4, 2.2, 1.9, OCHRE); b.box(0, 0.5, 0.02, 4.46, 0.5, 1.92, CREAM); b.box(0, 2.6, 0, 4.2, 0.2, 1.8, CREAM); b.box(-2.4, 0.4, 0, 0.7, 1.2, 1.8, OCHRE); b.box(-2.5, 1.6, 0, 0.4, 0.7, 1.7, DARK); b.glow(-2.72, 0.7, 0.6, 0.1, 0.26, 0.3, '#ffe0a8', 0.1); b.box(-2.78, 0.35, 0, 0.16, 0.2, 1.9, '#8c8a88');
  for (const s of [-1.6, 1.4]) { b.box(s, 0, 0.86, 0.9, 0.86, 0.3, '#292624'); b.box(s, 0.24, 1.02, 0.38, 0.38, 0.04, '#8c8a88'); } b.glow(0.3, 1.35, 0.94, 2.8, 0.95, 0.08, '#ffc478', 0.05); b.box(0.3, 1.2, 1.15, 3, 0.12, 0.5, '#8a5a48'); awning(b, 0.3, 2.4, 1.4, 3.2, 1, '#a85a50', CREAM);
  person(b, 'rat', '#e8dcc4', 'cook', 0.2, 1.75, 0, 1.15); steam(b, -1.2, 2.8, 0, '#8c847c', 1.1); for (let i = 0; i < 4; i++) b.box(-0.7 + i * 0.66, 1.32, 1.18, 0.24, 0.3 - (i % 2) * 0.1, 0.24, [CREAM, '#a85a50', TEAL, CREAM][i]); // cups and sauces
  for (const s of [-1, 1]) b.box(s, 2.8, 0, 0.12, 0.4, 0.12, IRON); b.box(0, 3.1, -0.06, 3.3, 1.7, 0.12, DARK); picture(b, 0, 3.2, 0.04, 0.22, ART[0], { '#': '#ff9a5a', o: CREAM }, 0.05, 0.08); b.light(0.3, 1.8, 2, 6, '#ffb868', 0.95);
}, -0.85, 1.15);
// A place to skate: a high curve you can roll up, a box with a rail, and a painted wall behind it all
const skate = (b: Builder) => {
  const n = 18, pale = '#8e8a84'; for (let i = 0; i < n; i++) { const t = (i + 1) / n, h = 0.08 + 2.54 * (1 - Math.sqrt(1 - t * t * 0.98)), x = 6.5 + i * 0.18; b.box(x, 0, -9, 0.19, h, 9, pale); for (const [z, c, w] of [[-11.6, OCHRE, 0.9], [-10.5, RUST, 0.9], [-9.4, TEAL, 0.9]] as const) b.box(x - 0.02, h - 0.3 < 0 ? 0 : h - 0.3, z, 0.19, Math.min(0.32, h + 0.02), w, c); } // painted stripes run up the curve
  b.box(10.3, 0, -9, 1.3, 2.62, 9, '#77736e'); b.box(9.66, 2.6, -9, 0.16, 0.12, 9.04, '#c0b8cc'); b.box(10.86, 3.5, -9, 0.1, 0.1, 9, IRON); for (let i = 0; i < 6; i++) b.box(10.86, 2.6, -9 + (i - 2.5) * 1.75, 0.1, 0.95, 0.1, IRON);
  person(b, 'hoodie', '#d8965c', 'dance', 4.4, -11.6, -0.6, 1.15); person(b, 'alleycat', '#c0ae90', 'camera', 3.9, -4, 2.3); b.box(5.4, 0, -18.4, 1.7, 0.6, 4, pale); b.box(5.4, 0.6, -18.4, 1.8, 0.08, 4.1, OCHRE); b.at(5.4, 0, -15.9, () => { for (let i = 0; i < 4; i++) b.box(0, 0, 0.6 - i * 0.3, 1.7, 0.12 + i * 0.15, 0.31, pale); }); for (const z of [-17, -19.8]) b.box(4.9, 0.66, z, 0.1, 0.5, 0.1, IRON); b.box(4.9, 1.14, -18.4, 0.12, 0.1, 3.4, '#c0b8cc');
  b.at(4.6, 0, -7.4, () => { b.box(0, 0.12, 0, 1.1, 0.1, 0.34, '#a85a50'); for (const s of [-1, 1]) b.box(s * 0.34, 0, 0, 0.14, 0.14, 0.4, CREAM); }, 0.5); // somebody forgot a board
  b.box(10.4, 0, -14, 0.2, 6.6, 0.2, IRON); b.box(10.1, 6.5, -14, 0.8, 0.24, 1.6, IRON); b.glow(9.8, 6.3, -14, 0.3, 0.36, 1.4, '#ffe8c0', 0.02); b.light(7.4, 3.4, -10, 8, '#ffd8a0', 0.8);
};
// A stage out of pallets, and boxes to sit on in front of it
const yardStage = (b: Builder, x: number, z: number) => {
  b.at(x, 0, z, () => {
    b.box(0, 0, 0, 4.4, 0.6, 2.8, crateColor); for (let i = 0; i < 5; i++) b.box((i - 2) * 0.88, 0.1, 1.42, 0.7, 0.34, 0.06, EDGE); b.box(0, 0.6, 0, 4.6, 0.1, 3, '#9a7870'); for (const s of [-1, 1]) { b.box(s * 2.1, 0.7, -1.2, 0.16, 3, 0.16, IRON); for (let k = 0; k < 2; k++) { b.box(s * 1.6, 0.7 + k, -0.6, 1 - k * 0.12, 0.96, 0.8, DARK); b.move('pump', s * 1.6, 1.1 + k, -0.2, () => b.box(s * 1.6, 0.8 + k, -0.18, 0.76 - k * 0.1, 0.62, 0.06, k ? '#7a94a0' : '#a88a78')); } }
    b.box(0, 3.6, -1.2, 4.6, 0.16, 0.2, IRON); b.box(0, 1, -1.26, 4, 2.6, 0.08, PLUM); picture(b, 0, 1.5, -1.18, 0.21, ART[1], { '#': OCHRE, o: PLUM }, -1, 0.06); for (let i = 0; i < 5; i++) { b.box((i - 2) * 0.95, 3.36, -1.05, 0.3, 0.26, 0.3, DARK); b.glow((i - 2) * 0.95, 3.26, -1, 0.24, 0.12, 0.24, i % 2 ? '#ff9a5e' : HONEY, 0.02 + i * 0.06); }
    b.box(0, 0.7, 0.7, 0.07, 1.2, 0.07, '#8c8a88'); b.box(0, 1.88, 0.74, 0.18, 0.2, 0.18, '#c0b8cc'); b.at(0, 0.7, 0, () => { person(b, 'hoodie', '#d8965c', 'horn', -0.1, 0.2, 0.1, 1.05); person(b, 'alleycat', '#98b080', 'drum', 0.95, -0.35, -0.2, 0.95); }); b.light(0, 2.6, 1.4, 6.4, '#ffb868', 1);
  }, -0.75, 1.25);
  for (const [cx, cz, c] of [[3.6, -7, crateColor], [5, -5.8, TEAL], [6.6, -5, crateColor], [4.4, -3.6, RUST], [6, -2.8, crateColor]] as const) crate(b, cx, cz, 0.7, 0, c, '#9a7870');
};
// The flea market: a shelf full of records, clothes on a rail, and televisions that still work
const flea = (b: Builder) => {
  b.at(6, 0, -6.4, () => { for (let i = 0; i < 3; i++) { b.box(0, i * 0.86, 0, 4, 0.12, 1.4, crateColor); for (const s of [-1.94, 0, 1.94]) b.box(s, i * 0.86, 0, 0.12, 0.86, 1.3, crateColor); for (let k = 0; k < 8; k++) if (k !== 3 + i) b.box(-1.6 + k * 0.46, i * 0.86 + 0.12, 0.2, 0.36, 0.44 + ((k + i) % 3) * 0.07, 0.6, [TEAL, OCHRE, RUST, PLUM, CREAM][(k * 2 + i) % 5]); } b.box(0, 0.1, -0.64, 4, 2.6, 0.08, EDGE); awning(b, 0, 2.62, 0.4, 4.4, 2.2, TEAL, CREAM); lantern(b, -1.8, 2.58, 1.2, 0.42, 0.05); lantern(b, 1.8, 2.58, 1.2, 0.42, 0.12); }, -0.85, 1.1);
  for (const z of [-11, -14.4]) { b.box(6.6, 0, z, 0.8, 0.1, 0.14, IRON); b.box(6.6, 0, z, 0.1, 1.9, 0.1, IRON); } b.box(6.6, 1.84, -12.7, 0.1, 0.1, 3.5, IRON); b.soft(() => { for (let i = 0; i < 6; i++) b.box(6.6, 0.7 + (i % 3) * 0.16, -11.4 - i * 0.52, 0.7, 1.16 - (i % 3) * 0.16, 0.3, ['#a85a68', TEAL, CREAM, PLUM, OCHRE, '#7a94a0'][i]); }, 0.2);
  couch(b, 5, -17.6); person(b, 'rat', '#c0ae90', 'keeper', 4.3, -8.6, -0.2); person(b, 'hoodie', '#94a8b0', 'read', 4.1, -14, -0.6); b.at(6, 0, -21.6, () => { [[-0.7, 0, 1], [0.5, 0, 1.2], [-0.1, 0.96, 0.9]].forEach(([tx, y, k], i) => { b.box(tx, y, 0, 1.1 * k, 0.98 * k, 0.8, [crateColor, IRON, RUST][i]); b.lights('blink', () => b.glow(tx - 0.12, y + 0.18 * k, 0.42, 0.66 * k, 0.6 * k, 0.06, ['#8fb0c0', '#c9a27a', '#9ab89a'][i], 0.05 + i * 0.1, 0.7)); b.box(tx + 0.4 * k, y + 0.5 * k, 0.42, 0.14, 0.14, 0.06, CREAM); }); }, -0.7);
};
// Behind the houses somebody grows vegetables, and the glass house stays warm all night
const glasshouse = (b: Builder, x: number, z: number) => {
  const w = 4, d = 6.4, F = '#9aa4a8', G = '#93a670'; b.box(x, 0, z, w + 0.2, 0.6, d + 0.2, BRICK[0]); b.glow(x, 0.6, z, w, 1.7, d, G, 0.03, 0.62);
  for (let i = 0; i < 6; i++) b.box(x - w / 2, 0.6, z + (i - 2.5) * (d / 5), 0.14, 1.7, 0.14, F); for (let i = 0; i < 4; i++) b.box(x + (i - 1.5) * (w / 3), 0.6, z + d / 2, 0.14, 1.7, 0.14, F); b.box(x, 2.3, z, w + 0.3, 0.14, d + 0.3, F);
  for (let i = 0; i < 5; i++) { b.glow(x, 2.44 + i * 0.3, z, w * (1 - i / 5), 0.31, d, i % 2 ? '#6f8462' : '#7a8f68', 0.03, 0.5); for (const s of [-1, 0, 1]) b.box(x, 2.44 + i * 0.3, z + s * (d / 2 - 0.02), w * (1 - i / 5) + 0.12, 0.31, 0.12, s ? F : F); } b.box(x, 3.94, z, 0.5, 0.14, d + 0.3, F);
  for (let i = 0; i < 9; i++) b.box(x - w / 2 - 0.02, 0.6, z - 2.8 + i * 0.68, 0.08, 0.4 + ((i * 5) % 4) * 0.22, 0.4, LEAF[i % 2]); for (let i = 0; i < 4; i++) b.box(x - 1.5 + i * 0.6, 0.6, z + d / 2 + 0.02, 0.4, 0.5 + ((i * 3) % 4) * 0.24, 0.08, LEAF[i % 2]); // what grows inside, dark in front of the light
  b.box(x + 1.1, 0, z + d / 2 + 0.06, 1.1, 2.1, 0.14, TEAL); b.glow(x + 1.1, 1, z + d / 2 + 0.12, 0.7, 0.9, 0.08, '#c8d4a0', 0.03, 0.7); for (const s of [-1, 1]) b.light(x - 3, 1.8, z + s * 2, 5, '#c8d890', 0.7); b.light(x, 1.8, z + d / 2 + 1.6, 4.6, '#c8d890', 0.7);
};
const garden = (b: Builder) => {
  glasshouse(b, 7.4, -7.4); [[4.4, -15], [7.2, -15], [4.4, -19.6], [7.2, -19.6]].forEach(([x, z], n) => { b.box(x, 0, z, 1.7, 0.46, 3.4, crateColor); b.box(x, 0.46, z, 1.5, 0.05, 3.2, '#363331'); for (let i = 0; i < 6; i++) { const px = x + (i % 2 ? 0.38 : -0.38), pz = z - 1.1 + (i >> 1) * 1.1; if (n === 0) { b.box(px, 0.5, pz, 0.6, 0.34, 0.6, LEAF[1]); b.box(px, 0.8, pz, 0.36, 0.14, 0.36, '#8aa878'); } else if (n === 1) { b.box(px, 0.5, pz, 0.1, 1.2, 0.1, BRICK[3]); b.box(px, 0.7, pz, 0.4, 0.8, 0.4, LEAF[1]); b.box(px - 0.2, 0.9 + (i % 3) * 0.16, pz + 0.1, 0.16, 0.18, 0.16, '#b8504a'); } else if (n === 2) { b.box(px, 0.5, pz, 0.5, 0.4, 0.5, '#c0784a'); b.box(px, 0.9, pz, 0.12, 0.14, 0.12, LEAF[2]); } else b.box(px, 0.5, pz, 0.4, 0.5, 0.7, LEAF[1 + (i % 2)]); } });
  b.at(9.8, 0, -17.2, () => { b.box(0, 0, 0, 0.14, 2.4, 0.14, crateColor); b.box(0, 1.6, 0, 2, 0.12, 0.12, crateColor); b.box(0, 1, 0, 0.8, 0.9, 0.4, TEAL); b.box(0, 1.95, 0, 0.6, 0.56, 0.5, OCHRE); b.box(0, 2.46, 0, 1.1, 0.1, 0.9, crateColor); b.box(0, 2.54, 0, 0.6, 0.34, 0.5, crateColor); for (const s of [-1, 1]) b.box(s * 0.14, 2.2, 0.26, 0.1, 0.12, 0.04, DARK); }, -0.7); // it scares nobody
  fence(b, 3, -22.6, -13.4, crateColor, 0.7); bench(b, 3.9, -11.4); person(b, 'hoodie', '#98b080', 'carry', 5.8, -13, -0.3); person(b, 'rat', '#d8965c', 'sweep', 5.8, -17.4, -0.4);
};
// Brick houses wall to wall, with a shop in each: bread, records, washing, flowers
const shops = (b: Builder) => {
  verge(b); blocks(b, 0);
  [6.8, 8.6, 6, 7.8].forEach((h, k) => { const z = -3.05 - k * 5.95; house(b, 10, z, { w: 5, d: 5.8, h, wall: WALLS[k], trim: EDGE, roof: '#423e3c', tip: '#514d4a', top: 'flat', shop: true, glass: ['#ffb45e', '#ffcf8a', '#e8905a'], lit: 0.66, size: 1.15 }); if (k % 3 === 0) bricks(b, 10, z, 5, h, 5.8); shopfront(b, 7.5, z, 5.2, ['#4f4b47', '#3f4a5e', '#4a5a5a', '#5e4a42'][k], ['#ffb860', '#ffcf8a', '#c8e0e0', '#ffc478'][k], [RUST, PLUM, TEAL, OCHRE][k], CREAM, 0.04 + k * 0.08); });
  for (let k = 0; k < 3; k++) { b.box(6.4, 0, -13.6 - k * 0.9, 0.5, 0.6, 0.7, crateColor); b.box(6.4, 0.6, -13.6 - k * 0.9, 0.44, 0.24, 0.6, [RUST, OCHRE, LEAF[2]][k]); } for (let k = 0; k < 3; k++) bush(b, 6.2, -19.6 - k * 1.1, 0.5, LEAF[1], LEAF[2], ['#c9686a', HONEY, '#998f86'][k]); lamppost(b, 2.9, -6, 0.1); lamppost(b, 2.9, -18, 0.16); bench(b, 4, -12); hanging(b, 6.82, 3.9, -5.9, DARK, ['.#..#.', '#.##.#', '.####.', '.####.', '..##..'], { '#': '#ffb868' }); hanging(b, 6.82, 3.9, -17.8, TEAL, ['.###.', '#...#', '#.#.#', '#...#', '.###.'], { '#': CREAM }); person(b, 'alleycat', '#d8965c', 'sweep', 5.6, -9, -0.6); person(b, 'hoodie', '#94a8b0', 'guitar', 5, -15.6, -0.4); grate(b, 4.6, -20.6, '#8c8078');
};
// The court behind its high fence, with two hoops, lines on the ground and big lights
const court = (b: Builder) => {
  verge(b); blocks(b, 1); b.box(7.9, 0, -12, 7, 0.05, 20, '#7a4f4e'); for (const x of [4.6, 11.2]) b.box(x, 0.04, -12, 0.14, 0.04, 19.6, CREAM); for (const z of [-2.3, -12, -21.7]) b.box(7.9, 0.04, z, 6.6, 0.04, 0.14, CREAM); for (const z of [-4, -20]) { b.box(7.9, 0.04, z, 2.6, 0.03, 3.4, '#95625a'); }
  for (const s of [-1, 1]) b.at(7.9, 0, -12 + s * 9.4, () => hoop(b, 0, 0), (s * Math.PI) / 2); for (let i = 0; i <= 10; i++) { const z = -2 - i * 2; b.box(12.2, 0, z, 0.14, 3.8, 0.14, IRON); if (Math.abs(i - 5) > 1) b.box(3.9, 0, z, 0.12, 2, 0.12, IRON); } for (const y of [0.9, 1.9, 2.8, 3.7]) b.box(12.2, y, -12, 0.06, 0.07, 20, IRON); for (const y of [1, 1.94]) for (const s of [-1, 1]) b.box(3.9, y, -12 + s * 7, 0.06, 0.07, 6.2, IRON);
  for (const z of [-7, -17]) { b.box(12.6, 0, z, 0.24, 6.4, 0.24, IRON); b.box(12.3, 6.2, z, 0.8, 0.24, 1.7, IRON); b.glow(11.95, 6, z, 0.3, 0.4, 1.5, '#ffe8c0', 0.02); b.light(9, 3.2, z, 8, '#ffd8a0', 0.8); } b.hop(() => b.box(6.6, 0.06, -9.4, 0.5, 0.5, 0.5, '#d07a45'), 1.6, 0); person(b, 'hoodie', '#d8965c', 'dance', 6, -8, -0.5, 1.2); person(b, 'alleycat', '#94a8b0', 'keeper', 7.6, -14.6, -0.4, 1.2); for (let i = 0; i < 3; i++) b.box(13.2 + i * 0.6, 0, -12, 0.6, 0.4 + i * 0.42, 6.4, [OCHRE, crateColor, OCHRE][i]); mural(b, 15.4, -12, 7.6, 2, HONEY); flats(b, 17, -4.4, 2, 7.6); flats(b, 17.2, -19.6, 3, 6.2);
};
// A row of garages, all the same, but every door has its own color
const lockups = (b: Builder) => {
  verge(b); blocks(b, 2); b.box(10, 0, -12, 5, 3.4, 22, BRICK[1]); b.box(10, 3.4, -12, 5.4, 0.36, 22.4, '#423e3c'); bricks(b, 10, -12, 5, 3.4, 22);
  for (let k = 0; k < 5; k++) { const z = -3.4 - k * 4.3; b.box(7.46, 0, z, 0.16, 2.9, 3.5, EDGE); if (k === 2) { b.glow(7.4, 0.1, z, 0.1, 2.5, 3.1, '#ffc478', 0.03, 0.75); b.box(7.36, 2.2, z, 0.2, 0.5, 3.1, TEAL); b.box(7.1, 0, z + 0.8, 0.8, 1.2, 1, DARK); b.box(6.68, 0.14, z + 0.8, 0.06, 0.8, 0.8, '#a88a78'); b.box(7, 0, z - 0.7, 0.7, 0.8, 0.9, '#a84a50'); b.light(6.2, 1.6, z, 6, '#ffb868', 0.95); } else { for (let r = 0; r < 6; r++) b.box(7.38, 0.06 + r * 0.44, z, 0.12, 0.4, 3.1, [RUST, TEAL, '', OCHRE, PLUM][k], r % 2 ? 0.92 : 1.05); if (k % 3 === 1) b.at(7.3, 0.7, z, () => picture(b, 0, 0, 0, 0.24, ART[k % 4], { '#': CREAM, o: DARK }, -1, 0.05), -Math.PI / 2); } b.box(7.3, 3, z, 0.4, 0.14, 0.5, IRON); b.glow(7.16, 2.9, z, 0.2, 0.12, 0.4, '#ffd890', 0.1 + k * 0.1); }
  for (let i = 0; i < 3; i++) b.box(6.4, i * 0.3, -21.8, 0.9, 0.28, 0.9, i % 2 ? '#34312f' : '#2b2927'); bins(b, 5.8, -16.4); grate(b, 4.8, -5.4, '#8c8078'); person(b, 'rat', '#d8965c', 'smith', 5.6, -11, -0.6, 1.2); person(b, 'alleycat', '#c0ae90', 'juggle', 4.4, -13.8, -0.3); lamppost(b, 2.9, -8, 0.1); lamppost(b, 2.9, -19, 0.2); flats(b, 17.4, -6, 3, 8);
};
// The diner: an old railway car with a sign on its roof, and tables outside
const diner = (b: Builder) => {
  verge(b); blocks(b, 0); const z = -10.4; b.box(9, 0, z, 4, 0.5, 14, '#5a5653'); b.box(9, 0.5, z, 4.2, 3, 14.2, CREAM); b.box(9, 0.9, z, 4.34, 0.5, 14.34, '#a84a50'); b.box(9, 3.1, z, 4.34, 0.24, 14.34, TEAL); b.box(9, 3.5, z, 3.4, 0.34, 13.4, '#8c8a88'); b.box(9, 3.84, z, 2, 0.2, 12, '#a09b97');
  for (let i = 0; i < 7; i++) if (i !== 3) { b.box(6.84, 1.55, z + 5.7 - i * 1.9, 0.12, 1.4, 1.6, '#8c8a88'); b.glow(6.78, 1.66, z + 5.7 - i * 1.9, 0.1, 1.18, 1.38, '#ffcf8a', 0.02 + i * 0.03, 0.9); } b.box(6.8, 0.5, z, 0.16, 2.5, 1.3, TEAL); b.glow(6.72, 1.6, z, 0.1, 1, 0.8, '#ffe0a8', 0.02); for (let i = 0; i < 3; i++) b.box(6.4 - i * 0.4, 0, z, 0.44, 0.5 - i * 0.16, 1.7, '#8c8a88'); for (const s of [-1, 1]) b.light(5.6, 2, z + s * 4, 6, '#ffc478', 0.9);
  for (const s of [-1.6, 1.6]) b.box(8, 3.9, z + s, 0.16, 0.9, 0.16, IRON); b.at(8, 4.7, z, () => { b.box(0, 0, -0.12, 4.6, 2.3, 0.16, DARK); picture(b, 0, 0.12, 0, 0.29, ART[3], { '#': '#ff9a5a', o: HONEY }, 0.03, 0.12); }, -Math.PI / 2 + 0.5); b.light(7, 5, z + 1, 5, '#ff9a5a', 0.6);
  for (const at of [-19.4, -22]) parasol(b, 6.4, at, at < -20 ? TEAL : '#a84a50'); person(b, 'alleycat', '#e8dcc4', 'carry', 4.6, -14, -0.4); person(b, 'rat', '#94a8b0', 'read', 5, -18, 0.4); steam(b, 9, 4.04, -14, '#8c847c', 1.6); lamppost(b, 2.9, -16, 0.1); flats(b, 17, -6, 0, 7); flats(b, 17.2, -19, 2, 8.6);
};

export const street: Place = {
  id: 'street',
  sky(p) { // the light of the city hangs in the smoke
    p.bands(['#0b0c10', '#101115', '#16161a', '#1d1c1f', '#262324', '#302a28', '#3e322b', '#583f2e', '#855632', '#bc7c3c']);
    p.stars(70, 80, '#5a5650', '#e8dcc4', 31);
    p.disc('#f4dca0', 150, 96, 9); p.disc('#dcb474', 150, 96, 9, 3); for (const [x, y, w, h] of [[-5, -3, 3, 3], [2, -5, 3, 2], [1, 3, 5, 2]]) p.r('#c89c5e', 150 + x, 96 + y, w, h);
    for (const [x, y, w] of [[60, 92, 50], [180, 88, 40], [230, 95, 60], [20, 99, 40]]) p.cloud('#6c4a34', x, y, w, 1);
    p.ridge('#4a3a30', 115, 7, 4); p.ridge('#362c28', 119, 6, 6);
  },
  clouds: ['#3e332c', '#80583a'],
  glow: 1.45, haze: '#4c3c32', above: '#84868e', below: '#4c3a30', sun: '#ffb45c', from: [-0.45, 0.75, 0.5], floor: '#2a2829', lamp: '#ff9e38',
  ground(u, v) {
    const n = cloudy(u, v, 4, 11), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)), a = u % 1.6, c = v % 1.6;
    if (u < 3.2) return a < 0.14 || c < 0.14 ? '#46423e' : fine > 0.93 ? '#827c74' : n > 0.6 ? '#6c675f' : '#625d56';
    if (u < 3.5) return '#8a847a';
    if (u < 9.6) { const court = Math.abs(((v + 6) % 24) - 12) < 0.1 || Math.abs(u - 8.6) < 0.09; return court ? '#a89878' : fine > 0.87 ? '#525150' : n > 0.6 ? '#3f3e3f' : '#363637'; }
    return fine > 0.8 ? '#5c6a50' : n > 0.5 ? '#4a5446' : '#4c4842';
  },
  wet(u, v) { return u > 3.6 && u < 9.4 && cloudy(u, v, 3.4, 8) > 0.72 ? 0.7 : 0; },
  path(u, v) { const row = Math.floor(v / 0.48), x = (u + (row % 2) * 0.5) % 1, y = v % 0.48, k = hash(Math.floor((u + (row % 2) * 0.5)), row); return x < 0.12 || y < 0.12 ? '#3c2e28' : k > 0.7 ? '#8a5040' : k > 0.35 ? '#7c4636' : '#6e3c30'; },
  surface: 6,
  curb(b) { b.box(0.18, 0, -12, 0.36, 0.22, 24, '#78736f'); for (let i = 0; i < 8; i++) b.box(0.18, 0.22, -i * 3 - 1.5, 0.37, 0.03, 1.5, OCHRE); for (let i = 0; i < 4; i++) { b.box(0.62, 0, -i * 6 - 5, 0.3, 0.7, 0.3, '#a85a50'); b.box(0.62, 0.7, -i * 6 - 5, 0.4, 0.14, 0.4, '#c07a60'); } },
  stretches: [
    (b) => { edge(b); behind(b, 0); garage(b, 5.8, -6.4, 0); lamppost(b, 2.9, -12.4, 0.1); couch(b, 5, -15.6); barrel(b, 7.4, -13.8, 0.7, IRON, '#6a7088'); bins(b, 6.4, -21); },
    (b) => { edge(b); behind(b, 1, 1); van(b, 5.8, -6.2); parasol(b, 4.8, -13, '#a84a50'); parasol(b, 7.8, -15.4, TEAL); parasol(b, 4.8, -18, OCHRE); line(b, 6.4, -11, -20.4, 3.9); lamppost(b, 2.9, -21.4, 0.15); },
    (b) => { verge(b); behind(b, 2, 2); skate(b); lamppost(b, 2.9, -14, 0.1); },
    (b) => { edge(b); behind(b, 3); yardStage(b, 6.2, -12); lamppost(b, 2.9, -18.4, 0.1); bench(b, 5.4, -20.6); },
    (b) => { edge(b); behind(b, 4, 1); flea(b); lamppost(b, 2.9, -10, 0.1); },
    (b) => { verge(b); behind(b, 6, 2); garden(b); lamppost(b, 2.9, -12.6, 0.12); },
    shops, court, lockups, diner
  ],
  skyline(b) {
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (10 + n * 4.4 + b.random() * 1.6), h = 8 + b.random() * 11, z = -86 - b.random() * 12; tower(b, x, z, 4 + b.random() * 1.8, h, 4, ['#504c48', '#64484e', '#4c4743'][i % 3], EDGE, ['#ffb45e', '#ffcf8a', '#e8905a'], 0.42, 1.5); if (i % 4 === 0) { for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) b.box(x + dx, h - 0.2, z + dz, 0.2, 1.4, 0.2, IRON); b.box(x, h + 1.1, z, 2.1, 0.2, 2.1, IRON); b.box(x, h + 1.3, z, 1.8, 2, 1.8, RUST); b.box(x, h + 3.3, z, 1.3, 0.5, 1.3, EDGE); } }
    for (let i = 0; i < 15; i++) b.box((i - 7) * 13, 0, -78, 0.4, 8, 0.4, EDGE); for (const y of [7, 7.6]) b.box(0, y, -78, 190, 0.1, 0.1, EDGE);
  },
  actors: [
    { build(b) { for (const [x, z] of [[-3.4, 2], [3.4, 2], [-3.4, -2], [3.4, -2]]) b.box(x, 0, z, 0.7, 10, 0.7, IRON); for (const y of [3, 6.4]) { b.box(0, y, 2, 7, 0.4, 0.4, IRON); } b.box(0, 9.8, 0, 9.4, 0.6, 6.6, IRON); b.box(0, 10.4, 0, 8.4, 5.6, 6, RUST); b.box(0, 10.4, 0.2, 7, 5.6, 6.6, '#a86a4e'); for (const y of [11.4, 14.4]) b.box(0, y, 0.2, 8.7, 0.4, 6.8, EDGE); b.box(0, 16, 0, 8.8, 0.5, 6.8, EDGE); picture(b, 0, 11.9, 3.62, 0.5, ['.##..#', '#######', '#.####', '.##..#'], { '#': CREAM }, 0.2, 0.1); }, move(o, s) { perch(o, s, -9, -6, 0.78, -77); } },
    { // the cat sits up there and minds its own business
      build(b) { const C = '#2b2a30', D = '#393840'; b.box(0, 0, 0, 5.4, 4.6, 3.8, C); b.box(0, 0, 0.6, 6, 1.6, 4, C); b.box(0, 4.2, 0.5, 4.8, 3.8, 3.6, C); for (const s of [-1, 1]) { b.box(s * 1.7, 7.8, 0.4, 1.3, 1.1, 0.9, C); b.box(s * 1.9, 8.8, 0.4, 0.7, 0.7, 0.8, C); b.box(s * 1.7, 7.9, 0.9, 0.7, 0.8, 0.1, '#69635e'); b.box(s * 1.5, 0, 2.4, 1.3, 1, 1.4, D); b.box(s * 1.05, 5.9, 2.34, 1.1, 0.24, 0.1, '#15141a'); b.box(s * 2.7, 5, 2.2, 1.6, 0.14, 0.1, '#6c6a72'); } b.box(0, 5.1, 2.34, 0.6, 0.4, 0.2, '#a86a78'); },
      move(o, s) { perch(o, s, -9, 6.8, 0.78, -77); o.rotation.z = s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.08 * s.party; }
    },
    { build(b) { for (const s of [-1, 1]) { b.glow(s * 1.05, 5.6, 2.42, 1.2, 1, 0.12, '#ffd060', 0); b.box(s * 1.05, 5.6, 2.52, 0.34, 1, 0.1, '#15141a'); } }, move(o, s) { perch(o, s, -9, 6.8, 0.78, -77); o.rotation.z = s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.08 * s.party; o.visible = s.party > 0.3; } },
    { build(b) { for (let i = 0; i < 9; i++) b.box(Math.sin(i * 0.45) * 1.4, -i * 0.95, 0, 0.95, 1.05, 0.95, i > 6 ? '#4a4952' : '#2b2a30'); }, move(o, s) { perch(o, s, -6, 7.6, 0.78, -74.4); o.rotation.z = s.calm ? 0.1 : Math.sin(s.beat * Math.PI / 2) * (0.1 + 0.34 * s.party); } }, // its tail keeps time
    { // and in a chorus one paw holds up a paper lantern it found
      build(b) { for (let i = 0; i < 5; i++) b.box(0, i * 0.9, 0, 1.2, 1, 1.2, i > 3 ? '#4a4952' : '#2b2a30'); b.box(0, 4.8, 0.2, 0.16, 1, 0.16, '#6c6a72'); b.glow(0, 5.7, 0.2, 2.1, 2.1, 1.6, AMBER, 0); b.box(0, 7.8, 0.2, 1.4, 0.3, 1.2, '#45474d'); b.box(0, 5.4, 0.2, 1.4, 0.3, 1.2, '#45474d'); },
      move(o, s) { const up = s.party; perch(o, s, -12, 7.2 + up * 1.4, 0.8 * Math.max(0.01, up), -75); o.rotation.z = 0.3 + (s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.2 * up); o.visible = up > 0.03; } }
  ],
  folk: ['alleycat', 'rat', 'hoodie'], tints: ['#c0ae90', '#94a8b0', '#d8965c', '#98b080'],
  air: { kind: 'fall', colors: ['#d09a60', '#b87850'], count: 60, size: 0.09 }, flyers: '#4f4a47',
  boards: ['#46403a', '#7a563e', '#ffb050'],
  stage(b) {
    for (let k = 0; k < 11; k++) for (let i = 0; i < 14; i++) b.box((i - 6.5) * 2 + (k % 2) * 0.6, k * 1.05, -4.7, 1.92, 0.97, 0.3, BRICK[Math.floor(hash(i, k) * 4)]);
    picture(b, -7.6, 4.6, -4.4, 0.62, ART[1], { '#': TEAL, o: CREAM }, -1, 0.1); picture(b, 7.8, 5, -4.4, 0.62, ART[2], { '#': OCHRE }, -1, 0.1);
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { for (const x of [11.6, 14]) b.box(s * x, i * 1.4, -2, 0.2, 1.4, 0.2, '#74767c'); b.box(s * 12.8, i * 1.4 + 1.2, -2, 2.6, 0.14, 0.14, '#74767c'); if (i % 2) b.box(s * 12.8, i * 1.4, -2, 2.6, 0.12, 1.6, crateColor); } for (let k = 0; k < 3; k++) for (let i = 0; i < 2; i++) { const x = s * (5.6 + i * 1.9), y = k * 1.6; b.box(x, y, -3.4, 1.8, 1.54, 1.2, DARK); b.box(x, y + 0.14, -2.78, 1.5, 0.96, 0.08, '#a88a78'); b.box(x, y + 1.2, -2.78, 1.5, 0.2, 0.08, '#8c8a88'); b.glow(x + 0.6, y + 1.22, -2.72, 0.16, 0.16, 0.06, '#ff8a5a', 0.1 * k); } }
    b.box(0, 12.6, -2, 29, 0.24, 0.24, '#74767c'); b.box(0, 11.4, -2, 29, 0.2, 0.2, '#74767c'); for (let i = 0; i < 9; i++) { b.box((i - 4) * 3, 10.5, -1.9, 0.9, 1, 0.9, IRON); b.glow((i - 4) * 3, 10.4, -1.8, 0.7, 0.2, 0.7, AMBER, i * 0.09); } lamps(b, -13, 11.4, -1.6, 13, 11.4, -1.6, 26, 0.2, [HONEY, '#ff9a5e'], 2.4);
  }
};
