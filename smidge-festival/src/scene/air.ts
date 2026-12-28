// What hangs, falls and flies in the air: fireflies, rain or leaves, birds, paper lanterns, and small fireworks far from the road.
// Everything is worked out on the graphics card from a few numbers.
import * as THREE from 'three';
import { FOG, HUD, type WorldLight } from './paint';
import { noise } from './places/build';
import type { Air as Look } from './places/place';

const MOTES = 260, LANTERNS = 54, BIRDS = 11, BURSTS = 6, BITS = 60;
const seeds = (g: THREE.InstancedBufferGeometry, n: number, from: number) => {
  const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = noise(i + from);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
};
const from = (shape: THREE.BufferGeometry) => { const g = new THREE.InstancedBufferGeometry(); g.index = shape.index; g.setAttribute('position', shape.attributes.position); return g; };

export class Air {
  readonly object = new THREE.Group();
  private motes = from(new THREE.PlaneGeometry(1, 1));
  private own;
  private bursts = Array.from({ length: BURSTS }, () => new THREE.Vector4(0, 0, 0, 9));
  private next = 0;
  private waiting: number[] = []; // seconds until each firework goes up
  private float = 0;
  private gift = false; // after a finale the lanterns go out faster than after Smidge Power
  private let = 0; // seconds in which the lanterns fly, whatever the song does
  private sparks: THREE.Mesh;
  private lanterns: THREE.Mesh;
  private birds: THREE.Mesh;
  private count = 0;
  private first = 4; // the first pictures draw everything once, so nothing has to be prepared in the middle of a song

