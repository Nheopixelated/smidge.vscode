import { afterEach, expect, test, vi } from 'vitest';
import { balance, EMPTY } from '../src/game/coins';
import { SONGS } from '../src/music/songs';
import { DEFAULT_OUTFIT, ITEMS } from '../src/smidge/outfits';
import { bindControl, bindKey, canBind, cleanBests, cleanSettings, cleanSongBests, DEFAULTS, keyName, load, mergeBests, mergeSongBests, save } from '../src/settings';

test('missing or broken saves fall back to the defaults', () => {
  for (const bad of [undefined, null, 5, 'x', [], {}, { keys: 3, noteColors: 'red', music: 'loud' }]) expect(cleanSettings(bad)).toEqual(DEFAULTS);
});

test('one bad value does not lose the good ones', () => {
  const s = cleanSettings({ keys: ['KeyA', 'KeyS', 'KeyL', 'Semicolon'], noteSpeed: 99, music: 0, offset: -9999, noteColors: ['#123456', 'nope'], smidge: 'singer' });
  expect(s.keys).toEqual(['KeyA', 'KeyS', 'KeyL', 'Semicolon']);
  expect(s).toMatchObject({ noteSpeed: 10, music: 0, offset: -250, smidge: 'singer' });
  expect(s.noteColors).toEqual(['#123456', ...DEFAULTS.noteColors.slice(1)]);
});

test('two lanes can never share a key, and Escape is not allowed', () => {
  expect(cleanSettings({ keys: ['KeyA', 'KeyA', 'KeyJ', 'KeyK'] }).keys).toEqual(DEFAULTS.keys);
  expect(cleanSettings({ keys: ['Escape', 'KeyA', 'KeyJ', 'KeyK'] }).keys).toEqual(DEFAULTS.keys);
  expect(['ControlLeft', 'AltRight', 'MetaLeft', 'F5', 'Escape', '', undefined].some(canBind)).toBe(false);
  expect(['KeyF', 'Digit1', 'Space', 'ArrowLeft', 'ShiftLeft', 'Enter', 'Numpad4', 'Semicolon'].every(canBind)).toBe(true);
  expect(bindKey(DEFAULTS.keys, 0, 'KeyK')).toEqual(['KeyK', 'KeyF', 'KeyJ', 'KeyD']);
  expect(bindKey(DEFAULTS.keys, 3, 'Space')).toEqual(['KeyD', 'KeyF', 'KeyJ', 'Space']);
  expect(bindKey(DEFAULTS.keys, 1, 'KeyF')).toEqual(DEFAULTS.keys);
});

test('keys have friendly names, and bad scores are ignored', () => {
  expect(['KeyD', 'Digit4', 'Space', 'ArrowUp', 'Numpad5'].map(keyName)).toEqual(['D', '4', 'SPACE', '↑', 'NUM 5']);
  expect(cleanBests({ easy: { score: 10, accuracy: 1, combo: 2 }, hard: 'x', fake: { score: 1 } })).toEqual({ easy: { score: 10, accuracy: 1, combo: 2 } });
});

test('old saves without a Smidge Power key keep their lanes and get a free key', () => {
  const lanes = ['KeyA', 'KeyS', 'KeyL', 'Semicolon'];
  expect(cleanSettings({ keys: lanes })).toMatchObject({ keys: lanes, boostKey: 'Space' });
  const withSpace = ['KeyA', 'Space', 'KeyL', 'KeyK'];
  expect(cleanSettings({ keys: withSpace })).toMatchObject({ keys: withSpace, boostKey: 'KeyB' });
  expect(cleanSettings({ keys: ['Space', 'KeyB', 'KeyG', 'KeyN'] }).boostKey).toBe('KeyV');
});

test('the Smidge Power key is never a lane key or a reserved key', () => {
  expect(cleanSettings({ boostKey: 'KeyP' }).boostKey).toBe('KeyP');
  for (const bad of ['KeyD', 'Escape', 'ControlLeft', 'F5', '', 7, null]) expect(cleanSettings({ boostKey: bad })).toEqual(DEFAULTS);
  // The broken lanes become D F J K again, so a saved F has to move
  expect(cleanSettings({ keys: ['KeyA'], boostKey: 'KeyF' })).toMatchObject({ keys: DEFAULTS.keys, boostKey: 'Space' });
});

