import { expect, test } from 'vitest';
import { ChartWriter, type Note } from '../src/game/chart';
import { DIFFICULTIES } from '../src/game/difficulty';
import { SongWriter, STYLES } from '../src/music/song';

const SEEDS = [1, 2024, 987654];
const chart = (seed: number, d: (typeof DIFFICULTIES)[number], sections = 40) => {
  const song = new SongWriter(seed);
  const writer = new ChartWriter(d, seed);
  const notes: Note[] = [];
  for (let i = 0; i < sections; i++) notes.push(...writer.write(song.section(i)));
  return { notes, song, length: song.section(sections - 1).end };
};

test('the same seed writes the same music, another seed does not', () => {
  const a = new SongWriter(5), b = new SongWriter(5), c = new SongWriter(6);
  expect(a.section(3)).toEqual(b.section(3));
  expect(a.section(3).events).not.toEqual(c.section(3).events);
});

test('all five styles appear in the first five songs', () => {
  for (const seed of SEEDS) {
    const song = new SongWriter(seed);
    expect(new Set([0, 1, 2, 3, 4].map((i) => song.section(i * 8).style)).size).toBe(Object.keys(STYLES).length);
  }
});

test('an hour of music joins up with no gaps and stays on its grid', () => {
  const song = new SongWriter(42);
  let end = 0;
  for (let i = 0; end < 3600; i++) {
    const s = song.section(i);
    expect(s.start).toBe(end);
    expect(s.end - s.start).toBeCloseTo(s.bars * 4 * (60 / s.bpm), 9);
    for (const e of s.events) {
      expect(e.time).toBeCloseTo(s.start + e.step * s.step, 9);
      expect(e.time).toBeLessThan(s.end);
      if (e.pitch) { expect(e.pitch).toBeGreaterThan(20); expect(e.pitch).toBeLessThan(100); }
    }
    end = s.end;
    song.forgetBefore(i - 2);
  }
});

test('every section has a tune or a beat, and choruses repeat their hook', () => {
  const song = new SongWriter(7);
  for (let i = 0; i < 40; i++) {
    const s = song.section(i);
    expect(s.events.length).toBeGreaterThan(20);
    if (s.kind !== 'chorus') continue;
    const lead = s.events.filter((e) => e.part === 'lead');
    const half = lead.filter((e) => e.step < 64).map((e) => [e.step, e.pitch]);
    expect(lead.filter((e) => e.step >= 64).map((e) => [e.step - 64, e.pitch])).toEqual(half);
  }
});

test.each(DIFFICULTIES)('%s: every note sits on a sound you can hear', (d) => {
  for (const seed of SEEDS) {
    const { notes, song } = chart(seed, d);
    const heard = new Set<number>();
    for (let i = 0; i < 40; i++) for (const e of song.section(i).events) if (e.part !== 'pad' && e.part !== 'riser') heard.add(e.time);
    for (const n of notes) expect(heard.has(n.time)).toBe(true);
  }
});

test.each(DIFFICULTIES)('%s: always possible to play', (d) => {
  for (const seed of SEEDS) {
    const { notes } = chart(seed, d);
    const busy = [-1, -1, -1, -1];
    let last = -1;
    for (const n of notes) {
      expect(n.lane).toBeGreaterThanOrEqual(0);
      expect(n.lane).toBeLessThan(4);
      expect(n.time).toBeGreaterThanOrEqual(last); // in order
      expect(n.time - busy[n.lane]).toBeGreaterThan(0.1); // never on top of a note or hold in its lane
      busy[n.lane] = n.time + n.dur;
      last = n.time;
      expect(busy.filter((b) => b >= n.time).length).toBeLessThanOrEqual(3);
    }
    const together = Map.groupBy(notes, (n) => n.time);
    for (const group of together.values()) expect(group.length).toBeLessThanOrEqual(2);
  }
});

test('difficulties get steadily busier and each has its own notes', () => {
  for (const seed of SEEDS) {
    const charts = DIFFICULTIES.map((d) => chart(seed, d));
    const rate = charts.map((c) => c.notes.length / c.length);
    const doubles = charts.map((c) => c.notes.filter((n, i) => c.notes[i + 1]?.time === n.time).length / c.notes.length);
    console.log(`seed ${seed} notes/s`, rate.map((r) => r.toFixed(2)).join(' '), 'doubles', doubles.map((r) => (r * 100).toFixed(1) + '%').join(' '), 'holds', charts.map((c) => c.notes.filter((n) => n.dur).length).join(' '));
    for (let i = 1; i < 4; i++) {
      expect(rate[i]).toBeGreaterThan(rate[i - 1] * 1.25);
      expect(doubles[i]).toBeGreaterThan(doubles[i - 1]);
    }
    for (const c of charts) expect(c.notes.some((n) => n.dur > 0)).toBe(true);
    const lanes = charts.map((c) => c.notes.slice(0, 60).map((n) => n.lane).join(''));
    expect(new Set(lanes).size).toBe(4);
  }
});
