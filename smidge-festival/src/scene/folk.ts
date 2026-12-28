// The people of a place: little block creatures who come out while you play well, wave, clap and dance.
// The graphics card moves them, so a hundred of them cost no more than one.
import * as THREE from 'three';
import { noise, rgb } from './places/build';
import { KINDS, W } from './places/people';
import type { FolkKind, Place } from './places/place';
import type { WorldLight } from './paint';
import { FOG, HUD } from './paint';

export const RUN = 96; // along the runner's road
export const SEATS = 132; // in front of the stage
const RING = [[4.05, 0.7, 0.5, 0.64], [6.05, -1.5, 0.6, 0.8], [4.75, -3, 0.15, 0.9]]; // the dancers at the front: across, along, turned to you, size

// Children and grown-ups, with a few very big ones
const size = (n: number) => 0.76 + noise(n + 12) * 0.42 + (noise(n + 77) > 0.88 ? 0.24 : 0);
const FACES: [number, number, number, [number, number, number][]][] = [
  [0, 0, 1, [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]], [0, 0, -1, [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]], [-1, 0, 0, [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]],
  [1, 0, 0, [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]], [0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]]
];
function shape(kind: FolkKind) {
  const bits = KINDS[kind](), g = new THREE.InstancedBufferGeometry(), place: number[] = [], normal: number[] = [], look: number[] = [], index: number[] = [];
  for (const [part, x, y, z, w, h, d, color] of bits) for (const [nx, ny, nz, at] of FACES) {
    const v = place.length / 3, c = rgb(color);
    for (const [a, b, e] of at) { place.push(x + (a * w) / 2, y + (b ? h : 0), z + (e * d) / 2); normal.push(nx, ny, nz); look.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, part + (color === W ? 0.5 : 0)); }
    index.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('look', new THREE.Float32BufferAttribute(look, 4)); g.setIndex(index);
  return g;
}

