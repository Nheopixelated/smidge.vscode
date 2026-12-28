// The body movement shared by every kind of Smidge, so a new model dances right away.
// It is built in layers: idle + groove + dance move + reaction. Moves are written as poses that he strikes and holds. Everything is worked out
// from the pose alone, so the same moment of the song always gives the same movement.
import type { Act, Pose } from './types';

export interface Motion {
  x: number; y: number; // where the whole body is
  turn: number; spin: number; // which way it faces; spin is the extra full turn in a trick
  tilt: number; lean: number; // tipping sideways, and forwards (+) or backwards (-)
  squash: number; // 1 is normal, lower is flatter
  nod: number; hip: number; // head forwards, and hips to the side over planted feet
  armL: number; armR: number; // 0 straight out, + up, - down
  swingL: number; swingR: number; // arms + forwards, - backwards
  step: number; // standing: which foot lifts, -1 right to 1 left
  stride: number; knee: number; // how far feet reach, and how high they lift
  lookX: number; lookY: number; // where the eyes point, -1 to 1
}
export const newMotion = (): Motion => ({
  x: 0, y: 0, turn: 0, spin: 0, tilt: 0, lean: 0, squash: 1, nod: 0, hip: 0, armL: 0, armR: 0,
  swingL: 0, swingR: 0, step: 0, stride: 0, knee: 0, lookX: 0, lookY: 0
});
const START = newMotion();

const TAU = Math.PI * 2;
const wave = (x: number) => Math.sin(x * Math.PI); // up and down once every 2
const hop = (x: number) => Math.abs(wave(x)); // off the ground between whole numbers
const onBeat = (x: number) => 0.5 + 0.5 * Math.cos(x * TAU); // 1 on every whole number
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const ease = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const wrap = (v: number, size: number) => ((v % size) + size) % size;
const chance = (n: number) => wrap(Math.sin(n * 12.9898) * 43758.5453, 1); // same n, same answer

// ---- Phrasing: the difference between a pose and a wobble ----
const LANDS = 0.62; // the part of a strike where the pose is first reached. That moment sits on the beat
// From one pose to the next: a small wind-up the other way, a fast move, slightly too far, and settle
const strike = (t: number) => t <= 0 ? 0 : t >= 1 ? 1
  : t < 0.16 ? -0.07 * ease(t / 0.16)
  : t < LANDS ? mix(-0.07, 1.07, ease((t - 0.16) / (LANDS - 0.16))) : mix(1.07, 1, ease((t - LANDS) / (1 - LANDS)));
// Up between a and b, down again between b and c
const pulse = (x: number, a: number, b: number, c: number) => (x < b ? ease((x - a) / (b - a)) : ease((c - x) / (c - b)));
// Gets there early, stays, and leaves late. x runs from 0 to 1
const hold = (x: number, there: number, leaves: number) => ease(x / there) * ease((1 - x) / (1 - leaves));

// Dancing on every beat of a very fast song looks frantic. Above this speed he moves on every second beat.
const FAST = 153; // beats per minute
// How much of his dance fits in one beat: all of it, or half. A part of the song never changes speed,
// so this stays the same until the next part begins, and there he is back in his neutral pose.
export const pace = (p: Pose) => (p.beatLen * FAST < 60 ? 0.5 : 1);
// Steps the runner has taken. A foot lands on every whole number: twice a beat, or once in fast songs and calm mode
export const stepsAt = (p: Pose) => p.beat * (p.calm ? 1 : 2 * pace(p));

// ---------------------------------------------------------------------------
// The dance moves. b runs from 0 to 8, w is how strongly the move shows (0 to 1).
// Each one only adds to the motion, times w, so moves can fade into each other.
// ---------------------------------------------------------------------------
type Move = (m: Motion, b: number, w: number) => void;
// The body goes first. Arms arrive a moment later and the head last, so he never moves like one solid block
const PARTS = ['x', 'y', 'turn', 'tilt', 'lean', 'squash', 'hip', 'step', 'stride', 'knee', 'armL', 'armR', 'swingL', 'swingR', 'nod'] as const;
const ARMS = 10, HEAD = 14; // where those begin in the list
type Look = Partial<Record<(typeof PARTS)[number], number>>;

// A move is a list of poses, each with the beat it lands on. In between he holds still, or does what `also` adds.
// The third number is how many beats the change takes: short is sharp, long is lazy.
function poses(keys: [at: number, look: Look, takes?: number][], also?: Move): Move {
  const list = keys.map(([at, look, takes = 0.9], i) => ({ at: at - takes * LANDS, takes, by: PARTS.map((k) => (look[k] ?? 0) - (i ? keys[i - 1][1][k] ?? 0 : 0)) }));
  return (m, b, w) => {
    for (const { at, takes, by } of list) {
      if (b <= at) break;
      const body = strike((b - at) / takes) * w, arms = strike((b - at - 0.1) / takes) * w, head = strike((b - at - 0.15) / takes) * w;
      for (let i = 0; i < by.length; i++) if (by[i]) m[PARTS[i]] += by[i] * (i < ARMS ? body : i < HEAD ? arms : head);
    }
    also?.(m, b, w);
  };
}
// A real jump: crouch, up, hang for a moment, and a soft landing exactly on the beat `land`
function leap(m: Motion, b: number, land: number, takes: number, high: number, w: number) {
  const from = land - takes, u = (b - from) / takes;
  if (b < from - 0.5 || b > land + 0.6) return;
  if (u > 0 && u < 1) { m.y += (1 - Math.abs(2 * u - 1) ** 2.4) * high * w; m.squash += wave(u) * 0.05 * w; }
  m.squash -= (pulse(b, from - 0.4, from - 0.06, from + 0.14) * 0.09 + pulse(b, land - 0.05, land + 0.09, land + 0.5) * (0.05 + high * 0.14)) * w;
}
const REST: Look = {};

