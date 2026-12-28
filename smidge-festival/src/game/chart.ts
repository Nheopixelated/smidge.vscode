// Turns the song into notes to play. Every note sits on a sound you can hear.
import { makeRng, mix, type Rng, type Section, type SongEvent } from '../music/song';
import type { Difficulty } from './difficulty';

export interface Note {
  id: number;
  time: number;
  lane: number; // 0 to 3, or 4 for the optional fifth lane
  dur: number; // 0 for a tap, seconds for a hold
}

interface Recipe {
  gap: number; // shortest time between two notes
  laneGap: number; // shortest time between two notes in the same lane
  double: number; // chance of a double on a strong beat
  holdFrom: number; // melody notes at least this long become holds
  quick: number; // notes closer than this tire your fingers
  freeHand: boolean; // other notes may arrive while you hold one
  patterns: string[]; // lane shapes for notes that don't follow the melody
}

const RECIPES: Record<Difficulty, Recipe> = {
  easy: { gap: 0.42, laneGap: 0.5, double: 0, holdFrom: 0.62, quick: 0, freeHand: false, patterns: ['0123', '3210', '0011', '1122', '0303'] },
  normal: { gap: 0.2, laneGap: 0.3, double: 0.14, holdFrom: 0.42, quick: 0, freeHand: false, patterns: ['01230123', '02130213', '01012323', '03120312'] },
  hard: { gap: 0.11, laneGap: 0.2, double: 0.34, holdFrom: 0.33, quick: 0.14, freeHand: true, patterns: ['0213', '01230321', '010232', '031203', '12301'] },
  // Stairs, rolls, trills, a short jack, and shapes that go from hand to hand. Doubles come from CHORDS
  expert: { gap: 0.075, laneGap: 0.15, double: 0, holdFrom: 0.3, quick: 0.16, freeHand: true, patterns: ['0123', '01210123', '02130213', '01020103', '03132031', '0202131', '1212030', '013203', '0231', '2313101', '00213', '0312'] }
};

// With the fifth lane on. Your left hand has lanes 0 and 1, your right hand the other three
const PATTERNS_5: Record<Difficulty, string[]> = {
  easy: ['01234', '43210', '0022', '2244', '0404', '1324'],
  normal: ['01234321', '02413024', '12343212', '04130413', '03142'],
  hard: ['02413', '01234', '0314203', '12430', '041302', '23421'],
  expert: ['01234', '0123432', '02413024', '34230', '0403142', '0212343', '1414203', '024130', '0341', '2324101', '00314', '0413']
};

// Expert gives calm music more doubles, until about this many notes come each second
const CHORDS = { calm: 7, wild: 10.6, least: 0.2, most: 0.46, gap: 0.14, busy: 11 }; // gap: shortest time between two doubles. busy: no double when this many notes came in the last second

// How much each sound deserves a note
const weight = (e: SongEvent) =>
  ({ lead: 6, snare: 4, kick: 3, crash: 3, bass: 2, openhat: 1.5, arp: 1, hat: 0.5, pad: 0, riser: 0, clap: 4, tom: 2.5, stab: 2.5, bell: 3, counter: 2 })[e.part] * (0.6 + e.vel * 0.4);

const isTune = (e: SongEvent) => e.part === 'lead' || e.part === 'bell';
// Fingers get tired in seconds, not in beats, so these work at any speed
const TIRED = 0.5; // every quick note in a row adds to this, and the faster it comes the more it adds
const REST = { lasts: 0.6, gap: 0.135, expert: 0.16 }; // then the notes come slower for a moment
const JACK = { gap: 0.2, most: 3 }; // quick hits in the same lane

const isLively = (s: Section) => s.kind === 'chorus' || s.kind === 'climax';

