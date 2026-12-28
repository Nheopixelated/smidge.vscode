// The band. Every sound is made from scratch, the drums and the big saws in drums.ts.
import { bigSaw, KITS, makeDrum, SAW_TONES, TOM_TONE, type Drum, type Kit } from './drums';
import type { SongEvent, StyleId } from './song';

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const COW = 1.504; // a cowbell is two tones that nearly fit

// big = seven saws at once, wide and bright. cow = two bells out of tune, the sound of night drives
type Wave = OscillatorType | 'pulse' | 'thin' | 'big' | 'cow';

interface Sound {
  level: number; // makes every style equally loud
  kit: Kit;
  pump: number; // how far the music dips on each kick, 1 = not at all
  lead: Wave; leadBright: number; leadGain: number;
  spread: number[]; // one voice per number, slightly out of tune with each other
  high?: number; // the lead once more, an octave up: how loud
  soft?: boolean; // the lead fades in like a breath
  bass: Wave; bassBright: number;
  grit: number; // how much of the bass goes through an overdriven speaker. Small speakers only hear this part
  arp: Wave; arpBright: number; arpLen: number;
  pad: Wave; padBright: number; padGain: number;
  stab: Wave; stabBright: number; stabGain: number;
  amp?: boolean; // stabs go through a guitar amp
  piano?: boolean; // stabs are struck and die away
  growl?: boolean; // two basses that drift apart and together
  arpGain?: number;
  echo: number;
  room: number; // how big the place sounds
  voice: number; // how much Smidge sings along with the melody
}
const TWO = [-9, 9];
const BASIC = { level: 1, pump: 0.5, spread: TWO, grit: 0.5, arpBright: 6500, arpLen: 0.12, arpGain: 0.075, pad: 'big', padBright: 2600, padGain: 0.07, stab: 'big', stabBright: 6500, stabGain: 0.11, room: 0.16 } as const;
const ONE = { spread: [0] }; // the big saw is wide enough alone
const SOUNDS: Record<StyleId, Sound> = {
  electronic: { ...BASIC, level: 1.2, ...ONE, kit: KITS.club, pump: 0.35, lead: 'big', leadBright: 9000, leadGain: 0.25, bass: 'sawtooth', bassBright: 1100, grit: 0.7, arp: 'sawtooth', echo: 0.25, voice: 0.45 },
  chiptune: { ...BASIC, level: 1.13, spread: [-5, 5], high: 0.25, kit: KITS.console, lead: 'pulse', leadBright: 14000, leadGain: 0.11, bass: 'square', bassBright: 1500, arp: 'pulse', arpBright: 9000, padGain: 0.04, stabGain: 0.07, echo: 0.14, room: 0.07, voice: 0.3 },
  // Racing a sports car into the sunset: the bass never stops
  synthwave: { ...BASIC, level: 1.07, ...ONE, kit: KITS.stage, pump: 0.45, lead: 'big', leadBright: 6500, leadGain: 0.24, high: 0.2, bass: 'sawtooth', bassBright: 1000, grit: 0.8, arp: 'square', arpBright: 5200, padGain: 0.085, echo: 0.32, room: 0.26, voice: 0.5 },
  dance: { ...BASIC, level: 1.1, kit: KITS.house, pump: 0.35, lead: 'square', leadBright: 7500, leadGain: 0.085, high: 0.3, bass: 'square', bassBright: 1000, grit: 0.7, arp: 'big', arpGain: 0.12, echo: 0.24, voice: 0.55 },
  retro: { ...BASIC, spread: [-6, 6], kit: KITS.console, lead: 'pulse', leadBright: 11000, leadGain: 0.115, high: 0.2, bass: 'square', bassBright: 1400, arp: 'square', arpGain: 0.05, padGain: 0.04, stabGain: 0.07, echo: 0.16, room: 0.08, voice: 0.35 },
  // Wide chords that swell and dip, a whistling lead and a deep round bass
  futurebass: { ...BASIC, level: 1.07, kit: KITS.stage, pump: 0.25, lead: 'square', leadBright: 7000, leadGain: 0.085, high: 0.35, bass: 'sawtooth', bassBright: 500, grit: 0.55, arp: 'triangle', arpLen: 0.2, arpGain: 0.1, padGain: 0.09, stabBright: 8500, stabGain: 0.17, echo: 0.28, room: 0.24, voice: 0.7 },
  // Dry drums, rubbery octave bass and short bright chords
  disco: { ...BASIC, level: 1.35, kit: KITS.house, pump: 0.55, lead: 'big', leadBright: 6000, leadGain: 0.21, spread: [0], bass: 'sawtooth', bassBright: 1700, grit: 0.6, arp: 'square', arpLen: 0.07, arpGain: 0.05, padGain: 0.05, stab: 'pulse', stabBright: 7500, stabGain: 0.06, echo: 0.14, room: 0.1, voice: 0.45 },
  // The title song of a cartoon about flying: guitars below, a bright lead on top
  skyline: { ...BASIC, level: 0.95, ...ONE, kit: KITS.live, pump: 0.8, lead: 'big', leadBright: 8000, leadGain: 0.27, high: 0.3, bass: 'sawtooth', bassBright: 1200, grit: 0.7, arp: 'pulse', arpGain: 0.05, padGain: 0.06, stab: 'sawtooth', stabBright: 4200, stabGain: 0.28, amp: true, echo: 0.2, room: 0.2, voice: 0.6 },
  // A stack of saws, a huge kick and a deep pump
  edm: { ...BASIC, level: 1.07, ...ONE, kit: KITS.stage, pump: 0.18, lead: 'big', leadBright: 11000, leadGain: 0.25, high: 0.35, bass: 'sawtooth', bassBright: 1300, grit: 0.8, arp: 'square', arpBright: 4600, arpGain: 0.05, stabBright: 9000, stabGain: 0.18, echo: 0.26, room: 0.26, voice: 0.35 },
  // Thin, buzzing and restless, with real drums and brass-like hits
  boss: { ...BASIC, level: 1.25, kit: KITS.live, pump: 0.7, lead: 'thin', leadBright: 10000, leadGain: 0.12, high: 0.2, bass: 'sawtooth', bassBright: 1700, grit: 0.9, arp: 'thin', arpBright: 6000, arpLen: 0.07, padBright: 2000, padGain: 0.055, stabBright: 4200, stabGain: 0.17, echo: 0.1, room: 0.2, voice: 0.3 },
  // A piano that can't sit still, claps and a bouncing bass
  piano: { ...BASIC, level: 1.1, kit: KITS.house, pump: 0.4, lead: 'pulse', leadBright: 6500, leadGain: 0.1, high: 0.25, bass: 'triangle', bassBright: 1800, grit: 0.7, arp: 'triangle', arpBright: 7000, arpLen: 0.16, padGain: 0.05, piano: true, stab: 'triangle', stabBright: 7500, stabGain: 0.21, echo: 0.2, room: 0.18, voice: 0.6 },
  // Guitar-like power chords, a growling bass and a drummer
  rock: { ...BASIC, kit: KITS.live, pump: 0.85, lead: 'big', leadBright: 7000, leadGain: 0.24, spread: [0], bass: 'sawtooth', bassBright: 1300, grit: 0.9, arp: 'pulse', arpGain: 0.05, padGain: 0.035, stab: 'sawtooth', stabBright: 4200, stabGain: 0.6, amp: true, echo: 0.16, room: 0.18, voice: 0.4 },
  // A tavern where the tables shake: fiddle, stomping feet and a hand drum
  tavern: { ...BASIC, level: 0.93, spread: [-7, 7], kit: KITS.live, pump: 0.8, lead: 'sawtooth', leadBright: 5200, leadGain: 0.12, high: 0.2, bass: 'sawtooth', bassBright: 900, grit: 0.6, arp: 'triangle', arpBright: 8000, arpLen: 0.14, arpGain: 0.12, padBright: 1800, padGain: 0.05, stab: 'sawtooth', stabBright: 3600, stabGain: 0.25, amp: true, echo: 0.16, room: 0.24, voice: 0.45 },
  // Bright brass on top of a buzzing, galloping bass
  eurodance: { ...BASIC, level: 1.05, ...ONE, kit: KITS.drive, pump: 0.4, lead: 'big', leadBright: 11000, leadGain: 0.25, high: 0.3, bass: 'square', bassBright: 1300, grit: 0.7, arp: 'sawtooth', arpLen: 0.09, stabBright: 9000, stabGain: 0.13, echo: 0.2, voice: 0.6 },
  // A piano, a round hopping bass and a cheerful whistle-like lead
  hardcore: { ...BASIC, level: 1.08, kit: KITS.rubber, pump: 0.4, lead: 'pulse', leadBright: 11000, leadGain: 0.105, high: 0.3, bass: 'sawtooth', bassBright: 1300, grit: 0.6, arp: 'square', arpLen: 0.07, arpGain: 0.05, padGain: 0.05, piano: true, stab: 'triangle', stabBright: 9000, stabGain: 0.19, echo: 0.14, voice: 0.5 },
  // A growling deep bass far below, calm chords and a hollow lead far above
  dnb: { ...BASIC, level: 1.2, kit: KITS.breaks, pump: 0.7, lead: 'square', leadBright: 4200, leadGain: 0.115, high: 0.2, soft: true, bass: 'big', bassBright: 700, grit: 0.9, growl: true, arp: 'triangle', arpBright: 9000, arpLen: 0.2, arpGain: 0.09, padGain: 0.075, echo: 0.36, room: 0.26, voice: 0.55 },
  // A game console plugged into a guitar amp, with Smidge shouting along
  punk: { ...BASIC, level: 0.9, kit: KITS.live, pump: 0.88, lead: 'square', leadBright: 9000, leadGain: 0.085, spread: [-7, 7], high: 0.2, bass: 'square', bassBright: 1100, grit: 1, arp: 'thin', padGain: 0.025, stab: 'pulse', stabBright: 5200, stabGain: 0.16, amp: true, echo: 0.07, room: 0.12, voice: 0.65 },
  // Tiny chopped blips and a rude little bass
  glitch: { ...BASIC, kit: KITS.broken, pump: 0.45, lead: 'thin', leadBright: 12000, leadGain: 0.13, spread: [-14, 14], bass: 'square', bassBright: 2200, grit: 1, arp: 'pulse', arpBright: 9000, arpLen: 0.045, arpGain: 0.08, padBright: 1400, padGain: 0.05, stabBright: 7000, stabGain: 0.13, echo: 0.18, room: 0.1, voice: 0.3 },
  // Plucked strings, toy brass and a round little bass
  blocks: { ...BASIC, level: 1.3, spread: [-6, 6], kit: KITS.toy, pump: 0.7, lead: 'sawtooth', leadBright: 5200, leadGain: 0.13, high: 0.2, bass: 'triangle', bassBright: 2200, grit: 0.6, arp: 'triangle', arpBright: 8000, arpLen: 0.16, arpGain: 0.1, padGain: 0.045, piano: true, stab: 'triangle', stabBright: 8000, stabGain: 0.17, echo: 0.14, room: 0.12, voice: 0.4 },
  // Cowbells and a bass that is far too loud, at night, in a parking garage
  drift: { ...BASIC, level: 0.82, spread: [0], kit: KITS.tape, pump: 0.3, lead: 'cow', leadBright: 9000, leadGain: 0.17, bass: 'sine', bassBright: 2400, grit: 1.6, arp: 'cow', arpBright: 5000, arpLen: 0.1, arpGain: 0.05, padBright: 1500, padGain: 0.075, stabBright: 3600, stabGain: 0.12, echo: 0.2, room: 0.22, voice: 0.2 },
  // Hands in the air at sunrise
  trance: { ...BASIC, level: 1.1, ...ONE, kit: KITS.club, pump: 0.25, lead: 'big', leadBright: 11000, leadGain: 0.27, high: 0.4, bass: 'sawtooth', bassBright: 900, grit: 0.7, arp: 'big', arpBright: 7000, arpGain: 0.13, padGain: 0.09, stabGain: 0.12, echo: 0.36, room: 0.32, voice: 0.4 }
};