export class Folk {
  readonly object = new THREE.Group();
  private shapes: THREE.InstancedBufferGeometry[] = [];
  private uniforms;
  private material: THREE.ShaderMaterial;
  constructor(light: WorldLight) {
    this.uniforms = { ...light, uTravel: { value: 0 }, uLoop: { value: 144 }, uExtra: { value: 0 }, uBeat: { value: 0 }, uParty: { value: 0 }, uCheer: { value: 0 }, uGasp: { value: 0 }, uIdle: { value: 0 }, uStage: { value: 0 }, uEye: { value: new THREE.Vector3() }, uStar: { value: new THREE.Vector3() }, uClear: { value: new THREE.Vector2(1, 1) } };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `
        attribute vec4 look, spot, who, wear; // look: color and part. spot: x, z, turn, size. who: own number, when they come out, holds a light, how wide they stand
        uniform vec3 uAbove, uBelow, uSun, uFrom, uGold, uLamp; uniform vec3 uEye, uStar; uniform vec2 uClear; uniform float uTravel, uLoop, uExtra, uBeat, uParty, uCheer, uGasp, uIdle, uStage, uWake, uCalm, uGlow, uPower, uWave;
        varying vec3 vColor; ${FOG.vertex}
        const float TAU = 6.2831853;
        void main() {
          float part = floor(look.a), own = who.x, move = 1.0 - uCalm, side = sign(spot.x);
          float z = mix(mod(spot.y + uTravel, uLoop) - uLoop + 8.0, spot.y, uStage);
          float out_ = smoothstep(who.y - 0.05, who.y + 0.05, uWake); // they come out one by one
          float beat = uBeat - own * 0.09 - uStage * abs(spot.x) * 0.012;
          float hop = abs(sin(beat * 3.14159)) * uParty * (0.16 + own * 0.2) + uCheer * abs(sin(beat * 3.14159 + own)) * 0.35; hop = mix(hop, 0.0, uGasp); // everybody stops for a moment
          float sway = sin((uBeat / 4.0 + own * 0.3) * TAU) * (1.0 - uParty * 0.7);
          float near = (1.0 - uStage) * smoothstep(17.0, 8.0, abs(z + 6.0)); // they wave when Smidge runs past
          // Everybody has their own way to enjoy a song: 0 claps, 1 waves both arms from side to side, 2 lifts one fist, 3 only nods, 4 jumps
          float kind = floor(fract(own * 7.31) * 5.0), sways = step(0.5, kind) * step(kind, 1.5), fist = step(1.5, kind) * step(kind, 2.5), nods = step(2.5, kind) * step(kind, 3.5), jumps = step(3.5, kind);
          hop *= mix(1.0, 0.25, nods) * mix(1.0, 1.5, jumps) * mix(1.0, 0.6, sways); sway *= 1.0 + sways * 1.6;
          float greet = near * step(0.45, own);
          float clap = (1.0 - greet) * (1.0 - sways) * (1.0 - nods) * pow(0.5 + 0.5 * cos((beat - step(0.5, own)) * 3.14159), 5.0) * smoothstep(0.35, 0.6, uWake) * move;
          vec3 p = position;
          float mark = step(3.5, part), keep = part > 3.5 ? smoothstep(0.05, 0.4, uGasp) * step(own, 0.72) : part > 2.5 ? step(0.5, who.z) : 1.0;
          if (part > 0.5 && part < 3.5) { // arms turn around the shoulder
            float s = part < 1.5 ? -1.0 : 1.0; vec2 hinge = vec2(s * who.w * 0.5, 0.52);
            float up = mix(-0.75 + clap * 0.5, 0.75 + 0.45 * sin(beat * 3.14159 * 2.0) * move, uParty * (1.0 - nods) * mix(1.0, step(0.0, s), fist));
            up = mix(up, 1.05 + 0.3 * s * sin(beat * 3.14159) * move, sways * uParty);
            up = mix(up, 0.9 + 0.5 * sin(uIdle * 7.0 + own * 9.0) * move, greet * step(0.0, s)); up = mix(up, 1.15, max(uCheer, uPower * 0.7)); up = mix(up, 0.95, step(0.5, who.z) * step(0.0, s) * smoothstep(0.3, 0.7, uWake)); up = mix(up, 1.0, uGasp);
            float c = cos(up * s), n = sin(up * s); p.xy -= hinge; p.xy = vec2(p.x * c - p.y * n, p.x * n + p.y * c) + hinge;
            p.x *= 1.0 - clap * 0.25 * step(part, 2.5) - uGasp * 0.42; p.z += clap * 0.22 + uGasp * 0.3; // hands to the cheeks
          }
          p = mix(vec3(0.0, 2.0, 0.0), p, mark > 0.5 ? keep : 1.0) * (mark > 0.5 ? step(0.01, keep) : keep);
          p.x += sway * 0.09 * p.y * move; p.y *= 1.0 + hop * 0.12 * move - nods * 0.05 * (0.5 + 0.5 * cos(beat * TAU)) * smoothstep(0.3, 0.6, uWake) * move - uGasp * 0.14;
          p.y += hop * move; p *= out_; // they grow with their feet on the ground: somebody halfway may stay like that for a while, and a head in the grass looked odd
          float turn = spot.z + nods * (1.0 - uStage) * (own * 2.0 - 1.0) * 0.9 + jumps * uCheer * move * uCheer * 0.6 * sin(beat * 3.14159), c = cos(turn), n = sin(turn);
          vec3 at = vec3(p.x * c + p.z * n, p.y, -p.x * n + p.z * c) * spot.w * step(0.01, out_);
          vec3 no = vec3(normal.x * c + normal.z * n, normal.y, -normal.x * n + normal.z * c);
          // Nobody stands between the camera and Smidge, or right in front of the lens
          vec2 foot = vec2(spot.x + side * uExtra, z), way = uStar.xz - uEye.xz; float along = clamp(dot(foot - uEye.xz, way) / dot(way, way), 0.0, 1.0);
          at *= smoothstep(uClear.x, uClear.x + 0.5, distance(foot, uEye.xz + way * along)) * smoothstep(uClear.y + 0.6, uClear.y + 1.4, distance(foot, uEye.xz));
          vec4 w = vec4(at + vec3(spot.x + side * uExtra, -0.1, z), 1.0);
          vec3 color = pow(look.rgb * mix(vec3(1.0), wear.rgb, step(0.25, fract(look.a))), vec3(2.2));
          vec3 light = mix(uBelow, uAbove, no.y * 0.5 + 0.5) + uSun * max(dot(no, uFrom), 0.0) + uLamp * uGlow * (0.16 + 0.2 * max(-no.x * side, 0.0));
          vColor = mark > 0.5 ? color : part > 2.5 && look.r > 0.9 ? color * (0.35 + 1.05 * smoothstep(who.y, who.y + 0.15, uWake)) : color * light;
          float ring = length(w.xz - vec2(side * 3.5, -3.6)) - uWave; vColor += uGold * exp(-ring * ring * 0.5) * 0.22;
          vColor = mix(vColor, vColor * vec3(1.25, 1.08, 0.9), uPower * 0.5);
          gl_Position = projectionMatrix * viewMatrix * w; fogged(w.xyz);
        }`,
      fragmentShader: `varying vec3 vColor; ${FOG.fragment} ${HUD}
        void main() { gl_FragColor = vec4(mist(vColor) * quiet(), 1.0);
          #include <colorspace_fragment>
        }`
    });
  }

  // Everybody of a place, for the road and for the stage
  gather(place: Place): THREE.Mesh[] {
    const wear = place.tints.map(rgb);
    return place.folk.map((kind, k) => {
      const g = shape(kind), n = Math.ceil((RUN + SEATS) / 3), spot = new Float32Array(n * 4), who = new Float32Array(n * 4), cloth = new Uint8Array(n * 4), run = Math.ceil(RUN / 3);
      for (let i = 0; i < n; i++) {
        const id = i * 3 + k, own = noise(id + 11), stage = i >= run, c = wear[Math.floor(noise(id + 5) * wear.length)], shade = 0.86 + noise(id + 6) * 0.22;
        if (!stage) { // at the road: in small groups, close to the edge or in front of the stalls
          const s = id % 2 ? 1 : -1, group = Math.floor(id / 6), along = (group + 0.2 + noise(group) * 0.5) * (144 / (RUN / 6)) + (i % 3) * 1.05 + own * 0.8;
          const x = (s > 0 ? 5.3 : 3.3) + noise(id + 21) * 1.5; spot.set([s * x, along, s * -(0.5 + noise(id + 3) * 0.5), size(id)], i * 4);
          who.set([own, 0.06 + noise(group + 60) * 0.62 + (i % 3) * 0.04, noise(id + 33) > 0.66 ? 1 : 0, 0.7], i * 4);
        } else {
          const j = id - run * 3, s = j % 2 ? 1 : -1, row = (j >> 1) % 6, seat = Math.floor((j >> 1) / 6);
          if (j < 6) { // three on each side dance in a circle around the picture in the paving, and turn round to wave at you
            const n = j >> 1, [x, z, turn, big] = RING[n]; spot.set([s * x, z, -s * turn, big + own * 0.08], i * 4); who.set([0.5 + own * 0.5, 0.05 + n * 0.12, n === 1 ? 1 : 0, 0.7], i * 4);
            cloth.set([(c >> 16) * shade, ((c >> 8) & 255) * shade, (c & 255) * shade, 255].map((x) => Math.min(255, x)), i * 4); continue;
          }
          spot.set([s * (4.3 + row * 1.2 + noise(j + 7) * 0.75), -4.4 + (row > 2 ? 2.4 : 0) - seat * 2.5 - (row % 2) * 1.1 - noise(j + 3) * 1.4, Math.PI + s * (0.05 + noise(j + 8) * 0.7), row ? size(j) : Math.min(1.1, size(j))], i * 4);
          who.set([own, noise(j + 90) * 0.4, j % 3 === 0 ? 1 : 0, 0.7], i * 4);
        }
        cloth.set([(c >> 16) * shade, ((c >> 8) & 255) * shade, (c & 255) * shade, stage ? 255 : 0].map((x) => Math.min(255, x)), i * 4);
      }
      const add = (name: string, a: THREE.InstancedBufferAttribute) => g.setAttribute(name, a);
      add('spot', new THREE.InstancedBufferAttribute(spot, 4)); add('who', new THREE.InstancedBufferAttribute(who, 4)); add('wear', new THREE.InstancedBufferAttribute(cloth, 4, true));
      g.instanceCount = n; g.userData = { run, n };
      const mesh = new THREE.Mesh(g, this.material); mesh.frustumCulled = false;
      return mesh;
    });
  }
  show(meshes: THREE.Mesh[]) { this.object.clear(); this.shapes = meshes.map((m) => m.geometry as THREE.InstancedBufferGeometry); for (const m of meshes) this.object.add(m); }

  // Keeps the view on Smidge free: `wide` beside the line from the camera to him, `near` around the camera
  clear(camera: THREE.Vector3, smidge: THREE.Vector3, wide: number, near: number) { const u = this.uniforms; u.uEye.value.copy(camera); u.uStar.value.copy(smidge); u.uClear.value.set(wide, near); }

  update(stage: boolean, few: number, v: { travel: number; loop: number; extra: number; beat: number; party: number; cheer: number; gasp: number; idle: number }) {
    const u = this.uniforms;
    u.uTravel.value = v.travel % v.loop; u.uLoop.value = v.loop; u.uExtra.value = v.extra; u.uBeat.value = v.beat; u.uParty.value = v.party; u.uCheer.value = v.cheer; u.uGasp.value = v.gasp; u.uIdle.value = v.idle % 1000; u.uStage.value = stage ? 1 : 0;
    this.material.uniforms = u;
    for (const g of this.shapes) { const { run, n } = g.userData as { run: number; n: number }; part(g, stage ? run : 0, Math.round((stage ? n - run : run) * few)); }
  }
}
// Draws only some of the copies: the ones at the road, or the ones at the stage. They are kept in one list, so the first number has to move
function part(g: THREE.InstancedBufferGeometry, from: number, count: number) {
  if (g.userData.from !== from) {
    for (const name of ['spot', 'who', 'wear']) {
      const a = g.getAttribute(name) as THREE.InstancedBufferAttribute, all = (g.userData[name] ??= a.array.slice()) as Float32Array;
      (a.array as Float32Array).set(all.subarray(from * 4)); a.needsUpdate = true;
    }
    g.userData.from = from;
  }
  g.instanceCount = count;
}
