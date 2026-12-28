// Things that more than one place uses: lanterns, trees, houses, fences. x is away from the road, +z looks towards you.
import type { Builder } from './build';

type B = Builder;
export const AMBER = '#ffb14d', PEACH = '#f5813f', HONEY = '#ffcf7a', DARK = '#2c2830', WOOD = '#6a4836', BEAM = '#8c6446', CREAM = '#cdb99d';

// A paper lantern hanging from height y. Brightest in the middle, where the candle is
export function lantern(b: B, x: number, y: number, z: number, s = 0.42, when = 0.2, color = AMBER, rim = PEACH, reach = 4.6) {
  b.move('swing', x, y + 0.18, z, () => { b.box(x, y - 0.12, z, 0.05, 0.3, 0.05, DARK); b.box(x, y - 0.12, z, s * 0.7, 0.1, s * 0.7, DARK); b.box(x, y - s - 0.2, z, s * 0.7, 0.08, s * 0.7, DARK);
  b.glow(x, y - s - 0.12, z, s * 0.86, s * 0.24, s * 0.86, rim, when); b.glow(x, y - s * 0.76 - 0.12, z, s, s * 0.52, s, color, when); b.glow(x, y - s * 0.26 - 0.12, z, s * 0.86, s * 0.26, s * 0.86, rim, when); });
  if (reach) b.light(x, y - s * 0.6, z + 0.2, reach, color, 0.62);
}
// A lamp on a post, with its arm over the path
export function post(b: B, x: number, z: number, h = 3, when = 0.15, color = AMBER, metal = '#474a58') {
  b.box(x, 0, z, 0.42, 0.22, 0.42, metal); b.box(x, 0.2, z, 0.14, h, 0.14, metal); b.box(x - 0.32, h + 0.12, z, 0.8, 0.1, 0.12, metal); b.box(x - 0.14, h - 0.3, z, 0.3, 0.08, 0.08, metal);
  lantern(b, x - 0.62, h + 0.1, z, 0.44, when, color);
}
export function crate(b: B, x: number, z: number, s = 0.7, y = 0, c = WOOD, trim = BEAM) { b.box(x, y, z, s, s, s, c); b.box(x, y + s * 0.4, z, s * 1.06, s * 0.16, s * 1.06, trim); b.box(x, y + s * 0.86, z, s * 1.06, s * 0.14, s * 1.06, trim); }
export function barrel(b: B, x: number, z: number, s = 0.7, c = WOOD, band = '#454854') { b.box(x, 0, z, s * 0.8, s * 1.2, s * 0.8, c); b.box(x, s * 0.12, z, s, s * 0.95, s * 0.7, c); b.box(x, s * 0.12, z, s * 0.7, s * 0.95, s, c); b.box(x, s * 0.25, z, s * 0.94, s * 0.12, s * 0.94, band); b.box(x, s * 0.8, z, s * 0.94, s * 0.12, s * 0.94, band); }
export function stone(b: B, x: number, z: number, s = 0.5, c = '#5b6270', top = '#747c8a') { b.box(x, 0, z, s, s * 0.55, s * 0.8, c); b.box(x + s * 0.08, s * 0.5, z - s * 0.05, s * 0.66, s * 0.18, s * 0.5, top); }
export function tuft(b: B, x: number, z: number, s: number, c: string, tip: string) {
  b.soft(() => { b.box(x, 0, z, 0.1 * s, 0.42 * s, 0.1 * s, c); b.box(x - 0.13 * s, 0, z + 0.05, 0.09 * s, 0.28 * s, 0.09 * s, c); b.box(x + 0.14 * s, 0, z - 0.03, 0.09 * s, 0.32 * s, 0.09 * s, tip); });
}
export function flower(b: B, x: number, z: number, s: number, stem: string, petal: string, heart: string) {
  b.soft(() => { b.box(x, 0, z, 0.06 * s, 0.34 * s, 0.06 * s, stem); b.box(x, 0.32 * s, z, 0.24 * s, 0.1 * s, 0.24 * s, petal); b.box(x, 0.4 * s, z, 0.1 * s, 0.06 * s, 0.1 * s, heart); });
}
export function bush(b: B, x: number, z: number, s: number, c: string, top: string, berry = '') {
  b.box(x, 0, z, 1.1 * s, 0.5 * s, 0.9 * s, c); b.box(x - 0.15 * s, 0.45 * s, z, 0.7 * s, 0.26 * s, 0.6 * s, top); b.box(x + 0.4 * s, 0.1 * s, z + 0.2 * s, 0.6 * s, 0.42 * s, 0.6 * s, top);
  if (berry) for (let i = 0; i < 4; i++) b.box(x + (b.random() - 0.5) * s, (0.2 + b.random() * 0.35) * s, z + 0.5 * s, 0.1, 0.1, 0.08, berry);
}
// Round trees: a trunk with branches and three or four clumps of leaves, lighter on top
export function tree(b: B, x: number, z: number, s: number, leaf: readonly [string, string, string], trunk = '#463629') {
  const lean = (b.random() - 0.5) * 0.4;
  b.box(x, 0, z, 0.55 * s, 1.9 * s, 0.55 * s, trunk); b.box(x, 0, z, 0.9 * s, 0.25 * s, 0.8 * s, trunk); b.box(x + 0.5 * s, 1.3 * s, z, 0.7 * s, 0.22 * s, 0.24 * s, trunk);
  b.soft(() => {
    b.box(x + lean, 1.7 * s, z, 2.7 * s, 0.85 * s, 2.3 * s, leaf[0]); b.box(x + lean - 0.9 * s, 1.4 * s, z + 0.5 * s, 1.2 * s, 0.7 * s, 1.1 * s, leaf[0]); b.box(x + lean + 0.2 * s, 2.45 * s, z, 2.2 * s, 0.75 * s, 1.9 * s, leaf[1]);
    b.box(x + lean + 1 * s, 2.1 * s, z + 0.4 * s, 1 * s, 0.6 * s, 1 * s, leaf[1]); b.box(x + lean - 0.1 * s, 3.1 * s, z, 1.4 * s, 0.5 * s, 1.2 * s, leaf[2]);
    for (let i = 0; i < 5; i++) b.box(x + lean + (b.random() - 0.5) * 2 * s, (1.8 + b.random()) * s, z + (0.95 + b.random() * 0.12) * s, 0.28 * s, 0.22 * s, 0.2 * s, leaf[2]); // single leaves catch the light
  }, 0.5);
}
export function pine(b: B, x: number, z: number, s: number, leaf: readonly [string, string, string], trunk = '#3a2e26') {
  b.box(x, 0, z, 0.42 * s, 1.3 * s, 0.42 * s, trunk);
  b.soft(() => { for (let i = 0; i < 5; i++) { const w = (2.5 - i * 0.48) * s; b.box(x, (0.9 + i * 0.72) * s, z, w, 0.42 * s, w * 0.92, leaf[i > 2 ? 1 : 0]); b.box(x, (1.3 + i * 0.72) * s, z, w * 0.72, 0.34 * s, w * 0.66, leaf[i > 2 ? 2 : 1]); } }, 0.35);
}
export function fence(b: B, x: number, z0: number, z1: number, c = BEAM, h = 0.7) {
  const n = Math.max(1, Math.round((z1 - z0) / 1.1));
  for (let i = 0; i <= n; i++) b.box(x, 0, z0 + ((z1 - z0) * i) / n, 0.14, h + (i % 2 ? 0 : 0.1), 0.14, c);
  for (const y of [h * 0.35, h * 0.75]) b.box(x, y, (z0 + z1) / 2, 0.07, 0.1, z1 - z0, c);
}
// A striped roof that hangs down a little at the front
export function awning(b: B, x: number, y: number, z: number, wide: number, deep: number, one: string, two: string) {
  const n = Math.max(2, Math.round(wide / 0.5)), w = wide / n;
  for (let i = 0; i < n; i++) { const at = x + (i - (n - 1) / 2) * w, c = i % 2 ? one : two; b.box(at, y, z, w, 0.14, deep, c); b.box(at, y - 0.28, z + deep / 2, w, i % 2 ? 0.34 : 0.42, 0.12, c); }
}
// A string of little lamps between two points, hanging through. The wire follows it, so nothing hangs on nothing
export function lamps(b: B, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number, when = 0.3, colors: readonly string[] = [HONEY, '#ff9a5e'], sag = 0.7, flags = false) {
  const hang = (t: number) => y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, y = hang(t), z = z0 + (z1 - z0) * t, a = hang(i / n), c = hang((i + 1) / n);
    b.box(x, Math.min(a, c) + 0.14, z, Math.abs(x1 - x0) / n + 0.05, Math.abs(a - c) + 0.04, Math.abs(z1 - z0) / n + 0.05, DARK);
    if (flags) b.soft(() => b.box(x, y - 0.16, z, Math.abs(x1 - x0) > Math.abs(z1 - z0) ? 0.3 : 0.05, 0.3, Math.abs(x1 - x0) > Math.abs(z1 - z0) ? 0.05 : 0.3, colors[i % colors.length]));
    else b.glow(x, y - 0.06, z, 0.16, 0.2, 0.16, colors[i % colors.length], Math.min(1, when + (i % 4) * 0.05));
  }
}

