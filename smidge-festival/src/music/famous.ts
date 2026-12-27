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

export const FAMOUS: SongInfo[] = [
  { id: 'canon-in-d', title: 'Canon in D', kind: 'classic', artist: 'Johann Pachelbel', style: 'fantasy', bpm: 104, seed: 5001, seconds: 143.0769231 },
  { id: 'turkish-march', title: 'Turkish March', kind: 'classic', artist: 'Wolfgang Amadeus Mozart', style: 'chiptune', bpm: 124, seed: 5002, seconds: 143.2258065 },
  { id: 'mountain-king', title: 'In the Hall of the Mountain King', kind: 'classic', artist: 'Edvard Grieg', style: 'boss', bpm: 126, seed: 5003, seconds: 134.0205053 }, // the speed at the start, it gets faster
  { id: 'fur-elise', title: 'Für Elise', kind: 'classic', artist: 'Ludwig van Beethoven', style: 'futurebass', bpm: 140, seed: 5004, seconds: 140.5714286 },
  { id: 'can-can', title: 'Can-Can', kind: 'classic', artist: 'Jacques Offenbach', style: 'hardcore', bpm: 148, seed: 5005, seconds: 132.972973 },
  { id: 'monkeys-spinning-monkeys', title: 'Monkeys Spinning Monkeys', kind: 'recording', artist: 'Kevin MacLeod', style: 'disco', bpm: 144, seed: 6001, seconds: 128.3333333, credit: byKevin('Monkeys Spinning Monkeys', 'its beginning added again at the end, faded out, volume and file type changed') },
  { id: 'sneaky-snitch', title: 'Sneaky Snitch', kind: 'recording', artist: 'Kevin MacLeod', style: 'cozy', bpm: 87, seed: 6002, seconds: 135.1724138, credit: byKevin('Sneaky Snitch', 'silence at the end shortened, volume and file type changed') },
  { id: 'carefree', title: 'Carefree', kind: 'recording', artist: 'Kevin MacLeod', style: 'fantasy', bpm: 96, seed: 6003, seconds: 145, credit: byKevin('Carefree') },
  { id: 'local-forecast-elevator', title: 'Local Forecast - Elevator', kind: 'recording', artist: 'Kevin MacLeod', style: 'cozy', bpm: 82, seed: 6004, seconds: 134.6341463, credit: byKevin('Local Forecast - Elevator') },
  { id: 'pixelland', title: 'Pixelland', kind: 'recording', artist: 'Kevin MacLeod', style: 'chiptune', bpm: 115, seed: 6005, seconds: 137.7391304, credit: byKevin('Pixelland') }
];
