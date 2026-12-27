// The band. Every sound is made from scratch with the Web Audio API.
import type { SongEvent, StyleId } from './song';

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

type Wave = OscillatorType | 'pulse' | 'thin';

// How the drums are built. Times are seconds, tones are hertz.
interface Kit {
  kick: OscillatorType; punch: number; deep: number; boom: number; kickGain: number; // falls from punch to deep, rings for boom
  snare: BiquadFilterType; snareTone: number; snareLen: number; snareGain: number; body: number; // body = the drum under the hiss
  hatGain: number;
}
const CLUB: Kit = { kick: 'sine', punch: 165, deep: 48, boom: 0.34, kickGain: 0.85, snare: 'bandpass', snareTone: 2100, snareLen: 0.19, snareGain: 0.42, body: 0.3, hatGain: 0.13 };
const KITS = {
  club: CLUB,
  console: { ...CLUB, kick: 'triangle', snare: 'highpass', snareTone: 1400, snareLen: 0.12 }, // simple game-console drums
  big: { ...CLUB, punch: 210, deep: 45, boom: 0.42, kickGain: 0.95, snareLen: 0.28, snareGain: 0.46 }, // festival stage
  live: { ...CLUB, punch: 130, deep: 58, boom: 0.24, snareTone: 1800, snareLen: 0.24, snareGain: 0.5, body: 0.45, hatGain: 0.1 }, // like a real drummer
  tight: { ...CLUB, punch: 140, deep: 55, boom: 0.22, snareLen: 0.13, hatGain: 0.14 }, // dry and funky
  soft: { ...CLUB, punch: 110, deep: 50, boom: 0.3, kickGain: 0.7, snareTone: 1500, snareLen: 0.12, snareGain: 0.3, body: 0.18, hatGain: 0.075 } // brushes and pillows
} satisfies Record<string, Kit>;

