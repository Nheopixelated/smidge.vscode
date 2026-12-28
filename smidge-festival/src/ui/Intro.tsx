// The start of the game: in a dark arcade blocks fall and fill a box, the name lands on it letter by letter, and everything lights up.
// Everything is drawn into one small canvas that is shown big, so all pixels are equally large.
import { useEffect, useRef, useState } from 'react';
import type { Game } from '../game/Game';
import { END, HIT, LETTERS, playJingle, STEP } from '../music/jingle';
import { calm } from '../comfort';
import { BANDS, SOFT } from './MadeBy';
import { FONT } from './PixelText';

const NAME = 'Nheopix', COLORS = ['#ff6ec7', '#ffc95c', '#5cf2a5', '#4fd8ff', '#c98aff', '#ffc95c', '#ff6ec7'];
const BLOCK = 8, WIDE = 22, HIGH = 11; // the box, in blocks
const LIT = HIT * STEP;
const random = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
const band = (row: number) => (row < 4 ? 0 : row < 6 ? 1 : row < HIGH - 1 ? 2 : 3); // the color of a row of blocks
// All blocks in the order they land: row by row from the bottom, like a puzzle that solves itself
const FILL = Array.from({ length: WIDE * HIGH }, (_, i) => ({ x: i % WIDE, y: Math.floor(i / WIDE), order: -Math.floor(i / WIDE) + random(i) * 1.6 }))
  .filter(({ x, y }) => (x > 0 && x < WIDE - 1) || (y > 0 && y < HIGH - 1)).sort((a, b) => a.order - b.order);


function word(c: CanvasRenderingContext2D, font: Record<string, string>, text: string, x: number, y: number, size: number, color: string | ((i: number) => string | null), drop: (i: number) => number = () => 0) {
  [...text].forEach((ch, i) => {
    const rows = font[ch].split('/'), now = typeof color === 'string' ? color : color(i);
    if (now) for (const [dx, dy, fill] of [[0, Math.max(1, size >> 1), '#1d1330'], [0, 0, now]] as const) {
      c.fillStyle = fill;
      rows.forEach((row, j) => { for (let k = 0; k < row.length; k++) if (row[k] === '#') c.fillRect(x + k * size + dx, y + j * size + dy + drop(i), size, size); });
    }
    x += (rows[0].length + 1) * size;
  });
}
const wordWidth = (font: Record<string, string>, text: string, size: number) => ([...text].reduce((n, ch) => n + font[ch].split('/')[0].length + 1, 0) - 1) * size;

// One arcade machine. Its screen shows a tiny game, or sleeps
function machine(c: CanvasRenderingContext2D, x: number, floor: number, i: number, t: number, on: boolean) {
  const color = COLORS[i % COLORS.length], r = (fill: string, dx: number, dy: number, w: number, h: number) => { c.fillStyle = fill; c.fillRect(x + dx, floor + dy, w, h); };
  r('#0a0611', 0, -66, 32, 68); r('#1d1330', 2, -64, 28, 64); r('#2d2145', 2, -64, 2, 64);
  r(on ? color : '#33265a', 3, -63, 26, 8); r(on ? '#fff0d2' : '#403060', 8, -60, 16, 2);
  r('#0a0611', 4, -52, 24, 20); r(on ? '#14284a' : '#150e24', 6, -50, 20, 16);
  if (on) { const k = Math.floor(t * 10) + i * 3;
    if (i % 3 === 0) { for (let n = 0; n < 5; n++) r(COLORS[(n + i) % 7], 7 + n * 4, -36 - 2 * Math.floor(1 + random(n + k) * 5), 3, 2 * Math.floor(1 + random(n + k) * 5) + 1); }
    else if (i % 3 === 1) { const b = (k * 2) % 28; r('#fff', 7 + (b > 14 ? 28 - b : b), -49 + ((k * 3) % 18 > 9 ? 18 - ((k * 3) % 18) : (k * 3) % 18), 2, 2); r(color, 7 + (k % 12), -36, 6, 1); }
    else { r(color, 9 + (k % 4 > 1 ? 1 : 0), -47, 3, 3); r(color, 15 + (k % 4 > 1 ? 1 : 0), -47, 3, 3); r(color, 21 + (k % 4 > 1 ? 1 : 0), -47, 3, 3); r('#5cf2a5', 14, -37, 4, 2); r('#fff', 15, -39 - (k % 5), 1, 2); }
  }
  r('#403060', 0, -30, 32, 5); r('#0a0611', 0, -25, 32, 2); r('#e8485c', 6, -33, 2, 3); r('#ffc95c', 18, -31, 3, 2); r('#5cf2a5', 23, -31, 3, 2); r('#0a0611', 11, -18, 10, 10); r(on ? '#ffc95c' : '#403060', 15, -16, 2, 5);
}

