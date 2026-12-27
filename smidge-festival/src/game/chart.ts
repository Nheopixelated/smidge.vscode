// Turns the song into notes to play. Every note sits on a sound you can hear.
import { makeRng, mix, type Rng, type Section, type SongEvent } from '../music/song';
import type { Difficulty } from './difficulty';

export interface Note {
  id: number;
  time: number;
  lane: number; // 0 to 3
  dur: number; // 0 for a tap, seconds for a hold
}

interface Recipe {
  gap: number; // shortest time between two notes
  laneGap: number; // shortest time between two notes in the same lane
  double: number; // chance of a double on a strong beat
  holdFrom: number; // melody notes at least this long become holds
  freeHand: boolean; // other notes may arrive while you hold one
  patterns: string[]; // lane shapes for notes that don't follow the melody
}

const RECIPES: Record<Difficulty, Recipe> = {
  easy: { gap: 0.42, laneGap: 0.5, double: 0, holdFrom: 0.62, freeHand: false, patterns: ['0123', '3210', '0011', '1122', '0303'] },
  normal: { gap: 0.2, laneGap: 0.3, double: 0.14, holdFrom: 0.42, freeHand: false, patterns: ['01230123', '02130213', '01012323', '03120312'] },
  hard: { gap: 0.11, laneGap: 0.2, double: 0.34, holdFrom: 0.33, freeHand: true, patterns: ['0213', '01230321', '010232', '031203', '12301'] },
  expert: { gap: 0.075, laneGap: 0.15, double: 0.55, holdFrom: 0.3, freeHand: true, patterns: ['0123', '3210', '01210123', '02130213', '01020103', '03132031', '0202131'] }
};

// How much each sound deserves a note
const weight = (e: SongEvent) =>
  ({ lead: 6, snare: 4, kick: 3, crash: 3, bass: 2, openhat: 1.5, arp: 1, hat: 0.5, pad: 0, riser: 0, clap: 4, tom: 2.5, stab: 2.5, bell: 3, counter: 2 })[e.part] * (0.6 + e.vel * 0.4);

const isTune = (e: SongEvent) => e.part === 'lead' || e.part === 'bell';
const isLively = (s: Section) => s.kind === 'chorus' || s.kind === 'climax';

function wanted(difficulty: Difficulty, e: SongEvent, s: Section): boolean {
  const { part, step } = e;
  const bar = Math.floor(step / 16);
  const drum = part === 'kick' || part === 'snare' || part === 'clap';
  const tune = isTune(e);
  const lively = isLively(s);
  // Slow songs may use more of their sounds, very fast ones fewer, so a level always feels like itself
  const slow = s.step > 0.14, fast = s.step < 0.101;
  switch (difficulty) {
    case 'easy':
      // Beats 1 and 3, plus beat 2 and 4 in choruses
      return step % (lively ? 4 : 8) === 0 && (tune || drum || part === 'arp' || part === 'bass');
    case 'normal':
      if (step % 4 === 0) return tune || drum || part === 'arp' || part === 'stab';
      return step % 2 === 0 && tune && (slow || (lively && !fast ? bar % 4 !== 3 : bar % 2 === 1));
    case 'hard':
      return tune || (drum && e.vel > 0.4) || part === 'tom' || (part === 'stab' && step % 2 === 0) || (part === 'bass' && step % 2 === 0 && (lively || bar % 2 === 1)) || (part === 'arp' && (slow ? step % 2 === 0 : s.kind === 'intro' && step % 4 === 0));
    case 'expert':
      if (tune || drum || part === 'tom' || part === 'stab' || part === 'counter') return true;
      if (part === 'bass') return step % 2 === 0 || lively;
      // Streams in alternate bars, so your fingers get to breathe
      if (part === 'arp') return slow || bar % (fast ? 4 : 2) === 1 || step % 4 === 0;
      return part === 'openhat';
  }
}

interface Slot { step: number; time: number; weight: number; parts: Set<string>; lead?: SongEvent }

export class ChartWriter {
  private id = 0;
  private laneFree = [-9, -9, -9, -9]; // when each lane may be used again
  private lastTime = -9;
  private lastLane = 1;
  private holdEnd = -9;
  private next = 0;

  constructor(readonly difficulty: Difficulty, readonly seed: number) {}