  constructor(light: WorldLight) {
    this.own = { ...light, uShift: { value: 0 }, uKind: { value: 0 }, uSize: { value: 0.07 }, uOne: { value: new THREE.Color() }, uTwo: { value: new THREE.Color() }, uBird: { value: new THREE.Color() }, uExtra: { value: 0 }, uFloat: { value: 0 }, uRise: { value: 0 }, uBursts: { value: this.bursts }, uShape: { value: 0 } };
    seeds(this.motes, MOTES, 1);
    const mesh = (g: THREE.InstancedBufferGeometry, vertexShader: string, fragmentShader: string, more = {}) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.own, vertexShader, fragmentShader, ...more })); m.frustumCulled = false; this.object.add(m); return m; };
    const plain = `varying vec4 vColor; uniform float uMist; void main() { if (vColor.a < 0.02) discard; gl_FragColor = vec4(vColor.rgb, vColor.a * (1.0 - uMist));
      #include <colorspace_fragment>
    }`;
    mesh(this.motes, `
      attribute vec4 seed; uniform vec3 uOne, uTwo; uniform float uTime, uShift, uKind, uSize, uExtra, uWake, uCalm; varying vec4 vColor;
      void main() {
        float t = uTime * (1.0 - uCalm), fall = uKind > 2.5 ? -1.1 : uKind > 1.5 ? 1.3 : uKind > 0.5 ? -15.0 : 0.12; // drift 0, rain 1, rise 2, fall 3
        vec3 p = vec3(seed.x * 52.0 - 26.0, mod(seed.y * 13.0 + t * fall * (0.7 + seed.w * 0.6), 13.0), mod(seed.z * 58.0 + uShift, 58.0) - 50.0);
        float wind = uKind > 0.5 && uKind < 1.5 ? 0.0 : 1.0;
        p.x += (sin(t * (0.4 + seed.w) + seed.x * 40.0) * 0.9 + (uKind > 2.5 ? sin(t * 0.7 + seed.z * 20.0) * 0.8 : 0.0)) * wind;
        p.y += sin(t * (0.5 + seed.x) + seed.z * 30.0) * 0.4 * wind;
        float road = p.z > -46.0 ? smoothstep(2.6, 4.2, abs(p.x) - uExtra) : 1.0; // never over the notes
        float blink = uKind < 0.5 ? 0.35 + 0.65 * smoothstep(0.2, 0.8, sin(t * (0.5 + seed.w * 0.5) + seed.y * 50.0) * 0.5 + 0.5) : 1.0;
        vColor = vec4(mix(uOne, uTwo, step(0.6, seed.w)), road * blink * (uKind > 0.5 && uKind < 1.5 ? 0.34 : 0.8) * (0.55 + 0.45 * uWake) * smoothstep(0.0, 1.0, p.y) * smoothstep(13.0, 11.0, p.y));
        vec4 seen = viewMatrix * vec4(p, 1.0);
        vColor.a *= smoothstep(2.0, 5.0, -seen.z); // right in front of the camera a drop would be a big grey box
        seen.xy += position.xy * uSize * (0.7 + seed.w * 0.7) * vec2(1.0, uKind > 0.5 && uKind < 1.5 ? 11.0 : 1.0);
        gl_Position = projectionMatrix * seen;
      }`, plain, { transparent: true, depthWrite: false });

    // Paper lanterns that people let go: with Smidge Power, and at the end of a great song
    const paper = from(new THREE.BoxGeometry(1, 1.25, 1)); seeds(paper, LANTERNS, 2000);
    this.lanterns = mesh(paper, `
      attribute vec4 seed; uniform float uFloat, uRise, uExtra, uCalm; varying vec4 vColor; varying float vUp; ${FOG.vertex}
      void main() {
        float t = fract(seed.x * 0.62 + uRise * 0.05 * (0.8 + seed.w * 0.4)), side = seed.y > 0.5 ? 1.0 : -1.0, back = fract(seed.y * 2.0), away = 15.0 + back * back * 52.0;
        vec3 c = vec3(side * (4.6 + uExtra + seed.z * away * 0.56), 0.4 + t * (5.5 + away * 0.16), 4.7 - away); c.x += sin(uRise * 0.5 + seed.w * 20.0) * 0.5 * (1.0 - uCalm);
        float big = (0.42 + seed.w * 0.22 + away * 0.008) * smoothstep(seed.z * 0.35, seed.z * 0.35 + 0.4, uFloat) * smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.9, 1.0, t));
        vec4 w = vec4(position * big + c, 1.0); vUp = position.y;
        vColor = vec4(mix(vec3(0.9, 0.34, 0.1), vec3(1.0, 0.62, 0.22), seed.w), 1.0);
        gl_Position = projectionMatrix * viewMatrix * w; fogged(w.xyz);
      }`, `varying vec4 vColor; varying float vUp; ${FOG.fragment} ${HUD} void main() { vec3 c = vColor.rgb * (vUp > 0.45 || vUp < -0.55 ? 0.28 : vUp < -0.1 ? 1.25 : 0.9); gl_FragColor = vec4(mist(c) * quiet(), 1.0);
        #include <colorspace_fragment>
      }`);

    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, 1, 0.2, 0, 0, 0, -0.3, 0, 0, 0.3, 0, 0, -0.3, -1, 0.2, 0], 3)); wing.setIndex([0, 1, 2, 3, 4, 5]);
    const flock = from(wing); seeds(flock, BIRDS, 4000);
    this.birds = mesh(flock, `
      attribute vec4 seed; uniform vec3 uBird; uniform float uTime, uCalm; varying vec4 vColor; ${FOG.vertex}
      void main() {
        float t = uTime * (1.0 - uCalm), group = step(0.5, seed.x), a = t * 0.13 * (group * 2.0 - 1.0) + group * 2.0 + seed.y * 0.5;
        vec3 c = vec3(cos(a) * (24.0 + seed.z * 6.0) + (group * 2.0 - 1.0) * 8.0, 12.5 + seed.w * 4.0 + group * 2.0 + sin(t * 0.5 + seed.x * 9.0), -62.0 + sin(a) * 9.0);
        vec3 p = position * (0.7 + seed.w * 0.35); p.y += abs(position.x) * sin(t * (6.0 + seed.y * 2.0) + seed.z * 9.0) * 0.55;
        float turn = -a, co = cos(turn), si = sin(turn); p.xz = vec2(p.x * co + p.z * si, -p.x * si + p.z * co);
        vec4 w = vec4(p + c, 1.0); vColor = vec4(uBird, 1.0); gl_Position = projectionMatrix * viewMatrix * w; fogged(w.xyz);
      }`, plain, { side: THREE.DoubleSide });

    const bits = from(new THREE.PlaneGeometry(1, 1)); seeds(bits, BURSTS * BITS, 6000);
    const which = new Float32Array(BURSTS * BITS).map((_, i) => Math.floor(i / BITS)); bits.setAttribute('which', new THREE.InstancedBufferAttribute(which, 1));
    this.sparks = mesh(bits, `
      attribute vec4 seed; attribute float which; uniform vec4 uBursts[${BURSTS}]; uniform float uShape; varying vec4 vColor; // uShape: 0 balls, 1 stars, 2 golden stars
      void main() {
        vec4 b = uBursts[int(which)]; float age = b.w, up = clamp(age / 0.5, 0.0, 1.0), go = max(0.0, age - 0.5), a = seed.x * 6.2831853, h = seed.y * 2.0 - 1.0, r = sqrt(1.0 - h * h);
        vec3 way = vec3(cos(a) * r, h, sin(a) * r);
        if (uShape > 0.5) { float five = mod(a + 0.6283185, 1.2566371) - 0.6283185; way = vec3(sin(a), cos(a), 0.0) * 0.4 / cos(1.2566371 - abs(five)) * (0.5 + 0.5 * step(0.3, seed.y)); } // the outline of a star, and a smaller one in it
        vec3 p = vec3(b.x, mix(1.0, b.y, 1.0 - (1.0 - up) * (1.0 - up)), b.z) + way * (1.0 - exp(-2.6 * go)) * mix(4.4 + seed.z * 1.8, 6.2, step(0.5, uShape)) - vec3(0.0, go * go * 0.9, 0.0);
        float show = go > 0.0 ? 1.0 - smoothstep(0.55, 1.25, go + seed.w * 0.3) : step(seed.x, 0.08) * step(0.01, age); // one spark on the way up
        vColor = vec4(mix(vec3(0.95, 0.55, 0.2), mod(which, 3.0) < 0.5 ? vec3(0.8, 0.4, 0.42) : mod(which, 3.0) < 1.5 ? vec3(0.95, 0.78, 0.5) : vec3(0.5, 0.58, 0.72), step(0.4, seed.w)), show * 0.85); if (uShape > 1.5) vColor.rgb = mix(vec3(1.0, 0.66, 0.2), vec3(1.0, 0.86, 0.5), seed.w);
        vec4 seen = viewMatrix * vec4(p, 1.0); seen.xy += position.xy * (0.44 + seed.z * 0.2) * show; gl_Position = projectionMatrix * seen;
      }`, plain, { transparent: true, depthWrite: false });
  }

  dress(look: Look, birds: string) {
    this.own.uKind.value = { drift: 0, rain: 1, rise: 2, fall: 3 }[look.kind]; this.own.uSize.value = look.size; this.own.uOne.value.set(look.colors[0]); this.own.uTwo.value.set(look.colors[1]); this.own.uBird.value.set(birds); this.count = look.count;
  }
  // Small fireworks behind the houses, always one on the left and one on the right, and a third of a second until the next two. The last spark is gone after two and a half seconds.
  // shape: 0 balls, 1 stars, 2 golden stars
  fireworks(n: number, shape = 0) { this.own.uShape.value = shape; for (let i = 0; i < n; i++) this.waiting.push(0.05 + (i >> 1) * 0.32); }
  release() { this.let = 1.6; this.gift = true; } // people let go of their paper lanterns

  update(dt: number, amount: number, shift: number, extra: number, float: number, calm: boolean) {
    this.let = Math.max(0, this.let - dt); if (float > 0) this.gift = false; if (this.let) float = 1;
    if (this.float < 0.02 && float > 0) this.own.uRise.value = calm ? 6 : 0; // a new flight begins at the ground. Without movement they simply hang there
    if (!calm) this.own.uRise.value += dt;
    this.motes.instanceCount = Math.round(this.count * amount);
    this.own.uShift.value = shift % 58; this.own.uExtra.value = extra;
    this.float += (float - this.float) * Math.min(1, dt * (float > this.float ? (this.gift ? 4 : 2.2) : this.gift ? 1.8 : 0.5));
    this.own.uFloat.value = this.float; this.lanterns.visible = this.float > 0.01;
    for (let i = this.waiting.length; i--;) {
      if ((this.waiting[i] -= dt) > 0) continue;
      this.waiting.splice(i, 1);
      if (calm) continue;
      const k = this.next++, side = k % 2 ? 1 : -1;
      this.bursts[k % BURSTS].set(side * (13 + noise(k + 3) * 11), 10 + noise(k + 8) * 4, -70 - noise(k) * 8, 0);
    }
    let any = false;
    for (const b of this.bursts) if (b.w < 3) { b.w += dt; any = true; }
    this.sparks.visible = any;
    this.birds.visible = amount > 0.4;
    if (this.first > 0) { this.first--; this.sparks.visible = this.lanterns.visible = this.birds.visible = true; }
  }
}