function draw(c: CanvasRenderingContext2D, t: number, waiting: boolean, now: number) {
  const { width: w, height: h } = c.canvas, floor = Math.round(h * 0.72), lit = t >= LIT, beat = Math.max(0, 1 - (t % (STEP * 4)) / 0.2);
  const r = (fill: string, x: number, y: number, a: number, b = a) => { c.fillStyle = fill; c.fillRect(Math.round(x), Math.round(y), a, b); };
  // The room: a brick wall, a row of machines, and a checked floor that comes towards you
  r('#120b1b', 0, 0, w, h);
  for (let y = 0; y < floor; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < w; x += 16) r('#1a1128', x + 1, y + 1, 14, 6);
  r('#0a0611', 0, floor, w, h);
  const far = h - floor;
  for (let y = 0; y < far; y++) {
    const z = 26 / (y + 3), row = Math.floor(z * 2.2 + (waiting ? 0 : t * 1.5)), size = 9 * (1 / z) + 3;
    c.fillStyle = lit ? '#5a2f86' : '#2d1c4a';
    for (let k = -Math.ceil(w / 2 / size) - 1; k * size < w / 2; k++) if ((k + row) & 1) c.fillRect(Math.round(w / 2 + k * size), floor + y, Math.ceil(size), 1);
  }
  const gap = 40, sign = { x: Math.round((w - WIDE * BLOCK) / 2), y: Math.round(floor - HIGH * BLOCK - Math.min(30, h * 0.12)) };
  for (let i = 0; i * gap < w / 2 + gap; i++) for (const side of [-1, 1]) {
    const on = !waiting && (lit || t > 0.4 + i * 0.4); // they wake up one after another, from the middle
    machine(c, Math.round(w / 2 + side * (i + 0.5) * gap) - 16, floor, i * 2 + (side > 0 ? 1 : 0), t, on);
  }
  r('#0a0611', 0, floor + 2, w, 1);

  if (waiting) { // the sign is still a pile of blocks on the floor
    FILL.slice(0, 64).forEach((_, i) => { const x = w / 2 - 88 + random(i) * 170; block(c, x, floor + 6 - Math.floor(random(i + 90) * 3) * BLOCK, '#403060', '#5a4886', '#2d2145'); });
    const text = 'PRESS ANY KEY'; if (now % 1100 < 750) word(c, FONT, text, Math.round((w - wordWidth(FONT, text, 2)) / 2), Math.round(h * 0.28), 2, '#fff0d2');
    return;
  }
  const built = t > STEP * 14, W = WIDE * BLOCK, H = HIGH * BLOCK, s = t - LIT;
  if (!built) FILL.forEach(({ x: bx, y: by }, i) => {
    const late = t - 0.18 - (i / FILL.length) * STEP * 12, x = sign.x + bx * BLOCK, y = sign.y + by * BLOCK;
    if (late < -0.2) return;
    const color = BANDS[band(by)];
    block(c, x, y + (late < 0 ? -((late / 0.2) ** 2) * (y + 20) : late < 0.05 ? -2 : 0), late >= 0 && late < 0.07 ? '#fff6e4' : color, '#ffffff55', '#0a061155');
  });
  else { // the blocks melt into one smooth box with soft corners
    const row = (fill: string, y: number, rows: number) => { for (let j = y; j < y + rows; j++) { const e = Math.min(j, H - 1 - j), inset = [6, 4, 3, 2, 1, 1][e] ?? 0; r(fill, sign.x + inset, sign.y + j, W - inset * 2, 1); } };
    c.save(); c.translate(0, 5); row('#0a0611', 0, H); c.restore();
    for (let j = 0; j < HIGH; j++) row(BANDS[band(j)], j * BLOCK, BLOCK);
    const shine = Math.round(((t - STEP * 14) / 0.35) * (W + 60)) - 30, again = Math.round((s / 0.5) * (W + 60)) - 30; // a light runs over it, once when it is done and once at the end
    for (const at of [shine, again]) for (let j = 6; j < H - 6; j++) { const x = at - (j >> 1); for (const [dx, a] of [[0, 10], [14, 4]]) if (x + dx > 4 && x + dx + a < W - 4) r('#ffffff40', sign.x + x + dx, sign.y + j, a, 1); }
  }
  const small = 'Developed by', first = STEP * 15, left = sign.x + 20;
  word(c, SOFT, small, left, sign.y + 9, 2, (i) => (t > first + i * 0.035 ? '#fff6e4' : null));
  if (built) r('#fff6e4', left, sign.y + 73, Math.round(wordWidth(SOFT, NAME, 4) * Math.min(1, Math.max(0, t - LETTERS * STEP) / (STEP * 7))), 1); // the line under the name
  word(c, SOFT, NAME, left, sign.y + 36, 4, (i) => { const late = t - (LETTERS + i) * STEP; return late < -0.1 ? null : late < 0.05 ? '#ffc95c' : '#fff6e4'; },
    (i) => { const late = t - (LETTERS + i) * STEP; return late < 0 ? Math.round((late / 0.1) * 60) : late < 0.05 ? 2 : 0; });
  if (lit) { // confetti out of both ends of the sign
    for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1, x = w / 2 + side * (88 + s * (12 + random(i) * 110)), y = sign.y + 30 - s * (40 + random(i + 7) * 130) + s * s * 120; if (y < floor + 20) r(COLORS[i % 7], x, y, i % 3 ? 2 : 3); }
  }
  if (beat > 0.5 && !lit) r('#ff6ec7', 0, floor, w, 1);
  // At the end the picture breaks into squares, and the game is behind them
  const gone = (t - END + 0.42) / 0.4;
  if (gone > 0) for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) if (random(x * 3 + y * 7) < gone) c.clearRect(x, y, 16, 16);
}
function block(c: CanvasRenderingContext2D, x: number, y: number, face: string, light: string, dark: string) {
  x = Math.round(x); y = Math.round(y);
  c.fillStyle = '#0a0611'; c.fillRect(x, y, BLOCK, BLOCK); c.fillStyle = dark; c.fillRect(x, y, BLOCK - 1, BLOCK - 1); c.fillStyle = face; c.fillRect(x, y, BLOCK - 2, BLOCK - 2); c.fillStyle = light; c.fillRect(x, y, BLOCK - 2, 1); c.fillRect(x, y, 1, BLOCK - 2);
}

