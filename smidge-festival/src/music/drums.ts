// The drum sets. Every drum is worked out once, sample by sample, and then only played back.
// That sounds fuller than building it again for each hit, and costs the computer far less.

export interface Kit {
  punch: number; deep: number; // the kick falls from this tone to that one (hertz)
  boom: number; // how long it rings, in seconds
  dirt: number; // 1 = clean, 6 = through a broken speaker
  click: number; // the tick of the beater, what you hear on small speakers
  tone: number; // of the drum under the snare's hiss
  snap: number; // length of the hiss
  crack: number; // how bright the hiss is, hertz
  hat: number; // loudness of the hats
  bits?: number; // an old game console: fewer steps of loudness
}
const CLUB: Kit = { punch: 195, deep: 54, boom: 0.24, dirt: 2, click: 0.5, tone: 200, snap: 0.17, crack: 2400, hat: 0.3 };
export const KITS = {
  club: CLUB,
  house: { ...CLUB, punch: 170, deep: 56, boom: 0.21, dirt: 1.6, click: 0.42, tone: 215, snap: 0.13, crack: 2100, hat: 0.34 },
  stage: { ...CLUB, punch: 240, deep: 51, boom: 0.27, dirt: 2.8, click: 0.7, tone: 185, snap: 0.26, crack: 2000, hat: 0.28 }, // a festival
  live: { ...CLUB, punch: 150, deep: 60, boom: 0.2, dirt: 2.2, click: 0.8, tone: 190, snap: 0.22, crack: 1800, hat: 0.24 }, // a drummer
  console: { ...CLUB, punch: 230, deep: 58, boom: 0.17, dirt: 3, click: 0.35, tone: 240, snap: 0.12, crack: 3000, hat: 0.26, bits: 10 },
  drive: { ...CLUB, punch: 210, deep: 56, boom: 0.21, dirt: 2.4, click: 0.65, snap: 0.15, crack: 2700, hat: 0.3 }, // short and shiny
  rubber: { ...CLUB, punch: 330, deep: 56, boom: 0.21, dirt: 4.5, click: 0.6, tone: 230, snap: 0.13, crack: 3000, hat: 0.3 }, // a very fast ball
  breaks: { ...CLUB, punch: 175, deep: 55, boom: 0.17, dirt: 2.4, click: 0.75, tone: 210, snap: 0.17, crack: 3100, hat: 0.24 },
  broken: { ...CLUB, punch: 380, deep: 54, boom: 0.16, dirt: 5, click: 0.9, tone: 260, snap: 0.08, crack: 4200, hat: 0.28, bits: 14 },
  tape: { ...CLUB, punch: 160, deep: 49, boom: 0.28, dirt: 6, click: 0.55, tone: 195, snap: 0.16, crack: 2300, hat: 0.34 }, // too loud for its cassette
  toy: { ...CLUB, punch: 200, deep: 66, boom: 0.17, dirt: 1.8, click: 0.6, tone: 250, snap: 0.11, crack: 2600, hat: 0.24 }
} satisfies Record<string, Kit>;

type Sound = [left: Float32Array, right: Float32Array];
export type Drum = 'kick' | 'snare' | 'clap' | 'hat' | 'openhat' | 'crash' | 'tom' | 'impact';

export const TOM_TONE = 100; // hertz. Other toms are this one, faster or slower

// The same hiss every time, so the game sounds the same for everybody
function noise(seed: number) {
  let a = seed;
  return () => { a = (Math.imul(a, 1664525) + 1013904223) | 0; return a / 2147483648; };
}
// Keeps only the tones around, above or below a frequency
function filter(kind: 'low' | 'high' | 'band', hertz: number, rate: number, q = 0.7) {
  const w = (2 * Math.PI * Math.min(hertz, rate * 0.45)) / rate, cos = Math.cos(w), alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
  const side = kind === 'low' ? (1 - cos) / 2 : kind === 'high' ? (1 + cos) / 2 : alpha;
  const middle = kind === 'low' ? 1 - cos : kind === 'high' ? -(1 + cos) : 0;
  const [b0, b1, b2, a1, a2] = [side / a0, middle / a0, (kind === 'band' ? -side : side) / a0, (-2 * cos) / a0, (1 - alpha) / a0];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}
