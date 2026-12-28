// Racing your own best score. Your best run isn't recorded note by note, only its final score. So this works
// out how a run without a slip earns its points, and asks how far your best would be after the same notes.
import type { Note } from './chart';
import { HOLD_POINTS, multiplierAt, POINTS } from './judge';

// Points after 0, 1, 2 ... notes when every press is perfect and Smidge Power is never used
export function perfectRun(notes: Note[]): number[] {
  const order = [...notes].sort((a, b) => a.time - b.time);
  const holds = order.map((n, i) => ({ end: n.time + n.dur, points: Math.floor(n.dur * 10 + 1e-6) * (HOLD_POINTS / 10) * multiplierAt(i + 1) })).filter((h) => h.points).sort((a, b) => a.end - b.end);
  const after = [0];
  let sum = 0, held = 0;
  order.forEach((n, i) => {
    while (holds[held]?.end <= n.time) sum += holds[held++].points; // a long note counts when it is over
    after.push(sum += POINTS.perfect * multiplierAt(i + 1));
  });
  while (holds[held]) after[after.length - 1] += holds[held++].points;
  return after;
}

// Answers where your best run would be after so many notes
export function paceOf(notes: Note[], best: number): (judged: number) => number {
  const after = perfectRun(notes), total = after[after.length - 1];
  return (judged) => (total ? (best * after[Math.min(judged, after.length - 1)]) / total : 0);
}
