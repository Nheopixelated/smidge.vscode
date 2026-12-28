// The songs of Song Select, and how long songs last everywhere.
import { expect, test } from 'vitest';
import { ChartWriter, type Note } from '../src/game/chart';
import { DIFFICULTIES } from '../src/game/difficulty';
import { SongWriter, STYLES, type Plan, type Section } from '../src/music/song';
import { SONGS, findSong, vibeOf, type SongInfo } from '../src/music/songs';

const OURS = SONGS.filter((s) => !s.kind); // written by the game. Classics and recordings have their own tests
const MIXED: Plan = {}; // Endless without any choices
const PLANS: Plan[] = [MIXED, { vibe: 'groovy' }, { vibe: 'wild' }, { climb: true }, { climb: true, vibe: 'groovy' }, { climb: true, vibe: 'wild' }];
const tone = (s: Section, pitch: number) => (((pitch - s.harmony[0].key) % 12) + 12) % 12;

// Every section up to the end of a picked song
const whole = (info: SongInfo) => {
  const song = new SongWriter(info.seed, { song: info });
  const list: Section[] = [];
  for (let i = 0; song.section(i).start < song.endsAt; i++) list.push(song.section(i));
  return { song, list };
};
// The first songs of Endless, one list of sections for each
const endless = (seed: number, plan: Plan, count: number) => {
  const song = new SongWriter(seed, plan);
  const out: Section[][] = [];
  for (let i = 0; ; i++) {
    const s = song.section(i);
    if (s.song === count) return out;
    (out[s.song] ??= []).push(s);
  }
};

test('there are 39 songs of our own, each with its own id and title', () => {
  expect(OURS.length).toBe(39);
  expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length);
  expect(new Set(SONGS.map((s) => s.title.toLowerCase())).size).toBe(SONGS.length);
  expect(new Set(OURS.map((s) => s.seed)).size).toBe(OURS.length);
  for (const s of SONGS) {
    expect(s.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(STYLES[s.style], s.id).toBeDefined();
    expect(findSong(s.id)).toBe(s);
  }
  expect(new Set(OURS.map((s) => s.style)).size).toBe(Object.keys(STYLES).length); // every style has a song
  expect(OURS.filter((s) => vibeOf(s.bpm) === 'wild').length).toBeGreaterThanOrEqual(10);
  expect(OURS.filter((s) => vibeOf(s.bpm) === 'groovy').length).toBeGreaterThanOrEqual(8);
  expect(Math.min(...SONGS.map((s) => s.bpm))).toBeGreaterThanOrEqual(115); // no lobby music
  expect(OURS.filter((s) => s.style === 'blocks' && s.bpm >= 150).length).toBeGreaterThanOrEqual(2);
  for (const s of OURS.filter((s) => s.style !== 'blocks')) {
    const [low, high] = STYLES[s.style].bpm;
    expect(s.bpm, s.id).toBeGreaterThanOrEqual(low);
    expect(s.bpm, s.id).toBeLessThanOrEqual(high);
  }
});

test.each(OURS)('$title: right length, exact speed, and a story that develops', (info) => {
  const { song, list } = whole(info);
  expect(song.endsAt).toBeGreaterThanOrEqual(120);
  expect(song.endsAt).toBeLessThanOrEqual(150);
  expect(info.seconds).toBeCloseTo(song.endsAt, 6);
  let end = 0;
  for (const s of list) {
    expect(s.start).toBe(end);
    expect([s.bpm, s.style, s.title, s.song]).toEqual([info.bpm, info.style, info.title, 0]);
    end = s.end;
  }
  expect(end).toBe(song.endsAt);
  expect(list.slice(0, -1).reduce((sum, s) => sum + s.bars, 0) % 4).toBe(0); // whole phrases
  const of = (kind: string) => list.filter((s) => s.kind === kind);
  expect(of('chorus').length).toBeGreaterThan(0); // previews start there
  const tune = (s: Section) => s.events.filter((e) => e.part === 'lead').map((e) => `${e.step}:${e.pitch}`).join(' ');
  const verses = of('verse');
  expect(verses.length).toBeGreaterThan(1);
  expect(tune(verses[1])).not.toBe(tune(verses[0]));
  expect(of('break').some((s) => s.bars === 8), 'a bridge').toBe(true);
  const loud = (s: Section) => s.events.reduce((sum, e) => sum + e.vel, 0) / s.bars;
  expect(loud(of('climax').at(-1)!)).toBeGreaterThan(loud(of('chorus')[0]));
});

