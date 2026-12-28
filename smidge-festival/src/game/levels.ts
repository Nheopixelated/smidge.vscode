// How hard every song is, from 1 (relaxing) to 10 (wild), on each difficulty. Only Expert goes on to 12. Only Expert goes on to 12.
// The numbers come from the notes themselves: how many there are per second, on average and in the
// busiest 8 seconds. test/levels.test.ts works them out again, and shows the right table when a song changed.
import { DIFFICULTIES, type Difficulty } from './difficulty';

export const TOP: Record<Difficulty, number> = { easy: 10, normal: 10, hard: 10, expert: 12 };
export function rate(average: number, busiest: number, top = 10) {
  return Math.min(top, Math.max(1, Math.round(1 + (average * 0.6 + busiest * 0.4 - 1.2) * 1.125)));
}

// Easy, Normal, Hard, Expert
export const LEVELS: Record<string, [number, number, number, number]> = {
  'blanket-fort-radio': [1, 2, 4, 7],
  'teacup-weather': [1, 2, 4, 7],
  'mosslight-village': [1, 2, 5, 8],
  'cloud-laundry': [1, 2, 4, 8],
  'map-of-small-dragons': [1, 3, 5, 8],
  'vending-machine-sunset': [1, 3, 5, 9],
  'penguin-in-platform-shoes': [2, 3, 6, 9],
  'glitterball-detective': [2, 3, 6, 9],
  'elevator-to-saturday': [2, 4, 5, 9],
  'static-in-my-sneakers': [2, 3, 6, 9],
  'ten-thousand-glowsticks': [2, 3, 6, 9],
  'louder-than-the-vacuum': [2, 3, 6, 9],
  'one-more-quarter-please': [2, 4, 6, 9],
  'garage-full-of-amps': [2, 4, 5, 9],
  'paper-plane-postcards': [1, 4, 4, 10],
  'eight-bit-breakfast': [1, 3, 5, 10],
  'hyperspace-karaoke': [1, 3, 6, 10],
  'passport-to-neon': [1, 3, 6, 10],
  'final-form-probably': [1, 3, 6, 10],
  'the-door-has-teeth': [1, 3, 6, 10],
  'bouncy-castle-emergency': [1, 3, 6, 10],
  'trampoline-traffic': [1, 3, 6, 10],
  'rain-on-the-fast-lane': [1, 3, 5, 10],
  'fish-at-full-speed': [1, 3, 5, 10],
  'my-robot-skipped-school': [2, 3, 6, 10],
  'detention-on-mars': [2, 3, 6, 10],
  'error-four-oh-fun': [2, 3, 6, 10],
  'do-not-press-everything': [2, 3, 7, 10],
  'duck-pond-parade': [1, 3, 4, 7],
  'my-first-tree-fort': [2, 3, 5, 7],
  'jelly-bean-bakery': [2, 3, 5, 8],
  'everybody-on-the-tiny-train': [1, 4, 5, 9],
  'ninety-nine-trampolines': [1, 3, 6, 9],
  'escape-from-homework-island': [1, 3, 6, 9],
  'canon-in-d': [1, 3, 5, 8],
  'turkish-march': [2, 4, 7, 9],
  'mountain-king': [2, 3, 6, 9],
  'fur-elise': [2, 4, 5, 10],
  'can-can': [1, 4, 5, 10],
  'monkeys-spinning-monkeys': [1, 3, 4, 6],
  'sneaky-snitch': [1, 2, 3, 4],
  'carefree': [1, 3, 4, 6],
  'local-forecast-elevator': [1, 2, 4, 6],
  'pixelland': [2, 3, 4, 9]
};

export const levelOf = (id: string, difficulty: Difficulty) => LEVELS[id]?.[DIFFICULTIES.indexOf(difficulty)] ?? 1;
