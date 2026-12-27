// The band. Every sound is made from scratch with the Web Audio API.
import type { SongEvent, StyleId } from './song';

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Sound {
  lead: OscillatorType | 'pulse'; leadBright: number; leadGain: number;
  bass: OscillatorType | 'pulse'; bassBright: number;
  arp: OscillatorType | 'pulse';
  crunchy: boolean; // simple game-console drums
  echo: number;
  voice: number; // how much Smidge sings along with the melody
}
const SOUNDS: Record<StyleId, Sound> = {
  electronic: { lead: 'sawtooth', leadBright: 5200, leadGain: 0.13, bass: 'sawtooth', bassBright: 900, arp: 'sawtooth', crunchy: false, echo: 0.25, voice: 0.5 },
  chiptune: { lead: 'pulse', leadBright: 9000, leadGain: 0.13, bass: 'triangle', bassBright: 3000, arp: 'pulse', crunchy: true, echo: 0.12, voice: 0.35 },
  synthwave: { lead: 'sawtooth', leadBright: 3600, leadGain: 0.14, bass: 'sawtooth', bassBright: 650, arp: 'square', crunchy: false, echo: 0.38, voice: 0.6 },
  dance: { lead: 'square', leadBright: 4200, leadGain: 0.1, bass: 'square', bassBright: 750, arp: 'triangle', crunchy: false, echo: 0.25, voice: 0.6 },
  retro: { lead: 'pulse', leadBright: 6500, leadGain: 0.13, bass: 'square', bassBright: 1100, arp: 'square', crunchy: true, echo: 0.16, voice: 0.4 }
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
  private noise: AudioBuffer;
  private pulse: PeriodicWave;

  constructor(readonly ctx: BaseAudioContext) {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.16;
    const trim = ctx.createGain();
    trim.gain.value = 0.72;
    limiter.connect(trim).connect(ctx.destination);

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

    // A 25% pulse wave: the sound of old game consoles
    const n = 24;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      real[k] = Math.sin(2 * Math.PI * k * 0.25) / (Math.PI * k);
      imag[k] = (1 - Math.cos(2 * Math.PI * k * 0.25)) / (Math.PI * k);
    }
    this.pulse = ctx.createPeriodicWave(real, imag);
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
    this.echoTime.setValueAtTime(Math.min(1, step * 3), at);
  }

  // Like Fortnite Festival, the melody goes quiet when you miss and returns when you hit.
  setMelody(on: boolean) {
    this.melody.gain.setTargetAtTime(on ? 1 : 0.28, this.ctx.currentTime, on ? 0.01 : 0.05);
  }

  private osc(kind: OscillatorType | 'pulse', freq: number, at: number, end: number, detune = 0) {
    const o = this.ctx.createOscillator();
    if (kind === 'pulse') o.setPeriodicWave(this.pulse);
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

  play(e: SongEvent, style: StyleId, at: number) {
    const s = SOUNDS[style];
    const { ctx } = this;
    switch (e.part) {
      case 'kick': {
        const o = this.osc(s.crunchy ? 'triangle' : 'sine', 165, at, at + 0.4);
        o.frequency.exponentialRampToValueAtTime(48, at + 0.1);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.85 * e.vel, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.34);
        o.connect(g).connect(this.drums);
        const click = this.shape(at, 0.12 * e.vel, 0.004, 0.01, 0.001);
        this.hiss(at, at + 0.03).connect(this.filter('highpass', 2500)).connect(click).connect(this.drums);
        const duck = this.pumped.gain;
        duck.setValueAtTime(0.55, at);
        duck.linearRampToValueAtTime(1, at + 0.17);
        break;
      }
      case 'snare': {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.42 * e.vel, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + (s.crunchy ? 0.12 : 0.19));
        this.hiss(at, at + 0.22).connect(this.filter(s.crunchy ? 'highpass' : 'bandpass', s.crunchy ? 1400 : 2100, 0.6)).connect(g).connect(this.drums);
        const o = this.osc('triangle', 230, at, at + 0.12);
        o.frequency.exponentialRampToValueAtTime(140, at + 0.08);
        const b = ctx.createGain();
        b.gain.setValueAtTime(0.3 * e.vel, at);
        b.gain.exponentialRampToValueAtTime(0.001, at + 0.1);
        o.connect(b).connect(this.drums);
        break;
      }
      case 'hat':
      case 'openhat': {
        const len = e.part === 'hat' ? 0.045 : 0.19;
        const g = ctx.createGain();
        g.gain.setValueAtTime((e.part === 'hat' ? 0.13 : 0.12) * e.vel, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + len);
        this.hiss(at, at + len + 0.02).connect(this.filter('highpass', 7800)).connect(g).connect(this.drums);
        break;
      }
      case 'crash': {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.2 * e.vel, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + 1.5);
        this.hiss(at, at + 1.6).connect(this.filter('highpass', 4800)).connect(g).connect(this.drums);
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
        const f = this.filter('lowpass', 1500);
        const g = this.shape(at, 0.042 * e.vel, e.dur, 0.4, 0.06);
        for (const d of [-9, 8]) this.osc('sawtooth', hz(e.pitch), at, end, d).connect(f);
        f.connect(g).connect(this.pumped);
        break;
      }
      case 'arp': {
        const f = this.filter('lowpass', 3400);
        const g = this.shape(at, 0.06 * e.vel, 0.04, 0.12);
        this.osc(s.arp, hz(e.pitch), at, at + 0.3).connect(f).connect(g).connect(this.pumped);
        this.send(g, s.echo);
        break;
      }
      case 'lead': {
        const hold = e.dur * 0.88;
        const end = at + hold + 0.3;
        const f = this.filter('lowpass', s.leadBright);
        const g = this.shape(at, s.leadGain * e.vel, hold, 0.12);
        for (const d of s.crunchy ? [0] : [-7, 7]) {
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

  click(up = true) {
    const at = this.ctx.currentTime;
    this.osc('pulse', up ? 880 : 520, at, at + 0.1).connect(this.shape(at, 0.06, 0.02, 0.05)).connect(this.sfx);
  }
}
