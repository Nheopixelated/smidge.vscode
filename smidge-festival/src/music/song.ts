// Writes an endless song. The result is a plain list of musical events, and both the
// speakers (synth.ts) and the notes you play (chart.ts) read that same list.
// The same seed always writes the same music.

import { playBars, ringBars, vibeOf, type SongInfo } from './songs';

export type StyleId =
  | 'electronic' | 'chiptune' | 'synthwave' | 'dance' | 'retro'
  | 'futurebass' | 'disco' | 'skyline' | 'edm' | 'boss' | 'piano' | 'rock' | 'tavern'
  | 'eurodance' | 'hardcore' | 'dnb' | 'punk' | 'glitch' | 'blocks' | 'drift' | 'trance';
export type SectionKind = 'intro' | 'verse' | 'build' | 'chorus' | 'break' | 'breakdown' | 'climax' | 'outro'; // outro: the last chord of a picked song, ringing out

// groovy = made for dancing, wild = as fast as it gets
export type Mood = 'groovy' | 'wild';
// What to write. Nothing means Endless with every style.
export interface Plan {
  song?: SongInfo; // just this one song, with a real ending
  vibe?: Mood; // Endless with only danceable or only very fast styles
  climb?: boolean; // Endless where every song is a little faster than the last
}
export type Part = 'kick' | 'snare' | 'hat' | 'openhat' | 'crash' | 'bass' | 'lead' | 'arp' | 'pad' | 'riser' | 'clap' | 'tom' | 'stab' | 'bell' | 'counter';

export interface SongEvent {
  part: Part;
  step: number; // sixteenth notes since the section began
  time: number; // seconds since the music began
  dur: number; // seconds
  pitch: number; // MIDI number, 0 for drums (toms have one: high, middle or low)
  vel: number;
  fade?: boolean; // dies away slowly instead of being held: the last chord of a song
}

// The key and chord of one bar. The chord is a place in the scale: 0 is home.
export interface Bar { key: number; scale: number[]; chord: number }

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
  harmony: Bar[]; // one for each bar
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
// Picks something that was not used just before, when there is a choice
const pickNew = (rng: Rng, list: string[], used: string[]) => {
  const fresh = list.filter((x) => !used.includes(x));
  return pick(rng, fresh.length ? fresh : list);
};

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10]; // minor, but brighter: funky
const MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10]; // major with a bluesy top: rock
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10]; // minor with a low second note: nervous
const HARMONIC = [0, 2, 3, 5, 7, 8, 11]; // minor with a sharp edge: dangerous

// One bar is 16 letters. Drums: x = hit, o = soft hit, . = nothing. Toms: h high, m middle, l low.
// Bass: 1 root, 5 fifth, 8 octave, n = the note next door to the coming chord.
// Bass and stabs (short chords): - keeps the note ringing. Arp: x = the next note of its shape.
interface Groove { kick: string; hat: string; bass: string; snare?: string; open?: string; clap?: string; tom?: string; stab?: string; arp?: string }
interface Style {
  name: string;
  bpm: [number, number];
  scale: number[];
  verseChords: string[]; // four bars, one digit each
  chorusChords: string[];
  buildChords: string;
  verse: Groove[];
  chorus: Groove[];
  hooks: string[]; // melody rhythms. x starts a note, - keeps it ringing, . is silence
  tunes: string[]; // calmer ones for the verse
  arp: { shape: number[]; verse: number; chorus: number }; // one note every so many steps, 0 for none
  fills: string[]; // the last half bar of a phrase: s snare, c clap, h m l toms
  roll: { part: Part; every: number[] }; // how the build speeds up, bar by bar
  forms: string[]; // which song plans suit it
  lifts: number[]; // how far the climax may climb, in semitones
  rich?: boolean; // four-note chords
  bells?: boolean; // bells join the tune
  guitar?: boolean; // stabs are one low power chord instead of every note of the chord
}

const BACKBEAT = '....x.......x...';
const HALFTIME = '........x.......';
const FOUR = 'x...x...x...x...';
const OFFBEAT = '..x...x...x...x.';
const EIGHTHS = 'x.x.x.x.x.x.x.x.';
const SHIMMER = 'xoxoxoxoxoxoxoxo';
const SILENT = '................';

