// Sparks, rings and confetti. A fixed pool is reused, so nothing is created while you play.
import * as THREE from 'three';
import type { Judgment } from '../game/judge';
import { extraSide, LANE, laneX, ROAD } from './view';

const SPARKS = 1400;
const RINGS = 20;
const GOLD = new THREE.Color('#ffd166'), CREAM = new THREE.Color('#fff3d6'), PEACH = new THREE.Color('#ff9e6b');
// Perfect looks different from Great before you read the word: white-gold instead of the lane's color, and it goes up
const LOOKS = {
  perfect: { sparks: 12, up: 6.4, wide: 0.45, ring: 1, lasts: 0.3 },
  great: { sparks: 7, up: 4, wide: 0.8, ring: 0.6, lasts: 0.22 },
  good: { sparks: 3, up: 2.4, wide: 0.6, ring: 0, lasts: 0 }
};

export class Sparks {
  readonly object = new THREE.Group();
  amount = 1; // 0.35 on Low effects
  lanes = 4;
  private next = 0;
  private now = 0;
  private place = new Float32Array(SPARKS * 3);
  private push = new Float32Array(SPARKS * 3);
  private color = new Float32Array(SPARKS * 3);
  private life = new Float32Array(SPARKS * 3); // born, lasts, size
  private shape = new THREE.BufferGeometry();
  private material: THREE.ShaderMaterial;
  private rings: { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial; age: number; lasts: number; grow: number; flat: number }[] = [];
  private nextRing = 0;
  private dirty = false;
  private c = new THREE.Color();
  private fizz = [0, 0, 0, 0, 0]; // when each lane last sparkled during a long note

