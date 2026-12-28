// The road, the notes and the four or five glowing pads you hit them on.
import * as THREE from 'three';
import type { Judgment } from '../game/judge';
import { keyName, laneColors, laneKeys, type Settings } from '../settings';
import { FONT } from '../ui/PixelText';
import { blockGeometry, type Block } from './blocks';
import { extraSide, LANE, laneX, REACH, ROAD, type View } from './view';
import { pace } from '../smidge/motion';

const MAX = 220;
const roadVertex = `
  varying vec2 vPlace;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPlace = world.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
const roadFragment = `
  uniform vec3 uBase, uLine; uniform vec3 uLane[5]; uniform float uPress[5];
  uniform float uSurface, uGone; uniform float uLanes, uSpeed, uSince, uUntil, uBeat, uNextBeat, uPulse, uPower, uReach, uQuiet;
  varying vec2 vPlace;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9358.5453); }
  // What the road is made of, as small differences in brightness: it may never compete with the notes
  float made(vec2 p) {
    float row, x; vec2 c;
    if (uSurface < 0.5) { row = floor(p.y / 0.6); x = p.x / 0.77 + mod(row, 2.0) * 0.5; c = vec2(fract(x), fract(p.y / 0.6)); return (hash(vec2(floor(x), row)) - 0.5) * 0.5 - (c.x < 0.09 || c.y < 0.12 ? 0.42 : 0.0); } // paving
    if (uSurface < 1.5) { c = floor(p / 0.19); return (hash(floor(p / 0.76)) - 0.5) * 0.45 + (hash(c) > 0.88 ? 0.4 : 0.0) - (hash(c + 7.0) > 0.9 ? 0.35 : 0.0); } // moss and earth
    if (uSurface < 2.5) { row = floor(p.y / 1.15); c = fract(vec2(p.x / 1.15, p.y / 1.15)); return (mod(floor(p.x / 1.15 + 8.0) + row, 2.0) - 0.5) * 0.4 - (c.x < 0.06 || c.y < 0.06 ? 0.35 : 0.0); } // painted tiles
    if (uSurface < 3.5) { c = floor(p / 0.19); return (hash(c) - 0.5) * 0.26 + (hash(floor(p / vec2(0.76, 2.4))) > 0.72 ? 0.4 : 0.0); } // wet asphalt
    if (uSurface < 4.5) { row = floor(p.y / 1.5); x = p.x / 1.53 + mod(row, 2.0) * 0.5; c = vec2(fract(x), fract(p.y / 1.5)); return (hash(vec2(floor(x), row)) - 0.5) * 0.55 - (c.x < 0.05 || c.y < 0.06 ? 0.5 : 0.0) + (hash(floor(p / 0.19)) > 0.94 ? 0.3 : 0.0); } // castle slabs
    if (uSurface < 5.5) { row = floor(p.y / 0.5); return (hash(vec2(row, 3.0)) - 0.5) * 0.55 - (fract(p.y / 0.5) < 0.14 ? 0.5 : 0.0) - (hash(vec2(floor(p.x / 0.19), row)) > 0.94 ? 0.25 : 0.0); } // planks
    c = floor(p / 0.19); return (hash(c) - 0.5) * 0.24 + (hash(floor(p / vec2(1.9, 1.3))) > 0.86 ? -0.35 : 0.0); // patched street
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
    float beatLine = (1.0 - smoothstep(0.02 + bar * 0.03, 0.02 + bar * 0.03 + soft, gap)) * mix(0.22, 0.75, bar);
    float edge = abs(across - floor(across + 0.5));
    float laneLine = 1.0 - smoothstep(0.012, 0.012 + fwidth(across) * 1.3, edge);
    vec3 tint = uLane[lane];
    float middle = 1.0 - abs(fract(across) - 0.5) * 2.0;
    vec3 color = uBase * (0.6 + 0.08 * uPulse) * (1.0 + made(vec2(vPlace.x, ahead + uGone)) * (1.0 - smoothstep(16.0, 40.0, ahead)) * 0.95) + tint * 0.035 * middle;
    color += uLine * (beatLine * (1.0 - uQuiet) * (0.7 + 0.15 * uPulse) + laneLine * 0.28) * (1.0 + uPower * 0.35);
    float press = uPress[lane] * step(-0.2, ahead) * exp(-max(ahead, 0.0) * 0.16);
    color += tint * press * (0.16 + 0.34 * middle);
    color *= 1.0 - uQuiet * 0.72; // behind a menu
    float alpha = 0.94 * (1.0 - smoothstep(uReach * 0.72, uReach, ahead));
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }`;

const noteShape = () => blockGeometry([
  [0, 0, 0, 1, 0.1, 0.5, '#4a4a4a'], [0, 0.1, 0, 0.94, 0.1, 0.44, '#c8c8c8'], [0, 0.2, 0, 0.84, 0.04, 0.34, '#ffffff']
]);

// The border of the road. Its color is the player's own, so every place only changes the shape. It repeats every 4,
// starts exactly at the edge and only grows outwards. x is the distance from the road; the grey is how bright that part is
const LAP = 4, FULL = '#ffffff', DIM = '#8c8c8c', DARK = '#4a4a4a';
const each = (n: number, draw: (z: number, i: number) => Block[]): Block[] => Array.from({ length: n }, (_, i) => draw(((i + 0.5) * LAP) / n, i)).flat();
const BORDERS: Block[][] = [
  [[0.06, 0, 2, 0.12, 0.16, 4, FULL], ...each(4, (z) => [[0.1, 0, z, 0.2, 0.25, 0.24, DIM], [0.1, 0.25, z, 0.14, 0.05, 0.16, FULL]])], // market: a kerb with round stones
  [[0.05, 0, 2, 0.1, 0.1, 4, FULL], ...each(8, (z, i): Block[] => [[0.1 + (i % 2) * 0.05, 0.06, z, 0.14, 0.13 + (i % 3) * 0.04, 0.54, i % 2 ? DIM : FULL]])], // forest: a grown root
  [[0.05, 0, 2, 0.1, 0.12, 4, FULL], ...each(8, (z, i): Block[] => [[0.12, 0, z, 0.22, 0.24, 0.24, i % 2 ? DIM : FULL]])], // toys: beads on a string
  [[0.04, 0, 2, 0.08, 0.08, 4, FULL], [0.12, 0.2, 2, 0.07, 0.07, 4, FULL], ...each(2, (z) => [[0.12, 0, z, 0.1, 0.34, 0.12, DARK]])], // neon: two tubes of light in holders
  [[0.06, 0, 2, 0.12, 0.14, 4, FULL], ...each(4, (z) => [[0.1, 0.1, z, 0.2, 0.2, 0.5, DIM], [0.1, 0.3, z, 0.2, 0.03, 0.5, FULL]])], // castle: battlements
  [[0.04, 0, 2, 0.08, 0.08, 4, FULL], ...each(2, (z) => [[0.13, 0, z, 0.14, 0.34, 0.14, DIM], [0.13, 0.34, z, 0.2, 0.05, 0.2, FULL]]), ...each(8, (z, i): Block[] => [[0.13, [0.24, 0.17, 0.17, 0.24][i % 4], z, 0.06, 0.06, 0.52, FULL]])], // islands: a rope that hangs between posts
  [[0.05, 0, 2, 0.1, 0.1, 4, FULL], ...each(4, (z, i): Block[] => [[0.1, 0, z, 0.18, 0.2, 0.86, i % 2 ? DIM : FULL]])] // street: painted kerb
];
export const borders = BORDERS.map((parts) => {
  const all: Block[] = []; for (let k = 0; k < 15; k++) for (const [x, y, z, ...rest] of parts) all.push([ROAD / 2 + x, y - 0.08, 4 - k * LAP - z, ...rest]);
  return blockGeometry(all);
});

export class Highway {
  readonly object = new THREE.Group();
  private road: THREE.ShaderMaterial;
  private rails: THREE.MeshBasicMaterial;
  private bodies = this.many(noteShape(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  private shines = this.many(new THREE.BoxGeometry(0.5, 0.05, 0.1), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  private holds = this.many(new THREE.BoxGeometry(1, 0.06, 1).translate(0, 0, -0.5),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.62, depthWrite: false }));
  private links = this.many(new THREE.BoxGeometry(1, 0.05, 0.08), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }));
  private pads: { group: THREE.Group; ring: THREE.MeshBasicMaterial; fill: THREE.MeshBasicMaterial; label: THREE.MeshBasicMaterial; heat: number; dip: number; gold: number; dull: number }[] = [];
  private quiet = 1; // 1 behind a menu, where nothing on the road may ask for attention
  private lanes = 4;
  private floor: THREE.Mesh;
  private sides: THREE.Mesh[] = [];
  private press = [0, 0, 0, 0, 0]; // how much each lane lights up
  private colors: THREE.Color[] = [];
  private labels: string[] = [];
  private line = new THREE.Color();
  private gold = new THREE.Color('#ffd166');
  private flash = new THREE.Color('#ffe9b0');
  private grey = new THREE.Color('#3a3450');
  private spot = new THREE.Object3D();
  private paint = new THREE.Color();
  private shade = new THREE.Color();

  constructor() {
    this.road = new THREE.ShaderMaterial({
      vertexShader: roadVertex, fragmentShader: roadFragment, transparent: true,
      uniforms: {
        uBase: { value: new THREE.Color() }, uLine: { value: new THREE.Color() }, uLane: { value: [0, 1, 2, 3, 4].map(() => new THREE.Color()) },
        uPress: { value: this.press }, uLanes: { value: 4 }, uSpeed: { value: 10 }, uSince: { value: 0 }, uUntil: { value: 99 }, uBeat: { value: 0.5 },
        uNextBeat: { value: 0.5 }, uPulse: { value: 0 }, uPower: { value: 0 }, uReach: { value: 46 }, uQuiet: { value: 1 }, uSurface: { value: 0 }, uGone: { value: 0 }
      }
    });
    const length = 54;
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(ROAD, length).rotateX(-Math.PI / 2).translate(0, 0, 4 - length / 2), this.road);
    this.rails = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.object.add(this.floor);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(borders[0], this.rails); // the left one is turned round, so both begin at the road
      rail.rotation.y = side < 0 ? Math.PI : 0;
      this.object.add(rail);
      this.sides.push(rail);
    }
    for (let lane = 0; lane < 5; lane++) {
      const group = new THREE.Group();
      group.position.set(laneX(lane), 0.03, 0);
      group.visible = lane < 4;
      const ring = new THREE.MeshBasicMaterial();
      const fill = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.25, depthWrite: false });
      const label = new THREE.MeshBasicMaterial({ color: '#b9aede', transparent: true, depthWrite: false });
      const w = LANE * 0.9, d = 0.62, t = 0.07;
      for (const [x, z, a, b] of [[0, -d / 2, w, t], [0, d / 2, w, t], [-w / 2 + t / 2, 0, t, d], [w / 2 - t / 2, 0, t, d]]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(a, 0.1, b), ring);
        bar.position.set(x, 0, z);
        group.add(bar);
      }
      group.add(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), fill));
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5).rotateX(-Math.PI / 2 + 0.35), label);
      sign.position.set(0, 0.2, 0.9); // high enough to stay above the road when the pad goes down
      group.add(sign);
      this.object.add(group);
      this.pads.push({ group, ring, fill, label, heat: 0, dip: 0, gold: 0, dull: 0 });
    }
    this.object.add(this.holds, this.links, this.bodies, this.shines);
  }

  private many(shape: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(shape, material, MAX);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, new THREE.Color('#ffffff'));
    mesh.count = 0;
    return mesh;
  }

  // The fifth lane makes the road wider on both sides, so it stays in the middle
  setLanes(lanes: number) {
    this.lanes = lanes;
    this.road.uniforms.uLanes.value = lanes;
    this.floor.scale.x = lanes / 4;
    this.sides.forEach((rail, i) => { rail.position.x = (i ? 1 : -1) * extraSide(lanes); });
    this.pads.forEach(({ group }, lane) => {
      group.visible = lane < lanes;
      group.position.x = laneX(lane, lanes);
    });
    this.press.fill(0);
  }

  // gone: how far the road has moved, so its stones come towards you with the notes
  surface(kind: number, gone: number) {
    this.road.uniforms.uSurface.value = kind; this.road.uniforms.uGone.value = ((gone % 228) + 228) % 228;
    const step = ((gone % LAP) + LAP) % LAP;
    this.sides.forEach((rail, i) => { if (rail.geometry !== borders[kind]) rail.geometry = borders[kind]; rail.position.z = i ? step : step - 52; });
  }

  apply(s: Settings) {
    this.colors = laneColors(s, 5).map((c) => new THREE.Color(c)); // the fifth pad is ready but hidden
    const keys = laneKeys(s, 5);
    const u = this.road.uniforms;
    u.uBase.value.set(s.highway);
    this.colors.forEach((c, i) => u.uLane.value[i].copy(c));
    this.line.set(s.lines);
    this.pads.forEach((pad, i) => {
      pad.ring.color.copy(this.colors[i]);
      pad.fill.color.copy(this.colors[i]);
      if (this.labels[i] === keys[i]) return;
      this.labels[i] = keys[i];
      pad.label.map?.dispose();
      pad.label.map = keyTexture(keyName(keys[i]));
      pad.label.needsUpdate = true;
    });
  }

  // A hit pushes the pad down and lights it: white-gold for a Perfect, its own color for the others
  hit(lane: number, how: Exclude<Judgment, 'miss'>) {
    const pad = this.pads[lane];
    pad.dip = 1; pad.dull = 0;
    pad.heat = { perfect: 1, great: 0.7, good: 0.3 }[how];
    pad.gold = how === 'perfect' ? 1 : 0;
  }
  holdEnd(lane: number, full: boolean) { if (full) this.pads[lane].heat = 1; } // a long note was let go: full = at its very end
  holding(lane: number) { this.pads[lane].heat = Math.max(this.pads[lane].heat, 0.45); }
  miss(lane: number) { const pad = this.pads[lane]; pad.dull = 1; pad.heat = pad.gold = 0; } // for a moment the light is out

  update(v: View) {
    const reach = REACH[v.mode];
    const beat = v.beat * pace(v.pose);
    const pulse = Math.exp(-(beat - Math.floor(beat)) * 4);
    const u = this.road.uniforms;
    u.uSpeed.value = v.speed;
    u.uSince.value = v.sinceStart;
    u.uUntil.value = v.untilEnd;
    u.uBeat.value = v.beatLen;
    u.uNextBeat.value = v.nextBeatLen;
    u.uPulse.value = pulse;
    u.uPower.value = v.multiplier - 1 + v.boost;
    // The road turns golden while Smidge Power is on
    this.rails.color.copy(this.line).lerp(this.gold, v.boost);
    (u.uLine.value as THREE.Color).copy(this.line).lerp(this.gold, v.boost * 0.65);
    u.uReach.value = reach;
    this.quiet += ((v.menu ? 1 : 0) - this.quiet) * (v.pose.calm ? 1 : Math.min(1, v.dt * 5));
    const awake = 1 - this.quiet;
    u.uQuiet.value = this.quiet;
    this.rails.color.multiplyScalar(0.8 - this.quiet * 0.6);
    this.pads.forEach((pad, i) => {
      if (i >= this.lanes) return;
      const down = v.down[i];
      pad.heat = Math.max(0, pad.heat - v.dt * 6);
      pad.gold = Math.max(0, pad.gold - v.dt * 6);
      pad.dip = Math.max(0, pad.dip - v.dt / 0.12);
      pad.dull = Math.max(0, pad.dull - v.dt / 0.28);
      this.press[i] = down ? 1 : Math.max(0, this.press[i] - v.dt * 7);
      pad.group.position.y = 0.05 - Math.max(down ? 0.07 : 0, pad.dip * pad.dip * (3 - 2 * pad.dip) * 0.13);
      pad.label.opacity = awake;
      pad.fill.opacity = 0.14 * (0.3 + 0.7 * awake) + (down ? 0.3 : 0) + pad.heat * 0.45;
      pad.fill.color.copy(this.colors[i]).lerp(this.flash, pad.gold * 0.8);
      const lit = (0.72 + (down ? 0.3 : 0) + pad.heat * 0.55) * (0.12 + 0.88 * awake);
      pad.ring.color.copy(this.colors[i]).lerp(this.flash, pad.gold).lerp(this.grey, pad.dull * 0.85).multiplyScalar(lit);
    });

    let taps = 0, holds = 0, links = 0;
    let last: { time: number; lane: number } | null = null;
    if (!v.menu) for (const n of v.notes) {
      const z = -(n.time - v.time) * v.speed;
      if (z < -reach) break;
      if (n.state === 'done' || taps >= MAX - 1) continue;
      const dull = n.state === 'missed' || n.state === 'dropped';
      const color = this.paint.copy(this.colors[n.lane]);
      if (dull) color.lerp(this.grey, 0.8);
      // Notes fade in at the far end instead of popping up
      const arrive = Math.min(1, (reach + z) / (reach * 0.2));
      if (n.dur) {
        const head = n.state === 'holding' ? 0 : Math.min(z, 4);
        const tail = Math.max(-reach, -(n.time + n.dur - v.time) * v.speed);
        if (head > tail) {
          this.spot.position.set(laneX(n.lane, this.lanes), 0.06, head);
          this.spot.scale.set(n.state === 'holding' ? 0.62 : 0.46, 1, head - tail);
          this.set(this.holds, holds++, this.shade.copy(this.paint).multiplyScalar(n.state === 'holding' ? 1.15 : 0.75));
        }
      }
      if (z > 4 || n.state === 'dropped') continue;
      const at = n.state === 'holding' ? 0 : z;
      this.spot.position.set(laneX(n.lane, this.lanes), 0.05, at);
      this.spot.scale.set(LANE * 0.86 * (0.6 + arrive * 0.4), 1.2 * arrive + 0.01, 1.15);
      this.set(this.bodies, taps, color.multiplyScalar(0.35 + arrive * 0.85));
      this.spot.position.y = 0.36 * arrive;
      this.spot.scale.set(dull ? 0.01 : 1, 1, 1);
      this.set(this.shines, taps++);
      if (last && last.time === n.time && n.state === 'waiting') {
        this.spot.position.set((laneX(last.lane, this.lanes) + laneX(n.lane, this.lanes)) / 2, 0.14, z);
        this.spot.scale.set(Math.abs(last.lane - n.lane) * LANE, 1, 1);
        this.set(this.links, links++);
      }
      last = n.state === 'waiting' ? n : null;
    }
    for (const [mesh, count] of [[this.bodies, taps], [this.shines, taps], [this.holds, holds], [this.links, links]] as const) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private set(mesh: THREE.InstancedMesh, i: number, color?: THREE.Color) {
    this.spot.updateMatrix();
    mesh.setMatrixAt(i, this.spot.matrix);
    if (color) mesh.setColorAt(i, color);
    else mesh.setColorAt(i, WHITE);
  }
}
const WHITE = new THREE.Color('#ffffff');

// Letters for the keys, in the same big pixels as the rest of the game. These are the ones the game's alphabet doesn't have
const MORE: Record<string, string> = {
  '←': '..#../.##../#####/.##../..#..', '→': '..#../..##./#####/..##./..#..', '↑': '..#../.###./#####/..#../..#..', '↓': '..#../..#../#####/.###./..#..',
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
