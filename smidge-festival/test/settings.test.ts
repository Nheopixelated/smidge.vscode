import { expect, test } from 'vitest';
import { bindKey, canBind, cleanBests, cleanSettings, DEFAULTS, keyName } from '../src/settings';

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