export const STYLES: Record<StyleId, Style> = {
  electronic: {
    name: 'Electronic', bpm: [126, 130], scale: MINOR,
    verseChords: ['0526', '0356', '0056'], chorusChords: ['5600', '5263', '3506'], buildChords: '3356',
    verse: [
      { kick: FOUR, snare: BACKBEAT, hat: OFFBEAT, bass: '1-.1..1-..1.5-..' },
      { kick: 'x...x...x...x.o.', snare: BACKBEAT, hat: '..x...x...x.o.x.', bass: '1..1..1-1..1..8-' }
    ],
    chorus: [
      { kick: 'x...x...x...x..o', snare: '....x.......x..o', hat: 'x.o.x.o.x.o.x.o.', open: OFFBEAT, bass: '1.11.11.1.11.18.' },
      { kick: FOUR, snare: BACKBEAT, hat: 'x.oox.oox.oox.oo', open: OFFBEAT, bass: '..11..11..11..81' }
    ],
    hooks: ['x--x--x-x--x--x-', 'x-x-x--x--x-x---', 'x--x--x---x-x-x-'], tunes: ['x---x---x-x-x---', 'x--x--x-x-------'],
    arp: { shape: [0, 2, 4, 7, 4, 2, 7, 4], verse: 0, chorus: 1 },
    fills: ['..s.ssss', 's..s..ss'], roll: { part: 'snare', every: [4, 4, 2, 1] }, forms: ['classic', 'valley', 'double'], lifts: [0, 0, 2]
  },
  chiptune: {
    name: 'Chiptune', bpm: [146, 152], scale: MAJOR,
    verseChords: ['0453', '0534', '0314'], chorusChords: ['3405', '0345', '5340'], buildChords: '1344',
    verse: [
      { kick: 'x.......x.x.....', snare: BACKBEAT, hat: EIGHTHS, bass: '1-8-1-8-1-8-5-8-' },
      { kick: 'x.....x.x.......', snare: BACKBEAT, hat: 'x.x.x.xxx.x.x.x.', bass: '1-1-8-1-5-5-8-n-' }
    ],
    chorus: [
      { kick: 'x...x...x.x.x...', snare: '....x.......x.oo', hat: EIGHTHS, open: '......x.......x.', bass: '1.8.1.8.1.8.5.8.' },
      { kick: 'x..x....x..x....', snare: '....x..o....x...', hat: EIGHTHS, open: '......x.......x.', bass: '1.1.8.8.1.1.5.8.' }
    ],
    hooks: ['x-x-xxx-x-x-x---', 'x-xx--x-x-xx--x-', 'x-x-x-x-xxx-x---'], tunes: ['x-x-x---x-x-x---', 'x---x-x-x-------'],
    arp: { shape: [0, 2, 4, 7, 4, 2, 7, 4], verse: 2, chorus: 1 },
    fills: ['s.s.ssss', 'ss.ss.ss'], roll: { part: 'snare', every: [4, 4, 2, 1] }, forms: ['classic', 'early', 'double'], lifts: [0, 1, 2]
  },
  synthwave: { // a sports car at sunset: the bass never lets go
    name: 'Turbo synthwave', bpm: [128, 136], scale: MINOR,
    verseChords: ['0526', '0656', '0036'], chorusChords: ['5602', '2653', '5026'], buildChords: '3566',
    verse: [
      { kick: FOUR, snare: BACKBEAT, hat: 'x.o.x.o.x.o.x.oo', bass: '1.111.111.111.11' },
      { kick: 'x...x...x.x.x...', snare: BACKBEAT, hat: OFFBEAT, stab: 'x-....x-......x-', bass: '1.1.8.1.1.1.8.1.' }
    ],
    chorus: [
      { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: SHIMMER, open: OFFBEAT, stab: 'x--x--x-..x-..x-', bass: '1.181.181.181.8.' },
      { kick: 'x...x...x...x.x.', snare: '....x.......x..o', hat: SHIMMER, open: OFFBEAT, stab: 'x-....x-..x-x-..', bass: '1.118.111.118.11' }
    ],
    hooks: ['x--x--x-x-x---x-', 'x-x---x-x--x--x-', 'x--x-x-x--x-x---'], tunes: ['x---x-x-x---x---', 'x-x---x-x-------'],
    arp: { shape: [0, 4, 7, 4, 9, 7, 4, 7], verse: 2, chorus: 1 },
    fills: ['h.hmm.ll', 's.hhmmll'], roll: { part: 'snare', every: [4, 4, 2, 1] }, forms: ['classic', 'valley', 'double'], lifts: [0, 1, 2]
  },
  dance: {
    name: 'Dance', bpm: [122, 126], scale: MINOR,
    verseChords: ['0263', '0056', '0365'], chorusChords: ['5600', '0564', '3056'], buildChords: '5566',
    verse: [
      { kick: FOUR, snare: BACKBEAT, hat: OFFBEAT, bass: '..1-..1-..1-..5-' },
      { kick: FOUR, clap: BACKBEAT, hat: 'o.x.o.x.o.x.o.x.', bass: '..1-..11..1-..5-' }
    ],
    chorus: [
      { kick: FOUR, snare: BACKBEAT, hat: SHIMMER, open: OFFBEAT, bass: '..1-..1-..1-..8-' },
      { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: SHIMMER, open: OFFBEAT, bass: '..11..18..11..n8' }
    ],
    hooks: ['x--x--x-..x-x-x-', 'x-x--x--x-x-x---', '..x-x-x-x--x--x-'], tunes: ['..x-x---x-x-x---', 'x---x-x-x-------'],
    arp: { shape: [0, 4, 2, 7, 4, 2, 7, 4], verse: 0, chorus: 1 },
    fills: ['c.c.cccc', 's..s..ss'], roll: { part: 'clap', every: [4, 4, 2, 2] }, forms: ['valley', 'classic', 'double'], lifts: [0, 0, 1]
  },
  retro: {
    name: 'Retro arcade', bpm: [136, 142], scale: MAJOR,
    verseChords: ['0340', '0514', '0034'], chorusChords: ['3045', '0415', '3410'], buildChords: '3344',
    verse: [
      { kick: 'x.....x.x.......', snare: BACKBEAT, hat: EIGHTHS, bass: '1-1-5-5-8-8-5-5-' },
      { kick: FOUR, snare: BACKBEAT, hat: 'x..xx..xx..xx..x', bass: '1-5-8-5-1-5-8-n-' }
    ],
    chorus: [
      { kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: EIGHTHS, open: '..x.......x.....', bass: '1.1.5.5.8.8.5.1.' },
      { kick: 'x.x...x.x.x...x.', snare: BACKBEAT, hat: EIGHTHS, open: '..............x.', bass: '1.5.8.5.1.5.8.5.' }
    ],
    hooks: ['x---x-x-x--x--x-', 'x--xx-x-x--xx---', 'xxx-x-x-x---x---'], tunes: ['x---x-x-x-------', 'x-x-x---x---x---'],
    arp: { shape: [0, 4, 2, 4, 7, 4, 2, 4], verse: 0, chorus: 1 },
    fills: ['h.hmmmll', 's.s.ssss'], roll: { part: 'snare', every: [4, 4, 2, 1] }, forms: ['early', 'classic', 'story'], lifts: [0, 1, 2]
  },
  futurebass: {
    name: 'Future bass', bpm: [140, 148], scale: MAJOR,
    verseChords: ['5304', '0453', '1354'], chorusChords: ['3425', '3450', '3254'], buildChords: '3454',
    verse: [
      { kick: 'x.........x.....', snare: HALFTIME, hat: 'x.x.x.xxx.x.x.x.', bass: '1-------..1-5---' },
      { kick: 'x.....x.........', snare: HALFTIME, hat: 'x.x.xxx.x.x.x.xx', stab: 'x-----..x-----..', bass: '1-----1-----5---' }
    ],
    chorus: [ // one snare in each bar, so the beat feels half as fast and twice as big
      { kick: 'x.....x...x.....', snare: HALFTIME, clap: HALFTIME, hat: 'x.xox.xox.xox.xx', stab: 'x-.x-.x-x-.x-.x-', bass: '1--1--1-1--1--5-' },
      { kick: 'x..x......x..x..', snare: HALFTIME, clap: HALFTIME, hat: 'x.oox.oox.oox.xx', stab: 'x-xx-x-.x-xx-x-.', bass: '1---1---1---8-5-' }
    ],
    hooks: ['x-----x-xx-x--x-', 'x--x----x-xx-x--', 'x-x---x---x-x-x-'], tunes: ['x-----x-x---x---', 'x---x-----x-x---'],
    arp: { shape: [0, 4, 7, 9, 7, 4, 11, 7], verse: 4, chorus: 2 },
    fills: ['s.s.ssss', 'c..c..cc'], roll: { part: 'snare', every: [4, 4, 2, 1] }, forms: ['valley', 'classic', 'story'], lifts: [0, 0, 2], rich: true, bells: true
  },
  disco: {
    name: 'Funky disco', bpm: [114, 120], scale: DORIAN,
    verseChords: ['0303', '0036', '0630'], chorusChords: ['0362', '3620', '2630'], buildChords: '3366',
    verse: [
      { kick: FOUR, clap: BACKBEAT, hat: 'x.o.x.o.x.o.x.o.', open: OFFBEAT, stab: '...x..x....x..x.', bass: '1.8.1.8.1.8.5.n.' },
      { kick: FOUR, clap: BACKBEAT, hat: 'x.o.x.o.x.o.x.o.', open: OFFBEAT, stab: '..x..x....x..x..', bass: '1..81..81..85.n.' }
    ],
    chorus: [
      { kick: FOUR, clap: BACKBEAT, snare: '....o.......o..o', hat: 'x.oox.oox.oox.oo', open: OFFBEAT, stab: 'x..x..x...x..x..', bass: '1.8.1.881.8.5.8n' },
      { kick: FOUR, clap: BACKBEAT, hat: 'x.oox.oox.oox.oo', open: OFFBEAT, stab: '..x...x...x..xx.', bass: '1.881.881.885.n.' }
    ],
    hooks: ['x-xx-x--..x-x-x-', 'x--x-x--x-x--x--', '..xx-x--x-xx-x--'], tunes: ['x-x---x-..x-x---', '..x-x-x-x-------'],
    arp: { shape: [7, 4, 7, 9, 7, 4, 2, 4], verse: 0, chorus: 2 },
    fills: ['c.c.sscc', 'h.hmm.ll'], roll: { part: 'clap', every: [4, 4, 2, 2] }, forms: ['double', 'early', 'classic'], lifts: [0, 1, 2], rich: true
  },
  skyline: { // the opening song of a cartoon about flying: guitars, a galloping drummer and a lead that soars
    name: 'Skyline pop', bpm: [154, 160], scale: MAJOR,
    verseChords: ['0425', '5304', '0354'], chorusChords: ['3425', '5340', '3450'], buildChords: '1354',
    verse: [
      { kick: 'x.......x.x.....', snare: BACKBEAT, hat: EIGHTHS, stab: 'x-x-..x-x-..x-x-', bass: '1.1.1.1.1.1.1.5.' },
      { kick: 'x.....x.x.......', snare: '....x.......x..o', hat: 'x.x.x.xxx.x.x.xx', stab: 'x-----x-..x-x---', bass: '1.1.1.1.5.5.n.n.' }
    ],
    chorus: [
      { kick: 'x.x...x.x.x.....', snare: BACKBEAT, hat: SILENT, open: FOUR, stab: 'x-----x-x---x-x-', bass: '1.1.8.1.1.1.5.8.' },
      { kick: 'x...x...x...x.x.', snare: OFFBEAT, hat: SILENT, open: FOUR, stab: 'x---x---x-x-x---', bass: '1.1.1.1.5.5.8.n.' } // a snare after every beat: twice the hurry
    ],
    hooks: ['x--x--x-x-x-x---', 'x-x-x-x---x-x-x-', 'x---x-x-x-x-x-x-'], tunes: ['x-x-x---x-x-----', 'x---x-x-x---x---'],
    arp: { shape: [0, 4, 7, 9, 7, 4, 8, 7], verse: 0, chorus: 2 },
    fills: ['s.sshhml', 'sshhmmll'], roll: { part: 'snare', every: [4, 4, 2, 1] }, forms: ['double', 'classic', 'story'], lifts: [1, 2], bells: true, guitar: true
  },
  edm: {
    name: 'Festival EDM', bpm: [127, 132], scale: MINOR,
    verseChords: ['0655', '0256', '5206'], chorusChords: ['5602', '0265', '5620'], buildChords: '5566',
    verse: [
      { kick: FOUR, clap: BACKBEAT, hat: OFFBEAT, stab: 'x-------....x-x-', bass: '1---..1-1---..5-' },
      { kick: FOUR, clap: BACKBEAT, hat: 'o.x.o.x.o.x.o.xo', bass: '1-1-..1-1-1-..5-' }
    ],
    chorus: [
      { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: 'x.o.x.o.x.o.x.o.', open: OFFBEAT, stab: 'x-.x-.x-.x-.x-x-', bass: '..11..11..11..11' },
      { kick: 'x...x...x...x.x.', snare: BACKBEAT, clap: BACKBEAT, hat: 'x.o.x.o.x.o.x.o.', open: OFFBEAT, stab: 'x-.x-.x-x-.x-.x-', bass: '..1-..1-..1-..81' }
    ],
    hooks: ['x--x--x--x--x-x-', 'x-x-x-x--x-x-x--', 'x---x--x--x-x---'], tunes: ['x-----x-x-------', 'x---x---x-x-x---'],
    arp: { shape: [0, 4, 7, 4, 2, 7, 4, 7], verse: 2, chorus: 2 },
    fills: ['s.s.ssss', 'c.c.cccc'], roll: { part: 'snare', every: [4, 2, 2, 1] }, forms: ['valley', 'double', 'classic'], lifts: [0, 1, 2]
  },
  boss: {
    name: 'Boss battle', bpm: [158, 166], scale: HARMONIC,
    verseChords: ['0054', '0304', '0534'], chorusChords: ['5304', '0354', '5400'], buildChords: '3344',
    verse: [
      { kick: 'x.x.....x.x.....', snare: BACKBEAT, hat: EIGHTHS, stab: 'x...........x-x-', bass: '1.1.1.1.1.1.8.1.' },
      { kick: 'x.....x.x.....x.', snare: BACKBEAT, hat: EIGHTHS, tom: '..h..m....h..l..', bass: '1.118.111.115.8.' }
    ],
    chorus: [
      { kick: 'x.x...x.x.x...x.', snare: '....x.......x..o', hat: EIGHTHS, open: '..............x.', stab: 'x-------x---x---', bass: '1.8.1.8.1.8.5.8.' },
      { kick: EIGHTHS, snare: BACKBEAT, hat: EIGHTHS, open: '......x.......x.', stab: 'x-----x-----x-x-', bass: '1.1.8.1.1.1.5.8.' }
    ],
    hooks: ['x---x-x-x---x-x-', 'x-x-x---x-x-xx--', 'x--x--x-x---x---'], tunes: ['x---x---x-x-x---', 'x-----x-x-------'],
    arp: { shape: [0, 2, 4, 7, 9, 7, 4, 2], verse: 2, chorus: 1 },
    fills: ['hhmmllss', 's.ssh.ll'], roll: { part: 'snare', every: [4, 2, 2, 1] }, forms: ['early', 'double', 'story'], lifts: [1, 2]
  },
  piano: { // a piano that can't sit still, claps and a bouncing bass
    name: 'Piano house', bpm: [124, 130], scale: MAJOR,
    verseChords: ['0514', '5304', '1405'], chorusChords: ['3425', '3045', '0534'], buildChords: '1134',
    verse: [
      { kick: FOUR, clap: BACKBEAT, hat: OFFBEAT, stab: 'x..x..x...x..x..', bass: '..1-..1-..8-..5-' },
      { kick: FOUR, clap: BACKBEAT, hat: 'o.x.o.x.o.x.o.xx', stab: '..x..x..x..x..x.', bass: '1..1..8-..1-5-n-' }
    ],
    chorus: [
      { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: SHIMMER, open: OFFBEAT, stab: 'x..x..x.x..x..x.', bass: '1.8.1.881.8.5.8n' },
      { kick: 'x...x...x...x..o', snare: BACKBEAT, clap: BACKBEAT, hat: 'x.oox.oox.oox.oo', open: OFFBEAT, stab: 'x.x..x.xx.x..x..', bass: '..11..18..11..n8' }
    ],
    hooks: ['x-x--x--x-x-x---', 'x--x-x--x--x--x-', '..x-x-xx--x-x---'], tunes: ['x-x---x-..x-x---', 'x--x--x-x-------'],
    arp: { shape: [0, 4, 7, 9, 7, 4, 8, 7], verse: 0, chorus: 2 },
    fills: ['c.c.sscc', 's..s..ss'], roll: { part: 'clap', every: [4, 4, 2, 2] }, forms: ['valley', 'classic', 'double'], lifts: [0, 1, 2], rich: true, bells: true
  },
  rock: {
    name: 'Arcade rock', bpm: [132, 142], scale: MIXOLYDIAN,
    verseChords: ['0063', '0606', '0360'], chorusChords: ['0630', '3600', '5634'], buildChords: '3366',
    verse: [
      { kick: 'x.......x.x.....', snare: BACKBEAT, hat: EIGHTHS, stab: 'x-x-..x-x-..x-x-', bass: '1.1.1.1.1.1.1.1.' },
      { kick: 'x.x.......x.....', snare: BACKBEAT, hat: EIGHTHS, stab: 'x---..x-..x-x---', bass: '1.1.1.1.1.1.5.n.' }
    ],
    chorus: [
      { kick: 'x.x...x.x.x.....', snare: BACKBEAT, hat: SILENT, open: EIGHTHS, stab: 'x-----x-x---x-x-', bass: '1.1.1.1.1.1.1.1.' },
      { kick: 'x..x..x...x...x.', snare: '....x.......x..o', hat: SILENT, open: FOUR, stab: 'x--x--x---x-x---', bass: '1.11.11.1.1.5.n.' }
    ],
    hooks: ['x---x-x---x-x---', 'x-x---x-x-x---x-', 'x--x--x-x-x-x---'], tunes: ['x-x-x---x-------', '..x-x-x-x---x---'],
    arp: { shape: [0, 4, 7, 4, 0, 4, 7, 4], verse: 0, chorus: 2 },
    fills: ['sshhmmll', 's.shhml.'], roll: { part: 'tom', every: [4, 4, 2, 1] }, forms: ['double', 'early', 'classic'], lifts: [0, 1, 2], guitar: true
  },
  tavern: { // everybody on the tables: a fiddle, stomping feet and a guitar that gallops
    name: 'Tavern stomp', bpm: [138, 146], scale: DORIAN,
    verseChords: ['0060', '0603', '0630'], chorusChords: ['2630', '0236', '0263'], buildChords: '3366',
    verse: [
      { kick: 'x.......x.......', clap: BACKBEAT, hat: 'x.oox.oox.oox.oo', tom: 'l..ll..ll..ll..m', bass: '1-111-111-111-5-' },
      { kick: FOUR, clap: BACKBEAT, hat: OFFBEAT, stab: 'x-x-..x-x-x-....', bass: '1-5-1-5-1-5-8-n-' }
    ],
    chorus: [
      { kick: 'x...x...x...x.x.', snare: BACKBEAT, clap: BACKBEAT, hat: 'x.xxx.xxx.xxx.xx', open: '......x.......x.', stab: 'x-xxx-x-x-xxx-x-', bass: '1-111-111-181-5-' },
      { kick: 'x.xxx...x.xxx...', snare: '....x.......x..o', hat: 'x.xxx.xxx.xxx.xx', tom: '..............hm', stab: 'x---x-x-x-x-x---', bass: '1-181-181-185-n-' }
    ],
    hooks: ['x-x-xxx-x-x-xxx-', 'xxx-x-x-xxx-x---', 'x-xxx-x-x-x-x---'], tunes: ['x-x-x-x-x---x---', 'x--x--x-x-x-x---'],
    arp: { shape: [0, 4, 7, 4, 9, 7, 4, 7], verse: 0, chorus: 2 },
    fills: ['l.llm.hh', 'hhmmllss'], roll: { part: 'tom', every: [4, 4, 2, 1] }, forms: ['early', 'double', 'classic'], lifts: [1, 2], bells: true, guitar: true
  },
  eurodance: { // long-short-short bass, like a galloping horse, under bright brass
    name: 'Turbo eurodance', bpm: [154, 162], scale: MINOR,
    verseChords: ['0026', '0506', '0354'], chorusChords: ['3625', '0562', '5624'], buildChords: '3466',
    verse: [
      { kick: FOUR, clap: BACKBEAT, hat: OFFBEAT, stab: '......x-......x-', bass: '1-111-111-118-55' },
      { kick: FOUR, clap: BACKBEAT, hat: 'o.x.o.x.o.x.o.xx', stab: 'x-....x-..x-....', bass: '1-181-181-185-n8' }
    ],
    chorus: [
      { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: 'x.o.x.o.x.o.x.o.', open: OFFBEAT, stab: 'x--x--x-x-x---x-', bass: '1-181-181-185-88' },
      { kick: 'x...x...x...x..o', snare: BACKBEAT, clap: BACKBEAT, hat: 'xoo.xoo.xoo.xoo.', open: OFFBEAT, stab: 'x---x--x--x-x-x-', bass: '1-118-111-118-n8' }
    ],
    hooks: ['x---x-x---x-x-x-', 'x-x---x-x-x-x---', 'x--x--x-x-x---x-'], tunes: ['x---x---x---x-x-', 'x-x-x-----x-x---'],
    arp: { shape: [0, 4, 7, 9, 7, 4, 7, 4], verse: 0, chorus: 2 },
    fills: ['c.c.c.cc', 's.sss.ss'], roll: { part: 'clap', every: [4, 4, 2, 1] }, forms: ['double', 'classic', 'early'], lifts: [1, 2]
  },
  hardcore: { // a kick on every beat with the bass bouncing in between, and a piano
    name: 'Happy hardcore', bpm: [168, 176], scale: MAJOR,
    verseChords: ['0325', '0451', '0134'], chorusChords: ['3452', '0435', '5314'], buildChords: '1334',
    verse: [
      { kick: FOUR, hat: OFFBEAT, stab: 'x-..x-..x-..x-x-', bass: '..1-..1-..1-..5-' },
      { kick: FOUR, clap: '............x...', hat: '..x...x...x.x.x.', stab: 'x--x--x-..x-x---', bass: '..1-..1-..8-..1-' }
    ],
    chorus: [
      { kick: FOUR, clap: BACKBEAT, hat: 'o.x.o.x.o.x.o.x.', open: OFFBEAT, stab: 'x-.x-.x-x-.x-.x-', bass: '..1-..8-..1-..8-' },
      { kick: FOUR, clap: BACKBEAT, snare: '......o.......oo', hat: 'o.x.o.x.o.x.o.x.', open: OFFBEAT, stab: 'x-x-.x-.x-x-.x-.', bass: '..1-..1-..8-..5-' }
    ],
    hooks: ['x-x-x---x-x-x-x-', 'x---x-x-x-x-x---', 'x-x---x-x---x-x-'], tunes: ['x---x-x-----x---', 'x-x-x-----------'],
    arp: { shape: [0, 2, 4, 7, 9, 7, 4, 2], verse: 0, chorus: 2 },
    fills: ['s...s.ss', 'c.cc.ccc'], roll: { part: 'snare', every: [4, 4, 2, 2] }, forms: ['classic', 'valley', 'double'], lifts: [1, 2]
  },
  dnb: { // broken drums that run while everything on top floats
    name: 'Drum and bass', bpm: [172, 178], scale: MINOR,
    verseChords: ['0535', '0050', '0232'], chorusChords: ['5024', '3520', '0254'], buildChords: '3546',
    verse: [
      { kick: 'x.........x.....', snare: '....x..o.o..x...', hat: 'x.x.x.x.x.x.x.x.', bass: '1-----------5---' },
      { kick: 'x.....o...x.....', snare: '....x.......x..o', hat: 'x.xox.x.xox.x.x.', bass: '1-------..1---n-' }
    ],
    chorus: [
      { kick: 'x.........x.....', snare: '....x..o.o..x..o', hat: 'x.xox.xox.xox.xo', open: '......x.........', bass: '1--1--1-..1--5--' },
      { kick: 'x.x.......x..x..', snare: '....x..o.o..x...', hat: 'xox.xox.xox.xox.', open: '..............x.', bass: '1-..1-1---1-..n-' }
    ],
    hooks: ['x-------x---x-x-', 'x-----x-----x-x-', 'x---x-----x---x-'], tunes: ['x-----------x---', 'x-------x-------'],
    arp: { shape: [0, 4, 7, 8, 11, 8, 7, 4], verse: 4, chorus: 2 },
    fills: ['s.os.oss', 's..ss.s.'], roll: { part: 'snare', every: [8, 4, 2, 1] }, forms: ['valley', 'story', 'classic'], lifts: [0, 2], rich: true, bells: true
  },
  punk: { // straight ahead: guitars, game-console drums and short shouts
    name: 'Pixel punk', bpm: [182, 190], scale: MAJOR,
    verseChords: ['0034', '0403', '0530'], chorusChords: ['0341', '3504', '5043'], buildChords: '1344',
    verse: [
      { kick: 'x.....x.x.......', snare: BACKBEAT, hat: EIGHTHS, stab: 'x.x.x.x.x.x.x-..', bass: '1.1.1.1.1.1.1.5.' },
      { kick: 'x.......x.....x.', snare: BACKBEAT, hat: 'x...x...x...x...', tom: 'l.l...l.l.l...l.', stab: 'x---....x---x-x-', bass: '1.1.1.1.5.5.n.n.' }
    ],
    chorus: [
      { kick: 'x.....x.x.x.....', snare: BACKBEAT, hat: SILENT, open: FOUR, stab: 'x---x---x-x-x---', bass: '1.1.1.1.8.8.5.5.' },
      { kick: 'x...x...x...x.x.', snare: OFFBEAT, hat: SILENT, open: FOUR, stab: 'x-x-x---x-x-x---', bass: '1.1.5.5.1.1.8.n.' } // twice as fast: a snare after every beat
    ],
    hooks: ['x-x-x-..x-x-x-..', 'x-..x-..x-x-x-x-', 'x-x-..x-x-..x---'], tunes: ['x-x-x---..x-x---', 'x-..x-..x---....'],
    arp: { shape: [0, 4, 7, 4, 9, 7, 4, 7], verse: 0, chorus: 4 },
    fills: ['s.s.s.s.', 'h.h.m.l.', 's.s.hhll'], roll: { part: 'tom', every: [4, 2, 2, 2] }, forms: ['early', 'double', 'story'], lifts: [1, 2], guitar: true
  },
  glitch: { // broken-up arpeggios, holes in the beat and stuttering drums
    name: 'Glitch rush', bpm: [194, 204], scale: PHRYGIAN,
    verseChords: ['0010', '0051', '0301'], chorusChords: ['5610', '1056', '0516'], buildChords: '0116',
    verse: [
      { kick: 'x.....x...x.....', snare: '........x.....oo', hat: 'x.xx..x.x.xx..x.', arp: 'xxx..x..xxx.x.x.', bass: '1..1..8.....1.8.' },
      { kick: 'x..x......x.....', snare: '........x..o....', hat: '..x.x.xx..x.x.xx', arp: 'x.x.xxxxx.x.....', bass: '1.1.....1.1..8..' }
    ],
    chorus: [
      { kick: 'x...x.x.....x...', snare: '........x.....oo', clap: '........x.......', hat: 'x.oox.x.x.oox.xx', open: '..x.......x.....', arp: 'xxxx.x.xxxx.x.x.', stab: 'x-......x-..x...', bass: '1.8.1.1.8.1.1.88' },
      { kick: 'x..x..x.....x.x.', snare: '....x.......x.oo', hat: 'x.x.xx.xx.x.xx.x', open: '......x.......x.', arp: 'x.xxx.xxx.xxx.x.', stab: 'x...x-..x...x-x-', bass: '1..1..8.11.1.18.' }
    ],
    hooks: ['x-xx..x-x-x-....', 'x-x-..xxx---x-..', 'xx..x-x-..x-x---'], tunes: ['x---..x-x-......', 'x-x-....x---x-..'],
    arp: { shape: [0, 7, 4, 8, 2, 7, 11, 4], verse: 0, chorus: 1 },
    fills: ['ssss..ss', 's.ssssss', 'hhh.lll.'], roll: { part: 'snare', every: [4, 2, 4, 1] }, forms: ['valley', 'early', 'story'], lifts: [1, 2]
  },
  blocks: { // a toy band: plucked strings, a small brass section and a glockenspiel, like block games around 2010
    name: 'Block nostalgia', bpm: [150, 156], scale: MAJOR,
    verseChords: ['0354', '0413', '0504'], chorusChords: ['0453', '3401', '4350'], buildChords: '1334',
    verse: [ // oom-pah: the bass steps, the plucks answer
      { kick: 'x.......x.......', snare: '....o.......o...', hat: 'x.o.x.o.x.o.x.o.', stab: '..x-..x-..x-..x-', bass: '1---5---1---5---' },
      { kick: 'x.......x.....x.', snare: BACKBEAT, hat: OFFBEAT, stab: '..x-..x-..x-x-x-', bass: '1---5---8---5-n-' }
    ],
    chorus: [
      { kick: FOUR, snare: BACKBEAT, hat: EIGHTHS, open: '......x.......x.', stab: '..x-..x-..x-x-..', bass: '1-..5-..1-..5-8-' },
      { kick: 'x.....x.x...x...', snare: BACKBEAT, clap: BACKBEAT, hat: SHIMMER, stab: 'x-..x-x-..x-x-..', bass: '1-1-5-5-8-8-5-n-' }
    ],
    hooks: ['x-x-x-x-x---x---', 'x---x---x-x-x-x-', 'x-x-xx--x-x-x---'], tunes: ['x---x---x---x---', 'x-x-x---x---x---'],
    arp: { shape: [0, 4, 7, 4, 9, 7, 4, 7], verse: 4, chorus: 2 },
    fills: ['s.s.h.l.', 'h.hhm.l.', 'cc.cc.s.'], roll: { part: 'clap', every: [4, 4, 2, 2] }, forms: ['classic', 'double', 'early'], lifts: [1, 2], bells: true
  },
  drift: { // a parking garage at midnight: a cowbell riff, a broken bass and tires
    name: 'Midnight drift', bpm: [142, 150], scale: PHRYGIAN,
    verseChords: ['0000', '0010', '0060'], chorusChords: ['0015', '0056', '0016'], buildChords: '0011',
    verse: [ // half as fast, heavy
      { kick: 'x.....x...x.....', snare: HALFTIME, hat: 'x.x.x.xxx.x.xxxx', bass: '1-----1---1---n-' },
      { kick: 'x..x......x..x..', snare: HALFTIME, clap: HALFTIME, hat: 'x.xxx.x.x.xxx.xx', bass: '1--1------1--5--' }
    ],
    chorus: [
      { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: 'x.xxx.xxx.xxx.xx', open: OFFBEAT, stab: 'x-..........x-..', bass: '1--1--1-1--1--n-' },
      { kick: 'x...x...x..xx...', snare: BACKBEAT, clap: '....x.......x.oo', hat: 'xxx.xxx.xxx.xxxx', open: OFFBEAT, stab: 'x-....x-........', bass: '1-1--1--1-1--5n-' }
    ],
    hooks: ['x--x--x-x--x-xx-', 'x-x--x-x-x--x-x-', 'x--x--x--x--xxx-'], tunes: ['x--x--x---------', 'x-x--x--x-------'],
    arp: { shape: [0, 7, 0, 8, 7, 0, 4, 7], verse: 0, chorus: 2 },
    fills: ['s.ssc.cc', 'c..c.ccc'], roll: { part: 'snare', every: [4, 2, 2, 1] }, forms: ['valley', 'early', 'double'], lifts: [0, 1]
  },
  trance: { // hands in the air at sunrise
    name: 'Sunrise trance', bpm: [136, 140], scale: MINOR,
    verseChords: ['0055', '0536', '0356'], chorusChords: ['5602', '0562', '3526'], buildChords: '3566',
    verse: [
      { kick: FOUR, clap: BACKBEAT, hat: OFFBEAT, bass: '.111.111.111.111' },
      { kick: FOUR, clap: BACKBEAT, hat: 'o.x.o.x.o.x.o.xo', stab: 'x..x..x...x.x...', bass: '..11..11..11..18' }
    ],
    chorus: [
      { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: SHIMMER, open: OFFBEAT, stab: 'x..x..x.x..x..x.', bass: '.111.111.111.118' },
      { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: 'x.oox.oox.oox.oo', open: OFFBEAT, stab: 'x.x..x..x.x..x..', bass: '.118.111.118.1n8' }
    ],
    hooks: ['x---x--x--x-x-x-', 'x-x-x--x-x-x--x-', 'x--x-x-x--x-x-x-'], tunes: ['x---x---x-x-x---', 'x-----x-x---x---'],
    arp: { shape: [0, 4, 7, 4, 9, 7, 11, 7], verse: 2, chorus: 1 },
    fills: ['s.s.ssss', 'c.cc.ccc'], roll: { part: 'snare', every: [4, 4, 2, 1] }, forms: ['valley', 'classic', 'double'], lifts: [0, 1, 2]
  }
};