export interface HouseLook {
  w: number; d: number; h: number; wall: string; trim: string; roof: string; tip?: string; // tip: the lighter top of the roof
  top?: 'gable' | 'flat' | 'hip' | 'none'; glass?: readonly string[]; lit?: number; door?: string; seed?: number; size?: number; beams?: boolean; chimney?: boolean;
  front?: boolean; // the pointed side of the roof looks at you, not at the road
  shop?: boolean; // the ground floor belongs to a shop, see shopfront
}
// A roof that sits on its walls: they go up to a point below it, and it hangs over by a hand's width
export function roofing(b: B, x: number, y: number, z: number, w: number, d: number, roof: string, tip: string, wall: string, o: { front?: boolean; hip?: boolean; steep?: number; window?: string } = {}) {
  const n = 7, deep = o.front ? w : d, long = o.front ? d : w, step = (deep * 0.56 * (o.steep ?? 1)) / n;
  const slab = (l: number, a: number, up: number, tall: number, c: string, shade = 1) => (o.front ? b.box(x, up, z, a, tall, l, c, shade) : b.box(x, up, z, l, tall, a, c, shade));
  for (let i = 0; i < n; i++) {
    const a = (deep + 0.6) * (1 - i / n), up = y + i * step;
    slab(o.hip ? (long + 0.6) * (1 - i / n) : long + 0.36, a, up, step + 0.02, i > n - 2 ? tip : roof, i % 2 ? 0.92 : 1.06);
    if (!o.hip && a > 1.3) slab(long + 0.42, a - 0.95, up, step + 0.02, wall);
  }
  if (!o.window || o.hip || deep < 3) return;
  if (o.front) { b.box(x, y + step * 0.8, z + d / 2 + 0.2, 0.8, 0.9, 0.12, roof); b.glow(x, y + step, z + d / 2 + 0.24, 0.54, 0.66, 0.12, o.window, 0.4); }
  else { b.box(x - w / 2 - 0.2, y + step * 0.8, z, 0.12, 0.9, 0.8, roof); b.glow(x - w / 2 - 0.24, y + step, z, 0.12, 0.66, 0.54, o.window, 0.4); }
}
// A shop on the ground floor: a big window, a door, and a striped roof over the pavement. x is the wall that faces the road
export function shopfront(b: B, x: number, z: number, wide: number, frame: string, glass: string, one: string, two: string, when = 0.1) {
  b.at(x, 0, z, () => {
    b.box(0, 0, 0.08, wide, 2.7, 0.18, frame); b.box(-wide * 0.16, 0, 0.2, wide * 0.6, 0.5, 0.22, frame, 0.8);
    b.lights('steady', () => { b.glow(-wide * 0.16, 0.6, 0.18, wide * 0.56, 1.5, 0.08, glass, when, 0.8); b.glow(wide * 0.33, 0.95, 0.24, wide * 0.15, 0.85, 0.06, glass, when + 0.1, 0.7); }); for (const s of [-1, 0, 1]) b.box(-wide * 0.16 + s * wide * 0.28, 0.5, 0.22, 0.1, 1.7, 0.1, frame);
    b.box(wide * 0.33, 0, 0.18, wide * 0.24, 2.1, 0.1, DARK); b.box(wide * 0.33, 0, 0.5, wide * 0.26, 0.12, 0.6, frame, 1.2);
    awning(b, 0, 2.6, 0.8, wide, 1.5, one, two); b.light(0, 1.3, 1.6, 4.8, glass, 0.7);
  }, -Math.PI / 2);
}
// A canal beside the road, with stone banks. It comes out of a wall and goes into one, so it fits to every other stretch
export function canal(b: B, x: number, w: number, water: string, shine: string, bank: string, top: string, strength = 0.8) {
  b.glow(x, 0.02, -12, w, 0.1, 23, water, 0.02, strength); for (let i = 0; i < 14; i++) b.glow(x + (b.random() - 0.5) * (w - 1.4), 0.06, -1.4 - i * 1.6, 0.5 + b.random(), 0.08, 0.14, shine, b.random() * 0.6, strength);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { b.box(x + s * (w / 2 + 0.25), 0, -i * 2 - 1, 0.55, 0.24, 1.94, bank, i % 2 ? 0.94 : 1.04); b.box(x + s * (w / 2 + 0.25), 0.24, -i * 2 - 1, 0.66, 0.08, 1.9, top); }
  for (const z of [-0.5, -23.5]) { b.box(x, 0, z, w + 1.6, 1.3, 0.9, bank); b.box(x, 1.3, z, w + 1.8, 0.16, 1.1, top); b.box(x, 0, z + 0.44, w * 0.6, 0.8, 0.08, DARK); }
}
// An arched bridge over it
export function bridge(b: B, x: number, z: number, w: number, stone: string, top: string, wide = 2) {
  const n = 9; for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1, y = 1.25 * (1 - t * t), at = x + (t * w) / 2; b.box(at, y < 0.4 ? 0 : y - 0.12, z, w / n + 0.08, y < 0.4 ? y + 0.42 : 0.54, wide, stone, i % 2 ? 0.95 : 1.05); for (const s of [-1, 1]) { b.box(at, y + 0.36, z + s * (wide / 2 - 0.1), w / n + 0.08, 0.34, 0.2, top); } }
}
// A house with windows on the two sides you can see: the one that faces you and the one along the road
export function house(b: B, x: number, z: number, o: HouseLook) {
  const { w, d, h, wall, trim, roof } = o, glass = o.glass ?? [AMBER, '#ff9850', HONEY], size = o.size ?? 1, lit = o.lit ?? 0.7, tip = o.tip ?? roof;
  b.box(x, 0, z, w, h, d, wall); b.box(x, 0, z, w + 0.2, 0.35, d + 0.2, trim);
  if (o.beams) { for (const s of [-1, 1]) b.box(x + s * (w / 2 - 0.1), 0, z + d / 2, 0.24, h, 0.12, trim); b.box(x, h - 0.2, z, w + 0.12, 0.22, d + 0.12, trim); b.box(x, h * 0.5, z + d / 2, w, 0.16, 0.1, trim); b.box(x - w / 2, h * 0.5, z, 0.1, 0.16, d, trim); }
  const rows = Math.max(1, Math.floor((h - 0.7) / (1.5 * size)));
  const pane = (front: boolean, along: number, y: number) => {
    const on = b.random() < lit, when = 0.05 + b.random() * 0.85, c = b.pick(glass), a = 0.62 * size, tall = 0.78 * size;
    const put = (off: number, yy: number, ww: number, hh: number, thick: number, color: string, shine = false) => {
      const px = front ? x + along + off : x - w / 2 - thick / 2 + 0.02, pz = front ? z + d / 2 + thick / 2 - 0.02 : z + along + off, bw = front ? ww : thick, bd = front ? thick : ww;
      if (shine) b.lights('steady', () => b.glow(px, yy, pz, bw, hh, bd, color, on ? when : 1, on ? 1 : 0.2)); else b.box(px, yy, pz, bw, hh, bd, color);
    };
    put(0, y - 0.1, a + 0.24, tall + 0.2, 0.08, trim); put(0, y, a, tall, 0.13, c, true); put(0, y - 0.16, a + 0.34, 0.1, 0.26, trim); put(0, y, 0.07, tall, 0.17, trim);
  };
  for (let r = 0; r < rows; r++) {
    if (o.shop && !r) continue;
    const y = (o.shop ? 1.6 : 0.75) + r * 1.5 * size; if (o.shop && y + 1 > h) continue;
    const n = Math.max(1, Math.floor(w / (1.45 * size))), m = Math.max(1, Math.floor(d / (1.45 * size)));
    for (let i = 0; i < n; i++) pane(true, (i - (n - 1) / 2) * (w / n), y);
    for (let i = 0; i < m; i++) if (r || !o.door || i !== m >> 1) pane(false, (i - (m - 1) / 2) * (d / m), y);
  }
  if (o.door) { const m = Math.max(1, Math.floor(d / (1.45 * size))), at = z + ((m >> 1) - (m - 1) / 2) * (d / m); b.box(x - w / 2 - 0.04, 0, at, 0.12, 1.55, 1.05, trim); b.box(x - w / 2 - 0.08, 0, at, 0.12, 1.4, 0.8, o.door); b.glow(x - w / 2 - 0.14, 0.95, at, 0.06, 0.26, 0.36, AMBER, 0.1); b.box(x - w / 2 - 0.35, 0, at, 0.6, 0.14, 1.1, trim); }
  if (o.top === 'flat') { b.box(x, h, z, w + 0.3, 0.3, d + 0.3, roof); b.box(x, h + 0.3, z - d / 2 + 0.1, w + 0.3, 0.3, 0.2, tip); b.box(x + w * 0.2, h + 0.3, z, w * 0.3, 0.7, d * 0.3, trim); }
  else if (o.top !== 'none') {
    roofing(b, x, h, z, w, d, roof, tip, wall, { front: o.front, hip: o.top === 'hip', window: b.pick(glass) });
  }
  if (o.chimney) { b.box(x + w * 0.25, h, z + d * 0.1, 0.55, Math.min(w, d) * 0.66, 0.55, trim); b.box(x + w * 0.25, h + Math.min(w, d) * 0.66, z + d * 0.1, 0.72, 0.16, 0.72, roof); }
}
// Steam or smoke: small clouds that rise, spread and vanish. It has to start on something hot
export const steam = (b: B, x: number, y: number, z: number, c = '#b8bcc4', s = 1) => { for (const own of [0, 0.3, 0.6]) b.move('puff', x, y, z, () => { b.box(x, y, z, 0.4 * s, 0.3 * s, 0.36 * s, c); b.box(x + 0.14 * s, y + 0.1 * s, z, 0.3 * s, 0.26 * s, 0.3 * s, c, 1.12); }, own); };
// An iron grate in the street, with the warm air of what runs below
export const grate = (b: B, x: number, z: number, c?: string, s = 1.1) => { b.box(x, 0, z, 1.2, 0.05, 0.9, DARK); for (let i = 0; i < 4; i++) b.box(x + (i - 1.5) * 0.28, 0.04, z, 0.1, 0.03, 0.8, '#6a7078'); steam(b, x, 0.06, z, c, s); };
// A sign on an arm that swings over a door. It faces you as you come down the street
export const hanging = (b: B, x: number, y: number, z: number, board: string, rows: string[], colors: Record<string, string>, px = 0.11) => { const w = rows[0].length * px + 0.24, h = rows.length * px + 0.22; b.box(x + w / 2 - 0.1, y, z, w + 0.5, 0.1, 0.1, DARK); b.move('swing', x, y + 0.05, z, () => { for (const s of [-1, 1]) b.box(x + s * w * 0.32, y - 0.2, z, 0.05, 0.24, 0.05, DARK); b.box(x, y - 0.2 - h, z, w, h, 0.1, board); picture(b, x, y - 0.09 - h, z + 0.07, px, rows, colors, -1, 0.05); }); };
// Rounded hills made of big slabs, with a few trees on top. They hide where the ground ends
export function hill(b: B, x: number, z: number, w: number, d: number, h: number, colors: readonly [string, string, string]) {
  const n = Math.max(3, Math.round(h / 0.9));
  for (let i = 0; i < n; i++) { const t = Math.sqrt(1 - (i / n) ** 2); b.box(x + (b.random() - 0.5) * 0.6, (h * i) / n, z, w * t, h / n + 0.02, d * t, colors[i < n * 0.4 ? 0 : i < n * 0.8 ? 1 : 2]); }
}
// Puts small things in groups, with clean ground between them: that is how plants grow and how people put things down
export function scatter(b: B, n: number, u0: number, u1: number, draw: (x: number, z: number, i: number) => void) {
  const groups = Math.max(2, Math.round(n / 3.5)), wide = u1 - u0, r = 0.3 + wide * 0.24;
  for (let i = 0, g = 0; g < groups; g++) {
    const x = u0 + r + b.random() * Math.max(0, wide - 2 * r), z = -((g + 0.25 + b.random() * 0.5) / groups) * 24, many = Math.round(((g + 1) * n) / groups) - i, turn = b.random() * 6.3;
    for (let k = 0; k < many; k++, i++) { const a = turn + (k * 6.3) / many, far = k ? r * (0.75 + b.random() * 0.35) : 0; draw(Math.min(u1, Math.max(u0, x + Math.cos(a) * far)), Math.min(-0.3, Math.max(-23.7, z + Math.sin(a) * far)), i); }
  }
}
// A little shop with a counter. `goods` draws what is for sale
export function stall(b: B, x: number, z: number, turn: number, one: string, two: string, goods: () => void, wide = 3.8, wall = '#4a3630') {
  b.at(x, 0, z, () => {
    awning(b, 0, 2.75, 0.25, wide, 2.1, one, two);
    b.box(0, 0, 0.5, wide - 0.3, 1.05, 0.7, WOOD); b.box(0, 1.05, 0.55, wide, 0.12, 0.95, BEAM); b.box(0, 0, -0.75, wide - 0.2, 2.7, 0.15, wall);
    for (let i = 0; i < 5; i++) b.box((i - 2) * (wide - 0.6) / 5, 0.1, 0.87, 0.08, 0.85, 0.06, BEAM);
    for (const s of [-1, 1]) { b.box(s * (wide / 2 - 0.15), 0, -0.6, 0.16, 2.8, 0.16, BEAM); b.box(s * (wide / 2 - 0.15), 0, 1.05, 0.12, 2.8, 0.12, BEAM); }
    goods();
  }, turn);
}
// Pictures out of characters: # is the first color, o the second, and so on. Hung up facing you
export function picture(b: B, x: number, y: number, z: number, px: number, rows: string[], colors: Record<string, string>, glow = -1, thick = 0.1) {
  rows.forEach((row, r) => {
    for (let i = 0; i < row.length;) { let n = 1; while (row[i + n] === row[i]) n++; const c = colors[row[i]]; if (c) { const at = x + (i + n / 2 - row.length / 2) * px, h = y + (rows.length - 1 - r) * px; if (glow >= 0) b.glow(at, h, z, px * n, px, thick, c, glow); else b.box(at, h, z, px * n, px, thick, c); } i += n; }
  });
}
