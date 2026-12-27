// The one shared clock. Music, notes, Smidge, lights and camera all ask songTime().
// Nothing adds up frame times, so nothing can slowly drift apart.
import { SongWriter, type Section } from './song';
import { Band } from './synth';

const LOOK_AHEAD = 0.25; // seconds of sound handed to the speakers in advance
const WRITE_AHEAD = 14; // seconds of song written in advance

export interface Beat { beat: number; phase: number; section: Section }

export class Conductor {
  readonly ctx: AudioContext;
  readonly band: Band;
  song!: SongWriter;
  running = false;
  private origin = 0; // the audio clock's time when the music's time was 0
  private nextSection = 0;
  private nextEvent = 0;
  private samples: [number, number][] = [];
  private last = -Infinity;
  private frozen: number | null = null;
  private current = 0; // section being heard now

  constructor() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.band = new Band(this.ctx);
    setInterval(() => this.pump(), 25);
  }

  // leadIn = quiet seconds before the first note of music
  start(seed: number, leadIn: number) {
    this.band.newSong();
    this.band.setMelody(true);
    this.song = new SongWriter(seed);
    this.nextSection = this.nextEvent = this.current = 0;
    this.origin = this.ctx.currentTime + leadIn;
    this.last = -Infinity;
    this.frozen = null;
    this.running = true;
    this.song.section(0);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    this.band.newSong();
  }

  // Freezing the audio clock freezes everything that reads it.
  async pause() {
    if (this.frozen === null) this.frozen = this.songTime();
    await this.ctx.suspend();
  }

  async resume() {
    await this.ctx.resume();
    this.samples = [];
    this.last = this.frozen ?? -Infinity;
    this.frozen = null;
  }

  get paused() { return this.frozen !== null; }

  // How long sound takes to leave the speakers
  get latency() {
    const out = this.ctx.outputLatency;
    return Math.min(0.3, (Number.isFinite(out) && out > 0 ? out : 0) || this.ctx.baseLatency || 0);
  }

  // The audio clock moves in small jumps. Comparing it with the computer's smooth clock and
  // keeping the furthest-ahead reading from the last two seconds irons the jumps out.
  private offset(): number {
    const now = performance.now() / 1000;
    if (this.ctx.state === 'running') {
      this.samples.push([now, this.ctx.currentTime - now]);
      while (this.samples.length > 1 && this.samples[0][0] < now - 2) this.samples.shift();
    }
    let best = -Infinity;
    for (const s of this.samples) if (s[1] > best) best = s[1];
    return best === -Infinity ? this.ctx.currentTime - now : best;
  }

  // What you are hearing right now, in seconds since the music began
  songTime(): number {
    if (this.frozen !== null) return this.frozen;
    const t = performance.now() / 1000 + this.offset() - this.origin - this.latency;
    this.last = Math.max(this.last, t); // time never runs backwards
    return this.last;
  }

  // The same clock, for the exact moment a key went down
  songTimeAt(eventTime: number): number {
    if (this.frozen !== null) return this.frozen;
    const ago = Math.min(0.25, Math.max(0, (performance.now() - eventTime) / 1000));
    return this.songTime() - ago;
  }

  sectionAt(time: number): Section {
    while (this.song.section(this.current).end <= time) this.current++;
    return this.song.section(this.current);
  }

  beatAt(time: number): Beat {
    const section = this.sectionAt(Math.max(0, time));
    const beats = (time - section.start) / (section.step * 4);
    return { beat: Math.floor(beats), phase: beats - Math.floor(beats), section };
  }

  // Hands the next bit of music to the speakers, slightly early, with exact times.
  private pump() {
    if (!this.running || this.frozen !== null || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const until = now - this.origin + LOOK_AHEAD;
    for (;;) {
      const section = this.song.section(this.nextSection);
      if (this.nextEvent === 0 && section.start <= until) this.band.setTempo(section.step, Math.max(now, this.origin + section.start));
      while (this.nextEvent < section.events.length && section.events[this.nextEvent].time <= until) {
        const e = section.events[this.nextEvent++];
        const at = this.origin + e.time;
        // If the browser froze for a moment, skip what is already in the past.
        if (at > now - 0.03) this.band.play(e, section.style, Math.max(now, at));
      }
      if (this.nextEvent < section.events.length) break;
      this.nextSection++;
      this.nextEvent = 0;
    }
    let ahead = this.nextSection;
    while (this.song.section(ahead).end < until + WRITE_AHEAD) ahead++;
    this.song.forgetBefore(this.current - 1);
  }
}
