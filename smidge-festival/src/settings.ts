// Your settings and best scores. Saved in the browser, or by smidge.vscode when the
// game runs inside VS Code. Broken or missing data always falls back to safe defaults.
import { DIFFICULTIES, type Difficulty } from './game/difficulty';
import { addToPurse, cleanPurse, mergePurses, type Gain, type Purse } from './game/coins';
import { fileName, packSave, readSave, type FileResult } from './game/backup';
import type { Answer } from './game/till';
import { ENDLESS_5, songOf } from './game/lanes';
import { findSong, RETIRED } from './music/songs';
import { cleanLooks, cleanOutfit, DEFAULT_OUTFIT, type Kept, type Outfit } from './smidge/outfits';

export type SmidgeMode = 'runner' | 'singer';
export type Effects = 'low' | 'medium' | 'high';
export type PowerGlow = 'off' | 'soft' | 'full'; // how strongly Smidge Power lights up the stage. The meter always shows
export type Moves = 'gentle' | 'normal' | 'big'; // how much Smidge moves

export interface Settings {
  keys: string[]; // four keyboard codes, left to right
  boostKey: string; // starts Smidge Power. Never the same as a lane key
  // The optional fifth lane, on the far right. It has its own key and color, because keys and noteColors are always four long
  fifthLane: boolean;
  fifthKey: string; // never the same as another key, also while the lane is off
  fifthColor: string;
  noteSpeed: number; // 1 to 10
  music: number; // 0 to 1
  sfx: number; // 0 to 1
  noteColors: string[];
  highway: string;
  lines: string;
  effects: Effects;
  offset: number; // milliseconds. Positive when you press late.
  smidge: SmidgeMode;
  powerGlow: PowerGlow;
  moves: Moves;
  vibe: EndlessVibe; // which songs Endless plays
  climb: boolean; // Endless gets faster with every song
  songLevel: Difficulty; // last choices in Song Select
  lastSong: string;
  outfit: Outfit; // what Smidge wears
  looks: Kept; // outfits you kept for later
}
export type EndlessVibe = 'groovy' | 'mixed' | 'wild';
export interface Best { score: number; accuracy: number; combo: number }
// Best results per picked song. Each number is the best ever, even from different runs
export interface SongBest extends Best { full: boolean } // full = full combo
export type SongBests = Record<string, Partial<Record<Difficulty, SongBest>>>;
export type Bests = Partial<Record<Difficulty, Best>>;

export const DEFAULTS: Settings = {
  keys: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'],
  boostKey: 'Space',
  fifthLane: false,
  fifthKey: 'KeyL',
  fifthColor: '#ff7a2f',
  noteSpeed: 5,
  music: 0.8,
  sfx: 0.5,
  noteColors: ['#ff4fd8', '#ffd166', '#b6ff65', '#55efff'],
  highway: '#1c1236',
  lines: '#a855f7',
  effects: 'high',
  offset: 0,
  smidge: 'runner',
  powerGlow: 'full',
  moves: 'normal',
  vibe: 'mixed',
  climb: false,
  songLevel: 'easy', // for your first look at the song list
  lastSong: '',
  outfit: DEFAULT_OUTFIT,
  looks: []
};

export const NOTE_PRESETS: Record<string, string[]> = {
  Arcade: DEFAULTS.noteColors,
  Candy: ['#ff6b9a', '#ffb3d1', '#b79bff', '#7fd8ff'],
  Fire: ['#ff4b4b', '#ff8a3d', '#ffc53d', '#fff07a'],
  Ocean: ['#3d7bff', '#35b8ff', '#3df0e0', '#a6ffd9'],
  'High contrast': ['#e69f00', '#56b4e9', '#f0e442', '#ffffff']
};
// The fifth lane's color for each of these: never like a color beside it
export const FIFTH_PRESETS: Record<string, string> = { Arcade: DEFAULTS.fifthColor, Candy: '#8dff9e', Fire: '#4fc3ff', Ocean: '#ff7fd0', 'High contrast': '#cc79a7' };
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
    __FESTIVAL_SMALL__?: boolean; // true in the small file for friends, which has no recordings
    acquireVsCodeApi?: () => VsCode;
  }
}
const vscode = typeof window === 'undefined' ? undefined : window.acquireVsCodeApi?.();
const PLACE = 'smidge-festival';
// Coins have a place of their own. Version 1.2.0 of the file for friends would erase them from the other one
const PURSE = 'smidge-festival-coins';

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const number = (x: unknown, min: number, max: number, fallback: number) =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : fallback;
const color = (x: unknown, fallback: string) => (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) ? x : fallback);
const oneOf = <T extends string>(x: unknown, options: readonly T[], fallback: T) => (options.includes(x as T) ? (x as T) : fallback);

