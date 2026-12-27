// The notes you play: they follow the music, fit your fingers, and feel like their level at every speed.
import { expect, test, vi } from 'vitest';
import { ChartWriter, type Note } from '../src/game/chart';
import { DIFFICULTIES, RULES, type Difficulty } from '../src/game/difficulty';
import { Judge } from '../src/game/judge';
import { SongWriter, STYLES, type Section, type SongEvent, type StyleId } from '../src/music/song';
import { SONGS, type SongInfo } from '../src/music/songs';
import { openSong } from '../src/music/source';

vi.setConfig({ testTimeout: 60_000 }); // every song on every level is a lot of notes for a busy computer

const SEEDS = [1, 2024, 987654];
const IDS = Object.keys(STYLES) as StyleId[];
const ALL_STYLES = 280; // enough sections to hear every style once

interface Played { name: string; sections: Section[]; notes: Note[]; length: number }
const play = (name: string, sections: Section[], d: Difficulty, seed: number): Played => {
  const writer = new ChartWriter(d, seed);
  return { name, sections, notes: sections.flatMap((s) => writer.write(s)), length: sections.at(-1)!.end - sections[0].start };
};
const endless = (seed: number, d: Difficulty, count = ALL_STYLES) => {
  const song = new SongWriter(seed);
  return play(`seed ${seed}`, Array.from({ length: count }, (_, i) => song.section(i)), d, seed);
};
// A picked song, with a few of the silent sections that follow it
const picked = (info: SongInfo, d: Difficulty) => {
  const song = openSong(info.seed, { song: info });
  const sections: Section[] = [];
  for (let i = 0, silent = 0; silent < 3; i++) {
    sections.push(song.section(i));
    if (sections[i].start >= song.endsAt - 1e-6) silent++;
  }
  return { ...play(info.id, sections, d, info.seed), length: song.endsAt };
};
// Written once for each level, because several tests look at the same notes
const written = new Map<Difficulty, Played[]>();
const everything = (d: Difficulty): Played[] => {
  if (!written.has(d)) written.set(d, [...SEEDS.map((seed) => endless(seed, d)), ...SONGS.map((info) => picked(info, d))]);
  return written.get(d)!;
};
// All of Song Select, and only the songs written by the game itself
const allSongs = (d: Difficulty) => SONGS.map((info, i) => ({ info, ...everything(d)[SEEDS.length + i] }));
const ourSongs = (d: Difficulty) => allSongs(d).filter((c) => !c.info.kind);
// The moments with a note. A double is one moment
const moments = (notes: Note[]) => [...new Set(notes.map((n) => n.time))];

test.each(DIFFICULTIES)('%s: every note sits on a sound you can hear', (d) => {
  for (const { name, sections, notes } of everything(d)) {
    const heard = new Set<number>(), empty: string[] = [];
    let at = 0;
    for (const s of sections) {
      for (const e of s.events) if (e.part !== 'pad' && e.part !== 'riser' && e.vel >= 0.25) heard.add(e.time);
      const from = at;
      while (at < notes.length && notes[at].time < s.end) at++;
      if (s.kind !== 'outro' && at - from < 3 && !SONGS.some((x) => x.id === name && x.kind)) empty.push(`${s.style} ${s.kind}`);
    }
    expect(notes.filter((n) => !heard.has(n.time)), name).toEqual([]);
    expect(empty, name).toEqual([]); // every part of our own songs has something to play
  }
  for (const { sections } of everything(d).slice(0, SEEDS.length)) expect(new Set(sections.map((s) => s.style)).size).toBe(IDS.length);
});

