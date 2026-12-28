import { expect, it } from 'vitest';
import { stampCard, stamped } from '../src/game/stamps';
import { SONGS } from '../src/music/songs';

const best = (accuracy: number, full = false) => ({ score: 100, accuracy, combo: 1, full });
it('stamps every finished song, for its own difficulty and number of lanes', () => {
  const [a, b, c] = SONGS.map((s) => s.id);
  const bests = { [a]: { hard: best(0.96, true) }, [b]: { hard: best(0.5), easy: best(1) }, [`${c}-5`]: { hard: best(0.92) }, 'a-song-that-is-gone': { hard: best(1, true) } };
  expect(stamped(stampCard(bests, 'hard', false))).toEqual({ done: 2, gold: 1, all: SONGS.length });
  expect(stampCard(bests, 'hard', false).slice(0, 3).map((s) => s.grade)).toEqual(['S', 'D', null]);
  expect(stamped(stampCard(bests, 'easy', false)).done).toBe(1);
  expect(stampCard(bests, 'hard', true)[2].grade).toBe('A');
  expect(stamped(stampCard({}, 'expert', false)).done).toBe(0);
});
