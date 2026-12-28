import { describe, expect, it } from 'vitest';
import { ChartWriter, type Note } from '../src/game/chart';
import { DIFFICULTIES, RULES } from '../src/game/difficulty';
import { Judge } from '../src/game/judge';
import { paceOf, perfectRun } from '../src/game/pace';
import { SONGS } from '../src/music/songs';
import { openSong } from '../src/music/source';

const notesOf = (id: string, difficulty: (typeof DIFFICULTIES)[number], lanes = 4) => {
  const song = SONGS.find((s) => s.id === id)!, source = openSong(song.seed, { song }), chart = new ChartWriter(difficulty, song.seed, lanes), notes: Note[] = [];
  for (let i = 0; source.section(i).start < source.endsAt - 1e-6; i++) notes.push(...chart.write(source.section(i)));
  return notes;
};

describe('racing your best score', () => {
  it('knows exactly what a run without a slip earns', () => {
    for (const difficulty of DIFFICULTIES) for (const id of ['can-can', 'penguin-in-platform-shoes', 'fish-at-full-speed']) {
      const notes = notesOf(id, difficulty), judge = new Judge(RULES[difficulty]);
      judge.add(notes);
      for (const n of [...notes].sort((a, b) => a.time - b.time)) judge.press(n.lane, n.time);
      judge.update(1e6);
      const all = perfectRun(notes).at(-1)!;
      // Chords and a combo that grows during a long note may change a few points
      expect(Math.abs(all - judge.score) / judge.score).toBeLessThan(0.01);
    }
  });
  it('starts at nothing, never goes back and ends at your best', () => {
    const notes = notesOf('can-can', 'hard'), pace = paceOf(notes, 54321);
    expect(pace(0)).toBe(0);
    for (let i = 1; i <= notes.length; i++) expect(pace(i)).toBeGreaterThan(pace(i - 1));
    expect(pace(notes.length)).toBeCloseTo(54321);
    expect(pace(notes.length + 5)).toBeCloseTo(54321);
  });
  it('is fine without notes', () => expect(paceOf([], 500)(3)).toBe(0));
});
