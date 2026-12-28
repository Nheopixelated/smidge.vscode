// What a place is made of. Each place is one file with only shapes and colors in it; world.ts brings them to life.
import * as THREE from 'three';
import type { SectionKind } from '../../music/song';
import { noise, type Builder, type Paint } from './build';

export type PlaceId = 'market' | 'forest' | 'neon' | 'toys' | 'castle' | 'sky' | 'street';
// How awake and how loud everything is right now
// beat counts from the start of the section, flow never jumps back. swell and snap are the soft answers to kick and snare, 0 to about 0.3. force: how wild the music is
export interface Show { time: number; beat: number; flow: number; wake: number; party: number; power: number; cheer: number; swell: number; snap: number; force: number; section: SectionKind | null; calm: boolean; stage: boolean }
export interface Actor { build(b: Builder): void; move?(o: THREE.Object3D, s: Show): void } // a big thing on the horizon that moves by itself
export type FolkKind = 'puff' | 'fan' | 'scruff' | 'capling' | 'sprig' | 'moth' | 'boxbot' | 'telly' | 'brolly' | 'windup' | 'duckling' | 'knight' | 'imp' | 'ember' | 'bones' | 'cloudlet' | 'pilot' | 'kite' | 'alleycat' | 'rat' | 'hoodie';
export interface Air { kind: 'drift' | 'rain' | 'rise' | 'fall'; colors: [string, string]; count: number; size: number }

// Where a landmark stands. Beside the road only a narrow window above its far end is never hidden by houses, so it stands there,
// next to the moon. In front of the singer's stage it moves out to the side instead
export const perch = (o: THREE.Object3D, s: Show, x: number, y: number, size: number, z = -76) => { o.position.set(s.stage ? x + Math.sign(x) * 21 : x, s.stage ? y + 4 : y, z); o.scale.setScalar(size); };

export interface Place {
  id: PlaceId;
  sky(p: Sky): void;
  clouds?: [string, string]; // two colors of thin clouds that drift by
  haze: string; // what far away things fade into
  above: string; below: string; sun: string; from: [number, number, number]; // the light that is always there
  floor: string; // the ground beyond the last house
  ground: Paint; wet?: (u: number, v: number) => number;
  path: Paint; // under the runner, in front of the stage, and on to the horizon
  surface: number; // what the road is made of, see highway.ts
  curb(b: Builder): void;
  stretches: ((b: Builder) => void)[]; // pieces of roadside, 24 long. x is the distance from the road, z goes from 0 to -24
  skyline(b: Builder): void;
  actors: Actor[];
  folk: [FolkKind, FolkKind, FolkKind];
  tints: string[];
  air: Air;
  flyers: string; // color of the birds, bats or paper planes far away
  stage(b: Builder): void; // what is built around the singer. z = 0 is where he stands
  boards: [string, string, string]; // the stage: front, floor edge, lamps
  lamp: string; // light on Smidge
  pool?: string; // light of the lamps on the path and on people, if it isn't the same
  glow?: number; // how much its lamps light up around them, compared with the light that is always there. 1 is normal
  thick?: number; // how soon far things fade away. 1 is normal
  posts?: [number, number]; // the small lamps at the edge of the path: how far apart, and where the first one stands
}

// The evening sky, painted in pixels. One unit is one unit of the world. Row 115 is the horizon, and while you play you see rows 88 and down
export class Sky {
  readonly canvas = document.createElement('canvas');
  private c: CanvasRenderingContext2D;
  constructor() { this.canvas.width = 640; this.canvas.height = 300; this.c = this.canvas.getContext('2d')!; }
  r(color: string, x: number, y: number, w: number, h = w) { this.c.fillStyle = color; this.c.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); }
  // From the top to the horizon, with speckled edges between two colors
  bands(colors: string[], until = 124) {
    const h = until / colors.length;
    colors.forEach((color, i) => { this.r(color, 0, i * h, 320, 150); if (i) for (let x = 0; x < 320; x += 1) { this.r(color, x + 0.5 * (i % 2), i * h - 0.5, 0.5); if (x % 2) this.r(color, x, i * h - 1, 0.5); } });
  }
  stars(n: number, low: number, dim: string, bright: string, seed = 1) { for (let i = 0; i < n; i++) { const x = noise(i + seed) * 320, y = noise(i + seed + 400) * low; this.r(i % 6 ? dim : bright, x, y, i % 23 ? 0.5 : 1); } }
  disc(color: string, cx: number, cy: number, r: number, from = -r, to = r) { for (let y = Math.max(-r, from); y < Math.min(r, to); y += 0.5) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)) * 2) / 2; this.r(color, cx - w, cy + y, w * 2, 0.5); } }
  cloud(color: string, x: number, y: number, w: number, h = 1) { this.r(color, x, y, w, h); this.r(color, x + w * 0.14, y - h * 0.8, w * 0.5, h); this.r(color, x + w * 0.3, y - h * 1.5, w * 0.24, h); this.r(color, x + w * 0.5, y + h * 0.8, w * 0.36, h * 0.6); }
  // A row of far hills, or mountains if `sharp`
  ridge(color: string, base: number, tall: number, seed: number, sharp = false) {
    for (let x = 0; x < 320; x += 0.5) {
      const h = sharp ? Math.abs(((x + seed * 13) % 34) / 17 - 1) * tall * (0.6 + 0.4 * noise(Math.floor((x + seed * 13) / 34) + seed)) + Math.abs(((x + seed * 7) % 13) / 6.5 - 1) * tall * 0.2 : (Math.sin(x / 27 + seed) + Math.sin(x / 11 + seed * 2) * 0.45 + 1.4) * tall * 0.35;
      this.r(color, x, base - Math.floor(h * 2) / 2, 0.5, 60);
    }
  }
}

// A tall building far away: plain walls, and windows of light on the two sides you can see
export function tower(b: Builder, x: number, z: number, w: number, h: number, d: number, wall: string, cap: string, glass: readonly string[], lit = 0.3, step = 1.25, y = -0.5) {
  b.box(x, y, z, w, h, d, wall); b.box(x, y + h, z, w + 0.4, 0.4, d + 0.4, cap);
  const inner = x > 0 ? -1 : 1, rows = Math.floor((h - 1.4) / step), n = Math.floor((w - 0.5) / 0.95), m = Math.floor((d - 0.5) / 0.95);
  for (let r = 0; r < rows; r++) {
    if (b.random() < 0.18) continue; // some floors have gone to bed
    for (let i = 0; i < n; i++) if (b.random() < lit) b.glow(x + (i - (n - 1) / 2) * 0.95, y + 1.1 + r * step, z + d / 2, 0.42, 0.55, 0.08, b.pick(glass), b.random(), 0.75);
    for (let i = 0; i < m; i++) if (b.random() < lit * 0.8) b.glow(x + (inner * w) / 2, y + 1.1 + r * step, z + (i - (m - 1) / 2) * 0.95, 0.08, 0.55, 0.42, b.pick(glass), b.random(), 0.6);
  }
}
