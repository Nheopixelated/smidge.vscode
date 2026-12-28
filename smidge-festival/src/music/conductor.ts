// The one shared clock. Music, notes, Smidge, lights and camera all ask songTime().
// Nothing adds up frame times, so nothing can slowly drift apart.
import type { Plan, Section } from './song';
import { openSong, type SongSource } from './source';
import { Band } from './synth';

const LOOK_AHEAD = 0.25; // seconds of sound handed to the speakers in advance
const WRITE_AHEAD = 14; // seconds of song written in advance

export interface Beat { beat: number; phase: number; section: Section }

// How long sound takes to leave the speakers, in seconds
export const latencyOf = ({ outputLatency: out, baseLatency }: AudioContext) => Math.min(0.3, (Number.isFinite(out) && out > 0 ? out : 0) || baseLatency || 0);

export class Conductor {
  readonly ctx: AudioContext;
  readonly band: Band;
  song!: SongSource;
  running = false;
  private recorded = false; // a real recording plays, so the events only guide the notes and Smidge
  private origin = 0; // the audio clock's time when the music's time was 0
  private nextSection = 0;
  private nextEvent = 0;
  private samples: [number, number][] = [];
  private last = -Infinity;
  private frozen: number | null = null;
  private current = 0; // section being heard now
  private turn = 0; // counts start, pause and resume, so an old request can't undo a newer one

  constructor() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.band = new Band(this.ctx);
    setInterval(() => this.pump(), 25);
  }

  // leadIn = quiet seconds before the music. from = where in the song to begin, for previews
  // track = the sound of a recording. fade = how gently the music before it leaves
  start(seed: number, leadIn: number, plan: Plan = {}, from = 0, track: AudioBuffer | null = null, fade = 0.02) {
    this.song = openSong(seed, plan);
    this.band.newSong(fade);
    this.band.setMelody(true);
    this.recorded = Boolean(track);
    if (track) this.band.playTrack(track, this.ctx.currentTime + leadIn, from);
    this.nextSection = this.nextEvent = this.current = 0;
    this.origin = this.ctx.currentTime + leadIn - from;
    this.last = -Infinity;
    this.samples = [];
    this.frozen = null;
    this.running = true;
    this.turn++;
    void this.ctx.resume();
  }

  // One beat at the start of the song, in seconds
  get firstBeat() { return this.song.section(0).step * 4; }
  // A drummer counts you in: four sticks in the speed of the song
  countIn() { for (let k = 4; k > 0; k--) this.band.stick(this.origin - k * this.firstBeat, k === 4); }

  // Freezing the audio clock freezes everything that reads it.
  pause() {
    this.turn++;
    if (this.frozen === null) this.frozen = this.songTime();
    void this.ctx.suspend();
  }

  // Answers false when something newer happened while the sound was waking up
  async resume(): Promise<boolean> {
    const mine = ++this.turn;
    await this.ctx.resume();
    if (mine !== this.turn) return false;
    this.samples = [];
    this.last = this.frozen ?? -Infinity;
    this.frozen = null;
    return true;
  }

  get paused() { return this.frozen !== null; }

  get latency() { return latencyOf(this.ctx); }

  // The audio clock moves in small jumps. Comparing it with the computer's smooth clock and
  // keeping the furthest-ahead reading from the last moments irons the jumps out.
  private offset(): number {
    const now = performance.now() / 1000;
    if (this.ctx.state === 'running') {
      this.samples.push([now, this.ctx.currentTime - now]);
      while (this.samples.length > 1 && this.samples[0][0] < now - 0.6) this.samples.shift();
    }
    let best = -Infinity;
    for (const s of this.samples) if (s[1] > best) best = s[1];
    return best === -Infinity ? this.ctx.currentTime - now : best;
  }

  // What you are hearing right now, in seconds since the music began
  songTime(): number {
    if (this.frozen !== null) return this.frozen;
    const smooth = performance.now() / 1000 + this.offset();
    // If the sound stalls (computer waking up, headphones plugged in), the notes wait for it.
    const t = Math.min(smooth, this.ctx.currentTime + 0.1) - this.origin - this.latency;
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
      if (section.start > until) break; // without this, the empty parts after a song would go on forever
      if (this.nextEvent === 0 && section.start <= until) this.band.setTempo(section.step, Math.max(now, this.origin + section.start), section.style);
      while (this.nextEvent < section.events.length && section.events[this.nextEvent].time <= until) {
        const e = section.events[this.nextEvent++];
        const at = this.origin + e.time;
        // If the browser froze for a moment, skip what is already in the past.
        if (this.recorded) this.band.follow(e);
        else if (at > now - 0.03) this.band.play(e, section.style, Math.max(now, at));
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
