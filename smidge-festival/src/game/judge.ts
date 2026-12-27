// The referee: decides Perfect, Great, Good or Miss and keeps score. No graphics in here.
import type { Note } from './chart';
import type { Rules } from './difficulty';

export type Judgment = 'perfect' | 'great' | 'good' | 'miss';
export const POINTS: Record<Judgment, number> = { perfect: 100, great: 75, good: 50, miss: 0 };
const WORTH: Record<Judgment, number> = { perfect: 1, great: 0.75, good: 0.5, miss: 0 };
const HOLD_POINTS = 120; // per second, before the multiplier

export interface LiveNote extends Note {
  state: 'waiting' | 'holding' | 'done' | 'missed' | 'dropped';
  paid: number; // hold time already turned into points
}

export type GameEvent =
  | { type: 'hit'; note: LiveNote; judgment: Exclude<Judgment, 'miss'>; early: number }
  | { type: 'miss'; note: LiveNote | null; lane: number }
  | { type: 'holdEnd'; note: LiveNote; full: boolean };

export class Judge {
  score = 0;
  combo = 0;
  bestCombo = 0;
  counts: Record<Judgment, number> = { perfect: 0, great: 0, good: 0, miss: 0 };
  notes: LiveNote[] = []; // in time order, trimmed as they pass
  private offBy = 0; // total of (press time - note time), to suggest a timing offset
  private holding: (LiveNote | null)[] = [null, null, null, null];

  constructor(readonly rules: Rules, private emit: (e: GameEvent) => void = () => {}) {}

  add(notes: Note[]) {
    for (const n of notes) this.notes.push({ ...n, state: 'waiting', paid: 0 });
  }

  get multiplier() { return Math.min(4, 1 + Math.floor(this.combo / 10)); }
  get judged() { return this.counts.perfect + this.counts.great + this.counts.good + this.counts.miss; }
  get accuracy() {
    if (!this.judged) return 1;
    let sum = 0;
    for (const j of Object.keys(WORTH) as Judgment[]) sum += WORTH[j] * this.counts[j];
    return sum / this.judged;
  }
  // Positive means you tend to press late.
  get averageOffset() {
    const hits = this.judged - this.counts.miss;
    return hits ? this.offBy / hits : 0;
  }
  isHolding(lane: number) { return this.holding[lane] !== null; }

  press(lane: number, time: number) {
    const { perfect, great, good } = this.rules.windows;
    this.expire(time);
    const note = this.notes.find((n) => n.lane === lane && n.state === 'waiting');
    const off = note ? time - note.time : -Infinity;
    if (!note || Math.abs(off) > good + 1e-6) {
      if (this.rules.strict && this.judged) {
        this.combo = 0;
        this.emit({ type: 'miss', note: null, lane });
      }
      return;
    }
    const size = Math.abs(off) - 1e-6;
    const judgment = size <= perfect ? 'perfect' : size <= great ? 'great' : 'good';
    this.counts[judgment]++;
    this.offBy += off;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.score += POINTS[judgment] * this.multiplier;
    note.state = note.dur ? 'holding' : 'done';
    if (note.dur) this.holding[lane] = note;
    this.emit({ type: 'hit', note, judgment, early: -off });
  }

  release(lane: number, time: number) {
    const note = this.holding[lane];
    if (!note) return;
    this.pay(note, time);
    const full = time >= note.time + note.dur - 0.12; // letting go a tiny bit early is fine
    note.state = full ? 'done' : 'dropped';
    this.holding[lane] = null;
    this.emit({ type: 'holdEnd', note, full });
  }

  update(time: number) {
    this.expire(time);
    for (const note of this.holding) {
      if (!note) continue;
      this.pay(note, time);
      if (time >= note.time + note.dur) {
        note.state = 'done';
        this.holding[note.lane] = null;
        this.emit({ type: 'holdEnd', note, full: true });
      }
    }
    let old = 0;
    while (old < this.notes.length && this.notes[old].time + this.notes[old].dur < time - 1 && this.notes[old].state !== 'waiting') old++;
    if (old) this.notes.splice(0, old);
  }

  private expire(time: number) {
    for (const n of this.notes) {
      if (n.time > time - this.rules.windows.good - 1e-6) break;
      if (n.state !== 'waiting') continue;
      n.state = 'missed';
      this.counts.miss++;
      this.combo = 0;
      this.emit({ type: 'miss', note: n, lane: n.lane });
    }
  }

  private pay(note: LiveNote, time: number) {
    const held = Math.max(0, Math.min(note.dur, time - note.time));
    const steps = Math.floor(held * 10) - Math.floor(note.paid * 10); // ten small payments a second
    if (steps > 0) {
      this.score += (steps * HOLD_POINTS * this.multiplier) / 10;
      note.paid = held;
    }
  }
}
