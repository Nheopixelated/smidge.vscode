// Your settings and best scores. Saved in the browser, or by the Cursed Arcade when the
// game runs inside VS Code. Broken or missing data always falls back to safe defaults.
import { DIFFICULTIES, type Difficulty } from './game/difficulty';

export type SmidgeMode = 'runner' | 'singer';
export type Effects = 'low' | 'medium' | 'high';

export interface Settings {
  keys: string[]; // four keyboard codes, left to right
  noteSpeed: number; // 1 to 10
  music: number; // 0 to 1
  sfx: number; // 0 to 1
  noteColors: string[];
  highway: string;
  lines: string;
  effects: Effects;
  offset: number; // milliseconds. Positive when you press late.
  smidge: SmidgeMode;
}
export interface Best { score: number; accuracy: number; combo: number }
export type Bests = Partial<Record<Difficulty, Best>>;

export const DEFAULTS: Settings = {
  keys: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'],
  noteSpeed: 5,
  music: 0.8,
  sfx: 0.5,
  noteColors: ['#ff4fd8', '#ffd166', '#b6ff65', '#55efff'],
  highway: '#1c1236',
  lines: '#a855f7',
  effects: 'high',
  offset: 0,
  smidge: 'runner'
};

export const NOTE_PRESETS: Record<string, string[]> = {
  Arcade: DEFAULTS.noteColors,
  Candy: ['#ff6b9a', '#ffb3d1', '#b79bff', '#7fd8ff'],
  Fire: ['#ff4b4b', '#ff8a3d', '#ffc53d', '#fff07a'],
  Ocean: ['#3d7bff', '#35b8ff', '#3df0e0', '#a6ffd9'],
  'High contrast': ['#e69f00', '#56b4e9', '#f0e442', '#ffffff']
};
export const HIGHWAY_PRESETS: Record<string, [string, string]> = {
  Midnight: [DEFAULTS.highway, DEFAULTS.lines],
  Forest: ['#0d2417', '#6fbf3a'],
  Lava: ['#2b0d12', '#ff6a3d'],
  Ice: ['#0c1f33', '#55efff'],
  Gold: ['#241b0a', '#ffd166']
};

interface VsCode { postMessage(message: unknown): void }
declare global {
  interface Window {
    __FESTIVAL_DATA__?: unknown;
    __FESTIVAL_START__?: string;
    __FESTIVAL_BASE__?: string;
    acquireVsCodeApi?: () => VsCode;
  }
}
const vscode = typeof window === 'undefined' ? undefined : window.acquireVsCodeApi?.();
const PLACE = 'smidge-festival';

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const number = (x: unknown, min: number, max: number, fallback: number) =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : fallback;
const color = (x: unknown, fallback: string) => (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) ? x : fallback);
const oneOf = <T extends string>(x: unknown, options: readonly T[], fallback: T) => (options.includes(x as T) ? (x as T) : fallback);

// Esc pauses. Ctrl, Alt, Windows and F keys do things in the browser and VS Code (Ctrl+W closes the tab).
export const canBind = (code: unknown): code is string =>
  typeof code === 'string' && code !== '' && !/^(Escape|Control|Alt|Meta|OS|ContextMenu|F\d|Browser|Audio|Media|Launch|Unidentified)/.test(code);

export function cleanSettings(raw: unknown): Settings {
  const r = isObject(raw) ? raw : {};
  const keys = Array.isArray(r.keys) ? r.keys : [];
  const goodKeys = keys.length === 4 && new Set(keys).size === 4 && keys.every(canBind);
  const colors = Array.isArray(r.noteColors) ? r.noteColors : [];
  return {
    keys: goodKeys ? (keys as string[]) : [...DEFAULTS.keys],
    noteSpeed: number(r.noteSpeed, 1, 10, DEFAULTS.noteSpeed),
    music: number(r.music, 0, 1, DEFAULTS.music),
    sfx: number(r.sfx, 0, 1, DEFAULTS.sfx),
    noteColors: DEFAULTS.noteColors.map((c, i) => color(colors[i], c)),
    highway: color(r.highway, DEFAULTS.highway),
    lines: color(r.lines, DEFAULTS.lines),
    effects: oneOf(r.effects, ['low', 'medium', 'high'], DEFAULTS.effects),
    offset: number(r.offset, -250, 250, 0),
    smidge: oneOf(r.smidge, ['runner', 'singer'], DEFAULTS.smidge)
  };
}

export function cleanBests(raw: unknown): Bests {
  const out: Bests = {};
  if (isObject(raw)) {
    for (const d of DIFFICULTIES) {
      const b = raw[d];
      if (isObject(b)) out[d] = { score: number(b.score, 0, 1e12, 0), accuracy: number(b.accuracy, 0, 1, 0), combo: number(b.combo, 0, 1e9, 0) };
    }
  }
  return out;
}

export function load(): { settings: Settings; bests: Bests } {
  let raw: unknown = window.__FESTIVAL_DATA__;
  if (!vscode) {
    try { raw = JSON.parse(localStorage.getItem(PLACE) ?? 'null'); } catch { raw = null; }
  }
  const data = isObject(raw) ? raw : {};
  return { settings: cleanSettings(data.settings), bests: cleanBests(data.bests) };
}

export function save(settings: Settings, bests: Bests) {
  const data = { settings, bests };
  if (vscode) vscode.postMessage({ type: 'festival-save', data });
  else try { localStorage.setItem(PLACE, JSON.stringify(data)); } catch { /* private windows may refuse; the game still works */ }
}

// Puts a new key on a lane. If another lane already used it, the two lanes swap.
export function bindKey(keys: string[], lane: number, code: string): string[] {
  const next = [...keys];
  const other = next.indexOf(code);
  if (other >= 0) next[other] = next[lane];
  next[lane] = code;
  return next;
}

const NAMES: Record<string, string> = {
  Space: 'SPACE', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Semicolon: ';', Quote: "'", Comma: ',', Period: '.',
  Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', Enter: 'ENTER', Tab: 'TAB',
  ShiftLeft: 'L SHIFT', ShiftRight: 'R SHIFT',
  CapsLock: 'CAPS', Backspace: 'BKSP'
};
export const keyName = (code: string) => NAMES[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'NUM ').toUpperCase();
