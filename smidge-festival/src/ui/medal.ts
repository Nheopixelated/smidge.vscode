// The ribbon you win for a finished song: a pixel rosette of 40 by 50 with the grade on it.
import type { Grade } from '../game/grade';
import { Pencil } from './covers';
import { FONT } from './PixelText';

export const MEDAL = { w: 40, h: 50 };
// Every grade its own cloth: light, main and dark color of the petals, then the two colors of the tails
const CLOTH: Record<Grade, [light: string, main: string, dark: string, tail: string, under: string]> = {
  S: ['#ffe9a0', '#ffc95c', '#c9822c', '#ff6ec7', '#b8398c'], A: ['#ffb59a', '#ee6a4c', '#a93a35', '#ffc95c', '#c9822c'], B: ['#a6e4ff', '#4bacdf', '#2a6aa6', '#ee6a4c', '#a93a35'],
  C: ['#b6f0b0', '#5cb872', '#2f7a58', '#4bacdf', '#2a6aa6'], D: ['#cbb8ea', '#8f76bd', '#5c4688', '#5cb872', '#2f7a58']
};

export function drawMedal(c: CanvasRenderingContext2D, id: string) {
  const grade = id as Grade, [light, main, dark, tail, under] = CLOTH[grade], p = new Pencil(c, MEDAL.w, MEDAL.h);
  c.clearRect(0, 0, MEDAL.w, MEDAL.h);
  // Two tails, each cut like a swallow's
  for (const [x, lean] of [[9, -1], [22, 1]]) for (let y = 28; y < 50; y++) { const at = x + Math.round((lean * (y - 28)) / 7), cut = Math.max(0, y - 45); p.r(tail, at, y, 4 - Math.min(4, cut), 1); p.r(tail, at + 4 + Math.min(4, cut), y, 5 - Math.min(5, cut), 1); if (y < 45) p.r(tail, at, y, 9, 1); p.r(under, lean < 0 ? at + 7 : at, y, 2, 1); }
  // Twelve petals around a cream button
  const petal = (color: string, far: number, r: number, up: number) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.o(color, 19.5 + Math.cos(a) * far, 19 - up + Math.sin(a) * far, r); } };
  petal('#0a0611', 14, 4, -1); petal(dark, 14, 3, -1); petal(main, 14, 3, 0); petal(light, 14, 1, 1);
  p.o(dark, 20, 19, 13); p.o(main, 20, 19, 12); p.o('#fff0d2', 20, 19, 10); p.o('#fffaf0', 19, 18, 8);
  const rows = FONT[grade].split('/'), left = 20 - Math.floor((rows[0].length * 3) / 2) + 1;
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') p.r('#1d1230', left + x * 3, 12 + y * 3, 3); });
}