test.each(DIFFICULTIES)('%s: always possible to play', (d) => {
  for (const { name, notes } of everything(d)) {
    // Collected in a list, because asking expect() about every single note is slow
    const wrong: string[] = [];
    const rule = (ok: boolean, what: string, n: Note) => { if (!ok) wrong.push(`${name}: ${what} at ${n.time}`); };
    const busy = [-1, -1, -1, -1], hit = [-1, -1, -1, -1], quick = [0, 0, 0, 0];
    let last = -1;
    for (const n of notes) {
      rule([0, 1, 2, 3].includes(n.lane), 'no such lane', n);
      rule(n.time >= last, 'not in order', n);
      rule(n.time - busy[n.lane] > 0.1, 'on top of a note or hold', n);
      quick[n.lane] = n.time - hit[n.lane] < 0.199 ? quick[n.lane] + 1 : 1;
      rule(quick[n.lane] <= 3, 'one finger hammering', n);
      hit[n.lane] = n.time;
      busy[n.lane] = n.time + n.dur;
      last = n.time;
      rule(busy.filter((b) => b >= n.time).length <= 3, 'more than three fingers', n);
    }
    for (const group of Map.groupBy(notes, (n) => n.time).values()) rule(group.length <= 2, 'more than a double', group[0]);
    expect(wrong).toEqual([]);
    // Very fast streams are short, and the slower levels have none
    const times = moments(notes);
    let run = 1, longest = 1;
    times.slice(1).forEach((t, i) => { run = t - times[i] < 0.09 ? run + 1 : 1; longest = Math.max(longest, run); });
    expect(longest, name).toBeLessThanOrEqual(d === 'expert' ? 14 : 1);
    const gap = { easy: 0.41, normal: 0.19, hard: 0.1, expert: 0.07 }[d];
    expect(Math.min(...times.slice(1).map((t, i) => t - times[i])), name).toBeGreaterThan(gap);
  }
});

test('difficulties get steadily busier and each has its own notes', () => {
  for (const [k] of SEEDS.entries()) {
    const charts = DIFFICULTIES.map((d) => everything(d)[k]);
    const rate = charts.map((c) => c.notes.length / c.length);
    const doubles = charts.map((c) => (c.notes.length - moments(c.notes).length) / c.notes.length);
    for (let i = 1; i < 4; i++) {
      expect(rate[i]).toBeGreaterThan(rate[i - 1] * 1.25);
      expect(doubles[i]).toBeGreaterThan(doubles[i - 1]);
    }
    for (const c of charts) expect(c.notes.some((n) => n.dur > 0)).toBe(true);
    expect(new Set(charts.map((c) => c.notes.slice(0, 60).map((n) => n.lane).join(''))).size).toBe(4);
  }
  for (const [k, info] of SONGS.entries()) {
    const rate = DIFFICULTIES.map((d) => allSongs(d)[k].notes.length);
    for (let i = 1; i < 4; i++) expect(rate[i], `${info.id} ${DIFFICULTIES[i]}`).toBeGreaterThan(rate[i - 1] * (info.kind ? 1 : 1.1)); // old tunes have only so many notes
  }
});

test('the same seed gives the same notes to play', () => {
  for (const d of DIFFICULTIES) {
    expect(endless(11, d).notes).toEqual(endless(11, d).notes);
    expect(endless(11, d, 9).notes).not.toEqual(endless(12, d, 9).notes);
    for (const { info, notes } of allSongs(d)) expect(JSON.stringify(picked(info, d).notes) === JSON.stringify(notes), info.id).toBe(true);
  }
});

// Notes per second. The promise used to be compared with the average of all styles, but that average moves
// whenever a slow or fast style is added. So now each level has its own fixed number to compare with.
const USUAL: Record<Difficulty, number> = { easy: 1.35, normal: 2.7, hard: 4.2, expert: 6.2 };
const FAST: Record<Difficulty, number> = { easy: 1.7, normal: 3.5, hard: 5.5, expert: 8.5 }; // the most for 150 BPM and up
test.each(DIFFICULTIES)('%s: no style is much busier or emptier than its difficulty promises', (d) => {
  const count = new Map(IDS.map((id) => [id, { notes: 0, time: 0 }]));
  for (const seed of SEEDS) {
    const song = new SongWriter(seed), writer = new ChartWriter(d, seed);
    for (let i = 0; i < 600; i++) {
      const s = song.section(i), c = count.get(s.style)!;
      c.notes += writer.write(s).length;
      c.time += s.end - s.start;
    }
  }
  const check = (name: string, rate: number, bpm: number, least: number) => {
    expect(rate, name).toBeGreaterThan(USUAL[d] * least);
    expect(rate, name).toBeLessThan(bpm < 150 ? USUAL[d] * 1.35 : FAST[d]);
  };
  for (const [id, c] of count) check(id, c.notes / c.time, STYLES[id].bpm[0], 0.6); // slow songs may be calmer
  for (const c of ourSongs(d)) check(c.name, c.notes.length / c.length, c.info.bpm, 0.55); // one song may be a bit calmer than its style
});