export class Band {
  readonly out: GainNode; // volume knob for music
  readonly sfx: GainNode; // volume knob for sound effects
  readonly analyser: AnalyserNode;
  private song!: GainNode; // everything from the current run; replaced to stop it
  private drums!: GainNode;
  private melody!: GainNode;
  private pumped!: GainNode; // dips on each kick, the classic dance "pump"
  private mix!: GainNode; // all instruments together
  private grit!: GainNode; // the overdriven speaker for the bass
  private wide!: GainNode; // makes one voice sound like a few, left and right
  private room!: GainNode;
  private echo!: GainNode;
  private echoTimes!: AudioParam[];
  private amp!: GainNode; // the guitar amp: loud notes in here turn rough
  private sides!: AudioNode[]; // a little to the left, a little to the right
  private step = 0.12; // length of a sixteenth note
  private lfos: OscillatorNode[] = [];
  private chord: { at: number; part: string; into: AudioNode; wires: AudioNode } | null = null; // the latest one
  private root = 40; // the latest bass note, so Smidge Power is always in tune with the song
  private noise: AudioBuffer;
  private hall: AudioBuffer; // the sound of an empty concert hall
  private saws: AudioBuffer[];
  private drumSounds = new Map<string, AudioBuffer>();
  private tape: AudioBufferSourceNode | null = null; // the recording being played
  private track: GainNode | null = null; // its volume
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