  // Sections must be given in order, because a pattern can carry over into the next one.
  write(s: Section): Note[] {
    if (s.index !== this.next) throw new Error(`Expected section ${this.next}, got ${s.index}`);
    this.next++;
    const r = RECIPES[this.difficulty];
    const rng = makeRng(mix(this.seed, s.index, this.difficulty.length * 31 + this.difficulty.charCodeAt(0)));

    const slots = new Map<number, Slot>();
    for (const e of s.events) {
      if (!wanted(this.difficulty, e, s)) continue;
      const slot = slots.get(e.step) ?? { step: e.step, time: e.time, weight: e.step % 16 === 0 ? 2 : e.step % 4 === 0 ? 1 : 0, parts: new Set() };
      if (!slot.parts.has(e.part)) slot.weight += weight(e); // a chord counts as one sound
      slot.parts.add(e.part);
      if (isTune(e) && (!slot.lead || e.part === 'lead')) slot.lead = e;
      slots.set(e.step, slot);
    }
    const chosen = this.thin([...slots.values()].sort((a, b) => a.step - b.step), r.gap);
    const pitches = [...new Set(chosen.flatMap((x) => (x.lead ? [x.lead.pitch] : [])))].sort((a, b) => a - b);

    const notes: Note[] = [];
    let pattern = '';
    let at = 0;
    chosen.forEach((slot, i) => {
      if (!r.freeHand && slot.time < this.holdEnd + 0.12) return;
      const time = slot.time;
      if (at >= pattern.length) { pattern = this.pickPattern(rng, r); at = 0; }
      let lane: number;
      if (slot.lead) {
        // Higher notes sit further right, so your hands follow the tune
        const rank = pitches.indexOf(slot.lead.pitch) / Math.max(1, pitches.length - 1);
        lane = Math.min(3, Math.floor(rank * 3.99));
      } else lane = Number(pattern[at++]);
      const first = this.freeLane(lane, time, rng);
      if (first < 0) return;

      let dur = 0;
      if (slot.lead && slot.lead.dur >= r.holdFrom) {
        dur = slot.lead.dur * 0.92;
        const after = chosen[i + 1];
        if (after && !r.freeHand) dur = Math.min(dur, after.time - time - 0.15);
        if (dur < 0.25) dur = 0;
      }
      this.put(notes, first, time, dur, r);

      const strong = slot.step % 8 === 0 || (this.difficulty === 'expert' && slot.step % 4 === 0);
      const rare = this.difficulty === 'easy' && isLively(s) && slot.step % 64 === 0; // a treat on Easy
      if (rare || (strong && rng() < r.double * (isLively(s) ? 1.3 : 0.8))) {
        const second = this.freeLane((first + 2) % 4, time, rng, first);
        const holding = this.laneFree.filter((free) => free > time + r.laneGap + 0.01).length;
        if (second >= 0 && holding < 2) this.put(notes, second, time, 0, r);
      }
      this.lastTime = time;
      this.lastLane = first;
    });
    return notes;
  }

  // When two sounds are too close together, the more important one keeps its note.
  private thin(slots: Slot[], gap: number): Slot[] {
    const kept: Slot[] = [];
    for (const slot of slots) {
      if (slot.time - this.lastTime < gap - 0.002) continue;
      const before = kept.at(-1);
      if (before && slot.time - before.time < gap - 0.002) {
        const older = kept.at(-2)?.time ?? this.lastTime;
        if (slot.weight > before.weight && slot.time - older >= gap - 0.002) kept[kept.length - 1] = slot;
      } else kept.push(slot);
    }
    return kept;
  }

  private pickPattern(rng: Rng, r: Recipe): string {
    const p = r.patterns[Math.floor(rng() * r.patterns.length)];
    return rng() < 0.5 ? p : [...p].map((c) => 3 - Number(c)).join(''); // sometimes mirrored
  }

  // The wanted lane, or the nearest one that is free. -1 when your hands are full.
  private freeLane(want: number, time: number, rng: Rng, not = -1): number {
    const free = [0, 1, 2, 3].filter((l) => l !== not && this.laneFree[l] <= time + 0.002);
    if (!free.length) return -1;
    if (free.includes(want)) return want;
    free.sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || (a === this.lastLane ? 1 : b === this.lastLane ? -1 : rng() - 0.5));
    return free[0];
  }

  private put(notes: Note[], lane: number, time: number, dur: number, r: Recipe) {
    notes.push({ id: this.id++, time, lane, dur });
    this.laneFree[lane] = time + dur + r.laneGap;
    if (dur) this.holdEnd = time + dur;
  }
}