const STAR = poses([[1.5, { armL: 1.7, tilt: 0.08 }, 0.72], [2.2, { armL: 0.1 }, 0.72], [3.5, { armL: 1.7, tilt: -0.08, turn: 0.25 }, 0.72], [4.2, { armL: 0.2, squash: -0.05 }, 0.72], [5, { armL: 1.6, tilt: 0.16, lean: -0.12, hip: 0.08, step: -1 }], [7, REST]]);
// The singer has one free hand (armL), the other one holds the microphone
export const SINGER: Record<string, Move> = {
  // Steps to a side, then reaches up into it
  sideStep: poses([[1, { x: 0.34, tilt: 0.1, hip: 0.05, step: 0.9, armL: 0.2 }], [2, { x: 0.36, tilt: -0.15, hip: 0.08, armL: 1.45 }],
    [3.5, { x: -0.3, tilt: -0.1, hip: -0.05, step: -0.9, armL: 0.3 }], [4.5, { x: -0.34, tilt: 0.16, hip: -0.08, armL: 1.5, nod: -0.05 }], [6.6, REST, 1.3]]),
  // Winds up low, then a fist in the air. Between the punches he stands still
  pump: poses([[1, { lean: 0.12, squash: -0.09, armL: -0.3, swingL: -0.6, turn: 0.3, nod: 0.08 }], [2, { lean: -0.12, squash: 0.03, armL: 1.6, turn: -0.12, nod: -0.06 }],
    [4, { lean: 0.12, squash: -0.09, armL: -0.3, swingL: -0.6, turn: -0.35, nod: 0.08 }], [5, { lean: -0.14, squash: 0.04, armL: 1.6, turn: 0.15, nod: -0.06 }], [6.8, REST, 1.2]],
    (m, b, w) => { leap(m, b, 2.1, 0.5, 0.09, w); leap(m, b, 5.1, 0.5, 0.12, w); }),
  // A long pointing arm that sweeps over the crowd
  point: poses([[1, { turn: -0.55, hip: -0.08, tilt: 0.08, lean: 0.12, armL: 0.95, swingL: 0.5 }], [3, { turn: 0.5, hip: 0.09, tilt: -0.14, lean: 0.1, armL: 1.2, swingL: 0.6 }, 1.7],
    [5, { turn: 0, lean: -0.16, armL: 1.5, nod: -0.08 }], [6.8, REST, 1.2]]),
  // Low and quick, one twist on each beat, and a freeze after the third
  twist: poses([[1, { turn: 0.5, hip: -0.08, squash: -0.09, swingL: 0.7, armL: 0.35, step: 0.4 }, 0.7], [2, { turn: -0.5, hip: 0.08, squash: -0.09, swingL: -0.7, armL: 0.35, step: -0.4 }, 0.7],
    [3, { turn: 0.55, hip: -0.09, squash: -0.12, swingL: 0.9, armL: 0.6, step: 0.9 }, 0.7], [5, { turn: -0.5, hip: 0.08, squash: -0.09, swingL: -0.7, armL: 0.35, step: -0.4 }, 0.7],
    [6, { turn: 0.2, squash: 0.03, armL: 1.3, tilt: 0.1 }, 0.7], [7.1, REST]]),
  // Bent over the microphone, nodding with his whole head
  rock: poses([[1, { lean: 0.16, turn: -0.3, squash: -0.05, armL: 1.1, tilt: 0.05, x: -0.1 }], [4, { lean: 0.16, turn: 0.3, squash: -0.05, armL: 1.1, tilt: -0.05, x: 0.1 }], [6, { lean: -0.18, armL: 1.6, nod: -0.1 }], [7.1, REST]],
    (m, b, w) => { const bang = hold(b / 5.6, 0.2, 0.85); m.nod += onBeat(b - 0.1) ** 2 * 0.24 * bang * w; m.lean += onBeat(b) ** 2 * 0.07 * bang * w; }),
  // Shakes his shoulders, then freezes and looks pleased
  shimmy: poses([[1, { x: -0.22, turn: 0.25, lean: -0.08, armL: 0.35 }], [3, { x: -0.22, turn: 0.3, lean: -0.14, tilt: 0.12, armL: 0.9, step: -0.8 }], [4.5, { x: 0.22, turn: -0.25, lean: -0.08, armL: 0.35 }],
    [6, { x: 0.2, turn: -0.3, lean: -0.14, tilt: -0.12, armL: 0.9, step: 0.8 }], [7.1, REST]],
    (m, b, w) => { const shake = hold((b - 0.9) / 1.9, 0.15, 0.8) + hold((b - 4.3) / 1.5, 0.15, 0.8); m.tilt += wave(b * 4) * 0.055 * shake * w; m.armL += wave(b * 4 - 0.4) * 0.22 * shake * w; }),
  // ---- Bolder moves, unlocked by a good combo ----
  starJump(m, b, w) { leap(m, b, 2, 0.95, 0.4, w); leap(m, b, 4, 0.95, 0.44, w); STAR(m, b, w); }, // two big star jumps and a pose
  // Walks across the stage like he owns it, and stops for the photo
  strut: poses([[1, { x: 0.2, turn: 0.6, tilt: -0.11, step: 1, swingL: 0.8 }], [2, { x: 0.42, turn: 0.6, tilt: 0.11, step: -1, swingL: -0.8 }], [3, { x: 0.52, turn: -0.15, lean: -0.15, tilt: -0.12, armL: 1.3, hip: 0.1 }],
    [5, { x: 0.15, turn: -0.65, tilt: 0.11, step: -1, swingL: 0.8 }], [6, { x: -0.15, turn: -0.65, tilt: -0.11, step: 1, swingL: -0.8 }], [7.1, REST]]),
  // Clicks from pose to pose like an old arcade machine: very sharp, and dead still in between
  robot: poses([[1, { turn: -0.55, tilt: 0.14, armL: 0.35 }, 0.42], [2, { turn: -0.55, tilt: 0.14, armL: 1.5, x: -0.2 }, 0.42], [3, { turn: 0.55, tilt: -0.14, armL: 0.35, swingL: 0.9, squash: -0.08, x: -0.2 }, 0.4],
    [4, { turn: 0.55, tilt: -0.14, armL: -0.4, x: 0.2 }, 0.42], [5, { armL: 0.35, swingL: 1, squash: -0.08, x: 0.2 }, 0.42], [6, { armL: 1.5, tilt: 0.14 }, 0.42], [7.2, REST, 0.55]]),
  // A proper kick to one side, back over his feet, and one to the other side
  kicks: poses([[1.5, { tilt: 0.24, step: -1.5, stride: 1.5, hip: -0.07, turn: 0.25, armL: 1.3 }, 0.7], [2.6, { squash: -0.08, armL: 0.1 }, 0.7], [3.5, { tilt: -0.24, step: 1.5, stride: 1.5, hip: 0.07, turn: -0.25, armL: 0.8 }, 0.7],
    [4.6, { squash: -0.08, armL: 0.1 }, 0.7], [5.5, { tilt: 0.26, step: -1.5, stride: 1.5, hip: -0.07, lean: -0.1, armL: 1.5 }, 0.7], [7, REST]])
};

