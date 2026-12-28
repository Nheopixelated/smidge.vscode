// Seven famous old tunes, written as text. The composers died long ago, so everybody may use them.
//
// How to read a tune: | stands between two bars, and the words share the bar evenly.
// Four words are four beats, eight words are twice as fast, sixteen twice as fast again.
//   B4 = play this note (the number is the octave)   - = keep it ringing   . = silence
// Chords work the same way: "Am" lasts the whole bar, "Am E7" half a bar each.
//   m = minor, 7 = with a seventh, 5 = only two notes, + and dim = tense ones that want to move on
//
// Drums, bass, stab and arp are the same little pictures as in song.ts: one letter for each sixteenth.
// x = hit, o = soft hit. In bass and arp the letter picks a note of the chord: 1, 3, 5, 8 = the 1 but higher, 0 = the 3 but higher
import type { SectionKind } from './song';

export interface Beat { kick?: string; snare?: string; clap?: string; hat?: string; open?: string; tom?: string }
export interface TunePart {
  kind: SectionKind;
  bars: number;
  chords: string; // starts again when it is over, and so do the little pictures
  lead?: string; bell?: string; counter?: string; // the tune, the same but calm, and a second voice
  run?: string; // a fast tune for the arp, while the lead only sings its main notes
  bass?: string; stab?: string; arp?: string;
  pad?: number; // how loud the soft chords are
  beat?: Beat;
  fill?: string; // drums for the last half bar
  low?: string; // the bass stays on this note, whatever the chord
  bpm?: number; // only if it differs from the song
}
export interface Tune { home: string; parts: TunePart[] } // home = the last chord

// The same tune, some octaves higher
const up = (tune: string, by = 1) => tune.replace(/\d/g, (n) => String(Number(n) + by));
// At half speed: every bar becomes two
const slow = (tune: string) => tune.split('|').map((bar) => {
  const words = bar.trim().split(/\s+/), half = words.length / 2;
  return `${words.slice(0, half).join(' ')} | ${words.slice(half).join(' ')}`;
}).join(' | ');
// Only every second note, held twice as long
const calmer = (tune: string) => tune.split('|').map((bar) => bar.trim().split(/\s+/).map((word, i) => (i % 2 ? '-' : word)).join(' ')).join(' | ');
const join = (...tunes: string[]) => tunes.join(' | ');
// Silent for some bars, then the picture for just as many bars
const after = (bars: number, picture: string) => '.'.repeat(bars * 16) + picture.repeat((bars * 16) / picture.length);

const BACKBEAT = '....x.......x...';
const HALFTIME = '........x.......';
const FOUR = 'x...x...x...x...';
const OFFBEAT = '..x...x...x...x.';
const EIGHTHS = 'x.x.x.x.x.x.x.x.';
const SHIMMER = 'xoxoxoxoxoxoxoxo';
const ROLL = 'x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx'; // four bars, faster and faster

// ---------- In the Hall of the Mountain King, Edvard Grieg (1875), B minor ----------
// Trolls on tiptoe. The same little tune again and again, louder and faster until everything falls over.
const KING = `B3 C#4 D4 E4 F#4 D4 F#4 -   | F4 C#4 F4 - E4 C4 E4 - |
              B3 C#4 D4 E4 F#4 D4 F#4 B4  | A4 F#4 D4 F#4 A4 - - -`;
const KING_CHORDS = 'Bm | B5 | Bm | D';
const TROLLS = `F#4 G#4 A#4 B4 C#5 A#4 C#5 - | D5 A#4 D5 - C#5 A#4 C#5 - |
                F#4 G#4 A#4 B4 C#5 A#4 C#5 - | D5 A#4 D5 - C#5 - - -`;
const TROLL_CHORDS = 'F# | D+ F# | F# | D+ F#';
const KING_LAST = `B4 C#5 D5 E5 F#5 D5 F#5 -  | F5 C#5 F5 - E5 C5 E5 - |
                   B4 C#5 D5 E5 F#5 D5 F#5 B5 | F#5 D5 F#5 B5 B4 - - -`;
const STOMP = `B3 A3 G3 F#3 B3 A3 G3 F#3 | B3 A3 G3 F#3 B3 A3 G3 F#3 |
               B3 A3 G3 F#3 B3 A3 G3 F#3 | D4 C#4 B3 A3 D4 C#4 B3 A3`;
const RUN = 'B4 C#5 D5 E5 F#5 D5 F#5 B5';
const mountainKing: Tune = {
  home: 'Bm',
  parts: [
    { kind: 'intro', bars: 8, bpm: 126, chords: KING_CHORDS, bell: join(up(KING), up(KING)), bass: '1---5---1---5---', arp: after(4, '....8.......8...'),
      beat: { hat: OFFBEAT, tom: after(2, 'l.......l.......') } },
    { kind: 'verse', bars: 8, bpm: 132, chords: TROLL_CHORDS, lead: join(TROLLS, TROLLS), bass: '1---5---1---5---', stab: '....x-......x-..', arp: '8...5...8...5...', pad: 0.6,
      beat: { kick: 'x.......x.......', hat: EIGHTHS, snare: '....o.......o...' }, fill: 'l.l.m.mh' },
    { kind: 'build', bars: 4, bpm: 138, chords: KING_CHORDS, lead: KING, bass: '1.1.1.1.1.1.1.1.', arp: '8.5.8.5.8.5.8.5.', pad: 0.6, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'chorus', bars: 8, bpm: 138, chords: KING_CHORDS, lead: join(up(KING), up(KING)), bass: '1-1-5-5-1-1-5-5-', stab: 'x---x-x-x---x-x-', arp: '1.5.8.5.1.5.8.5.', pad: 0.9,
      beat: { kick: 'x.......x.x.....', snare: BACKBEAT, hat: EIGHTHS, open: '..............x.' }, fill: 's.s.hhll' },
    { kind: 'verse', bars: 8, bpm: 144, chords: TROLL_CHORDS, lead: join(TROLLS, up(TROLLS)), bass: '1.1.1.5.1.1.1.5.', stab: '....x-......x-..', arp: '8.5.3.5.8.5.3.5.', pad: 0.5,
      beat: { kick: 'x.......x.......', snare: BACKBEAT, hat: EIGHTHS, tom: '..............l.' }, fill: 'hhmmllss' },
    { kind: 'breakdown', bars: 8, bpm: 144, chords: 'Bm | Bm | B5 | B5 | Bm | Bm | D | D', bell: slow(up(KING)), arp: '1.5.8.5.1.5.8.5.', pad: 1.2, bass: '1-------5-------',
      counter: 'F#4 - - - | - - - - | F4 - - - | E4 - - - | F#4 - - - | - - - - | A4 - - - | F#4 - - -',
      beat: { hat: after(4, FOUR) }, fill: '....l.l.' },
    { kind: 'build', bars: 4, bpm: 150, chords: TROLL_CHORDS, lead: TROLLS, bass: '1.1.1.1.1.1.1.1.', arp: '8.5.8.5.8.5.8.5.', pad: 0.8, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'climax', bars: 8, bpm: 156, chords: join(KING_CHORDS, 'Bm | B5 | Bm | Bm'), lead: join(up(KING), KING_LAST), counter: join(STOMP, STOMP), bass: '1.1.5.5.1.1.5.5.', stab: 'x-..x-..x-..x-..', pad: 0.8,
      beat: { kick: EIGHTHS, snare: BACKBEAT, hat: SHIMMER, open: '......x.......x.' }, fill: 's.s.ssss' },
    { kind: 'climax', bars: 8, bpm: 160, chords: TROLL_CHORDS, lead: join(up(TROLLS), up(TROLLS)), bass: '1.1.1.1.5.5.5.5.', stab: '....x-x-....x-x-', arp: '1.3.5.3.1.3.5.3.', pad: 0.8,
      beat: { kick: 'x.x...x.x.x...x.', snare: BACKBEAT, hat: SHIMMER, open: '..............x.' }, fill: 'hhmmllss' },
    { kind: 'climax', bars: 8, bpm: 164, chords: join(KING_CHORDS, 'Bm | B5 | Bm | Bm'), lead: join(up(KING), KING_LAST), counter: join(STOMP, STOMP), bass: '1.1.5.5.1.1.5.5.', stab: 'x-..x-x-x-..x-x-', arp: '8.5.8.5.8.5.8.5.', pad: 0.8,
      beat: { kick: FOUR, snare: OFFBEAT, hat: SHIMMER, open: FOUR }, fill: 's.ssssss' },
    // Everything crashes: BANG, wait for it, BANG
    { kind: 'climax', bars: 8, bpm: 168, chords: 'Bm | Bm | Bm | F# Bm | Bm | Bm | Bm | F#', bass: '1---1-..1.1.1.1.', pad: 0.8,
      lead: `. . B5 - . . . . | . . B5 - . . . . | ${RUN} | A#5 F#5 A#5 C#6 B5 - - - |
             B5 - - B5 B5 - - - | B5 - - B5 B5 - B5 - | ${RUN} | A#5 - F#5 - A#5 - C#6 -`,
      stab: '....x---........', beat: { kick: 'x...x...x...x...', snare: '....x...o.oooooo', hat: EIGHTHS, open: '....x...........', tom: '........l.l.m.m.' }, fill: 'ssssssss' }
  ]
};

