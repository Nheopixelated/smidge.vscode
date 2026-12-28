// The original Smidge: the same little pixel wizard as in the Cursed Arcade, built from 3D blocks.
import * as THREE from 'three';
import { blocks, disposeTree, type Block } from '../scene/blocks';
import { floorLift, motion, newMotion, pace, Settle, stepsAt } from './motion';
import { bodyBlocks, DEFAULT_OUTFIT, findItem, skinOf, type Outfit } from './outfits';
import type { Performer, Pose } from './types';

// His own colors, hats and accessories are in outfits.ts
const C = { eye: '#1a1026', white: '#ffffff', cheek: '#ff8aa8', gold: '#ffd166', iron: '#c9bceb', dark: '#2a1c4a' };
const PIXEL = 0.058; // size of one Smidge pixel in the world
const FRONT = 8; // how far the face is from the middle

const FACES = ['open', 'blink', 'happy', 'dizzy', 'wide', 'sad', 'wink', 'sparkle'] as const;
type Face = (typeof FACES)[number];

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
const chance = (n: number) => { const v = Math.sin(n * 78.233) * 43758.5453; return v - Math.floor(v); };
// One blink in every 2.9 seconds or so, at an uneven moment. One in four is a double blink
function blinking(t: number) {
  const n = Math.floor(t / 2.9), since = t - n * 2.9 - chance(n) * 2.2;
  return (since > 0 && since < 0.12) || (chance(n + 90) < 0.25 && since > 0.24 && since < 0.35);
}