interface Sound {
  kit: Kit;
  pump: number; // how far the music dips on each kick, 1 = not at all
  lead: Wave; leadBright: number; leadGain: number;
  spread: number[]; // one voice per number, slightly out of tune with each other
  soft?: boolean; // the lead fades in like a breath
  bass: Wave; bassBright: number;
  arp: Wave; arpBright: number; arpLen: number;
  pad: Wave; padBright: number; padGain: number;
  stab: Wave; stabBright: number; stabGain: number;
  amp?: boolean; // stabs go through a guitar amp
  echo: number;
  voice: number; // how much Smidge sings along with the melody
}
const TWO = [-7, 7];
const BASIC = { pump: 0.55, spread: TWO, arpBright: 3400, arpLen: 0.12, pad: 'sawtooth', padBright: 1500, padGain: 0.042, stab: 'sawtooth', stabBright: 2600, stabGain: 0.05 } as const;
const SOUNDS: Record<StyleId, Sound> = {
  electronic: { ...BASIC, kit: KITS.club, lead: 'sawtooth', leadBright: 5200, leadGain: 0.13, bass: 'sawtooth', bassBright: 900, arp: 'sawtooth', echo: 0.25, voice: 0.5 },
  chiptune: { ...BASIC, kit: KITS.console, spread: [0], lead: 'pulse', leadBright: 9000, leadGain: 0.13, bass: 'triangle', bassBright: 3000, arp: 'pulse', echo: 0.12, voice: 0.35 },
  synthwave: { ...BASIC, kit: KITS.club, lead: 'sawtooth', leadBright: 3600, leadGain: 0.14, bass: 'sawtooth', bassBright: 650, arp: 'square', echo: 0.38, voice: 0.6 },
  dance: { ...BASIC, kit: KITS.club, lead: 'square', leadBright: 4200, leadGain: 0.1, bass: 'square', bassBright: 750, arp: 'triangle', echo: 0.25, voice: 0.6 },
  retro: { ...BASIC, kit: KITS.console, spread: [0], lead: 'pulse', leadBright: 6500, leadGain: 0.13, bass: 'square', bassBright: 1100, arp: 'square', echo: 0.16, voice: 0.4 },
  // Wide chords that swell and dip, a whistling lead and a deep round bass
  futurebass: { ...BASIC, kit: KITS.big, pump: 0.4, lead: 'triangle', leadBright: 6000, leadGain: 0.2, bass: 'triangle', bassBright: 700, arp: 'triangle', arpLen: 0.2, padGain: 0.03, stabBright: 4200, stabGain: 0.06, echo: 0.3, voice: 0.75 },
  // Dry drums, rubbery octave bass and short bright chords
  disco: { ...BASIC, kit: KITS.tight, pump: 0.8, lead: 'square', leadBright: 3400, leadGain: 0.1, bass: 'sawtooth', bassBright: 1300, arp: 'square', arpLen: 0.07, pad: 'triangle', padGain: 0.06, stab: 'pulse', stabBright: 3800, stabGain: 0.055, echo: 0.14, voice: 0.5 },
  // Everything soft at the edges, with long echoes
  dreampop: { ...BASIC, kit: KITS.soft, pump: 0.85, lead: 'triangle', leadBright: 3200, leadGain: 0.21, soft: true, bass: 'triangle', bassBright: 900, arp: 'triangle', arpBright: 2600, arpLen: 0.3, padBright: 1900, padGain: 0.05, echo: 0.5, voice: 0.7 },
  // A stack of saws, a huge kick and a deep pump
  edm: { ...BASIC, kit: KITS.big, pump: 0.3, lead: 'sawtooth', leadBright: 7000, leadGain: 0.1, spread: [-14, 0, 14], bass: 'sawtooth', bassBright: 1100, arp: 'square', arpBright: 2800, stabBright: 5200, stabGain: 0.07, echo: 0.28, voice: 0.4 },
  // Thin, buzzing and restless, with real drums and brass-like hits
  boss: { ...BASIC, kit: KITS.live, pump: 0.8, lead: 'thin', leadBright: 6000, leadGain: 0.12, bass: 'sawtooth', bassBright: 1500, arp: 'thin', arpBright: 3000, arpLen: 0.07, pad: 'square', padBright: 1100, padGain: 0.028, stabBright: 1900, stabGain: 0.08, echo: 0.1, voice: 0.3 },
  // Warm, round and slow
  cozy: { ...BASIC, kit: KITS.soft, pump: 0.9, lead: 'triangle', leadBright: 2200, leadGain: 0.2, spread: [0], soft: true, bass: 'sine', bassBright: 600, arp: 'sine', arpBright: 2400, arpLen: 0.25, pad: 'triangle', padBright: 1200, padGain: 0.062, stab: 'triangle', stabBright: 1500, stabGain: 0.085, echo: 0.32, voice: 0.55 },
  // Guitar-like power chords, a growling bass and a drummer
  rock: { ...BASIC, kit: KITS.live, pump: 0.9, lead: 'sawtooth', leadBright: 4600, leadGain: 0.13, bass: 'sawtooth', bassBright: 1000, arp: 'pulse', padGain: 0.024, stab: 'sawtooth', stabBright: 3000, stabGain: 0.17, amp: true, echo: 0.18, voice: 0.45 },
  // A flute, a harp and bells
  fantasy: { ...BASIC, kit: KITS.soft, pump: 1, lead: 'triangle', leadBright: 4200, leadGain: 0.23, spread: [-4, 4], soft: true, bass: 'triangle', bassBright: 800, arp: 'triangle', arpBright: 4200, arpLen: 0.28, pad: 'sawtooth', padBright: 1000, padGain: 0.05, echo: 0.42, voice: 0.5 }
};

export class Band {
  readonly out: GainNode; // volume knob for music
  readonly sfx: GainNode; // volume knob for sound effects
  readonly analyser: AnalyserNode;
  private song!: GainNode; // everything from the current run; replaced to stop it
  private drums!: GainNode;
  private melody!: GainNode;
  private pumped!: GainNode; // dips on each kick, the classic dance "pump"
  private echo!: GainNode;
  private echoTime!: AudioParam;
  private amp!: GainNode; // the guitar amp: loud notes in here turn rough
  private sides!: AudioNode[]; // a little to the left, a little to the right
  private step = 0.12; // length of a sixteenth note
  private noise: AudioBuffer;
  private pulses: { pulse: PeriodicWave; thin: PeriodicWave };

