// The square in front of the singer's stage: barriers with little flags along the road, strings of lights over the crowd,
// a big picture in the paving, and one thing that belongs to the place. Everything keeps clear of the road and of the words on the left.
import type { Builder } from './build';
import { lamps } from './kit';
import type { PlaceId } from './place';

interface Look { post: string; cap: string; rope: string; flags: [string, string, string]; lamp: string; tile: string; frame: string; ink: Record<string, string>; art: string[]; extra(b: Builder): void }

const LOOKS: Record<PlaceId, Look> = {
  market: { post: '#6e4c34', cap: '#96683e', rope: '#c7a0a8', flags: ['#a34f62', '#cdb99d', '#4b7466'], lamp: '#ffb14d', tile: '#33405f', frame: '#5c6a8c', ink: { '#': '#a8745c', o: '#c99a62' },
    art: ['...###...', '..#####..', '.##ooo##.', '.#ooooo#.', '.#ooooo#.', '.##ooo##.', '..#####..', '....#....', '...###...'], // a paper lantern
    extra(b) { b.box(0, 0, 0, 2.2, 1, 1.4, '#464a53'); b.box(0, 1, 0, 2.4, 0.14, 1.6, '#cdb99d'); for (let i = 0; i < 3; i++) b.glow(-0.7 + i * 0.7, 1.14, 0, 0.42, 0.5, 0.42, i % 2 ? '#ffcf7a' : '#f5813f', i * 0.1); b.light(0, 1.8, 0.4, 3.6, '#ffb14d', 0.7); } },
  forest: { post: '#5c5040', cap: '#4f8060', rope: '#58906a', flags: ['#8fe0c0', '#c9a0cf', '#e6b48a'], lamp: '#8fe0c0', tile: '#3f5a4c', frame: '#5f7a5c', ink: { '#': '#a8644c', o: '#d8b890' },
    art: ['...###...', '.##o####.', '####oo###', '#oo###o##', '#########', '...ooo...', '...ooo...', '..ooooo..'],
    extra(b) { b.box(0, 0, 0, 0.7, 1.3, 0.7, '#cbbca4'); b.box(0, 1.2, 0, 2.2, 0.4, 2, '#a3573f'); b.box(0, 1.6, 0, 1.5, 0.35, 1.4, '#bf7350'); b.box(0.5, 1.4, 0.95, 0.4, 0.24, 0.2, '#e6b48a'); for (const [x, z, h] of [[-1.1, 0.4, 0.5], [1, 0.7, 0.7], [0.5, 1.1, 0.35]]) { b.box(x, 0, z, 0.16, h, 0.16, '#cbbca4'); b.glow(x, h, z, 0.5, 0.22, 0.5, '#8fe0c0', 0.1); } b.light(0.4, 0.8, 1, 3.4, '#8fe0c0', 0.6); } },
  neon: { post: '#34486a', cap: '#6a84a8', rope: '#6c749a', flags: ['#4fa8b0', '#c0628e', '#8f78c8'], lamp: '#8fd0d8', tile: '#223a58', frame: '#46648a', ink: { '#': '#4c8c98', o: '#9a5c88' },
    art: ['....###..', '...##.##.', '...#...#.', '...#..##.', '...#.....', '.###.....', '####.oo..', '####oooo.', '.##..oo..'], // a note
    extra(b) { b.box(0, 0, 0, 1.7, 2.7, 1.2, '#30365a'); for (const [y, s] of [[0.3, 1], [1.5, 0.8]]) { b.box(0, y, 0.62, 1.2 * s, 1 * s, 0.06, '#1c2038'); b.glow(0, y + 0.3, 0.66, 0.4 * s, 0.4 * s, 0.06, '#c0628e', 0.2); } b.glow(0, 2.6, 0.62, 1.5, 0.08, 0.06, '#8fd0d8', 0.05); b.light(0, 1.6, 1.2, 3.4, '#8fd0d8', 0.6); } },
  toys: { post: '#b07c46', cap: '#c04a40', rope: '#ddc6a0', flags: ['#5277a8', '#d0a25a', '#5c9470'], lamp: '#ffcf7a', tile: '#34587e', frame: '#c8944a', ink: { '#': '#a85468', o: '#c98a80' },
    art: ['.##...##.', '#oo#.####', '#o#######', '#########', '.#######.', '..#####..', '...###...', '....#....'], // a heart
    extra(b) { const cube = (x: number, y: number, s: number, c: string, d: string) => { b.box(x, y, 0, s, s, s, c); b.box(x, y + s * 0.2, s / 2, s * 0.6, s * 0.6, 0.06, d); }; cube(-0.6, 0, 1.2, '#5277a8', '#ddc6a0'); cube(0.65, 0, 1.1, '#b8566a', '#ddc6a0'); cube(0, 1.2, 1, '#d0a25a', '#7e64a8'); b.glow(0, 2.2, 0, 0.5, 0.5, 0.5, '#ffcf7a', 0.1); b.light(0, 2.4, 0.6, 3.6, '#ffcf7a', 0.6); } },
  castle: { post: '#37424f', cap: '#d0a050', rope: '#5e636e', flags: ['#8f3f52', '#d0a050', '#4e535d'], lamp: '#ff8a3f', tile: '#3a4656', frame: '#66758a', ink: { '#': '#a8523c', o: '#d08a4c' },
    art: ['....#....', '...##....', '..###..#.', '..####.##', '.##o#####', '.#ooo##o#', '##ooooooo', '.#oooooo.', '..#####..'], // a flame
    extra(b) { b.box(0, 0, 0, 1.4, 0.3, 1.4, '#4e535d'); b.box(0, 0.3, 0, 0.6, 1, 0.6, '#3f444c'); b.box(0, 1.3, 0, 1.6, 0.34, 1.6, '#34373d'); b.glow(0, 1.5, 0, 1.1, 0.4, 1.1, '#ff8a3f', 0); b.glow(0.1, 1.9, 0, 0.6, 0.45, 0.6, '#ffb858', 0.1); b.light(0, 2.2, 0.3, 4.2, '#ff8a3f', 0.9); } },
  sky: { post: '#9c7650', cap: '#ecdcc0', rope: '#dcc4b8', flags: ['#c0748c', '#d8ac68', '#6488b8'], lamp: '#ffcf7a', tile: '#5a80a8', frame: '#c8ac84', ink: { '#': '#b08a60', o: '#6a80a8' },
    art: ['....#....', '....#....', '..o.#.o..', '...###...', '#########', '...###...', '..o.#.o..', '....#....', '....#....'], // a compass star
    extra(b) { for (let i = 0; i < 7; i++) { const w = [0.8, 1.4, 1.8, 1.9, 1.8, 1.3, 0.8][i]; b.box(0, 1.9 + i * 0.32, 0, w, 0.34, w, i % 2 ? '#dcc4b8' : '#c0748c'); } b.box(0, 0.5, 0, 0.8, 0.6, 0.8, '#a07f78'); for (const x of [-0.34, 0.34]) b.box(x, 1.1, 0, 0.06, 0.9, 0.06, '#494d56'); b.box(0, 0, 0, 0.1, 0.5, 0.1, '#494d56'); b.glow(0, 1.5, 0, 0.3, 0.3, 0.3, '#ffcf7a', 0.05); b.light(0, 1.2, 0.8, 3.6, '#ffcf7a', 0.6); } },
  street: { post: '#45474d', cap: '#c08f4c', rope: '#c08f4c', flags: ['#4c8288', '#9a5c44', '#c08f4c'], lamp: '#ffb868', tile: '#44403c', frame: '#8a6a4c', ink: { '#': '#4f858a', o: '#7aa8a4' },
    art: ['.oo...oo.', '.oo...oo.', 'oo.....oo', 'oo.###.oo', '..#####..', '.#######.', '.#######.', '..##.##..'], // a paw
    extra(b) { for (const [y, c] of [[0, '#272a31'], [1.35, '#383c44']] as const) { b.box(0, y, 0, 2, 1.3, 1.1, c); b.box(0, y + 0.12, 0.56, 1.6, 0.8, 0.06, '#a88a78'); b.box(0, y + 1, 0.56, 1.6, 0.16, 0.06, '#81848c'); b.glow(0.6, y + 1.02, 0.6, 0.16, 0.12, 0.06, '#ff8a5a', 0.1); } b.box(0.2, 2.65, 0, 1, 0.5, 0.7, '#c08f4c'); b.light(0, 1.4, 1, 3.2, '#ffb868', 0.5); } }
};
// The color of the light that wanders over the paving
export const SPOT = (id: PlaceId) => LOOKS[id].lamp;
// The colors of its bunting
export const FLAGS = (id: PlaceId) => LOOKS[id];

