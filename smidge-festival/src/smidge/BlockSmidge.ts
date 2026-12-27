// The original Smidge: the same little pixel wizard as in the Cursed Arcade, built from 3D blocks.
import * as THREE from 'three';
import { blocks, disposeTree, type Block } from '../scene/blocks';
import { floorLift, motion, newMotion, pace, Settle, stepsAt } from './motion';
import type { Performer, Pose } from './types';

const C = {
  body: '#e88a5c', shade: '#bd6240', light: '#ffb990', eye: '#1a1026', white: '#ffffff', cheek: '#ff8aa8',
  hat: '#7a35c4', hatLight: '#a855f7', hatDark: '#542089', gold: '#ffd166', iron: '#c9bceb', dark: '#2a1c4a'
};
const PIXEL = 0.058; // size of one Smidge pixel in the world
const FRONT = 8; // how far the face is from the middle

const FACES = ['open', 'blink', 'happy', 'dizzy', 'wide', 'sad', 'wink', 'sparkle'] as const;
type Face = (typeof FACES)[number];

// The first block hides inside the head, so no gap shows when the hat bounces
const HAT: Block[] = [
  [0, -2.5, 0, 17, 2.6, 9, C.hatDark],
  [0, 0, 0, 22, 2, 18, C.hatLight], [0, 2, 0, 15, 3, 13, C.hat], [0, 2.8, 0, 15.6, 1.2, 13.6, C.gold],
  [0, 5, 0, 11, 3, 9, C.hat]
];
// The top of the hat is separate, so it can flop about a little behind the rest
const BEND = 7;
const TIP: Block[] = [
  [1, 7 - BEND, 0, 8, 4, 7, C.hat], [3, 11 - BEND, 0, 6, 2, 5, C.hat],
  [6, 11.5 - BEND, 0, 4, 2, 4, C.hatDark], [8.5, 10.5 - BEND, 0, 2.4, 2.4, 2.4, C.gold]
];

function eyes(face: Face): Block[] {
  const z = FRONT + 0.2;
  return [-5, 5].flatMap((x): Block[] => {
    const dot = (dx: number, y: number): Block => [x + dx, y, z, 1.2, 1.2, 0.8, C.eye];
    const open: Block[] = [[x, 7, z, 2.4, 4.4, 0.8, C.eye], [x - 0.6, 10, z + 0.4, 1.1, 1.1, 0.6, C.white]];
    const happy = [dot(-1.6, 8), dot(-0.5, 9.1), dot(0.5, 9.1), dot(1.6, 8)];
    const out = Math.sign(x);
    switch (face) {
      case 'open': return open;
      case 'blink': return [[x, 8.2, z, 4, 1, 0.8, C.eye]];
      case 'happy': return happy;
      case 'wink': return x > 0 ? happy : open;
      case 'dizzy': return [dot(0, 8.6), dot(-1.2, 7.4), dot(1.2, 7.4), dot(-1.2, 9.8), dot(1.2, 9.8)];
      case 'wide': return [[x, 6.4, z, 4.6, 5.8, 0.7, C.white], [x, 7.6, z + 0.4, 2, 3.2, 0.6, C.eye]];
      // Lowered eyes, with eyebrows sloping down at the outside
      case 'sad': return [[x, 6.8, z, 2.4, 3, 0.8, C.eye], [x - 0.6, 8.6, z + 0.4, 1, 1, 0.6, C.white],
        dot(-1.6 * out, 12), dot(-0.5 * out, 11.5), dot(0.6 * out, 11), dot(1.7 * out, 10.5)];
      // Big dark eyes with a golden star inside
      case 'sparkle': return [[x, 6.6, z, 5, 5.6, 0.7, C.eye], [x, 7.2, z + 0.4, 1.2, 4.4, 0.6, C.gold],
        [x, 8.8, z + 0.4, 4, 1.2, 0.6, C.gold], [x, 8.6, z + 0.5, 1.6, 1.6, 0.7, C.white]];
    }
  });
}

