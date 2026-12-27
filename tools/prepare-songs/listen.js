// Listens to a finished song and writes down what happens when: its beat map.
// These songs keep exactly the same speed from start to end, so every sound has its place on an even grid.
// What is measured is when each sound really starts, how strong it is, and which note it plays.
const RATE = 48000;
const CLEAR = 1; // smaller steps than this are too soft to notice while playing
const STEPS = 16; // sixteenth notes in one bar

function makeFFT(n) {
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), flip = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sin[i] = Math.sin((2 * Math.PI * i) / n); }
  for (let i = 0; i < n; i++) for (let b = 0; b < bits; b++) if ((i >> b) & 1) flip[i] |= 1 << (bits - 1 - b);
  const soft = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
  const re = new Float64Array(n), im = new Float64Array(n);
  // How loud every pitch is in the n samples around the middle
  return (sound, middle) => {
    const from = Math.round(middle) - n / 2;
    for (let i = 0; i < n; i++) re[flip[i]] = (sound[from + i] ?? 0) * soft[i];
    im.fill(0);
    for (let size = 2; size <= n; size *= 2) {
      const half = size / 2, jump = n / size;
      for (let i = 0; i < n; i += size) for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half, c = cos[k * jump], s = sin[k * jump];
        const x = re[b] * c + im[b] * s, y = im[b] * c - re[b] * s;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
    return Float32Array.from({ length: n / 2 }, (_, i) => Math.hypot(re[i], im[i]));
  };
}

// For every millisecond: how much the sound is swelling, over all pitches and only in the lowest and highest ones
function swells(sound) {
  const fft = makeFFT(512), length = Math.floor(sound.length / 48);
  const edges = [1, 2, 3, 4, 6, 9, 13, 19, 28, 41, 60, 88, 128];
  const bands = edges.slice(1).map(() => new Float32Array(length));
  for (let t = 0; t < length; t++) {
    const loud = fft(sound, t * 48);
    bands.forEach((band, b) => { let sum = 0; for (let k = edges[b]; k < edges[b + 1]; k++) sum += loud[k] ** 2; band[t] = Math.sqrt(sum); });
  }
  const clear = new Float32Array(length); // the biggest step of any single band
  const sum = (use) => {
    const out = new Float32Array(length);
    for (const band of use) {
      const mean = band.reduce((a, v) => a + v, 0) / length;
      const loud = band.map((v) => Math.log(1 + (4 * v) / mean)); // ears hear steps in loudness like this
      const at = (t) => loud[Math.min(length - 1, Math.max(0, t))] * (t < 0 ? 0 : 1);
      for (let t = 0; t < length; t++) {
        const step = Math.max(0, at(t + 3) + at(t + 5) + at(t + 7) - at(t - 3) - at(t - 5) - at(t - 7)) / 3;
        out[t] += step;
        clear[t] = Math.max(clear[t], step);
      }
    }
    const mean = out.reduce((a, v) => a + v, 0) / length;
    return out.map((v) => v / mean);
  };
  return { all: sum(bands), low: sum(bands.slice(0, 2)), high: sum(bands.slice(9)), clear };
}

const best = (list, score) => list.reduce((a, b) => (score(b) > score(a) ? b : a));
const share = (list, part) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * part))] ?? 0;
const bin = (pitch, n) => (440 * 2 ** ((pitch - 69) / 12) * n) / RATE;
const near = (spectrum, k) => { const i = Math.round(k); return Math.max(spectrum[i - 1] ?? 0, spectrum[i] ?? 0, spectrum[i + 1] ?? 0); };
// How loud each MIDI note is. Only the tops of the spectrum count, and only when they are in tune
function notesIn(spectrum, n) {
  const notes = new Float32Array(128);
  for (let k = 3; k < spectrum.length - 1 && k < (6000 * n) / RATE; k++) {
    const [a, b, c] = [spectrum[k - 1], spectrum[k], spectrum[k + 1]].map((v) => Math.log(v + 1e-9));
    if (!(b > a && b >= c)) continue;
    const pitch = 69 + 12 * Math.log2(((k + (0.5 * (a - c)) / (a - 2 * b + c)) * RATE) / n / 440), note = Math.round(pitch);
    if (Math.abs(pitch - note) < 0.4 && note < 128) notes[note] = Math.max(notes[note], Math.sqrt(spectrum[k]));
  }
  return notes;
}
// How well a note explains what sounds: a real note also has fainter ones ringing along above it
const OVERTONES = [[0, 1], [12, 0.7], [19, 0.5], [24, 0.35], [28, 0.25]];
const fit = (notes, pitch) => OVERTONES.reduce((sum, [up, w]) => sum + w * (notes[pitch + up] ?? 0), 0) * notes[pitch] ** 0.7;

