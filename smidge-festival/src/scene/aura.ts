// The glow around Smidge while Smidge Power is on. Works around any character.
// Drawn by small programs on the graphics card, so it costs almost nothing per frame.
import * as THREE from 'three';

export interface AuraView { boost: number; charge: number; beat: number; energy: number; calm: boolean; dt: number }

const MOTES = 64; // little squares floating up
const STARS = 8; // plus signs circling the hat
const FLOOR = 5; // how wide the glowing floor square is

export class Aura {
  readonly object = new THREE.Group(); // stands on y = 0 around a character about 1.6 tall
  private amount = 1;
  private age = 9; // of the burst ring; above 1 means finished
  private hint = 0;
  private pieces = new THREE.InstancedBufferGeometry();
  // Shared by both materials
  private shared = {
    uBeat: { value: 0 }, uShow: { value: 0 }, uPulse: { value: 1 }, uCalm: { value: 0 },
    uColors: { value: [0, 1, 2, 3].map(() => new THREE.Color('#a855f7')) }
  };
  private floor = { ...this.shared, uHint: { value: 0 }, uBurst: { value: 0 }, uBurstShow: { value: 0 } };
  private floating: THREE.Mesh;

  constructor() {
    const look = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR, FLOOR).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      ...look, uniforms: this.floor,
      vertexShader: `
        varying vec2 vAt;
        void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uColors[4]; uniform float uBeat, uShow, uPulse, uCalm, uHint, uBurst, uBurstShow; varying vec2 vAt;
        const float TAU = 6.2831853;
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
          float wave = (1.0 - smoothstep(0.02, 0.16, abs(far - uBurst))) * uBurstShow;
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
    this.floating.frustumCulled = false;
    this.object.add(ground, this.floating);
    this.object.visible = false;
    this.apply(['#ff4fd8', '#ffd166', '#a3ff4f', '#4fe8ff'], 1);
  }

  // amount: 0 switches the glow off, 0.35 on Low effects, 1 on High
  apply(colors: string[], amount: number) {
    this.amount = amount;
    colors.slice(0, 4).forEach((c, i) => this.shared.uColors.value[i].set(c));
    this.pieces.instanceCount = STARS + Math.round(MOTES * Math.min(1, amount));
    if (amount > 0) return;
    this.age = 9;
    this.hint = 0;
    this.object.visible = false;
  }

  burst() { if (this.amount > 0) this.age = 0; } // the moment boost begins

  update(v: AuraView) {
    if (this.amount <= 0) return;
    if (this.age < 1) this.age += v.dt * (v.calm ? 1 : 1.5);
    const wanted = v.charge >= 0.5 ? (0.1 + (v.charge - 0.5) * 0.3) * (1 - Math.min(1, v.boost * 2)) : 0;
    this.hint += (wanted - this.hint) * Math.min(1, v.dt * 5);
    if (wanted === 0 && this.hint < 0.004) this.hint = 0;
    this.object.visible = v.boost > 0.001 || this.hint > 0 || this.age < 1;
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
    const t = Math.min(1, this.age);
    this.floor.uBurst.value = 0.6 + (1 - (1 - t) ** 2) * (v.calm ? 0.7 : 1.5);
    this.floor.uBurstShow.value = (1 - t) ** 1.5 * Math.min(1, t * 8) * strength * (v.calm ? 0.35 : 0.8);
  }
}
