// The dragon's castle at sunset: one long wall with red and blue roofs behind it, and life in the yard in front of it.
// The dragon sleeps around the keep and opens one eye when it gets loud.
import { cloudy, hash, type Builder } from './build';
import { barrel, bridge, canal, crate, CREAM, flower, hill, HONEY, lamps, picture, roofing, scatter, steam, stone, tree, tuft } from './kit';
import { person } from './people';
import { perch, tower, type Place } from './place';

const ROCK = ['#6d7886', '#818d9b', '#a0abb5'], DEEP = '#414c5c', SAND = '#a99f92', TIMBER = '#6b4a48', PLANK = '#8d6552', HAY = '#c89c58';
const LAVA = '#e0693a', HOT = '#ff9a4a', IRON = '#2f3540', RED = '#a83e36', GOLD = '#d8a854', BONE = '#d8c8b4', FIRE = '#ff8a3f', MAGIC = '#c08ae8';
const REDS = ['#a83e36', '#cc6046'], TEALS = ['#3d6c84', '#5f98a6'], PLUMS = ['#684a86', '#8f6cac'];
const IVY = ['#3f6a58', '#558a68', '#7fae78'] as const, AUTUMN = ['#9a4a42', '#c06a44', '#e29a58'] as const;

// A block with its corners cut off, so towers and pillars look round
const round = (b: Builder, x: number, y: number, z: number, w: number, h: number, c: string, shade = 1) => { b.box(x, y, z, w, h, w * 0.56, c, shade); b.box(x, y, z, w * 0.56, h - 0.01, w, c, shade); b.box(x, y, z, w * 0.82, h - 0.02, w * 0.82, c, shade); };
// An arched window in the side that looks at you (front), or in the one along the road
const pane = (b: Builder, x: number, y: number, z: number, front: boolean, s = 1, when = 0.3, c = HOT) => {
  const put = (yy: number, w: number, h: number, thick: number, color: string, lit = false) => { const bw = front ? w * s : thick, bd = front ? thick : w * s; if (lit) b.glow(x, y + yy * s, z, bw, h * s, bd, color, when); else b.box(x, y + yy * s, z, bw, h * s, bd, color); };
  put(-0.14, 0.92, 1.4, 0.16, SAND); put(1.26, 0.6, 0.2, 0.16, SAND); put(0, 0.58, 1.04, 0.26, c, true); put(1.04, 0.34, 0.2, 0.26, c, true); put(0, 0.08, 1.24, 0.32, DEEP); put(-0.24, 1.16, 0.12, 0.42, SAND);
};
// Single stones that are lighter or darker than their wall
const bricks = (b: Builder, x: number, y: number, z: number, wide: number, tall: number, front: boolean, n: number) => { for (let i = 0; i < n; i++) { const row = Math.floor(b.random() * (tall / 0.44)), a = (Math.floor(b.random() * (wide / 0.9)) + 0.5 + (row % 2) * 0.4) * 0.9 - wide / 2; if (a > wide / 2 - 0.4) continue; b.box(front ? x + a : x, y + row * 0.44, front ? z : z + a, front ? 0.8 : 0.08, 0.38, front ? 0.08 : 0.8, i % 3 ? ROCK[1] : '#606973'); } };
const wall = (b: Builder, x: number, z: number, w: number, h: number, d: number) => {
  b.box(x, 0, z, w, h, d, ROCK[0]); b.box(x, 0, z, w + 0.24, 0.4, d + 0.24, DEEP); bricks(b, x, 0.4, z + d / 2, w, h - 0.8, true, w * h * 0.24); bricks(b, x - w / 2, 0.4, z, d, h - 0.8, false, d * h * 0.24);
  const n = Math.floor(w / 1.1), m = Math.floor(d / 1.1); for (let k = 0; k < n; k += 2) b.box(x + (k - (n - 1) / 2) * 1.1, h, z + d / 2 - 0.25, 0.9, 0.6, 0.5, ROCK[1]); for (let k = 0; k < m; k += 2) b.box(x - w / 2 + 0.25, h, z + (k - (m - 1) / 2) * 1.1, 0.5, 0.6, 0.9, ROCK[1]);
};
// A pointed roof with a flag
const spire = (b: Builder, x: number, y: number, z: number, w: number, h: number, [low, tip]: string[], flag = GOLD) => { const n = 8; for (let k = 0; k < n; k++) round(b, x, y + (k * h) / n, z, w * (1 - k / n) + 0.14, h / n + 0.02, k > 5 ? tip : low, k % 2 ? 0.92 : 1.08); b.box(x, y + h, z, 0.12, 1.4, 0.12, IRON); b.soft(() => { b.box(x + 0.5, y + h + 0.8, z, 0.9, 0.5, 0.06, flag); }); };
// A round tower. With a roof somebody lives below it, without one it has teeth
const turret = (b: Builder, x: number, z: number, w: number, h: number, roof?: string[], glass = HOT) => {
  round(b, x, 0, z, w + 0.5, 0.6, DEEP); round(b, x, 0, z, w, h, ROCK[0]); bricks(b, x, 0.7, z + w / 2, w * 0.54, h - 1.6, true, h * 0.6); bricks(b, x - w / 2, 0.7, z, w * 0.54, h - 1.6, false, h * 0.6);
  for (let y = 3.6; y < h - 2.4; y += 3.4) round(b, x, y, z, w + 0.16, 0.2, SAND);
  for (let y = 1.5, k = 0; y < h - 2; y += 3.4, k++) { pane(b, x, y, z + w / 2, true, 1, b.random() * 0.7, glass); if (y > 3 || k % 2) pane(b, x - w / 2, y, z, false, 1, b.random() * 0.7, glass); }
  round(b, x, h - 0.44, z, w + 0.34, 0.46, ROCK[1]); round(b, x, h, z, w + 0.7, 0.44, SAND);
  if (roof) spire(b, x, h + 0.44, z, w + 1.1, w * 1.15, roof, roof === REDS ? GOLD : '#e8d8c0');
  else for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = w / 2 + 0.06; b.box(x + Math.cos(a) * r, h + 0.44, z + Math.sin(a) * r, 0.62, 0.6, 0.62, ROCK[1]); }
};
const torch = (b: Builder, x: number, y: number, z: number, when = 0.1) => { b.box(x + 0.12, y, z, 0.4, 0.12, 0.12, IRON); b.box(x - 0.08, y, z, 0.22, 0.4, 0.22, TIMBER); b.lights('fire', () => { b.glow(x - 0.08, y + 0.4, z, 0.36, 0.34, 0.36, FIRE, when); b.glow(x - 0.08, y + 0.74, z, 0.18, 0.24, 0.18, '#ffd080', when + 0.1); }); b.light(x - 0.7, y + 0.5, z, 5, FIRE, 0.85); };
const brazier = (b: Builder, x: number, z: number, s = 1, when = 0.02) => { b.box(x, 0, z, 0.9 * s, 0.24 * s, 0.9 * s, ROCK[0]); b.box(x, 0.2 * s, z, 0.24 * s, 1.1 * s, 0.24 * s, IRON); b.box(x, 1.2 * s, z, 0.9 * s, 0.3 * s, 0.9 * s, IRON); b.box(x, 1.5 * s, z, 1.1 * s, 0.14 * s, 1.1 * s, GOLD); b.lights('fire', () => b.move('pump', x, 1.6 * s, z, () => { b.glow(x, 1.6 * s, z, 0.7 * s, 0.34 * s, 0.7 * s, FIRE, when); b.glow(x, 1.94 * s, z, 0.44 * s, 0.34 * s, 0.44 * s, '#ffb450', when + 0.1); b.glow(x, 2.26 * s, z, 0.2 * s, 0.3 * s, 0.2 * s, '#ffd890', when + 0.25); })); b.light(x, 2 * s, z, 5.6 * s, FIRE, 0.95); };
const banner = (b: Builder, x: number, y: number, z: number, h: number, c = RED) => { b.box(x, y, z, 1.7, 0.14, 0.14, GOLD); b.soft(() => { b.box(x, y - h, z, 1.4, h, 0.08, c); b.box(x, y - h, z + 0.05, 0.4, h, 0.05, GOLD); b.box(x - 0.45, y - h - 0.4, z, 0.5, 0.42, 0.08, c); b.box(x + 0.45, y - h - 0.4, z, 0.5, 0.42, 0.08, c); }, 0.8); };
const facing = (b: Builder, x: number, y: number, z: number, h: number, c = RED) => b.at(x, y, z, () => banner(b, 0, 0, 0, h, c), -Math.PI / 2); // hangs on a wall and looks at the road
const ivy = (b: Builder, x: number, z: number, top: number, long: number) => b.soft(() => { for (let i = 0; i < 6; i++) { const h = long * (0.4 + b.random() * 0.6), a = (i - 2.5) * 0.42; b.box(x - 0.08, top - h, z + a, 0.2, h, 0.44, IVY[i % 2]); b.box(x - 0.16, top - h * (0.3 + b.random() * 0.5), z + a, 0.16, 0.24, 0.26, IVY[2]); } }, 0.2);
const crystal = (b: Builder, x: number, z: number, s: number, c = ['#5c4a86', '#7f64b0', '#a88ad4', '#d8c0f0']) => { for (const [dx, dz, h] of [[0, 0, 2.6], [0.8, 0.3, 1.7], [-0.7, 0.4, 1.3], [0.3, -0.8, 1.9]]) for (let k = 0; k < 4; k++) b.box(x + dx * s, (h * k * s) / 4, z + dz * s, (0.8 - k * 0.18) * s, (h * s) / 4 + 0.02, (0.8 - k * 0.18) * s, c[k]); };
const door = (b: Builder, x: number, z: number, s = 1) => b.at(x, 0, z, () => { b.box(0, 0, 0, 2.1, 2.3, 0.2, SAND); b.box(0, 2.3, 0, 1.4, 0.4, 0.2, SAND); b.box(0, 0, 0.08, 1.6, 2.1, 0.2, TIMBER); b.box(0, 2.1, 0.08, 1, 0.3, 0.2, TIMBER); b.box(0, 0, 0.12, 0.07, 2.4, 0.2, IRON); for (const y of [0.5, 1.6]) b.box(0, y, 0.12, 1.6, 0.14, 0.2, IRON); b.box(0.24, 1.05, 0.2, 0.14, 0.2, 0.14, GOLD); b.box(0, 0, 0.6, 2.4, 0.2, 1, ROCK[2]); b.box(0, 0, 1.1, 2.8, 0.1, 1, ROCK[1]); }, -Math.PI / 2, s);
const carpet = (b: Builder, x0: number, x1: number, z: number, wide = 1.8) => { b.box((x0 + x1) / 2, 0, z, x1 - x0, 0.1, wide + 0.5, GOLD, 0.9); b.box((x0 + x1) / 2, 0.02, z, x1 - x0 + 0.02, 0.12, wide, RED); };
const guard = (b: Builder, x: number, z: number, s = 1) => b.at(x, 0, z, () => { b.box(0, 0, 0, 1.6, 0.6, 1.4, ROCK[2]); b.box(0, 0.6, 0, 1.2, 0.2, 1, SAND); b.box(0, 0.8, 0, 0.9, 1.2, 0.7, ROCK[1]); b.box(0, 2, 0.05, 1, 0.8, 0.9, ROCK[2]); for (const k of [-1, 1]) { b.box(k * 0.36, 2.8, 0, 0.24, 0.4, 0.24, ROCK[1]); b.box(k * 0.72, 1, -0.2, 0.6, 1.2, 0.2, ROCK[0]); b.glow(k * 0.22, 2.4, 0.5, 0.18, 0.18, 0.06, HOT, 0.15); } }, -0.9, s); // a stone watchman with wings
const verge = (b: Builder) => scatter(b, 14, 0.7, 2.6, (x, z, i) => (i % 4 === 0 ? tuft(b, x, z, 1.1, IVY[0], IVY[2]) : i % 4 === 1 ? flower(b, x, z, 0.9, IVY[1], ['#e08a6a', '#d8a8d0', '#e8c070'][i % 3], CREAM) : stone(b, x, z, 0.26 + b.random() * 0.3, ROCK[0], ROCK[2])));

