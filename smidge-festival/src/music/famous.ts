// The famous songs in Song Select. Only facts live here, the music itself is somewhere else:
//   classic   = an old tune everybody may use, played by the game's own instruments (classics.ts)
//   recording = a real recording, kept in public/songs (recordings.ts)
// Never change or reuse an id: best scores are saved under it.
import type { SongInfo } from './songs';

// Kevin MacLeod shares his music for free, as long as he is named like this
const byKevin = (title: string, changes = 'shortened, faded out, volume and file type changed') => ({
  text: `"${title}" Kevin MacLeod (incompetech.com)`, license: 'Creative Commons: By Attribution 4.0 License',
  url: 'https://creativecommons.org/licenses/by/4.0/', changes
});

// Too calm for this game, so they left the list (their files are on the shelf in tools/prepare-songs): sneaky-snitch, carefree,
// local-forecast-elevator, and the slow canon-in-d. Their ids are in RETIRED (songs.ts)
export const FAMOUS: SongInfo[] = [
  { id: 'canon-overdrive', title: 'Canon in D: Overdrive', kind: 'classic', artist: 'Johann Pachelbel', style: 'skyline', bpm: 150, seed: 5006, seconds: 124.8 },
  { id: 'william-tell', title: 'William Tell Gallop', kind: 'classic', artist: 'Gioachino Rossini', style: 'tavern', bpm: 154, seed: 5007, seconds: 127.7922078 },
  { id: 'fifth-symphony', title: 'Fifth Symphony', kind: 'classic', artist: 'Ludwig van Beethoven', style: 'drift', bpm: 148, seed: 5008, seconds: 126.4864865 },
  { id: 'turkish-march', title: 'Turkish March', kind: 'classic', artist: 'Wolfgang Amadeus Mozart', style: 'chiptune', bpm: 124, seed: 5002, seconds: 143.2258065 },
  { id: 'mountain-king', title: 'In the Hall of the Mountain King', kind: 'classic', artist: 'Edvard Grieg', style: 'boss', bpm: 126, seed: 5003, seconds: 134.0205053 }, // the speed at the start, it gets faster
  { id: 'fur-elise', title: 'Für Elise', kind: 'classic', artist: 'Ludwig van Beethoven', style: 'futurebass', bpm: 140, seed: 5004, seconds: 140.5714286 },
  { id: 'can-can', title: 'Can-Can', kind: 'classic', artist: 'Jacques Offenbach', style: 'hardcore', bpm: 148, seed: 5005, seconds: 132.972973 },
  { id: 'monkeys-spinning-monkeys', title: 'Monkeys Spinning Monkeys', kind: 'recording', artist: 'Kevin MacLeod', style: 'disco', bpm: 144, seed: 6001, seconds: 128.3333333, credit: byKevin('Monkeys Spinning Monkeys', 'its beginning added again at the end, faded out, volume and file type changed') },
  { id: 'pixelland', title: 'Pixelland', kind: 'recording', artist: 'Kevin MacLeod', style: 'chiptune', bpm: 115, seed: 6005, seconds: 137.7391304, credit: byKevin('Pixelland') }
];
