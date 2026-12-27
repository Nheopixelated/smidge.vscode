import type * as THREE from 'three';
import type { SmidgeMode } from '../settings';

// Everything a Smidge needs to know to perform, worked out fresh every frame.
export interface Pose {
  mode: SmidgeMode;
  beat: number; // beats since the section began, with decimals
  energy: number; // 0 to 1, how lively the music is
  mouth: number; // 0 closed, 1 wide open; follows the melody
  tone: number; // 0 low note, 1 high note
  stumble: number; // 1 right after a miss, fading to 0
  cheer: number; // 1 right after a combo milestone, fading to 0
  trick: number; // 0 to 1 through a special move in hard parts, otherwise 0
  combo: number;
  lookBack: number; // 0 facing the way it runs, 1 facing you
  calm: boolean; // reduced motion
}

// Any new Smidge only has to provide these three things.
export interface Performer {
  object: THREE.Object3D; // stands on y = 0, about 1.6 units tall, facing the player (+z)
  update(pose: Pose): void;
  dispose(): void;
}
