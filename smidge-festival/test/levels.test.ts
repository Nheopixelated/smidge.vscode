import { expect, test } from 'vitest';
import { ChartWriter } from '../src/game/chart';
import { DIFFICULTIES, type Difficulty } from '../src/game/difficulty';
import { LEVELS, levelOf, rate } from '../src/game/levels';
import { SONGS, type SongInfo } from '../src/music/songs';
import { openSong } from '../src/music/source';

function measure(song: SongInfo, difficulty: Difficulty) {
  const music = openSong(song.seed, { song }), chart = new ChartWriter(difficulty, song.seed);
  const times: number[] = [];
  for (let i = 0; ; i++) {
    const part = music.section(i);
    times.push(...chart.write(part).map((n) => n.time));
    if (part.end >= music.endsAt - 1e-6) break;
  }
  times.sort((a, b) => a - b);
  let busiest = 0;
  for (let i = 0, from = 0; i < times.length; i++) {
    while (times[i] - times[from] > 8) from++;
    busiest = Math.max(busiest, (i - from + 1) / 8);
  }
  return rate(times.length / (times.at(-1)! - times[0]), busiest);
}

test('the level table fits the notes of every song', () => {
  const real = Object.fromEntries(SONGS.map((s) => [s.id, DIFFICULTIES.map((d) => measure(s, d))]));
  expect(LEVELS).toEqual(real); // when this fails, copy the right numbers into src/game/levels.ts
});

test('levels go from 1 to 10 and never drop on a harder difficulty', () => {
  const all = SONGS.flatMap((s) => DIFFICULTIES.map((d) => levelOf(s.id, d)));
  expect([Math.min(...all), Math.max(...all)]).toEqual([1, 10]);
  for (const s of SONGS) DIFFICULTIES.slice(1).forEach((d, i) => expect(levelOf(s.id, d), s.id).toBeGreaterThanOrEqual(levelOf(s.id, DIFFICULTIES[i])));
});