  constructor(readonly ctx: BaseAudioContext) {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.16;
    const trim = ctx.createGain();
    trim.gain.value = 0.72 / 2;
    // The last safety net: normal sound passes untouched, only rare sharp peaks are rounded off.
    // Its curve covers -2 to 2, which is why the volume above is halved.
    const round = ctx.createWaveShaper();
    round.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const x = i / 512 - 2, loud = Math.abs(x);
      return loud < 0.8 ? x : Math.sign(x) * (0.8 + 0.17 * Math.tanh((loud - 0.8) / 0.17));
    });
    limiter.connect(trim).connect(round).connect(ctx.destination);

    this.out = ctx.createGain();
    this.sfx = ctx.createGain();
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.75;
    this.out.connect(limiter);
    this.sfx.connect(limiter);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // Pulse waves: the sound of old game consoles. The share says how much of each wave is "on".
    const pulse = (share: number) => {
      const n = 24;
      const real = new Float32Array(n);
      const imag = new Float32Array(n);
      for (let k = 1; k < n; k++) {
        real[k] = Math.sin(2 * Math.PI * k * share) / (Math.PI * k);
        imag[k] = (1 - Math.cos(2 * Math.PI * k * share)) / (Math.PI * k);
      }
      return ctx.createPeriodicWave(real, imag);
    };
    this.pulses = { pulse: pulse(0.25), thin: pulse(0.125) };
    this.newSong();
  }

  // Cuts off everything that is ringing and sets up fresh wires.
  newSong() {
    const { ctx } = this;
    if (this.song) {
      const old = this.song;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      setTimeout(() => old.disconnect(), 200);
    }
    const gain = (to: AudioNode, value = 1) => {
      const g = ctx.createGain();
      g.gain.value = value;
      g.connect(to);
      return g;
    };
    this.song = gain(this.out);
    this.song.connect(this.analyser);
    this.drums = gain(this.song, 0.9);
    this.melody = gain(this.song);
    this.pumped = gain(this.song);
    this.sides = [-0.45, 0.45].map((pan) => {
      const side = ctx.createStereoPanner();
      side.pan.value = pan;
      side.connect(this.pumped);
      return side;
    });

    const cabinet = this.filter('lowpass', 3400);
    cabinet.connect(gain(this.pumped, 0.2));
    const rough = ctx.createWaveShaper();
    rough.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 4));
    rough.connect(cabinet);
    this.amp = gain(rough);

    const delay = ctx.createDelay(1);
    this.echoTime = delay.delayTime;
    this.echoTime.value = 0.32;
    const feedback = gain(delay, 0.34);
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 2600;
    delay.connect(soften).connect(feedback);
    soften.connect(gain(this.song, 0.8));
    this.echo = gain(delay);
  }

  setTempo(step: number, at: number) {
    // Echoes land three sixteenths later, so they stay in rhythm.
    this.step = step;
    this.echoTime.setValueAtTime(Math.min(1, step * 3), at);
  }

  // Like Fortnite Festival, the melody goes quiet when you miss and returns when you hit.
  setMelody(on: boolean) {
    this.melody.gain.setTargetAtTime(on ? 1 : 0.28, this.ctx.currentTime, on ? 0.01 : 0.05);
  }

  private osc(kind: Wave, freq: number, at: number, end: number, detune = 0) {
    const o = this.ctx.createOscillator();
    if (kind === 'pulse' || kind === 'thin') o.setPeriodicWave(this.pulses[kind]);
    else o.type = kind;
    o.frequency.setValueAtTime(freq, at);
    o.detune.value = detune;
    o.start(at);
    o.stop(end);
    return o;
  }

  private hiss(at: number, end: number) {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    n.start(at, Math.random());
    n.stop(end);
    return n;
  }

  private filter(type: BiquadFilterType, freq: number, q = 0.7) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  // A volume shape: quick start, optional hold, fade out.
  private shape(at: number, peak: number, hold: number, release: number, attack = 0.004) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.setTargetAtTime(peak * 0.7, at + attack, 0.09);
    g.gain.setTargetAtTime(0, at + Math.max(attack, hold), release / 4);
    return g;
  }

  // Loud at once, then dying away: drums and bells
  private strike(at: number, peak: number, len: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + len);
    return g;
  }

  play(e: SongEvent, style: StyleId, at: number) {
    const s = SOUNDS[style];
    const { ctx } = this;
    const { kit } = s;
    const side = this.sides[e.pitch % 2]; // odd notes left, even notes right: chords sound wide
    switch (e.part) {
      case 'kick': {
        const o = this.osc(kit.kick, kit.punch, at, at + kit.boom + 0.06);
        o.frequency.exponentialRampToValueAtTime(kit.deep, at + 0.1);
        o.connect(this.strike(at, kit.kickGain * e.vel, kit.boom)).connect(this.drums);
        const click = this.shape(at, 0.12 * e.vel, 0.004, 0.01, 0.001);
        this.hiss(at, at + 0.03).connect(this.filter('highpass', 2500)).connect(click).connect(this.drums);
        const duck = this.pumped.gain;
        duck.setValueAtTime(1, at);
        duck.linearRampToValueAtTime(s.pump, at + 0.004); // a tiny slope, so there is no click
        duck.linearRampToValueAtTime(1, at + 0.17);
        break;
      }
      case 'snare': {
        this.hiss(at, at + kit.snareLen + 0.03).connect(this.filter(kit.snare, kit.snareTone, 0.6)).connect(this.strike(at, kit.snareGain * e.vel, kit.snareLen)).connect(this.drums);
        const o = this.osc('triangle', 230, at, at + 0.12);
        o.frequency.exponentialRampToValueAtTime(140, at + 0.08);
        o.connect(this.strike(at, kit.body * e.vel, 0.1)).connect(this.drums);
        break;
      }
      case 'clap': {
        // A few hands, not quite together
        const g = ctx.createGain();
        for (const late of [0, 0.011, 0.023]) {
          g.gain.setValueAtTime(0.5 * e.vel, at + late);
          g.gain.exponentialRampToValueAtTime(0.06 * e.vel, at + late + 0.01);
        }
        g.gain.setValueAtTime(0.42 * e.vel, at + 0.034);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.19);
        this.hiss(at, at + 0.2).connect(this.filter('bandpass', 1250, 1.1)).connect(g).connect(this.drums);
        break;
      }
      case 'tom': {
        const tone = hz(e.pitch);
        const o = this.osc('sine', tone * 1.7, at, at + 0.36);
        o.frequency.exponentialRampToValueAtTime(tone, at + 0.07);
        o.connect(this.strike(at, 0.55 * e.vel, 0.34)).connect(this.drums);
        this.hiss(at, at + 0.05).connect(this.filter('bandpass', tone * 9)).connect(this.strike(at, 0.14 * e.vel, 0.045)).connect(this.drums);
        break;
      }
      case 'hat':
      case 'openhat': {
        const len = e.part === 'hat' ? 0.045 : 0.19;
        this.hiss(at, at + len + 0.02).connect(this.filter('highpass', 7800)).connect(this.strike(at, kit.hatGain * (e.part === 'hat' ? 1 : 0.92) * e.vel, len)).connect(this.drums);
        break;
      }
      case 'crash': {
        this.hiss(at, at + 1.6).connect(this.filter('highpass', 4800)).connect(this.strike(at, 0.2 * e.vel, 1.5)).connect(this.drums);
        break;
      }
      case 'riser': {
        const f = this.filter('bandpass', 400, 1.6);
        f.frequency.setValueAtTime(400, at);
        f.frequency.exponentialRampToValueAtTime(7000, at + e.dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, at);
        g.gain.exponentialRampToValueAtTime(0.13, at + e.dur * 0.97);
        g.gain.linearRampToValueAtTime(0, at + e.dur);
        this.hiss(at, at + e.dur).connect(f).connect(g).connect(this.song);
        break;
      }
      case 'bass': {
        const end = at + e.dur + 0.15;
        const f = this.filter('lowpass', s.bassBright, 3);
        f.frequency.setValueAtTime(s.bassBright * 2.4, at);
        f.frequency.setTargetAtTime(s.bassBright * 0.7, at, 0.07);
        const g = this.shape(at, 0.27 * e.vel, e.dur * 0.85, 0.09);
        this.osc(s.bass, hz(e.pitch), at, end).connect(f);
        const sub = ctx.createGain();
        sub.gain.value = 0.7;
        this.osc('sine', hz(e.pitch), at, end).connect(sub).connect(g);
        f.connect(g).connect(this.pumped);
        break;
      }
      case 'pad': {
        const end = at + e.dur + 0.5;
        const f = this.filter('lowpass', s.padBright);
        const g = this.shape(at, s.padGain * e.vel, e.dur, 0.4, 0.06);
        for (const d of [-9, 8]) this.osc(s.pad, hz(e.pitch), at, end, d).connect(f);
        f.connect(g).connect(side);
        break;
      }
      case 'stab': {
        const hold = e.dur * 0.8;
        const end = at + hold + 0.2;
        const f = this.filter('lowpass', s.stabBright);
        const g = this.shape(at, (s.amp ? 0.55 : s.stabGain) * e.vel, hold, 0.12, 0.006);
        if (s.amp) { // root, fifth and octave melt together inside the amp
          for (const up of [0, 7, 12]) this.osc(s.stab, hz(e.pitch + up), at, end, up).connect(f);
          f.connect(g).connect(this.amp);
        } else { // starts bright and closes, like a mouth saying "wow"
          f.frequency.setValueAtTime(s.stabBright, at);
          f.frequency.setTargetAtTime(s.stabBright * 0.35, at + this.step, 0.12);
          this.osc(s.stab, hz(e.pitch), at, end, e.pitch % 2 ? 6 : -6).connect(f);
          f.connect(g).connect(side);
        }
        break;
      }
      case 'bell': {
        // Two pure tones that don't quite belong together: metal
        const len = Math.max(0.9, e.dur);
        const g = this.strike(at, 0.13 * e.vel, len);
        this.osc('sine', hz(e.pitch), at, at + len).connect(g);
        this.osc('sine', hz(e.pitch) * 3.01, at, at + 0.35).connect(this.strike(at, 0.35, 0.3)).connect(g);
        g.connect(this.melody);
        this.send(g, s.echo);
        break;
      }
      case 'counter': {
        const f = this.filter('lowpass', 1800);
        const g = this.shape(at, 0.075 * e.vel, e.dur * 0.9, 0.2, 0.03);
        this.osc('sawtooth', hz(e.pitch), at, at + e.dur + 0.2).connect(f).connect(g).connect(this.pumped);
        this.send(g, s.echo);
        break;
      }
      case 'arp': {
        const f = this.filter('lowpass', s.arpBright);
        const g = this.shape(at, 0.06 * e.vel, 0.04, s.arpLen);
        this.osc(s.arp, hz(e.pitch), at, at + s.arpLen + 0.18).connect(f).connect(g).connect(side);
        this.send(g, s.echo);
        break;
      }
      case 'lead': {
        const hold = e.dur * 0.88;
        const end = at + hold + 0.3;
        const f = this.filter('lowpass', s.leadBright);
        const g = this.shape(at, s.leadGain * e.vel, hold, 0.12, s.soft ? 0.025 : 0.004);
        for (const d of s.spread) {
          const o = this.osc(s.lead, hz(e.pitch), at, end, d);
          if (e.dur > 0.3) this.wobble(o, at + 0.18, end);
          o.connect(f);
        }
        f.connect(g).connect(this.melody);
        this.send(g, s.echo);
        this.sing(e, at, hold, s.voice);
        break;
      }
    }
  }

  private send(from: AudioNode, amount: number) {
    const g = this.ctx.createGain();
    g.gain.value = amount;
    from.connect(g).connect(this.echo);
  }

  private wobble(o: OscillatorNode, at: number, end: number) {
    const lfo = this.osc('sine', 5.6, at, end);
    const depth = this.ctx.createGain();
    depth.gain.value = 9;
    lfo.connect(depth).connect(o.detune);
  }

  // Smidge's voice: a buzzy tone through two "mouth shape" filters, like saying ah, oh, eh, ee.
  private sing(e: SongEvent, at: number, hold: number, amount: number) {
    const vowels = [[800, 1250], [500, 950], [550, 1900], [350, 2300]];
    const [low, high] = vowels[(e.pitch + e.step) % 4];
    const end = at + hold + 0.2;
    const g = this.shape(at, 0.34 * amount * e.vel, hold, 0.1, 0.02);
    const o = this.osc('sawtooth', hz(e.pitch), at, end);
    o.detune.setValueAtTime(-90, at); // slides up into the note, like a real singer
    o.detune.linearRampToValueAtTime(0, at + 0.045);
    if (e.dur > 0.3) this.wobble(o, at + 0.15, end);
    o.connect(this.filter('bandpass', low, 6)).connect(g);
    o.connect(this.filter('bandpass', high, 8)).connect(g);
    g.connect(this.melody);
    this.send(g, 0.2);
  }

  // ---------- Sound effects ----------
  hit(quality: 'perfect' | 'great' | 'good') {
    const at = this.ctx.currentTime;
    const g = this.shape(at, quality === 'perfect' ? 0.16 : 0.11, 0.008, 0.03, 0.001);
    this.hiss(at, at + 0.06).connect(this.filter('bandpass', quality === 'good' ? 2200 : 4200, 1.2)).connect(g).connect(this.sfx);
  }

  miss() {
    const at = this.ctx.currentTime;
    const o = this.osc('triangle', 150, at, at + 0.2);
    o.frequency.exponentialRampToValueAtTime(60, at + 0.14);
    o.connect(this.shape(at, 0.2, 0.03, 0.1)).connect(this.sfx);
  }

  celebrate() {
    const at = this.ctx.currentTime;
    [76, 80, 83, 88].forEach((m, i) => {
      const t = at + i * 0.055;
      this.osc('pulse', hz(m), t, t + 0.3).connect(this.shape(t, 0.07, 0.05, 0.16)).connect(this.sfx);
    });
  }

  // Smidge Power: the meter reached 50%, boost begins, boost runs out
  powerReady() { // two soft chimes, a fifth apart
    const at = this.ctx.currentTime;
    [79, 86].forEach((m, i) => {
      const t = at + i * 0.09;
      this.osc('sine', hz(m), t, t + 0.5).connect(this.strike(t, 0.12, 0.45)).connect(this.sfx);
      this.osc('triangle', hz(m + 12), t, t + 0.25).connect(this.strike(t, 0.035, 0.2)).connect(this.sfx);
    });
  }

  powerStart() { // a rising swoosh with quick climbing notes, then a bright landing
    const at = this.ctx.currentTime;
    const f = this.filter('lowpass', 500, 4);
    f.frequency.exponentialRampToValueAtTime(6500, at + 0.42);
    const g = this.shape(at, 0.13, 0.42, 0.16, 0.05);
    for (const d of [-12, 12]) {
      const o = this.osc('sawtooth', 110, at, at + 0.62, d);
      o.frequency.exponentialRampToValueAtTime(660, at + 0.42);
      o.connect(f);
    }
    f.connect(g).connect(this.sfx);
    [64, 68, 71, 76, 78].forEach((m, i) => {
      const t = at + i * 0.07;
      this.osc('thin', hz(m), t, t + 0.14).connect(this.strike(t, 0.07, 0.12)).connect(this.sfx);
    });
    for (const m of [76, 83, 88]) this.osc('triangle', hz(m), at + 0.4, at + 0.72).connect(this.strike(at + 0.4, 0.09, 0.3)).connect(this.sfx);
  }

  powerEnd() { // breathes out
    const at = this.ctx.currentTime;
    const o = this.osc('triangle', hz(74), at, at + 0.5);
    o.frequency.exponentialRampToValueAtTime(hz(57), at + 0.35);
    o.connect(this.shape(at, 0.12, 0.2, 0.22, 0.02)).connect(this.sfx);
  }

  click(up = true) {
    const at = this.ctx.currentTime;
    this.osc('pulse', up ? 880 : 520, at, at + 0.1).connect(this.shape(at, 0.06, 0.02, 0.05)).connect(this.sfx);
  }
}
