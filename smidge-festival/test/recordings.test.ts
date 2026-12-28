import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ChartWriter, type Note } from '../src/game/chart';
import { DIFFICULTIES } from '../src/game/difficulty';
import { FAMOUS } from '../src/music/famous';
import { openRecording } from '../src/music/recordings';
import { STYLES, type Section } from '../src/music/song';

const RECORDINGS = FAMOUS.filter((s) => s.kind === 'recording');
// Everything in the folder, as text: name -> what is inside
const FILES = Object.fromEntries(Object.entries(import.meta.glob<string>('../public/songs/*', { query: '?raw', import: 'default', eager: true })).map(([name, text]) => [name.split('/').at(-1)!, text]));
const song = (id: string) => RECORDINGS.find((s) => s.id === id)!;
const sectionsOf = (id: string): Section[] => {
  const source = openRecording(song(id)), out: Section[] = [];
  while (source.section(out.length).start < source.endsAt - 1e-6) out.push(source.section(out.length));
  return out;
};
const file = (id: string) => FILES[`${id}.js`];

test('there are two recordings, each with its credit, and the folder holds exactly their files', () => {
  expect(RECORDINGS.length).toBe(2);
  const licence = FILES['LICENSE.txt'];
  for (const s of RECORDINGS) {
    expect(s.id).toMatch(/^[a-z0-9-]+$/);
    expect(STYLES[s.style]).toBeDefined();
    expect(s.artist).toBe('Kevin MacLeod');
    expect(s.credit!.text).toBe(`"${s.title}" Kevin MacLeod (incompetech.com)`);
    expect(s.credit!.license).toContain('By Attribution 4.0 License');
    expect(s.credit!.url).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(s.credit!.changes).toBeTruthy();
    expect(licence.replace(/\r/g, '')).toContain(`${s.credit!.text}\nLicensed under Creative Commons: By Attribution 4.0 License\n${s.credit!.url}\nFile: ${s.id}.js\nChanges: ${s.credit!.changes}\n`);
  }
  expect(Object.keys(FILES).sort()).toEqual(['LICENSE.txt', ...RECORDINGS.map((s) => `${s.id}.js`)].sort());
});