// ---------- Für Elise, Ludwig van Beethoven (1810), A minor ----------
// The original counts to three. Here every bar is stretched from 6 to 8 quick notes, by holding its first note longer.
// The run at the start has exactly 8 notes already.
const TURN = 'E5 D#5 E5 D#5 E5 B4 D5 C5';
const ELISE = `${TURN} | A4 - - - . C4 E4 A4 | B4 - - - . E4 G#4 B4 | C5 - - - . . . E4`;
const ELISE_2 = `${TURN} | A4 - - - . C4 E4 A4 | B4 - - - . E4 C5 B4 | A4 - - - - - . .`;
const ELISE_ON = `${TURN} | A4 - - - . C4 E4 A4 | B4 - - - . E4 C5 B4 | A4 - - - . B4 C5 D5`; // leads into the next tune
const ELISE_CHORDS = 'Am | Am | E7 | Am';
const HOPE = 'E5 - - - - G4 F5 E5 | D5 - - - - F4 E5 D5 | C5 - - - - E4 D5 C5 | B4 - - - . E4 E5 E6';
const HOPE_CHORDS = 'C | G | Am | E7';
const GARDEN = `C5 - - - - - F5 E5 | E5 - D5 - - - Bb5 A5 | A5 - G5 F5 E5 - D5 C5  | Bb4 - A4 - A4 G4 A4 Bb4 |
                C5 - - - - - D5 D#5 | E5 - - - - E5 F5 A4 | C5 - - - - - D5 B4 | C5 - - - . B4 C5 D5`;
const STORM = `C#5 - - - - - - - | D5 - - - - - E5 F5 | F5 - - - - - F5 - | E5 - - - - - - - |
               D5 - - - - - C5 B4 | A4 - - - - - A4 - | A4 - - C5 - - B4 - | A4 - - - - - - -`;
const CLIMB = `A3 C4 E4 A4 C5 E5 D5 B4 | A4 C5 E5 A5 C6 E6 D6 B5 | E6 - D#6 - D6 - C#6 - | C6 B5 Bb5 A5 G#5 G5 F#5 F5`;
const furElise: Tune = {
  home: 'Am',
  parts: [
    { kind: 'intro', bars: 8, chords: ELISE_CHORDS, bell: join(ELISE, ELISE_2), arp: '1...5...8...5...', pad: 0.8,
      bass: '1---------------', beat: { hat: after(4, FOUR) } },
    { kind: 'verse', bars: 8, chords: ELISE_CHORDS, lead: join(ELISE, ELISE_ON), bass: '1-----1---5-----', arp: '1...5...8...5...', pad: 0.6,
      beat: { kick: 'x.........x.....', snare: HALFTIME, hat: EIGHTHS }, fill: 's...s.s.' },
    { kind: 'verse', bars: 8, chords: join(HOPE_CHORDS, ELISE_CHORDS), lead: join(HOPE, ELISE_2), counter: 'G4 - - - | - - B3 - | C4 - - - | G#3 - - - | C4 - - - | - - - - | D4 - - - | C4 - - -',
      bass: '1---..1-5---1---', stab: 'x-----..x-----..', arp: '1.5.8.5.1.5.8.5.', pad: 0.4, beat: { kick: 'x.....x...x.....', snare: HALFTIME, hat: 'x.x.x.xxx.x.x.x.' }, fill: 's.s.ssss' },
    { kind: 'build', bars: 4, chords: 'E7', bass: '1.1.1.1.1.1.1.1.', arp: '1.3.5.3.8.5.3.5.', pad: 0.8, beat: { kick: FOUR, snare: ROLL },
      lead: 'E5 - E6 - - - D#5 - | E5 - - - D#5 - E5 - | D#5 - E5 - D#5 - E5 - | D#5 E5 D#5 E5 D#5 E5 D#5 E5' },
    { kind: 'chorus', bars: 8, chords: ELISE_CHORDS, lead: join(ELISE, ELISE_ON), bass: '1--1--1-1--1--5-', stab: 'x-.x-.x-x-.x-.x-', arp: '1.5.8.0.8.5.8.5.', pad: 0.8,
      beat: { kick: 'x.....x...x.....', snare: HALFTIME, clap: HALFTIME, hat: 'x.xox.xox.xox.xx', open: '..............x.' }, fill: 's.s.ssss' },
    { kind: 'chorus', bars: 8, chords: join(HOPE_CHORDS, ELISE_CHORDS), lead: join(HOPE, ELISE_2), counter: 'G4 - E4 - | B4 - G4 - | E4 - C4 - | G#4 - B4 - | A4 - - - | E4 - C4 - | D4 - G#4 - | A4 - - -',
      bass: '1---1---1---8-5-', stab: 'x-xx-x-.x-xx-x-.', arp: '1.5.8.0.8.5.8.5.', pad: 0.8, beat: { kick: 'x..x......x..x..', snare: HALFTIME, clap: HALFTIME, hat: 'x.oox.oox.oox.xx', open: '..............x.' }, fill: 's...s.s.' },
    { kind: 'break', bars: 8, chords: 'F | Bb | C7 | F | F | Am Dm | C G7 | C E7', lead: GARDEN, bass: '1-------5---1---', arp: '1.5.8.0.8.5.8.5.', pad: 0.9,
      beat: { kick: 'x...............', hat: 'x...x...x...x...' }, fill: '....h.m.' },
    { kind: 'breakdown', bars: 8, chords: 'A7 | Dm | G#dim7 | Am | Dm | D#dim7 | Am E7 | Am', lead: STORM, low: 'A1', bass: '1-1-1-1-1-1-1-1-', arp: '1...3...5...3...', pad: 1,
      beat: { tom: 'l.......l.......', hat: '....o.......o...' }, fill: 'l.l.m.h.' },
    { kind: 'build', bars: 4, chords: 'Am | Am | A5 | E7', lead: CLIMB, low: 'A1', bass: '1.1.1.1.1.1.1.1.', stab: 'x...............', pad: 0.7, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'climax', bars: 8, chords: ELISE_CHORDS, lead: join(ELISE, ELISE_ON),
      bell: 'E6 - - - E6 - D6 - | A5 - - - - - - - | B5 - - - - - - - | C6 - - - - - - - | E6 - - - E6 - D6 - | A5 - - - - - - - | B5 - - - - - - - | A5 - - - - - - -', counter: 'E4 - - - | C4 - - - | D4 - B3 - | C4 - E4 - | A4 - - - | E4 - C4 - | D4 - G#4 - | A4 - E4 -',
      bass: '1--1--1-1--1--8-', stab: 'x-.x-.x-x-.x-.x-', arp: '1.5.8.0.8.5.8.5.', pad: 0.9, beat: { kick: 'x.....x...x..x..', snare: HALFTIME, clap: HALFTIME, hat: SHIMMER, open: '......x.......x.' }, fill: 's.s.ssss' },
    { kind: 'climax', bars: 8, chords: join(HOPE_CHORDS, 'Am | Am | E7 | E7'), lead: join(HOPE, `${TURN} | A4 - - - . C4 E4 A4 | B4 - - - . E4 G#4 B4 | D5 - C5 - B4 - G#4 -`),
      counter: 'G4 - E4 - | B4 - G4 - | E4 - C4 - | G#4 - B4 - | A4 - - - | E4 - C4 - | D4 - E4 - | G#4 - - -',
      bass: '1---1---1---8-5-', stab: 'x-xx-x-.x-xx-x-.', arp: '1.5.8.0.8.5.8.5.', pad: 0.9, beat: { kick: 'x..x..x...x..x..', snare: HALFTIME, clap: HALFTIME, hat: SHIMMER, open: '......x.......x.' }, fill: 's.ssssss' }
  ]
};

