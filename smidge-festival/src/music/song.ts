// Writes an endless song. The result is a plain list of musical events, and both the
// speakers (synth.ts) and the notes you play (chart.ts) read that same list.
// The same seed always writes the same music.

export type StyleId = 'electronic' | 'chiptune' | 'synthwave' | 'dance' | 'retro';
export type SectionKind = 'intro' | 'verse' | 'build' | 'chorus' | 'break';
export type Part = 'kick' | 'snare' | 'hat' | 'openhat' | 'crash' | 'bass' | 'lead' | 'arp' | 'pad' | 'riser';

export interface SongEvent {
  part: Part;
  step: number; // sixteenth notes since the section began
  time: number; // seconds since the music began
  dur: number; // seconds
  pitch: number; // MIDI number, 0 for drums
  vel: number;
}

export interface Section {
  index: number;
  song: number;
  title: string;
  style: StyleId;
  kind: SectionKind;
  bars: number;
  bpm: number;
  step: number; // length of a sixteenth note in seconds
  start: number;
  end: number;
  events: SongEvent[];
}

export type Rng = () => number;
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const mix = (...n: number[]) => n.reduce((h, x) => Math.imul(h ^ (x + 0x9e3779b9), 0x85ebca6b) ^ (h >>> 13), 0x1234567);
const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)];

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

// One bar is 16 letters. Drums: x = hit, o = soft hit, . = nothing.
// Bass: 1 root, 5 fifth, 8 octave, - keep holding.
interface Style {
  name: string;
  bpm: [number, number];
  scale: number[];
  chords: number[][];
  verse: Groove;
  chorus: Groove;
  arpInVerse: boolean;
}
interface Groove { kick: string; snare: string; hat: string; open: string; bass: string }

export const STYLES: Record<StyleId, Style> = {
  electronic: {
    name: 'Electronic', bpm: [126, 130], scale: MINOR, chords: [[0, 5, 2, 6], [0, 3, 5, 6], [5, 6, 0, 0]],
    verse: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', open: '................', bass: '1-.1..1-..1.5-..' },
    chorus: { kick: 'x...x...x...x..o', snare: '....x.......x..o', hat: 'x.o.x.o.x.o.x.o.', open: '..x...x...x...x.', bass: '1.11.11.1.11.18.' },
    arpInVerse: false
  },
  chiptune: {
    name: 'Chiptune', bpm: [146, 152], scale: MAJOR, chords: [[0, 4, 5, 3], [0, 5, 3, 4], [3, 4, 0, 5]],
    verse: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', open: '................', bass: '1-8-1-8-1-8-5-8-' },
    chorus: { kick: 'x...x...x.x.x...', snare: '....x.......x.oo', hat: 'x.x.x.x.x.x.x.x.', open: '......x.......x.', bass: '1.8.1.8.1.8.5.8.' },
    arpInVerse: true
  },
  synthwave: {
    name: 'Synthwave', bpm: [104, 112], scale: MINOR, chords: [[0, 5, 2, 6], [5, 6, 0, 2], [0, 6, 5, 6]],
    verse: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.', open: '................', bass: '1.1.1.1.1.1.1.1.' },
    chorus: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'xoxoxoxoxoxoxoxo', open: '..............x.', bass: '1.1.8.1.1.1.8.1.' },
    arpInVerse: true
  },
  dance: {
    name: 'Dance', bpm: [122, 126], scale: MINOR, chords: [[5, 6, 0, 0], [0, 2, 6, 3], [0, 5, 6, 4]],
    verse: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', open: '................', bass: '..1-..1-..1-..5-' },
    chorus: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'xoxoxoxoxoxoxoxo', open: '..x...x...x...x.', bass: '..1-..1-..1-..8-' },
    arpInVerse: false
  },
  retro: {
    name: 'Retro arcade', bpm: [136, 142], scale: MAJOR, chords: [[0, 3, 4, 0], [0, 5, 1, 4], [3, 0, 4, 5]],
    verse: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', open: '................', bass: '1-1-5-5-8-8-5-5-' },
    chorus: { kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.', open: '..x.......x.....', bass: '1.1.5.5.8.8.5.1.' },
    arpInVerse: false
  }
};

// Melody rhythms: x starts a note, - keeps it ringing, . is silence.
const HOOKS = ['x--x--x-x--x--x-', 'x-x-x--x--x-x---', 'x--x--x---x-x-x-', 'x-x-xxx-x-x-x---', 'x---x-x-x--x--x-', 'x-xx--x-x-xx--x-'];
const VERSES = ['x---x---x-x-x---', 'x-----x-x---x---', 'x---x-x-x-------', '..x-x---x-x-x---', 'x--x--x-x-------'];
const ENDINGS = ['x---x---x-------', 'x-x-x---x-------', 'x--x--x-x-------'];
const FORM: [SectionKind, number][] = [
  ['intro', 4], ['verse', 8], ['build', 4], ['chorus', 8], ['break', 4], ['verse', 8], ['build', 4], ['chorus', 8]
];
const FIRST = ['Neon', 'Cursed', 'Midnight', 'Turbo', 'Pixel', 'Lunar', 'Haunted', 'Sugar', 'Electric', 'Cosmic', 'Velvet', 'Wobbly'];
const SECOND = ['Mushroom', 'Token', 'Wizard', 'Castle', 'Joystick', 'Moonwalk', 'Hammer', 'Lantern', 'Dungeon', 'Highway', 'Potion', 'Ghost'];