// The outer wall. It runs behind every scene at the same place, so all of them stand in one castle
const rampart = (b: Builder, i: number) => {
  const x = 13.7, h = 4.8, face = x - 0.9; b.box(x, 0, -12, 1.8, h, 24, ROCK[0]); b.box(x, 0, -12, 2.1, 0.7, 24, DEEP); bricks(b, face, 0.8, -12, 23.6, h - 2, false, 34); b.box(x, h - 0.9, -12, 2, 0.18, 24, SAND); b.box(x, h, -12, 2.2, 0.24, 24, ROCK[2]);
  for (let k = 0; k < 12; k++) { b.box(face, h + 0.24, -1 - k * 2, 0.5, 0.8, 1.1, ROCK[1]); b.box(face - 0.06, h - 0.3, -2 - k * 2, 0.3, 0.32, 0.4, SAND); }
  for (const z of [-4, -20]) { b.box(face - 0.3, 0, z, 0.8, h - 1.4, 1.1, ROCK[1]); b.box(face - 0.5, 0, z, 1, 1.4, 1.3, ROCK[1], 0.9); }
  for (const z of [-8, -16]) { b.box(face, 1.7, z, 0.12, 1.3, 0.5, DEEP); b.glow(face - 0.04, 1.8, z, 0.12, 1.1, 0.2, HOT, 0.2 + b.random() * 0.5); }
  torch(b, face - 0.2, 2.3, -6, 0.1); torch(b, face - 0.2, 2.3, -14, 0.2); ivy(b, face, i % 2 ? -10.4 : -18, h - 0.1, 3.2); ivy(b, face, i % 2 ? -22 : -2, h - 0.1, 2.2);
};
// The castle behind the wall: halls with steep roofs and towers between them
const inner = (b: Builder, i: number) => {
  const f = (z: number) => (i % 2 ? -24 - z : z), one = i % 3 ? REDS : TEALS, two = i % 3 ? TEALS : REDS, tall = 9 + (i % 3) * 1.6;
  const hall = (x: number, z: number, w: number, h: number, d: number, roof: string[]) => { b.box(x, 0, z, w, h, d, ROCK[1]); b.box(x, h - 0.3, z, w + 0.24, 0.3, d + 0.24, SAND); for (let k = 0; k < 3; k++) pane(b, x - w / 2, h - 2.2, z + (k - 1) * d * 0.3, false, 1, b.random() * 0.8); for (const s of [-1, 1]) pane(b, x + s * w * 0.22, h - 2.2, z + d / 2, true, 1, b.random() * 0.8); roofing(b, x, h, z, w, d, roof[0], roof[1], ROCK[1], { front: true, steep: 1.25 }); };
  hall(19.4, f(-6.4), 6, 7.4, 9, one); turret(b, 18, f(-15), 3.8, tall, two); hall(21.6, f(-20.4), 6.4, 8.6, 6, one); turret(b, 26.4, f(-11), 5, 14 + (i % 2) * 2.6, i % 2 ? one : two); turret(b, 29.6, f(-20), 4.4, 11.6); turret(b, 30, f(-3), 4.6, 12.6, PLUMS);
};
const fort = (b: Builder, i: number) => { verge(b); rampart(b, i); inner(b, i); };

