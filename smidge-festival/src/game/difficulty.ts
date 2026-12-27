export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'expert'];

export interface Rules {
  name: string;
  blurb: string;
  color: string;
  windows: { perfect: number; great: number; good: number }; // seconds early or late
  strict: boolean; // pressing with no note nearby breaks the combo
  charge: number; // how fast Smidge Power fills. Busier levels fill slower per note
}

export const RULES: Record<Difficulty, Rules> = {
  easy: { name: 'Easy', blurb: 'Main beats, slow and friendly', color: '#5cf2a5', windows: { perfect: 0.07, great: 0.12, good: 0.17 }, strict: false, charge: 1 },
  normal: { name: 'Normal', blurb: 'More notes and simple combos', color: '#4fd8ff', windows: { perfect: 0.055, great: 0.1, good: 0.145 }, strict: false, charge: 0.6 },
  hard: { name: 'Hard', blurb: 'Melody, doubles and long holds', color: '#ffb84f', windows: { perfect: 0.045, great: 0.08, good: 0.12 }, strict: true, charge: 0.35 },
  expert: { name: 'Expert', blurb: 'Fast streams and tricky patterns', color: '#ff5fa2', windows: { perfect: 0.032, great: 0.06, good: 0.09 }, strict: true, charge: 0.25 }
};
