// Shows your own 3D model (.glb). If the file has animations with "run" or "sing"/"dance"
// in their names, those play. Otherwise it bounces and turns like the original.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeTree } from '../scene/blocks';
import { motion } from './motion';
import type { Performer, Pose } from './types';

export class ModelSmidge implements Performer {
  readonly object = new THREE.Group();
  private body = new THREE.Group();
  private mixer?: THREE.AnimationMixer;
  private clips: THREE.AnimationClip[] = [];
  private playing = '';
  private lastBeat = 0;

  constructor(url: string, onFail: () => void) {
    this.object.add(this.body);
    new GLTFLoader().load(url, (gltf) => {
      // Any size of model is scaled to Smidge's height and stood on the floor.
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const scale = 1.6 / Math.max(0.001, box.max.y - box.min.y);
      const middle = box.getCenter(new THREE.Vector3());
      gltf.scene.scale.multiplyScalar(scale);
      gltf.scene.position.set(-middle.x * scale, -box.min.y * scale, -middle.z * scale);
      this.body.add(gltf.scene);
      this.clips = gltf.animations;
      this.mixer = new THREE.AnimationMixer(gltf.scene);
    }, undefined, onFail);
  }

  update(p: Pose) {
    const m = motion(p);
    this.object.rotation.y = m.turn;
    this.body.position.set(m.x, m.y, 0);
    this.body.rotation.set(m.lean, 0, m.tilt);
    this.body.scale.set(1, m.squash, 1);
    if (this.playing !== p.mode && this.mixer) {
      this.playing = p.mode;
      const wanted = p.mode === 'runner' ? /run|walk/i : /sing|danc/i;
      const clip = this.clips.find((c) => wanted.test(c.name)) ?? this.clips[0];
      this.mixer.stopAllAction();
      if (clip) this.mixer.clipAction(clip).play();
    }
    const step = p.beat - this.lastBeat;
    this.lastBeat = p.beat;
    if (step > 0 && step < 1) this.mixer?.update(step * 0.5); // follows the beat, not the wall clock
  }

  dispose() { disposeTree(this.object); }
}
