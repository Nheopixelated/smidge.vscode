/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { buildFont, glyphs } from '../src/ui/font';
import { SONGS } from '../src/music/songs';
import { rowsOf } from '../src/ui/PixelText';

const known = new Set(glyphs().map((g) => String.fromCodePoint(g.code)));

describe('our own font', () => {
  it('has every character once, in order', () => {
    const codes = glyphs().map((g) => g.code);
    expect(codes).toEqual([...new Set(codes)].sort((a, b) => a - b));
    for (let c = 32; c < 127; c++) if (String.fromCharCode(c) !== '`') expect(known.has(String.fromCharCode(c)), String.fromCharCode(c)).toBe(true);
  });
  it('can write every song, artist and credit', () => {
    const missing = new Set(SONGS.flatMap((s) => [s.title, s.artist ?? '', s.credit?.text ?? '', s.credit?.license ?? '', s.credit?.changes ?? '', s.credit?.url ?? '']).join('').split('').filter((c) => !known.has(c) && c !== '\n'));
    expect([...missing]).toEqual([]);
  });
  it('can write everything on the screens', () => {
    const missing = new Set<string>();
    const files = Object.values(import.meta.glob<string>('../src/ui/*.tsx', { query: '?raw', import: 'default', eager: true }));
    expect(files.length).toBeGreaterThan(5);
    for (const f of files) for (const c of f.replace(/\/\/.*$/gm, '')) if (c.charCodeAt(0) > 126 && !known.has(c)) missing.add(c);
    expect([...missing]).toEqual([]);
  });
  it('is a font file with sound tables, in both weights', () => {
    for (const bold of [false, true]) {
      const file = buildFont(bold), v = new DataView(file), count = v.getUint16(4), tags: string[] = [];
      for (let i = 0; i < count; i++) {
        const at = 12 + i * 16; tags.push(String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3)));
        expect(v.getUint32(at + 8) % 4).toBe(0); expect(v.getUint32(at + 8) + v.getUint32(at + 12)).toBeLessThanOrEqual(file.byteLength);
      }
      expect(tags).toEqual([...tags].sort()); expect(tags).toContain('glyf');
    }
  });
});

it('titles use as few lines as fit, and never lose a word', () => {
  expect(rowsOf('Monkeys Spinning Monkeys', 19)).toEqual(['Monkeys Spinning', 'Monkeys']);
  for (const { title } of SONGS) { const rows = rowsOf(title, 18); expect(rows.join(' ')).toBe(title); expect(rows.length).toBeLessThanOrEqual(3); for (const r of rows) expect(r.length).toBeLessThanOrEqual(18); }
});