// Song plans. All are 48 bars long, but the story is told in a different order. Fast songs get more (see grow).
// Each ends with a short goodbye that leads into the next song.
const FORMS: Record<string, [SectionKind, number][]> = {
  classic: [['intro', 4], ['verse', 8], ['build', 4], ['chorus', 8], ['break', 4], ['verse', 4], ['build', 4], ['climax', 8], ['break', 4]],
  valley: [['intro', 4], ['verse', 8], ['build', 4], ['chorus', 8], ['breakdown', 8], ['build', 4], ['climax', 8], ['break', 4]],
  early: [['intro', 4], ['chorus', 8], ['verse', 8], ['chorus', 8], ['breakdown', 4], ['build', 4], ['climax', 8], ['break', 4]],
  story: [['intro', 4], ['verse', 8], ['chorus', 8], ['verse', 8], ['breakdown', 4], ['build', 4], ['climax', 8], ['break', 4]],
  double: [['intro', 4], ['verse', 8], ['chorus', 8], ['verse', 4], ['chorus', 8], ['build', 4], ['climax', 8], ['break', 4]]
};

// 48 bars go by quickly in a fast song. So that every Endless song lasts at least about 1:35, extra parts are
// added after its last chorus. The number says how many 4-bar phrases are missing.
// V v = verse of 8 or 4 bars, C = chorus, B = build, R = bridge, k = short break
const PARTS: Record<string, [SectionKind, number]> = { V: ['verse', 8], v: ['verse', 4], C: ['chorus', 8], B: ['build', 4], R: ['break', 8], k: ['break', 4] };
const EXTRA = [[''], ['v'], ['V', 'R'], ['vC', 'Rv'], ['VC', 'RC'], ['VBC', 'kVC'], ['kVBC', 'RVC'], ['RVBC', 'CVBC'], ['CkVBC', 'RVBCv'], ['CRVBC', 'VBCRC']];
function grow(rng: Rng, form: [SectionKind, number][], bpm: number): [SectionKind, number][] {
  const missing = Math.min(EXTRA.length - 1, Math.max(0, Math.ceil((97 * bpm) / 960) - 12)); // a phrase lasts 960 / bpm seconds
  const at = form.findLastIndex(([kind]) => kind === 'chorus') + 1;
  return [...form.slice(0, at), ...[...pick(rng, EXTRA[missing])].map((c) => PARTS[c]), ...form.slice(at)];
}

