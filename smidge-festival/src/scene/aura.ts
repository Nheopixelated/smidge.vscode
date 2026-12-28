// The glow around Smidge while Smidge Power is on. Works around any character.
// Drawn by small programs on the graphics card, so it costs almost nothing per frame.
import * as THREE from 'three';

export interface AuraView { boost: number; charge: number; beat: number; energy: number; calm: boolean; dt: number }

const MOTES = 64; // little squares floating up
const STARS = 8; // plus signs circling the hat
const FLOOR = 5; // how wide the glowing floor square is
const SPARKLES = 44; // little stars when it begins
// When it begins, sparkles are pulled in first. The burst comes with the big hit in the sound.
const GATHER = 0.2; // seconds
const BURST = 0.95;
// Fades out whatever would cover the note road. The road is 4.6 wide (uExtra: more on each side with the fifth lane),
// and the singer's stage is far behind it
const OFF_ROAD = 'uniform float uExtra; float offRoad(vec3 at) { return at.z < -20.0 ? 1.0 : smoothstep(2.0, 2.7, abs(at.x) - uExtra); }';

export class Aura {
  readonly object = new THREE.Group(); // stands on y = 0 around a character about 1.6 tall
  private amount = 1;
  private age = 9; // seconds since the burst began
  private hint = 0;
  private pieces = new THREE.InstancedBufferGeometry();
  private sparkles = new THREE.InstancedBufferGeometry();
  readonly extra = { value: 0 };
  // Shared by both materials
  private shared = {
    uBeat: { value: 0 }, uShow: { value: 0 }, uPulse: { value: 1 }, uCalm: { value: 0 },
    uColors: { value: [0, 1, 2, 3].map(() => new THREE.Color('#a855f7')) }
  };
  private floor = { ...this.shared, uHint: { value: 0 }, uBurst: { value: 0 }, uBurstShow: { value: 0 }, uWide: { value: 1 }, uExtra: this.extra };
  private bang = { uColors: this.shared.uColors, uIn: { value: 0 }, uOut: { value: 0 }, uLight: { value: 0 }, uExtra: this.extra };
  private floating: THREE.Mesh;
  private flying: THREE.Mesh;

