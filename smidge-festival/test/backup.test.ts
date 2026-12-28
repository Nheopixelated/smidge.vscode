import { afterEach, expect, test, vi } from 'vitest';
import { fileName, MAX_FILE, packSave, readSave } from '../src/game/backup';
import { dayOf, mergePurses, type Purse } from '../src/game/coins';
import { DEFAULTS, loadFile, load, type Saved } from '../src/settings';
import { SONGS } from '../src/music/songs';

const A = SONGS[0].id, B = SONGS[1].id;
const day = (back: number) => dayOf(new Date(Date.now() - back * 864e5));
const old: Saved = {
  settings: { ...DEFAULTS, keys: ['KeyA', 'KeyS', 'KeyK', 'KeyL'], fifthKey: 'KeyP', noteSpeed: 8 },
  bests: { hard: { score: 900, accuracy: 0.9, combo: 40 } },
  songBests: { [A]: { easy: { score: 500, accuracy: 0.8, combo: 90, full: false } } },
  purse: { earned: 1200, bought: { crown: 400 }, daily: { day: day(1), streak: 6, best: 9 } }
};
const storage = (start: Record<string, unknown> = {}) => {
  const kept = new Map(Object.entries(start).map(([k, v]) => [k, JSON.stringify(v)]));
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  return kept;
};
afterEach(() => vi.unstubAllGlobals());

test('a save file brings everything to an empty computer', () => {
  storage();
  expect(loadFile(packSave(old)).result).toBe('loaded');
  expect(load()).toEqual(old);
});

test('loading a file keeps the best of both, and doing it twice changes nothing', () => {
  const kept = storage({
    'smidge-festival': { settings: DEFAULTS, bests: { hard: { score: 1500, accuracy: 1, combo: 9 }, easy: { score: 3, accuracy: 1, combo: 1 } },
      songBests: { [A]: { easy: { score: 400, accuracy: 0.95, combo: 100, full: true } }, [B]: { hard: { score: 7, accuracy: 0.5, combo: 2, full: false } } } },
    'smidge-festival-coins': { earned: 300, bought: { scarf: 90 }, daily: { day: day(0), streak: 1, best: 1 } }
  });
  loadFile(packSave(old));
  const now = load();
  expect(now.settings).toEqual(old.settings);
  expect(now.bests).toMatchObject({ hard: { score: 1500 }, easy: { score: 3 } });
  expect(now.songBests).toEqual({ [A]: { easy: { score: 500, accuracy: 0.95, combo: 100, full: true } }, [B]: { hard: { score: 7, accuracy: 0.5, combo: 2, full: false } } });
  expect(now.purse).toEqual({ earned: 1200, bought: { scarf: 90, crown: 400 }, daily: { day: day(0), streak: 1, best: 9 } });
  const once = JSON.stringify([...kept]);
  loadFile(packSave(old));
  expect(JSON.stringify([...kept])).toBe(once);
});

test('any other file is refused and changes nothing', () => {
  const kept = storage({ 'smidge-festival': { bests: { easy: { score: 5 } } } });
  const before = JSON.stringify([...kept]);
  for (const bad of ['', 'hello', 'null', '[]', '5', '{}', '{"smidgeFestival":"yes"}', JSON.stringify({ smidgeFestival: 1, x: 'y'.repeat(MAX_FILE) })]) expect(loadFile(bad).result).toBe('wrong');
  expect(JSON.stringify([...kept])).toBe(before);
});

test('broken parts of a save file are dropped, the good ones are used', () => {
  storage({ 'smidge-festival': { settings: old.settings } });
  expect(loadFile(JSON.stringify({ smidgeFestival: 1, settings: 7, bests: 'x', songBests: { __proto__: 1, [A]: { easy: { score: -1 } } }, purse: { earned: 'many', bought: { crown: -5, scarf: 90 } } })).result).toBe('loaded');
  expect(load()).toMatchObject({ settings: old.settings, bests: {}, songBests: {}, purse: { earned: 0, bought: { scarf: 90 } } });
});

test('a full disk is told, and a mark at the start of the file does not matter', () => {
  storage();
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('full'); } });
  expect(loadFile(packSave(old)).result).toBe('failed');
  expect(readSave('\uFEFF' + packSave(old))).toMatchObject({ smidgeFestival: 1 });
  expect(fileName('2026-12-28')).toBe('smidge-festival-save-2026-12-28.json');
});

test('two purses: the most earned, everything bought, and the newest daily streak', () => {
  const purse = (d: Purse['daily']) => ({ earned: 1, bought: {}, daily: d });
  const a = { day: day(3), streak: 8, best: 8 }, b = { day: day(1), streak: 2, best: 2 };
  expect(mergePurses(purse(a), purse(b)).daily).toEqual({ day: day(1), streak: 2, best: 8 });
  expect(mergePurses(purse(b), purse(a)).daily).toEqual({ day: day(1), streak: 2, best: 8 });
  expect(mergePurses(purse({ ...b, streak: 5, best: 5 }), purse(b)).daily.streak).toBe(5);
  expect(mergePurses(undefined, 'x')).toEqual({ earned: 0, bought: {}, daily: { day: '', streak: 0, best: 0 } });
});
