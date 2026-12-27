// Builds chunky pixel objects out of coloured boxes, merged into one light mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// x and z are the middle of the box, y is its bottom.
export type Block = [x: number, y: number, z: number, w: number, h: number, d: number, color: string];

export function blockGeometry(blocks: Block[]): THREE.BufferGeometry {
  const parts = blocks.map(([x, y, z, w, h, d, color]) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y + h / 2, z);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  });
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

export const litMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
export const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });

export const blocks = (list: Block[], glow = false) => new THREE.Mesh(blockGeometry(list), glow ? glowMaterial : litMaterial);

export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) if (m !== litMaterial && m !== glowMaterial) m.dispose();
  });
}