const TAU = Math.PI * 2;
// Overdrive: quiet stays, loud gets squashed and gains overtones
const dirty = (x: number, amount: number) => Math.tanh(x * amount) / Math.tanh(amount);

function make(rate: number, seconds: number, write: (t: number, side: 0 | 1) => number, both = false): Sound {
  const n = Math.ceil(rate * seconds);
  const one = (side: 0 | 1) => Float32Array.from({ length: n }, (_, i) => write(i / rate, side) * Math.min(1, (n - i) / (rate * 0.006))); // no click at the end
  const left = one(0);
  return [left, both ? one(1) : left];
}
// The loudest moment becomes 1
function level([left, right]: Sound, to = 1): Sound {
  let top = 0;
  for (const side of [left, right]) for (const x of side) top = Math.max(top, Math.abs(x));
  for (const side of new Set([left, right])) for (let i = 0; i < side.length; i++) side[i] *= to / top;
  return [left, right];
}

function kick(k: Kit, rate: number): Sound {
  const hiss = noise(7), bright = filter('high', 1800, rate), round = filter('low', 7500, rate);
  let phase = 0;
  return level(make(rate, k.boom + 0.08, (t) => {
    // Two falls: a very quick one is the smack, the slower one is the boom
    phase += (TAU * (k.deep + (k.punch - k.deep) * Math.exp(-t / 0.022) + k.punch * 5 * Math.exp(-t / 0.0028))) / rate;
    const ring = t < k.boom * 0.35 ? 1 : Math.exp(-(t - k.boom * 0.35) / (k.boom * 0.2));
    const tick = bright(hiss()) * Math.exp(-t / 0.0035) * k.click;
    const x = dirty(Math.sin(phase) * ring, k.dirt) + tick;
    return round(k.bits ? Math.round(x * k.bits) / k.bits : x);
  }));
}
function snare(k: Kit, rate: number): Sound {
  const parts = [0, 1].map((side) => ({ hiss: noise(11 + side * 6), band: filter('band', k.crack, rate, 0.6), high: filter('high', 4500, rate) }));
  const phase = [0, 0];
  return level(make(rate, k.snap + 0.12, (t, side) => {
    const p = parts[side], h = p.hiss();
    phase[side] += (TAU * k.tone * (1 + 0.9 * Math.exp(-t / 0.008))) / rate;
    const drum = (Math.sin(phase[side]) + 0.5 * Math.sin(phase[side] * 1.72)) * Math.exp(-t / 0.045);
    const wires = (p.band(h) * 2.4 + p.high(h) * 0.5) * (0.75 * Math.exp(-t / (k.snap * 0.32)) + 0.6 * Math.exp(-t / 0.012));
    const x = dirty(drum * 0.8 + wires, 1.9);
    return k.bits ? Math.round(x * k.bits) / k.bits : x;
  }, true));
}
function clap(rate: number): Sound {
  const parts = [0, 1].map((side) => ({ hiss: noise(23 + side * 8), band: filter('band', 1350, rate, 1), high: filter('high', 3200, rate) }));
  const hands = [[0, 0.0105, 0.021, 0.031], [0.001, 0.0118, 0.0198, 0.0325]]; // not quite together, and different in each ear
  return level(make(rate, 0.24, (t, side) => {
    const p = parts[side], h = p.hiss();
    const body = hands[side].reduce((sum, at, i) => sum + (t < at ? 0 : Math.exp(-(t - at) / (i === 3 ? 0.05 : 0.0045)) * (i === 3 ? 0.8 : 1)), 0);
    return dirty((p.band(h) * 2.2 + p.high(h) * 0.45) * body, 1.6);
  }, true));
}
// Six square tones that don't fit together sound like metal
const METAL = [3270, 4210, 5450, 6310, 7990, 9170];
function cymbal(rate: number, seconds: number, fall: number, above: number, metal: number, seed: number): Sound {
  const parts = [0, 1].map((side) => ({ hiss: noise(seed + side * 12), high: filter('high', above, rate), again: filter('high', above, rate) }));
  return level(make(rate, seconds, (t, side) => {
    const p = parts[side];
    const ring = METAL.reduce((sum, f) => sum + (Math.sin(TAU * f * (side ? 1.004 : 1) * t) > 0 ? 1 : -1), 0) / 6;
    return p.again(p.high(p.hiss() + ring * metal)) * (0.7 * Math.exp(-t / fall) + 0.3 * Math.exp(-t / (fall * 0.2)));
  }, true));
}
function tom(rate: number): Sound {
  const hiss = noise(31), band = filter('band', 900, rate);
  let phase = 0;
  return level(make(rate, 0.42, (t) => {
    phase += (TAU * TOM_TONE * (1 + 0.8 * Math.exp(-t / 0.03))) / rate;
    return dirty(Math.sin(phase) * Math.exp(-t / 0.11) + band(hiss()) * Math.exp(-t / 0.012), 1.8);
  }));
}
// A deep fall and a cloud of dust, for the first beat of a chorus
function impact(rate: number): Sound {
  const parts = [0, 1].map((side) => ({ hiss: noise(43 + side * 6), low: filter('low', 1400, rate) }));
  return level(make(rate, 1.3, (t, side) => {
    const deep = Math.sin(TAU * (38 * t + 60 * 0.09 * (1 - Math.exp(-t / 0.09)))) * Math.exp(-t / 0.32);
    return deep + parts[side].low(parts[side].hiss()) * 0.35 * Math.exp(-t / 0.22);
  }, true));
}