export function square(b: Builder, id: PlaceId) {
  const k = LOOKS[id];
  for (const s of [-1, 1]) {
    // Barriers between the crowd and the road
    for (let i = 0; i < 10; i++) {
      const x = s * 3.5, z = -4.4 - i * 2.6;
      b.box(x, 0, z, 0.24, 0.9, 0.24, k.post); b.box(x, 0.9, z, 0.34, 0.12, 0.34, k.cap); b.box(x, 0, z, 0.46, 0.1, 0.46, k.post);
      if (i % 3 === 0) { b.glow(x, 1.02, z, 0.26, 0.26, 0.26, k.lamp, 0.05 + i * 0.04); b.light(x, 1.2, z, 2.6, k.lamp, 0.7); }
      if (i === 9) break;
      for (const y of [0.3, 0.72]) b.box(x, y, z - 1.3, 0.09, 0.08, 2.4, k.rope);
      b.soft(() => { for (let f = 0; f < 3; f++) b.box(x, 0.42, z - 0.65 - f * 0.65, 0.05, 0.3, 0.34, k.flags[(i + f) % 3]); }, 0.25);
    }
    // Light strings on high posts, behind the first rows
    for (let i = 0; i < 3; i++) {
      const x = s * 11.4, z = -10 - i * 9; b.box(x, 0, z, 0.26, 5, 0.26, k.post); b.box(x, 5, z, 0.5, 0.2, 0.5, k.cap);
      if (i) { lamps(b, x, 4.9, z + 9, x, 4.9, z, 12, 0.1, [k.lamp, k.flags[1]], 1); lamps(b, x, 4.3, z + 9, x, 4.3, z, 14, 0, k.flags, 1, true); }
    }
    // A picture in the paving, seen from the front
    const px = 0.42, w = k.art[0].length * px, h = k.art.length * px;
    b.at(s * 5.7, 0, -1.4, () => {
      b.box(0, 0, 0, w + 0.9, 0.03, h + 0.9, k.frame); b.box(0, 0.01, 0, w + 0.5, 0.03, h + 0.5, k.tile);
      k.art.forEach((row, r) => [...row].forEach((c, i) => { if (k.ink[c]) b.box((i - row.length / 2 + 0.5) * px, 0.03, (r - k.art.length / 2 + 0.5) * px, px * 0.94, 0.02, px * 0.94, k.ink[c]); }));
    });
  }
  b.at(9.4, 0, -7, () => k.extra(b), -0.5, 1); // on the right there are no words in the way
  b.at(-10.2, 0, -15, () => k.extra(b), 0.5, 1.2);
}
