// The songs you can pick in Song Select. To add one, add a line.
// Never change or reuse an id: best scores are saved under it.
// Changing a style, seed or bpm changes the song itself, so old best scores would no longer fit.
import { FAMOUS } from './famous';
import type { StyleId } from './song';

export interface Credit { text: string; license: string; url: string; changes: string }

export interface SongInfo {
  id: string;
  title: string;
  style: StyleId;
  seed: number;
  bpm: number;
  seconds: number; // whole length, with the last chord ringing out
  // Famous songs only
  kind?: 'classic' | 'recording';
  artist?: string; // who made it, shown next to the title
  credit?: Credit; // must be shown for recordings
  fourLanes?: true; // has no notes for the fifth lane, so it is always played with four
}

// How long a picked song is, counted in bars. A fast song needs more bars to last as long as a slow one.
const barTime = (bpm: number) => 240 / bpm;
export const ringBars = (bpm: number) => Math.ceil(2.6 / barTime(bpm)); // the last chord rings for at least 2.6 seconds
export const playBars = (bpm: number, seed: number) => {
  const wanted = 126 + (seed % 4) * 5; // seconds. The seed makes some songs a bit longer than others
  return 4 * Math.round((wanted - ringBars(bpm) * barTime(bpm)) / (4 * barTime(bpm)));
};

const song = (id: string, title: string, style: StyleId, bpm: number, seed: number): SongInfo =>
  ({ id, title, style, bpm, seed, seconds: (playBars(bpm, seed) + ringBars(bpm)) * barTime(bpm) });

const ORIGINALS: SongInfo[] = [
  song('blanket-fort-radio', 'Blanket Fort Radio', 'cozy', 86, 101),
  song('teacup-weather', 'Teacup Weather', 'cozy', 90, 202),
  song('mosslight-village', 'Mosslight Village', 'fantasy', 96, 303),
  song('cloud-laundry', 'Cloud Laundry', 'dreampop', 100, 404),
  song('map-of-small-dragons', 'Map of Small Dragons', 'fantasy', 102, 505),
  song('vending-machine-sunset', 'Vending Machine Sunset', 'synthwave', 108, 606),
  song('penguin-in-platform-shoes', 'Penguin in Platform Shoes', 'disco', 116, 707),
  song('glitterball-detective', 'Glitterball Detective', 'disco', 119, 808),
  song('elevator-to-saturday', 'Elevator to Saturday', 'dance', 124, 909),
  song('static-in-my-sneakers', 'Static in My Sneakers', 'electronic', 128, 1010),
  song('ten-thousand-glowsticks', 'Ten Thousand Glowsticks', 'edm', 130, 1111),
  song('louder-than-the-vacuum', 'Louder Than the Vacuum', 'rock', 134, 1212),
  song('one-more-quarter-please', 'One More Quarter, Please', 'retro', 138, 1313),
  song('garage-full-of-amps', 'Garage Full of Amps', 'rock', 141, 1414),
  song('paper-plane-postcards', 'Paper Plane Postcards', 'futurebass', 144, 1515),
  song('eight-bit-breakfast', 'Eight Bit Breakfast', 'chiptune', 152, 1616),
  song('hyperspace-karaoke', 'Hyperspace Karaoke', 'eurodance', 156, 1717),
  song('passport-to-neon', 'Passport to Neon', 'eurodance', 160, 1818),
  song('final-form-probably', 'Final Form, Probably', 'boss', 162, 1919),
  song('the-door-has-teeth', 'The Door Has Teeth', 'boss', 166, 2020),
  song('bouncy-castle-emergency', 'Bouncy Castle Emergency', 'hardcore', 170, 2121),
  song('trampoline-traffic', 'Trampoline Traffic', 'hardcore', 175, 2222),
  song('rain-on-the-fast-lane', 'Rain on the Fast Lane', 'dnb', 174, 2323),
  song('fish-at-full-speed', 'Fish at Full Speed', 'dnb', 177, 2424),
  song('my-robot-skipped-school', 'My Robot Skipped School', 'punk', 184, 2525),
  song('detention-on-mars', 'Detention on Mars', 'punk', 189, 2626),
  song('error-four-oh-fun', 'Error Four Oh Fun', 'glitch', 196, 2727),
  song('do-not-press-everything', 'Do Not Press Everything', 'glitch', 202, 2828),
  // Block nostalgia works at any speed here. In Endless it keeps to one speed
  song('duck-pond-parade', 'Duck Pond Parade', 'blocks', 108, 2929),
  song('my-first-tree-fort', 'My First Tree Fort', 'blocks', 122, 3030),
  song('jelly-bean-bakery', 'Jelly Bean Bakery', 'blocks', 134, 3131),
  song('everybody-on-the-tiny-train', 'Everybody on the Tiny Train', 'blocks', 145, 3232),
  song('ninety-nine-trampolines', 'Ninety-Nine Trampolines', 'blocks', 154, 3333),
  song('escape-from-homework-island', 'Escape from Homework Island', 'blocks', 168, 3434)
];
// The small file for friends comes without the recordings
const small = typeof window !== 'undefined' && Boolean(window.__FESTIVAL_SMALL__);
export const SONGS: SongInfo[] = [...ORIGINALS, ...FAMOUS.filter((s) => !small || s.kind !== 'recording')];
export const findSong = (id: string) => SONGS.find((s) => s.id === id);

// Song speeds, used by the filter in Song Select and the Vibe picker in Endless
export type Vibe = 'chill' | 'groovy' | 'fast';
export const vibeOf = (bpm: number): Vibe => (bpm < 115 ? 'chill' : bpm < 150 ? 'groovy' : 'fast');