// ---------- Turkish March, Wolfgang Amadeus Mozart (1784), A minor and A major ----------
// Two short bars of the original fit in one bar here. The turn before a bar sits at the end of the bar before it.
const PICK = 'B4 A4 G#4 A4';
const MARCH = `C5 - . . D5 C5 B4 C5 E5 - . . F5 E5 D#5 E5 | B5 A5 G#5 A5 B5 A5 G#5 A5 C6 - - - A5 - C6 - |
               B5 - A5 - G5 - A5 - B5 - A5 - G5 - A5 -    | B5 - A5 - G5 - F#5 - E5 - - -`; // its last four notes change every time
const MARCH_CHORDS = 'Am | Am | Em | Em B7 Em Em';
const SMILE = `G5 - G5 - A5 G5 F5 E5 D5 - - - E5 - F5 - | G5 - G5 - A5 G5 F5 E5 D5 - - - C5 - D5 - |
               E5 - E5 - F5 E5 D5 C5 B4 - - - C5 - D5 - | E5 - E5 - F5 E5 D5 C5 B4 - - - ${PICK}`;
const SMILE_LOW = `E5 - E5 - . . . . B4 - G4 - C5 - D5 -    | E5 - E5 - . . . . B4 - G4 - A4 - B4 - |
                   C5 - C5 - . . . . G#4 - E4 - A4 - B4 -   | C5 - C5 - . . . . G#4 - E4 - . . . .`;
const MARCH_2 = `C5 - . . D5 C5 B4 C5 E5 - . . F5 E5 D#5 E5 | B5 A5 G#5 A5 B5 A5 G#5 A5 C6 - - - A5 - B5 - |
                 C6 - B5 - A5 - G#5 - A5 - E5 - F5 - D5 -   | C5 - - - B4 - - A4 A4 - - -`;
const PARADE = `C#6 - - - A5 - B5 - C#6 - B5 - A5 - G#5 - | F#5 - G#5 - A5 - B5 - G#5 - E5 - A5 - B5 - |
                C#6 - - - A5 - B5 - C#6 - B5 - A5 - G#5 - | F#5 - B5 - G#5 - E5 - A5 - - -`;
const PARADE_CHORDS = 'A | D D#dim E E | A | D E A A';
const SPIN = `A5 B5 A5 G#5 F#5 A5 G#5 F#5 F5 F#5 G#5 F5 C#5 D#5 F5 C#5   | F#5 F5 F#5 G#5 A5 G#5 A5 B5 C#6 C6 C#6 C6 C#6 D6 C#6 B5 |
              A5 B5 A5 G#5 F#5 A5 G#5 F#5 E5 F#5 G#5 E5 C#5 D#5 E5 C#5 | D#5 E5 F#5 D#5 C5 C#5 D#5 C5 C#5 - - - E5 D5 C#5 B4`;
const SPRING = `A4 B4 C#5 D5 E5 F#5 G#5 A5 A5 G#5 F#5 E5 E5 D5 C#5 B4 | A4 B4 C#5 D5 E5 F#5 G#5 A5 Bb5 - B5 - E5 D5 C#5 B4 |
                A4 B4 C#5 D5 E5 F#5 G#5 A5 A5 G#5 F#5 E5 E5 D5 C#5 B4 | C#5 E5 A4 C#5 B4 D5 G#4 B4 A4 - - - C#6 D6 C#6 B5`;
const SPIN_2 = `A5 B5 A5 G#5 F#5 A5 G#5 F#5 F5 F#5 G#5 F5 C#5 D#5 F5 C#5 | F#5 F5 F#5 G#5 A5 G#5 A5 B5 C#6 C6 C#6 C6 C#6 C6 C#6 A#5 |
                D6 C#6 D6 C#6 D6 C#6 D6 C#6 D6 C#6 B5 A5 G#5 A5 B5 G#5  | A5 B5 C#6 F#5 F5 F#5 G#5 F5 F#5 - - - A5 - B5 -`;
// The parade again, with every note split in a low and a high half
const PARADE_2 = `C#5 C#6 C#5 C#6 A4 A5 B4 B5 C#5 C#6 B4 B5 A4 A5 G#4 G#5 | F#4 F#5 G#4 G#5 A4 A5 B4 B5 G#4 G#5 E4 E5 A4 A5 B4 B5 |
                  C#5 C#6 C#5 C#6 A4 A5 B4 B5 C#5 C#6 B4 B5 A4 A5 G#4 G#5 | F#4 F#5 B4 B5 G#4 G#5 E4 E5 A5 - - -`;
