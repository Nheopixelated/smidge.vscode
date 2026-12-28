// Builds the scenery of a place out of colored boxes. A whole stretch of roadside becomes one mesh, and the light
// of its lanterns is painted onto everything while building, so hundreds of lanterns cost nothing while you play.
import * as THREE from 'three';
import type { Block } from '../blocks';

export const LONG = 24; // length of one stretch of roadside
export const WIDE = 35.84; // how far it reaches from the road
export const PX = 0.16; // size of one pixel on the ground
export const GW = Math.round(WIDE / PX), GH = Math.round(LONG / PX);

export const noise = (n: number) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
export const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a: number, n: number) => ((a % n) + n) % n;
// Soft noise that repeats along the road, so every stretch fits to every other one
export const cloudy = (u: number, v: number, size: number, seed = 0) => {
  const rows = Math.max(1, Math.round(LONG / size)), x = u / size, y = (v / LONG) * rows, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const at = (i: number, j: number) => hash(x0 + i + seed * 17, mod(y0 + j, rows) + seed * 31), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (at(0, 0) * (1 - sx) + at(1, 0) * sx) * (1 - sy) + (at(0, 1) * (1 - sx) + at(1, 1) * sx) * sy;
};

const known = new Map<string, number>();
export const rgb = (color: string) => { let c = known.get(color); if (c === undefined) known.set(color, (c = parseInt(color.slice(1), 16))); return c; };
// A shade can only make things darker, so a brighter one goes into the color itself
const brighter = (c: number, shade: number) => { const k = shade ** (1 / 2.2), up = (v: number) => Math.min(255, Math.round(v * k)); return (up(c >> 16) << 16) | (up((c >> 8) & 255) << 8) | up(c & 255); };

// How a thing keeps time with the music. The graphics card does it (dance in paint.ts), so it costs nothing while you play
export const MOVE = { swing: 1, spin: 2, step: 3, hop: 4, toss: 5, puff: 6, pump: 7, bob: 8, drop: 9, turn: 10, strike: 11 } as const;
// What a light does: swell with the kick drum, burn on, breathe slowly, blink with the snare, run along a row, or burn like a fire
export const MOOD = { lamp: 0, steady: 1, breathe: 2, blink: 3, chase: 4, fire: 5 } as const;
export type Move = keyof typeof MOVE;
export type Mood = keyof typeof MOOD;
export const ARM = 25.4, KINDS = 12; // corners are at most 5 units away from the point they move around

const SIZE = 15; // numbers per box: x y z w h d color cos sin glow strength sway move shade still
interface Lamp { x: number; y: number; z: number; r: number; color: number; power: number }

export class Builder {
  private boxes: number[] = [];
  readonly lamps: Lamp[] = [];
  private ox = 0; private oy = 0; private oz = 0; private cos = 1; private sin = 0; private scale = 1;
  private sway = 0;
  private turnOf = 0; // which movement, counted from 1
  private moves: { kind: number; x: number; y: number; z: number; reach: number; turn: number; own: number }[] = [];
  private mood = 0;
  private seed = 1;
  // fixed: scenery on the horizon, which doesn't grow out of the ground as you come closer.
  // star: a landmark. The haze leaves it alone, so you see what it does
  constructor(readonly fixed = false, readonly star = false) {}

  random() { return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647; }
  reseed(n: number) { this.seed = 1 + Math.floor(noise(n) * 2147483000); return this; }
  pick<T>(list: readonly T[]) { return list[Math.floor(this.random() * list.length)]; }