// heat is only for Expert: 0 in the calmest parts, 1 in the last chorus
function wanted(difficulty: Difficulty, e: SongEvent, s: Section, heat: number): boolean {
  const { part, step } = e;
  const bar = Math.floor(step / 16);
  const drum = part === 'kick' || part === 'snare' || part === 'clap';
  const tune = isTune(e);
  const lively = isLively(s);
  // Slow songs may use more of their sounds, very fast ones fewer, so a level always feels like itself
  const slow = s.step > 0.14, fast = s.step < 0.101, rapid = s.step < 0.09;
  // The last chord of a song gets a note on every level. After it, only silence
  if (s.kind === 'outro') return part !== 'riser' && step === Math.min(...s.events.map((x) => x.step));
  switch (difficulty) {
    case 'easy':
      // Beats 1 and 3, plus beat 2 and 4 in choruses
      return step % (lively ? 4 : 8) === 0 && (tune || drum || part === 'arp' || part === 'bass');
    case 'normal':
      if (step % 4 === 0) return tune || drum || part === 'arp' || part === 'stab';
      return step % 2 === 0 && tune && (slow || (lively && !fast ? bar % 4 !== 3 : bar % 2 === 1));
    case 'hard':
      if (rapid && step % 4 !== 0 && !tune && bar % 2 === 0) return false; // every other bar rests on the beat
      return tune || (drum && e.vel > 0.4) || part === 'tom' || (part === 'stab' && step % 2 === 0) || (part === 'bass' && step % 2 === 0 && (lively || bar % 2 === 1)) || (part === 'arp' && (slow ? step % 2 === 0 : s.kind === 'intro' && step % 4 === 0));
    case 'expert':
      if (part === 'pad' || part === 'riser' || e.vel < 0.25) return false;
      // Very fast songs rest on the beats in some bars, and less often as the song goes on
      if (rapid && !tune && bar % (heat > 0.35 ? 4 : 2) === 0 && step % (lively && part !== 'bass' ? 2 : 4) !== 0) return false;
      if (tune || drum || part === 'tom' || part === 'stab' || part === 'counter' || part === 'crash') return true;
      if (part === 'bass') return step % 2 === 0 || slow || (lively && !rapid);
      // Streams in some bars only, so your fingers get to breathe
      if (part === 'arp') return slow || step % 4 === 0 || (heat > 0.6 ? bar % 4 !== 3 : bar % 2 === 1);
      if (part === 'hat') return slow || (!fast && (step % 2 === 0 || (heat > 0.6 && bar % 4 === 3)));
      return part === 'openhat';
  }
}

interface Slot { step: number; time: number; weight: number; parts: Set<string>; lead?: SongEvent }

export class ChartWriter {
  private id = 0;
  private laneFree: number[]; // when each lane may be used again
  private lastTime = -9;
  private lastLane = 1;
  private holdEnd = -9;
  private hits: number[]; // quick hits in a row, for each lane
  private lastHit: number[];
  private heldUntil: number[];
  private top: number; // the lane furthest right
  private all: number[];
  private tired = 0;
  private restUntil = -9;
  private next = 0;
  // Only for Expert
  private song = -1;
  private choruses = 0; // heard so far in this song
  private lastPitch = 0;
  private lastPattern = '';
  private lastChord = -9;
  private recent: number[] = []; // times of the notes of the last second

  constructor(readonly difficulty: Difficulty, readonly seed: number, readonly lanes = 4) {
    this.top = lanes - 1;
    this.all = Array.from({ length: lanes }, (_, i) => i);
    this.laneFree = this.all.map(() => -9);
    this.lastHit = this.all.map(() => -9);
    this.heldUntil = this.all.map(() => -9);
    this.hits = this.all.map(() => 0);
  }

