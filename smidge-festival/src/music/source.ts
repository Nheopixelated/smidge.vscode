// Where music comes from. The rest of the game doesn't care whether it is written by the game itself,
// a famous old tune, or a real recording: they all hand out sections, one after the other.
import { openClassic } from './classics';
import { openRecording } from './recordings';
import { SongWriter, type Plan, type Section } from './song';

export interface SongSource {
  readonly endsAt: number; // when the music is completely over. Infinity for Endless
  // Sections follow each other without gaps. After endsAt they go on, but empty and with kind 'outro'
  section(index: number): Section;
  forgetBefore(index: number): void;
}

export function openSong(seed: number, plan: Plan = {}): SongSource {
  if (plan.song?.kind === 'classic') return openClassic(plan.song);
  if (plan.song?.kind === 'recording') return openRecording(plan.song);
  return new SongWriter(seed, plan);
}
