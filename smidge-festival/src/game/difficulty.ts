export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'expert'];

export interface Rules {
  name: string;
  blurb: string;
  color: string;
  windows: { perfect: number; great: number; good: number }; // seconds early or late
  charge: number; // how fast Smidge Power fills. Busier levels fill slower per note
  strayCost: number; // how much many stray presses lower the accuracy. Expert has so many notes that hammering would hit too much
}

export const RULES: Record<Difficulty, Rules> = {
  easy: { name: 'Easy', blurb: 'Main beats, slow and friendly', color: '#5cf2a5', windows: { perfect: 0.07, great: 0.12, good: 0.17 }, charge: 1, strayCost: 0.5 },
  normal: { name: 'Normal', blurb: 'More notes and simple combos', color: '#4fd8ff', windows: { perfect: 0.055, great: 0.1, good: 0.145 }, charge: 0.6, strayCost: 0.5 },
  hard: { name: 'Hard', blurb: 'Melody, doubles and long holds', color: '#ffb84f', windows: { perfect: 0.045, great: 0.08, good: 0.12 }, charge: 0.35, strayCost: 0.5 },
  expert: { name: 'Expert', blurb: 'Fast streams and tricky patterns', color: '#ff5fa2', windows: { perfect: 0.032, great: 0.06, good: 0.09 }, charge: 0.24, strayCost: 0.8 }
};