  // Sections must be given in order, because a pattern can carry over into the next one.
  write(s: Section): Note[] {
    if (s.index !== this.next) throw new Error(`Expected section ${this.next}, got ${s.index}`);
    this.next++;
    const r = RECIPES[this.difficulty];
    const rng = makeRng(mix(this.seed, s.index, this.difficulty.length * 31 + this.difficulty.charCodeAt(0)));

    const expert = this.difficulty === 'expert';
    const heat = expert ? this.warmUp(s) : 0;

    const slots = new Map<number, Slot>();
    for (const e of s.events) {
      if (!wanted(this.difficulty, e, s, heat)) continue;
      const slot = slots.get(e.step) ?? { step: e.step, time: e.time, weight: e.step % 16 === 0 ? 2 : e.step % 4 === 0 ? 1 : 0, parts: new Set() };
      if (!slot.parts.has(e.part)) slot.weight += weight(e); // a chord counts as one sound
      slot.parts.add(e.part);
      if (isTune(e) && (!slot.lead || e.part === 'lead')) slot.lead = e;
      slots.set(e.step, slot);
    }
    const chosen = this.thin([...slots.values()].sort((a, b) => a.step - b.step), r, s.end, TIRED + (expert ? 0.25 + heat * 0.25 : 0));
    const pace = chosen.length / (s.end - s.start);
    const chord = Math.min(CHORDS.most, Math.max(CHORDS.least, (CHORDS.calm + (CHORDS.wild - CHORDS.calm) * heat) / Math.max(pace, 0.1) - 1));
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
        lane = Math.min(this.top, Math.floor(rank * (this.lanes - 0.01)));
        if (expert && lane === this.lastLane) lane = this.moveOn(lane, slot.lead.pitch, time);
        this.lastPitch = slot.lead.pitch;
      } else lane = Number(pattern[at++]);
      const first = this.freeLane(lane, time, rng);
      if (first < 0) return;

      let dur = 0;
      if (slot.lead && slot.lead.dur >= r.holdFrom) {
        dur = slot.lead.dur * 0.92;
        // On Normal, beats in fast songs come so quickly that a hold may take the place of one
        const after = chosen[i + (this.difficulty === 'normal' && s.step < 0.101 ? 2 : 1)];
        if (!r.freeHand) dur = Math.min(dur, (after?.time ?? s.end) - time - 0.15);
        if (dur < 0.25 || (expert && this.heldAt(time) > 1)) dur = 0;
      }
      this.put(notes, first, time, dur, r);
      if (expert) return this.addChord(notes, slot, first, chord, heat, rng, r);