const FANFARE = `C#6 - - - - - - - C#6 - - - - - - -     | D6 C#6 B5 C#6 D6 C#6 B5 C#6 D6 - - - - - - - |
                 C#6 - C#6 - C#6 - C#6 - B5 - - - - - E6 - | C#6 - - - - - - - C#6 - - - - - - - |
                 D6 C#6 B5 C#6 D6 C#6 B5 C#6 D6 - - - - - - - | C#6 - - - - - C#6 - B5 - B5 - B5 - B5 - |
                 A5 - - - - - C#6 - A5 - - - - - E6 -     | A5 - - - C#6 - - - A5 - - - E6 - - -`;
const turkishMarch: Tune = {
  home: 'A',
  parts: [
    { kind: 'intro', bars: 4, chords: 'Am', bell: `A4 - - - E5 - - - A4 - - - E5 - - - | A4 - - - E5 - - - A4 - - - E5 - - - | A4 - - - E5 - - - A4 - - - E5 - - - | A4 - - - - - - - . . . . ${PICK}`,
      bass: '1-------1-------', arp: '8.8.0.8.8.8.0.8.', pad: 1, beat: { kick: 'x.......x.......', snare: after(2, 'o..oo.o.o..oo.oo'), hat: '....x.......x...' } },
    { kind: 'verse', bars: 8, chords: MARCH_CHORDS, lead: join(`${MARCH} ${PICK}`, `${MARCH} E5 - F5 -`), bass: '1---1---1---1---', arp: '....8.0.....8.0.',
      beat: { kick: 'x.......x.......', snare: '....x.oo....x...', hat: EIGHTHS }, fill: 's...s.s.' },
    { kind: 'verse', bars: 8, chords: join('C G | C G | Am E | Am E', 'Am | Am F7 | Am Bdim Am Bdim | Am E7 Am E7'), lead: join(SMILE, `${MARCH_2} A5 - B5 -`), counter: `${SMILE_LOW} | . . | . . | . . | . .`,
      bass: '1-5-8-5-1-5-8-5-', arp: '..8.0.8...8.0.8.', pad: 0.4, beat: { kick: 'x.....x.x.......', snare: BACKBEAT, hat: EIGHTHS }, fill: 's.s.ssss' },
    { kind: 'chorus', bars: 8, chords: PARADE_CHORDS, lead: join(`${PARADE} A5 - B5 -`, `${PARADE} C#6 D6 C#6 B5`), bass: '1.8.1.8.1.8.1.8.', stab: '..x...x...x...x.', arp: '1.5.8.5.1.5.8.5.', pad: 0.7,
      beat: { kick: FOUR, snare: '....x.......x.oo', hat: EIGHTHS, open: '......x.......x.' }, fill: 's.s.ssss' },
    { kind: 'verse', bars: 8, chords: 'F#m C# | F#m C# | F#m C#m | G#7 C#m | A E7 | A E7 | A E7 | A E7 A A', lead: calmer(join(SPIN, SPRING)), run: join(SPIN, SPRING), bass: '1---5---1---5---', stab: '....x.......x...', pad: 0.5,
      beat: { kick: 'x.......x.......', snare: '....o.......o...', hat: OFFBEAT }, fill: '....s.s.' },
    { kind: 'build', bars: 4, chords: 'F#m C# | F#m F# | Bm G#7 | F#m C#7 F#m E7', lead: SPIN_2, bass: '1.1.1.1.1.1.1.1.', pad: 0.8, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'chorus', bars: 8, chords: PARADE_CHORDS, lead: join(`${PARADE} A5 - B5 -`, `${PARADE} ${PICK}`), counter: 'E5 - - - | F#5 - E5 - | E5 - - - | F#5 G#5 E5 - | E5 - - - | F#5 - E5 - | E5 - - - | F#5 G#5 E5 -',
      bass: '1.8.1.8.1.8.1.8.', stab: '..x.x.x...x.x.x.', arp: '8.5.0.5.8.5.0.5.', pad: 0.7, beat: { kick: 'x...x...x.x.x...', snare: '....x.......x.oo', hat: EIGHTHS, open: OFFBEAT }, fill: 's...s...' },
    { kind: 'breakdown', bars: 8, chords: 'Am | Am | Am | Am | Em | Em | Em Em Em B7 | Em E7', pad: 1, bass: '1-------5-------', arp: '1...5...8...5...', // the first tune, half as fast, as a music box
      bell: slow(`${MARCH} - - A5 B5`), beat: { hat: after(4, FOUR) }, fill: '..s.s.ss' },
    { kind: 'climax', bars: 8, chords: PARADE_CHORDS, lead: join(`${PARADE} A5 - B5 -`, `${PARADE_2} - - - -`), counter: 'E5 - - - | F#5 - E5 - | E5 - - - | F#5 G#5 E5 - | E5 - - - | F#5 - E5 - | E5 - - - | F#5 G#5 E5 -',
      bass: '1.8.1.8.1.8.5.8.', stab: '..x...x...x...x.', arp: '8.5.0.5.8.5.0.5.', pad: 0.8, beat: { kick: FOUR, snare: 'x..xx.oox..xx.oo', hat: SHIMMER, open: OFFBEAT }, fill: 's.s.ssss' },
    { kind: 'climax', bars: 8, chords: 'A | A D | A E | A | A D | A E | A | A A A E', lead: FANFARE, bass: '1.8.1.8.1.8.1.8.', stab: 'x..xx.x.x..xx.x.', arp: '1.3.5.3.8.5.3.5.', pad: 0.8,
      beat: { kick: 'x...x...x.x.x...', snare: 'x..xx.oox..xx.oo', hat: SHIMMER, open: OFFBEAT }, fill: 's.ssssss' }
  ]
};

// ---------- Can-Can (Galop infernal), Jacques Offenbach (1858), D major, G major for the famous part ----------
const SKIRTS = 'A4 E4 E4 F#4 E4 D4 D4 F#4 | G4 B4 D5 B4 B4 A4 A4 - | B4 C#5 C#5 B4 A4 D4 D4 F#4';
const DANCE = `${SKIRTS} | F#4 E4 F#4 E4 F#4 E4 F#4 E4 | ${SKIRTS} | E4 - F#4 E4 E4 D4 D4 -`;
const DANCE_CHORDS = 'A7 D | G D | A7 D | A7 | A7 D | G D | A7 D | A7 D';
const WINK = `F#5 - D5 - B4 - A4 - | A4 E4 F#4 G4 F#4 E4 D4 - | F#5 - D5 - B4 - A4 - | G#4 A4 B4 C#5 E5 D5 D5 - |
              F#5 - D5 - B4 - A4 - | A4 E4 F#4 G4 F#4 E4 D4 - | F#5 - D5 - B4 - A4 - | G#4 A4 B4 C#5 D5 - D5 -`;
const WINK_CHORDS = 'D | A7 D | D | A7 D | D | A7 D | D | A7 D';
const READY = `D5 A4 C#5 A4 D5 A4 C#5 A4 | D5 A4 C#5 A4 D5 A4 C#5 A4 |
               D5 . . D5 D5 . . D5 D5 . . D5 D5 . . D5 | D5 . . D5 D5 . . D5 D5 . . D5 D5 . . D5`;
