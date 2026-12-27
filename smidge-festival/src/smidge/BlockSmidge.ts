// The original Smidge: the same little pixel wizard as in the Cursed Arcade, built from 3D blocks.
import * as THREE from 'three';
import { blocks, disposeTree, type Block } from '../scene/blocks';
import { motion } from './motion';
import type { Performer, Pose } from './types';

const C = {
  body: '#e88a5c', shade: '#bd6240', light: '#ffb990', eye: '#1a1026', white: '#ffffff', cheek: '#ff8aa8',
  hat: '#7a35c4', hatLight: '#a855f7', hatDark: '#542089', gold: '#ffd166', iron: '#c9bceb', dark: '#2a1c4a'
};
const PIXEL = 0.058; // size of one Smidge pixel in the world
const FRONT = 8; // how far the face is from the middle

const FACES = ['open', 'blink', 'happy', 'dizzy', 'wide'] as const;
type Face = (typeof FACES)[number];

const HAT: Block[] = [
  [0, 0, 0, 22, 2, 18, C.hatLight], [0, 2, 0, 15, 3, 13, C.hat], [0, 2.8, 0, 15.6, 1.2, 13.6, C.gold],
  [0, 5, 0, 11, 3, 9, C.hat], [1, 8, 0, 8, 3, 7, C.hat], [3, 11, 0, 6, 2, 5, C.hat],
  [6, 11.5, 0, 4, 2, 4, C.hatDark], [8.5, 10.5, 0, 2.4, 2.4, 2.4, C.gold]
];

function eyes(face: Face): Block[] {
  const z = FRONT + 0.2;
  return [-5, 5].flatMap((x): Block[] => {
    const dot = (dx: number, y: number): Block => [x + dx, y, z, 1.2, 1.2, 0.8, C.eye];
    switch (face) {
      case 'open': return [[x, 7, z, 2.4, 4.4, 0.8, C.eye], [x - 0.6, 10, z + 0.4, 1.1, 1.1, 0.6, C.white]];
      case 'blink': return [[x, 8.2, z, 4, 1, 0.8, C.eye]];
      case 'happy': return [dot(-1.6, 8), dot(-0.5, 9.1), dot(0.5, 9.1), dot(1.6, 8)];
      case 'dizzy': return [dot(0, 8.6), dot(-1.2, 7.4), dot(1.2, 7.4), dot(-1.2, 9.8), dot(1.2, 9.8)];
      case 'wide': return [[x, 6.4, z, 4.6, 5.8, 0.7, C.white], [x, 7.6, z + 0.4, 2, 3.2, 0.6, C.eye]];
    }
  });
}

export class BlockSmidge implements Performer {
  readonly object = new THREE.Group();
  private body = new THREE.Group();
  private hat = blocks(HAT);
  private faces = {} as Record<Face, THREE.Mesh>;
  private feet: THREE.Mesh[] = [];
  private arms: THREE.Group[] = [];
  private mouth: THREE.Mesh;
  private smile: THREE.Mesh;
  private mic: THREE.Mesh;