// A picked song is longer, so it has room for a different second verse, a bridge and a double climax.
// It starts from a short plan and grows, one idea at a time, until it has enough 4-bar phrases.
function pickedForm(rng: Rng, phrases: number): [SectionKind, number][] {
  const has: Record<string, number> = { intro: 1, verse: 2, chorus: 2, verse2: 1, bridge: 2, rise: 1, climax: 2 }; // 11 phrases
  const ideas: [string, number][] = [['verse2', 1], ['chorus2', 2], ['build', 1], ['build2', 1], ['break', 1], ['climax', 2], ['breakdown', 1],
    ['breakdown', 1], ['chorus', 2], ['chorus2', 2], ['verse', 2], ['verse2', 2], ['breakdown2', 1], ['intro', 1]];
  // Songs grow in a slightly different order
  for (const i of [2, 5, 8]) if (rng() < 0.5) [ideas[i], ideas[i + 1]] = [ideas[i + 1], ideas[i]];
  let left = phrases - 11;
  for (const [name, more] of ideas) if (more <= left) { has[name] = (has[name] ?? 0) + more; left -= more; }
  const order: [string, SectionKind][] = [['intro', 'intro'], ['verse', 'verse'], ['build', 'build'], ['chorus', 'chorus'], ['break', 'break'], ['verse2', 'verse'], ['build2', 'build'],
    ['chorus2', 'chorus'], ['breakdown2', 'break'], ['bridge', 'break'], ['breakdown', 'breakdown'], ['rise', 'build'], ['climax', 'climax']];
  return order.flatMap(([name, kind]) => { // nothing is longer than 8 bars, so a long part becomes two that differ
    const parts: [SectionKind, number][] = [];
    for (let n = has[name] ?? 0; n > 0; n -= 2) parts.push([kind, Math.min(n, 2) * 4]);
    return parts;
  });
}