export function makeDrum(name: Drum, k: Kit, rate: number): Sound {
  switch (name) {
    case 'kick': return kick(k, rate);
    case 'snare': return snare(k, rate);
    case 'clap': return clap(rate);
    case 'hat': return cymbal(rate, 0.07, 0.016, 6800, 0.9, 53);
    case 'openhat': return cymbal(rate, 0.26, 0.075, 6400, 0.9, 61);
    case 'crash': return cymbal(rate, 1.9, 0.5, 3400, 0.35, 71);
    case 'tom': return tom(rate);
    case 'impact': return impact(rate);
  }
}

// ---------- The big saw ----------
// Seven saw waves, a little out of tune with each other and spread from left to right: the sound of every
// festival. Written into a loop of two seconds, in which each of the seven fits a whole number of times.
const VOICES = [[-3, -0.9], [-2, 0.7], [-1, -0.4], [0, 0], [1, 0.4], [2, -0.7], [3, 0.9]];
export const SAW_TONES = [55, 110, 220, 440, 880]; // one loop for each octave, so high notes stay clean
export function bigSaw(tone: number, rate: number): Sound {
  const n = rate * 2, out: Sound = [new Float32Array(n), new Float32Array(n)];
  for (const [place, where] of VOICES) {
    const turns = Math.round(tone * (1 + place * 0.0036) * 2), step = turns / n; // whole turns in two seconds
    const left = Math.cos(((where + 1) * Math.PI) / 4), right = Math.sin(((where + 1) * Math.PI) / 4);
    let at = ((place + 3) * 0.377) % 1;
    for (let i = 0; i < n; i++) {
      // The jump of a saw is rounded a little, or it would whistle
      const near = at < step ? at / step : at > 1 - step ? (at - 1) / step : 0;
      const bend = near > 0 || at === 0 ? 2 * near - near * near - 1 : near < 0 ? near * near + 2 * near + 1 : 0;
      const x = 2 * at - 1 - bend;
      out[0][i] += x * left; out[1][i] += x * right;
      at += step;
      if (at >= 1) at -= 1;
    }
  }
  return level(out);
}