  constructor() {
    const look = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR, FLOOR).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      ...look, uniforms: this.floor,
      vertexShader: `
        uniform float uWide; varying vec2 vAt; varying vec3 vWorld;
        void main() {
          vec3 p = position * uWide; // only takes up more of the picture while the ring flies out
          vAt = p.xz; vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uColors[4]; uniform float uBeat, uShow, uPulse, uCalm, uHint, uBurst, uBurstShow; varying vec2 vAt; varying vec3 vWorld;
        const float TAU = 6.2831853;
        ${OFF_ROAD}
        void main() {
          vec2 at = (floor(vAt / 0.08) + 0.5) * 0.08; // chunky pixels
          float far = length(at);
          float around = atan(at.y, at.x) / TAU + 0.5 + uBeat / 8.0 * (1.0 - uCalm); // one slow lap in 8 beats
          float part = fract(around) * 4.0;
          int i = int(part);
          vec3 color = mix(uColors[i], uColors[i == 3 ? 0 : i + 1], smoothstep(0.35, 1.0, fract(part)));
          float ring = 1.0 - smoothstep(0.03, 0.12, abs(far - 0.98));
          float dash = mix(0.45, 1.0, step(0.3, fract(around * 16.0)));
          float glow = (1.0 - smoothstep(0.2, 1.15, far)) * 0.28;
          float wave = (1.0 - smoothstep(0.02, 0.16, abs(far - uBurst))) * uBurstShow * offRoad(vWorld);
          float light = (ring * dash * 0.8 + glow) * uShow * uPulse + ring * dash * uHint + wave;
          gl_FragColor = vec4(color, min(light, 1.0));
          #include <colorspace_fragment>
        }`
    }));
    ground.position.y = 0.03;

    // One small square, drawn many times. Each copy gets its own fixed random numbers.
    const square = new THREE.PlaneGeometry(1, 1);
    this.pieces.index = square.index;
    this.pieces.setAttribute('position', square.attributes.position);
    const seeds = new Float32Array((MOTES + STARS) * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    for (let i = 0; i < STARS; i++) seeds.set([i / STARS, i % 2, (i % 4) / 4, 2], i * 4); // the last number, 2, marks a star
    this.pieces.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
    this.floating = new THREE.Mesh(this.pieces, new THREE.ShaderMaterial({
      ...look, uniforms: this.shared,
      vertexShader: `
        attribute vec4 seed; uniform vec3 uColors[4]; uniform float uBeat, uShow, uPulse, uCalm;
        varying vec3 vTint; varying float vShow; varying vec2 vAt; varying float vStar;
        const float TAU = 6.2831853;
        void main() {
          vStar = step(1.5, seed.w);
          float moving = 1.0 - uCalm;
          // Every loop fits in 8 beats, because the beat starts again at a new part of the song
          float laps = seed.w > 0.6 ? 2.0 : 1.0;
          float rise = fract(seed.y + uBeat / 8.0 * laps * moving);
          float turn = seed.x * TAU + uBeat / 8.0 * TAU * 0.5 * moving * (seed.z > 0.5 ? 1.0 : -1.0) * 2.0;
          vec3 p = vec3(cos(turn), 0.0, sin(turn)) * (0.72 + seed.z * 0.3) * (1.0 - rise * 0.25);
          p.y = 0.05 + rise * 1.95 + sin(uBeat * TAU / 8.0) * 0.03 * uCalm;
          float size = 0.035 + seed.w * 0.04;
          vShow = smoothstep(0.0, 0.15, rise) * (1.0 - smoothstep(0.55, 1.0, rise));
          if (vStar > 0.5) {
            float a = seed.x * TAU + uBeat / 8.0 * TAU * moving;
            p = vec3(cos(a) * 0.98, 1.42 + sin(a * 2.0 + seed.y * 3.14) * 0.16, sin(a) * 0.98);
            size = 0.16; vShow = 1.0;
          }
          vTint = uColors[int(seed.z * 3.999)];
          vShow *= uShow * uPulse;
          vAt = position.xy;
          vec4 seen = modelViewMatrix * vec4(p, 1.0);
          seen.xy += position.xy * size * length(modelMatrix[0].xyz) * (0.4 + 0.6 * uShow); // always faces you
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `
        varying vec3 vTint; varying float vShow; varying vec2 vAt; varying float vStar;
        void main() {
          vec2 a = abs(vAt);
          if (vStar > 0.5 && min(a.x, a.y) > 0.17) discard; // cuts the square into a plus sign
          float middle = 1.0 - step(0.17, max(a.x, a.y)) * 1.0;
          gl_FragColor = vec4(mix(vTint, vec3(1.0), 0.15 + 0.5 * middle * vStar), vShow);
          #include <colorspace_fragment>
        }`
    }));
    // The sparkles of the burst: pulled in to his middle, then thrown out as stars
    this.sparkles.index = square.index;
    this.sparkles.setAttribute('position', square.attributes.position);
    const own = new Float32Array(SPARKLES * 4);
    for (let i = 0; i < SPARKLES; i++) own.set([(i * 0.618) % 1, Math.random(), Math.random(), Math.random()], i * 4); // 0.618 spreads them evenly
    this.sparkles.setAttribute('seed', new THREE.InstancedBufferAttribute(own, 4));
    this.flying = new THREE.Mesh(this.sparkles, new THREE.ShaderMaterial({
      ...look, uniforms: this.bang,
      vertexShader: `
        attribute vec4 seed; uniform vec3 uColors[4]; uniform float uIn, uOut, uLight;
        varying vec3 vTint; varying float vShow; varying vec2 vAt; varying float vStar;
        const float TAU = 6.2831853;
        ${OFF_ROAD}
        void main() {
          vStar = step(0.001, uOut);
          float go = clamp((uIn - seed.w * 0.3) / (1.0 - seed.w * 0.3), 0.0, 1.0); // they don't all leave at once
          float a = seed.x * TAU + go * go * 1.3 + uOut * 0.25;
          float up = 0.1 + seed.y * 1.0;
          vec3 way = vec3(cos(a) * cos(up), sin(up), sin(a) * cos(up));
          float far = mix(1.7, 0.3, go * go);
          float size = 0.05 + seed.w * 0.04;
          vShow = smoothstep(0.0, 0.5, go);
          if (vStar > 0.5) {
            float rush = 1.0 - pow(1.0 - uOut, 3.0); // fast at first, then hanging in the air
            far = mix(0.3, 2.0 + seed.z * 1.2, rush);
            size = (0.14 + seed.w * 0.15) * (1.0 - uOut * 0.6) * (0.3 + 0.7 * smoothstep(0.0, 0.2, uOut)); // grow as they spread, so they never pile up into one white spot
            vShow = pow(1.0 - uOut, 1.2);
          }
          vec3 p = vec3(0.0, 0.75 - uOut * uOut * 0.25, 0.0) + way * far;
          vTint = uColors[int(seed.z * 3.999)];
          vShow *= uLight * offRoad((modelMatrix * vec4(p, 1.0)).xyz);
          vAt = position.xy;
          vec4 seen = modelViewMatrix * vec4(p, 1.0);
          seen.xy += position.xy * size * length(modelMatrix[0].xyz);
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: (this.floating.material as THREE.ShaderMaterial).fragmentShader
    }));
    this.floating.frustumCulled = this.flying.frustumCulled = false;
    this.object.add(ground, this.floating, this.flying);
    this.object.visible = false;
    this.apply(['#ff4fd8', '#ffd166', '#a3ff4f', '#4fe8ff'], 1);
  }

  // amount: 0 switches the glow off, 0.35 on Low effects, 1 on High
  apply(colors: string[], amount: number) {
    this.amount = amount;
    colors.slice(0, 4).forEach((c, i) => this.shared.uColors.value[i].set(c));
    this.pieces.instanceCount = STARS + Math.round(MOTES * Math.min(1, amount));
    this.sparkles.instanceCount = Math.round(SPARKLES * Math.min(1, amount));
    if (amount > 0) return;
    this.age = 9;
    this.hint = 0;
    this.object.visible = false;
  }

  burst() { if (this.amount > 0) this.age = 0; } // the moment boost begins

  update(v: AuraView) {
    if (this.amount <= 0) return;
    if (this.age < GATHER + BURST) this.age += v.dt;
    const wanted = v.charge >= 0.5 ? (0.1 + (v.charge - 0.5) * 0.3) * (1 - Math.min(1, v.boost * 2)) : 0;
    this.hint += (wanted - this.hint) * Math.min(1, v.dt * 5);
    if (wanted === 0 && this.hint < 0.004) this.hint = 0;
    this.object.visible = v.boost > 0.001 || this.hint > 0 || this.age < GATHER + BURST;
    if (!this.object.visible) return;
    const strength = 0.6 + 0.4 * Math.min(1, this.amount);
    const { uBeat, uShow, uPulse, uCalm } = this.shared;
    uBeat.value = v.beat;
    uShow.value = v.boost * strength;
    // Breathes softly, brightest on every second beat
    uPulse.value = 0.88 + (v.calm ? 0 : 0.12 * Math.cos(v.beat * Math.PI) * (0.5 + v.energy * 0.5));
    uCalm.value = v.calm ? 1 : 0;
    this.floating.visible = v.boost > 0.001;
    this.floor.uHint.value = this.hint;
    // The ring closes in with the sparkles, then races out much wider. Calm mode only gets a soft, slower ring.
    const near = Math.min(1, this.age / GATHER), out = Math.min(1, Math.max(0, this.age - GATHER) / BURST);
    const { uIn, uOut, uLight } = this.bang;
    uIn.value = near;
    uOut.value = out;
    uLight.value = out < 1 ? strength : 0;
    this.flying.visible = out < 1 && !v.calm;
    const wide = 1 - (1 - out) ** 2.5;
    this.floor.uBurst.value = out > 0 ? 0.6 + wide * (v.calm ? 0.7 : 2.3) : v.calm ? 0.6 : 1.5 - near * near * 0.9;
    this.floor.uBurstShow.value = (1 - out) ** 1.5 * strength * near * near * (v.calm ? 0.35 : 0.85);
    this.floor.uWide.value = out > 0 && out < 1 && !v.calm ? 1.3 : 1;
  }
}
