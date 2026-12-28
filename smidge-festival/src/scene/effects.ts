// What flies when you play well: drum chips, bits of paper, marks on the pads. A fixed pool is reused, so nothing is created while you play.
// Four levels of loudness: a hit, a Perfect, a combo milestone, the end of a clean song.
import * as THREE from 'three';
import type { Judgment } from '../game/judge';
import { CREAM as PALE, MARKS, matte, paint, stoneShape } from './drums';
import { extraSide, LANE, laneX, ROAD } from './view';

export const SPARKS = 1400;
const MARK_MAX = 40;
const GOLD = new THREE.Color('#ffd166'), CREAM = new THREE.Color(PALE), PEACH = new THREE.Color('#ff9e6b'), HOT = new THREE.Color('#ffcf6e').multiplyScalar(1.15);
// What a bit is: a chip of wood falls like a stone, paper flutters and turns, a curl is a paper streamer
const CHIP = 0, PAPER = 1, CURL = 2;
// The air slows everything down, so nothing gets further than its speed divided by this
const DRAG = 3.4;
// Perfect looks different from Great before you read the word: gold with a crown instead of the lane's color, and with paper in it
const LOOKS = {
  perfect: { chips: 5, paper: 5, up: 4.6, lasts: 0.3 },
  great: { chips: 5, paper: 0, up: 3.2, lasts: 0.2 },
  good: { chips: 2, paper: 0, up: 2, lasts: 0.14 }
};
// The star at the end of an all Perfect song, built from the notes themselves
const STAR = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.###.###.', '.#.....#.'];
const STONES = STAR.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x - 4, 8 - y]] : [])));
const STAR_AT = { y: 1.5, z: -12, size: 0.42, lands: 0.75, stays: 2.3 };

type MarkKind = keyof typeof MARKS;
interface Mark { kind: MarkKind; x: number; y: number; z: number; age: number; lasts: number; color: THREE.Color }

export class Sparks {
  readonly object = new THREE.Group();
  amount = 1; // 0.35 on Low effects
  lanes = 4;
  starry = true; // not in front of the singer: the camera flies to the stage there, right through it
  calm = false; // reduced motion: the star is simply there, without stones flying in
  beat = 0.5; // seconds between two beats, so big things happen in time
  private next = 0;
  private now = 0;
  private place = new Float32Array(SPARKS * 3);
  private push = new Float32Array(SPARKS * 3);
  private color = new Float32Array(SPARKS * 3);
  private life = new Float32Array(SPARKS * 4); // born, lasts, size, what it is
  private shape = new THREE.BufferGeometry();
  private material: THREE.ShaderMaterial;
  private from = 0; // which bits are new since the last picture
  private marks: Mark[] = Array.from({ length: MARK_MAX }, () => ({ kind: 'good', x: 0, y: 0, z: 0, age: 9, lasts: 1, color: new THREE.Color() }));
  private nextMark = 0;
  private stamps: Record<MarkKind, THREE.InstancedMesh>;
  private star: THREE.InstancedMesh;
  private starAge = 99;
  private starColors = [0, 1, 2, 3, 4].map(() => new THREE.Color());
  private c = new THREE.Color();
  private spot = new THREE.Object3D();
  private fizz = [0, 0, 0, 0, 0]; // when each lane last sparkled during a long note

