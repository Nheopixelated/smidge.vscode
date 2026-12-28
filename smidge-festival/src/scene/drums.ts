// What you play on, built from boxes like a small drum maker would: the drums that come towards you, the ribbons of the
// long notes, the frames of the pads. Only shapes and paint in here, highway.ts and effects.ts bring them to life.
import * as THREE from 'three';
import { blockGeometry, type Block } from './blocks';

export const CELL = 0.19; // one big pixel on the road
const HALF = CELL / 2; // the signs on the drums need a finer brush
export const CREAM = '#f0dcb4'; // as bright as paper may be without glowing
const INK = '#1d1122';

// Who decides the color of a box: the box itself, the lane, or whatever is easy to read on the lane's color
export const OWN = 0, LANE_COLOR = 1, SIGN = 2;
export type Piece = [...Block, number?];

// Every side of a box gets its own shade, so shapes are clear without any light. lean: the back stands higher than the front,
// because you look at the drums from so low that a flat one would hide its sign
export function carve(pieces: Piece[], lean = 0) {
  const g = blockGeometry(pieces.map((p) => p.slice(0, 7) as Block)), { position, normal, color } = g.attributes, part = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const up = normal.getY(i), shade = up > 0.5 ? 1 : up < -0.5 ? 0.4 : Math.abs(normal.getZ(i)) > 0.5 ? 0.72 : 0.55;
    color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade);
    part[i] = pieces[Math.floor(i / 24)][7] ?? OWN; // a box has 24 corners
    if (lean) position.setY(i, position.getY(i) * (1 - position.getZ(i) * lean));
  }
  g.setAttribute('part', new THREE.BufferAttribute(part, 1));
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  return g;
}