// Smidge Power: a hero, so chest out, arms high and long held poses
const HERO_JUMPS = poses([[1.5, { armL: 1.7, turn: 0.5, x: 0.25, lean: -0.12 }, 0.72], [2.3, { armL: 0.5, turn: 0.35, x: 0.35 }, 0.72], [3.5, { armL: 1.7, turn: -0.5, x: -0.15, lean: -0.12 }, 0.72], [4.3, { armL: 0.5, turn: -0.35, x: -0.3 }, 0.72],
  [5.6, { armL: 1.8, lean: -0.2, hip: 0.08, tilt: 0.1 }], [7.2, REST]]);
const SINGER_BOOST: Record<string, Move> = {
  powerJump(m, b, w) { leap(m, b, 2, 1, 0.5, w); leap(m, b, 4, 1, 0.54, w); HERO_JUMPS(m, b, w); }, // high jumps, facing a new side each time
  // Slides on his heels, leaning way back with one hand high
  rockStar: poses([[1, { lean: -0.3, x: 0.4, tilt: -0.2, armL: 1.7, step: 1.2, stride: 1 }], [3, { lean: -0.3, x: -0.4, tilt: 0.2, armL: 1.5, step: -1.2, stride: 1 }, 1.2], [4.6, { lean: 0.3, squash: -0.1, armL: 0.2, swingL: -0.8, nod: 0.15 }], [5.6, { lean: -0.32, armL: 1.8, squash: 0.05 }], [7.2, REST]],
    (m, b, w) => leap(m, b, 5.8, 0.6, 0.22, w)),
  // Floats from side to side, and stops high in the middle
  figureEight: poses([[1.2, { x: 0.45, tilt: -0.2, armL: 1.5, turn: 0.5, y: 0.12 }, 1.3], [3.2, { x: -0.4, tilt: 0.2, armL: 0.7, swingL: 0.8, turn: -0.6, y: 0.12 }, 1.5], [5.2, { x: 0.05, armL: 1.7, lean: -0.2, y: 0.2 }, 1.3], [7.2, REST, 1.1]])
};

// You mostly see the runner's back, so his arms, his tilt and looking round at you have to tell the story.
// A turn of about 2.4 shows you his face.
const SKIP = poses([[0.6, { armL: 1.1, armR: -0.2, tilt: 0.1, lean: -0.08, knee: 0.5 }, 0.7], [1.6, { armL: -0.2, armR: 1.1, tilt: -0.1, lean: -0.08, knee: 0.5 }, 0.7], [2.6, { armL: 1.2, armR: 1.2, lean: -0.12, knee: 0.5 }, 0.7],
  [3.9, { armL: 0.5, armR: 1.1, turn: 2.35, stride: -0.3, tilt: 0.08 }, 1.3], [5, { armL: -0.2, armR: 1.1, tilt: -0.1, knee: 0.5 }], [5.9, { armL: 1.3, armR: 1.3, lean: -0.12 }, 0.7], [7, REST]]);