  constructor() {
    this.life.fill(-99);
    for (const [name, data, size] of [['position', this.place, 3], ['push', this.push, 3], ['tint', this.color, 3], ['life', this.life, 4]] as const) {
      this.shape.setAttribute(name, new THREE.BufferAttribute(data, size).setUsage(THREE.DynamicDrawUsage));
    }
    this.material = new THREE.ShaderMaterial({
      uniforms: { uNow: { value: 0 }, uTall: { value: 900 } }, // solid little things, not light
      vertexShader: `
        attribute vec3 push, tint; attribute vec4 life; uniform float uNow, uTall; varying vec3 vTint; varying vec3 vTurn;
        void main() {
          float age = uNow - life.x, part = age / life.y, luck = fract(position.x * 7.31 + position.z * 3.17 + push.y);
          bool paper = life.w > 0.5;
          // The air slows them down, and then they fall. Paper takes its time
          vec3 p = position + push * (1.0 - exp(-${DRAG} * age)) / ${DRAG};
          p.y -= paper ? 0.5 * age * age / (0.6 + 0.4 * age) : 3.4 * age * age;
          if (paper) p.z += sin(age * 3.0 + luck * 20.0) * 0.12 * min(age, 1.0);
          bool lies = p.y < 0.06; p.y = max(p.y, 0.06);
          float turn = lies ? 1.2 : age * (5.0 + luck * 6.0) + luck * 6.0;
          vTurn = vec3(paper ? abs(sin(turn)) : 1.0, life.w, luck);
          vTint = tint * (paper && sin(turn) * cos(turn) < 0.0 ? 0.68 : 1.0); // the back of the paper
          vec4 seen = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = life.z * uTall / -seen.z * min(1.0, (1.0 - part) * 4.0); // stays whole, then shrinks away
          if (age < 0.0 || part > 1.0) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
        }`,
      fragmentShader: `
        varying vec3 vTint, vTurn;
        void main() {
          vec2 at = gl_PointCoord - 0.5;
          if (vTurn.y > 1.5) { // a curl, eight pixels high
            float row = floor(gl_PointCoord.y * 8.0);
            if (abs(floor(gl_PointCoord.x * 8.0) - floor(3.5 + 2.2 * sin(row * 1.1 + vTurn.z * 6.3 + vTurn.x))) > 0.5) discard;
          } else if (vTurn.y > 0.5 && (abs(at.y) > 0.5 * max(vTurn.x, 0.22) || abs(at.x) > 0.36)) discard; // a slip of paper that turns
          gl_FragColor = vec4(vTint, 1.0);
          #include <colorspace_fragment>
        }`
    });
    const points = new THREE.Points(this.shape, this.material);
    points.frustumCulled = false;
    const coat = paint(), many = (shape: THREE.BufferGeometry, n: number) => {
      const mesh = new THREE.InstancedMesh(shape, coat, n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.setColorAt(0, CREAM); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      return mesh;
    };
    this.stamps = { perfect: many(MARKS.perfect(), MARK_MAX), great: many(MARKS.great(), MARK_MAX), good: many(MARKS.good(), MARK_MAX), knot: many(MARKS.knot(), MARK_MAX) };
    this.star = many(stoneShape(), STONES.length);
    this.object.add(points, ...Object.values(this.stamps), this.star);
  }

  private spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, lasts: number, size: number, kind = CHIP, wait = 0) {
    const i = this.next++ % SPARKS;
    const { place, push, life } = this, at = i * 3;
    place[at] = x; place[at + 1] = y; place[at + 2] = z;
    push[at] = vx; push[at + 1] = vy; push[at + 2] = vz;
    life[i * 4] = this.now + wait; life[i * 4 + 1] = lasts; life[i * 4 + 2] = size; life[i * 4 + 3] = kind;
    matte(this.c).toArray(this.color, at);
  }

  // Something flat that jumps out of the wood and sinks back into it
  private mark(kind: MarkKind, x: number, z: number, lasts: number, color: THREE.Color, wait = 0, y = 0.17) {
    const m = this.marks[this.nextMark++ % MARK_MAX];
    m.kind = kind; m.x = x; m.y = y; m.z = z; m.lasts = lasts; m.age = -wait / lasts; m.color.copy(color);
  }

  hit(lane: number, color: string, how: Exclude<Judgment, 'miss'>) {
    const look = LOOKS[how], x = laneX(lane, this.lanes), chips = Math.max(1, Math.round(look.chips * this.amount)), all = chips + Math.round(look.paper * this.amount);
    for (let i = 0; i < all; i++) {
      const paper = i >= chips;
      if (how === 'perfect') this.c.copy(paper && i % 2 ? CREAM : GOLD); else this.c.set(color).lerp(CREAM, i % 2 ? 0.5 : 0.1);
      // Spread evenly over the pad with a bit of luck. Even the last one comes down inside its own lane
      const side = all > 1 ? (i / (all - 1) - 0.5) * 2 : 0;
      this.spark(x + side * LANE * 0.27, 0.2, -0.2 + (Math.random() - 0.5) * 0.4, side * 0.36 * Math.random(), look.up * (0.6 + Math.random() * 0.5), (Math.random() - 0.7) * 1.2,
        paper ? 0.55 + Math.random() * 0.25 : 0.3 + Math.random() * 0.15, paper ? 0.11 : 0.065, paper ? PAPER : CHIP);
    }
    this.c.set(color).lerp(CREAM, how === 'great' ? 0.45 : 0.15);
    this.mark(how, x, 0, look.lasts, how === 'perfect' ? HOT : this.c);
  }

