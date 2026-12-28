// The music of the intro: about four seconds of our own chip tune, made with plain oscillators.
// Its beats are the clock of the pictures in Intro.tsx.
export const STEP = 0.1; // seconds of a sixteenth note: 150 beats per minute
export const LETTERS = 20; // the step on which the first letter of the name lands
export const HIT = 28; // the step of the last big chord
export const END = 4.5; // seconds

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const CHORDS = [[57, 60, 64, 71], [57, 60, 64, 71], [53, 57, 60, 67], [53, 57, 60, 67], [55, 59, 62, 69], [55, 59, 62, 69], [55, 59, 62, 69]]; // one for every beat: Am, F, G
const TUNE = [76, 79, 81, 83, 84, 86, 88]; // one note for every letter

// Starts the tune at a time of the audio clock. Answers how to end it early
export function playJingle(ctx: AudioContext, at: number, volume: number) {
  const out = ctx.createGain(), echo = ctx.createDelay(1), again = ctx.createGain(), wet = ctx.createGain(), press = ctx.createDynamicsCompressor();
  out.gain.value = volume * 0.8;
  echo.delayTime.value = STEP * 3; again.gain.value = 0.34; wet.gain.value = 0.3;
  out.connect(press).connect(ctx.destination);
  wet.connect(echo).connect(again).connect(echo); echo.connect(out);
  const noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const tone = (type: OscillatorType, midi: number, step: number, len: number, loud: number, wide = false) => {
    const t = at + step * STEP, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz(midi), t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(out); if (wide) g.connect(wet);
    o.start(t); o.stop(t + len + 0.02);
    return o;
  };
  const hiss = (step: number, len: number, loud: number, above: number) => {
    const t = at + step * STEP, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noise; n.loop = true; f.type = 'highpass'; f.frequency.value = above;
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + len + 0.02);
  };
  const kick = (step: number) => { const t = at + step * STEP, o = tone('sine', 57, step, 0.2, 0.62); o.frequency.exponentialRampToValueAtTime(46, t + 0.09); };

  for (let s = 0; s < HIT; s++) {
    const chord = CHORDS[s >> 2];
    tone('square', chord[[0, 2, 1, 3][s % 4]] + (s % 8 > 3 ? 12 : 0), s, 0.11, 0.035 + s * 0.0016, true); // climbs out of the dark
    if (s % 2 === 0) tone('triangle', chord[0] - 24 + (s % 4 ? 12 : 0), s, 0.17, 0.34);
    if (s % 4 === 0) kick(s);
    if (s % 4 === 2) hiss(s, 0.05, 0.07, 7000);
    if (s % 8 === 4) hiss(s, 0.14, 0.15, 1500);
  }
  TUNE.forEach((midi, i) => { tone('square', midi, LETTERS + i, 0.24, 0.12, true); tone('square', midi - 12, LETTERS + i, 0.16, 0.05); hiss(LETTERS + i, 0.04, 0.09, 3000); });
  [HIT - 2, HIT - 1.5, HIT - 1, HIT - 0.5].forEach((s, i) => hiss(s, 0.07, 0.07 + i * 0.03, 1500)); // a small drum roll
  // The sign lights up: C major with a ninth, and a sparkle running up
  kick(HIT); hiss(HIT, 1.1, 0.16, 4000);
  [48, 60, 64, 67, 71, 74].forEach((midi, i) => tone(i ? 'square' : 'triangle', midi - (i ? 0 : 12), HIT, 1.5, i ? 0.055 : 0.42, true));
  [84, 88, 91, 95, 98, 100].forEach((midi, i) => tone('square', midi, HIT + i * 0.75, 0.3, 0.07, true));
  return () => { const now = ctx.currentTime; out.gain.cancelScheduledValues(now); out.gain.setTargetAtTime(0, now, 0.05); };
}