const LEAPS = poses([[1.3, { armL: 1.4, armR: 1.4, stride: 0.6, lean: 0.14 }, 0.7], [2.2, { armL: 0, armR: 0 }, 0.7], [3.3, { armL: 1.5, armR: 1.5, stride: 0.6, lean: 0.14, turn: 0.4 }, 0.7], [4.2, { armL: 0, armR: 0 }, 0.7], [5.4, { turn: 2.35, armL: 1.3, armR: 1.3, lean: -0.1 }, 1.2], [7.1, REST, 1.3]]);
export const RUNNER: Record<string, Move> = {
  // A relaxed run, and a wave over the shoulder
  jog: poses([[1, { tilt: 0.06, armL: 0.25, armR: 0.25 }], [3, { turn: 2.35, tilt: 0.1, armR: 1.5, armL: 0.1, lean: -0.08 }, 1.5], [6, { turn: -0.15, armL: 0.2, armR: 0.2 }, 1.5], [7.2, REST]],
    (m, b, w) => { m.armR += wave(b * 2) * 0.3 * hold((b - 2.9) / 2.2, 0.2, 0.8) * w; }),
  // Long skating curves. The outer arm comes up to keep his balance
  weave: poses([[1, { x: 0.22, tilt: 0.24, turn: -0.3, armL: -0.35, armR: 1.2, stride: -0.3 }, 1.2], [3, { x: -0.22, tilt: -0.24, turn: 0.4, armL: 1.2, armR: -0.35, stride: -0.3 }, 1.4], [5, { x: 0.2, tilt: 0.24, turn: -0.3, armL: -0.35, armR: 1.2, stride: -0.3 }, 1.4], [6.9, REST, 1.2]]),
  // Skip, skip, skip and glide
  skip(m, b, w) {
    leap(m, b, 1, 0.7, 0.16, w); leap(m, b, 2, 0.7, 0.16, w); leap(m, b, 3, 0.7, 0.24, w); leap(m, b, 6.2, 0.7, 0.24, w);
    SKIP(m, b, w);
  },
  // Marches like the leader of a parade, and salutes
  highKnees: poses([[1, { lean: -0.16, knee: 1.1, stride: -0.35, armL: 1.1, armR: -0.3 }, 0.7], [2, { lean: -0.16, knee: 1.1, stride: -0.35, armL: -0.3, armR: 1.1 }, 0.7], [3, { lean: -0.16, knee: 1.1, stride: -0.35, armL: 1.1, armR: -0.3 }, 0.7],
    [4.4, { lean: -0.16, knee: 0.8, turn: 2.35, armR: 1.5, armL: -0.4, tilt: 0.06, nod: -0.06 }, 1.3], [7, REST, 1.4]]),
  // ---- Bolder variations, unlocked by a good combo ----
  // Arms out like wings, tipping far into each curve
  airplane: poses([[1, { armL: 0.6, armR: 0.6, lean: 0.12 }], [2, { armL: -0.1, armR: 1.1, tilt: 0.32, x: 0.26, lean: 0.12, turn: -0.35 }, 1.2], [4, { armL: 1.1, armR: -0.1, tilt: -0.32, x: -0.26, lean: 0.12, turn: 0.5 }, 1.5], [5.8, { armL: 0.6, armR: 0.6, turn: 2.35, lean: -0.12 }, 1.3], [7.1, REST, 1.3]]),
  // Turns round and dances at you while his feet keep running
  backwards: poses([[1.2, { turn: 2.55, lean: -0.14, armL: 0.3, armR: 1.4, tilt: 0.12 }, 1.4], [3, { turn: 2.5, lean: -0.14, armL: 1.4, armR: 0.3, tilt: -0.14 }], [4, { turn: 2.55, lean: -0.14, armL: 0.3, armR: 1.4, tilt: 0.14 }], [5, { turn: 2.5, lean: -0.2, armL: 1.5, armR: 1.5 }], [7, REST, 1.5]]),
  leaps(m, b, w) { leap(m, b, 2, 1.2, 0.42, w); leap(m, b, 4, 1.2, 0.46, w); LEAPS(m, b, w); }, // two long jumps with everything stretched out
  // Low and fast with his arms swept back, then a cheeky look behind him
  sprint: poses([[1, { lean: 0.24, squash: -0.09, stride: 0.5, swingL: -1, swingR: -1, armL: 0.45, armR: 0.45 }], [4.6, { lean: 0.1, squash: -0.05, stride: 0.4, turn: 2.35, armL: 0.6, armR: 0.9, tilt: 0.12 }, 1.2], [7, REST, 1.4]],
    (m, b, w) => { m.hip += wave(b) * 0.05 * w; })
};
const ROCKETS = poses([[1.2, { armL: 1.6, armR: 1.6, stride: 0.6, lean: -0.1 }, 0.7], [2.2, { armL: 0.3, armR: 0.3 }, 0.7], [3.4, { turn: 2.5, armL: 1.6, armR: 1.6, stride: 0.6, lean: -0.12 }, 1.2], [5, { turn: 2.5, armL: 1.5, armR: -0.3, tilt: 0.2, lean: -0.16 }], [7.1, REST, 1.4]]);
const VICTORY = poses([[1, { x: 0.22, tilt: 0.24, armL: 1.5, armR: 1.2, knee: 0.8, lean: -0.12 }], [2.5, { x: -0.22, tilt: -0.24, armL: 1.2, armR: 1.5, knee: 0.8, lean: -0.12 }], [4.2, { turn: 2.5, armL: 1.6, armR: 1.6, lean: -0.2, knee: 0.6 }, 1.3], [7, REST, 1.4]]);
const RUNNER_BOOST: Record<string, Move> = {
  // Flies along with one fist up, and banks into the curves
  superHero: poses([[1, { y: 0.3, armL: 1.6, armR: -0.4, lean: 0.24, stride: 0.4 }, 1.1], [3, { y: 0.34, armL: 1.6, armR: -0.4, lean: 0.24, tilt: 0.28, x: 0.24, stride: 0.4 }, 1.4], [5, { y: 0.34, armL: -0.4, armR: 1.6, lean: 0.24, tilt: -0.28, x: -0.24, turn: 0.5, stride: 0.4 }, 1.4], [7.2, REST, 1.3]]),
  rocketLeaps(m, b, w) { leap(m, b, 2, 1.3, 0.54, w); leap(m, b, 4.2, 1.3, 0.58, w); ROCKETS(m, b, w); }, // huge leaps, turning towards you in the second
  victoryLap(m, b, w) { leap(m, b, 1.1, 0.6, 0.2, w); leap(m, b, 2.6, 0.6, 0.2, w); leap(m, b, 4.4, 0.8, 0.34, w); VICTORY(m, b, w); } // a zigzag with both arms high
};
const book = (easy: Move[], bold: Move[], boost: Move[]) => ({ easy, bold, boost });
const MOVES = {
  singer: book(Object.values(SINGER).slice(0, 6), Object.values(SINGER).slice(6), Object.values(SINGER_BOOST)),
  runner: book(Object.values(RUNNER).slice(0, 4), Object.values(RUNNER).slice(4), Object.values(RUNNER_BOOST))
};

// How much of this moment belongs to the dance move, 0 to 1. The groove steps back for it
function danceShare(p: Pose) {
  // Every move fades in and out, so the next one always starts from a neutral body
  const now = wrap(p.beat, 8), fade = pace(p) < 1 ? 1.2 : 0.8;
  // Calm parts dance only the first half of a phrase, and rest for the second
  const quiet = ease((0.4 - p.lively) / 0.25) * ease((now - 3.6) / 1.4) * (1 - p.boost);
  return ease(now / fade) * ease((8 - now) / fade) * (1 - quiet * 0.9);
}

function dance(m: Motion, p: Pose, w: number) {
  if (w <= 0) return;
  // In a fast song one phrase shows half of a move. Every other phrase shows the second half, to the other side
  const b = wrap(p.beat * pace(p), 8);
  const { easy, bold, boost } = MOVES[p.mode];
  // Of every three phrases, one stays simple, one turns bold with some combo and one with a lot
  const n = wrap(p.phrase, 5040), kind = n % 3;
  const which = (n - kind) / 3 + kind * 2; // so every group of three gets different moves
  const brave = kind === 0 ? 0 : ease((p.confidence - (kind === 1 ? 0.2 : 0.5)) / 0.25);
  const normal = w * (1 - p.boost);
  if (normal * (1 - brave) > 0) easy[which % easy.length](m, b, normal * (1 - brave));
  if (normal * brave > 0) bold[which % bold.length](m, b, normal * brave);
  if (p.boost > 0) boost[n % boost.length](m, b, w * p.boost);
}