test('changing any of the five keys swaps instead of sharing', () => {
  expect(bindControl(DEFAULTS, 'boost', 'KeyG')).toEqual({ keys: DEFAULTS.keys, boostKey: 'KeyG' });
  expect(bindControl(DEFAULTS, 'boost', 'KeyJ')).toEqual({ keys: ['KeyD', 'KeyF', 'Space', 'KeyK'], boostKey: 'KeyJ' });
  expect(bindControl(DEFAULTS, 0, 'Space')).toEqual({ keys: ['Space', 'KeyF', 'KeyJ', 'KeyK'], boostKey: 'KeyD' });
  expect(bindControl(DEFAULTS, 0, 'KeyK')).toEqual({ keys: ['KeyK', 'KeyF', 'KeyJ', 'KeyD'], boostKey: 'Space' });
  expect(bindControl(DEFAULTS, 'boost', 'Space')).toEqual({ keys: DEFAULTS.keys, boostKey: 'Space' });
  expect(DEFAULTS.keys).toEqual(['KeyD', 'KeyF', 'KeyJ', 'KeyK']); // the original is never changed
});

test('Smidge Power glow and Smidge moves: old saves get defaults, bad values too, good ones stay', () => {
  const { powerGlow: _, moves: __, ...old } = { ...DEFAULTS, noteSpeed: 8, music: 0.3, offset: 40, smidge: 'singer' as const, boostKey: 'KeyB' };
  expect(cleanSettings(old)).toEqual({ ...old, powerGlow: 'full', moves: 'normal' });
  for (const bad of ['loud', 3, null, {}]) expect(cleanSettings({ ...old, powerGlow: bad, moves: bad })).toEqual({ ...old, powerGlow: 'full', moves: 'normal' });
  for (const powerGlow of ['off', 'soft', 'full']) expect(cleanSettings({ powerGlow }).powerGlow).toBe(powerGlow);
  for (const moves of ['gentle', 'normal', 'big']) expect(cleanSettings({ moves }).moves).toBe(moves);
});

const [one, two] = SONGS.map((s) => s.id);
const best = (score: number, accuracy = 0.9, combo = 50, full = false) => ({ score, accuracy, combo, full });
afterEach(() => { vi.unstubAllGlobals(); });
// A pretend browser storage that starts with these contents
const storage = (start: unknown) => {
  const box: Record<string, string> = { 'smidge-festival': typeof start === 'string' ? start : JSON.stringify(start) };
  vi.stubGlobal('localStorage', { getItem: (place: string) => box[place] ?? null, setItem: (place: string, text: string) => { box[place] = text; } });
  return (place = 'smidge-festival') => JSON.parse(box[place]);
};

test('old saves without Endless and Song Select choices get the defaults and keep the rest', () => {
  const { vibe: _, climb: __, songLevel: ___, lastSong: ____, outfit: _____, ...old } = { ...DEFAULTS, noteSpeed: 7, offset: -30 };
  expect(cleanSettings(old)).toEqual({ ...DEFAULTS, noteSpeed: 7, offset: -30 });
  storage({ settings: old, bests: { hard: { score: 9, accuracy: 0.5, combo: 3 } } });
  expect(load()).toEqual({ settings: { ...DEFAULTS, noteSpeed: 7, offset: -30 }, bests: { hard: { score: 9, accuracy: 0.5, combo: 3 } }, songBests: {}, purse: EMPTY });
});

test('Endless and Song Select choices: bad values fall back, good ones stay', () => {
  for (const bad of ['groovy', 5, null, {}]) expect(cleanSettings({ vibe: bad, climb: 'yes', songLevel: bad, lastSong: 'no-such-song' })).toEqual(DEFAULTS);
  const good = { vibe: 'fast', climb: true, songLevel: 'expert', lastSong: one };
  expect(cleanSettings(good)).toEqual({ ...DEFAULTS, ...good });
});

test('song bests: unknown songs, unknown difficulties and broken results are dropped', () => {
  for (const bad of [undefined, null, 4, 'x', [], { [one]: 7 }, { [one]: { easy: 'x', silly: best(5) } }]) expect(cleanSongBests(bad)).toEqual({});
  const broken = { easy: best(NaN), normal: best(-1), hard: best(5, 1.2), expert: { score: 5 } };
  expect(cleanSongBests({ 'no-such-song': { easy: best(1) }, [one]: broken, [two]: { ...broken, hard: { ...best(7), full: 'yes', extra: 1 } } })).toEqual({ [two]: { hard: best(7) } });
});