export class BlockSmidge implements Performer {
  readonly object = new THREE.Group();
  private whole = new THREE.Group(); // moves and turns everything
  private body = new THREE.Group(); // tips and squashes, while the feet stay flat on the floor
  private hat = new THREE.Group();
  private tip = new THREE.Group(); // the top of the hat, which flops about a little behind the rest
  private flap = new THREE.Group(); // a cape or wings
  private dressed: THREE.Mesh[] = []; // everything that changes with the outfit
  private faces = {} as Record<Face, THREE.Mesh>;
  private feet: THREE.Group[] = [];
  private arms: THREE.Group[] = [];
  private cups = 0; // how far the ear cups of headphones stick out. His arms go around them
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
    this.body.add(this.hat, this.flap);
    this.hat.add(this.tip);
    for (const face of FACES) this.body.add((this.faces[face] = blocks(eyes(face))));
    const z = FRONT + 0.2;
    this.smile = blocks([[-1.8, 5.6, z, 1.2, 1.2, 0.8, C.eye], [0, 4.6, z, 2.6, 1.2, 0.8, C.eye], [1.8, 5.6, z, 1.2, 1.2, 0.8, C.eye]]);
    this.frown = blocks([[-1.8, 4.2, z, 1.2, 1.2, 0.8, C.eye], [0, 5.2, z, 2.6, 1.2, 0.8, C.eye], [1.8, 4.2, z, 1.2, 1.2, 0.8, C.eye]]);
    // The mouth is one block tall and gets stretched open. Wide at the top and small at the bottom, so it laughs
    this.mouth = blocks([[0, -0.6, z, 4.4, 0.6, 0.8, C.eye], [0, -1, z, 2.8, 0.45, 0.8, C.eye], [-2.3, -0.2, z, 1, 0.42, 0.8, C.eye], [2.3, -0.2, z, 1, 0.42, 0.8, C.eye], [0, -0.92, z + 0.3, 1.9, 0.34, 0.6, C.cheek]]);
    this.mouth.position.y = 6.8;
    this.body.add(this.smile, this.frown, this.mouth);
    for (const [x, fz] of [[-8, 3.5], [8, 3.5], [-8, -3.5], [8, -3.5]]) {
      const foot = new THREE.Group();
      foot.position.set(x, 0, fz);
      this.feet.push(foot);
      this.whole.add(foot);
    }
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 13, 9, 1);
      this.arms.push(arm);
      this.body.add(arm);
    }
    // Held at the middle of its handle
    this.mic = blocks([[0, -3.5, 0, 1.8, 7, 1.8, C.dark], [0, 3.5, 0, 3.6, 3.6, 3.6, C.iron]]);
    this.body.add(this.mic);
    this.wear(DEFAULT_OUTFIT);
  }

  wear(outfit: Outfit) {
    for (const mesh of this.dressed) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.dressed = [];
    const put = (place: THREE.Group, list: Block[] = [], glow = false) => {
      if (!list.length) return;
      const mesh = blocks(list, glow);
      this.dressed.push(mesh);
      place.add(mesh);
    };
    const skin = skinOf(outfit);
    put(this.body, bodyBlocks(skin));
    // The upper half hides in the body, and shows as a leg when he leans or jumps
    for (const foot of this.feet) put(foot, [[0, 0, 0, 4.4, 7.5, 4.4, skin.shade]]);
    const mitten = `#${new THREE.Color(skin.body).lerp(new THREE.Color(skin.light), 0.55).getHexString()}`;
    // Starts inside the body, so the shoulder never opens
    this.arms.forEach((arm, i) => put(arm, [[(i ? 1 : -1) * 2.3, -2.2, 0, 7.6, 4.4, 4.4, skin.body], [(i ? 1 : -1) * 5.6, -2.5, 0, 2.2, 5, 5, mitten]])); // a light mitten, so you can see where his hands are

    const hat = findItem(outfit.hat)?.hat;
    put(this.hat, hat?.base);
    put(this.tip, hat?.tip, hat?.glow);
    this.tip.position.y = hat?.bend ?? 0;
    this.cups = Math.max(0, ...(hat?.base ?? []).filter((b) => b[1] < -3).map((b) => Math.abs(b[0]) + b[3] / 2 - 13.6));
    for (const extra of [findItem(outfit.face)?.extra, findItem(outfit.body)?.extra]) {
      put(this.body, extra?.blocks);
      if (!extra?.flap) continue;
      put(this.flap, extra.flap);
      this.flap.position.set(...extra.from!);
    }
  }

  update(p: Pose) {
    const m = motion(p, this.now);
    // Where he was a moment ago in the song: the hat still thinks he is there
    Object.assign(this.earlier, p).beat = p.beat - (p.mode === 'runner' ? 0.08 : 0.14) / pace(p);
    const ago = motion(this.earlier, this.ago);
    const swirl = THREE.MathUtils.clamp(ago.turn - m.turn, -0.5, 0.5); // which way he is turning. The hat comes along later, his eyes go ahead
    m.lookX = THREE.MathUtils.clamp(m.lookX - swirl * 1.6, -1, 1);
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
    this.hat.rotation.set(THREE.MathUtils.clamp(lateLean * 0.5, -0.1, 0.1), swirl * 0.45, THREE.MathUtils.clamp(lateTilt * 0.7, -0.12, 0.12));
    this.tip.rotation.set(THREE.MathUtils.clamp(lateLean * 1.5, -0.3, 0.3), 0, THREE.MathUtils.clamp(lateTilt * 2 + fall * 1.2, -0.32, 0.32));

    // A cape blows back while he runs and lifts when he drops
    this.flap.rotation.x = THREE.MathUtils.clamp((p.mode === 'runner' ? 0.16 : 0.07) + fall * 1.6 - lateLean, 0.02, 0.6);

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
    // With headphones on, a raised arm comes out beside the ear cup and a hanging one below it
    const outL = THREE.MathUtils.smoothstep(m.armL, -0.1, 0.6), outR = THREE.MathUtils.smoothstep(m.armR, -0.1, 0.6), low = this.cups ? 2.4 : 0;
    left.position.set(-13 - Math.max(0, m.armL) * 0.8 - outL * this.cups, 9 + Math.max(0, m.armL) * 3.4 - (1 - outL) * low, 1);
    left.rotation.set(0, m.swingL, -m.armL);
    right.position.set(13 + Math.max(0, m.armR) * 0.8 + outR * this.cups, 9 + Math.max(0, m.armR) * 3.4 - (1 - outR) * low, 1);
    right.rotation.set(0, -m.swingR, m.armR);
    this.mic.visible = p.mode === 'singer';
    if (!this.mic.visible) { this.mic.position.set(0, 9, 0); return; } // put away inside him
    // One hand holds the microphone to the mouth, the other is free. Only a really big gesture lifts both.
    const up = p.calm ? 0 : THREE.MathUtils.smoothstep(m.armR, 0.5, 1.1);
    right.position.set(13 + up * this.cups, mix(4.6 + Math.max(0, m.lean + m.nod * 0.5) * 9, 12, up) + Math.sin(up * Math.PI) * 2.5, mix(8.8, 1, up) + Math.sin(up * Math.PI) * 2); // swings wide around the face
    right.rotation.set(0, mix(-2.5, 0, up), mix(-0.1, 1.1, up));
    this.mic.position.set(3.9 + up * 0.6, 0, 0).applyEuler(right.rotation).add(right.position);
    this.mic.quaternion.slerpQuaternions(AT_MOUTH, IN_AIR, up);
  }

  private makeFace(p: Pose) {
    let face: Face = 'open';
    const sings = (p.rest ?? 0) > 0.5 ? 0 : p.mouth; // in the menus he just smiles at you
    const act = p.act && p.acting! > 0 && p.acting! < 1 ? p.act : null, u = p.acting ?? 0;
    const missed = ((p.phrase % 2) + 2) % 2 ? 'sad' : 'dizzy';
    if (p.stumble > 0.6) face = 'wide';
    else if (p.stumble > 0.02) face = missed;
    else if (p.cheer > 0 || p.trick > 0) face = 'happy';
    else if (act === 'exhale' || act === 'bow') face = u > 0.25 && u < 0.68 ? 'blink' : 'happy'; // eyes closed on the way down
    else if (act === 'power') face = u < 0.2 ? 'blink' : 'sparkle';
    else if (act === 'party' || act === 'twirl') face = u > 0.62 ? 'sparkle' : 'happy';
    else if (act === 'hooray') face = u < 0.55 ? 'happy' : 'open';
    else if (act === 'phew') face = u < 0.45 ? 'open' : 'happy';
    else if (act === 'wave' || act === 'encourage') face = u > 0.3 && u < 0.75 ? 'happy' : 'open';
    else if (act === 'shrug') face = u > 0.2 && u < 0.7 ? 'wink' : 'open';
    else if (p.boost > 0.5) face = 'sparkle';
    else if (p.hit > 0.2 && p.hitKind === 'perfect') face = Math.floor(p.beat / 2) % 4 === 1 ? 'wink' : 'happy';
    else if (p.mode === 'singer' && sings > 0.3 && p.tone > 0.7) face = 'happy'; // closes its eyes on the big notes
    else if (p.combo >= 50 && p.still < 0.5 && secondHalf(p.beat)) face = 'happy';
    if ((face === 'open' || face === 'sparkle') && blinking(p.idle)) face = 'blink';
    for (const f of FACES) this.faces[f].visible = f === face;
    this.faces.open.position.set(this.now.lookX * 0.9, this.now.lookY * 0.5, 0);

    const sad = p.stumble > 0.02 && p.stumble <= 0.6;
    const open = Math.max(sad ? 0 : sings, p.stumble > 0.6 ? 0.7 : 0, p.cheer > 0 ? 0.7 : 0, p.trick > 0 ? 0.6 : 0,
      act === 'party' || act === 'hooray' ? 0.8 * Math.min(1, (1 - u) * 6) : act === 'power' && u > 0.2 ? 0.9 * Math.min(1, (1 - u) * 5) : act === 'exhale' && u > 0.25 && u < 0.7 ? 0.3 : 0);
    this.mouth.visible = open > 0.08;
    this.frown.visible = sad && !this.mouth.visible;
    this.smile.visible = !sad && !this.mouth.visible;
    // Low notes are wide, high notes are tall and round
    this.mouth.scale.set(0.75 + (1 - p.tone) * 0.6, 0.6 + open * (2.3 + p.tone * 1.1), 1);
  }

  dispose() { disposeTree(this.object); }
}
