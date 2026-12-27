// How hard every song is, from 1 (relaxing) to 10 (wild), on each difficulty.
// The numbers come from the notes themselves: how many there are per second, on average and in the
// busiest 8 seconds. test/levels.test.ts works them out again, and shows the right table when a song changed.
import { DIFFICULTIES, type Difficulty } from './difficulty';

export function rate(average: number, busiest: number) {
  return Math.min(10, Math.max(1, Math.round(1 + (average * 0.6 + busiest * 0.4 - 1.2) * 1.125)));
}

// Easy, Normal, Hard, Expert
export const LEVELS: Record<string, [number, number, number, number]> = {
  'blanket-fort-radio': [1, 2, 4, 4],
  'teacup-weather': [1, 2, 4, 5],
  'mosslight-village': [1, 2, 5, 7],
  'cloud-laundry': [1, 2, 4, 7],
  'map-of-small-dragons': [1, 3, 5, 7],
  'vending-machine-sunset': [1, 3, 5, 7],
  'penguin-in-platform-shoes': [2, 3, 6, 8],
  'glitterball-detective': [2, 3, 6, 8],
  'elevator-to-saturday': [2, 4, 5, 8],
  'static-in-my-sneakers': [2, 3, 6, 8],
  'ten-thousand-glowsticks': [2, 3, 6, 8],
  'louder-than-the-vacuum': [2, 3, 6, 8],
  'one-more-quarter-please': [2, 4, 6, 9],
  'garage-full-of-amps': [2, 4, 5, 8],
  'paper-plane-postcards': [1, 4, 4, 9],
  'eight-bit-breakfast': [1, 3, 5, 9],
  'hyperspace-karaoke': [1, 3, 6, 9],
  'passport-to-neon': [1, 3, 6, 10],
  'final-form-probably': [1, 3, 6, 9],
  'the-door-has-teeth': [1, 3, 6, 9],
  'bouncy-castle-emergency': [1, 3, 6, 9],
  'trampoline-traffic': [1, 3, 6, 9],
  'rain-on-the-fast-lane': [1, 3, 5, 8],
  'fish-at-full-speed': [1, 3, 5, 8],
  'my-robot-skipped-school': [2, 3, 6, 8],
  'detention-on-mars': [2, 3, 6, 9],
  'error-four-oh-fun': [2, 3, 6, 10],
  'do-not-press-everything': [2, 3, 7, 10],
  'duck-pond-parade': [1, 3, 4, 5],
  'my-first-tree-fort': [2, 3, 5, 6],
  'jelly-bean-bakery': [2, 3, 5, 7],
  'everybody-on-the-tiny-train': [1, 4, 5, 7],
  'ninety-nine-trampolines': [1, 3, 6, 8],
  'escape-from-homework-island': [1, 3, 6, 8],
  'canon-in-d': [1, 3, 5, 6],
  'turkish-march': [2, 4, 7, 8],
  'mountain-king': [2, 3, 6, 8],
  'fur-elise': [2, 4, 5, 8],
  'can-can': [1, 4, 5, 8],
  'monkeys-spinning-monkeys': [1, 3, 4, 5],
  'sneaky-snitch': [1, 2, 3, 4],
  'carefree': [1, 3, 4, 5],
  'local-forecast-elevator': [1, 2, 4, 5],
  'pixelland': [2, 3, 4, 8]
};

export const levelOf = (id: string, difficulty: Difficulty) => LEVELS[id]?.[DIFFICULTIES.indexOf(difficulty)] ?? 1;
