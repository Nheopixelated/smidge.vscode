// The save file: everything you have earned in one small file, to take to another computer.
// src/festival.js reads and writes the same file inside VS Code, so change both together.
import { dayOf } from './coins';
import type { Saved } from '../settings';

export const MAX_FILE = 200000; // letters. A full save needs about 40,000
export const fileName = (day = dayOf()) => `smidge-festival-save-${day}.json`;
export const packSave = ({ settings, bests, songBests, purse }: Saved) => JSON.stringify({ smidgeFestival: 1, settings, bests, songBests, purse }, null, 1);

// What is in a save file, or null when it is some other file. The parts still have to be cleaned
export function readSave(text: string): Record<string, unknown> | null {
  if (text.length > MAX_FILE) return null;
  try {
    const x: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
    return typeof x === 'object' && x !== null && 'smidgeFestival' in x && typeof x.smidgeFestival === 'number' ? { ...x } : null;
  } catch { return null; }
}

// How saving or loading went. cancelled = you closed the window that asks for a file
export type FileResult = 'saved' | 'loaded' | 'wrong' | 'failed' | 'cancelled';
export const FILE_NEWS: Record<FileResult, string> = {
  saved: 'Saved! Keep the file in a safe place, like a USB stick or an online drive.',
  loaded: 'Loaded! Your scores, Smidgets and clothes are here.',
  wrong: 'This is not a Smidge Festival save file. Nothing was changed.',
  failed: 'That did not work. Try it once more.',
  cancelled: ''
};