const ENDINGS = ['x---x---x-------', 'x-x-x---x-------', 'x--x--x-x-------'];
const FIRST = ['Neon', 'Cursed', 'Midnight', 'Turbo', 'Pixel', 'Lunar', 'Haunted', 'Sugar', 'Electric', 'Cosmic', 'Velvet', 'Wobbly', 'Golden', 'Daring', 'Thunder', 'Crystal', 'Runaway', 'Paper'];
const SECOND = ['Mushroom', 'Token', 'Wizard', 'Castle', 'Joystick', 'Moonwalk', 'Hammer', 'Lantern', 'Dungeon', 'Highway', 'Potion', 'Ghost', 'Comet', 'Rocket', 'Dragon', 'Arcade', 'Parade', 'Rooftop'];

interface MelodyNote { step: number; len: number; degree: number }
interface Song {
  index: number; seed: number; title: string; first: string; second: string; style: StyleId; bpm: number; key: number; lift: number;
  form: [SectionKind, number][];
  chords: { verse: string; chorus: string; bridge: string };
  groove: number; // which groove comes first
  rhythm: string; // of the first bar of the hook
  motif: MelodyNote[]; // the first bar of the hook: the seed of every tune in the song
  hook: MelodyNote[]; // four bars
  verse: MelodyNote[]; // eight bars
  more: { hook: MelodyNote[]; verse: MelodyNote[]; bridge: MelodyNote[] } | null; // long songs only: new versions for later in the song
}

// Reads "x--x..." as [start, length] pairs.
function readRhythm(pattern: string): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '.' || pattern[i] === '-') continue;
    let len = 1;
    while (pattern[i + len] === '-') len++;
    out.push([i, len]);
  }
  return out;
}

// ---------- Tunes ----------
// One small idea (the motif) is repeated, moved, turned upside down and slowed down.
// Hearing the same idea in new clothes is what makes a song feel composed.

const isChordTone = (degree: number, chord: number) => [0, 2, 4].includes((((degree - chord) % 7) + 7) % 7);
const onChord = (degree: number, chord: number) => [0, 1, -1].map((d) => degree + d).find((d) => isChordTone(d, chord))!;
const move = (notes: MelodyNote[], by: number) => notes.map((n) => ({ ...n, degree: n.degree + by }));
const later = (notes: MelodyNote[], by: number) => notes.map((n) => ({ ...n, step: n.step + by }));
const flip = (notes: MelodyNote[]) => notes.map((n) => ({ ...n, degree: 2 * notes[0].degree - n.degree }));
// The ups and downs of a tune, in another rhythm
const recast = (notes: MelodyNote[], rhythm: string): MelodyNote[] => readRhythm(rhythm).map(([step, len], i) => ({ step, len, degree: notes[i % notes.length].degree }));
const firstHalf = (notes: MelodyNote[]) => notes.filter((n) => n.step < 8).map((n) => ({ ...n, len: Math.min(n.len, 8 - n.step) }));
const slower = (notes: MelodyNote[]) => firstHalf(notes).map((n) => ({ step: n.step * 2, len: n.len * 2, degree: n.degree }));

// Puts one bar in singing range, with every beat and every long note on the chord.
function settle(notes: MelodyNote[], chord: number, bar = 0): MelodyNote[] {
  const all = notes.map((n) => n.degree);
  const by = Math.max(0, -Math.min(...all)) || Math.min(0, 10 - Math.max(...all));
  let before = -9;
  return later(notes.map((n) => {
    let degree = n.degree + by;
    if (n.step % 4 === 0 || n.len > 2) {
      degree = onChord(degree, chord);
      // Moving here would only repeat the last note, so step the other way if the chord allows it
      if (degree === before && degree !== n.degree + by) degree = [degree + 2, degree - 2].find((d) => d >= 0 && isChordTone(d, chord)) ?? degree;
    }
    before = degree;
    return { ...n, degree };
  }), bar * 16);
}