  // Everything drawn inside `draw` is moved, turned and scaled together
  at(x: number, y: number, z: number, draw: () => void, turn = 0, scale = 1) {
    const old = [this.ox, this.oy, this.oz, this.cos, this.sin, this.scale] as const;
    const [px, pz] = this.spin(x * this.scale, z * this.scale), c = Math.cos(turn), s = Math.sin(turn);
    this.ox += px; this.oy += y * this.scale; this.oz += pz;
    [this.cos, this.sin] = [this.cos * c - this.sin * s, this.sin * c + this.cos * s];
    this.scale *= scale;
    draw();
    [this.ox, this.oy, this.oz, this.cos, this.sin, this.scale] = old;
  }
  private spin(x: number, z: number) { return [x * this.cos + z * this.sin, -x * this.sin + z * this.cos]; }

  // x and z are the middle, y is the bottom, just like everywhere else
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, shade = 1) { this.add(x, y, z, w, h, d, color, 0, 0, shade); }
  // Something that shines. It wakes up when the world is `when` awake (0 = always, 1 = only at the very top)
  glow(x: number, y: number, z: number, w: number, h: number, d: number, color: string, when = 0.2, strength = 1) { this.add(x, y, z, w, h, d, color, 0.02 + when * 0.96, strength, 1); }
  // Light that falls on everything near it
  light(x: number, y: number, z: number, r: number, color: string, power = 1) {
    const s = this.scale, [px, pz] = this.spin(x * s, z * s);
    this.lamps.push({ x: this.ox + px, y: this.oy + y * s, z: this.oz + pz, r: r * s, color: rgb(color), power });
  }
  // Leaves, flags and other things that move in the wind
  soft(draw: () => void, much = 1) { const old = this.sway; this.sway = much; draw(); this.sway = old; }
  // Everything in `draw` moves around the point x, y, z, in time with the music. Hopping, flying and bobbing things need
  // no point, but `reach`: how high. `own` is 0 to 0.9: from 0.5 on it answers the other beat.
  // axis: a wheel or a sign turns in the plane it faces; -PI/2 makes it one that faces the road
  move(kind: Move, x: number, y: number, z: number, draw: () => void, own = Math.floor(noise(x * 3.7 + z * 1.3 + this.oz + this.ox * 0.7) * 10) / 10, reach = 0, axis = 0) {
    const s = this.scale, [px, pz] = this.spin(x * s, z * s), old = this.turnOf;
    this.moves.push({ kind: MOVE[kind], x: this.ox + px, y: this.oy + y * s, z: this.oz + pz, reach: reach * s, turn: ((Math.atan2(this.sin, this.cos) + axis) / (Math.PI * 2) + 2) % 1, own: Math.min(9, Math.floor(own * 10 + 1e-6)) });
    this.turnOf = this.moves.length; draw(); this.turnOf = old;
  }
  hop(draw: () => void, high = 0.3, own?: number) { this.move('hop', 0, 0, 0, draw, own, high); }
  // How the lights in `draw` behave
  lights(mood: Mood, draw: () => void) { const old = this.mood; this.mood = MOOD[mood]; draw(); this.mood = old; }
  list(blocks: Block[]) { for (const [x, y, z, w, h, d, c] of blocks) this.box(x, y, z, w, h, d, c); }

  private add(x: number, y: number, z: number, w: number, h: number, d: number, color: string, glow: number, strength: number, shade: number) {
    const s = this.scale, [px, pz] = this.spin(x * s, z * s);
    this.boxes.push(this.ox + px, this.oy + y * s, this.oz + pz, w * s, h * s, d * s, shade > 1 ? brighter(rgb(color), shade) : rgb(color), this.cos, this.sin, glow, strength, this.sway, this.turnOf + this.mood / 10, Math.min(1, shade), this.star ? 0.8 : this.fixed ? 1 : 0);
  }
  get count() { return this.boxes.length / SIZE; }

  // Where things stand, to draw a soft dark edge around their feet on the ground
  feet(each: (x: number, z: number, w: number, d: number) => void) {
    const { boxes } = this;
    for (let i = 0; i < boxes.length; i += SIZE) {
      if (boxes[i + 1] > 0.3 || boxes[i + 4] < 0.12 || boxes[i + 9]) continue;
      const w = boxes[i + 3], d = boxes[i + 5], c = Math.abs(boxes[i + 7]), s = Math.abs(boxes[i + 8]);
      each(boxes[i], boxes[i + 2], w * c + d * s, w * s + d * c);
    }
  }

  // Nobody ever looks from behind or below, so those sides are left out
  geometry(): THREE.BufferGeometry {
    const { boxes, lamps } = this, n = boxes.length / SIZE;
    const place = new Float32Array(n * 60), normal = new Int8Array(n * 80), tint = new Uint8Array(n * 80), fx = new Uint8Array(n * 80), lit = new Uint8Array(n * 80), arm = new Int8Array(n * 80);
    const index = new Uint32Array(n * 30);
    let v = 0, q = 0, far = 0, high = 0;
    for (let i = 0; i < boxes.length; i += SIZE) {
      const x = boxes[i], y = boxes[i + 1], z = boxes[i + 2], w = boxes[i + 3] / 2, h = boxes[i + 4], d = boxes[i + 5] / 2, color = boxes[i + 6], c = boxes[i + 7], s = boxes[i + 8], glow = boxes[i + 9];
      const move = this.moves[Math.floor(boxes[i + 12]) - 1], mood = Math.round((boxes[i + 12] % 1) * 10);
      const near: Lamp[] = [], reach = Math.hypot(w, d) + h;
      if (!glow) for (const l of lamps) if (Math.abs(l.x - x) < l.r + reach && Math.abs(l.z - z) < l.r + reach) near.push(l);
      for (const side of SIDES) {
        const nx = side.n[0] * c + side.n[2] * s, ny = side.n[1], nz = -side.n[0] * s + side.n[2] * c;
        if (nz < -0.3) continue;
        for (const [a, b, e] of side.at) {
          const lx = a * w, lz = e * d, px = x + lx * c + lz * s, py = y + (b > 0 ? h : 0), pz = z - lx * s + lz * c;
          place[v * 3] = px; place[v * 3 + 1] = py; place[v * 3 + 2] = pz;
          far = Math.max(far, Math.abs(px), Math.abs(pz)); high = Math.max(high, py);
          const o = v * 4;
          normal[o] = nx * 127; normal[o + 1] = ny * 127; normal[o + 2] = nz * 127;
          tint[o] = color >> 16; tint[o + 1] = (color >> 8) & 255; tint[o + 2] = color & 255; tint[o + 3] = glow ? Math.min(255, boxes[i + 10] * 170) : 255 * boxes[i + 13];
          fx[o] = Math.round(glow * 255); fx[o + 1] = boxes[i + 11] * Math.min(1, py / 3) * 255; fx[o + 2] = mood * 20; fx[o + 3] = boxes[i + 14] * 255;
          let r = 0, g = 0, bl = 0;
          for (const l of near) {
            const dx = l.x - px, dy = l.y - py, dz = l.z - pz, dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (dist >= l.r) continue;
            const falls = (1 - dist / l.r) ** 2 * l.power * (0.35 + 0.65 * Math.max(0, (dx * nx + dy * ny + dz * nz) / (dist + 0.01)));
            r += (l.color >> 16) * falls; g += ((l.color >> 8) & 255) * falls; bl += (l.color & 255) * falls;
          }
          lit[o] = Math.min(255, r); lit[o + 1] = Math.min(255, g); lit[o + 2] = Math.min(255, bl);
          if (move) {
            const lift = move.reach > 0, at = (v: number) => Math.max(-127, Math.min(127, Math.round(v * ARM)));
            arm[o] = lift ? 0 : at(px - move.x); arm[o + 1] = at(lift ? move.reach : py - move.y); arm[o + 2] = lift ? 0 : at(pz - move.z); arm[o + 3] = move.kind + KINDS * move.own; lit[o + 3] = move.turn * 255;
          }
          v++;
        }
        index[q++] = v - 4; index[q++] = v - 3; index[q++] = v - 2; index[q++] = v - 4; index[q++] = v - 2; index[q++] = v - 1;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(place.slice(0, v * 3), 3));
    for (const [name, data] of [['normal', normal], ['tint', tint], ['fx', fx], ['lit', lit]] as const) g.setAttribute(name, new THREE.BufferAttribute(data.slice(0, v * 4), 4, true));
    g.setAttribute('arm', new THREE.BufferAttribute(arm.slice(0, v * 4), 4)); // whole numbers from -127 to 127
    g.setIndex(new THREE.BufferAttribute(index.slice(0, q), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(far * 1.42, high) + 1);
    return g;
  }
}
const SIDES: { n: [number, number, number]; at: [number, number, number][] }[] = [
  { n: [0, 0, 1], at: [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], at: [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]] },
  { n: [-1, 0, 0], at: [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]] },
  { n: [1, 0, 0], at: [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [0, 1, 0], at: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] }
];