// ---------------------------------------------------------------------------
// Standing about. It must not look like a loop, so everything has its own uneven gaps
// ---------------------------------------------------------------------------
// Rests on a spot between -1 and 1, then moves on to another one. `every` seconds on average, but never regular
function wander(t: number, every: number, seed: number, takes: number, late = 0) {
  const n = Math.floor(t / every), since = t - n * every - chance(n + seed) * every * 0.5 - late;
  return mix(chance(n - 1 + seed * 7) * 2 - 1, chance(n + seed * 7) * 2 - 1, ease(since / takes));
}

function idle(m: Motion, p: Pose, w: number, size: number) {
  const t = p.idle;
  m.squash += Math.sin(t * 1.9) * 0.016 * mix(0.4, 1, w);
  m.armL += Math.sin(t * 1.9 - 0.6) * 0.06 * w;
  m.armR += Math.sin(t * 1.9 - 0.6) * 0.06 * w;
  // The eyes go first, the body follows a little later and only part of the way
  m.lookX = wander(t, 2.3, 3, 0.13) * w;
  m.lookY = wander(t, 2.3, 5, 0.13) * 0.8 * w;
  m.turn += wander(t, 2.3, 3, 0.55, 0.22) * 0.2 * w * size;
  m.nod -= wander(t, 2.3, 5, 0.55, 0.22) * 0.05 * w * size;
  // Shifts his weight from one leg to the other
  const weight = wander(t, 4.7, 11, 0.8);
  m.hip += weight * 0.075 * w * size;
  m.tilt -= weight * 0.05 * w * size;

  // Now and then a little gesture, never the same one twice in a row
  const slot = Math.floor(t / 6.7);
  const g = clamp((t - slot * 6.7 - 0.7 - chance(slot + 50) * 3) / 2.5, 0, 1); // 0 to 1 through the gesture
  const show = hold(g, 0.18, 0.78) * w * size;
  if (show <= 0) return;
  const settle = 1 - show; // his eyes let go of what they were looking at
  switch (wrap(slot * 3 + Math.floor(chance(slot + 70) * 3), 8)) {
    case 0: m.armL += (1.5 + Math.sin(g * 24) * 0.35) * show; m.tilt -= 0.12 * show; m.hip += 0.05 * show; break; // waves hello
    case 1: { // hears something: eyes, then head, then he leans to see it
      const side = slot % 2 ? 1 : -1;
      m.lookX = m.lookX * settle + side * ease(g * 12) * show; m.turn += side * 0.5 * ease((g - 0.12) * 5) * show; m.lean += 0.12 * ease((g - 0.3) * 5) * show; m.squash += 0.03 * show; break;
    }
    case 2: m.y += (pulse(g, 0.18, 0.3, 0.42) + pulse(g, 0.44, 0.54, 0.64) * 0.6) * 0.14 * show; m.squash -= (pulse(g, 0, 0.14, 0.24) + pulse(g, 0.38, 0.44, 0.52)) * 0.08 * show; m.armL += 0.9 * show; m.armR += 0.9 * show; break; // two happy hops
    case 3: m.squash += 0.07 * show; m.armL += 1.5 * show; m.armR += 1.5 * show; m.lean -= 0.12 * show; m.lookY = m.lookY * settle + 0.6 * show; break; // a big stretch
    case 4: m.step += Math.max(0, Math.sin(g * TAU * 4)) * 0.9 * show; m.hip += 0.07 * show; m.nod += 0.08 * show; break; // taps one foot
    case 5: { // follows a firefly with his eyes
      const at = Math.sin(g * TAU * 0.9);
      m.lookX = m.lookX * settle + at * show; m.lookY = m.lookY * settle + show; m.turn += Math.sin((g - 0.07) * TAU * 0.9) * 0.4 * show; m.nod -= 0.14 * show; break;
    }
    case 6: m.armL += 1.55 * show; m.swingL += 0.5 * show; m.nod += pulse(g, 0.3, 0.45, 0.6) * 0.16 * show; m.squash -= 0.04 * show; break; // puts his hat straight
    // 7: just stands there, which is fine too
  }
}

// ---------------------------------------------------------------------------
// Big moments that take over the whole body for a while. u goes from 0 to 1, and both ends are neutral.
// How long each one takes, in seconds
// ---------------------------------------------------------------------------
export const ACT_TIME: Record<Act, number> = { power: 1.15, exhale: 1.1, bow: 2.4, party: 3.4, hooray: 2.4, wave: 2.4, shrug: 2.2, encourage: 2, twirl: 2, poke: 0.38, phew: 1.7 };
const QUIET: Record<Act, number> = { power: 0.9, exhale: 0.6, bow: 1, party: 0.9, hooray: 0.8, wave: 0.6, shrug: 0.9, encourage: 0.7, twirl: 0.9, poke: 0, phew: 0.75 }; // how much the dancing stops for it

