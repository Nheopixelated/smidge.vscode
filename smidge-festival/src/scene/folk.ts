// The people of a place: little block creatures who come out while you play well, wave, clap and dance.
// The graphics card moves them, so a hundred of them cost no more than one.
import * as THREE from 'three';
import { noise, rgb } from './places/build';
import type { FolkKind, Place } from './places/place';
import type { WorldLight } from './paint';
import { FOG, HUD } from './paint';

export const RUN = 96; // along the runner's road
export const SEATS = 132; // in front of the stage
const RING = [[4.05, 0.7, 0.5, 0.64], [6.05, -1.5, 0.6, 0.8], [4.75, -3, 0.15, 0.9]]; // the dancers at the front: across, along, turned to you, size

type Part = 0 | 1 | 2 | 3 | 4; // body, left arm, right arm, the light in the right hand, the ! over the head
type Bit = [part: Part, x: number, y: number, z: number, w: number, h: number, d: number, color: string];
const EYE = '#241a34', W = '#ffffff'; // white takes the color of each one's clothes
const base = (wide = 0.8, tall = 0.72, belly = '#e6dcf0'): Bit[] => [
  [0, 0, 0.12, 0, wide, tall, 0.62, W], [0, 0, 0.12 + tall, 0, wide * 0.78, 0.14, 0.48, W], [0, -wide * 0.27, 0, 0, 0.22, 0.14, 0.42, '#b8a8c0'], [0, wide * 0.27, 0, 0, 0.22, 0.14, 0.42, '#b8a8c0'],
  [0, 0, 0.16, 0.3, wide * 0.6, tall * 0.4, 0.05, belly], [0, -0.17, 0.12 + tall * 0.56, 0.31, 0.1, 0.18, 0.05, EYE], [0, 0.17, 0.12 + tall * 0.56, 0.31, 0.1, 0.18, 0.05, EYE], [0, 0, 0.12 + tall * 0.46, 0.31, 0.12, 0.05, 0.05, EYE],
  [0, -0.28, 0.12 + tall * 0.42, 0.31, 0.12, 0.07, 0.04, '#d88a98'], [0, 0.28, 0.12 + tall * 0.42, 0.31, 0.12, 0.07, 0.04, '#d88a98'], ...arms(wide),
  [4, 0, 2.3, 0, 0.24, 0.5, 0.14, '#ffe9b0'], [4, 0, 2.02, 0, 0.24, 0.18, 0.14, '#ffe9b0'], [4, 0, 1.94, -0.06, 0.42, 0.94, 0.08, '#33243f']
];
const arms = (wide: number): Bit[] => [[1, -wide / 2 - 0.14, 0.44, 0.04, 0.34, 0.17, 0.19, W], [2, wide / 2 + 0.14, 0.44, 0.04, 0.34, 0.17, 0.19, W], [3, wide / 2 + 0.34, 0.5, 0.06, 0.05, 0.4, 0.05, '#4a3c58'], [3, wide / 2 + 0.34, 0.86, 0.06, 0.2, 0.22, 0.2, '#ffc068']];
const KINDS: Record<FolkKind, () => Bit[]> = {
  puff: () => [...base(), [0, -0.24, 0.94, 0, 0.18, 0.26, 0.16, W], [0, 0.24, 0.94, 0, 0.18, 0.26, 0.16, W]],
  fan: () => [...base(), [0, 0, 0.98, 0, 0.84, 0.08, 0.68, '#8a5cb0'], [0, 0, 1.06, 0, 0.5, 0.2, 0.42, '#9a6cc0'], [0, 0.06, 1.26, 0, 0.26, 0.2, 0.22, '#8a5cb0'], [0, 0, 1.06, 0, 0.54, 0.06, 0.46, '#d8b060']],
  scruff: () => [...base(0.7, 0.84), [0, -0.14, 1.08, 0, 0.12, 0.26, 0.12, W], [0, 0.06, 1.08, 0, 0.12, 0.16, 0.12, W], [0, 0.22, 1.06, 0, 0.12, 0.22, 0.12, W], [0, 0, 0.2, 0, 0.76, 0.14, 0.68, '#c87a7a']],
  capling: () => [...base(0.62, 0.66, '#f0e4d0'), [0, 0, 0.82, 0, 1.14, 0.18, 1, '#b0605a'], [0, 0, 1, 0, 0.86, 0.18, 0.76, '#c07866'], [0, 0, 1.18, 0, 0.46, 0.1, 0.4, '#b0605a'], [0, -0.3, 0.98, 0.32, 0.2, 0.12, 0.16, '#f0dcc0'], [0, 0.26, 1.06, 0.26, 0.16, 0.14, 0.16, '#f0dcc0'], [0, 0.4, 0.86, 0.42, 0.16, 0.12, 0.18, '#f0dcc0']],
  sprig: () => [...base(0.76, 0.6), [0, 0, 0.84, 0, 0.08, 0.3, 0.08, '#5a8a5c'], [0, -0.17, 1.08, 0, 0.32, 0.09, 0.2, '#7ab070'], [0, 0.18, 1.14, 0, 0.32, 0.09, 0.2, '#8ec480'], [0, 0, 0.12, 0, 0.82, 0.12, 0.66, '#5a8a5c']],
  moth: () => [...base(0.6, 0.76), [0, -0.52, 0.34, -0.2, 0.56, 0.66, 0.06, '#c8b0d0'], [0, 0.52, 0.34, -0.2, 0.56, 0.66, 0.06, '#c8b0d0'], [0, -0.54, 0.56, -0.16, 0.22, 0.22, 0.06, '#8a6aa0'], [0, 0.54, 0.56, -0.16, 0.22, 0.22, 0.06, '#8a6aa0'], [0, -0.16, 1, 0, 0.06, 0.3, 0.06, EYE], [0, 0.16, 1, 0, 0.06, 0.3, 0.06, EYE], [0, 0, 0.72, 0, 0.7, 0.16, 0.66, '#f0e8dc']],
  boxbot: () => [...base(0.84, 0.6, '#5a6488'), [0, 0, 0.88, 0, 0.6, 0.4, 0.5, W], [0, 0, 0.94, 0.25, 0.48, 0.24, 0.04, '#2a3050'], [0, -0.12, 1, 0.28, 0.1, 0.12, 0.03, '#a8e8e0'], [0, 0.12, 1, 0.28, 0.1, 0.12, 0.03, '#a8e8e0'], [0, 0, 1.28, 0, 0.05, 0.22, 0.05, '#5a6488'], [0, 0, 1.48, 0, 0.13, 0.13, 0.13, '#d88a78']],
  telly: () => [...base(0.6, 0.5), [0, 0, 0.7, 0, 0.9, 0.62, 0.54, '#5a5478'], [0, 0, 0.78, 0.26, 0.7, 0.44, 0.05, '#b0d0d8'], [0, -0.16, 0.94, 0.3, 0.1, 0.16, 0.03, EYE], [0, 0.16, 0.94, 0.3, 0.1, 0.16, 0.03, EYE], [0, 0, 0.86, 0.3, 0.2, 0.05, 0.03, EYE], [0, -0.16, 1.3, 0, 0.05, 0.24, 0.05, '#8a84a8'], [0, 0.2, 1.3, 0, 0.05, 0.3, 0.05, '#8a84a8']],
  brolly: () => [...base(0.7, 0.72), [0, 0, 0.9, 0, 0.06, 0.6, 0.06, '#4a4468'], [0, 0, 1.44, 0, 1.3, 0.12, 1.2, W], [0, 0, 1.56, 0, 0.9, 0.12, 0.82, W], [0, 0, 1.68, 0, 0.4, 0.1, 0.36, W], [0, -0.52, 1.36, 0, 0.12, 0.1, 1, W], [0, 0.52, 1.36, 0, 0.12, 0.1, 1, W]],
  windup: () => [...base(0.78, 0.7, '#f4e6cc'), [0, 0, 0.96, 0, 0.5, 0.1, 0.4, '#d0a25a'], [0, 0, 1.06, 0, 0.14, 0.14, 0.14, '#c86a6a'], [0, 0, 0.42, -0.42, 0.1, 0.1, 0.24, '#c8b070'], [0, 0, 0.34, -0.56, 0.42, 0.26, 0.08, '#d8c080']],
  duckling: () => [...base(0.74, 0.62, '#fff4d8'), [0, 0, 0.42, 0.36, 0.3, 0.12, 0.2, '#e09a50'], [0, 0, 0.86, 0, 0.5, 0.1, 0.4, W], [0, 0.04, 0.94, -0.04, 0.12, 0.2, 0.12, W], [0, -0.3, 0.02, 0.6, 0.2, 0.2, 0.08, '#c86a6a'], [0, 0.3, 0.02, 0.6, 0.2, 0.2, 0.08, '#c86a6a']],
  knight: () => [...base(0.72, 0.62, '#a8b0c8'), [0, 0, 0.6, 0, 0.8, 0.42, 0.68, '#8f98b4'], [0, 0, 0.72, 0.33, 0.56, 0.12, 0.06, EYE], [0, 0, 1, 0, 0.6, 0.12, 0.5, '#a8b0c8'], [0, 0, 1.12, -0.06, 0.12, 0.34, 0.3, '#c86a6a']],
  imp: () => [...base(0.74, 0.72, '#f0c8b0'), [0, -0.26, 0.94, 0, 0.14, 0.24, 0.14, '#f0dcc0'], [0, 0.26, 0.94, 0, 0.14, 0.24, 0.14, '#f0dcc0'], [0, -0.34, 1.12, 0, 0.12, 0.14, 0.12, '#f0dcc0'], [0, 0.34, 1.12, 0, 0.12, 0.14, 0.12, '#f0dcc0'], [0, 0.5, 0.2, -0.2, 0.36, 0.1, 0.1, W], [0, 0.66, 0.26, -0.2, 0.12, 0.26, 0.1, W]],
  ember: () => [...base(0.7, 0.64, '#ffd890'), [0, 0, 0.88, 0, 0.56, 0.2, 0.46, '#ff9a50'], [0, -0.08, 1.06, 0, 0.32, 0.2, 0.28, '#ffb858'], [0, 0.06, 1.24, 0, 0.16, 0.2, 0.16, '#ffd880']],
  bones: () => [...base(0.62, 0.6, '#4a4058'), [0, 0, 0.66, 0, 0.72, 0.5, 0.58, '#e8dcc8'], [0, -0.17, 0.82, 0.3, 0.16, 0.18, 0.04, EYE], [0, 0.17, 0.82, 0.3, 0.16, 0.18, 0.04, EYE], [0, 0, 0.7, 0.3, 0.3, 0.06, 0.04, EYE], [0, 0, 0.12, 0, 0.7, 0.14, 0.68, '#a85a68'], [0, 0, 1.14, 0, 0.5, 0.12, 0.4, '#a85a68']],
  cloudlet: () => [...base(0.84, 0.56, '#ffffff'), [0, -0.4, 0.3, 0, 0.36, 0.4, 0.5, W], [0, 0.4, 0.34, 0, 0.36, 0.38, 0.5, W], [0, -0.16, 0.72, 0, 0.5, 0.24, 0.5, W], [0, 0.22, 0.74, 0, 0.36, 0.16, 0.4, W]],
  pilot: () => [...base(0.7, 0.74, '#f0dcc0'), [0, 0, 0.82, 0, 0.78, 0.24, 0.66, '#8a5f58'], [0, 0, 1.04, 0, 0.56, 0.1, 0.48, '#9a6e64'], [0, -0.16, 0.86, 0.34, 0.24, 0.17, 0.06, '#d8b878'], [0, 0.16, 0.86, 0.34, 0.24, 0.17, 0.06, '#d8b878'], [0, 0, 0.2, 0, 0.78, 0.13, 0.7, '#c0748c'], [0, 0.4, 0.14, -0.3, 0.16, 0.12, 0.44, '#c0748c']],
  kite: () => [...base(0.6, 0.7), [0, 0, 0.9, 0.02, 0.74, 0.1, 0.62, '#6488b8'], [0, 0, 1, 0, 0.1, 0.3, 0.1, '#d8ac68'], [0, -0.13, 1.2, 0, 0.26, 0.08, 0.08, '#c0748c'], [0, 0.13, 1.2, 0, 0.26, 0.08, 0.08, '#c0748c'], [0, 0, 0.36, 0.38, 0.2, 0.1, 0.2, '#e8a860']],
  alleycat: () => [...base(0.72, 0.76, '#f0e4dc'), [0, -0.24, 0.98, 0, 0.2, 0.2, 0.18, W], [0, 0.24, 0.98, 0, 0.2, 0.2, 0.18, W], [0, 0.24, 1.14, 0, 0.1, 0.1, 0.14, W], [0, -0.24, 1.14, 0, 0.1, 0.1, 0.14, W], [0, 0.44, 0.2, -0.24, 0.12, 0.12, 0.3, W], [0, 0.46, 0.3, -0.34, 0.12, 0.5, 0.12, W]],
  rat: () => [...base(0.66, 0.62, '#f0dcd8'), [0, -0.34, 0.74, 0, 0.3, 0.3, 0.1, W], [0, 0.34, 0.74, 0, 0.3, 0.3, 0.1, W], [0, -0.34, 0.8, 0.05, 0.16, 0.18, 0.04, '#d89aa0'], [0, 0.34, 0.8, 0.05, 0.16, 0.18, 0.04, '#d89aa0'], [0, 0, 0.42, 0.36, 0.14, 0.1, 0.12, '#d88a98'], [0, 0, 0.12, 0, 0.72, 0.16, 0.68, '#6a7a9a']],
  hoodie: () => [...base(0.78, 0.74, '#4a4060'), [0, 0, 0.58, -0.05, 0.92, 0.44, 0.6, W], [0, 0, 1, -0.06, 0.7, 0.12, 0.54, W], [0, -0.1, 0.44, 0.33, 0.04, 0.16, 0.04, '#f0e8f0'], [0, 0.1, 0.44, 0.33, 0.04, 0.16, 0.04, '#f0e8f0'], [0, -0.42, 0.66, 0.08, 0.12, 0.26, 0.26, '#d0a25a'], [0, 0.42, 0.66, 0.08, 0.12, 0.26, 0.26, '#d0a25a']]
};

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
        uniform vec3 uAbove, uBelow, uSun, uFrom, uGold; uniform vec3 uEye, uStar; uniform vec2 uClear; uniform float uTravel, uLoop, uExtra, uBeat, uParty, uCheer, uGasp, uIdle, uStage, uWake, uCalm, uGlow, uPower, uWave;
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
          float greet = near * step(0.45, own);
          float clap = (1.0 - greet) * pow(0.5 + 0.5 * cos((beat - step(0.5, own)) * 3.14159), 5.0) * smoothstep(0.35, 0.6, uWake) * move;
          vec3 p = position;
          float mark = step(3.5, part), keep = part > 3.5 ? smoothstep(0.05, 0.4, uGasp) * step(own, 0.72) : part > 2.5 ? step(0.5, who.z) : 1.0;
          if (part > 0.5 && part < 3.5) { // arms turn around the shoulder
            float s = part < 1.5 ? -1.0 : 1.0; vec2 hinge = vec2(s * who.w * 0.5, 0.52);
            float up = mix(-0.75 + clap * 0.5, 0.75 + 0.45 * sin(beat * 3.14159 * 2.0) * move, uParty * step(0.3, own));
            up = mix(up, 0.9 + 0.5 * sin(uIdle * 7.0 + own * 9.0) * move, greet * step(0.0, s)); up = mix(up, 1.15, max(uCheer, uPower * 0.7)); up = mix(up, 0.95, step(0.5, who.z) * step(0.0, s) * smoothstep(0.3, 0.7, uWake)); up = mix(up, 1.0, uGasp);
            float c = cos(up * s), n = sin(up * s); p.xy -= hinge; p.xy = vec2(p.x * c - p.y * n, p.x * n + p.y * c) + hinge;
            p.x *= 1.0 - clap * 0.25 * step(part, 2.5) - uGasp * 0.42; p.z += clap * 0.22 + uGasp * 0.3; // hands to the cheeks
          }
          p = mix(vec3(0.0, 2.0, 0.0), p, mark > 0.5 ? keep : 1.0) * (mark > 0.5 ? step(0.01, keep) : keep);
          p.x += sway * 0.09 * p.y * move; p.y *= 1.0 + hop * 0.12 * move - uGasp * 0.14;
          p.y += hop * move + (1.0 - out_) * -1.4; p *= mix(0.6, 1.0, out_);
          float turn = spot.z, c = cos(turn), n = sin(turn);
          vec3 at = vec3(p.x * c + p.z * n, p.y, -p.x * n + p.z * c) * spot.w * step(0.01, out_);
          vec3 no = vec3(normal.x * c + normal.z * n, normal.y, -normal.x * n + normal.z * c);
          // Nobody stands between the camera and Smidge, or right in front of the lens
          vec2 foot = vec2(spot.x + side * uExtra, z), way = uStar.xz - uEye.xz; float along = clamp(dot(foot - uEye.xz, way) / dot(way, way), 0.0, 1.0);
          at *= smoothstep(uClear.x, uClear.x + 0.5, distance(foot, uEye.xz + way * along)) * smoothstep(uClear.y, uClear.y + 1.6, distance(foot, uEye.xz));
          vec4 w = vec4(at + vec3(spot.x + side * uExtra, -0.1, z), 1.0);
          vec3 color = pow(look.rgb * mix(vec3(1.0), wear.rgb, step(0.25, fract(look.a))), vec3(2.2));
          vec3 light = mix(uBelow, uAbove, no.y * 0.5 + 0.5) + uSun * max(dot(no, uFrom), 0.0) + vec3(1.0, 0.62, 0.32) * uGlow * (0.16 + 0.2 * max(-no.x * side, 0.0));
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
          const s = id % 2 ? 1 : -1, group = Math.floor(id / 6), along = (group + 0.2 + noise(group) * 0.5) * (144 / (RUN / 6)) + (i % 3) * 1.05 + own * 0.4;
          const x = (s > 0 ? 5.3 : 3.3) + noise(id + 21) * 1.5; spot.set([s * x, along, s * -(0.5 + noise(id + 3) * 0.5), 0.92 + noise(id + 12) * 0.34], i * 4);
          who.set([own, 0.06 + noise(group + 60) * 0.62 + (i % 3) * 0.04, noise(id + 33) > 0.66 ? 1 : 0, 0.7], i * 4);
        } else {
          const j = id - run * 3, s = j % 2 ? 1 : -1, row = (j >> 1) % 6, seat = Math.floor((j >> 1) / 6);
          if (j < 6) { // three on each side dance in a circle around the picture in the paving, and turn round to wave at you
            const n = j >> 1, [x, z, turn, big] = RING[n]; spot.set([s * x, z, -s * turn, big + own * 0.08], i * 4); who.set([0.5 + own * 0.5, 0.05 + n * 0.12, n === 1 ? 1 : 0, 0.7], i * 4);
            cloth.set([(c >> 16) * shade, ((c >> 8) & 255) * shade, (c & 255) * shade, 255].map((x) => Math.min(255, x)), i * 4); continue;
          }
          spot.set([s * (4.3 + row * 1.22 + noise(j + 7) * 0.4), -4.6 + (row > 2 ? 2.4 : 0) - seat * 2.5 - noise(j + 3) * 0.9, Math.PI + s * (0.2 + noise(j + 8) * 0.35), 0.95 + noise(j + 12) * 0.4], i * 4);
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