const PROFILES = { // how often each note is used in major and minor music
  major: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
  minor: [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
};
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

// form: [kind, bars] for every section. After those comes the outro, in which the sound dies away.
// ends: the step of the very last clear hit, counted from the start of the outro (0, or below 0 when it comes earlier)
function listen([left, right], { bpm, form, ends, tail, busy }) {
  const sound = left.map((v, i) => (v + right[i]) / 2);
  const step = 60 / bpm / 4;
  const { all, low, high, clear } = swells(sound);
  const last = form.reduce((sum, [, bars]) => sum + bars * STEPS, 0) + ends;

  // Swing: where the 1st, 2nd, 3rd and 4th sixteenth of a beat usually start, in milliseconds after the grid.
  // Some songs hardly use all four. Then nothing stands out there, and only very clear sounds count (see real).
  const late = [0, 1, 2, 3].map((place) => {
    const sums = [];
    for (let shift = -Math.round(step * 200); shift < step * 550; shift++) {
      let sum = 0;
      for (let s = place; s <= last; s += 4) for (let k = -4; k <= 4; k++) sum += all[Math.round(s * step * 1000) + shift + k] ?? 0;
      sums.push([shift, sum]);
    }
    const [shift, top] = best(sums, ([, v]) => v);
    return top > last * 2.7 ? shift : null;
  });

  // The strongest swelling near a moment. One that is closer to the expected time counts more
  const look = (curve, ms) => {
    let top = 0, at = Math.round(ms), most = 0;
    for (let t = Math.max(0, at - 25); t < ms + Math.min(60, step * 450); t++) {
      const v = curve[t];
      if (!(v >= (curve[t - 1] ?? 0) && v >= curve[t + 1])) continue;
      const fits = v * Math.exp(-(((t - ms) / 30) ** 2) / 2);
      if (fits > most) { most = fits; top = v; at = t; }
    }
    return { top, at };
  };
  const grid = (s) => s * step * 1000 + (late[((s % 4) + 4) % 4] ?? late[0]);
  const slots = Array.from({ length: last + 1 }, (_, s) => {
    const { top, at } = look(all, grid(s));
    return { s, at, strength: top, clear: Math.max(...clear.subarray(Math.max(0, at - 6), at + 7)), low: look(low, grid(s)).top, high: look(high, grid(s)).top };
  });
  // Between the places of the grid no notes start. What is measured there is only noise.
  const between = slots.slice(1).map(({ s }) => { const ms = (grid(s - 1) + grid(s)) / 2; let v = 0; for (let k = -8; k <= 8; k++) v = Math.max(v, all[Math.round(ms + step * 120 + k)]); return v; });
  const noise = Math.max(2.9, share(between, 0.8));
  const real = slots.filter((x) => x.s === last || (x.clear > CLEAR && x.strength > noise * (late[x.s % 4] === null ? 1.5 : 1)));

  // Which note starts here: compare the sound just after with the sound just before
  const N = 4096, WIDE = 8192, fft = makeFFT(N), wide = makeFFT(WIDE);
  const melody = Array.from({ length: 29 }, (_, i) => 60 + i), basses = Array.from({ length: 25 }, (_, i) => 31 + i);
  for (const x of real) {
    const at = x.at * 48;
    const before = fft(sound, at - 2000), after = fft(sound, at + 2300);
    const fresh = notesIn(after.map((v, k) => Math.max(0, v - before[k])), N), deep = notesIn(wide(sound, at + 4000), WIDE);
    const top = Math.max(...melody.map((p) => fit(fresh, p))) || 1;
    x.fits = melody.map((p) => fit(fresh, p) / top + (p - 60) * 0.008); // the tune is usually on top
    x.bass = best(basses, (p) => fit(deep, p));
  }
  // A tune moves in small steps more often than in big jumps. Find the smoothest line through the best notes
  const lines = [];
  real.forEach((x, i) => lines.push(melody.map((_, p) => {
    if (!i) return [x.fits[p], 0];
    const from = best(melody.keys().toArray(), (q) => lines[i - 1][q][0] - Math.abs(p - q) * 0.035);
    return [x.fits[p] + lines[i - 1][from][0] - Math.abs(p - from) * 0.035, from];
  })));
  let place = best(melody.keys().toArray(), (p) => lines.at(-1)[p][0]);
  for (let i = real.length - 1; i >= 0; i--) { real[i].pitch = melody[place]; place = lines[i][place][1]; }

  for (const x of real) {
    // It keeps ringing until it is clearly quieter than at its start
    const loud = (ms) => { const now = fft(sound, (x.at + ms) * 48); return near(now, bin(x.pitch, N)) + near(now, bin(x.pitch, N) * 2); };
    const start = Math.max(loud(45), loud(70));
    x.rings = 60;
    while (x.rings < 2200 && loud(x.rings + 40) > start * 0.33) x.rings += 40;
  }

  // The key of a section and the chord of every bar
  const notesOf = (from, to) => {
    const notes = new Array(12).fill(0);
    for (let at = from; at < to; at += 0.25) {
      notesIn(wide(sound, (at + 0.1) * RATE), WIDE).forEach((v, p) => { if (p >= 40 && p < 90) notes[p % 12] += v; });
    }
    const mean = notes.reduce((a, b) => a + b) / 12;
    return notes.map((v) => v - mean);
  };

  const strong = share(real.map((x) => x.low), 0.7), sharp = share(real.map((x) => x.high), 0.72);
  let bar = 0;
  const sections = [...form, ['outro', tail]].map(([kind, bars]) => {
    const first = bar * STEPS, end = first + bars * STEPS;
    const start = first * step;
    const mine = real.filter((x) => x.s >= first && x.s < end);
    // The clearest sounds become the tune, the rest is only for Expert
    const lively = { chorus: 1.15, climax: 1.2, break: 0.8, intro: 0.9 }[kind] ?? 1;
    const score = (x) => Math.min(12, x.strength) * (x.s % 4 === 0 ? 1.6 : x.s % 2 === 0 ? 1.2 : 1);
    const tune = new Set([...mine].sort((a, b) => score(b) - score(a)).slice(0, Math.round(busy * lively * bars * STEPS * step)));
    if (mine.at(-1)?.s === last) tune.add(mine.at(-1)); // everybody gets the final hit
    const events = [];
    mine.forEach((x) => {
      const at = x.s - first, off = Math.round(x.at - x.s * step * 1000);
      const vel = Math.round(Math.min(1, 0.45 + x.strength / 22) * 100);
      const next = mine.find((y) => y.s > x.s && tune.has(y));
      const room = next ? next.at - x.at : 1500;
      const add = (part, length, pitch) => events.push([part, at, off, Math.round(length), pitch, vel]);
      if (x.low >= strong && x.s % 4 === 0) add('kick', 100, 0);
      if (x.high >= sharp && (x.s % 8 === 4 || x.high > sharp * 1.6)) add('snare', 100, 0);
      if (x.low >= noise && x.s % 2 === 0) add('bass', step * 1900, x.bass);
      add(tune.has(x) ? 'lead' : 'counter', tune.has(x) ? Math.min(room, x.rings) : 90, x.pitch);
    });

    const notes = notesOf(start, start + bars * STEPS * step);
    const keys = Object.keys(PROFILES).flatMap((scale) => Array.from({ length: 12 }, (_, key) => ({ scale, key })));
    const { scale, key } = best(keys, (k) => PROFILES[k.scale].reduce((sum, w, i) => sum + (w - 3.5) * notes[(i + k.key) % 12], 0));
    const chords = Array.from({ length: bars }, (_, b) => {
      const now = notesOf(start + b * STEPS * step, start + (b + 1) * STEPS * step);
      return best([0, 1, 2, 3, 4, 5, 6], (d) => [0, 2, 4].reduce((sum, i) => sum + now[(key + SCALES[scale][(d + i) % 7]) % 12], 0) + (d === 0 ? 1e-6 : 0));
    }).join('');
    bar += bars;
    return { kind, bars, key, scale, chords, events };
  });
  return sections;
}

module.exports = { listen };