function perform(m: Motion, act: Act, u: number, s: number, spins: boolean) {
  const arms = (l: number, r = l) => { m.armL += l * s; m.armR += r * s; };
  switch (act) {
    case 'power': { // crouches while the light gathers, springs up, and lands like a hero
      const down = pulse(u, 0, 0.16, 0.26), up = pulse(u, 0.18, 0.42, 0.68), stand = hold((u - 0.2) / 0.8, 0.12, 0.72);
      arms(stand * 1.8 - down * 0.5);
      m.squash += (up * 0.07 - down * 0.2 - pulse(u, 0.64, 0.7, 0.84) * 0.11) * s; m.y += up * 0.62 * s;
      m.nod += down * 0.2 * s; m.lean += (down * 0.1 - stand * 0.16) * s;
      if (spins) m.spin += ease((u - 0.2) / 0.48) * TAU;
      break;
    }
    case 'exhale': { // one deep breath in, and a long one out
      const inn = pulse(u, 0, 0.18, 0.36), out = hold((u - 0.2) / 0.8, 0.3, 0.6);
      arms(inn * 0.4 - out * 0.4); m.squash += (inn * 0.07 - out * 0.09) * s; m.nod += out * 0.18 * s; m.lean += out * 0.08 * s;
      break;
    }
    case 'bow': { // stands tall with an open arm, bows deep, and comes up proud
      const open = hold(u, 0.12, 0.85), bow = hold((u - 0.16) / 0.56, 0.28, 0.72), proud = hold((u - 0.68) / 0.32, 0.3, 0.6);
      arms(open * 0.75 - bow * 0.5 + proud * 0.6, open * 1.6); m.swingL += bow * 0.9 * s;
      m.lean += (bow * 0.5 - pulse(u, 0, 0.12, 0.24) * 0.14 - proud * 0.1) * s; m.nod += bow * 0.55 * s; m.squash -= bow * 0.06 * s;
      break;
    }
    case 'party': { // the biggest one: a spinning jump, two more jumps, and a pose to remember
      const up = hold(u, 0.07, 0.86), shake = Math.sin(u * 60) * 0.12 * hold(u, 0.4, 0.7), last = hold((u - 0.62) / 0.38, 0.18, 0.7);
      arms(up * (1.6 + shake), up * (1.6 - shake));
      m.y += (pulse(u, 0.05, 0.14, 0.24) * 0.6 + pulse(u, 0.29, 0.36, 0.43) * 0.36 + pulse(u, 0.47, 0.54, 0.61) * 0.42) * s;
      m.squash -= (pulse(u, 0, 0.045, 0.09) + pulse(u, 0.23, 0.265, 0.31) + pulse(u, 0.42, 0.45, 0.49) + pulse(u, 0.6, 0.63, 0.68)) * 0.11 * s;
      m.lean -= last * 0.22 * s; m.tilt += last * 0.14 * s; m.hip += last * 0.08 * s;
      if (spins) m.spin += ease((u - 0.05) / 0.2) * TAU;
      break;
    }
    case 'hooray': { // two jumps with both arms up
      const up = hold(u, 0.1, 0.78);
      arms(up * 1.6); m.lean -= up * 0.1 * s; m.y += (pulse(u, 0.06, 0.17, 0.29) * 0.42 + pulse(u, 0.34, 0.43, 0.53) * 0.3) * s;
      m.squash -= (pulse(u, 0, 0.05, 0.11) + pulse(u, 0.28, 0.32, 0.38) + pulse(u, 0.52, 0.56, 0.64)) * 0.1 * s;
      break;
    }
    case 'wave': { const on = hold(u, 0.14, 0.8); arms(on * (1.35 + Math.sin(u * 30) * 0.4), 0); m.tilt -= on * 0.14 * s; m.hip += on * 0.07 * s; m.squash += on * 0.03 * s; break; }
    case 'shrug': { // shoulders up, head to one side, and let go
      const on = hold(u, 0.16, 0.68); arms(on * 0.95, on * 0.7); m.swingL += on * 0.4 * s; m.swingR += on * 0.4 * s;
      m.tilt += on * 0.17 * s; m.squash += (on * 0.06 - pulse(u, 0.68, 0.84, 1) * 0.07) * s; m.nod -= on * 0.06 * s; break;
    }
    case 'encourage': m.lean += hold(u, 0.12, 0.8) * 0.1 * s; m.nod += (pulse(u, 0.12, 0.24, 0.4) + pulse(u, 0.42, 0.52, 0.68)) * 0.26 * s; arms(pulse(u, 0.4, 0.55, 0.95) * 1.1, 0); break;
    case 'twirl': { // up on his toes, round once, and "ta-da!"
      const out = pulse(u, 0.05, 0.2, 0.5) * 0.8, show = hold((u - 0.4) / 0.6, 0.22, 0.72);
      arms(out + show * 1.1, out + show * 0.7); m.y += pulse(u, 0.08, 0.24, 0.44) * 0.16 * s; m.squash += (pulse(u, 0.08, 0.2, 0.46) * 0.08 - pulse(u, 0, 0.06, 0.14) * 0.1) * s;
      m.tilt += show * 0.15 * s; m.lean -= show * 0.12 * s; m.hip -= show * 0.07 * s;
      if (spins) m.spin += ease((u - 0.08) / 0.4) * TAU;
      break;
    }
    case 'phew': { // that was hard! He wipes his forehead, and shows you a fist: we did it
      const wipe = hold(u / 0.5, 0.3, 0.75), fist = hold((u - 0.46) / 0.54, 0.24, 0.66);
      arms(wipe * 1.15, fist * 1.5); m.swingL += (wipe * 0.7 - Math.sin(clamp(u / 0.5, 0, 1) * TAU) * 0.35 * wipe) * s; m.tilt += (wipe * 0.1 - fist * 0.12) * s;
      m.nod += (wipe * 0.12 + pulse(u, 0.55, 0.66, 0.8) * 0.16) * s; m.squash += (fist * 0.04 - pulse(u, 0.04, 0.2, 0.42) * 0.07 - pulse(u, 0.44, 0.5, 0.58) * 0.08) * s; m.lean -= fist * 0.1 * s;
      break;
    }
    case 'poke': m.squash -= pulse(u, 0, 0.25, 1) * 0.055 * s; m.nod += pulse(u, 0, 0.35, 1) * 0.1 * s; break; // noticed your click
  }
}

