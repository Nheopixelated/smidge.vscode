// The road, the drums that come towards you, and the four or five pads you hit them on.
import * as THREE from 'three';
import type { Judgment } from '../game/judge';
import { DEFAULTS, keyName, laneColors, laneKeys, type Settings } from '../settings';
import { FONT } from '../ui/PixelText';
import { capShape, carve, CELL, deadShape, drumShape, frameShape, knotShape, LANE_COLOR, matte, paint, RIBBON, ribbonPaint, ropeShape, skinShape, tagShape, type Piece } from './drums';
import { extraSide, LANE, laneX, REACH, ROAD, type View } from './view';
import { pace } from '../smidge/motion';

export const MAX = 220; // notes on the road at once

// What the road is made of in each place, and a second color for its moss, tiles and patches. Dark and dull, so a drum always stands out
export const ROADS: [string, string][] = [
  ['#33283c', '#40282f'], // market: plum paving with a few warm bricks
  ['#2c261d', '#27341f'], // forest: earth and moss
  ['#30233a', '#1c333a'], // toys: painted tiles
  ['#1c2233', '#252f4a'], // neon: wet asphalt
  ['#302c38', '#3c272a'], // castle: slabs
  ['#3d2a21', '#33222c'], // islands: planks
  ['#29282d', '#38302c'] // street: patches
];
// The player's own road color is mixed in. The one from the start lets the place speak for itself, any other was chosen, so it leads
export function roadColor(kind: number, highway: string, second = 0, out = new THREE.Color()) {
  return out.set(ROADS[kind][second]).lerp(OWN_ROAD.set(highway), highway.toLowerCase() === DEFAULTS.highway ? 0.2 : 0.6);
}
const OWN_ROAD = new THREE.Color();
export const ROAD_SPREAD = 0.45; // the brightest stone is at most this much brighter than the road as a whole, see made() below