    this.saws = SAW_TONES.map((tone) => this.record(bigSaw(tone, ctx.sampleRate)));
    let a = 5;
    const dust = () => { a = (Math.imul(a, 1664525) + 1013904223) | 0; return a / 2147483648; };
    this.hall = this.record([0, 1].map(() => {
      let dull = 0;
      return Float32Array.from({ length: Math.round(ctx.sampleRate * 1.3) }, (_, i) => {
        const t = i / ctx.sampleRate;
        dull += (dust() - dull) * (0.25 + 0.6 * Math.exp(-t * 6)); // walls swallow the bright tones first
        return t < 0.012 ? 0 : dull * Math.exp(-t * 4.6);
      });
    }) as [Float32Array, Float32Array]);
    this.newSong();
    this.warmUp();
  }

  private record([left, right]: [Float32Array, Float32Array]) {
    const buffer = this.ctx.createBuffer(2, left.length, this.ctx.sampleRate);
    buffer.getChannelData(0).set(left);
    buffer.getChannelData(1).set(right);
    return buffer;
  }
  private drum(name: Drum, kit: Kit) {
    const own = name === 'kick' || name === 'snare'; // the other drums are the same in every set
    const key = own ? name + Object.keys(KITS).find((id) => KITS[id as keyof typeof KITS] === kit) : name;
    let sound = this.drumSounds.get(key);
    if (!sound) this.drumSounds.set(key, sound = this.record(makeDrum(name, kit, this.ctx.sampleRate)));
    return sound;
  }
  // Makes all drums one after the other, with pauses, so nothing ever stutters
  private warmUp() {
    const all = [...(['hat', 'clap', 'openhat', 'crash', 'tom', 'impact'] as const).map((name): [Drum, Kit] => [name, KITS.club]),
      ...Object.values(KITS).flatMap((kit): [Drum, Kit][] => [['kick', kit], ['snare', kit]])];
    const next = () => {
      const job = all.shift();
      if (!job) return;
      this.drum(job[0], job[1]);
      setTimeout(next, 30);
    };
    if ('baseLatency' in this.ctx) setTimeout(next, 30); // only for real speakers
  }

  // A real recording, from `offset` seconds into it
  playTrack(buffer: AudioBuffer, at: number, offset: number) {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    this.track = this.ctx.createGain();
    if (offset) { // a preview starts in the middle, so ease in
      this.track.gain.setValueAtTime(0, at);
      this.track.gain.linearRampToValueAtTime(1, at + 0.15);
    }
    source.connect(this.track).connect(this.song); // past the mix: it already is one
    source.start(at, offset);
    this.tape = source;
  }
  // A recording makes its own sound. Only remember its bass note, for the Smidge Power sounds
  follow(e: SongEvent) { if (e.part === 'bass') this.root = e.pitch; }

  // Fades out everything that is ringing and sets up fresh wires.
  newSong(fade = 0.02) {
    const { ctx } = this;
    if (this.song) {
      const old = this.song;
      const { tape } = this;
      old.gain.setTargetAtTime(0, ctx.currentTime, fade);
      tape?.stop(ctx.currentTime + fade * 8);
      const wander = this.lfos;
      this.lfos = [];
      setTimeout(() => { old.disconnect(); for (const o of wander) o.stop(); }, fade * 8000 + 40);
    }
    this.tape = this.track = null;
    const gain = (to: AudioNode, value = 1) => {
      const g = ctx.createGain();
      g.gain.value = value;
      g.connect(to);
      return g;
    };
    this.song = gain(this.out);
    this.song.connect(this.analyser);
    const curve = (shape: (x: number) => number) => {
      const s = ctx.createWaveShaper();
      s.curve = Float32Array.from({ length: 1025 }, (_, i) => shape(i / 512 - 1));
      return s;
    };
    const place = (pan: number, to: AudioNode) => {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(to);
      return p;
    };
    // Everything meets here, gets a little more sparkle and goes out
    const air = ctx.createBiquadFilter();
    air.type = 'highshelf';
    air.frequency.value = 3500;
    air.gain.value = 4;
    air.connect(this.song);
    const rumble = this.filter('highpass', 32); // too low to hear, but it would eat all the loudness
    rumble.connect(air);
    this.mix = gain(rumble);
    this.drums = gain(this.mix, 0.62);
    this.melody = gain(gain(this.mix, 1.45));
    this.pumped = gain(gain(this.mix, 1.5));
    this.sides = [place(-0.7, this.pumped), place(0.7, this.pumped)];

    const speaker = curve((x) => Math.tanh(x * 5 + 0.35) - Math.tanh(0.35)); // not the same up and down, like real speakers
    const thin = this.filter('highpass', 170);
    const honk = this.filter('lowpass', 4200);
    speaker.connect(thin).connect(honk).connect(gain(this.pumped, 0.16));
    this.grit = gain(speaker);

    // Two copies that arrive a moment later and slowly wander
    this.wide = ctx.createGain();
    for (const [pan, late, turn] of [[-0.95, 0.011, 0.31], [0.95, 0.017, 0.43]]) {
      const d = ctx.createDelay(0.1);
      d.delayTime.value = late;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = turn;
      const depth = ctx.createGain();
      depth.gain.value = 0.0016;
      lfo.connect(depth).connect(d.delayTime);
      lfo.start();
      this.lfos.push(lfo);
      this.wide.connect(d).connect(place(pan, this.pumped));
    }

    const hall = ctx.createConvolver();
    hall.buffer = this.hall;
    this.room = gain(hall);
    hall.connect(this.mix);

    // The guitar amp: two speakers that sound a little different, one for each ear
    const rough = curve((x) => Math.tanh(x * 5));
    for (const [pan, tone] of [[-0.75, 4300], [0.75, 5200]]) {
      const box = this.filter('lowpass', tone), body = this.filter('peaking', tone / 2, 0.8);
      body.gain.value = 4;
      rough.connect(box).connect(body).connect(gain(place(pan, this.pumped), 0.15));
    }
    this.amp = gain(rough);

    // The echo jumps from the left ear to the right one
    const [first, second] = [ctx.createDelay(1), ctx.createDelay(1)];
    this.echoTimes = [first.delayTime, second.delayTime];
    for (const time of this.echoTimes) time.value = 0.32;
    const soften = this.filter('lowpass', 4500), clean = this.filter('highpass', 350);
    this.echo = gain(soften);
    soften.connect(clean).connect(first);
    first.connect(second).connect(gain(soften, 0.3));
    first.connect(gain(place(-0.8, this.mix), 0.85));
    second.connect(gain(place(0.8, this.mix), 0.6));
  }

  setTempo(step: number, at: number, style?: StyleId) {
    // Echoes land three sixteenths later, so they stay in rhythm.
    this.step = step;
    for (const time of this.echoTimes) time.setValueAtTime(Math.min(1, step * 3), at);
    if (style) this.mix.gain.setValueAtTime(SOUNDS[style].level, at);
  }

  // Like Fortnite Festival, the melody goes quiet when you miss and returns when you hit.
  setMelody(on: boolean) {
    this.melody.gain.setTargetAtTime(on ? 1 : 0.28, this.ctx.currentTime, on ? 0.01 : 0.05);
    // A recording is one piece, so all of it gets a little quieter
    this.track?.gain.setTargetAtTime(on ? 1 : 0.6, this.ctx.currentTime, on ? 0.02 : 0.05);
  }

  private osc(kind: Exclude<Wave, 'big' | 'cow'>, freq: number, at: number, end: number, detune = 0) {
    const o = this.ctx.createOscillator();
    if (kind === 'pulse' || kind === 'thin') o.setPeriodicWave(this.pulses[kind]);
    else o.type = kind;
    o.frequency.setValueAtTime(freq, at);
    o.detune.value = detune;
    o.start(at);
    o.stop(end);
    return o;
  }

  // One voice of an instrument
  private voice(kind: Wave, freq: number, at: number, end: number, detune = 0): OscillatorNode | AudioBufferSourceNode {
    if (kind !== 'big') return this.osc(kind === 'cow' ? 'square' : kind, freq, at, end, detune);
    const s = this.ctx.createBufferSource();
    let i = 0;
    while (i < SAW_TONES.length - 1 && SAW_TONES[i] * 1.5 < freq) i++;
    s.buffer = this.saws[i];
    s.loop = true;
    s.playbackRate.value = freq / SAW_TONES[i];
    s.detune.value = detune;
    s.start(at, Math.random() * 1.9);
    s.stop(end);
    return s;
  }

  private strikeDrum(name: Drum, kit: Kit, at: number, gain: number, speed = 1, room = 0) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.drum(name, kit);
    s.playbackRate.value = speed;
    g.gain.value = gain;
    s.connect(g).connect(this.drums);
    if (room) this.send(g, room, this.room);
    s.start(at);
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

  // Struck like a bell, but softened a tiny bit so it doesn't click
  private ring(at: number, peak: number, len: number) {
    const g = this.strike(at + 0.004, peak, len);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.004);
    return g;
  }

  play(e: SongEvent, style: StyleId, at: number) {
    const s = SOUNDS[style];
    const { ctx } = this;
    const { kit } = s;
    const human = 1 + (Math.random() - 0.5) * 0.03; // no drummer hits the same spot twice
    switch (e.part) {
      case 'kick': {
        this.strikeDrum('kick', kit, at, 0.88 * e.vel);
        const duck = this.pumped.gain, low = 1 - (1 - s.pump) * Math.min(1, e.vel);
        duck.setValueAtTime(1, at);
        duck.linearRampToValueAtTime(low, at + 0.004); // a tiny slope, so there is no click
        duck.linearRampToValueAtTime(1, at + Math.min(0.2, this.step * 1.9)); // back up before the next kick, even in the fastest songs
        break;
      }
      case 'snare': this.strikeDrum('snare', kit, at, 0.66 * e.vel, human, s.room * 0.5); break;
      case 'clap': this.strikeDrum('clap', kit, at, 0.5 * e.vel, human, s.room * 0.6); break;
      case 'tom': this.strikeDrum('tom', kit, at, 0.6 * e.vel, hz(e.pitch) / TOM_TONE, s.room * 0.4); break;
      case 'hat': this.strikeDrum('hat', kit, at, kit.hat * 1.25 * e.vel, human); break;
      case 'openhat': this.strikeDrum('openhat', kit, at, kit.hat * 1.2 * e.vel, human); break;
      case 'crash': {
        this.strikeDrum('crash', kit, at, 0.42 * e.vel, human);
        if (e.vel >= 1) this.strikeDrum('impact', kit, at, 0.42, 1, s.room * 0.5); // a chorus lands with a boom
        break;
      }
      case 'riser': {
        const f = this.filter('bandpass', 400, 1.4), end = at + e.dur;
        f.frequency.setValueAtTime(400, at);
        f.frequency.exponentialRampToValueAtTime(9000, end);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, at);
        g.gain.exponentialRampToValueAtTime(0.16, at + e.dur * 0.97);
        g.gain.linearRampToValueAtTime(0, end);
        this.hiss(at, end).connect(f).connect(g).connect(this.mix);
        // A siren of saws climbs with it
        const siren = this.voice('big', hz(48 + (this.root % 12)), at, end), quiet = ctx.createGain();
        siren.detune.setValueAtTime(0, at);
        siren.detune.linearRampToValueAtTime(2400, end);
        quiet.gain.value = 0.7;
        siren.connect(quiet).connect(g);
        this.send(g, s.room, this.room);
        break;
      }
      case 'bass': {
        this.root = e.pitch;
        const end = at + e.dur + 0.15;
        const f = this.filter('lowpass', s.bassBright, 3);
        f.frequency.setValueAtTime(s.bassBright * 2.6, at);
        f.frequency.setTargetAtTime(s.bassBright * 0.7, at, 0.07);
        const g = e.fade ? this.ring(at, 0.17 * e.vel, e.dur * 1.4) : this.shape(at, 0.17 * e.vel, e.dur * 0.85, 0.09);
        for (const d of s.growl ? [-16, 16] : [0]) this.voice(s.bass, hz(e.pitch), at, end, d).connect(f);
        const sub = ctx.createGain();
        sub.gain.value = 0.5;
        this.osc('sine', hz(e.pitch), at, end).connect(sub).connect(g);
        f.connect(g).connect(this.pumped);
        this.send(g, s.grit * 1.6, this.grit);
        break;
      }
      case 'pad': {
        const end = at + e.dur + 0.5;
        this.voice(s.pad, hz(e.pitch), at, end).connect(this.together(e, at, () => {
          const f = this.filter('lowpass', s.padBright);
          const g = e.fade ? this.ring(at, s.padGain * e.vel, e.dur * 1.4) : this.shape(at, s.padGain * e.vel, e.dur, 0.4, 0.04);
          f.connect(g).connect(this.pumped);
          return f;
        }));
        break;
      }
      case 'stab': {
        const hold = s.piano ? Math.max(0.3, e.dur) : e.dur * 0.8;
        const end = at + hold + 0.2;
        const f = this.together(e, at, () => {
          const f = this.filter('lowpass', s.stabBright);
          const peak = s.stabGain * e.vel;
          const g = e.fade || s.piano ? this.ring(at, peak, e.fade ? e.dur * 1.4 : hold + 0.2) : this.shape(at, peak, hold, 0.12, 0.003);
          if (!s.amp) { // starts bright and closes: a hammer on a string, or a mouth saying "wow"
            f.frequency.setValueAtTime(s.stabBright, at);
            f.frequency.setTargetAtTime(s.piano ? 2200 : s.stabBright * 0.4, s.piano ? at : at + this.step, 0.12);
          }
          f.connect(g).connect(s.amp ? this.amp : this.pumped);
          if (s.stab !== 'big' && !s.amp) this.send(g, 0.8, this.wide);
          this.send(g, s.room * 0.5, this.room);
          return f;
        });
        if (s.piano) {
          this.voice(s.stab, hz(e.pitch), at, end).connect(f);
          this.osc('pulse', hz(e.pitch), at, at + 0.3, 4).connect(this.strike(at, 0.5, 0.28)).connect(f);
        } else if (s.amp) for (const up of [0, 7, 12]) this.voice(s.stab, hz(e.pitch + up), at, end, up).connect(f); // root, fifth and octave melt together inside the amp
        else this.voice(s.stab, hz(e.pitch), at, end, e.pitch % 2 ? 6 : -6).connect(f);
        break;
      }
      case 'bell': {
        // Two pure tones that don't quite belong together: metal
        const len = Math.max(0.9, e.dur);
        const g = this.strike(at, 0.13 * e.vel, e.fade ? len * 1.4 : len);
        this.osc('sine', hz(e.pitch), at, at + len).connect(g);
        this.osc('sine', hz(e.pitch) * 3.01, at, at + 0.35).connect(this.strike(at, 0.35, 0.3)).connect(g);
        g.connect(this.melody);
        this.send(g, s.echo);
        break;
      }
      case 'counter': {
        const f = this.filter('lowpass', 3000);
        const g = this.shape(at, 0.075 * e.vel, e.dur * 0.9, 0.2, 0.03);
        this.osc('sawtooth', hz(e.pitch), at, at + e.dur + 0.2).connect(f).connect(g).connect(this.pumped);
        this.send(g, 0.9, this.wide);
        this.send(g, s.echo);
        break;
      }
      case 'arp': {
        const f = this.filter('lowpass', s.arpBright);
        const g = this.shape(at, (s.arpGain ?? 0.06) * e.vel, 0.04, s.arpLen, 0.002);
        const end = at + s.arpLen + 0.18;
        this.voice(s.arp, hz(e.pitch), at, end).connect(f);
        if (s.arp === 'cow') this.osc('square', hz(e.pitch) * COW, at, end).connect(f);
        f.connect(g).connect(this.sides[(e.step >> 1) % 2]); // from ear to ear
        this.send(g, s.echo);
        break;
      }
      case 'lead': {
        const cow = s.lead === 'cow';
        const hold = cow ? Math.min(0.12, e.dur * 0.88) : e.dur * 0.88;
        const end = at + hold + 0.3;
        const f = this.filter('lowpass', s.leadBright);
        const g = this.shape(at, s.leadGain * e.vel, hold, cow ? 0.3 : 0.12, s.soft ? 0.012 : 0.002);
        const add = (kind: Wave, freq: number, detune: number, to: AudioNode) => {
          const o = this.voice(kind, freq, at, end, detune);
          if (e.dur > 0.3 && !cow) this.wobble(o, at + 0.18, end);
          o.connect(to);
        };
        for (const d of s.spread) add(s.lead, hz(e.pitch), d, f);
        if (cow) add('square', hz(e.pitch) * COW, 0, f);
        if (s.high) {
          const quiet = ctx.createGain();
          quiet.gain.value = s.high;
          quiet.connect(f);
          add(s.lead, hz(e.pitch + 12), 5, quiet);
        }
        f.connect(g).connect(this.melody);
        this.send(g, s.lead === 'big' ? 0.25 : 0.55, this.wide);
        this.send(g, s.echo);
        this.send(g, s.room, this.room);
        this.sing(e, at, hold, s.voice);
        break;
      }
    }
  }

  // The notes of a chord share their filter and volume, which is a lot less work than one for each
  private together(e: SongEvent, at: number, make: () => AudioNode) {
    const { chord } = this;
    if (chord && chord.at === at && chord.part === e.part && chord.wires === this.song) return chord.into;
    const into = make();
    this.chord = { at, part: e.part, into, wires: this.song };
    return into;
  }

  private send(from: AudioNode, amount: number, to = this.echo) {
    const g = this.ctx.createGain();
    g.gain.value = amount;
    from.connect(g).connect(to);
  }

  private wobble(o: OscillatorNode | AudioBufferSourceNode, at: number, end: number) {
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

  // ---------- Smidge Power: the meter reached 50%, boost begins, boost runs out ----------
  // All three are made of the song's own bass note, its fifth and its octaves, which fit every chord.

  private pan(where: number) {
    const p = this.ctx.createStereoPanner();
    p.pan.value = where;
    p.connect(this.sfx);
    return p;
  }

  // One tiny glass star
  private sparkle(pitch: number, at: number, vel: number, where: number, len = 0.32) {
    const g = this.strike(at, vel, len);
    this.osc('triangle', hz(pitch), at, at + len).connect(g);
    this.osc('sine', hz(pitch) * 2.01, at, at + len * 0.6).connect(this.strike(at, 0.5, len * 0.5)).connect(g);
    g.connect(this.pan(where));
  }

  powerReady() { // two of the stars: "psst, press me"
    const at = this.ctx.currentTime, root = 48 + (this.root % 12);
    this.sparkle(root + 31, at, 0.42, -0.3, 0.6);
    this.sparkle(root + 36, at + 0.1, 0.45, 0.3, 0.75);
  }

  powerStart() { // zap, charge, BOOM, and stars flying up
    const at = this.ctx.currentTime, root = 48 + (this.root % 12);
    const hit = at + 0.19;

    // The zap answers your finger at once
    const zap = this.osc('square', 2600, at, at + 0.06);
    zap.frequency.exponentialRampToValueAtTime(500, at + 0.05);
    zap.connect(this.strike(at, 0.42, 0.055)).connect(this.sfx);

    // The charge: a buzz and a rush of air, both racing upwards
    const open = this.filter('bandpass', 700, 0.8);
    open.frequency.setValueAtTime(700, at);
    open.frequency.exponentialRampToValueAtTime(7000, hit);
    const grow = this.ctx.createGain();
    grow.gain.setValueAtTime(0.25, at);
    grow.gain.exponentialRampToValueAtTime(0.75, hit - 0.01);
    grow.gain.linearRampToValueAtTime(0, hit + 0.02);
    for (const d of [-15, 15]) {
      const o = this.osc('sawtooth', hz(root), at, hit + 0.04, d);
      o.frequency.exponentialRampToValueAtTime(hz(root + 31), hit);
      o.connect(open);
    }
    this.hiss(at, hit + 0.04).connect(open);
    open.connect(grow).connect(this.sfx);

    // The boom: a giant drum falling into the ground, and dust flying off it
    const boom = this.osc('sine', 210, hit, hit + 0.82);
    boom.frequency.exponentialRampToValueAtTime(43, hit + 0.32);
    boom.connect(this.strike(hit, 0.6, 0.8)).connect(this.sfx);
    this.hiss(hit, hit + 0.12).connect(this.filter('bandpass', 1300, 0.6)).connect(this.strike(hit, 0.8, 0.11)).connect(this.sfx);
    this.hiss(hit, hit + 1).connect(this.filter('highpass', 5200)).connect(this.strike(hit, 0.32, 0.95)).connect(this.sfx);

    // The chord: wide open, bright first and then closing
    [[0, -0.7], [7, 0.7], [12, -0.5], [19, 0.5], [24, 0]].forEach(([up, where], i) => {
      const f = this.filter('lowpass', 7500);
      f.frequency.setValueAtTime(7500, hit);
      f.frequency.exponentialRampToValueAtTime(2200, hit + 0.9);
      for (const d of [-9, 9]) this.osc('sawtooth', hz(root + 12 + up), hit, hit + 1.1, d + i).connect(f);
      f.connect(this.strike(hit, 0.2, 1.05)).connect(this.pan(where));
    });

    // The stars: faster and faster, from side to side
    [24, 31, 36, 43, 48, 55, 60].forEach((up, i) => this.sparkle(root + up, hit + 0.1 + i * 0.075 - i * i * 0.0025, 0.62 - i * 0.02, i % 2 ? 0.6 : -0.6, 0.5 + i * 0.04));
  }

  powerEnd() { // the stars come back down and the air goes out
    const at = this.ctx.currentTime, root = 48 + (this.root % 12);
    [36, 31, 24].forEach((up, i) => this.sparkle(root + up, at + i * 0.09, 0.32 - i * 0.04, i % 2 ? 0.3 : -0.3, 0.45));
    const f = this.filter('bandpass', 2600, 0.9);
    f.frequency.setValueAtTime(2600, at);
    f.frequency.exponentialRampToValueAtTime(250, at + 0.42);
    this.hiss(at, at + 0.5).connect(f).connect(this.shape(at, 0.4, 0.18, 0.24, 0.02)).connect(this.sfx);
  }

  // Two drumsticks against each other, before the song begins. Part of the song, so it stops when you leave
  stick(at: number, strong: boolean) {
    for (const [tone, loud] of [[strong ? 2350 : 1980, 0.5], [strong ? 3700 : 3120, 0.22]]) this.osc('pulse', tone, at, at + 0.06).connect(this.strike(at, loud, 0.045)).connect(this.drums);
  }

  click(up = true) {
    const at = this.ctx.currentTime;
    this.osc('pulse', up ? 880 : 520, at, at + 0.1).connect(this.shape(at, 0.06, 0.02, 0.05)).connect(this.sfx);
  }
}
