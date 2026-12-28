// Grades for a finished song.
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';
export const LINES: [Grade, number][] = [['S', 0.95], ['A', 0.9], ['B', 0.8], ['C', 0.7]];
export const gradeOf = (accuracy: number): Grade => LINES.find(([, from]) => accuracy >= from)?.[0] ?? 'D';
