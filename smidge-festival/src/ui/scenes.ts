// The pictures on the boxes of the menus, drawn with the same pencil as the covers.
import { Pencil } from './covers';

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
  // A road that runs into the sun, for ever
  endless: [128, 32, (p) => {
    p.sky('#241552', '#5a2a86', '#b0468c', '#ff8a6a'); p.dots('#fff', 22, 9, 0, 12); p.o('#ffd98a', 88, 15, 11); [12, 15, 18].forEach((y, i) => p.r('#e8648a', 76, y, 25, 1 + (i > 1 ? 1 : 0))); p.v('#3a1f66', 20, 11, 9, 1.8); p.v('#4a2878', 48, 13, 7, 2.2); p.v('#3a1f66', 120, 12, 8, 1.8);
    p.r('#1c1038', 0, 19, 128, 13); [19, 21, 24, 28].forEach((y) => p.r('#7a3aa8', 0, y, 128, 1)); for (let y = 19; y < 32; y++) for (let k = -14; k < 9; k++) p.r('#5a2a86', Math.round(88 + k * (5 + (y - 19) * 1.1)), y, 1); for (let y = 19; y < 32; y++) { const half = (y - 17) * 1.5; p.r('#0d0818', Math.round(88 - half), y, Math.round(half * 2), 1); p.r('#ffc95c', Math.round(88 - half), y, 1); p.r('#ffc95c', Math.round(88 + half), y, 1); } [20, 23, 27].forEach((y, i) => p.r('#fff0d2', 88, y, 1, 1 + i)); }]
};
function smidge(p: Pencil, cx: number, y: number, hat: string, body = '#e0733f') {
  p.r(body, cx - 6, y, 13, 9); p.r('#ffffff44', cx - 6, y, 13, 1); p.r('#00000033', cx + 5, y, 2, 9); p.r(body, cx - 8, y + 4, 2, 2); p.r(body, cx + 7, y + 3, 2, 2); p.r('#00000055', cx - 4, y + 9, 3, 2); p.r('#00000055', cx + 2, y + 9, 3, 2);
  p.r('#1d1330', cx - 3, y + 3, 1, 2); p.r('#1d1330', cx + 2, y + 3, 1, 2); p.r('#1d1330', cx - 1, y + 6, 2, 1); p.r('#ff8fb0', cx - 5, y + 5, 1); p.r('#ff8fb0', cx + 4, y + 5, 1); p.r(hat, cx - 7, y - 2, 15, 2); p.r(hat, cx - 3, y - 6, 7, 4); p.r('#ffc95c', cx - 3, y - 3, 7, 1);
}
export function drawScene(c: CanvasRenderingContext2D, id: string) { const [w, h, draw] = SCENES[id]; draw(new Pencil(c, w, h)); }
