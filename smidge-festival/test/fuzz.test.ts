import { expect, test } from 'vitest';
import { ChartWriter } from '../src/game/chart';
import { DIFFICULTIES, RULES } from '../src/game/difficulty';
import { Judge, POWER } from '../src/game/judge';
import { makeRng, SongWriter } from '../src/music/song';

// Thousands of random key presses must never break the score.
test.each(DIFFICULTIES)('%s: random playing keeps the score honest', (d) => {
  for (let seed = 1; seed <= 12; seed++) {
    const rng = makeRng(seed);
    const song = new SongWriter(seed, seed % 2 ? {} : { vibe: 'fast' }); // half of them with the fastest songs
    const chart = new ChartWriter(d, seed);
    const seen = new Map<number, string>();
    const judge = new Judge(RULES[d], (e) => {
      if ((e.type !== 'hit' && e.type !== 'miss') || !e.note) return;
      expect(seen.has(e.note.id), 'each note is judged once').toBe(false);
      seen.set(e.note.id, e.type);
    });
    let total = 0;
    for (let i = 0; i < 6; i++) { const notes = chart.write(song.section(i)); total += notes.length; judge.add(notes); }
    const end = song.section(5).end + 3;
    const down = [false, false, false, false];
    let score = 0, starts = 0;
    for (let t = -2; t < end; t += rng() * 0.05) {
      const lane = Math.floor(rng() * 4);
      if (rng() < 0.5) { if (down[lane]) judge.release(lane, t); else judge.press(lane, t); down[lane] = !down[lane]; }
      if (rng() < 0.1) {
        const could = !judge.boosting && judge.chargeAt(t) >= POWER.needs;
        expect(judge.activate(t)).toBe(could);
        if (could) starts++;
      }
      judge.update(t);
      expect(judge.chargeAt(t)).toBeGreaterThanOrEqual(0);
      expect(judge.chargeAt(t)).toBeLessThanOrEqual(1);
      expect(judge.boostPoints).toBeLessThanOrEqual(judge.score / 2); // boost doubles, so at most half is extra
      expect(judge.score).toBeGreaterThanOrEqual(score);
      score = judge.score;
      expect(judge.combo).toBeLessThanOrEqual(judge.bestCombo);
      expect(judge.accuracy).toBeGreaterThanOrEqual(0);
      expect(judge.accuracy).toBeLessThanOrEqual(1);
    }
    expect(judge.boosts).toBe(starts);
    expect(judge.judged).toBe(total); // nothing forgotten
    expect(seen.size).toBe(total);
    expect(Number.isInteger(Math.round(judge.score * 1000))).toBe(true);
    expect(judge.notes.length).toBe(0); // nothing left behind in memory
  }
});
