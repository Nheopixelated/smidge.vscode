// How hard every song is, from 1 (relaxing) to 10 (wild), on each difficulty. Only Expert goes on to 12.
// The numbers come from the notes themselves: how many there are per second, on average and in the
// busiest 8 seconds. test/levels.test.ts works them out again, and shows the right table when a song changed.
import { DIFFICULTIES, type Difficulty } from './difficulty';

export const TOP: Record<Difficulty, number> = { easy: 10, normal: 10, hard: 10, expert: 12 };
export function rate(average: number, busiest: number, top = 10) {
  return Math.min(top, Math.max(1, Math.round(1 + (average * 0.6 + busiest * 0.4 - 1.2) * 1.125)));
}

// Easy, Normal, Hard, Expert
export const LEVELS: Record<string, [number, number, number, number]> = {
  'penguin-in-platform-shoes': [2, 3, 6, 9],
  'glitterball-detective': [2, 3, 6, 9],
  'elevator-to-saturday': [2, 4, 5, 9],
  'blanket-fort-rave': [2, 3, 5, 9],
  'static-in-my-sneakers': [2, 3, 6, 9],
  'grand-piano-on-wheels': [2, 3, 6, 10],
  'ten-thousand-glowsticks': [2, 3, 6, 9],
  'vending-machine-sunrise': [2, 3, 6, 10],
  'louder-than-the-vacuum': [2, 3, 6, 9],
  'ladder-to-the-moon': [2, 3, 6, 9],
  'one-more-quarter-please': [2, 4, 6, 9],
  'ten-seconds-to-sunrise': [2, 3, 5, 10],
  'mosslight-stampede': [2, 4, 5, 10],
  'garage-full-of-amps': [2, 4, 5, 9],
  'small-dragons-big-plans': [1, 4, 5, 10],
  'shopping-cart-drift': [1, 4, 4, 10],
  'paper-plane-postcards': [1, 4, 4, 10],
  'raccoon-getaway-car': [1, 3, 5, 9],
  'eight-bit-breakfast': [1, 3, 5, 10],
  'teacup-hurricane': [1, 3, 6, 9],
  'hyperspace-karaoke': [1, 3, 6, 10],
  'laundry-day-in-the-clouds': [1, 3, 6, 9],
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
  'my-first-tree-fort': [2, 3, 5, 7],
  'jelly-bean-bakery': [2, 3, 5, 8],
  'duck-pond-derby': [2, 3, 5, 9],
  'everybody-on-the-tiny-train': [1, 4, 5, 9],
  'ninety-nine-trampolines': [1, 3, 6, 9],
  'escape-from-homework-island': [1, 3, 6, 9],
  'canon-overdrive': [1, 4, 6, 10],
  'william-tell': [1, 3, 6, 10],
  'fifth-symphony': [1, 4, 5, 10],
  'turkish-march': [2, 4, 7, 9],
  'mountain-king': [2, 3, 6, 9],
  'fur-elise': [2, 4, 5, 10],
  'can-can': [1, 4, 5, 10],
  'monkeys-spinning-monkeys': [1, 3, 4, 6],
  'pixelland': [2, 3, 4, 9]
};

export const levelOf = (id: string, difficulty: Difficulty) => LEVELS[id]?.[DIFFICULTIES.indexOf(difficulty)] ?? 1;
