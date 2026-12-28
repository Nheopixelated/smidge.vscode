// Looks back at a song you played: how each part went, early or late, and what you were close to.
import type { SectionKind } from '../music/song';
import type { Difficulty } from './difficulty';
import { LINES } from './grade';
import { POINTS, type Judgment } from './judge';

export interface Part { start: number; end: number; kind: SectionKind; accuracy: number | null; missed: number } // accuracy is null in a part without notes
export interface Timing { early: number; late: number; spread: number } // presses that were not perfect, and how many milliseconds they usually differ
const NAMES: Record<SectionKind, string> = { intro: 'start', verse: 'verse', build: 'build-up', chorus: 'chorus', break: 'calm part', breakdown: 'calm part', climax: 'last chorus', outro: 'end' };
const COUNT = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

export class Review {
  private parts: { start: number; end: number; kind: SectionKind; judged: number; good: number; missed: number }[] = [];
  private early = 0;
  private late = 0;
  private hits = 0;
  private sum = 0;
  private squares = 0;

  add(s: { start: number; end: number; kind: SectionKind }) { this.parts.push({ start: s.start, end: s.end, kind: s.kind, judged: 0, good: 0, missed: 0 }); }
  // One note. early is in seconds, and below 0 for a late press
  note(time: number, judgment: Judgment, early = 0) {
    const part = this.parts.findLast((p) => p.start <= time + 1e-6) ?? this.parts[0];
    if (part) { part.judged++; part.good += POINTS[judgment] / 100; if (judgment === 'miss') part.missed++; }
    if (judgment === 'miss') return;
    if (judgment !== 'perfect') { if (early > 0) this.early++; else this.late++; }
    this.hits++; this.sum += early; this.squares += early * early;
  }
  get list(): Part[] {
    return this.parts.filter((p) => p.kind !== 'outro' || p.judged).map(({ judged, good, ...p }) => ({ ...p, accuracy: judged ? good / judged : null }));
  }
  get timing(): Timing {
    const middle = this.hits ? this.sum / this.hits : 0;
    return { early: this.early, late: this.late, spread: this.hits ? Math.round(Math.sqrt(Math.max(0, this.squares / this.hits - middle * middle)) * 1000) : 0 };
  }
}

// "second chorus", or just "chorus" when there is only one
export function partName(parts: Part[], i: number) {
  const name = NAMES[parts[i].kind];
  const same = parts.filter((p) => NAMES[p.kind] === name);
  return same.length > 1 ? `${COUNT[same.indexOf(parts[i])] ?? 'last'} ${name}` : name;
}
// The part that went worst, when it really stands out
export function hardest(parts: Part[], accuracy: number): number {
  let at = -1;
  parts.forEach((p, i) => { if (p.accuracy !== null && (at < 0 || p.accuracy < parts[at].accuracy!)) at = i; });
  return at >= 0 && parts[at].accuracy! < accuracy - 0.04 ? at : -1;
}

export interface Run { accuracy: number; full: boolean; counts: Record<Judgment, number>; strays: number; score: number; difficulty: Difficulty }
export const allPerfect = (r: { accuracy: number; full: boolean }) => r.full && r.accuracy === 1;
// One thing that was nearly reached, or '' when nothing was close. Best thing first
export function soClose(r: Run, bestBefore: number): string {
  const notes = r.counts.perfect + r.counts.great + r.counts.good + r.counts.miss;
  const count = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
  if (notes < 25 || allPerfect(r)) return '';
  const imperfect = r.counts.great + r.counts.good, slips = r.counts.miss + r.strays;
  if (r.full) return imperfect <= Math.max(5, notes * 0.03) ? `Only ${count(imperfect, 'press was', 'presses were')} not perfect. All Perfect is very close.` : '';
  if (slips <= 3) return `Only ${count(slips, 'slip', 'slips')} away from a full combo.`;
  const next = [...LINES].reverse().find(([, from]) => r.accuracy < from);
  if (next && next[1] - r.accuracy <= 0.03) return `Just ${Math.max(0.1, Math.ceil((next[1] - r.accuracy) * 1000 - 1e-6) / 10)}% more accuracy for grade ${next[0]}.`;
  const short = bestBefore - r.score;
  if (short > 0 && short <= bestBefore * 0.05) return `Only ${short.toLocaleString('en-US')} points short of your best score.`;
  return '';
}
