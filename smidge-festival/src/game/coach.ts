// Smidge teaches you during your very first song: one short tip at the moment you need it, and never again
// once you have shown that you can do it. No graphics in here.
import type { Judge, LiveNote } from './judge';

export type Lesson = 'tap' | 'hold' | 'double' | 'power' | 'wait';
export interface Tip { lesson: Lesson; lanes: number[] } // the lanes whose keys the tip is about

const SOON = 2.2; // seconds before a note that the tip about it appears
const TAPS = 3; // notes to hit before you know how
const TRIES = 4; // then it stops nagging, learned or not
const STAY = 1.4; // seconds a tip stays at least, so it can be read

export class Coach {
  private open = new Set<Lesson>(['tap', 'hold', 'double', 'power', 'wait']);
  private tried = new Map<Lesson, Set<number>>(); // the notes each tip was about
  private pair: LiveNote[] = [];
  private shown: Tip | null = null;
  private since = 0;
  private from: Partial<Record<Lesson, number>> = {}; // when a tip first appeared

  look(time: number, judge: Judge, powerReady: boolean): Tip | null {
    const tip = this.pick(time, judge, powerReady);
    const same = tip?.lesson === this.shown?.lesson;
    if (!same && this.shown && time >= this.since && time < this.since + STAY) return this.shown;
    if (!same) this.since = time;
    if (tip) this.from[tip.lesson] ??= time;
    return (this.shown = tip);
  }

  private pick(time: number, judge: Judge, powerReady: boolean): Tip | null {
    const near = judge.notes.filter((n) => n.time < time + SOON);
    if (this.open.has('tap')) {
      if (judge.judged - judge.counts.miss < TAPS) {
        const next = judge.notes.find((n) => n.state === 'waiting');
        return next ? { lesson: 'tap', lanes: [next.lane] } : null;
      }
      this.open.delete('tap');
    }
    if (this.open.has('hold')) {
      if (near.some((n) => n.dur && n.state === 'done')) this.open.delete('hold');
      else {
        const long = near.find((n) => n.dur && (n.state === 'holding' || n.state === 'waiting'));
        if (long && this.again('hold', long)) return { lesson: 'hold', lanes: [long.lane] };
      }
    }
    if (this.open.has('double')) {
      if (this.pair.length && this.pair.every((n) => n.state === 'done' || n.state === 'holding')) this.open.delete('double');
      else {
        const waiting = near.filter((n) => n.state === 'waiting');
        const i = waiting.findIndex((n, k) => k > 0 && Math.abs(n.time - waiting[k - 1].time) < 1e-3);
        if (i > 0 && this.again('double', waiting[i])) { this.pair = [waiting[i - 1], waiting[i]]; return { lesson: 'double', lanes: this.pair.map((n) => n.lane).sort() }; }
      }
    }
    if (this.open.has('power')) {
      if (judge.boosts) this.open.delete('power');
      else if (powerReady && time < (this.from.power ?? time) + 12) return { lesson: 'power', lanes: [] };
    }
    if (this.open.has('wait') && judge.strays >= 4) {
      if (time < (this.from.wait ?? time) + 4) return { lesson: 'wait', lanes: [] };
      this.open.delete('wait');
    }
    return null;
  }

  private again(lesson: Lesson, note: LiveNote) {
    const notes = this.tried.get(lesson) ?? new Set();
    this.tried.set(lesson, notes.add(note.id));
    if (notes.size <= TRIES) return true;
    this.open.delete(lesson);
    return false;
  }
}
