import { expect, test } from 'vitest';
import { ChartWriter, type Note } from '../src/game/chart';
import { DIFFICULTIES } from '../src/game/difficulty';
import { SongWriter, STYLES, type Section, type StyleId } from '../src/music/song';

const SEEDS = [1, 2024, 987654];
const IDS = Object.keys(STYLES) as StyleId[];
const ALL_STYLES = 120; // enough sections to hear every style once (13 songs, 9 sections at most)
const chart = (seed: number, d: (typeof DIFFICULTIES)[number], sections = ALL_STYLES) => {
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

// The sections of the first songs, one list for each song
const songs = (seed: number, count: number): Section[][] => {
  const writer = new SongWriter(seed);
  const out: Section[][] = [];
  for (let i = 0; ; i++) {
    const s = writer.section(i);
    if (s.song === count) return out;
    (out[s.song] ??= []).push(s);
  }
};
const chordsOf = (list: Section[], kind: string) => list.find((s) => s.kind === kind)!.harmony.slice(0, 4).map((b) => b.chord).join('');
const hookOf = (list: Section[]) => list.find((s) => s.kind === 'chorus')!.events.filter((e) => e.part === 'lead' && e.step < 64).map((e) => e.step).join(' ');

test('there are 13 styles, and each has complete, well-formed parts', () => {
  expect(IDS.length).toBe(13);
  expect(new Set(IDS.map((id) => STYLES[id].name)).size).toBe(13);
  for (const id of IDS) {
    const s = STYLES[id];
    expect(s.verse.length).toBeGreaterThanOrEqual(2);
    expect(s.chorus.length).toBeGreaterThanOrEqual(2);
    for (const g of [...s.verse, ...s.chorus]) for (const line of Object.values(g)) expect(line.length, `${id} ${line}`).toBe(16);
    for (const line of [...s.hooks, ...s.tunes]) expect(line.length, `${id} ${line}`).toBe(16);
    for (const line of s.fills) expect(line.length, `${id} ${line}`).toBe(8);
    for (const line of [...s.verseChords, ...s.chorusChords, s.buildChords]) expect(line).toMatch(/^[0-6]{4}$/);
    expect(s.verseChords.filter((c) => s.chorusChords.includes(c))).toEqual([]);
  }
});

test('every style plays once before any returns, and never twice in a row', () => {
  for (const seed of [...SEEDS, 5, 77, 31337]) {
    const styles = songs(seed, 13 * 5).map((list) => list[0].style);
    for (let bag = 0; bag < 5; bag++) expect(new Set(styles.slice(bag * 13, bag * 13 + 13)).size).toBe(13);
    styles.forEach((style, i) => expect(style).not.toBe(styles[i - 1]));
  }
});

test('songs next to each other differ in title, chords and hook, but flow in speed and key', () => {
  for (const seed of SEEDS) {
    const list = songs(seed, 13 * 4);
    list.slice(1).forEach((now, i) => {
      const before = list[i];
      expect(now[0].title).not.toBe(before[0].title);
      const old = [chordsOf(before, 'verse'), chordsOf(before, 'chorus')];
      expect(old).not.toContain(chordsOf(now, 'verse'));
      expect(old).not.toContain(chordsOf(now, 'chorus'));
      expect(hookOf(now)).not.toBe(hookOf(before));
      // The goodbye takes half of the speed change, and its last bar is already in the new key
      const goodbye = before.at(-1)!;
      expect(Math.abs(now[0].bpm - goodbye.bpm)).toBeLessThanOrEqual(15);
      expect(Math.abs(goodbye.bpm - before[0].bpm)).toBeLessThanOrEqual(15);
      expect(goodbye.harmony.at(-1)!.key).toBe(now[0].harmony[0].key);
    });
  }
});

test('every song tells a whole story, with a climax near the end', () => {
  const heard = new Map<StyleId, Set<string>>(IDS.map((id) => [id, new Set()]));
  for (const seed of SEEDS) for (const list of songs(seed, 13 * 4)) {
    const kinds = list.map((s) => s.kind);
    kinds.forEach((k) => heard.get(list[0].style)!.add(k));
    expect(kinds[0]).toBe('intro');
    expect(kinds.slice(-3)).toEqual(['build', 'climax', 'break']);
    expect(kinds).toContain('verse');
    expect(kinds).toContain('chorus');
    expect(list.reduce((sum, s) => sum + s.bars, 0)).toBe(48);
    const [chorus, climax] = ['chorus', 'climax'].map((k) => list.find((s) => s.kind === k)!);
    // Same hook, but louder, with a second voice and one more crash
    const top = (s: Section) => Math.max(...s.events.filter((e) => e.part === 'lead').map((e) => e.vel));
    const crashes = (s: Section) => s.events.filter((e) => e.part === 'crash').length;
    expect(top(climax)).toBeGreaterThan(top(chorus));
    expect(crashes(climax)).toBeGreaterThan(crashes(chorus));
    expect(climax.events.some((e) => e.part === 'counter')).toBe(true);
  }
  for (const id of IDS) expect([...heard.get(id)!].sort(), id).toEqual(['break', 'breakdown', 'build', 'chorus', 'climax', 'intro', 'verse']);
});

test('tunes stay in the key, land on the chord, and stay easy on the ears', () => {
  for (const seed of SEEDS) for (const s of songs(seed, 26).flat()) for (const e of s.events) {
    if (!['lead', 'bell', 'counter', 'bass', 'stab', 'pad', 'arp'].includes(e.part)) continue;
    const { key, scale, chord } = s.harmony[Math.floor(e.step / 16)];
    const tone = (((e.pitch - key) % 12) + 12) % 12;
    expect(scale, `${s.style} ${s.kind} ${e.part}`).toContain(tone);
    if (e.part !== 'lead') continue;
    expect(e.pitch).toBeGreaterThanOrEqual(53);
    expect(e.pitch).toBeLessThanOrEqual(90);
    if (e.step % 4 === 0) expect([0, 2, 4].map((d) => scale[(chord + d) % 7])).toContain(tone);
  }
});

test('playing for many hours does not fill up memory', () => {
  const song = new SongWriter(9);
  const size = () => JSON.stringify(song).length;
  let early = 0, late = 0;
  for (let i = 0; i < 4000; i++) {
    song.section(i + 2);
    song.forgetBefore(i);
    if (i < 200) early = Math.max(early, size());
    if (i >= 3900) late = Math.max(late, size());
  }
  expect(late).toBeLessThan(early * 1.3);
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
    if (s.kind !== 'chorus' && s.kind !== 'climax') continue;
    const lead = s.events.filter((e) => e.part === 'lead');
    const half = lead.filter((e) => e.step < 64).map((e) => [e.step, e.pitch]);
    expect(lead.filter((e) => e.step >= 64).map((e) => [e.step - 64, e.pitch])).toEqual(half);
  }
});

