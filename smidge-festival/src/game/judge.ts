// The referee: decides Perfect, Great, Good or Miss and keeps score. No graphics in here.
import type { Note } from './chart';
import type { Rules } from './difficulty';

export type Judgment = 'perfect' | 'great' | 'good' | 'miss';
export const POINTS: Record<Judgment, number> = { perfect: 100, great: 75, good: 50, miss: 0 };
const WORTH: Record<Judgment, number> = { perfect: 1, great: 0.75, good: 0.5, miss: 0 };
// Pressing a key with no note near is a stray press. Each one breaks the combo. A few slips don't touch the
// accuracy, but many do, so hammering all the keys can't earn a grade.
const LATE = 0.1; // seconds after a missed note in which a late press is not counted as stray too
export const accuracyOf = (worth: number, judged: number, strays: number, cost = 0.5) =>
  (judged ? worth / (judged + Math.max(0, strays - 5 - judged * 0.2) * cost) : 1);
// Smidge Power
export const POWER = { needs: 0.5, lasts: 15, times: 2 }; // charge to start, seconds for a full meter, points multiplier
const CHARGE: Record<Judgment, number> = { perfect: 0.02, great: 0.015, good: 0.01, miss: 0 }; // each times rules.charge
const HOLD_CHARGE = 0.01; // for a long note held to the end
export const HOLD_POINTS = 120; // per second, before the multiplier
export const multiplierAt = (combo: number) => Math.min(4, 1 + Math.floor(combo / 10));

export interface LiveNote extends Note {
  state: 'waiting' | 'holding' | 'done' | 'missed' | 'dropped';
  paid: number; // hold time already turned into points
}

export type GameEvent =
  | { type: 'hit'; note: LiveNote; judgment: Exclude<Judgment, 'miss'>; early: number; points: number }
  | { type: 'miss'; note: LiveNote | null; lane: number }
  | { type: 'holdEnd'; note: LiveNote; full: boolean }
  | { type: 'ready' } // the meter just reached POWER.needs
  | { type: 'boostStart' }
  | { type: 'boostEnd' };

export class Judge {
  score = 0;
  combo = 0;
  bestCombo = 0;
  counts: Record<Judgment, number> = { perfect: 0, great: 0, good: 0, miss: 0 };
  notes: LiveNote[] = []; // in time order, trimmed as they pass
  strays = 0; // presses with no note near, after the first note
  boosts = 0; // times Smidge Power was used
  boostPoints = 0; // extra points it gave
  private offBy = 0; // total of (press time - note time), to suggest a timing offset
  private holding: (LiveNote | null)[];
  private charge = 0; // while boosting: how full the meter was at the start
  private active = false;
  private boostFrom = 0; // song times. Kept after a boost ends, for a press that arrives a moment late
  private boostUntil = 0;

  constructor(readonly rules: Rules, private emit: (e: GameEvent) => void = () => {}, lanes = 4) {
    this.holding = Array.from({ length: lanes }, () => null);
  }

  add(notes: Note[]) {
    for (const n of notes) this.notes.push({ ...n, state: 'waiting', paid: 0 });
  }

  get multiplier() { return multiplierAt(this.combo); }
  get judged() { return this.counts.perfect + this.counts.great + this.counts.good + this.counts.miss; }
  get accuracy() {
    let sum = 0;
    for (const j of Object.keys(WORTH) as Judgment[]) sum += WORTH[j] * this.counts[j];
    return accuracyOf(sum, this.judged, this.strays, this.rules.strayCost);
  }
  // Positive means you tend to press late.
  get averageOffset() {
    const hits = this.judged - this.counts.miss;
    return hits ? this.offBy / hits : 0;
  }
  get boosting() { return this.active; }
  // 0 to 1, drains smoothly while boosting
  chargeAt(time: number) {
    return this.active ? Math.max(0, Math.min(this.charge, (this.boostUntil - time) / POWER.lasts)) : this.charge;
  }
  // True if the boost really started. Its end is a moment in the song, so a paused song pauses it too.
  activate(time: number): boolean {
    if (this.active || this.charge < POWER.needs) return false;
    this.catchUp(time);
    this.active = true;
    this.boosts++;
    this.boostFrom = time;
    this.boostUntil = time + this.charge * POWER.lasts;
    // The picture can be a few milliseconds ahead of the key press. Top up hold pay from that gap.
    for (const note of this.holding) {
      for (let k = note ? Math.floor(note.paid * 10) : 0; note && k > 0 && note.time + k / 10 >= time; k--) this.addExtra((HOLD_POINTS / 10) * this.multiplier);
    }
    this.emit({ type: 'boostStart' });
    return true;
  }
  isHolding(lane: number) { return this.holding[lane] !== null; }