  // The steady fizz while you hold a long note
  hold(lane: number, color: string) {
    if (this.now - this.fizz[lane] < 0.09 / this.amount) return;
    this.fizz[lane] = this.now;
    this.c.set(color).lerp(CREAM, 0.35);
    this.spark(laneX(lane, this.lanes) + (Math.random() - 0.5) * 0.7, 0.2, -0.3, (Math.random() - 0.5) * 0.5, 1.6 + Math.random() * 1.4, (Math.random() - 0.7), 0.34, 0.055);
  }

  // A long note was held to its end: a bow ties itself, and a few threads fly
  knot(lane: number, color: string) {
    const x = laneX(lane, this.lanes);
    this.mark('knot', x, -0.02, 0.34, HOT, 0, 0.3);
    for (let i = 0; i < 6 * this.amount; i++) { this.c.set(color).lerp(CREAM, i % 2 ? 0.7 : 0); this.spark(x + (i % 2 ? 0.2 : -0.2), 0.25, -0.1, (i % 2 ? 0.3 : -0.3) * Math.random(), 3 + Math.random() * 2, -0.5 - Math.random(), 0.6, 0.12, i % 3 ? PAPER : CURL); }
  }

  // Paper poppers on both sides of the road, one pair after the other into the distance, a quarter of a beat apart.
  // All of it goes up and away from the road, so it never lies between you and a note
  private poppers(colors: string[], pairs: number, each: number, curls: number, wait = 0) {
    const edge = ROAD / 2 + extraSide(this.lanes) + 0.45;
    for (let k = 0; k < pairs; k++) for (const way of [-1, 1]) for (let i = 0, n = Math.max(3, Math.round((each + curls) * this.amount)); i < n; i++) {
      const curl = i < curls * this.amount, wide = Math.random();
      if (i % 2) this.c.copy(i % 3 ? GOLD : i % 4 === 1 ? PEACH : CREAM); else this.c.set(colors[(i / 2) % colors.length]);
      // The near ones on the right go off behind the runner, so his happy face stays free
      this.spark(way * edge + (way > 0 && k < 2 ? 1.9 : 0), 0.35, -2 - k * 2.7, way * wide * 3.6, (5 + Math.random() * 6) * (1 - wide * 0.35), (Math.random() - 0.5) * 3, 1.3 + Math.random() * 0.8, curl ? 0.42 : 0.13 + Math.random() * 0.05, curl ? CURL : PAPER, wait + (k * this.beat) / 4);
    }
  }

  // Combo milestones. size is 0 for a small one, 0.5 for fifty, 1 for a hundred
  celebrate(colors: string[], size: number) { this.poppers(colors, size >= 1 ? 6 : size > 0 ? 4 : 2, 12 + size * 14, size >= 1 ? 4 : size > 0 ? 1 : 0); }

  // Every note of the song was hit. The lanes are empty now, so the road itself celebrates: a last drum roll runs down it, then
  // the poppers go off and gold paper comes down. If every note was Perfect, a star is built out of the lanes, stone by stone
  finale(colors: string[], perfect: boolean) {
    const rows = Math.floor(MARK_MAX / this.lanes);
    for (let k = 0; k < rows; k++) for (let lane = 0; lane < this.lanes; lane++) this.mark('great', laneX(lane, this.lanes), -1.2 - k * 1.9, 0.5, k % 2 ? HOT : this.c.set(colors[lane % colors.length]), ((k + lane / this.lanes) * this.beat) / 4, 0.1);
    this.poppers(colors, 6, 20, 4, this.beat);
    if (perfect) this.poppers(colors, 6, 16, 4, this.beat * 3);
    const wide = ROAD + extraSide(this.lanes) * 2, count = (perfect ? 200 : 110) * this.amount;
    for (let i = 0; i < count; i++) {
      this.c.copy(i % 4 ? GOLD : CREAM);
      this.spark((Math.random() - 0.5) * wide, 3.5 + Math.random() * 3, -3 - Math.random() * 14, (Math.random() - 0.5) * 1.5, 0, (Math.random() - 0.5), 3 + Math.random() * 1.2, 0.14, PAPER, this.beat * 2 + Math.random() * 1.6);
    }
    if (perfect && this.starry) { this.starAge = 0; this.starColors.forEach((c, i) => matte(c.set(colors[i % colors.length]))); }
  }