// The singing hand and its microphone have two places: at the mouth, and up in the air
const AT_MOUTH = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, 0, 1.4));
const IN_AIR = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, -0.3));
// True in every second half of a phrase
const secondHalf = (beat: number) => ((beat % 8) + 8) % 8 >= 4;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class BlockSmidge implements Performer {
  readonly object = new THREE.Group();
  private whole = new THREE.Group(); // moves and turns everything
  private body = new THREE.Group(); // tips and squashes, while the feet stay flat on the floor
  private hat = blocks(HAT);
  private tip = blocks(TIP);
  private faces = {} as Record<Face, THREE.Mesh>;
  private feet: THREE.Mesh[] = [];
  private arms: THREE.Group[] = [];
  private mouth: THREE.Mesh;
  private smile: THREE.Mesh;
  private frown: THREE.Mesh;
  private mic: THREE.Mesh;
  // Filled again every frame, so nothing new is created while you play
  private now = newMotion();
  private ago = newMotion();
  private earlier = {} as Pose;
  private settle = new Settle();

  constructor() {
    this.whole.scale.setScalar(PIXEL);
    this.object.add(this.whole);
    this.whole.add(this.body);
    this.body.add(blocks([
      [0, 2, 0, 22, 17, 12, C.body], [0, 3, 0, 24, 15, 14, C.body], [0, 4, 0, 26, 13, 16, C.body],
      [0, 2.6, 0, 24.6, 2, 14.6, C.shade], [-6, 15.4, 5, 6, 1.4, 5, C.light],
      [-8.5, 5.4, FRONT, 2.6, 1.4, 0.8, C.cheek], [8.5, 5.4, FRONT, 2.6, 1.4, 0.8, C.cheek]
    ]), this.hat);
    this.tip.position.y = BEND;
    this.hat.add(this.tip);
    for (const face of FACES) this.body.add((this.faces[face] = blocks(eyes(face))));
    const z = FRONT + 0.2;
    this.smile = blocks([[-1.8, 5.6, z, 1.2, 1.2, 0.8, C.eye], [0, 4.6, z, 2.6, 1.2, 0.8, C.eye], [1.8, 5.6, z, 1.2, 1.2, 0.8, C.eye]]);
    this.frown = blocks([[-1.8, 4.2, z, 1.2, 1.2, 0.8, C.eye], [0, 5.2, z, 2.6, 1.2, 0.8, C.eye], [1.8, 4.2, z, 1.2, 1.2, 0.8, C.eye]]);
    // The mouth is one block tall and gets stretched open
    this.mouth = blocks([[0, -1, z, 4, 1, 0.8, C.eye], [0, -1, z + 0.3, 2.2, 0.35, 0.6, C.cheek]]);
    this.mouth.position.y = 6.8;
    this.body.add(this.smile, this.frown, this.mouth);
    for (const [x, fz] of [[-8, 3.5], [8, 3.5], [-8, -3.5], [8, -3.5]]) {
      // The upper half hides in the body, and shows as a leg when he leans or jumps
      const foot = blocks([[0, 0, 0, 4.4, 7.5, 4.4, C.shade]]);
      foot.position.set(x, 0, fz);
      this.feet.push(foot);
      this.whole.add(foot);
    }
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.add(blocks([[side * 1.7, -2.2, 0, 6.4, 4.4, 4.4, C.body]])); // starts inside the body, so the shoulder never opens
      arm.position.set(side * 13, 9, 1);
      this.arms.push(arm);
      this.body.add(arm);
    }
    // Held at the middle of its handle
    this.mic = blocks([[0, -3.5, 0, 1.8, 7, 1.8, C.dark], [0, 3.5, 0, 3.6, 3.6, 3.6, C.iron]]);
    this.body.add(this.mic);
  }

  update(p: Pose) {
    const m = motion(p, this.now);
    // Where he was a moment ago in the song: the hat still thinks he is there
    Object.assign(this.earlier, p).beat = p.beat - (p.mode === 'runner' ? 0.08 : 0.14) / pace(p);
    const ago = motion(this.earlier, this.ago);
    const lateTilt = ago.tilt - m.tilt, lateLean = ago.lean + ago.nod - m.lean - m.nod, fall = ago.y - m.y;
    this.settle.smooth(p, m);

    this.whole.position.set(m.x, m.y, 0);
    this.whole.rotation.y = m.turn + m.spin;
    this.body.position.set(m.hip / PIXEL, floorLift(m, 11, 6), 0);
    this.body.rotation.set(m.lean + m.nod * 0.5, 0, m.tilt);
    const wide = 1 + (1 - m.squash) * 0.6;
    this.body.scale.set(wide, m.squash, wide);
    // Lifts off a little on the way down
    this.hat.position.y = 18.4 + THREE.MathUtils.clamp(fall * 9 + p.snare * 0.4 * (1 - p.still), 0, 1.6);
    this.hat.rotation.set(THREE.MathUtils.clamp(lateLean * 0.5, -0.1, 0.1), 0, THREE.MathUtils.clamp(lateTilt * 0.7, -0.12, 0.12));
    this.tip.rotation.set(THREE.MathUtils.clamp(lateLean * 1.5, -0.3, 0.3), 0, THREE.MathUtils.clamp(lateTilt * 2 + fall * 1.2, -0.32, 0.32));

    this.moveFeet(p, m.step, m.stride, m.knee);
    this.moveArms(p);
    this.makeFace(p);
  }

  private moveFeet(p: Pose, step: number, stride: number, knee: number) {
    const run = stepsAt(p) * Math.PI;
    this.feet.forEach((foot, i) => {
      const home = i < 2 ? 3.5 : -3.5;
      // Feet work in crossed pairs. One pair lands on every even step, the other on every odd one.
      const phase = run + (i === 0 || i === 3 ? 0 : Math.PI);
      const lift = Math.max(0, i % 2 ? -step : step);
      if (p.mode === 'runner') foot.position.set(foot.position.x, Math.max(0, -Math.sin(phase)) * 2.4 * knee + lift * 1.6, home + Math.cos(phase) * 3 * stride);
      else foot.position.set(foot.position.x, lift * 1.8, home + (i < 2 ? lift * stride * 1.6 : 0));
    });
  }

  private moveArms(p: Pose) {
    const m = this.now;
    const [left, right] = this.arms;
    // Shoulders slide up with a raised hand, so short arms still show beside the hat
    left.position.set(-13 - Math.max(0, m.armL) * 0.8, 9 + Math.max(0, m.armL) * 3.4, 1);
    left.rotation.set(0, m.swingL, -m.armL);
    right.position.set(13 + Math.max(0, m.armR) * 0.8, 9 + Math.max(0, m.armR) * 3.4, 1);
    right.rotation.set(0, -m.swingR, m.armR);
    this.mic.visible = p.mode === 'singer';
    if (!this.mic.visible) return;
    // One hand holds the microphone to the mouth, the other is free. Cheering lifts both.
    const up = Math.min(1, Math.sin(Math.PI * p.cheer) * 1.3 + Math.sin(Math.PI * p.trick)) * (p.calm ? 0 : 1);
    right.position.set(13, mix(4.6, 12, up), mix(8.8, 1, up) + Math.sin(up * Math.PI) * 2); // swings wide around the face
    right.rotation.set(0, mix(-2.5, 0, up), mix(-0.1, 1.1, up));
    this.mic.position.set(3.9 + up * 0.6, 0, 0).applyEuler(right.rotation).add(right.position);
    this.mic.quaternion.slerpQuaternions(AT_MOUTH, IN_AIR, up);
  }

  private makeFace(p: Pose) {
    let face: Face = 'open';
    const blink = p.idle % 3.7;
    const missed = ((p.phrase % 2) + 2) % 2 ? 'sad' : 'dizzy';
    if (p.stumble > 0.6) face = 'wide';
    else if (p.stumble > 0.02) face = missed;
    else if (p.cheer > 0 || p.trick > 0) face = 'happy';
    else if (p.boost > 0.5) face = 'sparkle';
    else if (p.hit > 0.2 && p.hitKind === 'perfect') face = Math.floor(p.beat / 2) % 4 === 1 ? 'wink' : 'happy';
    else if (p.mode === 'singer' && p.mouth > 0.3 && p.tone > 0.7) face = 'happy'; // closes its eyes on the big notes
    else if (p.combo >= 50 && p.still < 0.5 && secondHalf(p.beat)) face = 'happy';
    if ((face === 'open' || face === 'sparkle') && (blink < 0.13 || (blink > 0.3 && blink < 0.4 && p.idle % 11.1 < 3.7))) face = 'blink';
    for (const f of FACES) this.faces[f].visible = f === face;
    this.faces.open.position.set(this.now.lookX * 0.9, this.now.lookY * 0.5, 0);

    const sad = p.stumble > 0.02 && p.stumble <= 0.6;
    const open = Math.max(sad ? 0 : p.mouth, p.stumble > 0.6 ? 0.7 : 0, p.cheer > 0 ? 0.7 : 0, p.trick > 0 ? 0.6 : 0);
    this.mouth.visible = open > 0.08;
    this.frown.visible = sad && !this.mouth.visible;
    this.smile.visible = !sad && !this.mouth.visible;
    // Low notes are wide, high notes are tall and round
    this.mouth.scale.set(0.75 + (1 - p.tone) * 0.6, 0.6 + open * (2.3 + p.tone * 1.1), 1);
  }

  dispose() { disposeTree(this.object); }
}