  press(lane: number, time: number) {
    const { perfect, great, good } = this.rules.windows;
    this.catchUp(time);
    const note = this.notes.find((n) => n.lane === lane && n.state === 'waiting');
    const off = note ? time - note.time : -Infinity;
    if (!note || Math.abs(off) > good + 1e-6) {
      if (this.judged && !this.excused(lane, time)) {
        this.strays++;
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
    const points = this.earn(POINTS[judgment], time);
    note.state = note.dur ? 'holding' : 'done';
    if (note.dur) this.holding[lane] = note;
    this.emit({ type: 'hit', note, judgment, early: -off, points });
    this.fill(CHARGE[judgment], time);
  }

  // A bit too late for a note that was already missed, or taking a long note back up after letting go
  private excused(lane: number, time: number) {
    return this.notes.some((n) => n.lane === lane && ((n.state === 'missed' && time <= n.time + this.rules.windows.good + LATE) || (n.state === 'dropped' && time <= n.time + n.dur)));
  }

  release(lane: number, time: number) {
    this.catchUp(time);
    const note = this.holding[lane];
    if (note) this.endHold(note, time >= note.time + note.dur - 0.12, time); // letting go a tiny bit early is fine
  }

  update(time: number) {
    this.catchUp(time);
    let old = 0;
    while (old < this.notes.length && this.notes[old].time + this.notes[old].dur < time - 1 && this.notes[old].state !== 'waiting') old++;
    if (old) this.notes.splice(0, old);
  }

  // Everything that happened by itself up to now, in song order, so the frame rate never changes the score
  private catchUp(time: number) {
    for (const n of this.notes) {
      if (n.time > time - this.rules.windows.good - 1e-6) break;
      if (n.state !== 'waiting') continue;
      this.payHolds(n.time + this.rules.windows.good); // earned before this miss lowers the multiplier
      n.state = 'missed';
      this.counts.miss++;
      this.combo = 0;
      this.emit({ type: 'miss', note: n, lane: n.lane });
    }
    this.payHolds(time);
    this.endBoost(time);
  }

  private payHolds(time: number) {
    for (const note of this.holding) {
      if (!note) continue;
      this.pay(note, time);
      const end = note.time + note.dur;
      if (time >= end) this.endHold(note, true, end);
    }
  }

  private endHold(note: LiveNote, full: boolean, time: number) {
    note.state = full ? 'done' : 'dropped';
    this.holding[note.lane] = null;
    this.emit({ type: 'holdEnd', note, full });
    if (full) this.fill(HOLD_CHARGE, time);
  }

  private pay(note: LiveNote, time: number) {
    const held = Math.max(0, Math.min(note.dur, time - note.time));
    const before = Math.floor(note.paid * 10), now = Math.floor(held * 10); // ten small payments a second
    for (let k = before + 1; k <= now; k++) this.earn(HOLD_POINTS / 10, note.time + k / 10);
    if (now > before) note.paid = held;
  }

  // ---------- Points and Smidge Power ----------
  private inBoost(time: number) { return time >= this.boostFrom && time < this.boostUntil; }

  // Adds points for something that happened at `time`, and says how many
  private earn(base: number, time: number) {
    const points = base * this.multiplier;
    this.score += points;
    return points + (this.inBoost(time) ? this.addExtra(points) : 0);
  }
  private addExtra(points: number) {
    const extra = points * (POWER.times - 1);
    this.score += extra;
    this.boostPoints += extra;
    return extra;
  }

  private fill(amount: number, time: number) {
    this.endBoost(time);
    if (this.active || this.inBoost(time)) return;
    const before = this.charge;
    // Rounded, because computers add 0.1 + 0.2 as 0.30000000000000004 and would miss exactly 50%
    this.charge = Math.min(1, Math.round((before + amount * this.rules.charge) * 1e6) / 1e6);
    if (before < POWER.needs && this.charge >= POWER.needs) this.emit({ type: 'ready' });
  }

  private endBoost(time: number) {
    if (!this.active || time < this.boostUntil) return;
    this.active = false;
    this.charge = 0;
    this.emit({ type: 'boostEnd' });
  }
}
