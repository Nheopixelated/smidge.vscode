import { expect, test } from 'vitest';
import { bindControl, bindKey, canBind, cleanBests, cleanSettings, DEFAULTS, keyName } from '../src/settings';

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