const roadVertex = `
  varying vec2 vPlace;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPlace = world.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
const roadFragment = `
  uniform vec3 uBase, uSecond, uLine, uSeam; uniform vec3 uLane[5]; uniform float uPress[5];
  uniform float uSurface, uGone; uniform float uLanes, uSpeed, uSince, uUntil, uBeat, uNextBeat, uPulse, uPower, uReach, uQuiet, uGold;
  varying vec2 vPlace;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9358.5453); }
  // What the road is made of. x: small differences in brightness, y: how much of the second color. It may never compete with the notes
  vec2 made(vec2 p) {
    float row, x; vec2 c, cell = floor(p / ${CELL}); float grain = (hash(cell) - 0.5) * 0.12;
    if (uSurface < 0.5) { row = floor(p.y / 0.76); x = p.x / 0.95 + mod(row, 2.0) * 0.5; c = vec2(fract(x), fract(p.y / 0.76)); float h = hash(vec2(floor(x), row)); return vec2(c.x < 0.07 || c.y < 0.09 ? -0.55 : (h - 0.5) * 0.4 + grain, step(0.82, h)); } // paving
    if (uSurface < 1.5) { float h = hash(floor(p / 0.76)), moss = step(0.62, h * 0.7 + hash(cell) * 0.3); return vec2((hash(cell) > 0.9 ? 0.24 : 0.0) + (h - 0.5) * 0.3 + grain, moss); } // moss and earth
    if (uSurface < 2.5) { row = floor(p.y / 1.14); c = fract(vec2(p.x / 1.15, p.y / 1.14)); return vec2(c.x < 0.05 || c.y < 0.05 ? -0.5 : grain, mod(floor(p.x / 1.15 + 8.0) + row, 2.0)); } // painted tiles
    if (uSurface < 3.5) return vec2((hash(cell) - 0.5) * 0.3, step(0.76, hash(floor(p / vec2(0.57, 2.28))))); // wet asphalt with long reflections
    if (uSurface < 4.5) { row = floor(p.y / 1.52); x = p.x / 1.53 + mod(row, 2.0) * 0.5; c = vec2(fract(x), fract(p.y / 1.52)); float h = hash(vec2(floor(x), row)); return vec2(c.x < 0.04 || c.y < 0.05 ? -0.6 : (h - 0.5) * 0.45 + (hash(cell) > 0.95 ? 0.15 : 0.0) + grain, step(0.8, h)); } // castle slabs
    if (uSurface < 5.5) { row = floor(p.y / 0.57); float h = hash(vec2(row, 3.0)); return vec2(fract(p.y / 0.57) < 0.12 ? -0.6 : (h - 0.5) * 0.5 - (hash(vec2(cell.x, row)) > 0.93 ? 0.25 : 0.0) + grain, step(0.6, hash(vec2(row, 9.0)))); } // planks
    return vec2((hash(cell) - 0.5) * 0.24, step(0.84, hash(floor(p / vec2(1.9, 1.52))))); // patched street
  }
  void main() {
    float across = vPlace.x / ${LANE.toFixed(3)} + uLanes * 0.5;
    int lane = int(clamp(floor(across), 0.0, uLanes - 1.0));
    float ahead = -vPlace.y;
    float t = ahead / uSpeed;
    // Beat lines come from the song itself, including the tempo of the next section
    float len = t < uUntil ? uBeat : uNextBeat;
    float beats = t < uUntil ? (t + uSince) / uBeat : (t - uUntil) / uNextBeat;
    float nearest = floor(beats + 0.5);
    float gap = abs(beats - nearest) * len * uSpeed;
    float bar = 1.0 - step(0.5, mod(nearest + 0.25, 4.0) - 0.0);
    float soft = fwidth(ahead) * 1.3 + 0.01;
    vec2 here = vec2(vPlace.x, ahead + uGone), stuff = made(here);
    float close = 1.0 - smoothstep(14.0, 34.0, ahead); // far away the pattern would only flicker
    vec3 color = mix(uBase, uSecond, stuff.y * (0.25 + 0.75 * close)) * (1.0 + stuff.x * close);
    // Bars and beats are lines of paint, a little worn
    float worn = 1.0 - close * 0.35 * step(0.8, hash(floor(here / ${CELL}) + 5.0));
    float beatLine = (1.0 - smoothstep(0.02 + bar * 0.035, 0.02 + bar * 0.035 + soft, gap)) * mix(0.26, 0.85, bar) * worn;
    color = mix(color, mix(uLine, vec3(0.6, 0.5, 0.38), 0.3) * (0.7 + 0.15 * uPulse), beatLine * (1.0 - uQuiet));
    // Between the lanes the road has a seam: a dark groove with one edge that catches a bit of the player's own color
    float side = (across - floor(across + 0.5)) * ${LANE.toFixed(3)}, fine = fwidth(across) * ${LANE.toFixed(3)} * 1.2 + 0.004;
    float groove = 1.0 - smoothstep(0.032, 0.032 + fine, abs(side)), lip = 1.0 - smoothstep(0.012, 0.012 + fine, abs(side - 0.045));
    color = mix(color, color * 0.22, groove);
    color = mix(color, uSeam, lip * (0.2 + 0.07 * uPower + 0.25 * uGold));
    // While you press, the lane fills with its color, pixel by pixel
    vec2 cell = floor(vec2(vPlace.x, ahead) / ${CELL});
    float press = uPress[lane] * step(-0.4, ahead) * (1.0 - smoothstep(0.0, 11.0, cell.y * ${CELL} + (hash(cell) - 0.5) * 4.0));
    color += uLane[lane] * floor(press * 5.0 + 0.5) * 0.2 * 0.2;
    color *= 1.0 - uQuiet * 0.6; // behind a menu
    float alpha = 0.97 * (1.0 - smoothstep(uReach * 0.72, uReach, ahead));
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }`;

// The border of the road, made of what there is in each place, with one thin line of the player's own color along the road.
// It repeats every 4, starts exactly at the edge and only grows outwards. x is the distance from the road
const LAP = 4;
const each = (n: number, draw: (z: number, i: number) => Piece[]): Piece[] => Array.from({ length: n }, (_, i) => draw(((i + 0.5) * LAP) / n, i)).flat();
const line = (y: number, x = 0.025): Piece => [x, y, 2, 0.05, 0.05, 4, '#ffffff', LANE_COLOR];
const BORDERS: Piece[][] = [
  [[0.05, 0, 2, 0.1, 0.13, 4, '#1b1420'], line(0.13), ...each(5, (z, i): Piece[] => [[0.19, 0, z, 0.24, 0.24 + (i % 2) * 0.03, 0.74, ['#6b5566', '#5a4860', '#75594f', '#5e4a5e', '#66526a'][i]]])], // market: kerbstones, no two quite alike
  [[0.05, 0, 2, 0.1, 0.1, 4, '#1a1510'], line(0.1), ...each(8, (z, i): Piece[] => [[0.16 + (i % 2) * 0.05, 0, z, 0.2, 0.18 + (i % 3) * 0.05, 0.54, ['#5b4029', '#4c3524', '#66492e'][i % 3]], ...(i % 4 === 1 ? [[0.17, 0.2, z, 0.16, 0.05, 0.3, '#5d7033'] as Piece] : [])])], // forest: a grown root with moss on it
  [[0.05, 0, 2, 0.1, 0.12, 4, '#1c1426'], line(0.12), [0.2, 0.09, 2, 0.05, 0.05, 4, '#a98a68'], ...each(8, (z, i): Piece[] => [[0.2, 0, z, 0.2, 0.28, 0.24, ['#9c4a4a', '#b08a4e', '#4f7f7c', '#c2ab88'][i % 4]]])], // toys: wooden beads on a string
  [[0.05, 0, 2, 0.1, 0.1, 4, '#141824'], line(0.1), [0.2, 0.24, 2, 0.08, 0.07, 4, '#5c6682'], ...each(2, (z): Piece[] => [[0.2, 0, z, 0.12, 0.36, 0.14, '#39415a'], [0.2, 0.36, z, 0.14, 0.03, 0.16, '#77809a']])], // neon: a steel rail
  [[0.05, 0, 2, 0.1, 0.13, 4, '#17141c'], line(0.13), [0.2, 0, 2, 0.24, 0.16, 4, '#4a4453'], ...each(4, (z, i): Piece[] => [[0.2, 0.16, z, 0.24, 0.17, 0.52, i % 2 ? '#625a6c' : '#574f62']])], // castle: battlements
  [[0.05, 0, 2, 0.1, 0.09, 4, '#1d1318'], line(0.09), ...each(2, (z): Piece[] => [[0.2, 0, z, 0.14, 0.36, 0.14, '#6b4530'], [0.2, 0.36, z, 0.18, 0.05, 0.18, '#8a5f3f']]), ...each(8, (z, i): Piece[] => [[0.2, [0.26, 0.19, 0.19, 0.26][i % 4], z, 0.06, 0.06, 0.52, '#c39c6a']])], // islands: a rope that hangs between posts
  [[0.05, 0, 2, 0.1, 0.12, 4, '#16151a'], line(0.12), ...each(4, (z, i): Piece[] => [[0.2, 0, z, 0.24, 0.24, 0.94, i % 2 ? '#8d8474' : '#5d5a61'], ...(i === 2 ? [[0.2, 0.24, z + 0.2, 0.24, 0.004, 0.2, '#47454c'] as Piece] : [])])] // street: a kerb with old paint
];
export const borders = BORDERS.map((parts) => {
  const all: Piece[] = []; for (let k = 0; k < 15; k++) for (const [x, y, z, ...rest] of parts) all.push([ROAD / 2 + x, y - 0.08, 4 - k * LAP - z, ...rest]);
  return carve(all);
});

export class Highway {
  readonly object = new THREE.Group();
  private road: THREE.ShaderMaterial;
  private dim = { value: 1 }; // everything on the road gets darker behind a menu
  private reach = { value: 46 };
  private speed = { value: 10 };
  private rails = paint({ fog: true, dim: this.dim });
  private coat = paint({ dim: this.dim, reach: this.reach }); // one paint for all that is played on
  private drums = [0, 1, 2, 3, 4].map((lane) => this.many(drumShape(lane)));
  private dead = this.many(deadShape());
  private caps = this.many(capShape());
  private ribbons = this.many(new THREE.BoxGeometry(1, 0.07, 1).translate(0, 0.035, -0.5), MAX, ribbonPaint(this.reach, this.speed));
  private spans = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private ropes = this.many(ropeShape());
  private knots = this.many(knotShape());
  private frames = this.many(frameShape(), 5);
  private skins = [0, 1, 2, 3, 4].map((lane) => this.many(skinShape(lane), 1));
  private tags = this.many(tagShape(), 5);
  private moving = [...this.drums, this.dead, this.caps, this.ribbons, this.ropes, this.knots];
  private pads: { label: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; wide: number; heat: number; dip: number; jump: number; gold: number; dull: number }[] = [];
  private quiet = 1; // 1 behind a menu, where nothing on the road may ask for attention
  private lanes = 4;
  private floor: THREE.Mesh;
  private sides: THREE.Mesh[] = [];
  private press = [0, 0, 0, 0, 0]; // how much each lane lights up
  private colors: THREE.Color[] = [];
  private labels: string[] = [];
  private kind = -1;
  private highway = DEFAULTS.highway;
  private line = new THREE.Color();
  private gold = new THREE.Color('#ffb640');
  private warm = new THREE.Color('#4a3012'); // the road during Smidge Power
  private flash = new THREE.Color('#ffcf6e').multiplyScalar(1.12);
  private grey = new THREE.Color('#3b3644');
  private spot = new THREE.Object3D();
  private tone = new THREE.Color();

  constructor() {
    this.road = new THREE.ShaderMaterial({
      vertexShader: roadVertex, fragmentShader: roadFragment, transparent: true,
      uniforms: {
        uBase: { value: new THREE.Color() }, uSecond: { value: new THREE.Color() }, uLine: { value: new THREE.Color() }, uSeam: { value: new THREE.Color() }, uLane: { value: [0, 1, 2, 3, 4].map(() => new THREE.Color()) },
        uPress: { value: this.press }, uLanes: { value: 4 }, uSpeed: this.speed, uSince: { value: 0 }, uUntil: { value: 99 }, uBeat: { value: 0.5 },
        uNextBeat: { value: 0.5 }, uPulse: { value: 0 }, uPower: { value: 0 }, uGold: { value: 0 }, uReach: this.reach, uQuiet: { value: 1 }, uSurface: { value: 0 }, uGone: { value: 0 }
      }
    });
    const length = 54;
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(ROAD, length).rotateX(-Math.PI / 2).translate(0, 0, 4 - length / 2), this.road);
    this.object.add(this.floor);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(borders[0], this.rails); // the left one is turned round, so both begin at the road
      rail.rotation.y = side < 0 ? Math.PI : 0;
      this.object.add(rail);
      this.sides.push(rail);
    }
    this.ribbons.geometry.setAttribute('span', this.spans);
    for (let lane = 0; lane < 5; lane++) {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.33).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f0dcb4', transparent: true, depthWrite: false }));
      this.object.add(label);
      this.pads.push({ label, wide: 0.5, heat: 0, dip: 0, jump: 0, gold: 0, dull: 0 });
    }
    this.object.add(...this.moving, this.frames, ...this.skins, this.tags);
  }

  private many(shape: THREE.BufferGeometry, max = MAX, material: THREE.Material = this.coat) {
    const mesh = new THREE.InstancedMesh(shape, material, max);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, WHITE);
    mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    return mesh;
  }

  // The fifth lane makes the road wider on both sides, so it stays in the middle
  setLanes(lanes: number) {
    this.lanes = lanes;
    this.road.uniforms.uLanes.value = lanes;
    this.floor.scale.x = lanes / 4;
    this.sides.forEach((rail, i) => { rail.position.x = (i ? 1 : -1) * extraSide(lanes); });
    this.press.fill(0);
  }

  // gone: how far the road has moved, so its stones come towards you with the notes
  surface(kind: number, gone: number) {
    if (kind !== this.kind) { this.kind = kind; this.road.uniforms.uSurface.value = kind; this.sides.forEach((rail) => { rail.geometry = borders[kind]; }); }
    this.road.uniforms.uGone.value = ((gone % 228) + 228) % 228; // 228 fits every pattern above a whole number of times
    const step = ((gone % LAP) + LAP) % LAP;
    this.sides.forEach((rail, i) => { rail.position.z = i ? step : step - 52; });
  }

  apply(s: Settings) {
    this.colors = laneColors(s, 5).map((c) => matte(new THREE.Color(c))); // the fifth pad is ready but hidden
    const keys = laneKeys(s, 5);
    this.colors.forEach((c, i) => this.road.uniforms.uLane.value[i].copy(c));
    this.highway = s.highway;
    matte(this.line.set(s.lines));
    this.pads.forEach((pad, i) => {
      if (this.labels[i] === keys[i]) return;
      this.labels[i] = keys[i];
      const name = keyName(keys[i]);
      pad.wide = name.length > 3 ? 0.8 : name.length > 1 ? 0.62 : 0.42;
      pad.label.material.map?.dispose();
      pad.label.material.map = keyTexture(name);
      pad.label.material.needsUpdate = true;
    });
  }

  // A hit pushes the skin down and lights it: gold for a Perfect, its own color for the others
  hit(lane: number, how: Exclude<Judgment, 'miss'>) {
    const pad = this.pads[lane];
    pad.dip = 1; pad.dull = 0;
    pad.heat = { perfect: 1, great: 0.65, good: 0.25 }[how];
    pad.gold = how === 'perfect' ? 1 : 0;
  }
  // A long note was let go. At its very end the skin jumps up once, too early it goes dark
  holdEnd(lane: number, full: boolean) {
    const pad = this.pads[lane];
    if (full) { pad.jump = pad.heat = 1; pad.gold = 0.7; } else { pad.dull = 1; pad.heat = pad.gold = 0; }
  }
  holding(lane: number) { this.pads[lane].heat = Math.max(this.pads[lane].heat, 0.45); }
  miss(lane: number) { const pad = this.pads[lane]; pad.dull = 1; pad.heat = pad.gold = 0; } // for a moment the light is out

  update(v: View) {
    const reach = REACH[v.mode];
    const beat = v.beat * pace(v.pose);
    const u = this.road.uniforms;
    this.speed.value = v.speed;
    this.reach.value = reach;
    u.uSince.value = v.sinceStart;
    u.uUntil.value = v.untilEnd;
    u.uBeat.value = v.beatLen;
    u.uNextBeat.value = v.nextBeatLen;
    u.uPulse.value = Math.exp(-(beat - Math.floor(beat)) * 4);
    u.uPower.value = v.multiplier - 1;
    u.uGold.value = v.boost;
    // While Smidge Power is on, the road lies in warm lantern light and its lines are gold
    const kind = Math.max(0, this.kind);
    roadColor(kind, this.highway, 0, u.uBase.value).lerp(this.warm, v.boost * 0.6);
    roadColor(kind, this.highway, 1, u.uSecond.value).lerp(this.warm, v.boost * 0.6);
    (u.uLine.value as THREE.Color).copy(this.line).lerp(this.gold, v.boost * 0.85);
    matte(u.uSeam.value.copy(u.uLine.value), 0.2); // a bright color of your own stays a thin quiet thread
    this.rails.uniforms.uTint.value.copy(u.uSeam.value).multiplyScalar(0.8);
    this.quiet += ((v.menu ? 1 : 0) - this.quiet) * (v.pose.calm ? 1 : Math.min(1, v.dt * 5));
    u.uQuiet.value = this.quiet;
    this.dim.value = 1 - this.quiet * 0.65;
    this.standPads(v);
    this.layNotes(v, reach);
  }

  private standPads(v: View) {
    this.pads.forEach((pad, i) => {
      pad.label.visible = this.skins[i].visible = i < this.lanes;
      if (i >= this.lanes) return;
      const down = v.down[i], x = laneX(i, this.lanes);
      pad.heat = Math.max(0, pad.heat - v.dt * 6);
      pad.gold = Math.max(0, pad.gold - v.dt * 6);
      pad.dip = Math.max(0, pad.dip - v.dt / 0.12);
      pad.jump = Math.max(0, pad.jump - v.dt / 0.2);
      pad.dull = Math.max(0, pad.dull - v.dt / 0.4);
      this.press[i] = down ? 1 : Math.max(0, this.press[i] - v.dt * 7);
      const { spot, tone } = this, own = this.colors[i];
      // The frame stands still, only its skin gives way
      spot.rotation.set(0, 0, 0); spot.scale.set(1, 1, 1);
      spot.position.set(x, 0, 0);
      tone.copy(own).lerp(this.grey, pad.dull * 0.9).multiplyScalar(0.78 + (down ? 0.22 : 0) + pad.heat * 0.2);
      this.put(this.frames, i, tone);
      spot.position.y = 0.12 - Math.max(down ? 0.08 : 0, pad.dip * pad.dip * (3 - 2 * pad.dip) * 0.09, pad.dull * 0.06) + Math.sin(pad.jump * Math.PI) * 0.08;
      tone.copy(own).lerp(this.grey, pad.dull * 0.9).multiplyScalar(0.3 + (down ? 0.3 : 0) + pad.heat * 0.6);
      this.put(this.skins[i], 0, pad.gold > 0.3 ? tone.copy(this.flash).multiplyScalar(0.5 + pad.gold * 0.5) : tone); // gold or not, a mix of pink and gold looks like skin
      spot.position.set(x, 0.1, 0.79); spot.rotation.x = 0.3; spot.scale.x = pad.wide;
      this.put(this.tags, i, WHITE);
      pad.label.position.set(x, 0.166, 0.815); pad.label.rotation.x = 0.3; // on top of the wood
      pad.label.material.opacity = 1 - this.quiet;
      this.skins[i].count = 1;
    });
    this.frames.count = this.tags.count = this.lanes;
    this.spot.rotation.x = 0;
    for (const mesh of [this.frames, this.tags, ...this.skins]) this.send(mesh);
  }

  private layNotes(v: View, reach: number) {
    for (const mesh of this.moving) mesh.count = 0;
    const { spot, tone, lanes } = this;
    let last: { time: number; lane: number } | null = null, all = 0;
    if (!v.menu) for (const n of v.notes) {
      const z = -(n.time - v.time) * v.speed;
      if (z < -reach) break;
      if (n.state === 'done' || all >= MAX) continue;
      all++;
      const held = n.state === 'holding', dropped = n.state === 'dropped', gone = dropped || n.state === 'missed', x = laneX(n.lane, lanes);
      if (n.dur) {
        const end = -(n.time + n.dur - v.time) * v.speed;
        // A ribbon you let go of was torn at that spot. The rest comes past, grey
        const from = held ? 0 : Math.min(dropped ? z - n.paid * v.speed : z, 4), to = Math.max(-reach, end);
        tone.copy(this.colors[n.lane]); if (gone) tone.copy(this.grey);
        if (from > to) {
          this.spans.setXYZ(this.ribbons.count, from, end, held ? 1 : dropped ? 2 : 0);
          spot.position.set(x, 0.02, from); spot.scale.set(RIBBON, gone ? 0.3 : 1, from - to);
          this.put(this.ribbons, this.ribbons.count++, tone);
        }
        // Its end arrives exactly when you should let go
        if (end > -reach && end < 4) {
          spot.position.set(x, 0.04, end); spot.scale.set(1, gone ? 0.3 : 1, 1);
          this.put(this.caps, this.caps.count++, tone);
        }
      }
      if ((z > 4 && !held) || dropped) continue; // one you hold stays on its pad
      spot.position.set(x, 0.04, held ? 0 : z);
      if (gone) { spot.scale.set(1, 1, 1); this.put(this.dead, this.dead.count++, WHITE); last = null; continue; }
      // Far away it is a little smaller, so it grows out of the dark. Held down it fits exactly into the frame of its pad
      const arrive = Math.min(1, (reach + z) / (reach * 0.2)), mesh = this.drums[n.lane];
      spot.scale.set(held ? 0.8 : 0.6 + arrive * 0.4, held ? 0.85 : arrive + 0.01, held ? 0.92 : 1);
      // One that slips past the pads loses its color bit by bit
      this.put(mesh, mesh.count++, tone.copy(this.colors[n.lane]).lerp(this.grey, held ? 0 : Math.min(0.85, Math.max(0, z - 0.5) * 0.6)).multiplyScalar(held ? 1.12 : 1));
      if (last && last.time === n.time && !held) {
        spot.position.set((laneX(last.lane, lanes) + x) / 2, 0.1 * arrive, z + 0.4);
        spot.scale.set(Math.abs(last.lane - n.lane) * LANE, 1, 1);
        this.put(this.ropes, this.ropes.count++, WHITE);
        spot.scale.x = 1;
        this.put(this.knots, this.knots.count++, WHITE);
      }
      last = held ? null : n;
    }
    for (const mesh of this.moving) this.send(mesh);
    this.spans.clearUpdateRanges(); this.spans.addUpdateRange(0, this.ribbons.count * 3); this.spans.needsUpdate = true;
  }

  private put(mesh: THREE.InstancedMesh, i: number, color: THREE.Color) {
    this.spot.updateMatrix();
    mesh.setMatrixAt(i, this.spot.matrix);
    mesh.setColorAt(i, color);
  }
  // Only what is on the road goes to the graphics card, not the whole list
  private send(mesh: THREE.InstancedMesh) {
    if (!mesh.count) return;
    for (const [list, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor!, 3]] as const) { list.clearUpdateRanges(); list.addUpdateRange(0, mesh.count * size); list.needsUpdate = true; }
  }
}
const WHITE = new THREE.Color('#ffffff');

// Letters for the keys, in the same big pixels as the rest of the game. These are the ones the game's alphabet doesn't have
const MORE: Record<string, string> = {
  '←': '..#../.#.../#####/.#.../..#..', '→': '..#../...#./#####/...#./..#..', '↑': '..#../.###./#.#.#/..#../..#..', '↓': '..#../..#../#.#.#/.###./..#..',
  ';': './#/./#/#', '[': '##/#./#./#./##', ']': '##/.#/.#/.#/##', '\\': '#../#../.#./..#/..#', '=': '.../###/.../###/...', '`': '#./.#/../../..'
};
export function keyTexture(text: string) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 128;
  const c = canvas.getContext('2d')!; c.fillStyle = '#ffffff';
  const signs = [...text].map((ch) => FONT[ch] ?? MORE[ch]);
  if (signs.every(Boolean)) {
    const rows = signs.map((x) => x.split('/')), wide = rows.reduce((n, r) => n + r[0].length + 1, -1), px = Math.max(4, Math.min(19, Math.floor(248 / wide)));
    let x = Math.round((256 - wide * px) / 2); const y = Math.round((128 - 5 * px) / 2);
    for (const r of rows) { r.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') c.fillRect(x + i * px, y + j * px, px, px); }); x += (r[0].length + 1) * px; }
  } else { // a letter from another alphabet, like Ö or Ж: written small with the computer's own font and then blown up, so it has pixels too
    const small = document.createElement('canvas'); small.width = 64; small.height = 32;
    const d = small.getContext('2d')!; d.fillStyle = '#ffffff'; d.textAlign = 'center'; d.textBaseline = 'middle';
    let size = 28; do d.font = `800 ${size}px system-ui, sans-serif`; while (d.measureText(text).width > 60 && --size > 8);
    d.fillText(text, 32, 17); c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, 256, 128);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 4;
  return t;
}
