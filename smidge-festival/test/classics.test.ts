import { expect, test } from 'vitest';
import { ChartWriter } from '../src/game/chart';
import { DIFFICULTIES } from '../src/game/difficulty';
import { openClassic, readTune } from '../src/music/classics';
import { FAMOUS } from '../src/music/famous';
import type { Section } from '../src/music/song';
import type { SongInfo } from '../src/music/songs';
import { openSong } from '../src/music/source';
import { TUNES } from '../src/music/tunes';

const CLASSICS = FAMOUS.filter((s) => s.kind === 'classic');
const whole = (info: SongInfo) => {
  const song = openSong(info.seed, { song: info });
  const list: Section[] = [];
  for (let i = 0; song.section(i).events.length; i++) list.push(song.section(i));
  return { song, list };
};
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const melody = (s: Section, count: number, part = 'lead') => s.events.filter((e) => e.part === part).slice(0, count)
  .map((e) => `${NAMES[e.pitch % 12]}${Math.floor(e.pitch / 12) - 1}@${e.step}`).join(' ');

test('all seven classics are in the list and have a tune', () => {
  expect(CLASSICS.map((s) => s.id).sort()).toEqual(Object.keys(TUNES).sort());
  for (const s of CLASSICS) expect(s.artist).toBeTruthy();
  expect(() => openClassic({ ...CLASSICS[0], id: 'nothing' })).toThrow();
});

test('the text of a tune is read the right way', () => {
  expect(readTune('C4 - . Bb3 | - D#5')).toEqual([{ step: 0, len: 8, pitch: 60 }, { step: 12, len: 12, pitch: 58 }, { step: 24, len: 8, pitch: 75 }]);
});

test('every bar is written completely', () => {
  for (const [id, { parts }] of Object.entries(TUNES)) parts.forEach((part, i) => {
    const where = `${id}, part ${i + 1}`;
    for (const text of [part.chords, part.lead, part.bell, part.counter, part.run]) for (const bar of text?.split('|') ?? []) {
      expect([1, 2, 4, 8, 16], `${where}: ${bar}`).toContain(bar.trim().split(/\s+/).length);
    }
    for (const text of [part.lead, part.bell, part.counter, part.run]) if (text) expect(text.split('|').length, where).toBe(part.bars);
    expect(part.bars % part.chords.split('|').length, where).toBe(0);
    for (const picture of [part.bass, part.stab, part.arp, ...Object.values(part.beat ?? {})]) if (picture) {
      expect(picture.length % 16, `${where}: ${picture}`).toBe(0);
      expect((part.bars * 16) % picture.length, `${where}: ${picture}`).toBe(0);
    }
    if (part.fill) expect(part.fill.length, where).toBe(8);
  });
});

test('the tunes begin the way everybody knows them', () => {
  const parts = (id: string) => whole(CLASSICS.find((s) => s.id === id)!).list;
  const king = parts('mountain-king'), elise = parts('fur-elise'), march = parts('turkish-march'), can = parts('can-can'), canon = parts('canon-overdrive'), tell = parts('william-tell'), fifth = parts('fifth-symphony');
  expect(melody(king[0], 13, 'bell')).toBe('B4@0 C#5@2 D5@4 E5@6 F#5@8 D5@10 F#5@12 F5@16 C#5@18 F5@20 E5@24 C5@26 E5@28');
  expect(melody(elise[0], 17, 'bell')).toBe('E5@0 D#5@2 E5@4 D#5@6 E5@8 B4@10 D5@12 C5@14 A4@16 C4@26 E4@28 A4@30 B4@32 E4@42 G#4@44 B4@46 C5@48');
  // The turn B A G# A is the end of the intro, and lands on the first beat of the next part
  expect(march[0].events.filter((e) => e.part === 'bell').slice(-4).map((e) => e.pitch)).toEqual([71, 69, 68, 69]);
  expect(melody(march[1], 10)).toBe('C5@0 D5@4 C5@5 B4@6 C5@7 E5@8 F5@12 E5@13 D#5@14 E5@15');
  expect(melody(march[3], 7)).toBe('C#6@0 A5@4 B5@6 C#6@8 B5@10 A5@12 G#5@14'); // the parade
  expect(melody(can[4], 13)).toBe('G4@0 A4@8 C5@10 B4@12 A4@14 D5@16 D5@20 D5@24 E5@26 B4@28 C5@30 A4@32 A4@36');
  expect(melody(tell[1], 8)).toBe('B4@0 B4@2 B4@3 B4@4 B4@6 B4@7 E5@8 F#5@10');
  expect(melody(fifth[1], 8)).toBe('G4@2 G4@4 G4@6 D#4@8 G#4@10 G#4@12 G#4@14 G4@16');
  expect(melody(canon[1], 8)).toBe('F#5@0 E5@8 D5@16 C#5@24 B4@32 A4@40 B4@48 C#5@56');
  // D A B F# G D G A, all the way through
  for (const s of canon.slice(0, -1)) for (let bar = 0; bar < s.bars; bar++) for (const half of [0, 8]) {
    const bass = s.events.find((e) => e.part === 'bass' && e.step === bar * 16 + half)!;
    expect(NAMES[bass.pitch % 12]).toBe(['D', 'A', 'B', 'F#', 'G', 'D', 'G', 'A'][(bar % 4) * 2 + half / 8]);
  }
});