  // Smidge Power lets go: a few last bits of gold drift down around him
  release(x: number, y: number, z: number, size: number) {
    for (let i = 0; i < 16 * this.amount; i++) {
      const a = i * 2.4, r = 0.6 + Math.random() * 0.7;
      this.c.copy(i % 3 ? GOLD : CREAM);
      this.spark(x + Math.cos(a) * r * size, y + (0.9 + Math.random()) * size, z + Math.sin(a) * r * size, Math.cos(a) * 1.2 * size, (0.8 + Math.random()) * size, Math.sin(a) * size, 0.8 + Math.random() * 0.5, 0.11 * size, PAPER);
    }
  }

  dust(x: number, y: number, z: number) {
    this.c.set('#8f82b8');
    for (let i = 0; i < 14 * this.amount; i++) this.spark(x, y + 0.1, z, (Math.random() - 0.5) * 4, 0.6 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.5, 0.08);
  }

  update(dt: number, tall: number) {
    this.now += dt;
    this.material.uniforms.uNow.value = this.now;
    this.material.uniforms.uTall.value = tall;
    const count = this.next - this.from, first = this.from % SPARKS;
    if (count) for (const name of ['position', 'push', 'tint', 'life']) { // only the new bits go to the graphics card
      const a = this.shape.attributes[name] as THREE.BufferAttribute;
      a.clearUpdateRanges(); if (first + count <= SPARKS) a.addUpdateRange(first * a.itemSize, count * a.itemSize); a.needsUpdate = true;
    }
    this.from = this.next;
    this.showMarks(dt);
    this.buildStar(dt);
  }

  private showMarks(dt: number) {
    for (const stamp of Object.values(this.stamps)) stamp.count = 0;
    const { spot } = this; spot.rotation.set(0, 0, 0);
    for (const m of this.marks) {
      if (m.age >= 1) continue;
      m.age += dt / m.lasts;
      if (m.age < 0 || m.age >= 1) continue;
      const out = 1 - (1 - Math.min(1, m.age * 2.5)) ** 3, back = Math.max(0, m.age - 0.45) / 0.55; // fast out, slowly back
      spot.position.set(m.x, m.y - back * back * 0.2, m.z);
      spot.scale.set(0.72 + out * 0.28, 1, 0.72 + out * 0.28);
      spot.updateMatrix();
      const stamp = this.stamps[m.kind], i = stamp.count++;
      stamp.setMatrixAt(i, spot.matrix); stamp.setColorAt(i, this.c.copy(m.color).multiplyScalar(1 - back * 0.45));
    }
    for (const stamp of Object.values(this.stamps)) { stamp.visible = stamp.count > 0; if (stamp.count) { stamp.instanceMatrix.needsUpdate = true; stamp.instanceColor!.needsUpdate = true; } }
  }

  private buildStar(dt: number) {
    const { star, spot } = this;
    star.visible = this.starAge < STAR_AT.stays;
    if (!star.visible) return;
    this.starAge += dt; star.count = STONES.length;
    STONES.forEach(([x, y], i) => {
      // Each stone jumps up from a lane in its color and turns to gold as it lands, the lowest ones first
      const t = Math.min(1, this.calm ? 1 : Math.max(0, (this.starAge - y * 0.07 - (i % 3) * 0.03) / STAR_AT.lands)), in_ = 1 - (1 - t) ** 3, s = STAR_AT.size, lane = laneX(i % this.lanes, this.lanes);
      spot.position.set(lane + (x * s - lane) * in_, in_ * (y * s + STAR_AT.y) + Math.sin(t * Math.PI) * 0.8, -3 - (i % 5) * 2 + (STAR_AT.z + 3 + (i % 5) * 2) * in_);
      spot.scale.setScalar(t ? s * (0.5 + in_ * 0.5) : 0.001); spot.updateMatrix();
      star.setMatrixAt(i, spot.matrix);
      star.setColorAt(i, t < 0.8 ? this.starColors[i % this.lanes] : t < 1 ? CREAM : (x + y) % 2 ? GOLD : HOT);
      if (this.starAge >= STAR_AT.stays) { this.c.copy(i % 3 ? GOLD : CREAM); for (let k = 0; k < 5 * this.amount; k++) this.spark(x * s, y * s + STAR_AT.y, STAR_AT.z, (x * 0.8 + Math.random() - 0.5) * 3, 1 + Math.random() * 5, Math.random() * 4, 1.2 + Math.random(), 0.16, PAPER); }
    });
    star.instanceMatrix.needsUpdate = true; star.instanceColor!.needsUpdate = true;
  }
}
