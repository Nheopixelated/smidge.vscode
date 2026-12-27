// The body movement shared by every kind of Smidge, so a new model dances right away.
// It is built in layers: idle + groove + dance move + reaction. Everything is worked out
// from the pose alone, so the same moment of the song always gives the same movement.
import type { Pose } from './types';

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
const snap = (x: number) => { const s = wave(x); return (s * 1.12) / Math.sqrt(s * s + 0.25); }; // a wave that holds its ends
const chance = (n: number) => wrap(Math.sin(n * 12.9898) * 43758.5453, 1); // same n, same answer
// Moves from one value in the list to the next on every beat, then holds it
const steps = (list: number[], b: number) => {
  const i = Math.floor(b);
  return mix(list[wrap(i - 1, list.length)], list[wrap(i, list.length)], ease((b - i) * 2.6));
};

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

export const SINGER: Record<string, Move> = {
  sideStep(m, b, w) { // steps left and right, waving overhead
    m.x += snap(b / 2) * 0.4 * w; m.tilt -= wave(b / 2) * 0.13 * w; m.step += wave(b / 2) * w;
    m.armL += (1.25 + wave(b) * 0.3) * w;
  },
  pump(m, b, w) { // bounces on the spot with a fist in the air
    m.y += hop(b) * 0.15 * w; m.turn += wave(b / 4) * 0.25 * w; m.lean -= 0.05 * w;
    m.armL += (0.5 + onBeat(b) * 1.1) * w; m.nod += onBeat(b) * 0.1 * w;
  },
  point(m, b, w) { // sweeps a pointing hand across the crowd
    m.turn += snap(b / 4) * 0.5 * w; m.hip += wave(b / 2) * 0.09 * w; m.tilt += wave(b / 2) * 0.06 * w;
    m.armL += 0.75 * w; m.swingL += (0.75 + wave(b / 2) * 0.35) * w; m.lean += 0.06 * w;
  },
  twist(m, b, w) { // twists low to the ground
    m.turn += wave(b) * 0.42 * w; m.hip -= wave(b) * 0.07 * w; m.squash -= (0.04 + hop(b) * 0.05) * w;
    m.swingL += wave(b) * 0.8 * w; m.armL += 0.3 * w; m.step += wave(b) * 0.4 * w;
  },
  rock(m, b, w) { // nods the whole body on every beat
    m.lean += (onBeat(b) * 0.24 - 0.08) * w; m.nod += onBeat(b) * 0.2 * w; m.turn -= 0.22 * wave(b / 4) * w;
    m.armL += (1.5 - onBeat(b) * 0.7) * w; m.swingL += onBeat(b) * 0.5 * w; m.x += wave(b / 4) * 0.12 * w;
  },
  shimmy(m, b, w) { // quick little shoulder wiggles while drifting
    m.tilt += wave(b * 2) * 0.075 * w; m.hip += wave(b) * 0.06 * w; m.x -= wave(b / 4) * 0.3 * w;
    m.armL += (0.35 + wave(b * 2) * 0.3) * w; m.step += wave(b) * 0.5 * w; m.lean -= 0.06 * w;
  },
  // Bolder moves, unlocked by a good combo
  starJump(m, b, w) { // a big jump every two beats, arms up
    m.y += hop(b / 2) * 0.34 * w; m.armL += (0.2 + hop(b / 2) * 1.4) * w; m.squash -= onBeat(b / 2) ** 4 * 0.09 * w;
    m.turn += wave(b / 4) * 0.2 * w; m.tilt += wave(b / 2) * 0.05 * w;
  },
  strut(m, b, w) { // walks across the stage and back
    m.x += wave(b / 4) * 0.6 * w; m.turn += Math.cos((b * Math.PI) / 4) * 0.6 * w; m.tilt += wave(b) * 0.08 * w;
    m.step -= wave(b) * w; m.y += hop(b) * 0.05 * w; m.swingL += wave(b) * 0.9 * w; m.lean -= 0.04 * w;
  },
  robot(m, b, w) { // clicks from pose to pose like an old arcade machine
    m.turn += steps([-0.5, 0, 0.5, 0], b) * w; m.tilt += steps([0.13, -0.13, -0.13, 0.13], b) * w;
    m.armL += steps([1.4, 0, 1.4, -0.3], b) * w; m.swingL += steps([0, 0.9, 0.4, 0.9], b) * w;
    m.squash -= steps([0, 0.07, 0, 0.07], b) * w; m.x += steps([-0.2, -0.2, 0.2, 0.2], b) * w;
  },
  kicks(m, b, w) { // kicks one side, then the other
    m.y += hop(b) * 0.11 * w; m.tilt -= wave(b) * 0.13 * w; m.step += wave(b) * 1.5 * w; m.stride += 1.4 * w;
    m.turn += wave(b / 2) * 0.35 * w; m.armL += (0.6 - wave(b) * 0.7) * w;
  }
};
const SINGER_BOOST: Record<string, Move> = {
  powerJump(m, b, w) { // high jumps, facing a new side each time
    m.y += hop(b / 2) * 0.46 * w; m.turn += snap(b / 4) * 0.6 * w; m.x += wave(b / 4) * 0.38 * w;
    m.armL += (0.5 + hop(b / 2) * 1.1) * w; m.squash -= onBeat(b / 2) ** 4 * 0.1 * w; m.lean -= hop(b / 2) * 0.1 * w;
  },
  rockStar(m, b, w) { // leans way back, one hand high, sliding from side to side
    m.lean -= (0.2 - onBeat(b) * 0.1) * w; m.x += snap(b / 2) * 0.5 * w; m.tilt -= wave(b / 2) * 0.18 * w;
    m.y += hop(b) * 0.16 * w; m.armL += (1.45 + wave(b) * 0.2) * w; m.step += wave(b / 2) * 1.2 * w;
  },
  figureEight(m, b, w) { // glides in a loop, bouncing all the way
    m.x += wave(b / 4) * 0.6 * w; m.turn += Math.cos((b * Math.PI) / 2) * 0.55 * w; m.y += hop(b) * 0.24 * w;
    m.tilt += wave(b / 2) * 0.16 * w; m.armL += (0.8 + wave(b / 2) * 0.6) * w; m.swingL += wave(b / 2) * 0.6 * w;
  }
};
export const RUNNER: Record<string, Move> = {
  jog(m, b, w) { // a relaxed run, looking around
    m.tilt += wave(b / 2) * 0.05 * w; m.turn += wave(b / 4) * 0.28 * w; m.hip += wave(b) * 0.05 * w; m.armL += 0.15 * w; m.armR += 0.15 * w;
  },
  weave(m, b, w) { // drifts from side to side like a skater
    m.x += wave(b / 2) * 0.24 * w; m.tilt += wave(b / 2 + 0.5) * 0.13 * w; m.turn += wave(b / 2 + 0.5) * 0.22 * w;
    m.armL += (0.4 + wave(b / 2) * 0.4) * w; m.armR += (0.4 - wave(b / 2) * 0.4) * w;
  },
  skip(m, b, w) { // a happy skip on every beat
    m.y += hop(b) * 0.2 * w; m.tilt += wave(b) * 0.1 * w; m.lean -= 0.1 * w; m.knee += 0.5 * w;
    m.armL += wave(b) * 0.9 * w; m.armR -= wave(b) * 0.9 * w;
  },
  highKnees(m, b, w) { // marches upright with big steps
    m.lean -= 0.16 * w; m.knee += 1.1 * w; m.stride -= 0.35 * w; m.y += hop(b * 2) * 0.05 * w;
    m.armL += (0.5 + wave(b * 2) * 0.6) * w; m.armR += (0.5 - wave(b * 2) * 0.6) * w; m.nod += onBeat(b) * 0.1 * w;
  },
  // Bolder variations, unlocked by a good combo
  airplane(m, b, w) { // arms out like wings, tipping into each curve
    m.armL += (0.45 - wave(b / 4) * 0.55) * w; m.armR += (0.45 + wave(b / 4) * 0.55) * w; m.tilt += wave(b / 4) * 0.24 * w;
    m.x -= wave(b / 4) * 0.25 * w; m.lean += 0.08 * w; m.turn += wave(b / 4) * 0.2 * w;
  },
  backwards(m, b, w) { // runs backwards for a moment to dance at you
    m.turn += 1.5 * w; m.lean -= 0.24 * w; m.tilt += wave(b) * 0.09 * w; m.y += hop(b) * 0.08 * w;
    m.armL += (1.3 + wave(b) * 0.35) * w; m.armR += (0.5 + wave(b) * 0.5) * w;
  },
  leaps(m, b, w) { // a long jump every two beats
    m.y += hop(b / 2) * 0.38 * w; m.armL += (0.2 + hop(b / 2) * 1.2) * w; m.armR += (0.2 + hop(b / 2) * 1.2) * w;
    m.stride += 0.5 * w; m.lean += wave(b) * 0.1 * w;
  },
  sprint(m, b, w) { // low and fast, arms swept back
    m.lean += 0.17 * w; m.squash -= 0.06 * w; m.stride += 0.45 * w; m.swingL -= 0.95 * w; m.swingR -= 0.95 * w;
    m.hip += wave(b) * 0.05 * w; m.x += wave(b / 4) * 0.1 * w; m.armL += 0.1 * w; m.armR += 0.1 * w;
  }
};
const RUNNER_BOOST: Record<string, Move> = {
  superHero(m, b, w) { // floats along with one fist in front
    m.y += (0.2 + wave(b / 2) * 0.07) * w; m.lean += 0.12 * w; m.tilt += wave(b / 2) * 0.1 * w; m.x += wave(b / 2) * 0.16 * w;
    m.armL += 0.5 * w; m.swingL += 1.2 * w; m.armR -= 0.1 * w; m.swingR -= 1 * w; m.stride += 0.4 * w;
  },
  rocketLeaps(m, b, w) { // huge leaps, swinging round towards you and back
    m.y += hop(b / 2) * 0.5 * w; m.turn += (0.5 - 0.5 * Math.cos((b * Math.PI) / 2)) * 1.2 * w; m.tilt += wave(b / 2) * 0.14 * w;
    m.armL += (0.3 + hop(b / 2) * 1.2) * w; m.armR += (0.3 + hop(b / 2) * 1.2) * w; m.stride += 0.6 * w; m.lean -= 0.1 * w;
  },
  victoryLap(m, b, w) { // bouncy zigzag with both arms high
    m.x += snap(b / 2) * 0.22 * w; m.y += hop(b) * 0.24 * w; m.tilt -= wave(b / 2) * 0.18 * w; m.knee += 0.8 * w;
    m.armL += (1.35 + wave(b) * 0.25) * w; m.armR += (1.35 - wave(b) * 0.25) * w; m.lean -= 0.12 * w;
  }
};
const book = (easy: Move[], bold: Move[], boost: Move[]) => ({ easy, bold, boost });
const MOVES = {
  singer: book(Object.values(SINGER).slice(0, 6), Object.values(SINGER).slice(6), Object.values(SINGER_BOOST)),
  runner: book(Object.values(RUNNER).slice(0, 4), Object.values(RUNNER).slice(4), Object.values(RUNNER_BOOST))
};

