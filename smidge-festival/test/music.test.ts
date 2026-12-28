import { expect, test } from 'vitest';
import { SongWriter, STYLES, type Section, type StyleId } from '../src/music/song';

const SEEDS = [1, 2024, 987654];
const IDS = Object.keys(STYLES) as StyleId[];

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

test('there are 19 styles, and each has complete, well-formed parts', () => {
  expect(IDS.length).toBe(19);
  expect(new Set(IDS.map((id) => STYLES[id].name)).size).toBe(19);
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
    const all = IDS.length, styles = songs(seed, all * 5).map((list) => list[0].style);
    for (let bag = 0; bag < 5; bag++) expect(new Set(styles.slice(bag * all, (bag + 1) * all)).size).toBe(all);
    styles.forEach((style, i) => expect(style).not.toBe(styles[i - 1]));
  }
});

test('songs next to each other differ in title, chords and hook, but flow in speed and key', () => {
  for (const seed of SEEDS) {
    const list = songs(seed, IDS.length * 4);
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
  for (const seed of SEEDS) for (const list of songs(seed, IDS.length * 4)) {
    const kinds = list.map((s) => s.kind);
    kinds.forEach((k) => heard.get(list[0].style)!.add(k));
    expect(kinds[0]).toBe('intro');
    expect(kinds.slice(-3)).toEqual(['build', 'climax', 'break']);
    expect(kinds).toContain('verse');
    expect(kinds).toContain('chorus');
    expect(list.reduce((sum, s) => sum + s.bars, 0)).toBeGreaterThanOrEqual(48); // fast songs have more, so they last as long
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
  for (const seed of SEEDS) for (const s of songs(seed, IDS.length * 2).flat()) for (const e of s.events) {
    if (!['lead', 'bell', 'counter', 'bass', 'stab', 'pad', 'arp'].includes(e.part)) continue;
    const { key, scale, chord } = s.harmony[Math.floor(e.step / 16)];
    const tone = (((e.pitch - key) % 12) + 12) % 12;
    expect(scale, `${s.style} ${s.kind} ${e.part}`).toContain(tone);
    if (e.part !== 'lead') continue;
    expect(e.pitch).toBeGreaterThanOrEqual(53);
    expect(e.pitch).toBeLessThanOrEqual(90);
    if (e.step % 4 === 0) expect([0, 2, 4].map((d) => scale[(chord + d) % 7])).toContain(tone);
  }
}, 30000); // slow when the computer is busy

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

test('every section has a tune or a beat, and choruses begin with the same hook', () => {
  for (const list of songs(7, 12)) {
    let hook: number[][] | null = null;
    for (const s of list) {
      expect(s.events.length).toBeGreaterThan(20);
      if (s.kind !== 'chorus' && s.kind !== 'climax') continue;
      const lead = s.events.filter((e) => e.part === 'lead');
      const half = (from: number) => lead.filter((e) => e.step >= from && e.step < from + 64).map((e) => [e.step - from, e.pitch - s.harmony[0].key]);
      // The first chorus and the climax play the hook twice. Choruses in between may climb higher the second time
      if (!hook || s.kind === 'climax') expect(half(64)).toEqual(half(0));
      expect(half(0)).toEqual(hook ??= half(0));
    }
  }
});