// Give it an old Motion as `m` to fill that one instead of making a new one
export function motion(p: Pose, m: Motion = newMotion()): Motion {
  Object.assign(m, START);
  // How big he moves: the player's choice, but reduced motion always wins
  const size = p.calm ? 0.4 * Math.min(1, p.size) : clamp(p.size, 0, 1.3);
  const spins = !p.calm && p.size > 0.75; // a turn is whole or not at all, so gentle has none
  const feet = mix(size, 1, 0.6); // steps change less, because they carry the rhythm
  const runner = p.mode === 'runner';
  // A stumble comes in fast but not instantly. Then he catches himself, a bit too far back, and shakes it off
  const since = 1 - p.stumble;
  const trip = p.stumble > 0 ? Math.min(1, since * 7) * ease((0.85 - since) / 0.45) : 0;
  const caught = p.stumble > 0 ? pulse(since, 0.45, 0.72, 1) : 0;
  const u = p.acting ?? 0, act = p.act && u > 0 && u < 1 ? p.act : null;
  const rest = clamp(p.rest ?? 0, 0, 1), runs = 1 - clamp(p.stand ?? 0, 0, 1);
  const music = (1 - p.still) * (1 - Math.max(trip, caught * 0.6) * 0.85) * (act ? 1 - QUIET[act] * hold(u, 0.1, 0.8) : 1); // how much the song moves him
  const beat = p.beat * pace(p); // the beat he dances to
  const drums = pace(p) < 1 ? 0.6 : 1; // fast songs have many drum hits, so each one moves him less

  const dancing = danceShare(p);
  const now = wrap(p.beat, 8);
  // A simple phrase ends with a beat of standing still
  const hush = 1 - 0.8 * ease((now - 6.8) * 3) * ease((8 - now) * 5) * (1 - p.boost) * (wrap(p.phrase, 3) === 0 ? 1 : 0);
  // The constant hop is only there to fill the gaps. A dance move does its own jumping
  const groove = music * size * hush * (1 - 0.5 * rest);
  const bounce = (0.3 + p.lively * 0.45 + p.energy * 0.3) * (1 - 0.7 * dancing * (1 - rest)) * groove;
  const gentle = (1 - p.lively) * music * size;

  idle(m, p, clamp(Math.max(p.still, 0.7 - p.lively, rest), 0.15, 1), size);

  // Groove: following the beat and the drums
  if (runner) {
    // Touching down on the beat, and also halfway if the song isn't too fast
    const run = stepsAt(p), pump = Math.cos(run * Math.PI) * music * size * (1 - 0.8 * rest);
    m.y += hop(run) * 0.12 * bounce;
    m.squash += (hop(run) * 0.02 - onBeat(run) ** 4 * 0.045) * (0.5 + p.lively * 0.5) * music * size * runs; // every step carries his weight: flat as the foot lands, long in the air
    m.stride += music * (0.8 + p.lively * 0.2) * feet * runs;
    m.knee += music * (0.75 + p.lively * 0.35) * feet * mix(1 - rest, 1, runs);
    m.tilt += wave(run) * 0.045 * groove;
    m.hip += wave(run - 0.1) * 0.04 * groove;
    m.lean += mix(0.02, 0.13, music * runs);
    m.swingL -= pump * 0.75; m.swingR += pump * 0.75;
    m.armL += pump * 0.14 - 0.2; m.armR -= pump * 0.14 + 0.2; // elbows out, so you see them pump from behind
    m.x += wave(p.beat / 4) * 0.1 * gentle;
  } else {
    m.y += hop(beat) * 0.1 * bounce;
    m.x += wave(p.beat / 4) * 0.16 * gentle;
    m.hip += wave(beat / 2) * 0.055 * groove;
    m.tilt -= wave(beat / 2 - 0.05) * (0.03 + p.lively * 0.01) * groove;
    m.step += wave(beat / 2) * 0.35 * groove;
    m.turn += wave(p.beat / 4 + 0.25) * 0.08 * music * size;
    // Leans back into high notes and down into low ones
    m.lean -= p.mouth * (p.tone * 0.2 - 0.05) * music * mix(size, 1, 0.3);
    m.armL -= 0.35; m.armR -= 0.35;
    m.armL += p.mouth * p.tone * 0.3 * music * size;
  }
  m.squash -= onBeat(beat) ** 3 * 0.05 * bounce + p.kick * 0.03 * drums * groove;
  m.nod += (onBeat(beat - 0.1) * 0.05 + p.snare * 0.04 * drums) * groove;
  m.armL += p.snare * 0.07 * drums * groove;
  m.armR += p.snare * 0.07 * drums * groove;

  // Calm parts are small, choruses are big
  dance(m, p, dancing * music * size * (0.42 + p.lively * 0.55 + p.energy * 0.1) * (1 - 0.85 * rest));

  // Chest out while Smidge Power is on, even between moves
  if (p.boost > 0) {
    const b = p.boost * music * size;
    m.armL += 0.3 * b; m.armR += 0.3 * b; m.squash += 0.035 * b; m.lean -= 0.05 * b;
  }

  if (p.hit > 0) {
    // Starts the moment you press and settles again. Small when many notes follow each other, and never on top of a jump
    const t = 1 - p.hit, much = size * (1 - 0.65 * clamp(p.dense ?? 0, 0, 1)) * (1 - 0.8 * clamp(m.y / 0.15, 0, 1));
    if (p.hitKind === 'perfect') { // squash and pop
      const pop = pulse(t, 0.12, 0.42, 1);
      m.squash += (pop * 0.045 - pulse(t, 0, 0.14, 0.36) * 0.07) * much; m.y += pop * 0.13 * much; m.armL += pop * 0.5 * much; m.armR += pop * 0.5 * much;
    } else if (p.hitKind === 'great') { // a little lift of the shoulders
      const up = pulse(t, 0, 0.35, 1);
      m.y += up * 0.04 * much; m.armL += up * 0.32 * much; m.armR += up * 0.32 * much; m.squash += up * 0.025 * much;
    } else m.nod += pulse(t, 0, 0.35, 1) * 0.13 * much; // "yes, that counts"
  }
  if (p.cheer > 0) {
    // Goes up at once and takes its time coming down. A small milestone is one fist, a big one the whole body
    const go = 1 - p.cheer, up = ease(go * 5) * ease(p.cheer * 2.4), big = clamp(p.cheerSize ?? 1, 0, 1), jumps = ease(big * 2);
    m.y += (pulse(go, 0, 0.22, 0.44) * 0.42 + pulse(go, 0.44, 0.58, 0.72) * 0.24 * big) * mix(0.25, 1, jumps) * size;
    m.squash -= pulse(go, 0.4, 0.47, 0.6) * 0.09 * mix(0.5, 1, jumps) * size;
    const fist = (up * 1.6 - pulse(go, 0.28, 0.4, 0.54) * (1 - jumps) * 0.9) * size, other = up * 1.6 * jumps * size; // pumps twice
    m.armL += runner ? other : fist; m.armR += runner ? fist : other; // with the hand you can see
    m.lean -= up * 0.1 * size;
    if (spins && big >= 1) m.spin += ease(go * 1.7) * TAU;
  }
  if (p.trick > 0) {
    const t = p.trick, up = pulse(t, 0.1, 0.46, 0.86), arms = hold(t, 0.3, 0.7) * 1.3 * size;
    m.y += up * 0.58 * size; m.armL += arms; m.armR += arms; m.stride *= 1 - up * 0.7;
    m.squash -= (pulse(t, 0, 0.1, 0.24) + pulse(t, 0.8, 0.88, 1)) * 0.09 * size;
    if (spins) m.spin += ease((t - 0.08) / 0.8) * TAU;
  }
  if (act && p.stumble === 0) perform(m, act, u, size, spins);
  if (p.stumble > 0) {
    m.lean += (trip * (runner ? 0.34 : 0.22) - caught * 0.12) * size;
    m.tilt += Math.sin(p.stumble * 16) * 0.17 * trip * size;
    m.y *= 1 - trip;
    m.squash += caught * 0.03 - trip * 0.1;
    m.armL += (trip * 1.3 + caught * 0.4) * size; m.armR += (trip * 0.7 + caught * 0.4) * (runner ? size : 0); // the singer never lets go of the microphone
    m.nod += trip * 0.1 * size;
  }

  if (runner) {
    // Runs up the road, seen from behind. Turns round to you now and then, and when paused
    const back = ease(Math.max(p.lookBack, p.still));
    m.turn = clamp(m.turn, -0.8, 2.6);
    // A dance move that also turns towards you must not turn past you
    if (m.turn > 0.4) m.turn = mix(m.turn, 0.4, back);
    m.turn += mix(Math.PI - 0.12, TAU - 0.55, back);
  }
  // Safety limits, reached gently
  if (!runner) m.turn = Math.tanh(m.turn);
  const top = (runner ? 0.85 : 0.6) * (p.calm ? 0.5 : 1);
  m.y = Math.max(0, top * Math.tanh(m.y / top));
  const wide = runner ? 0.3 : 0.78;
  m.x = wide * Math.tanh(m.x / wide);
  m.hip = clamp(m.hip, -0.12, 0.12) * (runner ? 0.4 : 1);
  if (!runner) m.x = clamp(m.x, -0.8 + Math.abs(m.hip), 0.8 - Math.abs(m.hip));
  m.tilt = 0.34 * Math.tanh(m.tilt / 0.34);
  m.lean = 0.42 * Math.tanh(m.lean / 0.42);
  m.squash = clamp(m.squash, 0.8, 1.12);
  m.armL = clamp(m.armL, -0.9, 1.25);
  m.armR = clamp(m.armR, -0.9, 1.25);
  m.swingL = clamp(m.swingL, -1, 1.2);
  m.swingR = clamp(m.swingR, -1, 1.2);
  m.step = clamp(m.step, -1.5, 1.5);
  m.knee = Math.max(0, m.knee);
  return m;
}