// The gatehouse: two towers, a wall between them, and an open portcullis
const gate = (b: Builder) => {
  fort(b, 0); const z = -12; turret(b, 9.8, z + 6.6, 4.2, 7.8, REDS); turret(b, 9.8, z - 6.6, 4.2, 7.8, REDS); wall(b, 10, z, 2.6, 6.2, 9.4); b.box(10, 5.2, z, 2.9, 0.24, 9.4, SAND);
  b.at(8.68, 0, z, () => { b.box(0, 0, 0, 5, 3.4, 0.2, SAND); b.box(0, 3.4, 0, 3.8, 0.6, 0.2, SAND); b.box(0, 0, 0.06, 4, 3.2, 0.2, '#202832'); b.box(0, 3.2, 0.06, 2.9, 0.5, 0.2, '#202832'); b.glow(0, 0.1, 0.14, 3.6, 1.5, 0.1, '#c8643c', 0.05, 0.5); b.glow(0, 1.6, 0.14, 2.6, 0.7, 0.1, '#8f4a48', 0.05, 0.45); for (let i = 0; i < 7; i++) { b.box((i - 3) * 0.6, 1.9, 0.26, 0.14, i % 6 ? 1.6 : 1.3, 0.14, '#7c8896'); b.box((i - 3) * 0.6, 1.74, 0.26, 0.08, 0.18, 0.08, '#7c8896'); } for (const y of [2.2, 2.9]) b.box(0, y, 0.26, 3.9, 0.12, 0.12, '#7c8896');
    b.box(0, 4.3, 0.1, 1.5, 1.2, 0.3, GOLD); b.box(0, 4, 0.1, 0.9, 0.4, 0.3, GOLD); b.box(0, 4.4, 0.16, 1.2, 1, 0.3, RED); b.box(0, 4.12, 0.16, 0.6, 0.4, 0.3, RED); b.box(0, 4.5, 0.34, 0.24, 0.7, 0.06, GOLD); b.box(0, 4.8, 0.34, 0.7, 0.2, 0.06, GOLD); }, -Math.PI / 2);
  carpet(b, 3, 8.5, z, 2.6); for (const s of [-1, 1]) { facing(b, 7.62, 7, z + s * 6.6, 3.4, s > 0 ? RED : PLUMS[0]); brazier(b, 6.6, z + s * 2.7, 1, 0.05); guard(b, 4.6, z + s * 3.1); person(b, 'bones', s > 0 ? '#c0605a' : '#8fa4bc', 'horn', 5.3, z + s * 1.75, -0.7, 1.1); }
};
// The smithy: an open hall, a fire, an anvil, and shields on the wall
const smithy = (b: Builder) => {
  fort(b, 1); b.box(9, 0, -9, 6, 0.2, 10, DEEP); for (let i = 0; i < 12; i++) b.box(6.6 + (i % 4) * 1.4, 0.02, -5 - Math.floor(i / 4) * 3.2, 1.2, 0.22, 2.8, ROCK[i % 2]); b.box(11.4, 0.2, -9, 1.2, 4, 10, ROCK[0]); bricks(b, 10.8, 0.4, -9, 9.6, 3.4, false, 14); for (const z of [-4.4, -9, -13.6]) { b.box(6.5, 0.2, z, 0.44, 4, 0.44, TIMBER); b.box(6.5, 3.3, z, 0.5, 0.2, 1.4, PLANK); } b.box(6.5, 4, -9, 0.5, 0.4, 10, PLANK); for (const z of [-4.3, -13.7]) b.box(9, 0.2, z, 5, 4.1, 0.4, ROCK[1]); roofing(b, 9, 4.2, -9, 6, 10, TEALS[0], TEALS[1], ROCK[1], { front: true, steep: 0.9 });
  b.box(10.2, 0.2, -11.4, 2, 1.2, 2.4, ROCK[2]); b.lights('fire', () => { b.glow(9.7, 1.4, -11.4, 1.1, 0.36, 1.8, FIRE, 0); b.glow(9.7, 1.76, -11.4, 0.6, 0.4, 1, '#ffc060', 0.05); }); steam(b, 10.8, 8.44, -11.4, '#5c6470', 2.2); person(b, 'imp', '#c0605a', 'smith', 6.9, -7.1, 2.4, 1.3); person(b, 'ember', '#e0a464', 'carry', 4.6, -10.4, -0.4); b.box(10.8, 1.4, -11.4, 1, 6.6, 1.7, ROCK[1]); b.box(10.8, 8, -11.4, 1.4, 0.3, 2.1, SAND); b.glow(10.8, 8.3, -11.4, 0.7, 0.14, 1.2, FIRE, 0.1); b.light(8.2, 2, -11, 7.6, FIRE, 1);
  b.box(7.9, 0.2, -8, 0.9, 0.7, 0.9, TIMBER); b.box(7.9, 0.9, -8, 0.5, 0.3, 1, '#7c8896'); b.box(7.9, 1.2, -8, 0.7, 0.24, 1.8, '#9da8b5'); b.glow(7.9, 1.44, -8.3, 0.16, 0.08, 1, HOT, 0); for (const [z, c] of [[-5.8, RED], [-7.4, TEALS[1]], [-9, GOLD]] as const) { b.box(10.74, 1.7, z, 0.14, 1.2, 1.1, CREAM); b.box(10.72, 1.5, z, 0.14, 0.3, 0.6, CREAM); b.box(10.66, 1.8, z, 0.14, 1, 0.84, c); b.box(10.58, 2.2, z, 0.1, 0.3, 0.3, BONE); }
  b.box(5.2, 0, -16.2, 0.3, 1.5, 0.2, TIMBER); b.box(5.2, 0, -18.8, 0.3, 1.5, 0.2, TIMBER); for (const y of [0.4, 1.3]) b.box(5.2, y, -17.5, 0.2, 0.14, 2.8, PLANK); for (let i = 0; i < 5; i++) { const z = -16.5 - i * 0.5; b.box(5.05, 0.1, z, 0.1, 1.9, 0.16, i % 2 ? '#aab5c1' : '#8d98a5'); b.box(5.03, i % 2 ? 1.5 : 0.8, z, 0.12, 0.12, 0.4, GOLD); } // swords for sale
  turret(b, 9.4, -19.4, 3.6, 6.4, REDS); barrel(b, 5.4, -4.4, 0.9, PLANK); barrel(b, 5.4, -5.5, 0.9, PLANK); crate(b, 4.4, -21, 0.9, 0, TIMBER, PLANK); crate(b, 5.4, -21.3, 0.9, 0, TIMBER, PLANK); crate(b, 4.9, -21.1, 0.7, 0.9, TIMBER, PLANK); brazier(b, 3.6, -13.4, 0.9, 0.1);
};
// An old chapel without a roof. Its big round window still shines
const ROSE = ['...ooooo...', '..o#%%%#o..', '.o#%xxx%#o.', 'o#%x@@@x%#o', 'o%x@***@x%o', 'o%x@***@x%o', 'o%x@***@x%o', 'o#%x@@@x%#o', '.o#%xxx%#o.', '..o#%%%#o..', '...ooooo...'];
const chapel = (b: Builder) => {
  fort(b, 2); b.box(7.4, 0, -12, 8, 0.16, 20, DEEP); for (let i = 0; i < 40; i++) if (i !== 17 && i !== 31) b.box(4.4 + (i % 4) * 2, 0.02, -3 - Math.floor(i / 4) * 2, 1.84, 0.2, 1.84, ROCK[(i + Math.floor(i / 4)) % 2]);
  wall(b, 11.4, -12, 1.2, 6.4, 11); for (let i = 0; i < 6; i++) b.box(11.4, 6.4 + i * 0.6, -12, 1.2, 0.62, 9 - i * 1.5, ROCK[i % 2]); b.box(11.4, 10, -12, 0.3, 1.6, 0.3, GOLD); b.box(11.4, 10.8, -12, 0.3, 0.3, 1, GOLD);
  b.at(10.76, 2.6, -12, () => { b.box(0, -0.2, 0, 5, 5.2, 0.14, SAND); b.box(0, 0.3, 0, 5.8, 4.2, 0.12, SAND); picture(b, 0, 0, 0.1, 0.44, ROSE, { o: '#e8d0a0', '#': '#c8506a', '%': '#e08a50', x: '#5a8ac8', '@': '#8f6cd0', '*': '#ffe0a0' }, 0.03, 0.12); }, -Math.PI / 2); b.light(8.6, 3.6, -12, 9, '#e0a0c0', 1);
  for (const s of [-1, 1]) { pane(b, 10.8, 1, -12 + s * 4.6, false, 1.4, 0.1, s > 0 ? '#7ab0e0' : MAGIC); [5, 7.9].forEach((x, k) => { const h = [[5.2, 5.2], [5.2, 2]][s > 0 ? 0 : 1][k], z = -12 + s * 7.4; round(b, x, 0.1, z, 1.5, 0.5, SAND); round(b, x, 0.6, z, 1, h - 0.6, ROCK[2]); if (h > 4) round(b, x, h, z, 1.5, 0.4, SAND); else { stone(b, x - 1, z + 1.2, 1, ROCK[1], ROCK[2]); stone(b, x + 1, z + 1.4, 0.7, ROCK[1], ROCK[2]); } }); }
  b.box(6.4, 5.6, -4.6, 4.6, 0.7, 1.1, ROCK[1]); b.box(6.4, 6.3, -4.6, 4.9, 0.2, 1.3, SAND); ivy(b, 4.5, -4.6, 5.6, 2.4); carpet(b, 3.4, 9, -12); person(b, 'bones', '#8fa4bc', 'read', 8, -12.8, -1.2, 1.1, 0.2); person(b, 'ember', '#d8c8a8', 'sweep', 4.1, -9.6, -0.5); b.box(9.4, 0.1, -12, 1.4, 0.9, 3, SAND); b.box(9.4, 1, -12, 1.7, 0.2, 3.4, ROCK[2]); for (const z of [-13, -12, -11]) { b.box(9.4, 1.2, z, 0.2, z === -12 ? 0.7 : 0.44, 0.2, CREAM); b.glow(9.4, z === -12 ? 1.9 : 1.64, z, 0.16, 0.22, 0.16, HONEY, 0.02); }
  for (const z of [-9, -15]) for (const x of [4.8, 6.6]) { b.box(x, 0.2, z, 0.8, 0.5, 2.6, TIMBER); b.box(x - 0.36, 0.7, z, 0.14, 0.6, 2.6, PLANK); } tree(b, 5, -21, 1.3, AUTUMN); brazier(b, 3.5, -7, 0.8, 0.1);
};
// A river of fire in a stone bed, with one bridge over it
const river = (b: Builder) => {
  fort(b, 3); b.lights('breathe', () => canal(b, 7.6, 4.6, LAVA, '#ffc070', ROCK[0], ROCK[2], 0.85)); person(b, 'ember', '#e0a464', 'fish', 4.5, -7.6, 1.4, 1.1); person(b, 'imp', '#c0605a', 'dance', 3.9, -16.4, -0.3); bridge(b, 7.6, -12, 6.2, ROCK[1], SAND, 2.4); for (const z of [-3, -8, -16, -21]) b.light(7.6, 0.8, z, 6.4, '#ff7a3a', 0.9); door(b, 12.6, -12, 1.2); facing(b, 12.6, 4.6, -9.4, 2.6); facing(b, 12.6, 4.6, -14.6, 2.6, PLUMS[0]);
  for (const s of [-1, 1]) { b.box(4, 0, -12 + s * 1.7, 0.7, 1.4, 0.7, ROCK[1]); b.box(4, 1.4, -12 + s * 1.7, 0.9, 0.2, 0.9, SAND); b.glow(4, 1.6, -12 + s * 1.7, 0.44, 0.5, 0.44, HONEY, 0.05); b.light(4, 2, -12 + s * 1.7, 4.4, FIRE, 0.8); } for (const [x, z, s] of [[7, -5, 0.9], [8.4, -7.6, 0.7], [6.8, -18, 0.9], [8.6, -20, 0.8]]) stone(b, x, z, s * 1.5, DEEP, ROCK[0]); guard(b, 3.9, -4.4, 0.9); guard(b, 3.9, -20, 0.9);
};
// The queen's garden: a fountain, hedges and trees in the colors of autumn
const garden = (b: Builder) => {
  fort(b, 4); const x = 7.2, z = -12; for (const [w, d] of [[8, 1.7], [1.7, 16]]) b.box(x, 0, z, w, 0.08, d, '#b8a090', 0.9); round(b, x, 0, z, 4.6, 0.1, SAND);
  round(b, x, 0, z, 3.6, 0.7, ROCK[1]); round(b, x, 0.7, z, 3.8, 0.14, SAND); b.glow(x, 0.76, z, 2.8, 0.12, 2.2, '#4a90a8', 0.02, 0.8); round(b, x, 0.7, z, 0.7, 1.3, ROCK[2]); round(b, x, 2, z, 1.9, 0.24, SAND); b.glow(x, 2.18, z, 1.4, 0.1, 1.2, '#6ab8c8', 0.02, 0.8); b.box(x, 2.2, z, 0.3, 0.9, 0.3, ROCK[2]); b.glow(x, 3.1, z, 0.3, 0.3, 0.3, '#a8e0e8', 0.05); for (const [dx, dz] of [[-0.84, 0], [0, 0.84]]) b.glow(x + dx, 0.8, z + dz, 0.14, 1.36, 0.14, '#8ad0d8', 0.05, 0.7); b.light(x - 1.6, 1.6, z + 1, 5.4, '#7ac0d0', 0.6);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = x + sx * 2.5, cz = z + sz * 5.4; for (const [ox, oz, w, d] of [[0, 2.4, 3.2, 0.5], [0, -2.4, 3.2, 0.5], [1.4, 0, 0.5, 4.6], [-1.4, 0, 0.5, 4.6]]) { b.box(cx + ox, 0, cz + oz, w, 0.62, d, IVY[0]); b.box(cx + ox, 0.62, cz + oz, w - 0.08, 0.14, d - 0.08, IVY[1]); } for (let i = 0; i < 6; i++) flower(b, cx - 0.8 + (i % 3) * 0.8, cz + (i > 2 ? 1.4 : -1.4), 1.7, IVY[1], ['#e07a7a', '#e8b0c8', '#e8c070', '#b898d8'][(i + (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0)) % 4], CREAM); if (sx > 0) tree(b, cx, cz, 1.5, AUTUMN); else { round(b, cx, 0, cz, 0.3, 0.8, TIMBER); round(b, cx, 0.7, cz, 1.3, 1, IVY[1]); round(b, cx, 1.7, cz, 0.3, 0.3, TIMBER); round(b, cx, 1.9, cz, 0.8, 0.7, IVY[2]); } }
  person(b, 'imp', '#8fa4bc', 'sweep', 4.9, z - 0.2, -0.7); person(b, 'bones', '#d8c8a8', 'guitar', 4.1, z + 3.7, -0.3); for (const s of [-1, 1]) { b.box(4, 0, z + s * 1.9, 0.6, 0.4, 1.2, ROCK[1]); b.box(4, 0.4, z + s * 1.9, 0.8, 0.14, 1.5, SAND); }
};
// The training yard: straw knights, targets and a striped tent
const training = (b: Builder) => {
  fort(b, 5); b.box(6.8, 0, -9.6, 6.6, 0.06, 13, '#a88460'); for (let i = 0; i < 16; i++) b.box(4 + b.random() * 5.6, 0.02, -4 - b.random() * 11.6, 0.6, 0.06, 0.2, HAY);
  for (const z of [-5.4, -8.4, -11.4]) b.at(10.6, 0, z, () => { for (const s of [-1, 1]) b.box(s * 0.6, 0, -0.12, 0.16, 2.6, 0.16, TIMBER); [['#d8c8b4', 2], [REDS[0], 1.6], ['#d8c8b4', 1.16], [REDS[0], 0.74], [GOLD, 0.32]].forEach(([c, w], i) => { const r = w as number; b.box(0, 1.6 - r / 2, i * 0.05, r, r, 0.12, c as string); b.box(0, 1.6 - r * 0.32, i * 0.05, r * 1.14, r * 0.64, 0.12, c as string); }); b.box(0.3, 1.8, 0.6, 0.06, 0.06, 0.9, TIMBER); b.box(0.3, 1.74, 1, 0.18, 0.18, 0.2, CREAM); }, -Math.PI / 2);
  for (const [x, z, c] of [[5, -6.6, RED], [5.8, -13, TEALS[0]]] as const) { b.box(x, 0, z, 1, 0.16, 1, TIMBER); b.box(x, 0.1, z, 0.2, 1, 0.2, TIMBER); b.box(x, 0.9, z, 0.8, 1.1, 0.7, HAY); b.box(x, 1.2, z, 0.84, 0.5, 0.74, c); b.box(x, 1.7, z, 0.3, 0.14, 2, TIMBER); b.box(x, 2, z, 0.6, 0.6, 0.6, HAY); b.box(x, 2.4, z, 0.74, 0.3, 0.74, '#7c8896'); b.box(x, 2.7, z, 0.14, 0.4, 0.5, c); b.box(x - 0.2, 1.3, z - 0.95, 0.14, 0.9, 0.7, c); }
  b.at(8.6, 0, -19.6, () => { const n = 6; b.box(0, 0, 0, 3.6, 2, 3.6, CREAM); for (let i = 0; i < n; i++) for (const s of [0, 1]) b.box(s ? -1.5 + i * 0.6 : -1.82, 0, s ? 1.82 : -1.5 + i * 0.6, s ? 0.3 : 0.1, 2, s ? 0.1 : 0.3, RED); for (let i = 0; i < 7; i++) { const w = 4.2 * (1 - i / 7.4); b.box(0, 2 + i * 0.34, 0, w, 0.36, w, i % 2 ? CREAM : RED); } b.box(0, 4.3, 0, 0.12, 1.2, 0.12, GOLD); b.soft(() => b.box(0.5, 5, 0, 0.9, 0.5, 0.06, TEALS[1])); b.glow(-1.86, 0, 0.2, 0.12, 1.6, 0.9, HONEY, 0.1, 0.8); b.light(-2.8, 1.2, 0.4, 4.6, HONEY, 0.8); });
  for (const [x, z, y] of [[4.6, -17.6, 0], [4.6, -19, 0], [4.6, -18.3, 0.8]]) { b.box(x, y, z, 1, 0.8, 1.3, HAY); b.box(x, y, z, 1.04, 0.82, 0.14, PLANK); } person(b, 'bones', '#8fa4bc', 'smith', 5, -8.2, 2.9, 1.2); person(b, 'imp', '#c0605a', 'smith', 7.4, -12.6, -1.4, 1.2); brazier(b, 3.5, -2.6, 0.9, 0.1); facing(b, 12.6, 4.4, -10, 2.4, TEALS[0]); for (const z of [-3.2, -15.8]) { b.box(6.8, 0, z, 6.4, 0.14, 0.2, TIMBER); for (let i = 0; i < 5; i++) b.box(3.8 + i * 1.5, 0, z, 0.16, 0.9, 0.16, TIMBER); b.box(6.8, 0.6, z, 6.3, 0.14, 0.1, PLANK); }
};
// The great hall, with a feast in front of it
const feast = (b: Builder) => {
  fort(b, 6); const z = -12; b.box(10, 0, z, 4.6, 5, 17, ROCK[1]); b.box(10, 0, z, 4.9, 0.7, 17.3, DEEP); b.box(10, 4.6, z, 4.9, 0.4, 17.3, SAND); bricks(b, 7.7, 0.8, z, 16.6, 3.6, false, 22); roofing(b, 10, 5, z, 4.6, 17, REDS[0], REDS[1], ROCK[1], { front: true, steep: 1.5, window: HONEY });
  for (let i = 0; i < 5; i++) { b.box(7.5, 0, z + (i - 2) * 4.1, 0.7, 4, 0.7, ROCK[2]); b.box(7.3, 0, z + (i - 2) * 4.1, 0.8, 1.6, 0.9, ROCK[2], 0.9); } for (const [k, c] of [[-1.5, '#e08a50'], [-0.5, '#7ab0e0'], [1.5, MAGIC]] as const) { const at = z + k * 4.1; pane(b, 7.68, 1.6, at - 0.75, false, 1.5, 0.06, c); pane(b, 7.68, 1.6, at + 0.75, false, 1.5, 0.12, HONEY); b.light(6.2, 2.2, at, 4.4, c, 0.7); } door(b, 7.6, z + 2.05, 1.2); pane(b, 9, 1.6, z + 8.5, true, 1.3, 0.1); pane(b, 11, 1.6, z + 8.5, true, 1.3, 0.2);
  b.box(10, 7.4, z - 3, 0.9, 2.4, 0.9, ROCK[2]); b.box(10, 9.8, z - 3, 1.2, 0.24, 1.2, SAND); const x = 4.8; b.box(x, 0.9, z - 1.6, 1.5, 0.16, 11, PLANK); for (let i = 0; i < 4; i++) b.box(x, 0, z - 6.2 + i * 3.1, 1.1, 0.9, 0.24, TIMBER); b.box(x, 1.06, z - 1.6, 0.6, 0.03, 11.3, RED); for (const s of [-1, 1]) { b.box(x + s * 1.2, 0.5, z - 1.6, 0.5, 0.12, 10, PLANK); for (let i = 0; i < 4; i++) b.box(x + s * 1.2, 0, z - 6 + i * 3, 0.4, 0.5, 0.2, TIMBER); }
  for (let i = 0; i < 7; i++) { const pz = z - 6.4 + i * 1.6; if (i % 2) { b.box(x, 1.09, pz, 0.16, 0.5, 0.16, GOLD); b.box(x, 1.4, pz, 0.14, 0.1, 0.7, GOLD); for (const s of [-1, 0, 1]) b.glow(x, 1.5 + (s ? 0 : 0.09), pz + s * 0.28, 0.12, 0.26, 0.12, HONEY, 0.02); } else { b.box(x, 1.09, pz, 0.8, 0.08, 0.9, '#9da8b5'); round(b, x, 1.16, pz, 0.6, 0.34, ['#b8683e', '#7a9a58', '#c8506a', '#d8a854'][i / 2]); b.box(x, 1.5, pz, 0.24, 0.14, 0.24, ['#d89a60', IVY[2], CREAM, REDS[0]][i / 2]); } for (const s of [-1, 1]) b.box(x + s * 0.56, 1.06, pz + 0.5, 0.18, 0.28, 0.18, GOLD); } b.light(x, 2.2, z - 4, 5.4, HONEY, 0.8); b.light(x, 2.2, z + 1, 5.4, HONEY, 0.8);
  for (const pz of [z - 8, z + 4.8]) { b.box(3.4, 0, pz, 0.4, 0.3, 0.4, TIMBER); b.box(3.4, 0, pz, 0.16, 3.6, 0.16, TIMBER); } lamps(b, 3.4, 3.5, z - 8, 3.4, 3.5, z + 4.8, 14, 0.1, [REDS[1], GOLD, TEALS[1]], 0.7, true); barrel(b, 5, -4.6, 1, PLANK, GOLD); barrel(b, 6.2, -4, 1, PLANK, GOLD); person(b, 'imp', '#d8a854', 'juggle', 3.9, -4, -0.2, 1.1); person(b, 'ember', '#c0605a', 'drum', 3.7, -20.6, 0, 1.1); for (const [q, c] of [[-1, '#8fa4bc'], [2.2, '#c0605a']] as const) person(b, 'bones', c, 'wait', x + 1.2, z + q, -1.5, 1, 0.55);
};
// Where the dragon keeps its eggs, warm between gold and glowing stones
const egg = (b: Builder, x: number, y: number, z: number, s: number, c: string, dot: string) => { for (const [w, up, h] of [[0.8, 0, 0.3], [1.1, 0.24, 0.6], [0.94, 0.8, 0.34], [0.62, 1.1, 0.28], [0.3, 1.34, 0.14]]) round(b, x, y + up * s, z, w * s, h * s, c, 1 + up * 0.1); for (const [dx, up] of [[-0.18, 0.3], [0.2, 0.56], [-0.04, 0.84]]) { b.box(x + dx * s, y + up * s, z + (up > 0.7 ? 0.48 : 0.55) * s, 0.2 * s, 0.18 * s, 0.06, dot); b.box(x - (up > 0.7 ? 0.48 : 0.55) * s, y + up * s, z + dx * s, 0.06, 0.18 * s, 0.2 * s, dot); } };
const nest = (b: Builder) => {
  fort(b, 7); const x = 7.4, z = -11.6; round(b, x, 0, z, 6.8, 0.5, '#8a6a4e'); round(b, x, 0.4, z, 4.8, 0.2, HAY); for (let i = 0; i < 26; i++) { const a = i * 0.2417 + (i % 2) * 0.1; b.at(x + Math.cos(a) * 2.95, 0.1 + (i % 3) * 0.24, z + Math.sin(a) * 2.95, () => b.box(0, 0, 0, 0.36, 0.34, 1.7, ['#6b4a48', '#8d6552', '#a88460'][i % 3]), -a + (i % 2 ? 0.2 : -0.2)); }
  for (const [ex, ez, s, c, dot, own] of [[0.9, -1.1, 1.5, '#7a5aa8', '#d8b8f0', 0], [0.8, 1, 1.35, '#3f7f8c', '#b0e0d8', 0.5], [-1, -0.2, 1.2, '#c8604a', '#f8d090', 0.2]] as const) b.move('swing', x + ex, 0.5, z + ez, () => egg(b, x + ex, 0.5, z + ez, s, c, dot), own); person(b, 'ember', '#d8c8a8', 'camera', 3.9, z + 2.6, 2.2); // they rock from side to side: soon b.light(x - 0.6, 1.6, z + 0.4, 6.4, '#ffb060', 0.95);
  for (const [cx, cz, s] of [[4.2, -18.6, 1], [9.4, -19.4, 1.5]]) { for (const [w, h, y] of [[2.6, 0.4, 0], [1.9, 0.4, 0.38], [1.1, 0.36, 0.76]]) round(b, cx, y * s, cz, w * s, h * s, y > 0.3 ? '#e8bc60' : GOLD); for (let i = 0; i < 9; i++) { const a = i * 0.7; b.glow(cx + Math.cos(a) * 1.05 * s, 0.38 * s, cz + Math.sin(a) * 0.9 * s, 0.2, 0.08, 0.2, '#ffe090', 0.1 + hash(i, 4) * 0.7); } b.box(cx + 0.3 * s, 1.1 * s, cz, 0.24 * s, 0.3 * s, 0.24 * s, '#c8506a'); b.light(cx, 1.6, cz + 0.6, 4, '#ffc860', 0.6); }
  b.at(4.6, 0, -15.6, () => { b.box(0, 0, 0, 1.6, 0.8, 1, PLANK); b.box(0, 0.8, -0.44, 1.6, 0.8, 0.3, PLANK); for (const s of [-0.6, 0.6]) { b.box(s, 0, 0, 0.16, 0.84, 1.06, GOLD); b.box(s, 0.8, -0.44, 0.16, 0.84, 0.36, GOLD); } b.box(0, 0.78, 0.06, 1.3, 0.16, 0.7, '#f0c860'); b.box(0, 0.4, 0.52, 0.3, 0.34, 0.08, GOLD); }, -0.8);
  crystal(b, 10.8, -5, 1.4, ['#a04a38', '#d06a40', '#f09a50', '#ffd890']); b.light(10, 1.4, -4, 5, FIRE, 0.8); crystal(b, 5, -4.6, 0.8); crystal(b, 11, -14.6, 1.2); crystal(b, 4.2, -21.6, 0.6);
};
// The wizard's tower: too many books, a kettle that bubbles, and a telescope on the balcony
const wizard = (b: Builder) => {
  fort(b, 8); const x = 9, z = -12.4; turret(b, x, z, 5, 11, PLUMS, MAGIC); door(b, x - 2.55, z, 1.1); round(b, x, 5.6, z, 7.2, 0.26, PLANK); round(b, x, 5.3, z, 6, 0.32, TIMBER); for (let i = 0; i < 14; i++) { const a = i * 0.449, r = 3.35; b.box(x + Math.cos(a) * r, 5.8, z + Math.sin(a) * r, 0.16, 0.8, 0.16, TIMBER); } for (const s of [-1, 1]) { b.box(x + s * 3.4, 6.5, z, 0.14, 0.14, 4, GOLD); b.box(x, 6.5, z + s * 3.4, 4, 0.14, 0.14, GOLD); }
  b.box(x - 2.8, 5.8, z + 1.4, 0.16, 1.1, 0.16, IRON); b.at(x - 2.9, 6.8, z + 1.4, () => { for (let i = 0; i < 4; i++) b.box(0, i * 0.24, i * 0.4, 0.5 + i * 0.06, 0.44, 0.5, i % 3 ? GOLD : '#7a5a34'); b.glow(0, 0.98, 1.44, 0.44, 0.34, 0.1, '#a0e0f0', 0.1); }, -0.9);
  round(b, 9.6, 0, z + 7, 2.8, 4.4, ROCK[1]); round(b, 9.6, 4.4, z + 7, 3.2, 0.3, SAND); spire(b, 9.6, 4.7, z + 7, 3.4, 3.4, TEALS); pane(b, 9.6, 1.6, z + 8.4, true, 1.1, 0.1, MAGIC); pane(b, 8.2, 1.6, z + 7, false, 1.1, 0.2, HONEY);
  const kx = 4.8, kz = -17.4; for (let i = 0; i < 3; i++) b.box(kx + Math.cos(i * 2.1) * 0.6, 0, kz + Math.sin(i * 2.1) * 0.6, 0.18, 0.5, 0.18, IRON); b.lights('fire', () => b.glow(kx, 0.02, kz, 0.9, 0.3, 0.9, FIRE, 0)); steam(b, kx, 1.7, kz, '#7fb488', 1.3); person(b, 'moth', '#8f6cac', 'sweep', 4.2, kz + 2, 2.6, 1.15); round(b, kx, 0.4, kz, 1.7, 1, IRON); round(b, kx, 1.4, kz, 1.9, 0.16, '#4d5967'); b.glow(kx, 1.5, kz, 1.4, 0.12, 1.2, '#8ae08a', 0); for (const [dx, dz, s] of [[-0.3, 0.2, 0.34], [0.3, -0.1, 0.26], [0, 0.4, 0.2]]) b.hop(() => b.glow(kx + dx, 1.58, kz + dz, s, s, s, '#c0f8a8', 0.05), 0.4, s > 0.3 ? 0 : 0.5); b.light(kx - 0.2, 2.2, kz + 0.4, 5.4, '#8ae08a', 0.9);
  for (const [px, pz, n] of [[4.4, -8.4, 5], [5.4, -8, 3], [5, -20.4, 4]]) for (let i = 0; i < n; i++) { const t = (hash(i, px) - 0.5) * 0.24; b.box(px + t, i * 0.24, pz, 0.9, 0.22, 0.7, [RED, TEALS[0], PLUMS[1], GOLD, IVY[1]][(i + n) % 5]); b.box(px + t, i * 0.24 + 0.04, pz + 0.05, 0.84, 0.14, 0.7, CREAM); } crystal(b, 10.8, -21, 1.4); b.light(10, 1.6, -20, 5, MAGIC, 0.8); crystal(b, 4.6, -3.4, 0.9, ['#2f6a7a', '#4a94a4', '#7ac8d0', '#c8f0f0']); b.light(4.4, 1, -3, 4, '#7ac8d0', 0.6);
};
// The stables and the kitchen yard: hay, pumpkins, a well and washing on the line
const pumpkin = (b: Builder, x: number, y: number, z: number, s: number) => { round(b, x, y, z, s, s * 0.7, '#d0743c'); b.box(x, y, z, s * 0.24, s * 0.74, s * 1.04, '#e8944c'); b.box(x, y, z, s * 1.04, s * 0.74, s * 0.24, '#e8944c'); b.box(x, y + s * 0.7, z, s * 0.16, s * 0.24, s * 0.16, IVY[0]); };
const stables = (b: Builder) => {
  fort(b, 9); b.box(11.2, 0, -7.6, 0.3, 3.6, 11, PLANK, 0.8); for (let i = 0; i < 4; i++) { b.box(9.4, 0, -2.4 - i * 3.5, 3.6, 3.4, 0.24, PLANK); b.box(7.6, 0, -2.4 - i * 3.5, 0.34, 3.6, 0.34, TIMBER); } b.box(7.6, 3.4, -7.6, 0.4, 0.34, 11.2, TIMBER); for (let i = 0; i < 6; i++) b.box(7 + i * 0.9, 3.5 + i * 0.34, -7.6, 1.1, 0.4, 11.8, i % 2 ? HAY : '#b0854a'); b.box(9.4, 0, -7.6, 3.6, 0.3, 10.4, HAY, 0.8);
  for (let i = 0; i < 3; i++) { const z = -4.15 - i * 3.5; b.box(7.6, 0, z, 0.16, 1.2, 3.1, TIMBER); b.box(7.54, 0.1, z, 0.16, 0.16, 3, PLANK); b.box(7.54, 0.94, z, 0.16, 0.16, 3, PLANK); const c = ['#8a5a4a', '#cdb9a0', '#47505b'][i], m = ['#2a323c', '#8a6a50', '#d8c8b4'][i]; b.box(8.9, 0.2, z, 2.2, 1.5, 1, c); b.move('bob', 0, 0, 0, () => { b.box(7.9, 1.2, z, 0.7, 1.3, 0.7, c); b.box(7.44, 1.8, z, 0.9, 0.6, 0.6, c); b.box(7.06, 1.76, z, 0.24, 0.5, 0.54, m); b.box(8.14, 1.6, z, 0.24, 1.1, 0.3, m); for (const s of [-1, 1]) { b.box(7.8, 2.4, z + s * 0.2, 0.16, 0.26, 0.14, c); b.box(7.4, 2.1, z + s * 0.3, 0.14, 0.16, 0.06, '#1b2128'); } }, i * 0.3, 0.12); } b.light(6.4, 2.4, -5.6, 5.4, HONEY, 0.7); b.light(6.4, 2.4, -10, 5.4, HONEY, 0.6);
  for (const z of [-2.4, -9.4]) { b.box(7.3, 2.5, z, 0.5, 0.12, 0.12, IRON); b.box(7.06, 2.1, z, 0.3, 0.4, 0.3, IRON); b.glow(7.06, 2.14, z, 0.34, 0.26, 0.34, HONEY, 0.1); }
  const wx = 8.4, wz = -18; round(b, wx, 0, wz, 2.2, 0.9, ROCK[1]); round(b, wx, 0.9, wz, 2.4, 0.16, SAND); round(b, wx, 0.96, wz, 1.6, 0.14, '#2c4a5e'); for (const s of [-1, 1]) b.box(wx, 0.9, wz + s, 0.2, 2, 0.2, TIMBER); b.box(wx, 2.4, wz, 0.18, 0.18, 2, PLANK); b.move('swing', wx, 2.42, wz, () => { b.box(wx, 1.6, wz, 0.06, 0.8, 0.06, CREAM); b.box(wx, 1.3, wz, 0.4, 0.4, 0.4, PLANK); }); person(b, 'imp', '#e0a464', 'carry', 5.9, -13.6, -0.4); person(b, 'bones', '#c8b090', 'sweep', 6.1, -8.4, -0.8); roofing(b, wx, 2.9, wz, 1.8, 2.4, REDS[0], REDS[1], PLANK, { front: true });
  b.at(4.9, 0, -15.6, () => { b.box(0, 0.7, 0, 1.7, 0.16, 2.8, PLANK); for (const s of [-1, 1]) { b.box(s * 0.85, 0.7, 0, 0.12, 0.6, 2.8, TIMBER); b.box(s * 0.96, 0, -0.3, 0.16, 1.3, 0.8, TIMBER); b.box(s * 0.96, 0.25, -0.3, 0.16, 0.8, 1.3, TIMBER); b.box(s * 1, 0.5, -0.3, 0.16, 0.3, 0.3, GOLD); b.box(s * 0.5, 0.7, 2, 0.12, 0.12, 1.4, TIMBER); b.box(s * 0.5, 0, 2.6, 0.12, 0.8, 0.12, TIMBER); } for (const [x, y, z, s] of [[-0.4, 0.86, -0.8, 0.8], [0.4, 0.86, -0.5, 0.7], [-0.3, 0.86, 0.3, 0.7], [0.4, 0.86, 0.6, 0.8], [0, 1.4, -0.3, 0.7]]) pumpkin(b, x, y, z, s); }, 0.2);
  pumpkin(b, 4, 0, -12.4, 1); pumpkin(b, 5, 0, -12.8, 0.7); pumpkin(b, 5.4, 0, -20.6, 0.9); for (const [x, y, z] of [[5.6, 0, -3], [5.6, 0, -4.5], [5.6, 0.8, -3.8]]) { b.box(x, y, z, 1.1, 0.8, 1.4, HAY); b.box(x, y, z, 1.14, 0.82, 0.14, PLANK); }
  for (const z of [-20, -23.2]) b.box(4, 0, z, 0.16, 2.6, 0.16, TIMBER); b.box(4, 2.5, -21.6, 0.06, 0.06, 3.3, CREAM); b.soft(() => { for (let i = 0; i < 4; i++) b.box(4, 1.4 - (i % 2) * 0.3, -20.6 - i * 0.68, 0.07, 1.12 + (i % 2) * 0.3, 0.56, [CREAM, REDS[1], '#a8b8d0', GOLD][i]); }, 0.6);
};

