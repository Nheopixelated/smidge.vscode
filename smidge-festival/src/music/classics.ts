// Famous old tunes, written down as notes (tunes.ts) and played by the game's own instruments.
import type { Bar, Part, Section, SectionKind, SongEvent } from './song';
import { ringBars, type SongInfo } from './songs';
import type { SongSource } from './source';
import { TUNES, type TunePart } from './tunes';

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const CHORDS: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], 5: [0, 7], '+': [0, 4, 8], dim: [0, 3, 6], dim7: [0, 3, 6, 9] };
const TOMS: Record<string, number> = { h: 52, m: 47, l: 42 };
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
// How loud each kind of part is. Quiet verses make the chorus feel big
const POWER: Record<SectionKind, number> = { intro: 0.7, verse: 0.8, build: 0.85, chorus: 1, break: 0.8, breakdown: 0.75, climax: 1.12, outro: 1 };

interface Chord { root: number; tones: number[] } // root: 0 is C, tones: how far each note is above it
export interface TuneNote { step: number; len: number; pitch: number }

const readName = (name: string) => {
  const found = /^([A-G])(#|b)?(.*)$/.exec(name);
  if (!found) throw new Error(`Not a note or chord: ${name}`);
  return { tone: (LETTERS[found[1]] + (found[2] === '#' ? 1 : found[2] === 'b' ? 11 : 0)) % 12, rest: found[3] };
};
function readChord(name: string): Chord {
  const { tone, rest } = readName(name);
  if (!CHORDS[rest]) throw new Error(`Unknown chord: ${name}`);
  return { root: tone, tones: CHORDS[rest] };
}

// "Am | C G" becomes the words with the place where each one starts
const readBars = (text: string) => text.split('|').flatMap((bar, i) => {
  const words = bar.trim().split(/\s+/), len = 16 / words.length;
  return words.map((word, k) => ({ word, step: i * 16 + k * len, len }));
});

export function readTune(text: string): TuneNote[] {
  const notes: TuneNote[] = [];
  let ringing = false;
  for (const { word, step, len } of readBars(text)) {
    if (word === '-') { if (ringing) notes[notes.length - 1].len += len; continue; }
    ringing = word !== '.';
    if (!ringing) continue;
    const { tone, rest } = readName(word);
    notes.push({ step, len, pitch: tone + 12 * (Number(rest) + 1) });
  }
  return notes;
}

// Reads "x--x..." as start, length and letter
function readPicture(picture = '', bars: number) {
  const out: { step: number; len: number; letter: string }[] = [];
  if (picture) for (let i = 0; i < bars * 16; i++) {
    const letter = picture[i % picture.length];
    if (letter === '-' && out.length) out[out.length - 1].len++;
    if (letter !== '-' && letter !== '.') out.push({ step: i, len: 1, letter });
  }
  return out;
}

// The note of a chord that a letter asks for, counted from the lowest one
const letterTone = ({ tones }: Chord, letter: string) =>
  ({ 1: 0, 3: tones[1], 5: tones[2] ?? tones[1], 8: 12, 0: 12 + (tones.length > 2 ? tones[1] : 0) })[letter]!;
// The same note in the octave that begins at "bottom"
const fold = (tone: number, bottom: number) => bottom + ((((tone - bottom) % 12) + 12) % 12);

type Head = Pick<Section, 'index' | 'kind' | 'bars' | 'bpm' | 'start' | 'end'>;

export function openClassic(info: SongInfo): SongSource {
  const tune = TUNES[info.id];
  if (!tune) throw new Error(`There is no classic called ${info.id}`);
  const home = readChord(tune.home);
  const scale = home.tones[1] === 3 ? MINOR : MAJOR;
  // For the rest of the game a chord is a place in the scale: 0 is home
  const place = ({ root }: Chord) => {
    const up = (root - home.root + 12) % 12;
    return scale.reduce((best, tone, i) => (Math.abs(tone - up) < Math.abs(scale[best] - up) ? i : best), 0);
  };
  const section = (head: Head, chords: Chord[], events: SongEvent[]): Section => ({
    ...head, song: 0, title: info.title, style: info.style, step: 60 / head.bpm / 4,
    harmony: chords.map((chord): Bar => ({ key: home.root > 6 ? home.root - 12 : home.root, scale, chord: place(chord) })),
    events: events.sort((a, b) => a.step - b.step)
  });

  const sections: Section[] = [];
  let start = 0;
  const add = (kind: SectionKind, bars: number, bpm: number, chords: Chord[], play: (step: number, start: number) => SongEvent[]) => {
    const step = 60 / bpm / 4, end = start + bars * 16 * step;
    sections.push(section({ index: sections.length, kind, bars, bpm, start, end }, chords, play(step, start)));
    start = end;
  };
  for (const part of tune.parts) {
    const words = readBars(part.chords), loop = part.chords.split('|').length * 16;
    const chordAt = (step: number) => readChord(words.findLast((w) => w.step <= step % loop)!.word);
    const bars = Array.from({ length: part.bars }, (_, bar) => chordAt(bar * 16));
    add(part.kind, part.bars, part.bpm ?? info.bpm, bars, (step, from) => arrange(part, chordAt, step, from));
  }
  const bpm = tune.parts.at(-1)!.bpm ?? info.bpm, ring = ringBars(bpm);
  add('outro', ring, bpm, Array(ring).fill(home), (step, from) => lastChord(home, ring * 16, step, from));

  // The game looks ahead, so after the end there are empty sections for as long as it wants
  const endsAt = start, empty = 4 * (240 / bpm);
  const silence = (index: number) => {
    const past = index - sections.length;
    return section({ index, kind: 'outro', bars: 4, bpm, start: endsAt + past * empty, end: endsAt + (past + 1) * empty }, Array(4).fill(home), []);
  };
  return { endsAt, section: (index) => sections[index] ?? silence(index), forgetBefore() {} }; // one short song, so nothing needs forgetting
}

function arrange(part: TunePart, chordAt: (step: number) => Chord, step: number, start: number): SongEvent[] {
  const events: SongEvent[] = [];
  const { kind, bars, beat = {} } = part, all = bars * 16;
  const power = POWER[kind], build = kind === 'build';
  const add = (name: Part, at: number, len: number, pitch = 0, vel = 1) =>
    events.push({ part: name, step: at, time: start + at * step, dur: len * step, pitch, vel });
  const accent = (at: number) => (at % 4 === 0 ? 1 : 0.87);

  // Drums. The last half bar belongs to the fill
  const drums = (name: Part, picture?: string) => {
    for (const { step: at, letter } of readPicture(picture, bars)) {
      if (part.fill && at >= all - 8 && ['snare', 'clap', 'tom'].includes(name)) continue;
      const rise = build && name !== 'kick' ? 0.4 + (at / all) * 0.6 : power; // the roll of a build grows
      add(name, at, 1, TOMS[letter] ?? 0, (letter === 'o' ? 0.45 : 1) * rise);
    }
  };
  drums('kick', beat.kick); drums('snare', beat.snare); drums('clap', beat.clap);
  drums('tom', beat.tom); drums('hat', beat.hat); drums('openhat', beat.open);
  [...(part.fill ?? '')].forEach((c, i) => {
    if (c !== '.') add(c === 's' ? 'snare' : c === 'c' ? 'clap' : 'tom', all - 8 + i, 1, TOMS[c] ?? 0, 0.5 + i * 0.07);
  });
  if (kind !== 'intro' && kind !== 'break') add('crash', 0, 16, 0, power >= 1 ? 1 : 0.5);
  if (kind === 'climax' && bars > 4) add('crash', all / 2, 16, 0, 0.8);
  if (build) add('riser', 0, all);

  const low = part.low === undefined ? null : readTune(part.low)[0].pitch;
  for (const { step: at, len, letter } of readPicture(part.bass, bars)) {
    const chord = chordAt(at);
    add('bass', at, len, low ?? fold(chord.root, 30) + letterTone(chord, letter), power * accent(at));
  }
  for (const { step: at, len, letter } of readPicture(part.arp, bars)) {
    const chord = chordAt(at);
    add('arp', at, len, fold(chord.root, 55) + letterTone(chord, letter), 0.65 * power * accent(at));
  }
  for (const { step: at, len } of readPicture(part.stab, bars)) {
    const { root, tones } = chordAt(at);
    for (const tone of tones) add('stab', at, len, fold(root + tone, 60), 0.9 * power * accent(at));
  }
  // Soft chords, a new one whenever the harmony changes
  if (part.pad) for (let at = 0; at < all;) {
    const now = chordAt(at);
    let len = 4;
    while (at + len < all && len < 16 && chordAt(at + len).root === now.root) len += 4;
    for (const tone of now.tones) add('pad', at, len, fold(now.root + tone, 53), part.pad * power);
    at += len;
  }

  const sing = (name: Part, text: string | undefined, vel: number) => {
    if (text) for (const n of readTune(text)) add(name, n.step, n.len, n.pitch, vel * accent(n.step));
  };
  sing('lead', part.lead, Math.max(0.8, power));
  sing('bell', part.bell, part.lead ? 0.6 : 0.9);
  sing('counter', part.counter, 0.75 * power);
  sing('arp', part.run, 1.6);
  return events;
}

// Everybody plays the home chord once and lets it ring
function lastChord({ root, tones }: Chord, all: number, step: number, start: number): SongEvent[] {
  const events: SongEvent[] = [];
  const add = (part: Part, len: number, pitch: number, vel: number, fade?: true) =>
    events.push({ part, step: 0, time: start, dur: len * step, pitch, vel, ...(fade && { fade }) });
  add('kick', 1, 0, 1.1);
  add('snare', 1, 0, 0.8);
  add('crash', 16, 0, 1.1);
  add('bass', all, fold(root, 30), 1, true);
  for (const tone of tones) {
    add('pad', all, fold(root + tone, 53), 1.3, true);
    add('stab', all, fold(root + tone, 60), 1, true);
    add('bell', all, fold(root + tone, 72), 0.6, true);
  }
  add('lead', 8, fold(root, 71), 1);
  return events;
}