// Esc pauses. Ctrl, Alt, Windows and F keys do things in the browser and VS Code (Ctrl+W closes the tab).
export const canBind = (code: unknown): code is string =>
  typeof code === 'string' && code !== '' && !/^(Escape|Control|Alt|Meta|OS|ContextMenu|F\d|Browser|Audio|Media|Launch|Unidentified)/.test(code);

// Older saves have no Smidge Power key, and may already use Space for a lane. Lanes always win.
const BOOST_KEYS = [DEFAULTS.boostKey, 'KeyB', 'KeyG', 'KeyN', 'KeyV'];
const cleanBoostKey = (x: unknown, lanes: string[]) =>
  canBind(x) && !lanes.includes(x) ? x : BOOST_KEYS.find((k) => !lanes.includes(k))!; // five choices, four lanes

// The same goes for the fifth lane's key. It comes last: the keys you already had stay as they are
const FIFTH_KEYS = [DEFAULTS.fifthKey, 'Semicolon', 'KeyP', 'KeyO', 'KeyM', 'KeyI'];
const cleanFifthKey = (x: unknown, taken: string[]) =>
  canBind(x) && !taken.includes(x) ? x : FIFTH_KEYS.find((k) => !taken.includes(k))!; // six choices, five other keys

export function cleanSettings(raw: unknown): Settings {
  const r = isObject(raw) ? raw : {};
  const keys = Array.isArray(r.keys) ? r.keys : [];
  const goodKeys = keys.length === 4 && new Set(keys).size === 4 && keys.every(canBind);
  const lanes = goodKeys ? (keys as string[]) : [...DEFAULTS.keys];
  const boostKey = cleanBoostKey(r.boostKey, lanes);
  const colors = Array.isArray(r.noteColors) ? r.noteColors : [];
  return {
    keys: lanes,
    boostKey,
    fifthLane: r.fifthLane === true,
    fifthKey: cleanFifthKey(r.fifthKey, [...lanes, boostKey]),
    fifthColor: color(r.fifthColor, DEFAULTS.fifthColor),
    noteSpeed: number(r.noteSpeed, 1, 10, DEFAULTS.noteSpeed),
    music: number(r.music, 0, 1, DEFAULTS.music),
    sfx: number(r.sfx, 0, 1, DEFAULTS.sfx),
    noteColors: DEFAULTS.noteColors.map((c, i) => color(colors[i], c)),
    highway: color(r.highway, DEFAULTS.highway),
    lines: color(r.lines, DEFAULTS.lines),
    effects: oneOf(r.effects, ['low', 'medium', 'high'], DEFAULTS.effects),
    offset: number(r.offset, -250, 250, 0),
    smidge: oneOf(r.smidge, ['runner', 'singer'], DEFAULTS.smidge),
    powerGlow: oneOf(r.powerGlow, ['off', 'soft', 'full'], DEFAULTS.powerGlow),
    moves: oneOf(r.moves, ['gentle', 'normal', 'big'], DEFAULTS.moves),
    vibe: oneOf(r.vibe === 'fast' ? 'wild' : r.vibe === 'chill' ? 'groovy' : r.vibe, ['groovy', 'mixed', 'wild'], DEFAULTS.vibe), // with the names of before
    climb: r.climb === true,
    songLevel: oneOf(r.songLevel, DIFFICULTIES, DEFAULTS.songLevel),
    lastSong: typeof r.lastSong === 'string' && findSong(r.lastSong) ? r.lastSong : '',
    outfit: cleanOutfit(r.outfit),
    looks: cleanLooks(r.looks)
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

// Only for songs this game has or had, with four or five lanes, and for Endless with five. Broken results are left out.
export const cleanSongBests = (raw: unknown): SongBests =>
  Object.fromEntries(Object.entries(mergeSongBests(raw)).filter(([id]) => id === ENDLESS_5 || findSong(songOf(id)) || RETIRED.has(songOf(id))));

export interface Saved { settings: Settings; bests: Bests; songBests: SongBests; purse: Purse }
export function load(): Saved {
  const raw: unknown = vscode ? window.__FESTIVAL_DATA__ : readStored(PLACE);
  const data = isObject(raw) ? raw : {};
  return cleanSaved(vscode ? data : { ...data, purse: readStored(PURSE) });
}
export function cleanSaved(raw: unknown): Saved {
  const data = isObject(raw) ? raw : {};
  return { settings: cleanSettings(data.settings), bests: cleanBests(data.bests), songBests: cleanSongBests(data.songBests), purse: cleanPurse(data.purse) };
}

// Two tabs can have the game open. Whatever is stored is merged in first, so one tab can't erase a
// record from the other. src/festival.js does the same for VS Code, so change both together.
export function mergeBests(stored: unknown, fresh: Bests): Bests {
  const out = cleanBests(stored);
  for (const d of DIFFICULTIES) if (fresh[d] && fresh[d].score >= (out[d]?.score ?? 0)) out[d] = fresh[d];
  return out;
}
// Each number is the best ever, so these are merged number by number. Songs this game doesn't know
// are kept too: the small file for friends has fewer songs, but can share its storage with the full game.
const MAX_SONGS = 200;
const goodNumber = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
export function mergeSongBests(...sides: unknown[]): SongBests {
  const out: SongBests = {};
  for (const side of sides) {
    if (!isObject(side)) continue;
    for (const [id, levels] of Object.entries(side)) {
      if (!/^[a-z0-9][a-z0-9-]{0,39}$/i.test(id) || id in {} || !isObject(levels)) continue;
      if (!out[id] && Object.keys(out).length >= MAX_SONGS) continue;
      for (const d of DIFFICULTIES) {
        const b = levels[d];
        if (!isObject(b) || !goodNumber(b.score) || !goodNumber(b.combo) || !goodNumber(b.accuracy) || b.accuracy > 1) continue;
        const old = out[id]?.[d];
        out[id] = { ...out[id], [d]: { score: Math.max(old?.score ?? 0, b.score), accuracy: Math.max(old?.accuracy ?? 0, b.accuracy),
          combo: Math.max(old?.combo ?? 0, b.combo), full: Boolean(old?.full) || b.full === true } };
      }
    }
  }
  return out;
}

const readStored = (place: string): Record<string, unknown> => {
  try { const raw: unknown = JSON.parse(localStorage.getItem(place) ?? 'null'); return isObject(raw) ? raw : {}; } catch { return {}; }
};
// gain: coins, a daily song or a purchase since the last save. Each gain is sent once, and added to whatever is stored.
// The answer says what is really stored now. VS Code sends the same later, as a 'festival-purse' message with the same n.
export function save({ settings, bests, songBests }: Saved, gain: Gain = {}, n = 0): Answer | void {
  if (vscode) return vscode.postMessage({ type: 'festival-save', n, data: { settings, bests, songBests, gain } });
  const stored = readStored(PLACE);
  try {
    localStorage.setItem(PLACE, JSON.stringify({ settings, bests: mergeBests(stored.bests, bests), songBests: mergeSongBests(songBests, stored.songBests) }));
  } catch { /* private windows may refuse; the game still works */ }
  const before = readStored(PURSE);
  const { purse, refused } = addToPurse(before, gain);
  try {
    localStorage.setItem(PURSE, JSON.stringify(purse));
    return { n, purse, saved: true, refused };
  } catch { return { n, purse: before, saved: false, refused: refused ?? (gain.buy ? 'storage' : null) }; }
}

// ---------- The window of VS Code ----------
// Only smidge.vscode can change that window. In a browser there is nothing to ask, so the buttons are not shown there
export const inVsCode = Boolean(vscode);
// Focus Mode puts away the bars around the game. The answer comes as a 'festival-focus' message
export const wantFocus = (want: boolean) => vscode?.postMessage({ type: 'festival-focus', want });
export const fullScreen = () => vscode?.postMessage({ type: 'festival-fullscreen' });
// smidge.vscode compares the size before and after, to know which bars were open. n is the number of its question
export const sendSize = (n: unknown) => vscode?.postMessage({ type: 'festival-size', n, w: innerWidth, h: innerHeight });

// ---------- The save file ----------
// What came of it, and with 'loaded' everything that is stored now. Inside VS Code the answer comes later, as a 'festival-file' message
export interface FileAnswer { result: FileResult; data?: unknown }
export function saveFile(saved: Saved): FileAnswer | void {
  if (vscode) return vscode.postMessage({ type: 'festival-file', do: 'save' });
  const url = URL.createObjectURL(new Blob([packSave(saved)], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName() });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { result: 'saved' };
}
export function pickFile(done: (answer: FileAnswer) => void): void {
  if (vscode) return vscode.postMessage({ type: 'festival-file', do: 'load' });
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  input.onchange = () => { void input.files?.[0]?.text().then((text) => done(loadFile(text)), () => done({ result: 'failed' })); };
  input.click();
}
// Adds a file to what is stored. Your settings come from the file; of everything else the best of both is kept
export function loadFile(text: string): FileAnswer {
  const file = readSave(text);
  if (!file) return { result: 'wrong' };
  const stored = readStored(PLACE);
  const data = {
    settings: cleanSettings(isObject(file.settings) ? file.settings : stored.settings), bests: mergeBests(stored.bests, cleanBests(file.bests)),
    songBests: mergeSongBests(stored.songBests, file.songBests), purse: mergePurses(readStored(PURSE), file.purse)
  };
  try {
    localStorage.setItem(PURSE, JSON.stringify(data.purse));
    localStorage.setItem(PLACE, JSON.stringify({ settings: data.settings, bests: data.bests, songBests: data.songBests }));
    return { result: 'loaded', data };
  } catch { return { result: 'failed' }; }
}

// Puts a new key on a lane. If another lane already used it, the two lanes swap.
export function bindKey(keys: string[], lane: number, code: string): string[] {
  const next = [...keys];
  const other = next.indexOf(code);
  if (other >= 0) next[other] = next[lane];
  next[lane] = code;
  return next;
}

// The same for all six controls: lanes 0 to 3, the fifth lane (4) and the Smidge Power key. A key already in use swaps places.
export function bindControl(settings: Settings, slot: number | 'boost', code: string): Pick<Settings, 'keys' | 'boostKey' | 'fifthKey'> {
  const all = bindKey([settings.boostKey, ...settings.keys, settings.fifthKey], slot === 'boost' ? 0 : slot + 1, code);
  return { keys: all.slice(1, 5), boostKey: all[0], fifthKey: all[5] };
}
// The keys and colors of the lanes in use, from left to right
export const laneKeys = (s: Settings, lanes: number) => (lanes === 5 ? [...s.keys, s.fifthKey] : s.keys);
export const laneColors = (s: Settings, lanes: number) => (lanes === 5 ? [...s.noteColors, s.fifthColor] : s.noteColors);

const NAMES: Record<string, string> = {
  Space: 'SPACE', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Semicolon: ';', Quote: "'", Comma: ',', Period: '.',
  Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', Enter: 'ENTER', Tab: 'TAB',
  ShiftLeft: 'L SHIFT', ShiftRight: 'R SHIFT',
  CapsLock: 'CAPS', Backspace: 'BKSP'
};
export const keyName = (code: string) => NAMES[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'NUM ').toUpperCase();
