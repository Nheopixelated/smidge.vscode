// The tap test: plays a steady tick, listens to when you press, and says how far off your keyboard,
// headphones and hands are together. It has its own sound, so the song behind the menu can rest meanwhile.
import { latencyOf } from '../music/conductor';

export const GAP = 0.6; // seconds between two ticks
export const COUNT_IN = 4; // ticks to get the feeling, not counted
export const TICKS = 16; // ticks that count
const NEEDS = 10; // presses for an answer
const EARLY = 0.2; // a press this long before a tick still belongs to it. Pressing late is far more common

// How far a press is from the tick it belongs to, in seconds. Positive is late. null = it belongs to no tick that counts
export function offBeat(time: number): number | null {
  const tick = Math.floor((time + EARLY) / GAP);
  return tick < COUNT_IN || tick >= COUNT_IN + TICKS ? null : time - tick * GAP;
}
const middle = (list: number[]) => { const s = [...list].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
// The middle one of all presses, so a few bad ones don't matter. steady: whether they agree with each other
export function measure(presses: number[]): { ms: number; steady: boolean } | null {
  if (presses.length < NEEDS) return null;
  const ms = middle(presses);
  return { ms: Math.round(Math.max(-250, Math.min(250, ms * 1000))), steady: middle(presses.map((x) => Math.abs(x - ms))) < 0.045 };
}

export class TapTest {
  readonly presses: number[] = []; // seconds, late is positive
  private ctx = new AudioContext({ latencyHint: 'interactive' });
  private start = 0;
  private ahead = -Infinity; // the sound's clock minus the computer's, see Conductor

  constructor(volume: number) {
    const out = this.ctx.createGain();
    out.gain.value = 0.15 + volume * 0.35;
    out.connect(this.ctx.destination);
    this.start = this.ctx.currentTime + 0.5;
    for (let i = 0; i < COUNT_IN + TICKS; i++) this.tick(out, this.start + i * GAP, i % 4 === 0);
    void this.ctx.resume();
  }
  private tick(out: GainNode, at: number, strong: boolean) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'square'; o.frequency.value = strong ? 1320 : 880;
    g.gain.setValueAtTime(1, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.06);
    o.connect(g).connect(out); o.start(at); o.stop(at + 0.07);
  }

  // Seconds since the first tick, as you hear it. Ask it on every picture: the audio clock moves in small jumps
  time(event = performance.now()) {
    if (this.ctx.state === 'running') this.ahead = Math.max(this.ahead, this.ctx.currentTime - performance.now() / 1000);
    return event / 1000 + this.ahead - latencyOf(this.ctx) - this.start;
  }
  press(event: number) {
    const off = offBeat(this.time(event));
    if (off !== null) this.presses.push(off);
  }
  get over() { return this.time() > (COUNT_IN + TICKS - 1) * GAP + 0.4; }
  stop() { if (this.ctx.state !== 'closed') void this.ctx.close(); }
}