test('two tabs: every song number keeps its best, and neither tab erases the other', () => {
  expect(mergeSongBests({ [one]: { easy: best(10, 0.9, 70) } }, { [one]: { easy: best(20, 0.8, 60, true), hard: best(3) }, [two]: { easy: best(1) } }))
    .toEqual({ [one]: { easy: best(20, 0.9, 70, true), hard: best(3) }, [two]: { easy: best(1) } });
  expect(mergeBests({ easy: { score: 9, accuracy: 0.5, combo: 1 }, hard: { score: 1, accuracy: 1, combo: 1 } }, { easy: { score: 8, accuracy: 1, combo: 9 }, hard: { score: 2, accuracy: 0.2, combo: 2 } }))
    .toEqual({ easy: { score: 9, accuracy: 0.5, combo: 1 }, hard: { score: 2, accuracy: 0.2, combo: 2 } });

  // The other tab saved after this one was opened. A song only the full game knows must survive too
  const saved = storage({ settings: DEFAULTS, bests: { easy: { score: 50, accuracy: 1, combo: 5 } }, songBests: { [one]: { easy: best(100, 0.7) }, 'song-of-the-full-game': { hard: best(4) } } });
  save({ settings: { ...DEFAULTS, noteSpeed: 9 }, bests: { easy: { score: 5, accuracy: 1, combo: 5 } }, songBests: { [one]: { easy: best(90, 0.8) }, [two]: { hard: best(2) } }, purse: EMPTY });
  expect(saved()).toEqual({ settings: { ...DEFAULTS, noteSpeed: 9 }, bests: { easy: { score: 50, accuracy: 1, combo: 5 } },
    songBests: { [one]: { easy: best(100, 0.8) }, [two]: { hard: best(2) }, 'song-of-the-full-game': { hard: best(4) } } });
  expect(Object.keys(load().songBests).sort()).toEqual([one, two].sort());
});

test('a broken storage is replaced by a good save', () => {
  const saved = storage('{ not json');
  expect(load()).toEqual({ settings: DEFAULTS, bests: {}, songBests: {}, purse: EMPTY });
  save({ settings: DEFAULTS, bests: {}, songBests: { [one]: { easy: best(1) } }, purse: EMPTY });
  expect(saved().songBests).toEqual({ [one]: { easy: best(1) } });
});

test('all songs on all difficulties still fit in one VS Code save', () => {
  const level = best(12345678, 0.9876543209876543, 1234, true);
  const songBests = Object.fromEntries(SONGS.map((s) => [s.id, { easy: level, normal: level, hard: level, expert: level }]));
  const bought = Object.fromEntries(ITEMS.map((i) => [i.id, i.price]));
  expect(JSON.stringify({ settings: DEFAULTS, bests: {}, songBests, bought, gain: { coins: 500, day: '2026-12-28' } }).length).toBeLessThan(40000); // MAX_SAVE in src/festival.js
});

test('two tabs: coins from both count, an item is paid once, and a plain save adds nothing', () => {
  const saved = storage({});
  const base = { settings: DEFAULTS, bests: {}, songBests: {} };
  const purse = { ...EMPTY, earned: 100 };
  save({ ...base, purse }, { coins: 100 });
  save({ ...base, purse: { ...EMPTY, earned: 70 } }, { coins: 70 }); // a tab that never heard of the first 100
  save({ ...base, purse });
  save({ ...base, purse: { ...purse, bought: { mint: 60 } } });
  save({ ...base, purse: { ...purse, bought: { mint: 60, party: 80 } } });
  expect(saved('smidge-festival-coins')).toEqual({ earned: 170, bought: { mint: 60, party: 80 }, daily: EMPTY.daily });
  expect(balance(load().purse)).toBe(30);
  expect(saved()).toEqual({ settings: DEFAULTS, bests: {}, songBests: {} }); // an older copy of the game may rewrite this part
});

test('the outfit is saved, and unknown clothes fall back', () => {
  const outfit = { color: 'cow', hat: '', face: 'nose', body: 'cape' };
  expect(cleanSettings({ outfit }).outfit).toEqual(outfit);
  for (const bad of [undefined, null, 5, [], { color: '', hat: 'cow', face: 'cape', body: 3 }]) expect(cleanSettings({ outfit: bad }).outfit).toEqual(DEFAULT_OUTFIT);
});