// Walks step by step to a resting note. An open ending asks a question, a closed one answers it.
function ending(rhythm: string, from: number, chord: number, open: boolean): MelodyNote[] {
  const goals = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => isChordTone(d, chord));
  const best = goals.filter((d) => (open ? [4, 1] : [0, 2]).includes(d % 7));
  const goal = (best.length ? best : goals).reduce((a, b) => (Math.abs(b - from) < Math.abs(a - from) ? b : a));
  const side = from >= goal ? 1 : -1;
  const spots = readRhythm(rhythm);
  return spots.map(([step, len], i) => ({ step, len, degree: goal + side * (spots.length - 1 - i) }));
}

function writeMotif(rng: Rng, rhythm: string): MelodyNote[] {
  for (;;) {
    let degree = pick(rng, [2, 4, 4, 7]), leap = 0;
    const notes = readRhythm(rhythm).map(([step, len], i) => {
      // After a big jump the tune steps back, the way singers do
      const by = i === 0 ? 0 : leap ? -Math.sign(leap) : pick(rng, [-3, -2, -1, -1, 0, 1, 1, 2, 3, 4]);
      leap = Math.abs(by) > 2 ? by : 0;
      degree += by;
      return { step, len, degree };
    });
    const all = notes.map((n) => n.degree), span = Math.max(...all) - Math.min(...all);
    if (span >= 3 && span <= 7) return notes; // not flat, not wild
  }
}

function writeHook(rng: Rng, motif: MelodyNote[], other: string, chords: number[]): MelodyNote[] {
  const answer = recast(flip(motif), other);
  const plan = pick(rng, [
    [motif, answer, motif], // idea, answer, idea
    [motif, move(motif, pick(rng, [-1, 1, 2])), motif], // the idea again, a little higher or lower
    [motif, motif, answer]
  ]);
  const bars = plan.flatMap((notes, bar) => settle(notes, chords[bar], bar));
  return [...bars, ...settle(ending(pick(rng, ENDINGS), bars.at(-1)!.degree, chords[3], false), chords[3], 3)];
}

// Begins like the hook, then climbs higher instead of answering the same way
function writeSecondHook(rng: Rng, hook: MelodyNote[], motif: MelodyNote[], rhythm: string, chords: number[]): MelodyNote[] {
  const bars = [...hook.filter((n) => n.step < 32), ...settle(move(recast(motif, rhythm), 2), chords[2], 2)];
  return [...bars, ...settle(ending(pick(rng, ENDINGS), bars.at(-1)!.degree, chords[3], true), chords[3], 3)];
}

// The idea at half speed and lower down. Four bars ask a question, four bars answer it.
function writeVerse(rng: Rng, motif: MelodyNote[], rhythms: string[], chords: number[]): MelodyNote[] {
  const slow = move(slower(motif), -2);
  const reply = move(recast(motif, pick(rng, rhythms)), -2);
  const close = pick(rng, ENDINGS);
  const out: MelodyNote[] = [];
  [slow, reply, slow, null, slow, reply, move(slow, 1), null].forEach((notes, bar) => {
    const chord = chords[bar % 4];
    out.push(...settle(notes ?? ending(close, out.at(-1)!.degree, chord, bar === 3), chord, bar));
  });
  return out;
}

// ---------- Planning ----------

const speed = (id: StyleId) => (STYLES[id].bpm[0] + STYLES[id].bpm[1]) / 2;

// The styles that suit a vibe, or all of them
const stylesFor = (vibe?: Mood) => (Object.keys(STYLES) as StyleId[]).filter((id) => !vibe || vibeOf(speed(id)) === vibe);

// The biggest speed change that could happen from one style to the next
const biggestJump = (from: StyleId, to: StyleId) => {
  const [low, high] = STYLES[to].bpm;
  return Math.max(...STYLES[from].bpm.flatMap((bpm) => [low, high].map((end) => Math.abs((end + Math.min(high, Math.max(low, bpm))) / 2 - bpm))));
};

// How badly one style follows another. 0 is fine
const roughness = (from: StyleId, to: StyleId) => (from === to ? 1000 : Math.max(0, Math.abs(speed(to) - speed(from)) - 25) + 20 * Math.max(0, biggestJump(from, to) - 29));
let table: number[][] | null = null; // worked out once, because the search below asks thousands of times

// All these styles once, shuffled, then moved around a little so the speed never jumps wildly.
function fillBag(rng: Rng, last: StyleId | null, styles: StyleId[]): StyleId[] {
  const all = stylesFor();
  const rough = table ??= all.map((from) => all.map((to) => roughness(from, to)));
  const order = styles.map((id) => all.indexOf(id)); // numbers, because they are quicker to look up
  const speeds = styles.map(speed), slowest = Math.min(...speeds), fastest = Math.max(...speeds);
  // The very fastest and slowest styles have few neighbours, so ending on one would leave the next bag stuck
  const badEnd = all.map((id) => (speed(id) === slowest || speed(id) === fastest ? 5 : 0));
  const harsh = () => {
    let sum = badEnd[order[order.length - 1]] + (last ? rough[all.indexOf(last)][order[0]] : 0);
    for (let i = 1; i < order.length; i++) sum += rough[order[i - 1]][order[i]];
    return sum;
  };
  const take = (from: number, to: number) => order.splice(to, 0, order.splice(from, 1)[0]);
  const place = () => Math.floor(rng() * order.length);
  for (let i = order.length - 1; i > 0; i--) take(Math.floor(rng() * (i + 1)), order.length - 1);
  let now = harsh();
  for (let i = 0; i < 20000 && now > 0; i++) {
    const from = place(), to = place();
    take(from, to);
    const next = harsh();
    if (next <= now || (next < now + 12 && rng() < 0.05)) now = next; // a small step back now and then finds a way out of a corner
    else take(to, from);
  }
  return order.map((i) => all[i]);
}

// Songs that share most of their notes flow into each other.
function nextKey(rng: Rng, before: Song | null, scale: number[]): number {
  const keys = [-5, -4, -3, -2, -1, 0, 1, 2, 3];
  if (!before) return pick(rng, keys);
  const notes = (key: number, list: number[]) => list.map((n) => (n + key + 24) % 12);
  const old = notes(before.key + before.lift, STYLES[before.style].scale);
  const shared = keys.map((key) => notes(key, scale).filter((n) => old.includes(n)).length);
  const enough = Math.min(5, Math.max(...shared));
  return pick(rng, keys.filter((_, i) => shared[i] >= enough));
}

// Endless with Speed climb: every song is a little faster, until it can't get much faster.
function climbTo(index: number, vibe?: Mood): number {
  const speeds = stylesFor(vibe).flatMap((id) => STYLES[id].bpm);
  return Math.min(200, Math.max(...speeds), Math.min(...speeds) + index * (vibe === 'groovy' ? 4 : 6));
}
// The style that feels at home at this speed. If several do, the one not heard for the longest time.
function styleNear(rng: Rng, bpm: number, styles: StyleId[], heard: StyleId[]): StyleId {
  const off = (id: StyleId) => Math.max(0, STYLES[id].bpm[0] - bpm, bpm - STYLES[id].bpm[1]);
  const free = styles.filter((id) => id !== heard.at(-1));
  const least = Math.min(...free.map(off));
  const close = free.filter((id) => off(id) <= Math.max(least, 4));
  const oldest = Math.min(...close.map((id) => heard.lastIndexOf(id)));
  return pick(rng, close.filter((id) => heard.lastIndexOf(id) === oldest));
}

function planSong(seed: number, index: number, style: StyleId, before: Song | null, bpm = 0, info?: SongInfo): Song {
  const rng = makeRng(mix(seed, index, 77));
  const s = STYLES[style];
  const used = before ? [before.chords.verse, before.chords.chorus] : [];
  const verse = pickNew(rng, s.verseChords, used), chorus = pickNew(rng, s.chorusChords, used);
  const bridge = pickNew(rng, [...s.verseChords, ...s.chorusChords], [verse, chorus]);
  const free = s.bpm[0] + rng() * (s.bpm[1] - s.bpm[0]);
  const near = before ? Math.min(s.bpm[1], Math.max(s.bpm[0], before.bpm)) : free; // lean towards the last song's speed
  const rhythm = pickNew(rng, s.hooks, before ? [before.rhythm] : []);
  const motif = settle(writeMotif(rng, rhythm), Number(chorus[0]));
  const first = pickNew(rng, FIRST, before ? [before.first] : []), second = pickNew(rng, SECOND, before ? [before.second] : []);
  const song: Song = {
    index, seed: mix(seed, index, 9), style, rhythm, motif, first, second,
    title: info?.title ?? `${first} ${second}`,
    bpm: bpm || Math.round((free + near) / 2),
    key: nextKey(rng, before, s.scale),
    lift: pick(rng, s.lifts),
    form: FORMS[pick(rng, s.forms)],
    chords: { verse, chorus, bridge },
    groove: rng() < 0.5 ? 0 : 1,
    hook: writeHook(rng, motif, pickNew(rng, s.hooks, [rhythm]), [...chorus].map(Number)),
    verse: writeVerse(rng, motif, s.tunes, [...verse].map(Number)),
    more: null
  };
  const short = song.form;
  song.form = info ? [...pickedForm(rng, playBars(info.bpm, info.seed) / 4), ['outro', ringBars(info.bpm)]] : grow(rng, short, song.bpm);
  if (song.form.length > short.length || info) { // room for more ideas
    song.more = {
      hook: writeSecondHook(rng, song.hook, motif, pickNew(rng, s.hooks, [rhythm]), [...chorus].map(Number)),
      verse: writeVerse(rng, recast(flip(motif), pick(rng, s.hooks)), s.tunes, [...verse].map(Number)),
      bridge: writeVerse(rng, move(recast([...motif].reverse(), pick(rng, s.tunes)), 3), s.tunes, [...bridge].map(Number))
    };
  }
  return song;
}

