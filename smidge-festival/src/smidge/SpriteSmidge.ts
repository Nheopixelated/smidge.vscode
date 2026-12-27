// Shows your own flat picture (.png with a see-through background).
import * as THREE from 'three';
import { motion } from './motion';
import type { Performer, Pose } from './types';

export class SpriteSmidge implements Performer {
  readonly object = new THREE.Group();
  private wide = 1.6;
  private material = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
  private card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), this.material);

  constructor(url: string, onFail: () => void) {
    this.object.add(this.card);
    this.card.visible = false;
    new THREE.TextureLoader().load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter; // keeps pixel art crisp
      this.material.map = t;
      this.material.needsUpdate = true;
      const image = t.image as { width: number; height: number };
      this.wide = (1.6 * image.width) / image.height;
      this.card.visible = true;
    }, undefined, onFail);
  }

  update(p: Pose) {
    const m = motion(p);
    const spin = p.cheer > 0 || p.trick > 0 ? Math.cos(m.turn) : 1;
    this.card.position.set(m.x, m.y, 0);
    this.card.rotation.z = m.tilt - (p.mode === 'runner' ? m.lean * 0.4 : 0);
    this.card.scale.set(this.wide * (Math.abs(spin) < 0.05 ? 0.05 : spin), 1.6 * m.squash, 1);
  }

  dispose() {
    this.card.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}