test.each(DIFFICULTIES)('%s: the last chord always has its note, and nothing follows it', (d) => {
  for (const { info, sections, notes } of allSongs(d)) {
    const last = sections.find((s) => s.kind === 'outro')!;
    const chord = Math.min(...last.events.map((e) => e.time));
    const ending = notes.filter((n) => n.time >= last.start);
    if (info.kind === 'recording' && !last.events.length) { expect(ending, info.id).toEqual([]); continue; } // it fades out, so its last note comes earlier
    expect(ending.length, info.id).toBeGreaterThan(0);
    expect(new Set(ending.map((n) => n.time)), info.id).toEqual(new Set([chord]));
    // Your finger is free again before it comes
    if (d === 'easy' || d === 'normal') for (const n of notes) if (n.time < chord) expect(chord - n.time - n.dur, info.id).toBeGreaterThan(0.14);
  }
});

// Smidge Power should fill about equally quickly everywhere. Counted over a whole song, played perfectly
test.each(DIFFICULTIES)('%s: a perfect player fills the Smidge Power meter in a good half minute', (d) => {
  const times = ourSongs(d).map(({ notes, length }) => {
    let filled = 0;
    let judge = new Judge(RULES[d]);
    for (const n of notes) { // the meter never gets full, so nothing is lost
      if (judge.chargeAt(n.time) > 0.9) { filled += judge.chargeAt(n.time); judge = new Judge(RULES[d]); }
      judge.add([n]);
      judge.press(n.lane, n.time);
      if (n.dur) judge.release(n.lane, n.time + n.dur);
    }
    return length / (filled + judge.chargeAt(length));
  });
  const average = times.reduce((sum, t) => sum + t, 0) / times.length;
  expect(average).toBeGreaterThan(25);
  expect(average).toBeLessThan(36);
  expect(Math.min(...times)).toBeGreaterThan(20);
  expect(Math.max(...times)).toBeLessThan(48); // the slowest songs on Expert
});

// Classics and recordings may do things our own songs never do
const section = (index: number, start: number, step: number, bars: number, events: Partial<SongEvent>[], kind: Section['kind'] = 'verse'): Section => ({
  index, song: 0, title: '', style: 'boss', kind, bars, bpm: 15 / step, step, start, end: start + bars * 16 * step, harmony: [],
  events: events.map((e) => ({ part: 'lead', step: 0, dur: step, pitch: 60, vel: 1, ...e, time: start + e.step! * step }))
});

test('a long note just before the end does not swallow the last chord', () => {
  for (const d of DIFFICULTIES) for (const step of [0.075, 0.1, 0.15]) for (let at = 8; at < 16; at++) {
    const list = [section(0, 0, step, 1, [{ step: 0 }, { step: at, dur: (16 - at) * step }]), section(1, 16 * step, step, 1, [{ step: 0, dur: 2 }, { step: 4 }], 'outro')];
    const notes = play('', list, d, 1).notes.filter((n) => n.time >= list[1].start);
    expect(notes.length, `${d} ${step} ${at}`).toBeGreaterThan(0);
    for (const n of notes) expect(n.time).toBe(list[1].start);
  }
});

test('an endless run of the same fast note still gives your fingers a rest and other lanes', () => {
  for (const d of ['hard', 'expert'] as const) for (const step of [0.075, 0.095, 0.115]) {
    const run = Array.from({ length: 16 * 16 }, (_, i) => ({ step: i }));
    const { notes, length } = play('', [section(0, 0, step, 16, run)], d, 1);
    const times = moments(notes);
    expect(times.length / length).toBeLessThan(d === 'hard' ? 8 : 10.5);
    expect(new Set(notes.map((n) => n.lane)).size).toBeGreaterThan(2);
  }
});