interface MelodyNote { step: number; len: number; degree: number }
interface Song {
  index: number; title: string; style: StyleId; bpm: number; key: number;
  chords: number[]; hook: MelodyNote[]; tune: MelodyNote[];
}

// Reads "x--x..." as [start, length] pairs.
function readRhythm(pattern: string): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] !== 'x') continue;
    let len = 1;
    while (pattern[i + len] === '-') len++;
    out.push([i, len]);
  }
  return out;
}

const isChordTone = (degree: number, chord: number) => [0, 2, 4].includes((((degree - chord) % 7) + 7) % 7);

// Four bars: idea, answer, idea again, ending. Repetition is what makes a tune stick.
function writePhrase(rng: Rng, rhythms: string[], chords: number[]): MelodyNote[] {
  const idea = pick(rng, rhythms);
  let answer = pick(rng, rhythms);
  if (answer === idea) answer = rhythms[(rhythms.indexOf(idea) + 1) % rhythms.length];
  const bars = [idea, answer, idea, pick(rng, ENDINGS)];
  const steps: number[][] = []; // how the tune moves, remembered so bar 3 can repeat bar 1
  const notes: MelodyNote[] = [];
  let degree = pick(rng, [2, 4, 7]);
  const first = degree;
  bars.forEach((pattern, bar) => {
    if (bar === 2) degree = first;
    const moves = bar === 2 ? steps[0] : readRhythm(pattern).map(() => pick(rng, [-2, -1, -1, 0, 1, 1, 2, 3]));
    steps.push(moves);
    readRhythm(pattern).forEach(([at, len], i) => {
      if (notes.length && !(bar === 2 && i === 0)) degree += moves[i];
      if (degree > 11) degree -= 4;
      if (degree < 0) degree += 3;
      if (at % 8 === 0) { // strong beats land on the chord, so it always sounds in tune
        for (const d of [0, 1, -1, 2]) if (isChordTone(degree + d, chords[bar])) { degree += d; break; }
      }
      notes.push({ step: bar * 16 + at, len, degree });
    });
  });
  return notes;
}

export class SongWriter {
  private sections: Section[] = [];
  private songs: Song[] = [];
  private base = 0; // sections before this one have been thrown away

  constructor(readonly seed: number) {}

  section(index: number): Section {
    if (index < this.base) throw new Error('That section was already thrown away');
    while (this.base + this.sections.length <= index) this.sections.push(this.write(this.base + this.sections.length));
    return this.sections[index - this.base];
  }

  // Endless play must not fill up memory.
  forgetBefore(index: number) {
    const drop = Math.min(index - this.base, this.sections.length - 1);
    if (drop > 0) {
      this.sections.splice(0, drop);
      this.base += drop;
    }
  }