const READY_CHORDS = 'D A D A | D A D A | D | D7';
const KICKS = 'G4 - - - A4 C5 B4 A4 | D5 - D5 - D5 E5 B4 C5 | A4 - A4 - A4 C5 B4 A4';
const CANCAN = `${KICKS} | G4 G5 F#5 E5 D5 C5 B4 A4 | ${KICKS} | G4 D5 A4 B4 G4 - D5 -`;
const CANCAN_END = `${KICKS} | G4 G5 F#5 E5 D5 C5 B4 A4 | ${KICKS} | G4 D5 A4 B4 G4 - - -`;
const CANCAN_CHORDS = 'G D7 | G | D7 | G D7 | G D7 | G | D7 | G D7 G G';
const LEGS = 'B4 - - - F#4 - - - | B4 - - - G4 - - - | F#4 - - - C5 - - -';
// One tone higher for the grand finale
const KICKS_A = 'A4 - - - B4 D5 C#5 B4 | E5 - E5 - E5 F#5 C#5 D5 | B4 - B4 - B4 D5 C#5 B4';
const CANCAN_A = `${KICKS_A} | A4 A5 G#5 F#5 E5 D5 C#5 B4 | ${KICKS_A} | A4 E5 B4 C#5 A4 - E5 -`;
const canCan: Tune = {
  home: 'A',
  parts: [
    { kind: 'intro', bars: 4, chords: 'A', lead: 'A4 - - - A4 - - - | A4 - A4 - A4 - A4 - | A4 - - - A4 - - - | A4 - A4 - A4 A4 A4 A4', arp: '8.5.3.5.8.5.3.5.', bass: '1---....1---....1-..1-..1-..1-..', pad: 0.5,
      beat: { kick: 'x.......x.......x...x...x...x...', hat: EIGHTHS }, fill: 's.s.ssss' },
    { kind: 'verse', bars: 8, chords: DANCE_CHORDS, lead: DANCE, bass: '1-..1-..1-..1-..', stab: '..x...x...x...x.', beat: { kick: FOUR, hat: OFFBEAT, clap: '............x...' }, fill: 's...s.ss' },
    { kind: 'verse', bars: 8, chords: WINK_CHORDS, lead: WINK, bass: '1-..5-..1-..5-..', stab: '..x...x...x...x.', arp: '8...5...8...5...', pad: 0.4, beat: { kick: FOUR, clap: BACKBEAT, hat: OFFBEAT }, fill: 's.s.s.ss' },
    { kind: 'build', bars: 4, chords: READY_CHORDS, lead: READY, bass: '1.1.1.1.1.1.1.1.', pad: 0.8, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'chorus', bars: 8, chords: CANCAN_CHORDS, lead: CANCAN, bass: '1-..5-..1-..5-..', stab: '..x...x...x...x.', arp: '8.5.0.5.8.5.0.5.', pad: 0.8,
      beat: { kick: FOUR, clap: BACKBEAT, hat: 'o.x.o.x.o.x.o.x.', open: OFFBEAT }, fill: 'c.c.cccc' },
    { kind: 'chorus', bars: 8, chords: CANCAN_CHORDS, lead: CANCAN_END, counter: `${LEGS} | B4 - - - F#4 - - - | ${LEGS} | B4 - F#4 - G4 - - -`, bass: '1-..8-..5-..8-..', stab: 'x-x-..x-x-x-..x-', arp: '8.5.0.5.8.5.0.5.', pad: 0.8,
      beat: { kick: FOUR, clap: BACKBEAT, snare: '......o.......oo', hat: 'o.x.o.x.o.x.o.x.', open: OFFBEAT }, fill: 's...s...' },
    // A tortoise dances it at half speed. Camille Saint-Saëns had this idea in 1886
    { kind: 'breakdown', bars: 8, chords: 'G | D7 | G | G | D7 | D7 | G | D7', bell: slow(`${KICKS} | G4 G5 F#5 E5 D5 C5 B4 A4`), arp: '1...5...8...5...', bass: '1-------5-------', pad: 1,
      beat: { hat: after(4, OFFBEAT) }, fill: '..s.s.ss' },
    { kind: 'verse', bars: 8, chords: DANCE_CHORDS, lead: up(DANCE), bass: '1-..5-..1-..5-..', stab: 'x-..x-..x-..x-x-', arp: '8...5...8...5...', pad: 0.4, beat: { kick: FOUR, clap: BACKBEAT, hat: 'o.x.o.x.o.x.o.x.' }, fill: 's.s.s.ss' },
    { kind: 'build', bars: 4, chords: READY_CHORDS, lead: READY, bell: 'D6 - C#6 - D6 - C#6 - | D6 - C#6 - D6 - C#6 - | D6 - - - - - - - | D6 - - - - - - -', bass: '1.1.1.1.1.1.1.1.', pad: 0.8, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'climax', bars: 8, chords: CANCAN_CHORDS.replace('G D7 G G', 'G D7 G E7'), lead: CANCAN, counter: `${LEGS} | B4 - - - F#4 - - - | ${LEGS} | B4 - F#4 - G4 - G#4 -`, bass: '1-..8-..5-..8-..', stab: 'x-.x-.x-x-.x-.x-', arp: '8.5.0.5.8.5.0.5.', pad: 0.8,
      beat: { kick: FOUR, clap: BACKBEAT, snare: '......o.......oo', hat: SHIMMER, open: OFFBEAT }, fill: 's.s.ssss' },
    { kind: 'climax', bars: 8, chords: 'A E7 | A | E7 | A E7 | A E7 | A | E7 | A E7 A A', lead: CANCAN_A, counter: 'C#5 - - - G#4 - - - | C#5 - - - A4 - - - | G#4 - - - D5 - - - | C#5 - - - G#4 - - - | C#5 - - - G#4 - - - | C#5 - - - A4 - - - | G#4 - - - D5 - - - | C#5 - G#4 - A4 - - -',
      bass: '1-..8-..5-..8-..', stab: 'x-x-.x-.x-x-.x-.', arp: '8.5.0.5.8.5.0.5.', pad: 0.8, beat: { kick: FOUR, clap: BACKBEAT, snare: '......o.......oo', hat: SHIMMER, open: OFFBEAT }, fill: 'c.c.cccc' },
    { kind: 'climax', bars: 4, chords: 'A E7 | A E7 A A | A | E7', lead: 'A4 A5 G#5 F#5 E5 D5 C#5 B4 | A4 E5 B4 C#5 A4 - E5 - | A5 - A5 - A5 - A5 - | E5 - E5 - E5 E5 E5 E5',
      bass: '1-..8-..1-..8-..', stab: 'x-..x-..x-..x-..', arp: '8.5.0.5.8.5.0.5.', pad: 0.8, beat: { kick: FOUR, clap: BACKBEAT, hat: SHIMMER, open: OFFBEAT }, fill: 's.ssssss' }
  ]
};