export class SongWriter {
  private sections: Section[] = [];
  private base = 0; // sections before this one have been thrown away
  private bag: StyleId[] = []; // styles still waiting for their turn
  private song: Song | null = null; // being written now
  private coming: Song | null = null; // planned early, so this song can lead into it
  private place = 0; // how far we are in the song's plan
  private heard: StyleId[] = []; // the latest styles, for Speed climb

  // When a picked song is completely over. Endless never is.
  readonly endsAt: number;

  constructor(readonly seed: number, readonly plan: Plan = {}) {
    const info = plan.song;
    this.endsAt = info ? 0 : Infinity;
    if (!info) return;
    const song = this.song = planSong(info.seed, 0, info.style, null, info.bpm, info);
    // Added up the same way as the sections, so it is exactly where the last one ends
    for (const [, bars] of song.form) this.endsAt += bars * 16 * (60 / song.bpm / 4);
  }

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

  private planNext(before: Song | null): Song {
    const index = before ? before.index + 1 : 0;
    const { vibe, climb } = this.plan;
    if (climb) {
      const bpm = climbTo(index, vibe);
      const style = styleNear(makeRng(mix(this.seed, index, 5)), bpm, stylesFor(vibe), this.heard);
      this.heard = [...this.heard, style].slice(-30);
      return planSong(this.seed, index, style, before, bpm);
    }
    if (!this.bag.length) this.bag = fillBag(makeRng(mix(this.seed, index, 5)), before?.style ?? null, stylesFor(vibe));
    return planSong(this.seed, index, this.bag.shift()!, before);
  }

  private write(index: number): Section {
    const start = this.sections.at(-1)?.end ?? 0;
    if (this.plan.song) {
      const song = this.song!;
      return this.place < song.form.length ? writeSection(song, this.place++, null, index, start) : silence(song, index, start);
    }
    if (!this.song || this.place === this.song.form.length) {
      this.song = this.coming ?? this.planNext(null);
      this.coming = this.planNext(this.song);
      this.place = 0;
    }
    return writeSection(this.song, this.place++, this.coming, index, start);
  }
}

// ---------- Writing one section ----------

const TOMS: Record<string, number> = { h: 52, m: 47, l: 42 };
// The chord that wants to go home
const turn = (scale: number[]) => (scale[6] === 11 ? 4 : 6);

// What comes after the end of a picked song. The game looks ahead, so there must always be something to find.
function silence(song: Song, index: number, start: number): Section {
  const step = 60 / song.bpm / 4, bars = 4;
  const harmony: Bar[] = Array.from({ length: bars }, () => ({ key: song.key + song.lift, scale: STYLES[song.style].scale, chord: 0 }));
  return { index, song: song.index, title: song.title, style: song.style, kind: 'outro', bars, bpm: song.bpm, step, start, end: start + bars * 16 * step, harmony, events: [] };
}