  constructor() {
    this.life.fill(-99);
    for (const [name, data] of [['position', this.place], ['push', this.push], ['tint', this.color], ['life', this.life]] as const) {
      this.shape.setAttribute(name, new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage));
    }
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, // solid little squares, not light
      uniforms: { uNow: { value: 0 }, uTall: { value: 900 } },
      vertexShader: `
        attribute vec3 push, tint, life; uniform float uNow, uTall; varying vec3 vTint; varying float vFade;
        void main() {
          float age = uNow - life.x;
          float part = age / life.y;
          vTint = tint; vFade = 1.0 - part;
          // The air slows them down, and then they fall
          vec3 p = position + push * (1.0 - exp(-3.4 * age)) / 3.4 + vec3(0.0, -2.6, 0.0) * age * age;
          p.y = max(p.y, 0.05);
          vec4 seen = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = (age < 0.0 || part > 1.0) ? 0.0 : life.z * uTall / -seen.z * min(1.0, vFade * 1.7); // stays whole, then shrinks away
          if (age < 0.0 || part > 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `
        varying vec3 vTint; varying float vFade;
        void main() { gl_FragColor = vec4(vTint, 0.92);
          #include <colorspace_fragment>
        }` // square points, so sparks look like pixels
    });
    const points = new THREE.Points(this.shape, this.material);
    points.frustumCulled = false;
    this.object.add(points);

    // A thin frame with square corners, the shape of a pad
    const ring = new THREE.RingGeometry(0.655, 0.707, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2);
    for (let i = 0; i < RINGS; i++) {
      const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(ring, material);
      mesh.visible = false;
      this.rings.push({ mesh, material, age: 9, lasts: 1, grow: 1, flat: 1 });
      this.object.add(mesh);
    }
  }

  private spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, lasts: number, size: number) {
    const i = this.next++ % SPARKS;
    const { place, push, life } = this, at = i * 3;
    place[at] = x; place[at + 1] = y; place[at + 2] = z;
    push[at] = vx; push[at + 1] = vy; push[at + 2] = vz;
    life[at] = this.now; life[at + 1] = lasts; life[at + 2] = size;
    this.c.toArray(this.color, at);
    this.dirty = true;
  }

  hit(lane: number, color: string, how: Exclude<Judgment, 'miss'>) {
    const look = LOOKS[how], x = laneX(lane, this.lanes), count = Math.max(1, Math.round(look.sparks * this.amount));
    for (let i = 0; i < count; i++) {
      if (how === 'perfect') this.c.copy(i % 3 === 0 ? CREAM : GOLD); else this.c.set(color).lerp(CREAM, i % 2 ? 0.35 : 0);
      // Spread evenly over the pad with a bit of luck, so it is a small fountain and not a cloud
      const side = ((i + 0.5) / count - 0.5) * 2, up = look.up * (0.6 + Math.random() * 0.5) * (1 - Math.abs(side) * 0.3);
      this.spark(x + side * LANE * 0.36, 0.14, (Math.random() - 0.5) * 0.3, side * look.wide * (1 + Math.random()), up, (Math.random() - 0.6) * 0.8, 0.32 + Math.random() * 0.22, how === 'perfect' ? 0.075 : 0.06);
    }
    if (!look.ring) return;
    this.c.set(color).lerp(CREAM, 0.2);
    this.ring(x, 0, how === 'perfect' ? this.c.copy(GOLD).lerp(CREAM, 0.45) : this.c, look.ring * 0.55, look.lasts, LANE * 0.9);
  }

  // The steady fizz while you hold a long note
  hold(lane: number, color: string) {
    if (this.now - this.fizz[lane] < 0.075 / this.amount) return;
    this.fizz[lane] = this.now;
    this.c.set(color).lerp(CREAM, 0.25);
    this.spark(laneX(lane, this.lanes) + (Math.random() - 0.5) * 0.7, 0.15, 0, (Math.random() - 0.5) * 1.2, 1.8 + Math.random() * 1.6, (Math.random() - 0.5), 0.4, 0.05);
  }

  // A frame on the road that grows by `grow` and is gone after `lasts` seconds
  private ring(x: number, z: number, color: THREE.Color, grow: number, lasts: number, wide: number, deep = 0.62) {
    const r = this.rings[this.nextRing++ % RINGS];
    r.mesh.position.set(x, 0.1, z);
    r.material.color.copy(color);
    r.age = 0; r.lasts = lasts; r.grow = grow; r.flat = deep / wide;
    r.mesh.userData.wide = wide;
  }

  // Combo milestones: confetti from both sides. size is 0 for a small one, 1 for a hundred
  celebrate(colors: string[], size: number) {
    const side = ROAD / 2 + extraSide(this.lanes) + 0.3;
    for (let i = 0; i < (40 + size * 85) * this.amount; i++) {
      const way = i % 2 ? 1 : -1;
      if (i % 3) this.c.copy(i % 3 === 1 ? GOLD : i % 4 ? PEACH : CREAM); else this.c.set(colors[(i / 3) % colors.length]);
      this.spark(way * side, 0.2, -1 - Math.random() * 13, -way * (0.4 + Math.random() * 2.2), 5 + Math.random() * 5, (Math.random() - 0.5) * 2, 1 + Math.random() * 0.8, 0.07 + Math.random() * 0.05);
    }
    if (size >= 1) this.ring(0, -3, GOLD, 2.4, 0.6, ROAD + extraSide(this.lanes) * 2, 3); // one wave down the road
  }

  // Smidge Power lets go: a few last bits of gold drift down around him
  release(x: number, y: number, z: number, size: number) {
    for (let i = 0; i < 16 * this.amount; i++) {
      const a = i * 2.4, r = 0.6 + Math.random() * 0.7;
      this.c.copy(i % 3 ? GOLD : CREAM);
      this.spark(x + Math.cos(a) * r * size, y + (0.9 + Math.random()) * size, z + Math.sin(a) * r * size, Math.cos(a) * 1.2 * size, (0.8 + Math.random()) * size, Math.sin(a) * size, 0.7 + Math.random() * 0.5, 0.07 * size);
    }
  }

  // A long note was held to its end
  knot(lane: number, color: string) { this.c.set(color).lerp(CREAM, 0.4); this.ring(laneX(lane, this.lanes), 0, this.c, 0.3, 0.2, LANE * 0.9); }
  // Full combo, or every note Perfect
  finale(colors: string[], _perfect: boolean) { this.celebrate(colors, 1); }

  dust(x: number, y: number, z: number) {
    this.c.set('#8f82b8');
    for (let i = 0; i < 14 * this.amount; i++) this.spark(x, y + 0.1, z, (Math.random() - 0.5) * 4, 0.6 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.5, 0.08);
  }

  update(dt: number, tall: number) {
    this.now += dt;
    this.material.uniforms.uNow.value = this.now;
    this.material.uniforms.uTall.value = tall;
    if (this.dirty) for (const name of ['position', 'push', 'tint', 'life']) this.shape.attributes[name].needsUpdate = true;
    this.dirty = false;
    for (const r of this.rings) {
      r.age += dt / r.lasts;
      r.mesh.visible = r.age < 1;
      if (!r.mesh.visible) continue;
      const out = 1 - (1 - r.age) ** 3, wide = r.mesh.userData.wide as number; // fast at first
      r.mesh.scale.set(wide + out * r.grow, 1, wide * r.flat + out * r.grow);
      r.material.opacity = (1 - r.age * r.age) * 0.9;
    }
  }
}