// ---------- Canon in D, Johann Pachelbel (around 1690), D major ----------
// The bass plays the same eight notes from beginning to end, and the tunes above it grow faster and faster.
const CANON_CHORDS = 'D A | Bm F#m | G D | G A';
const STAIRS = 'F#5 E5 | D5 C#5 | B4 A4 | B4 C#5';
const STAIRS_LOW = 'D5 C#5 | B4 A4 | G4 F#4 | G4 E4';
const STROLL = 'D4 F#4 A4 G4 | F#4 D4 F#4 E4 | D4 B3 D4 A4 | G4 B4 A4 G4';
const STROLL_2 = 'F#4 D4 E4 C#5 | D5 F#5 A5 A4 | B4 G4 A4 F#4 | D4 - D5 - D5 - - C#5';
const RIVER = `D5 C#5 D5 D4 C#4 A4 E4 F#4 | D4 D5 C#5 B4 C#5 F#5 A5 B5 | G5 F#5 E5 G5 F#5 E5 D5 C#5 | B4 A4 G4 F#4 E4 G4 F#4 E4`;
const RIVER_2 = `D4 E4 F#4 G4 A4 E4 A4 G4 | F#4 B4 A4 G4 A4 G4 F#4 E4 | D4 B3 B4 C#5 D5 C#5 B4 A4 | G4 F#4 E4 B4 A4 B4 A4 G4`;
const LEAPS = `F#4 - F#5 - E5 - - - | . . D5 - F#5 - - - | B5 - - - A5 - - - | B5 - - - C#6 - - - |
               D6 - D5 - C#5 - - - | . . B4 - D5 - - - | D5 - - - - - D5 - | D5 - G5 - E5 - A5 -`;
const SPARKS = `A5 - F#5 G5 A5 - F#5 G5 A5 A4 B4 C#5 D5 E5 F#5 G5 | F#5 - D5 E5 F#5 - F#4 G4 A4 B4 A4 G4 A4 F#4 G4 A4 |
                G4 - B4 A4 G4 - F#4 E4 F#4 E4 D4 E4 F#4 G4 A4 B4  | G4 - B4 A4 B4 - C#5 D5 A4 B4 C#5 D5 E5 F#5 G5 A5 |
                F#5 - D5 E5 F#5 - E5 D5 E5 C#5 D5 E5 F#5 E5 D5 C#5 | D5 - B4 C#5 D5 - D4 E4 F#4 G4 F#4 E4 F#4 D5 C#5 D5 |
                B4 - D5 C#5 B4 - A4 G4 A4 G4 F#4 G4 A4 B4 C#5 D5  | B4 - D5 C#5 D5 - C#5 B4 C#5 D5 E5 D5 C#5 D5 B4 C#5`;
const PULSE = `A4 F#5 F#5 F#5 E5 E5 E5 E5 | D5 D5 D5 D5 A5 A5 A5 A5 | B5 B5 B5 B5 A5 A5 A5 A5 | B5 B5 B5 B5 C#6 C#5 C#5 C#5`;
const SONG = `F#4 - - F#5 F#5 G5 F#5 E5 | D5 - - D5 D5 E5 D5 C#5 | B4 - - - D5 - - - | D5 C5 B4 C5 A4 - - A4 |
              A4 - - A5 A5 B5 A5 G5 | F#5 - - F#5 F#5 G5 F#5 E5 | D5 C5 B4 C5 A4 - - A4 | G4 - D5 - C#5 - - C#5`;
const canon: Tune = { // played by a loud band, with the bass running all the way
  home: 'D',
  parts: [
    { kind: 'intro', bars: 8, chords: CANON_CHORDS, bell: join(STAIRS, STAIRS), bass: '1.1.1.1.1.1.1.1.', stab: after(4, 'x-------x-------'), pad: 0.6, beat: { hat: 'x...x...x...x...', kick: after(4, FOUR) }, fill: 's.sshhml' },
    { kind: 'verse', bars: 8, chords: CANON_CHORDS, lead: join(STAIRS, STAIRS_LOW), run: join(STROLL, STROLL_2), bass: '1.1.1.1.1.1.1.1.', stab: 'x-x-..x-x-x-..x-', pad: 0.5,
      beat: { kick: 'x.....x.x.......', snare: BACKBEAT, hat: EIGHTHS }, fill: 's.s.hhml' },
    { kind: 'verse', bars: 8, chords: CANON_CHORDS, lead: join(STROLL, STROLL_2), counter: join(STAIRS, STAIRS_LOW), bass: '1.1.1.1.1.1.1.5.', stab: 'x-x-x-x-x-x-x-x-',
      beat: { kick: 'x.......x.x.....', snare: '....x.......x..o', hat: EIGHTHS, open: '..............x.' }, fill: 'sshhmmll' },
    { kind: 'build', bars: 4, chords: CANON_CHORDS, lead: PULSE, bass: '1.1.1.1.1.1.1.1.', pad: 0.8, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'chorus', bars: 8, chords: CANON_CHORDS, lead: join(RIVER, RIVER_2), counter: join(STAIRS, STAIRS_LOW), bass: '1.1.8.1.1.1.8.1.', stab: 'x-----x-x---x-x-', arp: '8.5.0.5.8.5.0.5.', pad: 0.8,
      beat: { kick: 'x.x...x.x.x.....', snare: BACKBEAT, hat: EIGHTHS, open: FOUR }, fill: 's.shhmml' },
    { kind: 'chorus', bars: 8, chords: CANON_CHORDS, lead: SPARKS, counter: join(STAIRS, STAIRS_LOW), bass: '1.1.1.1.1.1.1.1.', stab: 'x---x---x-x-x---', pad: 0.9,
      beat: { kick: 'x...x...x...x.x.', snare: OFFBEAT, open: FOUR }, fill: 'ssssssss' },
    { kind: 'break', bars: 8, chords: CANON_CHORDS, lead: LEAPS, bass: '1-------1-------', arp: '1.5.8.5.1.5.8.5.', pad: 1, beat: { kick: 'x...............', snare: HALFTIME, hat: EIGHTHS }, fill: '....h.ml' },
    { kind: 'build', bars: 4, chords: CANON_CHORDS, lead: PULSE, bell: STAIRS, bass: '1.1.1.1.1.1.1.1.', pad: 0.8, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'climax', bars: 8, chords: CANON_CHORDS, lead: SONG, bell: join(up(STAIRS_LOW), STAIRS), counter: join(STAIRS, STAIRS_LOW), bass: '1.1.8.1.1.1.8.1.', stab: 'x-----x-x---x-x-', arp: '1.5.8.0.1.5.8.0.', pad: 0.9,
      beat: { kick: 'x.x...x.x.x.....', snare: BACKBEAT, hat: SHIMMER, open: FOUR }, fill: 'sshhmmll' },
    { kind: 'climax', bars: 12, chords: CANON_CHORDS, lead: join(up(STROLL), SPARKS), counter: join(STAIRS_LOW, STAIRS, STAIRS_LOW), bass: '1.1.1.1.1.1.1.1.', stab: 'x---x---x-x-x---', arp: '8.5.0.5.8.5.0.5.', pad: 0.9,
      beat: { kick: 'x...x...x...x.x.', snare: OFFBEAT, hat: SHIMMER, open: FOUR }, fill: 'ssssssss' }
  ]
};