  constructor() {
    this.object.add(this.body);
    this.body.add(blocks([
      [0, 2, 0, 22, 17, 12, C.body], [0, 3, 0, 24, 15, 14, C.body], [0, 4, 0, 26, 13, 16, C.body],
      [0, 2.6, 0, 24.6, 2, 14.6, C.shade], [-6, 15.4, 5, 6, 1.4, 5, C.light],
      [-8.5, 5.4, FRONT, 2.6, 1.4, 0.8, C.cheek], [8.5, 5.4, FRONT, 2.6, 1.4, 0.8, C.cheek]
    ]), this.hat);
    for (const face of FACES) this.body.add((this.faces[face] = blocks(eyes(face))));
    const z = FRONT + 0.2;
    this.smile = blocks([[-1.8, 5.6, z, 1.2, 1.2, 0.8, C.eye], [0, 4.6, z, 2.6, 1.2, 0.8, C.eye], [1.8, 5.6, z, 1.2, 1.2, 0.8, C.eye]]);
    // The mouth is one block tall and gets stretched open
    this.mouth = blocks([[0, -1, z, 4, 1, 0.8, C.eye], [0, -1, z + 0.3, 2.2, 0.35, 0.6, C.cheek]]);
    this.mouth.position.y = 6.6;
    this.body.add(this.smile, this.mouth);
    for (const [x, fz] of [[-8, 3.5], [8, 3.5], [-8, -3.5], [8, -3.5]]) {
      const foot = blocks([[0, -3, 0, 4.4, 4, 4.4, C.shade]]);
      foot.position.set(x, 3, fz);
      this.feet.push(foot);
      this.body.add(foot);
    }
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.add(blocks([[side * 2.4, -2.2, 0, 5, 4.4, 4.4, C.body]]));
      arm.position.set(side * 13, 9, 1);
      this.arms.push(arm);
      this.body.add(arm);
    }
    this.mic = blocks([[0, -1, 0, 1.8, 7, 1.8, C.dark], [0, 6, 0, 3.6, 3.6, 3.6, C.iron]]);
    this.mic.position.set(7.2, -0.6, 11.5);
    this.mic.rotation.set(-0.35, 0, 0.6);
    this.body.add(this.mic);
  }

  update(p: Pose) {
    const m = motion(p);
    this.object.rotation.y = m.turn;
    this.body.position.set(m.x, m.y, 0);
    this.body.rotation.set(m.lean, 0, m.tilt);
    const wide = 1 + (1 - m.squash) * 0.6;
    this.body.scale.set(PIXEL * wide, PIXEL * m.squash, PIXEL * wide);
    this.hat.position.y = 18.4 + Math.max(0, m.y) * 3 + p.stumble * 5;
    this.hat.rotation.z = p.stumble * 0.35 - m.tilt * 0.8;

    const run = p.beat * Math.PI * 2 * (p.calm ? 1 : 2);
    this.feet.forEach((foot, i) => {
      const home = i < 2 ? 3.5 : -3.5;
      const step = run + (i === 0 || i === 3 ? 0 : Math.PI);
      if (p.mode === 'runner' && p.trick === 0) {
        foot.position.z = home + Math.sin(step) * 3.4;
        foot.position.y = 3 + Math.max(0, Math.cos(step)) * 2.4;
      } else {
        foot.position.z = home;
        foot.position.y = 3 + (i % 2 === Math.floor(p.beat) % 2 ? Math.max(0, Math.sin(p.beat * Math.PI * 2)) * 1.6 : 0);
      }
    });

    const [left, right] = this.arms;
    const up = Math.max(p.cheer, p.stumble * 0.9, p.trick > 0 ? 1 : 0);
    // The singing hand reaches round to the front
    if (p.mode === 'runner') right.position.set(13, 9, 1);
    else right.position.set(13, 5.5, 8);
    if (p.mode === 'runner') {
      left.rotation.set(Math.sin(run) * 0.9, 0, -up * 1.2);
      right.rotation.set(-Math.sin(run) * 0.9, 0, up * 1.2);
    } else {
      // One hand holds the microphone to the mouth, the other waves to the crowd
      right.rotation.set(0, -2.5, 0);
      left.rotation.set(0, 0, -0.4 - Math.abs(Math.sin(p.beat * Math.PI)) * (0.5 + p.energy * 0.7) - up * 0.5);
    }
    this.mic.visible = p.mode === 'singer';

    let face: Face = 'open';
    if (p.stumble > 0.55) face = 'wide';
    else if (p.stumble > 0) face = 'dizzy';
    else if (p.cheer > 0 || p.trick > 0 || p.combo >= 50) face = 'happy';
    else if (p.mode === 'singer' && p.mouth > 0.75 && p.tone > 0.7) face = 'happy'; // closes its eyes on the big notes
    else if (p.beat % 14 > 13.8) face = 'blink';
    for (const f of FACES) this.faces[f].visible = f === face;

    const open = Math.max(p.mouth, p.stumble > 0.3 ? 0.8 : 0, p.cheer > 0 ? 0.7 : 0);
    this.mouth.visible = open > 0.08;
    this.smile.visible = !this.mouth.visible;
    this.mouth.scale.set(0.7 + (1 - p.tone) * 0.6, 0.6 + open * 3.4, 1);
  }

  dispose() { disposeTree(this.object); }
}