// What the ground looks like at a spot: u is the distance from the road, v the way along it. The alpha of the color is how wet it is
export type Paint = (u: number, v: number) => string;
export interface Dirt { color: Uint8Array; light: Uint8Array }

export function* paintGround(paint: Paint, wet?: (u: number, v: number) => number): Generator<void, Uint8Array> {
  const out = new Uint8Array(GW * GH * 4);
  for (let y = 0; y < GH; y++) { if (y % 12 === 0) yield; for (let x = 0; x < GW; x++) {
    const u = (x + 0.5) * PX, v = (y + 0.5) * PX, c = rgb(paint(u, v)), o = (y * GW + x) * 4;
    out[o] = c >> 16; out[o + 1] = (c >> 8) & 255; out[o + 2] = c & 255; out[o + 3] = wet ? wet(u, v) * 255 : 0;
  } }
  return out;
}

// Adds the shadows at the feet of things, and the light of the lanterns
export function finishGround(b: Builder, color: Uint8Array, light: Uint8Array) {
  b.feet((x, z, w, d) => {
    const x0 = Math.max(0, Math.floor((x - w / 2) / PX - 1)), x1 = Math.min(GW - 1, Math.floor((x + w / 2) / PX + 1)), y0 = Math.max(0, Math.floor((-z - d / 2) / PX - 2)), y1 = Math.min(GH - 1, Math.floor((-z + d / 2) / PX + 1));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const o = (py * GW + px) * 4;
      if (light[o + 3]) continue; // one shadow is enough
      light[o + 3] = 1;
      color[o] *= 0.62; color[o + 1] *= 0.62; color[o + 2] *= 0.68;
    }
  });
  for (const l of b.lamps) {
    const x0 = Math.max(0, Math.floor((l.x - l.r) / PX)), x1 = Math.min(GW - 1, Math.ceil((l.x + l.r) / PX)), y0 = Math.max(0, Math.floor((-l.z - l.r) / PX)), y1 = Math.min(GH - 1, Math.ceil((-l.z + l.r) / PX));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const dx = (px + 0.5) * PX - l.x, dz = (py + 0.5) * PX + l.z, dist = Math.sqrt(dx * dx + dz * dz + l.y * l.y * 0.5);
      if (dist >= l.r) continue;
      const edge = Math.min(1, Math.min(py, GH - 1 - py) / 10); // never cut off where two stretches meet
      const falls = Math.round((1 - dist / l.r) ** 2 * 10 * edge) / 10 * l.power, o = (py * GW + px) * 4; // in steps, like pixel art
      light[o] = Math.min(255, light[o] + (l.color >> 16) * falls); light[o + 1] = Math.min(255, light[o + 1] + ((l.color >> 8) & 255) * falls); light[o + 2] = Math.min(255, light[o + 2] + (l.color & 255) * falls);
    }
  }
}
