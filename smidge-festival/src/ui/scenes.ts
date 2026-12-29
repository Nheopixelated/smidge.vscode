// The pictures on the boxes of the menus, drawn with the same pencil as the covers.
import { Pencil } from './covers';
import { FONT } from './PixelText';

// Four lanes seen from above, with the pads at the bottom. lit: the pads that are pressed
const LANES = ['#ff4fd8', '#ffc95c', '#9dff5c', '#4fe3ff'];
const laneAt = (lane: number) => 10 + lane * 9 + (lane > 1 ? 1 : 0);
// The sign on the drums of a lane: star, crossed sticks, moon, wave
const SIGNS = ['.##./####', '#..#/.##.', '.##./##..', '##../..##'];
const sign = (p: Pencil, color: string, lane: number, x: number, y: number) => p.s(color, x, y, SIGNS[lane]);
function lanes(p: Pencil, lit: number[] = []) {
  p.r('#3a2a4c', 0, 0, 56, 30); for (let i = 0; i < 9; i++) p.r('#4a3760', (i * 19) % 50, i * 3 + 1, 5, 1); p.r('#1f1828', 9, 0, 38, 30); for (let i = 0; i < 8; i++) p.r('#2a2134', 10 + ((i * 13) % 30), i * 4, 7, 1);
  for (const x of [6, 47]) { p.r('#7a6480', x, 0, 3, 30); for (let y = 2; y < 30; y += 6) p.r('#54425c', x, y, 3, 1); } [18, 28, 37].forEach((x) => p.r('#120d18', x, 0, 1, 30));
  LANES.forEach((c, i) => { const x = laneAt(i), on = lit.includes(i); p.r(c, x, 22, 8, 6); p.r('#0a0611' + (on ? '30' : 'a8'), x + 1, 23, 6, 4); sign(p, on ? '#fff0d2' : c + '90', i, x + 2, 24); for (const [a, b] of [[x, 22], [x + 7, 22], [x, 27], [x + 7, 27]]) p.r('#6e4428', a, b, 1); });
}
// A small road that runs to the back, with notes on it: which lane, and how far down
function road(p: Pencil, land: string, edge: string, notes: [number, number][]) {
  const top = 10, side = (y: number) => 3 + (y - top) * 1.05, x = 25;
  p.r(land, 0, top, 64, 14); for (let i = 0; i < 16; i++) p.r('#ffffff18', (i * 23) % 64, top + 1 + ((i * 5) % 13), 3, 1);
  for (let y = top; y < 24; y++) { const h = side(y); p.r('#0d0818', Math.round(x - h), y, Math.round(h * 2), 1); for (let k = 0; k <= 4; k++) p.r(k % 4 ? '#ffffff30' : edge, Math.round(x - h + (k * h) / 2), y, 1); }
  for (const [lane, y] of notes) { const h = side(y); p.r(LANES[lane], Math.round(x - h + (lane * h) / 2) + 1, y, Math.max(1, Math.round(h / 2) - 1), y > 16 ? 2 : 1); }
}
// A little drum: cream rim, colored skin with its sign, and a dark side
const note = (p: Pencil, lane: number, y: number) => { const x = laneAt(lane); p.r('#fff0d2', x, y, 8, 4); p.r(LANES[lane], x + 1, y, 6, 4); p.r('#fff0d2', x + 1, y - 1, 6, 1); sign(p, '#1d1330', lane, x + 2, y + 1); p.r('#0a0611', x + 1, y + 4, 6, 1); p.r(LANES[lane], x + 1, y + 4, 6, 1); p.r('#0a061166', x + 1, y + 4, 6, 1); };
function words(p: Pencil, color: string, text: string, x: number, y: number, size: number) { for (const ch of text) { const rows = FONT[ch].split('/'); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') p.r(color, x + i * size, y + j * size, size); }); x += (rows[0].length + 1) * size; } }

export const SCENES: Record<string, [w: number, h: number, draw: (p: Pencil) => void]> = {
  // The road at night, with Smidge running beside it
  play: [128, 32, (p) => {
    p.sky('#2b1b52', '#472a72', '#7a3f86', '#c0607c'); p.dots('#fff0d2', 26, 7, 0, 14); p.o('#ffe9b0', 62, 9, 6); p.r('#e8c884', 59, 6, 2); p.r('#e8c884', 64, 11, 3, 2);
    for (let i = 0; i < 20; i++) { const x = i * 7 - 2, h = 6 + ((i * 37) % 11), light = (i * 5) % 3; p.r('#24163f', x, 21 - h, 6, h); for (let j = 0; j < h - 3; j += 3) p.r(light === j % 3 ? '#ffc95c' : '#3b2560', x + 1 + ((i + j) % 2) * 2, 23 - h + j, 1); }
    p.r('#1a1030', 0, 21, 128, 11); for (let i = 0; i < 40; i++) p.r('#2c1b4c', (i * 29) % 128, 22 + ((i * 7) % 10), 3, 1);
    for (let y = 13; y < 32; y++) { const half = (y - 9) * 1.45, x = 86 - (y - 13) * 0.15; p.r('#0d0818', Math.round(x - half), y, Math.round(half * 2), 1); for (let k = 0; k <= 4; k++) p.r(k % 4 ? '#5a3a9a' : '#a86aff', Math.round(x - half + (half * k) / 2), y, k % 4 ? 1 : 2, 1); }
    ([[0, 28, '#ff6ec7'], [1, 24, '#ffc95c'], [2, 29, '#8af05c'], [3, 21, '#4fd8ff'], [1, 18, '#ffc95c'], [2, 16, '#8af05c']] as const).forEach(([lane, y, c]) => { const half = (y - 9) * 1.45, x = 86 - (y - 13) * 0.15 - half + (half * lane) / 2, w = Math.max(2, Math.round(half / 2) - 2); p.r(c, Math.round(x) + 2, y, w, y > 24 ? 2 : 1); p.r('#fff', Math.round(x) + 3, y, Math.max(1, w - 2), 1); });
    smidge(p, 112, 15, '#7a35c0'); }],
  // A stall with hats
  shop: [64, 28, (p) => {
    p.sky('#2b1b52', '#3d2566'); p.dots('#fff0d2', 10, 5, 0, 8); p.r('#4d2c29', 6, 8, 2, 20); p.r('#4d2c29', 56, 8, 2, 20); p.r('#5c3a78', 8, 9, 48, 12);
    for (let i = 0; i < 14; i++) { const c = i % 2 ? '#fff0d2' : '#e8485c'; p.r(c, 4 + i * 4, 3, 4, 6); p.r(c, 5 + i * 4, 9, 2, 1); } p.r('#a92f33', 4, 3, 56, 1); p.r('#8a5a38', 4, 20, 56, 8); p.r('#b87c4c', 4, 20, 56, 2); for (let i = 0; i < 7; i++) p.r('#6e4428', 8 + i * 8, 23, 1, 5);
    p.v('#8a4ae0', 17, 11, 7, 0.55); p.r('#8a4ae0', 11, 18, 13, 2); p.r('#ffc95c', 14, 16, 7, 1); p.o('#e8485c', 32, 16, 6, 3); p.r('#fff', 29, 14, 2); p.r('#fff', 34, 15, 2); p.r('#fff0d2', 30, 18, 5, 2); p.r('#ffc95c', 43, 15, 9, 5); [43, 47, 51].forEach((x) => p.r('#ffc95c', x, 12, 1, 3)); p.r('#e8485c', 47, 17, 1); [[2, 12], [60, 12]].forEach(([x, y]) => { p.r('#ff9a4a', x, y, 3, 4); p.r('#ffe08a', x + 1, y + 1, 1, 2); }); }],
  // Three ways to dress up
  customize: [64, 28, (p) => {
    p.sky('#3a1f5c', '#5a2a6e'); for (let x = 0; x < 64; x += 8) p.r('#442468', x, 0, 4, 28); p.r('#7b4a38', 0, 22, 64, 6); p.r('#a0673f', 0, 22, 64, 1);
    smidge(p, 12, 12, '#e8485c', '#5cc8b0'); smidge(p, 32, 13, '#7a35c0'); smidge(p, 52, 12, '#ffc95c', '#ff9ac8'); p.r('#fff0d2', 5, 25, 6, 1); p.r('#ff6ec7', 14, 25, 3, 2); p.r('#5cf2a5', 18, 25, 3, 2); p.r('#4fd8ff', 22, 25, 3, 2); }],
  // The two places to perform
  runner: [64, 30, (p) => {
    p.sky('#2b1b52', '#4a2878', '#8a4a90'); p.dots('#fff0d2', 10, 5, 0, 10); p.o('#ffe9b0', 12, 7, 4); for (let i = 0; i < 11; i++) { const h = 4 + ((i * 37) % 7); p.r('#24163f', i * 6, 15 - h, 5, h); p.r('#ffc95c', i * 6 + 1 + (i % 3), 17 - h, 1); }
    p.r('#1a1030', 0, 15, 64, 15); for (let y = 15; y < 30; y++) { const half = 3 + (y - 15) * 1.15; p.r('#0d0818', Math.round(24 - half), y, Math.round(half * 2), 1); for (let k = 0; k <= 4; k++) p.r(k % 4 ? '#3b2560' : '#a86aff', Math.round(24 - half + (k * half) / 2), y, 1); }
    ([[0, 26, 7], [2, 22, 5], [1, 18, 3], [3, 19, 3]] as const).forEach(([lane, y, w]) => { const half = 3 + (y - 15) * 1.15; p.r(LANES[lane], Math.round(24 - half + (lane * half) / 2) + 1, y, w, 2); }); [13, 17, 21].forEach((y, i) => p.r('#c9b0ff', 41 - i, y + 3, 4, 1)); smidge(p, 53, 17, '#7a35c0'); }],
  singer: [64, 30, (p) => {
    p.r('#2b1540', 0, 0, 64, 30); for (let x = 0; x < 64; x += 6) { p.r('#8e2f4a', x, 0, 4, 20); p.r('#6d2340', x + 4, 0, 2, 20); } p.v('#ffe9a033', 32, 0, 21, 0.75); p.v('#ffe9a033', 32, 0, 21, 0.45); for (let x = 0; x < 64; x += 8) { p.r('#ffc95c', x, 0, 8, 2); p.r('#c9822c', x + 3, 2, 2, 1); }
    p.r('#7b4a38', 0, 20, 64, 4); p.r('#b87c4c', 0, 20, 64, 1); smidge(p, 32, 11, '#7a35c0'); p.r('#0a0611', 42, 12, 1, 8); p.r('#d8c8f0', 41, 10, 3, 3); p.s('#ffc95c', 48, 6, '.##/.#./##.'); p.s('#ff8fb0', 14, 8, '.##/.#./##.');
    p.r('#120b1b', 0, 24, 64, 6); for (let i = 0; i < 10; i++) { p.o(['#3b2560', '#2c1b4c', '#4a2f6e'][i % 3], 3 + i * 6.5, 28, 3); if (i % 3 === 0) p.r(LANES[i % 4], 5 + i * 6, 22, 1, 3); } }],
  // The lessons of How to play
  tap: [56, 30, (p) => { lanes(p, [1]); note(p, 0, 3); note(p, 2, 9); note(p, 3, 1); note(p, 1, 20); p.r('#ffc95c', 17, 17, 1, 2); p.r('#ffc95c', 29, 17, 1, 2); p.r('#ffc95c', 15, 21, 2, 1); p.r('#ffc95c', 30, 21, 2, 1); }],
  hold: [56, 30, (p) => { lanes(p, [2]); const x = laneAt(2); p.r('#9dff5c', x + 1, 4, 6, 18); for (let y = 5; y < 21; y += 2) for (let i = 0; i < 2; i++) p.r('#5fa838', x + 2 + i * 2 + ((y >> 1) % 2), y, 1, 2); p.r('#9dff5c', x, 2, 2, 3); p.r('#9dff5c', x + 6, 2, 2, 3); p.r('#fff0d2', x + 2, 3, 4, 1); note(p, 2, 20); note(p, 0, 6); }],
  double: [56, 30, (p) => { lanes(p, [0, 3]); p.r('#d9b98a', 14, 13, 28, 1); p.r('#fff0d2', 26, 12, 4, 3); p.r('#a8794c', 27, 13, 2, 1); note(p, 0, 11); note(p, 3, 11); p.r('#d9b98a', 22, 4, 12, 1); note(p, 1, 2); note(p, 2, 2); }],
  combo: [56, 30, (p) => { p.sky('#33265a', '#403060'); p.dots('#ffc95c', 14, 11); words(p, '#0a0611', '×4', 13, 6, 4); words(p, '#ffc95c', '×4', 13, 5, 4); for (let i = 0; i < 10; i++) p.r(i < 8 ? '#ffc95c' : '#1d1330', 9 + i * 4, 26, 3, 2); }],
  power: [56, 30, (p) => { p.sky('#5a2478', '#8a2f86'); for (let i = 0; i < 9; i++) p.l('#ff6ec744', 28, 12, i * 7, i % 2 ? 0 : 30); p.v('#ffe9a0', 29, 2, 9, 0.55); p.r('#ffe9a0', 25, 9, 9, 3); p.s('#ffe9a0', 24, 11, '....#####/...#####./..#####../..####.../.####..../.###...../.##....../.#.......'); p.r('#c79c6b', 0, 21, 56, 1); for (let i = 0; i < 10; i++) { const x = 3 + i * 5; p.r('#0a0611', x, 22, 4, 6); p.r(i < 7 ? '#ff6ec7' : '#35264c', x + 1, 22, 2, 5); if (i < 7) p.r('#ffb0e0', x + 1, 23, 1, 2); } }],
  calm: [56, 30, (p) => { lanes(p); note(p, 1, 2); LANES.forEach((_, i) => { const x = 10 + i * 9 + (i > 1 ? 1 : 0); p.r('#e8485c', x, 23, 8, 4); }); p.l('#ff8a7a', 22, 8, 32, 18, 2); p.l('#ff8a7a', 32, 8, 22, 18, 2); }],
  // Little pictures for Good to know
  // Two flags, the gold one in front: you against your best run
  race: [16, 16, (p) => { p.r('#2f7a58', 0, 0, 16); p.r('#1f5a44', 0, 13, 16, 3); p.r('#5cb872', 0, 13, 16, 1); p.r('#cbb8ea', 2, 5, 1, 9); p.r('#cbb8ea', 3, 5, 4, 3); p.r('#8f76bd', 3, 8, 3, 1); p.r('#fff0d2', 8, 2, 1, 12); p.r('#ffc95c', 9, 2, 6, 4); p.r('#c9822c', 9, 6, 5, 1); p.r('#fff0d2', 10, 3, 2, 1); }],
  // A card with stamps
  stamps: [16, 16, (p) => { p.r('#6e4428', 0, 0, 16); p.r('#3f2618', 1, 3, 14, 12); p.r('#fff0d2', 1, 2, 14, 12); for (let x = 1; x < 15; x += 2) p.r('#3f2618', x, 13, 1); for (let i = 0; i < 6; i++) { const x = 1 + (i % 3) * 4, y = 4 + Math.floor(i / 3) * 5; p.r(i < 3 ? '#a92f33' : i === 3 ? '#e0a02e' : '#d9c39b', x + 1, y, 3); if (i < 4) p.r('#fff0d2', x + 2, y + 1, 1); } }],
  heart: [16, 16, (p) => { p.r('#a93a35', 0, 0, 16); p.s('#5a1830', 2, 4, '.###..###./##########/##########/##########/.########./..######../...####.../....##....'); p.s('#ffb0c4', 3, 3, '.###..###./##########/##########/##########/.########./..######../...####.../....##....'); p.r('#fff', 5, 5, 2); }],
  grades: [16, 16, (p) => { p.r('#2a6aa6', 0, 0, 16); p.r('#ff6ec7', 4, 10, 3, 6); p.r('#ff6ec7', 9, 10, 3, 6); p.o('#c9822c', 8, 7, 6); p.o('#ffc95c', 8, 6, 6); p.o('#fff0d2', 8, 6, 4); p.s('#1d1230', 6, 4, '.###/#.../.##./...#/###.'); }],
  levels: [16, 16, (p) => { p.r('#2f7a58', 0, 0, 16); ['#9dff5c', '#4fe3ff', '#ffc95c', '#ff4fd8'].forEach((c, i) => { p.r('#0a0611', 2 + i * 3, 11 - i * 3, 3, 4 + i * 3); p.r(c, 2 + i * 3, 10 - i * 3, 2, 4 + i * 3); }); }],
  smidget: [16, 16, (p) => { p.r('#7a4a1c', 0, 0, 16); p.o('#0a0611', 8, 9, 6); p.o('#c9822c', 8, 8, 6); p.o('#ffc95c', 8, 7, 6); p.o('#ffe9a0', 7, 7, 4); p.s('#8a5418', 6, 5, '.###/#.../.##./...#/###.'); }],
  hat: [16, 16, (p) => { p.r('#5c4688', 0, 0, 16); p.r('#0a0611', 1, 12, 14, 2); p.r('#8a4ae0', 1, 11, 14, 2); p.v('#8a4ae0', 8, 2, 9, 0.5); p.r('#ffc95c', 4, 9, 9, 2); p.r('#fff0d2', 7, 9, 2); }],
  daily: [16, 16, (p) => { p.r('#2a6aa6', 0, 0, 16); p.r('#0a0611', 2, 4, 12, 11); p.r('#fff0d2', 2, 3, 12, 11); p.r('#e8485c', 2, 3, 12, 3); p.r('#fff0d2', 4, 1, 1, 3); p.r('#fff0d2', 11, 1, 1, 3); p.s('#e8485c', 4, 7, '...#.../.#####./..###../.##.##.'); p.r('#a93a35', 2, 5, 12, 1); }],
  forever: [16, 16, (p) => { p.r('#8a2f6a', 0, 0, 16); p.s('#0a0611', 1, 6, '.###...###./#...#.#...#/#....#....#/#...#.#...#/.###...###.'); const eight = '.####..####./##..####..##/##...##...##/##..####..##/.####..####.'; p.s('#4a1a44', 2, 6, eight); p.s('#ffd98a', 2, 5, eight); }],
  fifth: [16, 16, (p) => { p.r('#0d0818', 0, 0, 16); [...LANES, '#ff9a3c'].forEach((c, i) => { p.r(c + '40', 1 + i * 3, 0, 2, 16); p.r(c, 1 + i * 3, i === 4 ? 6 : 12, 2, i === 4 ? 3 : 2); }); p.r('#ff9a3c', 13, 12, 2, 2); p.r('#fff', 13, 6, 2, 1); }],
  // The four difficulties of Endless: the same road, busier and wilder every time
  easy: [64, 24, (p) => { p.sky('#1f5a5c', '#3f9a7c', '#a8dca0'); p.o('#fff6c8', 11, 6, 4); p.r('#ffffff88', 22, 4, 9, 2); p.r('#ffffff88', 24, 3, 5); p.r('#ffffff66', 48, 6, 10, 2); road(p, '#1c4a40', '#7be0a0', [[1, 20], [2, 12]]); smidge(p, 51, 12, '#7a35c0'); }],
  normal: [64, 24, (p) => { p.sky('#1c2f6a', '#2f62a8', '#6cc0e0'); p.dots('#fff', 10, 7); p.o('#fff0d2', 11, 6, 4); p.o('#1f3a78', 13, 5, 3); road(p, '#16284e', '#4fd8ff', [[0, 21], [2, 17], [1, 13], [3, 12]]); smidge(p, 51, 12, '#7a35c0'); p.r('#ffffff66', 38, 16, 4, 1); }],
  hard: [64, 24, (p) => { p.sky('#5a1f4a', '#c0504a', '#ffb45c'); p.o('#ffe9a0', 14, 9, 6); [8, 11].forEach((y) => p.r('#e8785a', 7, y, 15, 1)); road(p, '#4a1c30', '#ffc95c', [[0, 21], [3, 21], [1, 18], [2, 15], [0, 14], [3, 12], [1, 11]]); smidge(p, 51, 11, '#7a35c0'); [13, 16, 19].forEach((y, i) => p.r('#fff0d2aa', 37 - i, y, 6, 1)); }],
  expert: [64, 24, (p) => { p.sky('#1d0a30', '#6a1a5c', '#e0408c'); p.dots('#ff9ad0', 12, 7); p.s('#fff6c8', 6, 0, '...##/..##./.##../.####/...##/..##./.##../.#...'); p.s('#ffc0e0', 56, 0, '##./.##/##./.##/..#'); road(p, '#2a0d30', '#ff6ec7', [[0, 22], [1, 20], [2, 20], [3, 18], [0, 17], [1, 15], [3, 15], [2, 13], [0, 13], [1, 11], [3, 11]]); smidge(p, 51, 10, '#7a35c0');
    [11, 13, 15, 17, 19].forEach((y, i) => p.r('#ffffffbb', 34 + ((i * 3) % 4), y, 8, 1)); p.r('#ffc95c', 45, 21, 3, 2); p.r('#ff8a4a', 42, 22, 3, 1); }],
  // A road that runs into the sun, for ever
  endless: [128, 32, (p) => {
    p.sky('#241552', '#5a2a86', '#b0468c', '#ff8a6a'); p.dots('#fff', 22, 9, 0, 12); p.o('#ffd98a', 88, 15, 11); [12, 15, 18].forEach((y, i) => p.r('#e8648a', 76, y, 25, 1 + (i > 1 ? 1 : 0))); p.v('#3a1f66', 20, 11, 9, 1.8); p.v('#4a2878', 48, 13, 7, 2.2); p.v('#3a1f66', 120, 12, 8, 1.8);
    p.r('#1c1038', 0, 19, 128, 13); [19, 21, 24, 28].forEach((y) => p.r('#7a3aa8', 0, y, 128, 1)); for (let y = 19; y < 32; y++) for (let k = -14; k < 9; k++) p.r('#5a2a86', Math.round(88 + k * (5 + (y - 19) * 1.1)), y, 1); for (let y = 19; y < 32; y++) { const half = (y - 17) * 1.5; p.r('#0d0818', Math.round(88 - half), y, Math.round(half * 2), 1); p.r('#ffc95c', Math.round(88 - half), y, 1); p.r('#ffc95c', Math.round(88 + half), y, 1); } [20, 23, 27].forEach((y, i) => p.r('#fff0d2', 88, y, 1, 1 + i)); }]
};
export { smidge as drawSmidge };
function smidge(p: Pencil, cx: number, y: number, hat: string, body = '#3563d0') {
  p.r(body, cx - 6, y, 13, 9); p.r('#ffffff44', cx - 6, y, 13, 1); p.r('#00000033', cx + 5, y, 2, 9); p.r(body, cx - 8, y + 4, 2, 2); p.r(body, cx + 7, y + 3, 2, 2); p.r('#00000055', cx - 4, y + 9, 3, 2); p.r('#00000055', cx + 2, y + 9, 3, 2);
  p.r('#1d1330', cx - 3, y + 3, 1, 2); p.r('#1d1330', cx + 2, y + 3, 1, 2); p.r('#1d1330', cx - 1, y + 6, 2, 1); p.r('#ff8fb0', cx - 5, y + 5, 1); p.r('#ff8fb0', cx + 4, y + 5, 1); p.r(hat, cx - 7, y - 2, 15, 2); p.r(hat, cx - 3, y - 6, 7, 4); p.r('#ffc95c', cx - 3, y - 3, 7, 1);
}
export function drawScene(c: CanvasRenderingContext2D, id: string) { const [w, h, draw] = SCENES[id]; draw(new Pencil(c, w, h)); }