test.each(OURS)('$title: ends on the home chord, rings, and stays silent', (info) => {
  const { song, list } = whole(info);
  const last = list.at(-1)!;
  expect(last.kind).toBe('outro');
  expect(list.filter((s) => s.kind === 'outro').length).toBe(1);
  expect(last.end - last.start).toBeGreaterThanOrEqual(2.5);
  expect(last.events.every((e) => e.step === 0)).toBe(true); // one last chord, nothing after it
  const { scale } = last.harmony[0];
  for (const e of last.events) if (e.pitch) expect([scale[0], scale[2], scale[4]].concat(STYLES[info.style].rich ? [scale[6], scale[1]] : [])).toContain(tone(last, e.pitch));
  for (const e of last.events) if (e.part === 'lead') expect(tone(last, e.pitch)).toBe(0); // the tune comes home
  let end = song.endsAt;
  for (let i = list.length; i < list.length + 8; i++) {
    const s = song.section(i);
    expect([s.kind, s.events.length, s.start, s.bars === s.harmony.length]).toEqual(['outro', 0, end, true]);
    expect(s.end).toBeGreaterThan(s.start);
    end = s.end;
  }
});

test('the same song always has the same music and notes', () => {
  const play = (info: SongInfo) => {
    const { list } = whole(info);
    return { list, charts: DIFFICULTIES.map((d) => { const c = new ChartWriter(d, info.seed); return list.map((s) => c.write(s)); }) };
  };
  for (const info of OURS) expect(play(info)).toEqual(play(info));
});

test.each(DIFFICULTIES)('%s: every song ends with a note on the last chord, and nothing after it', (d) => {
  for (const info of OURS) {
    const { song, list } = whole(info);
    const writer = new ChartWriter(d, info.seed);
    const notes: Note[] = [];
    for (let i = 0; i < list.length + 4; i++) notes.push(...writer.write(song.section(i)));
    expect(notes.at(-1)!.time, info.id).toBe(list.at(-1)!.start);
    expect(Math.max(...notes.map((n) => n.time + n.dur)), info.id).toBeLessThan(song.endsAt - 1);
  }
});

test('no Endless song is shorter than 1:30, no style repeats at once, and the speed never jumps by more than 15 BPM', { timeout: 60_000 }, () => {
  for (const plan of PLANS) {
    let shortest = Infinity, jump = 0;
    for (let seed = 1; seed <= 25; seed++) {
      let last: Section | null = null;
      for (const list of endless(seed, plan, 40)) {
        shortest = Math.min(shortest, list.at(-1)!.end - list[0].start);
        if (last) expect(list[0].style).not.toBe(last.style);
        for (const s of list) {
          if (last) jump = Math.max(jump, Math.abs(s.bpm - last.bpm));
          last = s;
        }
      }
    }
    expect(shortest, JSON.stringify(plan)).toBeGreaterThanOrEqual(95);
    expect(jump, JSON.stringify(plan)).toBeLessThanOrEqual(15);
  }
});

test('long songs bring something new instead of repeating a section', () => {
  const long = PLANS.flatMap((plan) => endless(5, plan, 30)).filter((list) => list.reduce((sum, s) => sum + s.bars, 0) > 48);
  for (const list of [...long, ...OURS.map((info) => whole(info).list)]) {
    const same = list.map((s) => s.kind + s.events.map((e) => `${e.part}${e.step}:${e.pitch}`).join(' '));
    expect(new Set(same).size, list[0].title).toBe(same.length);
  }
});

test('a vibe only plays styles that fit it, each once before any returns', () => {
  for (const vibe of ['groovy', 'wild'] as const) {
    const fits = (Object.keys(STYLES) as (keyof typeof STYLES)[]).filter((id) => vibeOf((STYLES[id].bpm[0] + STYLES[id].bpm[1]) / 2) === vibe).sort();
    expect(fits.length).toBeGreaterThan(3);
    for (let seed = 1; seed <= 20; seed++) {
      const styles = endless(seed, { vibe }, fits.length * 3).map((list) => list[0].style);
      for (let i = 0; i < 3; i++) expect(styles.slice(i * fits.length, (i + 1) * fits.length).sort()).toEqual(fits);
    }
  }
});

test('Speed climb: every song is faster than the last until the top, then stays there', () => {
  for (const [plan, first, top] of [[PLANS[3], 114, 200], [PLANS[4], 114, 136], [PLANS[5], 158, 200]] as const) {
    const speeds = endless(3, plan, 30).map((list) => list[0].bpm);
    expect(speeds[0]).toBe(first);
    expect(speeds.at(-1)).toBe(top);
    speeds.slice(1).forEach((bpm, i) => (speeds[i] < top ? expect(bpm).toBeGreaterThanOrEqual(Math.min(top, speeds[i] + 4)) : expect(bpm).toBe(top)));
  }
});