test.each(DIFFICULTIES)('%s: every note sits on a sound you can hear', (d) => {
  for (const seed of SEEDS) {
    const { notes, song } = chart(seed, d);
    const heard = new Set<number>(), styles = new Set<StyleId>();
    for (let i = 0; i < ALL_STYLES; i++) {
      const s = song.section(i);
      styles.add(s.style);
      expect(notes.filter((n) => n.time >= s.start && n.time < s.end).length, `${s.style} ${s.kind}`).toBeGreaterThan(2);
      for (const e of s.events) if (e.part !== 'pad' && e.part !== 'riser' && e.vel >= 0.25) heard.add(e.time);
    }
    expect(styles.size).toBe(13);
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

test('the same seed gives the same notes to play', () => {
  for (const d of DIFFICULTIES) {
    expect(chart(11, d).notes).toEqual(chart(11, d).notes);
    expect(chart(11, d, 9).notes).not.toEqual(chart(12, d, 9).notes);
  }
});

test('no style is much busier or emptier than its difficulty promises', () => {
  for (const d of DIFFICULTIES) {
    const count = new Map(IDS.map((id) => [id, { notes: 0, time: 0 }]));
    for (const seed of SEEDS) {
      const song = new SongWriter(seed), writer = new ChartWriter(d, seed);
      for (let i = 0; i < 350; i++) {
        const s = song.section(i), c = count.get(s.style)!;
        c.notes += writer.write(s).length;
        c.time += s.end - s.start;
      }
    }
    const all = [...count.values()];
    const average = all.reduce((sum, c) => sum + c.notes, 0) / all.reduce((sum, c) => sum + c.time, 0);
    for (const [id, c] of count) {
      const share = c.notes / c.time / average;
      expect(share, `${d} ${id}`).toBeLessThan(1.35);
      expect(share, `${d} ${id}`).toBeGreaterThan(0.6); // slow songs may be calmer
    }
  }
});