export function Intro({ game }: { game: Game }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [waiting, setWaiting] = useState(false); // for the first key, because browsers keep quiet until then
  useEffect(() => {
    const el = canvas.current!, c = el.getContext('2d')!;
    const ctx = new AudioContext();
    let start = 0, quiet = () => {}, touched = false, over = false, held = false, frame = 0;
    const size = () => { const k = Math.max(1, Math.min(Math.floor(innerWidth / 200), Math.floor(innerHeight / 150))); el.width = Math.ceil(innerWidth / k); el.height = Math.ceil(innerHeight / k); el.style.width = `${el.width * k}px`; el.style.height = `${el.height * k}px`; };
    const begin = () => { if (start) return; start = performance.now(); setWaiting(false); quiet = playJingle(ctx, ctx.currentTime + 0.03, game.settings.music ** 1.5); };
    const end = () => { if (over) return; over = true; quiet(); game.endIntro(touched); };
    const wait = window.setTimeout(() => { if (ctx.state === 'running') begin(); else { held = true; setWaiting(true); } }, 180);
    const press = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || /^F\d/.test(e.key))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      touched = true;
      if (start) end(); else { clearTimeout(wait); void ctx.resume(); begin(); }
    };
    const show = () => {
      frame = requestAnimationFrame(show);
      const t = start ? (performance.now() - start) / 1000 : 0;
      if (t >= END) return end();
      c.clearRect(0, 0, el.width, el.height);
      draw(c, calm.matches && start ? Math.min(Math.max(t, LIT + 1.05), END - 0.5) : t, held && !start, performance.now()); // fewer moves: the finished sign, still
    };
    size(); show();
    window.addEventListener('resize', size); window.addEventListener('keydown', press, true); window.addEventListener('pointerdown', press, true);
    return () => { clearTimeout(wait); cancelAnimationFrame(frame); window.removeEventListener('resize', size); window.removeEventListener('keydown', press, true); window.removeEventListener('pointerdown', press, true); quiet(); setTimeout(() => void ctx.close(), 400); };
  }, [game]);
  return <div className="intro"><canvas ref={canvas} aria-hidden="true" /><p className="unseen" role="status">Smidge Festival, developed by Nheopix. {waiting && 'Press any key'}</p></div>;
}