// Tipping over would push one edge through the floor, so lift by that much
export const floorLift = (m: Motion, halfWide: number, halfDeep: number) =>
  Math.abs(Math.sin(m.tilt)) * halfWide + Math.abs(Math.sin(m.lean + m.nod * 0.5)) * halfDeep;

// The song can cut something short: a miss in the middle of a trick, a restart, or
// a new note while he still reacts to the last one, which happens all the time in fast songs.
// This notices a new event, or a jump that is too fast to be a real movement, and glides over it.
// The numbers are the fastest honest change per second, even in a very quick song.
const FASTEST = { x: 12, y: 10, turn: 24, spin: 30, tilt: 8, lean: 10, hip: 3, nod: 5, squash: 99, armL: 36, armR: 36, swingL: 26, swingR: 26, step: 24, stride: 20, knee: 20 };
const WATCHED = Object.keys(FASTEST) as (keyof typeof FASTEST)[];
const CATCH_UP = 17; // higher is quicker. At 17 a glide is over in about a quarter of a second

export class Settle {
  private before = newMotion();
  private gap = newMotion(); // how far the picture still is from where the motion wants to be
  private speed = newMotion(); // how fast that gap is closing, so a glide starts and ends softly
  private time = -1;
  private beat = 0;
  private mode = '';
  private act: Pose['act'] = null;
  private hit = 0;
  private cheer = 0;

  constructor() { this.gap.squash = this.speed.squash = 0; } // a new Motion stands at 1

  smooth(p: Pose, m: Motion): Motion {
    const dt = p.idle - this.time;
    const fresh = this.mode !== p.mode || dt < 0 || dt > 0.25;
    const act = p.act ?? null;
    // Another song, another part of it, or a new reaction: whatever changes now is a cut, not a movement
    const cut = (p.still < 1 && Math.abs((p.beat - this.beat) * p.beatLen - dt) > 0.1) || act !== this.act || p.cheer > this.cheer
      || (p.hit > this.hit && this.hit > 0);
    this.time = p.idle; this.beat = p.beat; this.mode = p.mode; this.act = act; this.hit = p.hit; this.cheer = p.cheer;
    const fade = Math.exp(-dt * CATCH_UP);
    for (const k of WATCHED) {
      let jump = this.before[k] - m[k];
      if (k === 'turn' || k === 'spin') jump = wrap(jump + Math.PI, TAU) - Math.PI; // the short way round
      this.before[k] = m[k];
      if (fresh) this.gap[k] = this.speed[k] = 0;
      else {
        if (dt > 0 && (cut || Math.abs(jump) > FASTEST[k] * dt)) this.gap[k] += jump;
        // A spring without any wobble
        const pull = (this.speed[k] + this.gap[k] * CATCH_UP) * dt;
        this.speed[k] = (this.speed[k] - pull * CATCH_UP) * fade;
        this.gap[k] = (this.gap[k] + pull) * fade;
      }
      m[k] += this.gap[k];
    }
    m.y = Math.max(0, m.y);
    return m;
  }
}