describe.each(RECORDINGS.map((s) => s.id))('%s', (id) => {
  const info = song(id);

  test('the sound file registers itself and is as long as the map says', () => {
    const page: { __SONGS__?: Record<string, string> } = {};
    new Function('window', file(id))(page);
    expect(Object.keys(page.__SONGS__!)).toEqual([id]);
    const sound = atob(page.__SONGS__![id]); // one letter for each byte
    // It must be MP3: VS Code can't open newer kinds of sound like Opus, although every browser can
    expect(sound.startsWith('\xff\xfb')).toBe(true);
    expect(sound.slice(36, 40)).toBe('Info');
    expect(sound.slice(156, 165)).toBe('LAME3.100'); // without this name, browsers don't leave out the silence at the start
    expect(file(id).length).toBeLessThan(3.2e6);
    // The first piece says how many pieces follow, and how many samples of silence are at the start and the end
    const number = (at: number, size: number) => [...sound.slice(at, at + size)].reduce((sum, c) => sum * 256 + c.charCodeAt(0), 0);
    const pieces = number(44, 4), silence = number(177, 3);
    expect(sound.length).toBe((pieces + 1) * 384);
    const length = (pieces * 1152 - (silence >> 12) - (silence & 4095)) / 48000;
    const { endsAt } = openRecording(info);
    expect(Math.abs(length - endsAt)).toBeLessThan(0.002);
    expect(Math.abs(info.seconds - endsAt)).toBeLessThan(0.002);
    expect(endsAt).toBeGreaterThanOrEqual(120);
    expect(endsAt).toBeLessThan(160);
  });

  test('its sections follow each other without gaps, and every event is in order and inside', () => {
    const list = sectionsOf(id);
    expect(list[0].start).toBe(0);
    expect(list.at(-1)!.kind).toBe('outro');
    expect(list.filter((s) => s.kind === 'outro').length).toBe(1);
    expect(list.some((s) => s.kind === 'chorus')).toBe(true); // previews start there
    list.forEach((s, i) => {
      expect(s.index).toBe(i);
      if (i) expect(s.start).toBe(list[i - 1].end);
      expect(s.end - s.start).toBeCloseTo(s.bars * 16 * s.step, 9);
      expect(s.harmony.length).toBe(s.bars);
      for (const b of s.harmony) { expect(b.scale.length).toBe(7); expect(b.chord).toBeLessThan(7); expect(b.key).toBeLessThan(12); }
      let before = { step: 0, time: s.start };
      for (const e of s.events) {
        expect(e.step).toBeGreaterThanOrEqual(before.step);
        expect(e.time).toBeGreaterThanOrEqual(before.time);
        if (e.step > before.step) expect(e.time).toBeGreaterThan(before.time);
        expect(e.step).toBeLessThan(s.bars * 16);
        expect(e.time).toBeLessThan(s.end);
        expect(Math.abs(e.time - s.start - e.step * s.step)).toBeLessThan(s.step * 0.95); // on its own place, not on the next one
        expect(e.dur).toBeGreaterThan(0);
        expect(e.vel).toBeGreaterThan(0);
        expect(e.vel).toBeLessThanOrEqual(1);
        if (['lead', 'counter'].includes(e.part)) expect(e.pitch).toBeGreaterThanOrEqual(60);
        before = e;
      }
    });
    const last = list.flatMap((s) => s.events).at(-1)!;
    expect(last.part).toBe('lead');
    expect(info.seconds - last.time).toBeLessThan(6.5); // after the last hit the sound only dies away
    expect(info.seconds - last.time).toBeGreaterThan(2);
  });

  test('after the end there are only empty sections', () => {
    const source = openRecording(info), first = sectionsOf(id).length;
    source.forgetBefore(3);
    for (let i = first; i < first + 5; i++) {
      const s = source.section(i);
      expect(s.kind).toBe('outro');
      expect(s.events).toEqual([]);
      expect(s.index).toBe(i);
      expect(s.start).toBe(source.section(i - 1).end);
      expect(s.end).toBeGreaterThan(s.start);
    }
  });

  test('all four levels can be played, and each has more to do than the one before', () => {
    const list = sectionsOf(id);
    let fewer = 0;
    for (const level of DIFFICULTIES) {
      const writer = new ChartWriter(level, info.seed), notes: Note[] = [];
      for (const s of list) notes.push(...writer.write(s));
      expect(notes.length, level).toBeGreaterThan(fewer * 1.1);
      fewer = notes.length;
      expect(notes.length / info.seconds, level).toBeGreaterThan(0.6);
      expect(notes.length / info.seconds, level).toBeLessThan(9);
      const times = new Set(list.flatMap((s) => s.events.map((e) => e.time)));
      for (const n of notes) expect(times.has(n.time)).toBe(true);
      notes.slice(1).forEach((n, i) => expect(n.time - notes[i].time, `${level} pause at ${notes[i].time}`).toBeLessThan(6));
      const sound = list.flatMap((s) => s.events).at(-1)!;
      expect(notes.at(-1)!.time, level).toBe(sound.time);
    }
  });
});

test('an unknown recording is refused', () => {
  expect(() => openRecording({ ...song('monkeys-spinning-monkeys'), id: 'nope' })).toThrow('nope');
});

