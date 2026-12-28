// Sparks, rings and confetti. A fixed pool is reused, so nothing is created while you play.
import * as THREE from 'three';
import { extraSide, laneX, ROAD } from './view';

const SPARKS = 1400;
const RINGS = 20;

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
  private rings: { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial; age: number; grow: number }[] = [];
  private nextRing = 0;
  private dirty = false;
  private c = new THREE.Color();

  constructor() {
    this.life.fill(-99);
    for (const [name, data] of [['position', this.place], ['push', this.push], ['tint', this.color], ['life', this.life]] as const) {
      this.shape.setAttribute(name, new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage));
    }
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uNow: { value: 0 }, uTall: { value: 900 } },
      vertexShader: `
        attribute vec3 push, tint, life; uniform float uNow, uTall; varying vec3 vTint; varying float vFade;
        void main() {
          float age = uNow - life.x;
          float part = age / life.y;
          vTint = tint; vFade = 1.0 - part;
          vec3 p = position + push * age * (1.0 - 0.35 * part) + vec3(0.0, -3.2, 0.0) * age * age;
          p.y = max(p.y, 0.05);
          vec4 seen = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = (age < 0.0 || part > 1.0) ? 0.0 : life.z * uTall / -seen.z * (0.4 + 0.6 * vFade);
          if (age < 0.0 || part > 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `
        varying vec3 vTint; varying float vFade;
        void main() { gl_FragColor = vec4(vTint * (0.5 + vFade), min(1.0, vFade * 2.0));
          #include <colorspace_fragment>
        }` // square points, so sparks look like pixels
    });
    const points = new THREE.Points(this.shape, this.material);
    points.frustumCulled = false;
    this.object.add(points);

    const ring = new THREE.RingGeometry(0.62, 0.74, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2);
    for (let i = 0; i < RINGS; i++) {
      const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(ring, material);
      mesh.visible = false;
      this.rings.push({ mesh, material, age: 9, grow: 1 });
      this.object.add(mesh);
    }
  }

  private spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, lasts: number, size: number) {
    const i = this.next++ % SPARKS;
    this.place.set([x, y, z], i * 3);
    this.push.set([vx, vy, vz], i * 3);
    this.c.toArray(this.color, i * 3);
    this.life.set([this.now, lasts, size], i * 3);
    this.dirty = true;
  }

  hit(lane: number, color: string, power: number) {
    this.c.set(color).lerp(new THREE.Color('#ffffff'), 0.15);
    const x = laneX(lane, this.lanes);
    for (let i = 0; i < 20 * power * this.amount; i++) {
      const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.9;
      this.spark(x + (Math.random() - 0.5) * 0.7, 0.15, 0, Math.cos(a) * s, 1.6 + Math.random() * 3 * power, Math.sin(a) * s * 0.6 - 0.4, 0.35 + Math.random() * 0.35, 0.045 + Math.random() * 0.05);
    }
    this.ring(x, 0, color, 1.1 * power);
  }

  // The steady fizz while you hold a long note
  hold(lane: number, color: string) {
    if (Math.random() > 0.6 * this.amount) return;
    this.c.set(color);
    this.spark(laneX(lane, this.lanes) + (Math.random() - 0.5) * 0.7, 0.15, 0, (Math.random() - 0.5) * 1.2, 1.5 + Math.random() * 2, (Math.random() - 0.5), 0.4, 0.05);
  }

  ring(x: number, z: number, color: string, grow: number) {
    const r = this.rings[this.nextRing++ % RINGS];
    r.mesh.position.set(x, 0.12, z);
    r.material.color.set(color);
    r.age = 0;
    r.grow = grow;
  }

  // Combo milestones: confetti from both sides and a wave down the road
  celebrate(colors: string[], big: boolean) {
    for (let i = 0; i < (big ? 260 : 150) * this.amount; i++) {
      const side = i % 2 ? 1 : -1;
      this.c.set(colors[i % colors.length]);
      this.spark(side * (ROAD / 2 + extraSide(this.lanes) + 0.3), 0.2, -1 - Math.random() * 14, -side * (0.3 + Math.random() * 1.6), 4 + Math.random() * 4.5, (Math.random() - 0.5) * 2, 1 + Math.random() * 0.9, 0.06 + Math.random() * 0.07);
    }
    for (let i = 0; i < 4; i++) this.ring(0, -i * 4, colors[i], 3 + i);
  }

  dust(x: number, y: number, z: number) {
    this.c.set('#b7abd6');
    for (let i = 0; i < 14 * this.amount; i++) this.spark(x, y + 0.1, z, (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3, 0.5, 0.08);
  }

  update(dt: number, tall: number) {
    this.now += dt;
    this.material.uniforms.uNow.value = this.now;
    this.material.uniforms.uTall.value = tall;
    if (this.dirty) for (const name of ['position', 'push', 'tint', 'life']) this.shape.attributes[name].needsUpdate = true;
    this.dirty = false;
    for (const r of this.rings) {
      r.age += dt * 2.6;
      r.mesh.visible = r.age < 1;
      if (!r.mesh.visible) continue;
      r.mesh.scale.setScalar(0.7 + r.age * r.grow * 1.3);
      r.material.opacity = (1 - r.age) ** 2 * 0.9;
    }
  }
}