  private song(index: number): Song {
    if (this.songs.at(-1)?.index === index) return this.songs.at(-1)!;
    const rng = makeRng(mix(this.seed, index, 77));
    // Every group of five songs plays each style once.
    const order = Object.keys(STYLES) as StyleId[];
    const shuffle = makeRng(mix(this.seed, Math.floor(index / 5), 5));
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(shuffle() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const style = order[index % 5];
    const s = STYLES[style];
    const chords = pick(rng, s.chords);
    const song: Song = {
      index, style, chords,
      title: `${pick(rng, FIRST)} ${pick(rng, SECOND)}`,
      bpm: Math.round(s.bpm[0] + rng() * (s.bpm[1] - s.bpm[0])),
      key: Math.floor(rng() * 9) - 5,
      hook: writePhrase(rng, HOOKS, chords),
      tune: writePhrase(rng, VERSES, chords)
    };
    this.songs = [song];
    return song;
  }

  private write(index: number): Section {
    const song = this.song(Math.floor(index / FORM.length));
    const [kind, bars] = FORM[index % FORM.length];
    const style = STYLES[song.style];
    const step = 60 / song.bpm / 4;
    const start = this.sections.at(-1)?.end ?? 0;
    const events: SongEvent[] = [];
    const add = (part: Part, at: number, len: number, pitch = 0, vel = 1) =>
      events.push({ part, step: at, time: start + at * step, dur: len * step, pitch, vel });
    const note = (degree: number, base: number) =>
      base + song.key + style.scale[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7);
    const power = kind === 'chorus' ? 1 : 0.78; // quieter verses make the chorus feel big
    const chordAt = (bar: number) => song.chords[bar % 4];

    const drums = (bar: number, g: Groove, use: (keyof Groove)[]) => {
      const play = (name: 'kick' | 'snare' | 'hat' | 'open', part: Part) => {
        if (use.includes(name)) [...g[name]].forEach((c, i) => { if (c !== '.') add(part, bar * 16 + i, 1, 0, (c === 'x' ? 1 : 0.45) * power); });
      };
      play('kick', 'kick'); play('snare', 'snare'); play('hat', 'hat'); play('open', 'openhat');
    };
    const bass = (bar: number, pattern: string) => {
      const chord = chordAt(bar);
      const root = chord > 4 ? chord - 7 : chord;
      for (let i = 0; i < 16; i++) {
        const c = pattern[i];
        if (c === '.' || c === '-') continue;
        let len = 1;
        while (pattern[i + len] === '-') len++;
        add('bass', bar * 16 + i, len, note(root + (c === '5' ? 4 : c === '8' ? 7 : 0), 36), (i % 4 === 0 ? 1 : 0.85) * power);
      }
    };
    const pad = (bar: number, vel: number) => [0, 2, 4].forEach((d) => add('pad', bar * 16, 16, note(chordAt(bar) + d, 48), vel));
    const arp = (bar: number, vel: number, every = 1) => {
      const shape = [0, 2, 4, 7, 4, 2, 7, 4];
      for (let i = 0; i < 16; i += every) add('arp', bar * 16 + i, every, note(chordAt(bar) + shape[(i / every) % 8], 60), i % 4 === 0 ? vel : vel * 0.75);
    };
    const lead = (notes: MelodyNote[], from: number, vel: number, up = 0) => {
      for (const n of notes) add('lead', from + n.step, n.len, note(n.degree + up, 60), n.step % 4 === 0 ? vel : vel * 0.88);
    };
    const fill = (bar: number) => { for (const s of [10, 12, 13, 14, 15]) add('snare', bar * 16 + s, 1, 0, 0.5 + (s - 10) * 0.08); };

    if (kind !== 'break') add('crash', 0, 16, 0, kind === 'chorus' ? 1 : 0.6);
    for (let bar = 0; bar < bars; bar++) {
      switch (kind) {
        case 'intro':
          drums(bar, style.verse, bar < 2 ? ['kick', 'hat'] : ['kick', 'snare', 'hat']);
          arp(bar, 0.5 + bar * 0.1, 2);
          if (bar >= 2) bass(bar, style.verse.bass);
          break;
        case 'verse':
          drums(bar, style.verse, ['kick', 'snare', 'hat']);
          bass(bar, style.verse.bass);
          if (style.arpInVerse) arp(bar, 0.4, 2);
          if (bar >= 4) pad(bar, 0.5);
          if (bar === bars - 1) fill(bar);
          break;
        case 'build': {
          pad(bar, 0.5 + bar * 0.12);
          const every = [4, 4, 2, 1][bar]; // the drum roll speeds up
          for (let i = 0; i < 16; i += every) add('snare', bar * 16 + i, 1, 0, 0.35 + (bar * 16 + i) / 110);
          if (bar < 3) for (let i = 0; i < 16; i += 4) add('kick', bar * 16 + i, 1);
          bass(bar, bar < 3 ? '1.1.1.1.1.1.1.1.' : '1.1.1.1.1.......');
          // A climbing line that pulls you towards the chorus
          for (let i = 0; i < 16; i += 2) if (bar < 3 || i < 12) add('lead', bar * 16 + i, 2, note(chordAt(bar) % 7 + [0, 2, 4, 2][(i / 2) % 4] + bar, 60), 0.6 + bar * 0.1);
          break;
        }
        case 'chorus':
          drums(bar, style.chorus, ['kick', 'snare', 'hat', 'open']);
          bass(bar, style.chorus.bass);
          pad(bar, 0.8);
          arp(bar, 0.5);
          if (bar === bars - 1) fill(bar);
          break;
        case 'break':
          pad(bar, 1);
          arp(bar, 0.45, 2);
          if (bar >= 2) drums(bar, style.verse, ['hat']);
          for (const [at, len] of [[0, 8], [8, 8]]) { // long, floating notes: perfect for holds
            const near = song.hook.find((n) => n.step >= bar * 16 + at) ?? song.hook[0];
            add('lead', bar * 16 + at, len - 1, note(near.degree, 60), 0.8);
          }
          break;
      }
    }
    if (kind === 'build') add('riser', 0, bars * 16, 0, 1);
    if (kind === 'verse') [0, 64].forEach((at) => lead(song.tune, at, 0.8));
    if (kind === 'chorus') { lead(song.hook, 0, 1); lead(song.hook, 64, 1); }

    events.sort((a, b) => a.step - b.step);
    return { index, song: song.index, title: song.title, style: song.style, kind, bars, bpm: song.bpm, step, start, end: start + bars * 16 * step, events };
  }
}