// A pretend page: scripts "load" when the test says so
describe('loading', () => {
  interface FakeScript { src: string; nonce?: string; onload?: () => void; onerror?: () => void; remove: () => void }
  let scripts: FakeScript[], page: Record<string, unknown> & { __SONGS__?: Record<string, string> }, nonce: string | undefined;
  let load: typeof import('../src/music/recordings').loadRecording;
  const decoded = vi.fn();
  const ctx = { decodeAudioData: async (data: ArrayBuffer) => { decoded(); return { text: new TextDecoder().decode(data) }; } } as unknown as BaseAudioContext;
  const arrive = async (script: FakeScript, text = 'sound') => {
    const id = script.src.match(/([^/]+)\.js$/)![1];
    (page.__SONGS__ ??= {})[id] = btoa(text);
    script.onload!();
    await Promise.resolve();
  };
  beforeEach(async () => {
    scripts = []; page = {}; nonce = undefined;
    decoded.mockClear();
    vi.stubGlobal('window', page);
    vi.stubGlobal('document', {
      createElement: () => ({ src: '', remove() {} }),
      querySelector: () => (nonce ? { nonce } : null),
      head: { append: (s: FakeScript) => scripts.push(s) }
    });
    vi.resetModules();
    load = (await import('../src/music/recordings')).loadRecording;
  });
  afterEach(() => vi.unstubAllGlobals());

  test('it loads once when asked twice, keeps the sound and frees the text', async () => {
    const both = Promise.all([load(ctx, 'monkeys-spinning-monkeys'), load(ctx, 'monkeys-spinning-monkeys')]);
    expect(scripts.map((s) => s.src)).toEqual(['./songs/monkeys-spinning-monkeys.js']);
    await arrive(scripts[0]);
    const [a, b] = await both;
    expect(a).toEqual({ text: 'sound' });
    expect(b).toBe(a);
    expect(page.__SONGS__).toEqual({});
    expect(await load(ctx, 'monkeys-spinning-monkeys')).toBe(a);
    expect(scripts.length).toBe(1);
    expect(decoded).toHaveBeenCalledTimes(1);
  });

  test('it uses the folder and the nonce of the page', async () => {
    page.__FESTIVAL_BASE__ = 'https://somewhere/festival/';
    nonce = 'secret';
    const work = load(ctx, 'pixelland');
    expect(scripts[0]).toMatchObject({ src: 'https://somewhere/festival/songs/pixelland.js', nonce: 'secret' });
    await arrive(scripts[0]);
    await work;
  });

  test('a failed load says so and can be tried again', async () => {
    const work = load(ctx, 'monkeys-spinning-monkeys');
    scripts[0].onerror!();
    await expect(work).rejects.toThrow('monkeys-spinning-monkeys');
    const empty = load(ctx, 'monkeys-spinning-monkeys');
    scripts[1].onload!(); // it arrived, but without a sound inside
    await expect(empty).rejects.toThrow('monkeys-spinning-monkeys');
    const again = load(ctx, 'monkeys-spinning-monkeys');
    await arrive(scripts[2]);
    expect(await again).toEqual({ text: 'sound' });
    await expect(load(ctx, 'nope')).rejects.toThrow('nope');
  });

  test('only the latest song is kept', async () => {
    const first = load(ctx, 'monkeys-spinning-monkeys');
    await arrive(scripts[0]);
    await first;
    const second = load(ctx, 'pixelland');
    await arrive(scripts[1]);
    await second;
    void load(ctx, 'pixelland');
    expect(scripts.length).toBe(2);
    void load(ctx, 'monkeys-spinning-monkeys');
    expect(scripts.length).toBe(3);
  });

  test('a song that is already inside the page is used directly, and its text stays', async () => {
    const text = btoa('inside');
    page.__SONGS__ = { 'monkeys-spinning-monkeys': text, pixelland: text };
    expect(await load(ctx, 'monkeys-spinning-monkeys')).toEqual({ text: 'inside' });
    await load(ctx, 'pixelland');
    expect(await load(ctx, 'monkeys-spinning-monkeys')).toEqual({ text: 'inside' });
    expect(scripts.length).toBe(0);
    expect(page.__SONGS__).toEqual({ 'monkeys-spinning-monkeys': text, pixelland: text });
  });
});