// ---------- William Tell, the finale of the overture, Gioachino Rossini (1829), E major ----------
// Horses. From the first note to the last one, nobody ever slows down.
const HORSES = `B4 - B4 B4 B4 - B4 B4 E5 - F#5 - G#5 - B4 B4 | B4 - B4 B4 E5 - G#5 G#5 F#5 - D#5 - B4 - B4 B4 |
                B4 - B4 B4 B4 - B4 B4 E5 - F#5 - G#5 - E5 G#5 | B5 - - - - A5 G#5 F#5 E5 - G#5 - E5 - B4 B4`;
const HORSES_CHORDS = 'E | E B7 | E | B7 E';
const DUST = `C#5 - C#5 C#5 C#5 - C#5 C#5 G#5 - F#5 - E5 - C#5 C#5 | C#5 - C#5 C#5 E5 - D#5 D#5 C#5 - G#4 - G#4 - C#5 C#5 |
              A5 - G#5 G#5 F#5 - E5 E5 D#5 - E5 - F#5 - D#5 D#5 | G#5 - F#5 F#5 E5 - D#5 D#5 C#5 - - - B4 - B4 B4`;
const DUST_CHORDS = 'C#m | C#m | F#m B7 | C#m B7';
const TRUMPETS = `E4 - - - E4 E4 E4 - E4 - - - E4 E4 E4 - | G#4 - - - G#4 G#4 G#4 - G#4 - - - G#4 G#4 G#4 - |
                  B4 - - - B4 B4 B4 - B4 - - - B4 B4 B4 - | E5 - B4 B4 G#4 - B4 B4 B4 - B4 B4 B4 - B4 B4`;
const TRUMPET_CHORDS = 'E | E | E | E B7';
const CHASE = `B4 - C5 - C#5 - D5 - | D#5 - E5 - F5 - F#5 - | G5 - G#5 - A5 - A#5 - | B5 B5 B5 B5 B5 - B4 B4`;
const SPRINT = `E5 D#5 E5 F#5 G#5 F#5 G#5 A5 B5 A5 G#5 F#5 E5 - G#5 - | F#5 E5 F#5 G#5 A5 G#5 F#5 E5 D#5 C#5 D#5 E5 F#5 - B4 - |
                E5 D#5 E5 F#5 G#5 F#5 G#5 A5 B5 A5 B5 C#6 B5 - G#5 - | A5 G#5 F#5 E5 D#5 E5 F#5 D#5 E5 - G#5 - E5 - B4 -`;
const SPRINT_CHORDS = 'E | B7 | E | B7 E';
const TROT = '1-111-111-111-1-';
const GALLOP = 'x.xxx.xxx.xxx.x.';
const williamTell: Tune = {
  home: 'E',
  parts: [
    { kind: 'intro', bars: 8, chords: TRUMPET_CHORDS, lead: join(TRUMPETS, up(TRUMPETS)), bass: '1---1-1-1---1-1-', beat: { tom: 'l...l.l.l...l.l.', kick: after(4, FOUR), hat: after(4, EIGHTHS) }, fill: 's.sss.ss' },
    { kind: 'verse', bars: 8, chords: HORSES_CHORDS, lead: join(HORSES, HORSES), bass: TROT, beat: { kick: FOUR, clap: BACKBEAT, hat: GALLOP }, fill: 's.sss.s.' },
    { kind: 'verse', bars: 8, chords: DUST_CHORDS, lead: join(DUST, DUST), bass: TROT, stab: 'x---x-..x---x-..', pad: 0.4, beat: { kick: FOUR, clap: BACKBEAT, hat: GALLOP, tom: '..............l.' }, fill: 'l.llm.hh' },
    { kind: 'build', bars: 4, chords: 'E | E | E | B7', lead: CHASE, bass: '1.1.1.1.1.1.1.1.', low: 'B1', beat: { kick: FOUR, snare: ROLL } },
    { kind: 'chorus', bars: 8, chords: HORSES_CHORDS, lead: join(HORSES, HORSES), counter: 'G#4 B4 | G#4 A4 | G#4 B4 | A4 G#4 | G#4 B4 | G#4 A4 | G#4 B4 | A4 G#4', bass: '1-181-181-181-8-', stab: 'x-xxx-x-x-xxx-x-', arp: '8.5.0.5.8.5.0.5.', pad: 0.8,
      beat: { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: GALLOP, open: OFFBEAT }, fill: 's.sss.ss' },
    { kind: 'verse', bars: 8, chords: DUST_CHORDS, lead: join(up(DUST, -1), DUST), bass: '1-..1-..1-..1-..', stab: '..x-..x-..x-..x-', pad: 0.4, beat: { kick: 'x.......x.......', snare: BACKBEAT, hat: EIGHTHS }, fill: 's.s.ssss' },
    { kind: 'breakdown', bars: 8, chords: 'E | E | E | B7 | E | E | B7 | E', bell: slow(HORSES), arp: '1.5.8.5.1.5.8.5.', bass: '1-------1-------', pad: 1, beat: { hat: after(4, GALLOP) }, fill: '..l.l.ll' },
    { kind: 'build', bars: 4, chords: 'E | E | E | B7', lead: CHASE, bell: 'B5 - - - | B5 - - - | B5 - B5 - | B5 B5 B5 B5', bass: '1.1.1.1.1.1.1.1.', low: 'B1', pad: 0.6, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'chorus', bars: 8, chords: SPRINT_CHORDS, lead: join(SPRINT, SPRINT), bass: '1-181-181-181-8-', stab: 'x---x---x---x-x-', pad: 0.8, beat: { kick: FOUR, snare: OFFBEAT, hat: GALLOP, open: FOUR }, fill: 's.sss.ss' },
    { kind: 'climax', bars: 8, chords: HORSES_CHORDS, lead: join(HORSES, HORSES), bell: 'B5 G#5 | G#5 F#5 | B5 G#5 | A5 G#5 | B5 G#5 | G#5 F#5 | B5 G#5 | A5 G#5', counter: 'G#4 B4 | G#4 A4 | G#4 B4 | A4 G#4 | G#4 B4 | G#4 A4 | G#4 B4 | A4 G#4', bass: '1-181-181-181-8-', stab: 'x-xxx-x-x-xxx-x-', arp: '8.5.0.5.8.5.0.5.', pad: 0.9,
      beat: { kick: 'x...x...x...x.x.', snare: BACKBEAT, clap: BACKBEAT, hat: 'xoxxxoxxxoxxxoxx', open: OFFBEAT }, fill: 'ssssssss' },
    { kind: 'climax', bars: 8, chords: SPRINT_CHORDS, lead: join(SPRINT, SPRINT), counter: 'B4 G#4 | A4 F#4 | B4 G#4 | A4 G#4 | B4 G#4 | A4 F#4 | B4 G#4 | A4 G#4', bass: '1-181-181-181-8-', stab: 'x-x-x---x-x-x---', arp: '8.5.0.5.8.5.0.5.', pad: 0.9,
      beat: { kick: 'x...x...x...x.x.', snare: OFFBEAT, clap: BACKBEAT, hat: SHIMMER, open: FOUR }, fill: 'ssssssss' }
  ]
};

