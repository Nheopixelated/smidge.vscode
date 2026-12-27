import type * as THREE from 'three';
import type { SmidgeMode } from '../settings';
import type { Outfit } from './outfits';

// Everything a Smidge needs to know to perform, worked out fresh every frame.
export interface Pose {
  mode: SmidgeMode;
  beat: number; // beats since the section began, with decimals
  beatLen: number; // seconds per beat, the same for a whole section
  energy: number; // 0 to 1, how lively the music is
  mouth: number; // 0 closed, 1 wide open; follows the melody
  tone: number; // 0 low note, 1 high note
  stumble: number; // 1 right after a miss, fading to 0
  cheer: number; // 1 right after a combo milestone, fading to 0
  trick: number; // 0 to 1 through a special move in hard parts, otherwise 0
  combo: number;
  lookBack: number; // 0 facing the way it runs, 1 facing you
  calm: boolean; // reduced motion
  // Everything below is already smoothed, so it can be used as a blending weight
  idle: number; // real seconds, still counting while the music is paused. Only for breathing, blinking and fidgeting
  still: number; // 1 when the music is frozen (paused), 0 while it plays
  lively: number; // 0 calm part of the song, 0.5 normal, 1 chorus or climax
  kick: number; // 1 the moment you hear a kick drum, fading to 0
  snare: number; // the same for snares and claps
  phrase: number; // whole number, goes up every 8 beats. Use it to choose the dance move
  hit: number; // 1 right after a good press, fading to 0
  hitKind: 'perfect' | 'great' | 'good'; // how good that press was
  confidence: number; // 0 no combo, 1 from combo 100
  boost: number; // 0 normal, 1 while Smidge Power is on
  size: number; // how big the moves are, from the player's settings: 0.5 gentle, 1 normal, 1.3 big
}

// Any new Smidge only has to provide these three things.
export interface Performer {
  object: THREE.Object3D; // stands on y = 0, about 1.6 units tall, facing the player (+z)
  update(pose: Pose): void;
  wear?(outfit: Outfit): void; // only the block Smidge can change clothes
  dispose(): void;
}