function dance(m: Motion, p: Pose, strength: number) {
  // In a fast song one phrase shows half of a move. Every other phrase shows the second half, to the other side
  const speed = pace(p);
  const b = wrap(p.beat * speed, 8);
  // Every move fades in and out, so the next one always starts from a neutral body
  const now = wrap(p.beat, 8), fade = speed < 1 ? 1.2 : 0.8;
  const w = ease(now / fade) * ease((8 - now) / fade) * strength;
  if (w <= 0) return;
  const { easy, bold, boost } = MOVES[p.mode];
  const n = wrap(p.phrase, 5040);
  // Of every three phrases, one stays simple, one turns bold with some combo and one with a lot
  const kind = n % 3;
  const brave = kind === 0 ? 0 : ease((p.confidence - (kind === 1 ? 0.2 : 0.5)) / 0.25);
  const normal = w * (1 - p.boost);
  if (normal * (1 - brave) > 0) easy[n % easy.length](m, b, normal * (1 - brave));
  if (normal * brave > 0) bold[n % bold.length](m, b, normal * brave);
  if (p.boost > 0) boost[n % boost.length](m, b, w * p.boost);
}

// Breathing, small sways, looking around, and now and then a cute little gesture
function idle(m: Motion, p: Pose, w: number, size: number) {
  const t = p.idle;
  m.squash += Math.sin(t * 1.9) * 0.016 * mix(0.4, 1, w);
  m.tilt += Math.sin(t * 0.8) * 0.028 * w * size;
  m.turn += Math.sin(t * 0.53) * 0.1 * w * size;
  m.armL += Math.sin(t * 1.9 - 0.6) * 0.07 * w;
  m.armR += Math.sin(t * 1.9 - 0.6) * 0.07 * w;
  // The eyes rest on a spot, then move quickly to the next
  const n = Math.floor(t / 1.7);
  const go = ease((t / 1.7 - n) * 9);
  m.lookX = mix(chance(n - 1) * 2 - 1, chance(n) * 2 - 1, go) * w;
  m.lookY = mix(chance(n + 40) * 2 - 1, chance(n + 41) * 2 - 1, go) * w;

  const turn = Math.floor(t / 7);
  const g = clamp((t - turn * 7 - 3.5) / 2.6, 0, 1); // 0 to 1 through the gesture
  const show = ease(g * 4) * ease((1 - g) * 4) * w * size;
  if (show <= 0) return;
  switch (wrap(turn, 5)) {
    case 0: m.armL += (1.5 + Math.sin(g * 22) * 0.35) * show; m.tilt += 0.08 * show; break; // waves hello
    case 1: m.turn += Math.sin(g * TAU) * 0.45 * show; m.nod -= 0.08 * show; break; // looks left and right
    case 2: m.y += hop(g * 2) * 0.12 * show; m.armL += 0.9 * show; m.armR += 0.9 * show; break; // two happy hops
    case 3: m.squash += 0.05 * Math.sin(g * Math.PI) * show; m.armL += 1.5 * show; m.armR += 1.5 * show; m.lean -= 0.1 * show; break; // a big stretch
    case 4: m.step += Math.sin(g * TAU * 3) * show; m.hip += Math.sin(g * TAU) * 0.05 * show; m.nod += 0.1 * show; break; // taps its feet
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
  // A stumble comes in fast but not instantly, then fades
  const trip = p.stumble * Math.min(1, (1 - p.stumble) * 7);
  const music = (1 - p.still) * (1 - trip * 0.85); // how much the song moves him
  const bounce = (0.35 + p.lively * 0.45 + p.energy * 0.35) * (1 + p.confidence * 0.15) * music * size;
  const gentle = (1 - p.lively) * music * size;
  const restful = Math.max(p.still, 0.7 - p.lively);
  const beat = p.beat * pace(p); // the beat he dances to
  const drums = pace(p) < 1 ? 0.6 : 1; // fast songs have many drum hits, so each one moves him less

  idle(m, p, clamp(restful, 0.15, 1), size);

  // Groove: always there, following the beat and the drums
  if (runner) {
    // Touching down on the beat, and also halfway if the song isn't too fast
    const run = stepsAt(p);
    m.y += hop(run) * 0.12 * bounce;
    m.stride += music * (0.8 + p.lively * 0.2) * feet;
    m.knee += music * (0.75 + p.lively * 0.35) * feet;
    m.tilt += wave(run) * 0.05 * music * size;
    m.turn += wave(run + 0.5) * 0.07 * music * size;
    m.lean += mix(0.02, 0.15, music);
    m.swingL -= Math.cos(run * Math.PI) * 0.75 * music * size;
    m.swingR += Math.cos(run * Math.PI) * 0.75 * music * size;
    m.armL -= 0.25; m.armR -= 0.25;
    m.x += wave(p.beat / 4) * 0.1 * gentle;
  } else {
    m.y += hop(beat) * 0.1 * bounce;
    m.x += wave(p.beat / 4) * 0.2 * gentle;
    m.hip += wave(beat / 2) * 0.05 * music * size;
    m.tilt -= wave(beat / 2) * (0.035 + gentle * 0.05) * music * size;
    m.step += wave(beat / 2) * 0.35 * music * size;
    m.turn += wave(p.beat / 4 + 0.25) * 0.1 * music * size;
    // Leans back into high notes and down into low ones
    m.lean -= p.mouth * (p.tone * 0.2 - 0.05) * music * mix(size, 1, 0.3);
    m.armL -= 0.35; m.armR -= 0.35;
    m.armL += p.mouth * p.tone * 0.35 * music * size;
  }
  m.squash -= onBeat(beat) ** 3 * 0.05 * bounce + p.kick * 0.045 * drums * music * size;
  m.nod += (onBeat(beat) * 0.04 + p.snare * 0.05 * drums) * music * size;
  m.armL += p.snare * 0.12 * drums * music * size;
  m.armR += p.snare * 0.12 * drums * music * size;

  dance(m, p, music * size * (0.5 + p.lively * 0.35 + p.energy * 0.15));

  // Proud and wide awake while Smidge Power is on, even between moves
  if (p.boost > 0) {
    const b = p.boost * music * size;
    m.armL += 0.25 * b; m.armR += 0.25 * b; m.squash += 0.03 * b; m.y += hop(beat) * 0.05 * b;
  }

  if (p.hit > 0) {
    // Rises from nothing and settles again, so a new hit never jerks
    const up = wave(1 - p.hit) * size;
    const [jump, arms, nod] = { perfect: [0.13, 0.55, -0.05], great: [0.06, 0.25, 0.05], good: [0.01, 0.05, 0.11] }[p.hitKind];
    m.y += up * jump; m.armL += up * arms; m.armR += up * arms; m.nod += up * nod; m.squash += up * jump * 0.4;
    if (p.hitKind === 'perfect') m.tilt += wave((1 - p.hit) * 2) * 0.05 * size;
  }
  if (p.cheer > 0) {
    const go = 1 - p.cheer, up = Math.sin(go * Math.PI);
    m.y += hop(go * 3) * 0.4 * size; m.armL += up * 1.6 * size; m.armR += up * 1.6 * size;
    if (spins) m.spin += ease(go * 1.5) * TAU;
  }
  if (p.trick > 0) {
    const up = wave(p.trick);
    m.y += up * 0.6 * size; m.armL += up * 1.3 * size; m.armR += up * 1.3 * size; m.stride *= 1 - up * 0.7;
    if (spins) m.spin += ease(p.trick) * TAU;
  }
  if (trip > 0) {
    m.lean += trip * (runner ? 0.26 : 0.16) * size;
    m.tilt += Math.sin(p.stumble * 16) * 0.16 * trip * size;
    m.y *= 1 - trip;
    m.squash -= trip * 0.09;
    m.armL += trip * 0.9 * size; m.armR += trip * 0.9 * size;
  }

  if (runner) {
    // Looking up the road while running, turning round to you now and then, and when paused
    const back = ease(Math.max(p.lookBack, p.still));
    m.turn = clamp(m.turn, -1.7, 1.7);
    // A dance move that also turns towards you must not turn past you
    if (m.turn > 0.4) m.turn = mix(m.turn, 0.4, back);
    m.turn += mix(Math.PI + 0.85, TAU - 0.55, back);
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
// This notices a jump that is too fast to be a real movement, and glides over it.
// The numbers are the fastest honest change per second, even in a very quick song.
const FASTEST = { x: 6, y: 6.5, turn: 15, spin: 24, tilt: 4, lean: 4, hip: 2, nod: 4, squash: 99, armL: 26, armR: 26, swingL: 22, swingR: 22, step: 18, stride: 8, knee: 8 };
const WATCHED = Object.keys(FASTEST) as (keyof typeof FASTEST)[];

export class Settle {
  private before = newMotion();
  private gap = newMotion();
  private time = -1;
  private mode = '';
  private hit = 0;

  smooth(p: Pose, m: Motion): Motion {
    const dt = p.idle - this.time;
    const fresh = this.mode !== p.mode || dt < 0 || dt > 0.25;
    this.time = p.idle;
    this.mode = p.mode;
    const again = p.hit > this.hit && this.hit > 0;
    this.hit = p.hit;
    for (const k of WATCHED) {
      let jump = this.before[k] - m[k];
      if (k === 'turn' || k === 'spin') jump = wrap(jump + Math.PI, TAU) - Math.PI; // the short way round
      this.before[k] = m[k];
      if (fresh) this.gap[k] = 0;
      else {
        if (dt > 0 && (again || Math.abs(jump) > FASTEST[k] * dt)) this.gap[k] += jump;
        this.gap[k] *= Math.exp(-dt * 11);
      }
      m[k] += this.gap[k];
    }
    m.y = Math.max(0, m.y);
    return m;
  }
}
