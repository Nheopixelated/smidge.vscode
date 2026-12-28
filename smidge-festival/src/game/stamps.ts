// The stamp card: one place for every song, stamped with the grade of your best run. Nothing extra is saved for it.
import { SONGS, type SongInfo } from '../music/songs';
import type { SongBests } from '../settings';
import type { Difficulty } from './difficulty';
import { gradeOf, type Grade } from './grade';
import { bestId, lanesFor } from './lanes';

export interface Stamp { song: SongInfo; score: number; grade: Grade | null; full: boolean } // grade is null while the place is empty
export function stampCard(bests: SongBests, difficulty: Difficulty, fifthLane: boolean): Stamp[] {
  return SONGS.map((song) => {
    const best = bests[bestId(song.id, lanesFor(fifthLane, song))]?.[difficulty];
    return { song, score: best?.score ?? 0, grade: best ? gradeOf(best.accuracy) : null, full: Boolean(best?.full) };
  });
}
export const stamped = (card: Stamp[]) => ({ done: card.filter((s) => s.grade).length, gold: card.filter((s) => s.full).length, all: card.length });