// ---------- Fifth Symphony, Ludwig van Beethoven (1808), C minor, and C major for the end ----------
// Fate knocks at the door. This time it came by car, with the bass turned all the way up.
const FATE = '. G4 G4 G4 D#4 - - - | - - - - - - - - | . F4 F4 F4 D4 - - - | - - - - - - - -';
const KNOCKS = `. G4 G4 G4 D#4 G#4 G#4 G#4 | G4 D#5 D#5 D#5 C5 - - - | . G4 G4 G4 D4 G#4 G#4 G#4 | G4 F5 F5 F5 D5 - - - |
                . G5 G5 F5 D#5 - - - | . G5 G5 F5 D#5 - - - | . G5 G5 F5 D#5 D#5 D5 C5 | C5 - G4 - G5 - - -`;
const KNOCKS_CHORDS = 'Cm | Cm | G7 | G7 | Cm | Cm | Cm | Cm G';
const HORNS = '. A#4 A#4 A#4 D#5 - - - | F5 - - - A#4 - - -';
const WISH = 'A#4 D#5 D5 D#5 | F5 C5 C5 A#4';
const WISHES = `${HORNS} | ${WISH} | ${WISH} | G5 - F5 - D#5 - C5 - | A#4 - D5 - F5 - G5 -`;
const WISHES_CHORDS = 'Eb | Bb | Eb | Fm Eb | Eb | Fm Eb | Cm Ab | Bb G7';
const STAIRWAY = '. G4 G4 G4 C5 G4 G4 G4 | D5 G4 G4 G4 D#5 G4 G4 G4 | F5 B4 B4 B4 D5 B4 B4 B4 | G5 G5 G5 G5 G5 G5 G5 G5';
const STAIRWAY_CHORDS = 'Cm | G Cm | G7 | G7';
const VICTORY = `C5 - - - E5 - - - | G5 - - - - - F5 E5 | D5 E5 D5 C5 C5 - G4 - | C5 - D5 - E5 - G4 - |
                 F5 - - - F5 - G5 - | E5 - - - C5 - E5 - | D5 E5 F5 D5 G5 F5 E5 D5 | C5 G4 G4 G4 C5 - G5 -`;
const VICTORY_CHORDS = 'C | C | G7 C | C | F | C | G7 | C G7';
const DOOR = 'E4 G4 | E4 G4 | F4 E4 | E4 G4 | A4 F4 | G4 E4 | F4 G4 | E4 F4';
const HATS = 'x.xxx.xxx.xxx.xx';
const fifthSymphony: Tune = {
  home: 'C',
  parts: [
    { kind: 'intro', bars: 8, chords: 'Cm | Cm | G7 | G7', lead: join(FATE, FATE), bass: after(4, '1---....1-1-1---'), pad: 0.7, beat: { hat: 'o...o...o...o...', kick: after(4, 'x.....x...x.....'), snare: after(4, HALFTIME) }, fill: 's.ssc.cc' },
    { kind: 'verse', bars: 8, chords: KNOCKS_CHORDS, lead: KNOCKS, bass: '1-----1---1---1-', pad: 0.5, beat: { kick: 'x.....x...x.....', snare: HALFTIME, clap: HALFTIME, hat: 'x.x.x.xxx.x.xxxx' }, fill: 's..s.sss' },
    { kind: 'build', bars: 4, chords: STAIRWAY_CHORDS, lead: STAIRWAY, bass: '1.1.1.1.1.1.1.1.', pad: 0.8, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'chorus', bars: 8, chords: KNOCKS_CHORDS, lead: KNOCKS, bell: 'C5 - | - G5 | B4 - | - F5 | C5 - | C5 - | C5 - | C5 G5', bass: '1--1--1-1--1--5-', stab: 'x-..........x-..', arp: '8.5.3.5.8.5.3.5.', pad: 0.9,
      beat: { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: HATS, open: OFFBEAT }, fill: 'c..c.ccc' },
    { kind: 'chorus', bars: 8, chords: WISHES_CHORDS, lead: WISHES, bass: '1-1--1--1-1--5--', stab: 'x-....x-....x-..', arp: '1.5.8.5.1.5.8.5.', pad: 0.9, beat: { kick: 'x...x...x..xx...', snare: BACKBEAT, clap: BACKBEAT, hat: HATS, open: OFFBEAT }, fill: 's.ssc.cc' },
    { kind: 'breakdown', bars: 8, chords: 'Eb | Eb | Fm | Eb | Cm | Cm | G7 | G7', bell: slow(`${WISH} | . G4 G4 G4 D#5 - - - | . F4 F4 F4 D5 - - -`), arp: '1...5...8...5...', bass: '1-------1-------', pad: 1.1, beat: { hat: after(4, HATS), kick: 'x...............' }, fill: '....s.ss' },
    { kind: 'verse', bars: 8, chords: KNOCKS_CHORDS, lead: KNOCKS, counter: 'C5 - | - - | B4 - | - - | C5 - | D#5 - | C5 - | C5 B4', bass: '1--1------1--5--', pad: 0.6, beat: { kick: 'x..x......x..x..', snare: HALFTIME, clap: HALFTIME, hat: 'x.xxx.x.x.xxx.xx' }, fill: 's..s.sss' },
    { kind: 'build', bars: 4, chords: STAIRWAY_CHORDS, lead: STAIRWAY, bell: 'C6 - - - | B5 - C6 - | B5 - - - | B5 B5 B5 B5', bass: '1.1.1.1.1.1.1.1.', pad: 0.8, beat: { kick: FOUR, snare: ROLL } },
    { kind: 'climax', bars: 8, chords: KNOCKS_CHORDS, lead: KNOCKS, bell: 'C5 - | - G5 | B4 - | - F5 | C5 - | C5 - | C5 - | C5 G5', counter: 'C5 - | - - | B4 - | - - | C5 - | D#5 - | C5 - | C5 B4', bass: '1--1--1-1--1--5-', stab: 'x-....x-....x-x-', arp: '8.5.3.5.8.5.3.5.', pad: 1,
      beat: { kick: FOUR, snare: BACKBEAT, clap: BACKBEAT, hat: 'xoxxxoxxxoxxxoxx', open: OFFBEAT }, fill: 'c.cc.ccc' },
    { kind: 'climax', bars: 12, chords: `${VICTORY_CHORDS} | F | C | G7 | C G7`, lead: `${VICTORY} | ${VICTORY.split('|').slice(4).join('|')}`, counter: `${DOOR} | ${DOOR.split('|').slice(4).join('|')}`, bass: '1-1--1--1-1--5--', stab: 'x-..x-..x-..x-x-', arp: '1.5.8.5.1.5.8.5.', pad: 1,
      beat: { kick: 'x...x...x...x.x.', snare: BACKBEAT, clap: BACKBEAT, hat: 'xoxxxoxxxoxxxoxx', open: OFFBEAT }, fill: 'ssssssss' }
  ]
};

export const TUNES: Record<string, Tune> = {
  'mountain-king': mountainKing,
  'fur-elise': furElise,
  'turkish-march': turkishMarch,
  'can-can': canCan,
  'canon-overdrive': canon,
  'william-tell': williamTell,
  'fifth-symphony': fifthSymphony
};