test.each(CLASSICS)('$title: right length, no gaps, and a real ending', (info) => {
  const { song, list } = whole(info);
  expect(song.endsAt).toBeGreaterThanOrEqual(120);
  expect(song.endsAt).toBeLessThanOrEqual(150);
  expect(info.seconds).toBeCloseTo(song.endsAt, 5);
  expect(list[0].bpm).toBe(info.bpm);
  let end = 0;
  list.forEach((s, i) => {
    expect([s.index, s.song, s.title, s.style]).toEqual([i, 0, info.title, info.style]);
    expect(s.start).toBe(end);
    expect(s.end - s.start).toBeCloseTo(s.bars * 16 * s.step, 9);
    expect(s.step).toBeCloseTo(15 / s.bpm, 12);
    expect(s.harmony.length).toBe(s.bars);
    s.events.forEach((e, k) => {
      if (k) expect(e.step).toBeGreaterThanOrEqual(s.events[k - 1].step);
      expect(Number.isInteger(e.step)).toBe(true);
      expect(e.time).toBeCloseTo(s.start + e.step * s.step, 9);
      expect(e.time + e.dur).toBeLessThanOrEqual(s.end + 1e-6 + (e.part === 'crash' ? 9 : 0));
      expect(e.dur).toBeGreaterThan(0);
      expect(e.vel).toBeGreaterThan(0);
      if (['lead', 'bell', 'counter', 'arp', 'stab', 'pad', 'bass'].includes(e.part)) { expect(e.pitch).toBeGreaterThan(20); expect(e.pitch).toBeLessThan(100); }
    });
    end = s.end;
  });
  expect(end).toBe(song.endsAt);

  const kinds = list.map((s) => s.kind);
  expect(kinds[0]).toBe('intro');
  expect(kinds).toContain('chorus');
  expect(kinds.some((k) => k === 'break' || k === 'breakdown')).toBe(true);
  expect(kinds.slice(-2)).toEqual(['climax', 'outro']);
  // The last chord rings for a moment
  const last = list.at(-1)!;
  expect(last.end - last.start).toBeGreaterThanOrEqual(2.6);
  expect(last.events.every((e) => e.step === 0)).toBe(true);
  expect(last.events.filter((e) => e.fade).length).toBeGreaterThan(5);

  // After that: nothing, for as long as the game looks ahead
  for (let i = list.length; i < list.length + 20; i++) {
    const s = song.section(i);
    expect([s.index, s.kind, s.events.length, s.start]).toEqual([i, 'outro', 0, end]);
    expect(s.end).toBeGreaterThan(s.start);
    end = s.end;
  }
});

test.each(CLASSICS)('$title: there is always something to hear', (info) => {
  const { song, list } = whole(info);
  // Drums and basses of the next beat must not be further away than one bar
  const times = list.flatMap((s) => s.events.map((e) => e.time));
  times.forEach((t, i) => { if (i) expect(t - times[i - 1]).toBeLessThan(1.3); });
  expect(times[0]).toBe(0);
  expect(song.endsAt - times.at(-1)!).toBeLessThan(5);
});

test.each(CLASSICS)('$title: the same every time, also after forgetting old parts', (info) => {
  const a = whole(info), b = openSong(info.seed, { song: info });
  a.list.forEach((s, i) => { expect(b.section(i)).toEqual(s); b.forgetBefore(i - 1); });
});

test.each(CLASSICS)('$title: can be played on every level, up to the last chord', (info) => {
  const { song, list } = whole(info);
  const counts = DIFFICULTIES.map((d) => {
    const writer = new ChartWriter(d, info.seed);
    const notes = list.map((s) => writer.write(s));
    for (const part of notes) expect(part.length, d).toBeGreaterThan(0);
    expect(notes.at(-1)!.some((n) => Math.abs(n.time - list.at(-1)!.start) < 1e-9), d).toBe(true);
    const all = notes.flat();
    expect(new Set(all.map((n) => n.lane)).size).toBe(4);
    for (const n of all) { expect(n.time).toBeGreaterThanOrEqual(0); expect(n.time + n.dur).toBeLessThanOrEqual(song.endsAt + 1e-6); }
    expect(writer.write(song.section(list.length))).toEqual([]);
    return all.length;
  });
  for (let i = 1; i < counts.length; i++) expect(counts[i], DIFFICULTIES[i]).toBeGreaterThan(counts[i - 1]);
});