// coming is the next song, or null for a picked song: nothing follows it
function writeSection(song: Song, place: number, coming: Song | null, index: number, start: number): Section {
  const [kind, bars] = song.form[place];
  const style = STYLES[song.style];
  const rng = makeRng(mix(song.seed, place));
  const goodbye = place === song.form.length - 1 ? coming : null;
  const next = song.form[place + 1]?.[0] ?? 'intro';
  const again = song.form.slice(0, place).filter(([k]) => k === kind).length; // 1 for the second verse
  const big = kind === 'chorus' || kind === 'climax';
  // The goodbye already moves halfway to the next song's speed
  const bpm = goodbye ? Math.round((song.bpm + goodbye.bpm) / 2) : song.bpm;
  const step = 60 / bpm / 4;

  // The key and chord of every bar
  const chords = kind === 'outro' ? '0' : kind === 'build' ? style.buildChords : kind === 'break' ? song.chords.bridge : big || kind === 'breakdown' ? song.chords.chorus : song.chords.verse;
  const key = song.key + (kind === 'climax' || kind === 'outro' || goodbye ? song.lift : 0);
  const harmony: Bar[] = Array.from({ length: bars }, (_, bar) => ({ key, scale: style.scale, chord: Number(chords[bar % chords.length]) }));
  // The last bar before a new key already belongs to it, so the change feels expected
  if (goodbye) harmony[bars - 1] = { key: goodbye.key, scale: STYLES[goodbye.style].scale, chord: turn(STYLES[goodbye.style].scale) };
  if ((next === 'climax' && !big) || next === 'outro') harmony[bars - 1] = { key: song.key + song.lift, scale: style.scale, chord: turn(style.scale) };

  const events: SongEvent[] = [];
  const add = (part: Part, at: number, len: number, pitch = 0, vel = 1) =>
    events.push({ part, step: at, time: start + at * step, dur: len * step, pitch, vel });
  const note = (bar: number, degree: number, base: number) => {
    const { key, scale } = harmony[bar];
    return base + key + scale[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7);
  };
  const power = kind === 'climax' ? 1.12 : big ? 1 : 0.78; // quieter verses make the chorus feel big
  const root = (bar: number) => (harmony[bar].chord > 4 ? harmony[bar].chord - 7 : harmony[bar].chord);

  const drums = (bar: number, g: Groove, use: (keyof Groove)[]) => {
    const play = (name: keyof Groove, part: Part) => {
      if (use.includes(name)) [...(g[name] ?? '')].forEach((c, i) => { if (c !== '.') add(part, bar * 16 + i, 1, TOMS[c] ?? 0, (c === 'o' ? 0.45 : 1) * power); });
    };
    play('kick', 'kick'); play('snare', 'snare'); play('clap', 'clap'); play('tom', 'tom'); play('hat', 'hat'); play('open', 'openhat');
  };
  // Drums that announce the next phrase: half a bar, or only the last beat for a small one
  const fill = (bar: number, small = false) => {
    const from = bar * 16 + (small ? 12 : 8);
    for (let i = events.length - 1; i >= 0; i--) { // the normal beat makes room
      if (events[i].step >= from && ['snare', 'clap', 'tom'].includes(events[i].part)) events.splice(i, 1);
    }
    [...pick(rng, style.fills)].forEach((c, i) => {
      if (c === '.' || (small && i < 4)) return;
      add(c === 's' ? 'snare' : c === 'c' ? 'clap' : 'tom', bar * 16 + 8 + i, 1, TOMS[c] ?? 0, (0.5 + i * 0.07) * (small ? 0.8 : 1));
    });
  };
  const beat = (bar: number, g: Groove) => {
    drums(bar, g, ['kick', 'snare', 'clap', 'tom', 'hat', 'open']);
    if (bar === bars - 1) fill(bar);
    else if (bar % 4 === 3) fill(bar, true);
  };
  const bass = (bar: number, pattern: string) => {
    for (const [i, len] of readRhythm(pattern)) {
      const c = pattern[i], after = harmony[bar + 1];
      const degree = c === '8' ? root(bar) + 7 : c === '5' ? root(bar) + 4 : c === 'n' && after?.key === harmony[bar].key ? root(bar + 1) - 1 : root(bar);
      add('bass', bar * 16 + i, len, note(bar, degree, 36), (i % 4 === 0 ? 1 : 0.85) * power);
    }
  };
  // The notes of a chord, folded into the octave below "top" so chords glide into each other
  const chord = (bar: number, top: number) => {
    const c = harmony[bar].chord, tones = [0, 2, 4];
    // A fourth note adds colour: the seventh, or the ninth where a seventh would rub
    if (style.rich) tones.push(note(bar, c + 6, 0) - note(bar, c, 0) === 10 ? 6 : 8);
    return tones.map((d) => top - ((top - note(bar, c + d, 0) + 120) % 12));
  };
  const pad = (bar: number, vel: number) => chord(bar, 64).forEach((p) => add('pad', bar * 16, 16, p, vel));
  const stab = (bar: number, pattern = '', vel = 1) => {
    // Guitars play one low power chord, the others play every note of the chord
    const pitches = style.guitar ? [note(bar, root(bar), 48)] : chord(bar, 71);
    for (const [i, len] of readRhythm(pattern)) for (const p of pitches) add('stab', bar * 16 + i, len, p, (i % 4 === 0 ? 1 : 0.85) * vel * power);
  };
  const arp = (bar: number, vel: number, every: number, pattern?: string) => {
    if (pattern) { // broken up: the shape carries on from the last hit
      readRhythm(pattern).forEach(([i], n) => add('arp', bar * 16 + i, 1, note(bar, root(bar) + style.arp.shape[(n + bar * 3) % 8], 60), i % 4 === 0 ? vel : vel * 0.8));
      return;
    }
    for (let i = 0; every && i < 16; i += every) add('arp', bar * 16 + i, every, note(bar, root(bar) + style.arp.shape[(i / every) % 8], 60), i % 4 === 0 ? vel : vel * 0.75);
  };
  const sing = (part: Part, notes: MelodyNote[], vel: number, base = 60) => {
    for (const n of notes) add(part, n.step, n.len, note(Math.floor(n.step / 16), n.degree, base), n.step % 4 === 0 ? vel : vel * 0.88);
  };
  // Two notes at the very end that lead into the first note of the next section
  const pickup = (tune: MelodyNote[]) => {
    const goal = next === 'outro' ? 7 : (goodbye ? goodbye.motif : next === 'verse' ? song.verse : song.hook)[0].degree;
    const at = bars * 16 - 4;
    const kept = tune.filter((n) => n.step < at).map((n) => ({ ...n, len: Math.min(n.len, at - n.step) }));
    return [...kept, { step: at, len: 2, degree: onChord(Math.max(1, goal - 2), harmony[bars - 1].chord) }, { step: at + 2, len: 2, degree: goal ? goal - 1 : 1 }];
  };
  // A quiet second voice that moves while the tune holds still
  const counter = (first: number, vel: number) => {
    let degree = 2;
    for (let bar = first; bar < bars; bar++) for (const [i, len] of [[4, 6], [12, 4]]) {
      const near = [-2, -1, 0, 1, 2, 3, 4, 5].filter((d) => isChordTone(d, harmony[bar].chord) && d !== degree);
      degree = near.reduce((a, b) => (Math.abs(b - degree) < Math.abs(a - degree) ? b : a));
      add('counter', bar * 16 + i, len, note(bar, degree, 60), vel);
    }
  };
  const eachBar = (f: (bar: number) => void) => { for (let bar = 0; bar < bars; bar++) f(bar); };
  const singer: Part = style.bells ? 'bell' : 'lead'; // who sings in the quiet parts

  if (kind !== 'break' && kind !== 'outro') add('crash', 0, 16, 0, big ? 1 : kind === 'breakdown' ? 0.4 : 0.6);
  switch (kind) {
    case 'intro': {
      const g = style.verse[song.groove];
      eachBar((bar) => {
        const late = bar >= bars / 2;
        drums(bar, g, late ? ['kick', 'snare', 'clap', 'tom', 'hat'] : ['kick', 'hat']);
        arp(bar, 0.5 + (bar / bars) * 0.4, 2);
        pad(bar, 0.5);
        if (late) bass(bar, g.bass);
      });
      // A first taste of the hook
      sing(singer, pickup([bars - 2, bars - 1].flatMap((bar) => settle(firstHalf(song.motif), harmony[bar].chord, bar))), 0.65);
      break;
    }
    case 'verse': {
      const g = style.verse[(song.groove + again) % 2];
      eachBar((bar) => {
        beat(bar, g);
        bass(bar, g.bass);
        stab(bar, g.stab, 0.7);
        arp(bar, 0.4, song.more && again ? style.arp.verse || 4 : style.arp.verse, g.arp);
        if (bar >= bars - 4) pad(bar, 0.5);
      });
      // Later verses of a long song have their own tune and a quiet second voice
      const tune = song.more && again % 2 ? song.more.verse : song.verse;
      if (song.more && again) counter(0, 0.55);
      if (song.more && again > 2) sing('bell', tune.filter((n) => n.step % 8 === 0 && n.step < bars * 16), 0.5, 72);
      // A short verse sings only the answer
      sing('lead', pickup(bars === 8 ? tune : later(tune.filter((n) => n.step >= 64), -64)), 0.8);
      break;
    }
    case 'build': {
      const { part, every } = style.roll;
      const bit = recast(song.motif, 'x-x-');
      // Later builds of a long song start from another idea: the hook upside down, then the bridge
      const head = firstHalf(!song.more || !again ? song.motif : again === 1 ? flip(song.motif) : song.more.bridge);
      eachBar((bar) => {
        pad(bar, 0.5 + bar * 0.12);
        if (song.more && again) arp(bar, 0.3 + bar * 0.05, 2);
        // The drum roll speeds up
        for (let i = 0; i < 16; i += every[bar]) add(part, bar * 16 + i, 1, part === 'tom' ? [42, 47, 47, 52][bar] : 0, 0.35 + (bar * 16 + i) / 110);
        if (bar < 3) for (let i = 0; i < 16; i += 4) add('kick', bar * 16 + i, 1);
        bass(bar, bar < 3 ? '1.1.1.1.1.1.1.1.' : '1.1.1.1.1.......');
        // The start of the hook climbs, breaks into smaller pieces, then runs up to the chorus
        const line = bar < 2 ? [...move(head, bar), ...later(move(head, bar + 1), 8)]
          : bar === 2 ? [0, 1, 2, 3].flatMap((k) => later(move(bit, k), k * 4))
          : [0, 1, 2, 3, 4, 5].map((k) => ({ step: k * 2, len: 2, degree: root(bar) + k }));
        sing('lead', settle(line, harmony[bar].chord, bar), 0.6 + bar * 0.1);
      });
      add('riser', 0, bars * 16, 0, 1);
      break;
    }
    case 'chorus':
    case 'climax': {
      const top = kind === 'climax';
      const normal = style.chorus[(song.groove + (top ? 1 : 0)) % 2];
      const g = top ? { ...normal, hat: normal.hat.replaceAll('.', 'o') } : normal; // a shaker fills every gap
      eachBar((bar) => {
        beat(bar, g);
        bass(bar, g.bass);
        stab(bar, g.stab);
        pad(bar, 0.8 * power);
        arp(bar, 0.5 * power, style.arp.chorus, g.arp);
      });
      sing('lead', song.hook, power);
      // The second half usually repeats the hook. Later choruses of a long song climb higher instead.
      const second = later(song.more && (top ? next === 'climax' : again % 2) ? song.more.hook : song.hook, 64);
      if (next !== 'outro') sing('lead', second, power);
      else { // the last bar leads home
        const last = bars - 1, from = last * 16;
        sing('lead', pickup([...second.filter((n) => n.step < from), ...settle(later(second.filter((n) => n.step >= from), -from), harmony[last].chord, last)]), power);
      }
      if (song.more && again && !top) counter(again % 2 ? 4 : 0, 0.6);
      if (song.more && again > 1 && !top) sing('bell', song.hook.filter((n) => n.step % 4 === 0), 0.55, 72);
      if (top) { // everything the song has: a second voice, bells and one more crash
        counter(0, 0.8);
        if (style.bells || again) sing('bell', later(song.hook, 64).filter((n) => n.step % 4 === 0), 0.7, 72);
        add('crash', 64, 16, 0, 0.8);
      }
      break;
    }
    case 'break': {
      if (bars === 8) { // the bridge of a long song: new chords, a new tune and half as many drums
        const g = style.verse[song.groove];
        eachBar((bar) => {
          const late = bar >= 4;
          pad(bar, 0.9);
          drums(bar, { ...g, kick: 'x...............', snare: HALFTIME }, late ? ['kick', 'snare', 'hat'] : ['kick', 'hat']);
          bass(bar, late ? '1---..1-5-----n-' : '1---------------');
          arp(bar, 0.45, late ? 2 : 4);
        });
        counter(4, 0.7);
        fill(bars - 1);
        sing('lead', pickup(song.more?.bridge ?? song.verse), 0.85);
        break;
      }
      const held: MelodyNote[] = []; // long, floating notes: perfect for holds
      eachBar((bar) => {
        pad(bar, 1);
        arp(bar, 0.45, 2);
        if (bar >= 2) drums(bar, style.verse[song.groove], ['hat']);
        for (const half of [0, 1]) held.push(...settle([{ step: half * 8, len: 7, degree: song.motif[(bar * 2 + half + (song.more ? again * 3 : 0)) % song.motif.length].degree + (song.more && again ? 2 : 0) }], harmony[bar].chord, bar));
      });
      bass(2, '1---------------');
      bass(3, '1-------1---5---');
      fill(bars - 1, true);
      sing('lead', pickup(held), 0.8);
      break;
    }
    case 'breakdown': {
      // The hook nearly on its own, so the climax hits harder
      eachBar((bar) => {
        pad(bar, 1);
        const late = bar >= bars / 2;
        arp(bar, 0.4, late ? 2 : 4);
        if (late) { bass(bar, '1-------1---5---'); drums(bar, style.verse[song.groove], ['hat']); }
      });
      if (bars > 4) counter(4, 0.8);
      fill(bars - 1, true);
      sing(singer, pickup(bars > 4 ? [...song.hook, ...later(song.hook, 64)] : song.hook), 0.7);
      break;
    }
    case 'outro': {
      // Everybody plays the home chord once and lets it ring
      const all = bars * 16;
      const ring = (part: Part, pitch: number, vel: number) => events.push({ part, step: 0, time: start, dur: all * step, pitch, vel, fade: true });
      add('kick', 0, 1, 0, 1.1);
      add('snare', 0, 1, 0, 0.8);
      add('crash', 0, 16, 0, 1.1);
      ring('bass', note(0, 0, 36), 1);
      for (const p of chord(0, 64)) ring('pad', p, 1.3);
      for (const p of style.guitar ? [note(0, 0, 48)] : chord(0, 71)) ring('stab', p, 1);
      for (const degree of [7, 9, 11]) ring('bell', note(0, degree, 60), 0.6);
      add('lead', 0, 8, note(0, 7, 60), 1);
      break;
    }
  }

  events.sort((a, b) => a.step - b.step);
  return { index, song: song.index, title: song.title, style: song.style, kind, bars, bpm, step, start, end: start + bars * 16 * step, harmony, events };
}