export const castle: Place = {
  id: 'castle',
  sky(p) { // the last fire of the sunset behind cold stone
    p.bands(['#080c14', '#0b111b', '#0f1724', '#151f2f', '#1e293b', '#2b3346', '#403a48', '#6a4444', '#aa5636', '#e8883c']);
    p.stars(120, 74, '#4f6078', '#e0e4ec', 13);
    p.disc('#f0b060', 176, 96, 8.5); p.disc('#dc8848', 176, 96, 8.5, 2.5); for (const [x, y, w, h] of [[-4, -3, 3, 2], [3, 1, 2, 3], [-1, 4, 4, 1]]) p.r('#bc6a3a', 176 + x, 96 + y, w, h);
    for (const [x, y, w] of [[50, 92, 60], [130, 88, 40], [204, 86, 64], [250, 97, 50], [100, 100, 40]]) p.cloud('#3e3440', x, y, w, 1.5);
    p.ridge('#2e3a4c', 116, 22, 2, true); p.ridge('#222e3e', 120, 16, 5, true);
  },
  clouds: ['#2a3040', '#6a4240'],
  glow: 1.5, haze: '#3a4a60', above: '#7898bc', below: '#3a4050', sun: '#ffb06c', from: [0.5, 0.7, 0.5], floor: '#2c3a4a', lamp: '#ff8232', posts: [8, 4],
  ground(u, v) {
    const n = cloudy(u, v, 4, 6), fine = hash(Math.floor(u / 0.32), Math.floor(v / 0.32)), hot = cloudy(u, v, 6, 3) > 0.62 ? Math.abs(cloudy(u, v, 3, 9) - 0.5) : 1;
    if (u > 2.9 && hot < 0.02) return '#d8683a'; if (u > 2.9 && hot < 0.045) return '#5e3c3a';
    if (u > 2.6 && n > 0.34) { const row = Math.floor(v / 1.2), x = (u + (row % 2) * 0.7) % 1.44, y = v % 1.2; return x < 0.16 || y < 0.16 ? '#3a4654' : fine > 0.86 ? '#84909c' : ['#626e7c', '#6c7886', '#76828e'][Math.floor(hash(Math.floor((u + (row % 2) * 0.7) / 1.44), row) * 3)]; }
    return fine > 0.9 ? '#5c7a6c' : fine > 0.5 ? '#405a54' : '#364e4a' /* grass that grew between the stones */;
  },
  wet(u, v) { return u > 2.9 && cloudy(u, v, 6, 3) > 0.62 && Math.abs(cloudy(u, v, 3, 9) - 0.5) < 0.02 ? 1 : 0; },
  path(u, v) { const row = Math.floor(v / 0.96), x = (u + (row % 2) * 0.5) % 1.12, y = v % 0.96, k = hash(Math.floor((u + (row % 2) * 0.5) / 1.12), row); return x < 0.14 || y < 0.14 ? '#313e4c' : k > 0.7 ? '#6e7c8a' : k > 0.35 ? '#62707e' : '#566472'; },
  surface: 4,
  curb(b) { for (let i = 0; i < 12; i++) { b.box(0.22, 0, -i * 2 - 1, 0.44, 0.26, 1.94, ROCK[i % 2]); b.box(0.22, 0.26, -i * 2 - 0.6, 0.4, 0.22, 0.8, ROCK[1]); } for (let i = 0; i < 3; i++) { b.box(0.62, 0, -i * 8 - 4, 0.26, 0.8, 0.26, IRON); b.glow(0.62, 0.8, -i * 8 - 4, 0.26, 0.3, 0.26, FIRE, i * 0.15); b.light(0.62, 1, -i * 8 - 4, 3.8, FIRE, 0.85); } },
  stretches: [gate, garden, smithy, feast, chapel, training, river, wizard, stables, nest],
  skyline(b) {
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, n = i >> 1, x = s * (11 + n * 5 + b.random() * 2); if (i % 3 === 0) crystal(b, x, -88, 6 + b.random() * 3); else { const h = 9 + b.random() * 9, z = -92 - b.random() * 6; tower(b, x, z, 4.4, h, 4.4, i % 4 ? '#4a5767' : '#576677', SAND, [HOT, '#ff7a4a'], 0.3, 2); spire(b, x, h - 0.2, z, 5, 5.4, i % 4 === 1 ? ['#4a5a74', '#5f7a8c'] : ['#8f4454', '#b05e62']); } }
    for (const s of [-1, 1]) { b.glow(s * 12, -0.4, -78, 16, 0.3, 3, LAVA, 0, 0.8); for (let k = 0; k < 9; k++) b.glow(s * 41, k * 1.4 - 0.4, -83, 2.4 - k * 0.12, 1.4, 0.6, k % 2 ? LAVA : HOT, 0, 0.85); hill(b, s * 41, -86, 12, 6, 13, ['#26313d', '#2e3b4a', '#374759']); }
  },
  actors: [
    { // the keep and the dragon lying around it
      build(b) {
        b.at(0, 0, -5, () => { turret(b, 0, 0, 8, 18, REDS); turret(b, -8, 1, 5, 13); turret(b, 8, 1, 5, 14, TEALS); b.box(0, 0, 0.4, 16, 9, 3, ROCK[0]); });
        for (let i = 0; i < 22; i++) { const t = i / 21, x = 13 - t * 24, big = 1.6 + Math.sin(t * Math.PI) * 3.6; b.box(x, 0, 1 + Math.sin(t * 3) * 0.6, 1.8, big * 1.25, big * 1.2, i % 2 ? '#6f4a7e' : '#7d568c'); if (i % 2) b.box(x, big * 1.2, 1, 0.9, 1.1 + big * 0.14, 0.7, '#d09060'); b.box(x, 0, 1 + big * 0.62, 1.7, big * 0.6, 0.4, '#b88a90'); }
        for (let i = 0; i < 10; i++) b.box(14.6 + i * 0.9, i * 0.25, 1.4 + i * 0.1, 1.2, 1.4 - i * 0.1, 1.3 - i * 0.08, '#7d568c'); b.box(24, 2.4, 2.2, 1.4, 1.6, 0.6, '#d09060');
        for (let k = 0; k < 5; k++) b.box(3 + k * 1.5, 5 + k * 0.9, 1.6 - k * 0.4, 1.6, 3.6 - k * 0.5, 0.5, k % 2 ? '#8a5a80' : '#99688c'); // a folded wing
      },
      move(o, s) { perch(o, s, -17, -0.4, 0.8, -80); if (!s.calm) o.scale.y *= 1 + Math.sin(s.time * 0.9) * 0.01; }
    },
    { // its head, with the lid of one eye
      build(b) { b.box(0, 0, 0, 6.4, 3.8, 5, '#a070b4'); b.box(4.2, 0, 0.2, 4.4, 2.4, 3.8, '#b484c4'); b.box(4.6, 0, 0.3, 4, 0.9, 4, '#d8a8a8'); b.box(5.8, 2.2, 1.2, 0.8, 0.5, 0.6, '#4a3050'); for (const z of [-1.2, 1.6]) { b.box(-2.6, 3.4, z, 1, 1.2, 0.9, BONE); b.box(-3.4, 4.4, z, 1, 1.2, 0.8, BONE); b.box(-4.2, 5.2, z, 0.8, 1, 0.6, BONE); } b.box(-3.6, 0.4, 2, 2, 2.6, 1.4, '#6f4a7e'); b.box(1.4, 2, 2.52, 2, 0.24, 0.16, '#4a3050'); for (let i = 0; i < 4; i++) b.box(2.8 + i * 1.1, 0.7, 2.2, 0.4, 0.6, 0.2, BONE);
        for (let i = 0; i < 8; i++) { b.box(-2.6 - i * 0.9, -1.5 * (i + 1), -0.4, 3.8, 1.7, 3.6, i % 2 ? '#8a5e9c' : '#9a6cac'); b.box(-1.2 - i * 0.9, -1.5 * (i + 1), 1.2, 1.2, 1.5, 0.8, '#b88a90'); } }, // the neck stays under the ground until it looks up
      move(o, s) { const up = s.party; perch(o, s, -6.6 + up, -0.4 + up * 7, 1.05); o.rotation.z = up * 0.12 + (s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.07 * up); }
    },
    { build(b) { b.glow(1.4, 1.8, 2.6, 1.9, 1.3, 0.16, '#ffd060', 0); b.box(1.5, 1.8, 2.72, 0.4, 1.3, 0.1, '#2a1830'); b.glow(6, 2, 3, 0.5, 0.4, 0.3, HOT, 0); }, move(o, s) { const up = s.party; perch(o, s, -6.6 + up, -0.4 + up * 7, 1.05); o.rotation.z = up * 0.12 + (s.calm ? 0 : Math.sin(s.beat * Math.PI / 4) * 0.07 * up); o.visible = up > 0.03; } },
    { // and it hums a warm cloud of sparks, never a real fire
      build(b) { for (let i = 0; i < 16; i++) { const t = i / 15; b.glow(1 + t * 9, Math.sin(i * 2.4) * t * 3.2, Math.cos(i * 1.7) * t * 2, 0.8 + t * 1.3, 0.8 + t * 1.3, 0.6, [HOT, '#ffc060', LAVA][i % 3], 0, 1.05 - t * 0.35); } },
      move(o, s) { const up = s.party; perch(o, s, 2.4 + up, 1 + up * 8.4, 0.62 * Math.max(0.01, up) * (s.calm ? 1 : 0.86 + 0.14 * Math.sin(s.beat * Math.PI / 4)), -75); o.rotation.z = 0.3; o.visible = up > 0.05; }
    }
  ],
  folk: ['imp', 'ember', 'bones'], tints: ['#c0605a', '#e0a464', '#8fa4bc', '#d8c8a8'],
  air: { kind: 'rise', colors: ['#ff9a50', '#ffc870'], count: 130, size: 0.07 }, flyers: '#2a3747',
  boards: ['#384554', '#546577', '#ff9a4a'],
  stage(b) {
    wall(b, 0, -5, 27, 9.6, 0.8); for (const x of [-9.6, -5.4, 5.4, 9.6]) { b.box(x, 1.4, -4.4, 2.4, 5.4, 0.16, IRON); b.box(x, 6.6, -4.4, 1.5, 0.9, 0.16, IRON); for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) b.glow(x - 0.5 + c, 1.7 + r * 1, -4.3, 0.84, 0.84, 0.1, [HOT, '#c06a8a', '#8a6ac0', '#e0a050'][(r + c * 2 + (x > 0 ? 1 : 0)) % 4], 0.05 + r * 0.14, 0.8); } // painted windows
    for (const s of [-1, 1]) { turret(b, s * 13, -3.4, 3.4, 11.4, REDS); banner(b, s * 7.5, 9.4, -4.44, 4); b.at(s * 11, 0, 0.6, () => brazier(b, 0, 0, 1.7, 0.02)); }
    for (let i = 0; i < 5; i++) b.box(0, 9.6 + i * 0.9, -4.6, 9 - i * 1.7, 0.92, 1, ROCK[i % 2]); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) b.box(s * (2.6 + k * 0.9), 9 + k * 0.8, -3.8, 0.9, 0.9, 0.8, BONE); b.glow(0, 9.8, -3.9, 1.8, 1.8, 0.3, '#ffc060', 0.1);
  }
};
