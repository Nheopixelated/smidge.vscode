// The body movement shared by every kind of Smidge, so a new model dances right away.
import type { Pose } from './types';

const wave = (x: number) => Math.sin(x * Math.PI);

export interface Motion { x: number; y: number; turn: number; tilt: number; lean: number; squash: number }

export function motion(p: Pose): Motion {
  const m: Motion = { x: 0, y: 0, turn: 0, tilt: 0, lean: 0, squash: 1 };
  const size = p.calm ? 0.4 : 1;
  const phase = p.beat - Math.floor(p.beat);
  const landing = Math.max(0, 1 - phase * 5) * 0.14 * size; // squashes as each beat lands
  if (p.mode === 'runner') {
    m.y = Math.abs(wave(p.beat * 2)) * 0.16 * (0.7 + p.energy * 0.6) * size;
    m.lean = 0.16;
    m.tilt = wave(p.beat) * 0.07 * size;
    // Looking up the road while running, turning round to you now and then
    m.turn = (Math.PI + 0.85) * (1 - p.lookBack) + (Math.PI * 2 - 0.55) * p.lookBack;
  } else {
    m.y = Math.abs(wave(p.beat)) * 0.14 * (0.5 + p.energy) * size;
    m.x = wave(p.beat / 2) * 0.28 * size;
    m.tilt = wave(p.beat / 2) * 0.13 * size;
    m.turn = wave(p.beat / 4) * 0.35 * size;
    m.lean = p.mouth * -0.12;
  }
  m.squash = 1 - landing;
  if (p.cheer > 0) {
    m.y += Math.abs(wave((1 - p.cheer) * 3)) * 0.75 * size;
    if (!p.calm) m.turn += (1 - p.cheer) * Math.PI * 4;
  }
  if (p.trick > 0) {
    m.y += wave(p.trick) * 0.95 * size;
    if (!p.calm) m.turn += p.trick * Math.PI * 2;
  }
  if (p.stumble > 0) {
    m.lean += p.stumble * (p.mode === 'runner' ? 0.55 : 0.28) * size;
    m.tilt += Math.sin(p.stumble * 22) * 0.24 * p.stumble * size;
    m.y *= 1 - p.stumble;
    m.squash -= p.stumble * 0.1;
  }
  return m;
}
