// Shows your own flat picture (.png with a see-through background).
import * as THREE from 'three';
import { motion, newMotion, Settle } from './motion';
import type { Performer, Pose } from './types';

export class SpriteSmidge implements Performer {
  readonly object = new THREE.Group();
  private wide = 1.6;
  private material = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
  private card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), this.material);
  private now = newMotion();
  private settle = new Settle();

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
    const m = this.settle.smooth(p, motion(p, this.now));
    // A flat card always faces you. In a trick it flips over like a playing card,
    // hurrying past the moment where you would only see its thin edge.
    const side = Math.cos(m.spin);
    const flip = (side * 1.05) / Math.sqrt(side * side + 0.1);
    // Arms can't move in a picture, so gestures rock and stretch the card a little instead
    const arms = m.armL - m.armR;
    m.tilt += arms * 0.05 - (p.mode === 'runner' ? m.lean * 0.4 : 0);
    const stretch = m.squash - (m.lean + m.nod) * (p.mode === 'runner' ? 0.1 : 0.25);
    this.card.position.set(m.x + m.hip, m.y + Math.abs(Math.sin(m.tilt)) * this.wide * 0.35, 0);
    this.card.rotation.z = m.tilt;
    this.card.scale.set(this.wide * flip * (1 + (1 - m.squash) * 0.5), 1.6 * THREE.MathUtils.clamp(stretch, 0.8, 1.14), 1);
  }

  dispose() {
    this.card.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}
