// Shows your own 3D model (.glb). If the file has animations with "run" or "sing"/"dance"
// in their names, those play. It can also have "idle" (music paused), "cheer" (combo party)
// and "boost" (Smidge Power). With or without them, the whole body bounces and turns like the original.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeTree } from '../scene/blocks';
import { floorLift, motion, newMotion, pace, Settle } from './motion';
import type { Performer, Pose } from './types';

const EXTRA = { idle: /idle|stand|breath/i, cheer: /cheer|celebrat|victory/i, boost: /boost|power/i };
const MAIN = { runner: /run|walk/i, singer: /sing|danc/i };

// The best animation for this moment. Files may have all, some or none of them.
export function pickClip<T extends { name: string }>(clips: T[], p: Pose): T | undefined {
  const find = (name: RegExp) => clips.find((c) => name.test(c.name));
  const extra = p.still > 0.5 ? find(EXTRA.idle) : p.cheer > 0.15 ? find(EXTRA.cheer) : undefined;
  return extra ?? (p.boost > 0.5 ? find(EXTRA.boost) : undefined) ?? find(MAIN[p.mode])
    ?? clips.find((c) => !Object.values(EXTRA).some((name) => name.test(c.name))) ?? clips[0];
}

export class ModelSmidge implements Performer {
  readonly object = new THREE.Group();
  private whole = new THREE.Group();
  private body = new THREE.Group();
  private mixer?: THREE.AnimationMixer;
  private clips: THREE.AnimationClip[] = [];
  private actions = new Map<THREE.AnimationClip, { action: THREE.AnimationAction; weight: number }>();
  private now = newMotion();
  private settle = new Settle();
  private lastBeat = 0;
  private lastIdle = 0;

  constructor(url: string, onFail: () => void) {
    this.object.add(this.whole);
    this.whole.add(this.body);
    new GLTFLoader().load(url, (gltf) => {
      // Any size of model is scaled to Smidge's height and stood on the floor.
      const box = new THREE.Box3().setFromObject(gltf.scene);
      if (box.isEmpty()) return onFail(); // nothing in the file to look at
      const scale = 1.6 / Math.max(0.001, box.max.y - box.min.y);
      const middle = box.getCenter(new THREE.Vector3());
      gltf.scene.scale.multiplyScalar(scale);
      gltf.scene.position.set(-middle.x * scale, -box.min.y * scale, -middle.z * scale);
      this.body.add(gltf.scene);
      this.clips = gltf.animations;
      if (this.clips.length) this.mixer = new THREE.AnimationMixer(gltf.scene);
    }, undefined, onFail);
  }

  update(p: Pose) {
    const m = this.settle.smooth(p, motion(p, this.now));
    this.whole.position.set(m.x + m.hip, m.y + floorLift(m, 0.45, 0.25), 0);
    this.whole.rotation.y = m.turn + m.spin;
    this.body.rotation.set(m.lean + m.nod * 0.5, 0, m.tilt);
    const wide = 1 + (1 - m.squash) * 0.4;
    this.body.scale.set(wide, m.squash, wide);
    this.playClips(p);
  }

  private playClips(p: Pose) {
    const beats = p.beat - this.lastBeat, seconds = p.idle - this.lastIdle;
    this.lastBeat = p.beat;
    this.lastIdle = p.idle;
    if (!this.mixer) return;
    const wanted = pickClip(this.clips, p);
    if (wanted && !this.actions.has(wanted)) {
      this.actions.set(wanted, { action: this.mixer.clipAction(wanted).play(), weight: this.actions.size ? 0 : 1 });
    }
    const fade = seconds > 0 ? 1 - Math.exp(-seconds * 9) : 0;
    let total = 0;
    for (const [clip, a] of this.actions) {
      a.weight += ((clip === wanted ? 1 : 0) - a.weight) * fade;
      if (clip !== wanted && a.weight < 0.01) a.weight = 0;
      total += a.weight;
    }
    for (const [clip, a] of this.actions) {
      a.action.setEffectiveWeight(a.weight / Math.max(0.001, total)); // always adds up to one whole body
      // Follows the beat, not the wall clock. Only the idle animation keeps going while paused.
      const amount = EXTRA.idle.test(clip.name) ? seconds : beats * 0.5 * pace(p);
      a.action.timeScale = amount > 0 && amount < 1 ? amount : 0;
    }
    this.mixer.update(1); // each animation moves by its own timeScale from above
  }

  dispose() {
    this.mixer?.stopAllAction();
    disposeTree(this.object);
  }
}