      const strong = slot.step % 8 === 0;
      const rare = this.difficulty === 'easy' && isLively(s) && slot.step % 64 === 0; // a treat on Easy
      const calm = Math.min(1, s.step / 0.09) ** 2; // beats follow each other quickly in very fast songs, so fewer of them are doubles
      if (rare || (strong && rng() < r.double * (isLively(s) ? 1.3 : 0.8) * calm)) {
        const second = this.freeLane((first + 2) % this.lanes, time, rng, first);
        const holding = this.laneFree.filter((free) => free > time + r.laneGap + 0.01).length;
        if (second >= 0 && holding < 2) this.put(notes, second, time, 0, r);
      }
      this.lastTime = time;
      this.lastLane = first;
    });
    return notes;
  }

  // ---------- Only for Expert ----------
  // Every chorus is a bit wilder than the one before, and the parts in between warm up too
  private warmUp(s: Section): number {
    if (s.song !== this.song) { this.song = s.song; this.choruses = 0; }
    if (s.kind === 'climax') return 1;
    if (isLively(s)) return Math.min(0.9, 0.4 + 0.25 * this.choruses++);
    return s.kind === 'verse' || s.kind === 'build' ? Math.min(0.5, 0.2 + 0.1 * this.choruses) : 0.1;
  }

  // The tune would stay in the same lane: go up or down with it. The same tone twice may be a jack, then it's a trill
  private moveOn(lane: number, pitch: number, time: number): number {
    const way = Math.sign(pitch - this.lastPitch);
    if (!way && this.hits[lane] < 2 && time - this.lastTime > JACK.gap * 0.8) return lane;
    const to = lane + (way || (lane < 2 ? 1 : -1));
    return to < 0 ? 1 : to > this.top ? this.top - 1 : to;
  }

  private heldAt = (time: number) => this.heldUntil.filter((end) => end > time + 0.002).length;

  // A second note on beats and accents, and very rarely a third on the biggest ones
  private addChord(notes: Note[], slot: Slot, first: number, chance: number, heat: number, rng: Rng, r: Recipe) {
    const { time, step, parts } = slot;
    const hard = parts.has('snare') || parts.has('clap') || parts.has('kick') || parts.has('crash') || parts.has('stab');
    const accent = step % 4 === 0 ? 1.35 : hard ? 1.1 : slot.lead ? 0.75 : 0.3;
    const held = this.heldAt(time) - (this.heldUntil[first] > time ? 1 : 0);
    if (rng() < chance * accent && time - this.lastChord >= CHORDS.gap - 0.002 && held < 2 && this.recent.length <= CHORDS.busy) {
      // Mostly one note for each hand, sometimes two for one hand
      const [other, fingers] = first < 2 ? [2, this.lanes - 2] : [0, 2];
      const second = this.freeLane(rng() < 0.75 ? other + Math.floor(rng() * fingers) : first === 4 ? 3 : this.lanes > 4 && first > 1 ? first + 1 : first ^ 1, time, rng, first);
      if (second >= 0) {
        this.put(notes, second, time, 0, r);
        this.lastChord = time;
        const big = heat >= 0.65 && step % 16 === 0 && (parts.has('crash') || step % 64 === 0);
        if (big && !this.heldAt(time) && time - this.lastTime > 0.12) {
          const third = this.all.find((l) => l !== first && l !== second && this.canUse(l, time));
          if (third !== undefined) this.put(notes, third, time, 0, r);
        }
      }
    }
    this.lastTime = time;
    this.lastLane = first;
  }

  // When two sounds are too close together, the more important one keeps its note.
  // Nothing sits too close to the end either: the next section begins with a strong beat.
  private thin(slots: Slot[], r: Recipe, end: number, stamina: number): Slot[] {
    const kept: Slot[] = [];
    for (const slot of slots) {
      const gap = slot.time < this.restUntil && !(this.difficulty === 'expert' && slot.step === 0) ? Math.max(r.gap, this.difficulty === 'expert' ? REST.expert : REST.gap) : r.gap;
      if (slot.time - this.lastTime < gap - 0.002 || end - slot.time < r.gap - 0.002) continue;
      const before = kept.at(-1);
      if (before && slot.time - before.time < gap - 0.002) {
        const older = kept.at(-2)?.time ?? this.lastTime;
        if (slot.weight > before.weight && slot.time - older >= gap - 0.002) kept[kept.length - 1] = slot;
      } else {
        const quick = r.quick - (slot.time - (before?.time ?? this.lastTime));
        this.tired = quick > 0 ? this.tired + quick : 0;
        if (this.tired > stamina) this.restUntil = slot.time + REST.lasts;
        kept.push(slot);
      }
    }
    return kept;
  }

  private pickPattern(rng: Rng, r: Recipe): string {
    const patterns = this.lanes > 4 ? PATTERNS_5[this.difficulty] : r.patterns;
    let p = patterns[Math.floor(rng() * patterns.length)];
    while (this.difficulty === 'expert' && p === this.lastPattern) p = patterns[Math.floor(rng() * patterns.length)];
    this.lastPattern = p;
    return rng() < 0.5 ? p : [...p].map((c) => this.top - Number(c)).join(''); // sometimes mirrored
  }

  private canUse(lane: number, time: number) {
    return this.laneFree[lane] <= time + 0.002 && !(this.hits[lane] >= JACK.most && time - this.lastHit[lane] < JACK.gap);
  }

  // The wanted lane, or the nearest one that is free. -1 when your hands are full.
  private freeLane(want: number, time: number, rng: Rng, not = -1): number {
    const free = this.all.filter((l) => l !== not && this.canUse(l, time));
    if (!free.length) return -1;
    if (free.includes(want)) return want;
    free.sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || (a === this.lastLane ? 1 : b === this.lastLane ? -1 : rng() - 0.5));
    return free[0];
  }

  private put(notes: Note[], lane: number, time: number, dur: number, r: Recipe) {
    notes.push({ id: this.id++, time, lane, dur });
    this.laneFree[lane] = time + dur + r.laneGap;
    while (this.recent[0] < time - 1) this.recent.shift();
    this.recent.push(time);
    this.hits[lane] = time - this.lastHit[lane] < JACK.gap ? this.hits[lane] + 1 : 1;
    this.lastHit[lane] = time;
    this.heldUntil[lane] = time + dur;
    if (dur) this.holdEnd = time + dur;
  }
}