// One sign per lane, so you can tell them apart without their colors: star, spark, moon, wave, and a sun for the fifth
export const SIGNS = [
  ['..#..', '#####', '.###.', '.###.', '#...#'],
  ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  ['.###.', '##...', '#....', '##...', '.###.'],
  ['###..', '..###', '.....', '###..', '..###'],
  ['#.#.#', '.###.', '##.##', '.###.', '#.#.#']
];
// Neighbours in a row become one box
export function drawn(rows: string[], y: number, z: number, w: number, d: number, high: number, color: string, part = OWN): Piece[] {
  const out: Piece[] = [], wide = rows[0].length;
  rows.forEach((row, j) => { for (const m of row.matchAll(/#+/g)) out.push([(m.index + m[0].length / 2 - wide / 2) * w, y, z + (j - (rows.length - 1) / 2) * d, m[0].length * w, high, d, color, part]); });
  return out;
}

export const DRUM = { wide: 1, deep: 0.72, lean: 0.95 };
// A box with its corners cut off by one pixel: as round as a drum gets in here
const round = (y: number, z: number, w: number, high: number, d: number, color: string, part = OWN, cut = HALF): Piece[] => [[0, y, z, w, high, d - cut * 2, color, part], [0, y, z, w - cut * 2, high, d, color, part]];
export const drumShape = (lane: number) => carve([
  ...round(0, 0, DRUM.wide, 0.05, DRUM.deep, '#0d0812'), // the dark line around it
  ...round(0.05, 0, 0.95, 0.16, 0.67, '#33202e'), // wood
  ...round(0.09, 0, 0.956, 0.08, 0.676, '#e4e4e4', LANE_COLOR), // painted band, all you see of it far away
  ...[-0.28, 0, 0.28].map((x): Piece => [x, 0.07, 0.336, 0.05, 0.12, 0.016, '#33202e']), // cords
  ...round(0.21, 0.01, 0.95, 0.035, 0.65, CREAM), // the hoop
  ...round(0.21, 0.035, 0.85, 0.04, 0.55, '#ffffff', LANE_COLOR), // skin
  ...drawn(SIGNS[lane], 0.25, 0.04, 0.1, 0.092, 0.01, '#ffffff', SIGN)
], DRUM.lean);

// A note that is gone: the same drum with its skin fallen in. No color, no sign
export const deadShape = () => carve([
  ...round(0, 0, 0.95, 0.04, 0.66, '#17131d'), ...round(0.04, 0, 0.88, 0.02, 0.6, '#4a4554'), ...round(0.06, 0, 0.7, 0.003, 0.42, '#25212c'), [0.12, 0.06, 0, 0.09, 0.01, 0.42, '#4a4554']
]);

// The end of a long note: a stick the ribbon is sewn to, with a knob on both sides. Flat, pale and without a sign, so never a drum
export const capShape = () => carve([
  [0, 0, 0, 0.99, 0.05, 0.42, '#0d0812'],
  [0, 0.05, 0, 0.72, 0.1, 0.24, CREAM],
  [0, 0.15, 0, 0.72, 0.004, 0.08, '#8a5f46'],
  ...[-1, 1].map((x): Piece => [x * 0.385, 0.05, 0, 0.19, 0.19, 0.36, '#ffffff', LANE_COLOR])
], 0.5);

// Two notes at once are tied together. The rope is stretched to the right length, its knot is not
export const ropeShape = () => carve(Array.from({ length: 10 }, (_, i): Piece => [(i + 0.5) / 10 - 0.5, i % 2 ? 0 : 0.01, 0, 0.1, 0.06, 0.07, i % 2 ? '#e2c08a' : '#a67c4e']));
export const knotShape = () => carve([[0, -0.03, 0, 0.2, 0.16, 0.14, '#f0d29c'], [-0.07, -0.05, 0.08, 0.05, 0.1, 0.05, '#c99a62'], [0.07, -0.05, 0.08, 0.05, 0.1, 0.05, '#c99a62']]);

// The pads: a wooden frame with a hoop in the lane's color, and a skin of its own that can go down
export const PAD = { wide: 1.09, deep: 0.94 };
export const frameShape = () => carve([
  [0, 0, 0, PAD.wide, 0.012, PAD.deep, '#150d1a'], // hollow, so the skin has room to go down
  ...[-1, 1].flatMap((s): Piece[] => [
    [0, 0, s * 0.41, PAD.wide, 0.09, 0.12, '#150d1a'], [s * 0.485, 0, 0, 0.12, 0.09, 0.7, '#150d1a'],
    [0, 0.09, s * 0.4, 1.03, 0.1, 0.11, '#ffffff', LANE_COLOR], [s * 0.46, 0.09, 0, 0.11, 0.1, 0.7, '#ffffff', LANE_COLOR],
    [s * 0.455, 0.09, 0.395, 0.16, 0.14, 0.15, '#6d4632'], [s * 0.455, 0.09, -0.395, 0.16, 0.14, 0.15, '#6d4632']
  ])
]);
export const skinShape = (lane: number) => carve([[0, 0, 0, 0.82, 0.06, 0.7, '#8e8e8e', LANE_COLOR], ...drawn(SIGNS[lane], 0.06, 0, 0.115, 0.1, 0.008, '#ffffff', LANE_COLOR)]);
// The key hangs in front of its pad on a wooden tag. 1 wide, made as wide as its word
export const tagShape = () => carve([[0, -0.03, 0, 1.06, 0.05, 0.36, '#150d1a'], [0, 0, 0, 1, 0.05, 0.31, '#5a3a2c'], [0, 0.05, -0.135, 1, 0.012, 0.04, '#7d533a']]);

// What pops out of a pad when you hit it. All inside one lane, and flat, so the next note is never hidden
const corner = (long: number, thick: number): Piece[] => [-1, 1].flatMap((x) => [-1, 1].flatMap((z): Piece[] => [
  [x * (0.56 - long / 2), 0, z * 0.52, long, 0.05, thick, '#ffffff', LANE_COLOR], [x * (0.56 - thick / 2), 0, z * (0.52 - long / 2), thick, 0.05, long, '#ffffff', LANE_COLOR]
]));
export const MARKS = {
  perfect: () => carve([...corner(0.28, HALF), ...[[-0.24, 0.13], [0, 0.24], [0.24, 0.13]].map(([x, d]): Piece => [x, 0, -0.62 - d / 2, HALF, 0.05, d, '#ffffff', LANE_COLOR])]), // a small crown
  great: () => carve(corner(0.19, 0.07)),
  good: () => carve([-1, 1].map((x): Piece => [x * 0.525, 0, 0, 0.06, 0.05, 0.28, '#ffffff', LANE_COLOR])),
  knot: () => carve(drawn(['##...##', '#######', '..###..', '#######', '##...##'], 0, 0, 0.11, 0.09, 0.06, '#ffffff', LANE_COLOR)) // a bow
};
export const stoneShape = () => carve([[0, 0, 0, 1, 1, 1, '#ffffff', LANE_COLOR]]); // one pixel of the star at the end of a perfect song

// ---------- Paint ----------
// Bright colors would glow by themselves. Light is for what you hit, so everything stays just below that
export function matte(c: THREE.Color, most = 0.72) { const light = lightOf(c); return light > most ? c.multiplyScalar(most / light) : c; }
export const lightOf = (c: THREE.Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

// No light and no shadow, only the colors that were painted on. Far away things start dark, so they come up instead of popping in
export function paint(options: { fog?: boolean; dim?: THREE.IUniform; reach?: THREE.IUniform } = {}) {
  return new THREE.ShaderMaterial({
    vertexColors: true, fog: options.fog ?? false,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTint: { value: new THREE.Color('#ffffff') }, uDim: options.dim ?? { value: 1 }, uReach: options.reach ?? { value: 999 }, uInk: { value: new THREE.Color(INK) }, uCream: { value: new THREE.Color(CREAM) } },
    vertexShader: `
      attribute float part; uniform vec3 uTint, uInk, uCream; uniform float uDim, uReach; varying vec3 vPaint;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = vec4(position, 1.0); vec3 lane = uTint;
        #ifdef USE_INSTANCING
          world = instanceMatrix * world;
        #endif
        #ifdef USE_INSTANCING_COLOR
          lane *= instanceColor;
        #endif
        world = modelMatrix * world;
        vec3 sign = dot(lane, vec3(0.2126, 0.7152, 0.0722)) > 0.12 ? uInk : uCream; // a dark lane color gets a pale sign
        vPaint = (part < 0.5 ? color : part < 1.5 ? color * lane : sign) * uDim * (0.3 + 0.7 * clamp((uReach + world.z) / (uReach * 0.2), 0.0, 1.0));
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec3 vPaint;
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(vPaint, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
}

// The ribbon of a long note is woven. Its threads belong to the note and travel with it.
// span: where it begins and ends on the road, and how it is: 0 on its way, 1 held, 2 let go too early
export const RIBBON = 0.76; // four big pixels wide
export const ribbonPaint = (reach: THREE.IUniform, speed: THREE.IUniform) => new THREE.ShaderMaterial({
  uniforms: { uReach: reach, uSpeed: speed },
  vertexShader: `
    attribute vec3 span; varying vec3 vSpan, vTint; varying vec2 vPlace; varying float vSide;
    void main() {
      vec4 world = instanceMatrix * vec4(position, 1.0);
      vSpan = span; vTint = instanceColor; vPlace = vec2(position.x * ${RIBBON.toFixed(2)}, world.z); vSide = normal.y;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * world;
    }`,
  fragmentShader: `
    uniform float uReach, uSpeed; varying vec3 vSpan, vTint; varying vec2 vPlace; varying float vSide;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9358.5453); }
    void main() {
      float row = floor((vPlace.y - vSpan.y) / ${CELL}), col = floor(vPlace.x / ${CELL}), edge = ${(RIBBON / 2).toFixed(2)} - abs(vPlace.x), ahead = -vPlace.y;
      if (vSpan.z > 1.5 && vSpan.x - vPlace.y < ${CELL} * floor(hash(vec2(col, 3.0)) * 4.0)) discard; // torn off
      // Threads go over and under. Far away, and when they fly past, they melt into one color
      float clear = (1.0 - smoothstep(12.0, 26.0, ahead)) * (1.0 - 0.75 * smoothstep(20.0, 38.0, uSpeed));
      float over = mod(floor(row / 2.0) + col, 2.0);
      float weave = edge < ${CELL} ? 0.86 : 0.55 + (over - 0.5) * 0.24 * clear;
      vec3 color = vTint * (edge < 0.05 || vSide < 0.5 ? 0.16 : weave);
      // The part that runs into the drum you hold is warm
      float lit = vSpan.z > 0.5 && vSpan.z < 1.5 ? exp(-floor(ahead / ${CELL}) * ${CELL} * 0.5) : 0.0;
      if (edge > 0.05) color = color * (1.0 + lit * 0.7) + vec3(0.9, 0.62, 0.3) * lit * (0.1 + 0.12 * over);
      gl_FragColor = vec4(color * (0.3 + 0.7 * clamp((uReach + vPlace.y) / (uReach * 0.2), 0.0, 1.0)), 1.0);
      #include <colorspace_fragment>
    }`
});
