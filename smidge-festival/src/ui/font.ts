// "Smidge", the lettering of all normal text: our own alphabet, drawn here pixel by pixel.
// The game turns the drawings into a real font when it starts, so there is no font file to load (VS Code would block it).
// A letter is 7 pixels high, a small one 5, and a tail hangs 2 below the line. At 16px every pixel is 2 screen pixels, at 24px it is 3.
// So text sizes are always 8, 16, 24 or 32: then every pixel stays whole.

// Rows from top to bottom, standing on the line
const STAND: Record<string, string> = {
  A: '.##./#..#/#..#/####/#..#/#..#/#..#', B: '###./#..#/#..#/###./#..#/#..#/###.', C: '.##./#..#/#.../#.../#.../#..#/.##.', D: '###./#..#/#..#/#..#/#..#/#..#/###.',
  E: '####/#.../#.../###./#.../#.../####', F: '####/#.../#.../###./#.../#.../#...', G: '.###/#.../#.../#.##/#..#/#..#/.###', H: '#..#/#..#/#..#/####/#..#/#..#/#..#',
  I: '###/.#./.#./.#./.#./.#./###', J: '..##/...#/...#/...#/...#/#..#/.##.', K: '#..#/#..#/#.#./##../#.#./#..#/#..#', L: '#.../#.../#.../#.../#.../#.../####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#..#/##.#/##.#/#.##/#.##/#..#/#..#', O: '.##./#..#/#..#/#..#/#..#/#..#/.##.', P: '###./#..#/#..#/###./#.../#.../#...',
  Q: '.##./#..#/#..#/#..#/#..#/#.#./.#.#', R: '###./#..#/#..#/###./#.#./#..#/#..#', S: '.###/#.../#.../.##./...#/...#/###.', T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#..#/#..#/#..#/#..#/#..#/#..#/.##.', V: '#...#/#...#/#...#/#...#/.#.#./.#.#./..#..', W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', X: '#..#/#..#/.##./.##./.##./#..#/#..#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '####/...#/..#./..#./.#../#.../####',
  a: '.##./...#/.###/#..#/.###', b: '#.../#.../###./#..#/#..#/#..#/###.', c: '.###/#.../#.../#.../.###', d: '...#/...#/.###/#..#/#..#/#..#/.###', e: '.##./#..#/####/#.../.###',
  f: '.##/#../###/#../#../#../#..', h: '#.../#.../###./#..#/#..#/#..#/#..#', i: '#/./#/#/#/#/#', k: '#.../#.../#..#/#.#./##../#.#./#..#', l: '#./#./#./#./#./#./.#',
  m: '####./#.#.#/#.#.#/#.#.#/#.#.#', n: '###./#..#/#..#/#..#/#..#', o: '.##./#..#/#..#/#..#/.##.', r: '#.##/##../#.../#.../#...', s: '.###/#.../.##./...#/###.', t: '.#./.#./###/.#./.#./.#./.##',
  u: '#..#/#..#/#..#/#..#/.###', v: '#...#/#...#/.#.#./.#.#./..#..', w: '#...#/#.#.#/#.#.#/#.#.#/.#.#.', x: '#..#/#..#/.##./#..#/#..#', z: '####/...#/.##./#.../####',
  0: '.##./#..#/#..#/#..#/#..#/#..#/.##.', 1: '.#./##./.#./.#./.#./.#./###', 2: '.##./#..#/...#/..#./.#../#.../####', 3: '###./...#/...#/.##./...#/...#/###.', 4: '#..#/#..#/#..#/####/...#/...#/...#',
  5: '####/#.../#.../###./...#/...#/###.', 6: '.##./#.../#.../###./#..#/#..#/.##.', 7: '####/...#/...#/..#./..#./.#../.#..', 8: '.##./#..#/#..#/.##./#..#/#..#/.##.', 9: '.##./#..#/#..#/.###/...#/...#/.##.',
  '!': '#/#/#/#/#/./#', '?': '###./...#/...#/.##./.#../..../.#..', '.': '#', ':': '#/././#/.', '-': '###/.../...', '–': '####/..../....', '—': '######/....../......', '+': '..#../..#../#####/..#../..#..', '=': '###/.../###/...',
  '×': '#...#/.#.#./..#../.#.#./#...#', '%': '#...#/#..#./...#./..#../.#.../.#..#/#...#', '&': '.##../#..#./#.#../.#.../#.#.#/#..#./.##.#', '#': '.#.#./#####/.#.#./.#.#./#####/.#.#.', '*': '#.#/.#./#.#/.../...',
  "'": '#/#/././././.', '’': '#/#/././././.', '‘': '#/#/././././.', '"': '#.#/#.#/.../.../.../.../...', '“': '#.#/#.#/.../.../.../.../...', '”': '#.#/#.#/.../.../.../.../...', '·': '#/././.', '•': '##/##/../..', '°': '##/##/../../../../..',
  '/': '..#/..#/.#./.#./.#./#../#..', '\\': '#../#../.#./.#./.#./..#/..#', '<': '..#/.#./#../.#./..#', '>': '#../.#./..#/.#./#..', '$': '..#../.####/#.#../.###./..#.#/####./..#..', '^': '.#./#.#/.../.../.../.../...', '~': '.#.#/#.#./..../....',
  '©': '.#####./#.....#/#..##.#/#.#...#/#..##.#/#.....#/.#####.', '←': '..#../.#.../#####/.#.../..#../.....', '→': '..#../...#./#####/...#./..#../.....', '↑': '..#../.###./#.#.#/..#../..#../..#..', '↓': '..#../..#../..#../#.#.#/.###./..#..', '…': '#.#.#', '|': '#/#/#/#/#/#/#'
};
// These hang 1 or 2 pixels below the line
const HANG: Record<string, [below: number, rows: string]> = {
  g: [2, '.###/#..#/#..#/#..#/.###/...#/.##.'], j: [2, '.#/../.#/.#/.#/.#/.#/.#/#.'], p: [2, '###./#..#/#..#/#..#/###./#.../#...'], q: [2, '.###/#..#/#..#/#..#/.###/...#/...#'], y: [2, '#..#/#..#/#..#/#..#/.###/...#/.##.'],
  ',': [1, '.#/#.'], ';': [1, '.#/../../.#/#.'], _: [1, '####'], '(': [1, '.#/#./#./#./#./#./#./.#'], ')': [1, '#./.#/.#/.#/.#/.#/.#/#.'], '[': [1, '##/#./#./#./#./#./#./##'], ']': [1, '##/.#/.#/.#/.#/.#/.#/##'], '{': [1, '.##/.#./.#./#../.#./.#./.#./.##'], '}': [1, '##./.#./.#./..#/.#./.#./.#./##.'], '@': [1, '.####./#....#/#.##.#/#.##.#/#.###./#...../.####.']
};
// Marks above a letter. É and friends are put together from these
const MARKS: Record<string, string> = { '\u0301': '..#./.#..', '\u0300': '.#../..#.', '\u0302': '.##./#..#', '\u0303': '.#.#/#.#.', '\u0308': '#..#', '\u030a': '.##./.##.' };
const ACCENTED = 'ÀÁÂÃÄÅÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜàáâãäåèéêëñòóôõöùúûü';

export interface Glyph { code: number; wide: number; boxes: [x: number, y: number, w: number][] } // boxes: pixels that touch, from the left, y above the line
const boxesOf = (rows: string, below = 0, lift = 0) => {
  const list = rows.split('/'), boxes: Glyph['boxes'] = [];
  list.forEach((row, i) => { for (const run of row.matchAll(/#+/g)) boxes.push([run.index, list.length - 1 - i - below + lift, run[0].length]); });
  return boxes;
};
export function glyphs(): Glyph[] {
  const list: Glyph[] = [{ code: 32, wide: 2, boxes: [] }, { code: 160, wide: 2, boxes: [] }];
  const add = (ch: string, rows: string, below: number, more: Glyph['boxes'] = []) => list.push({ code: ch.codePointAt(0)!, wide: rows.split('/')[0].length, boxes: [...boxesOf(rows, below), ...more] });
  for (const [ch, rows] of Object.entries(STAND)) add(ch, rows, 0);
  for (const [ch, [below, rows]] of Object.entries(HANG)) add(ch, rows, below);
  for (const ch of ACCENTED) { const [letter, mark] = ch.normalize('NFD'); const rows = letter === 'i' ? STAND.l : STAND[letter]; add(ch, rows, 0, boxesOf(MARKS[mark], 0, rows.split('/').length + 1)); }
  return list.sort((a, b) => a.code - b.code);
}

// ---------- From drawings to a TrueType font ----------
const PX = 128, EM = PX * 8, TOP = 9, BOTTOM = 2; // one pixel, and the space a line of text gets
type Part = ['u8' | 'u16' | 'i16' | 'u32', number];
const u16 = (...n: number[]): Part[] => n.map((x) => ['u16', x]), i16 = (...n: number[]): Part[] => n.map((x) => ['i16', x]), u32 = (...n: number[]): Part[] => n.map((x) => ['u32', x]), text = (s: string): Part[] => [...s].map((c) => ['u8', c.charCodeAt(0)]);
const SIZE = { u8: 1, u16: 2, i16: 2, u32: 4 };
function bytes(parts: Part[]) {
  const out = new Uint8Array(parts.reduce((n, [kind]) => n + SIZE[kind], 0)), view = new DataView(out.buffer);
  let at = 0;
  for (const [kind, n] of parts) { if (kind === 'u8') view.setUint8(at, n); else if (kind === 'u16') view.setUint16(at, n); else if (kind === 'i16') view.setInt16(at, n); else view.setUint32(at, n); at += SIZE[kind]; }
  return out;
}

// Bold: every pixel is half a pixel wider to the right
export function buildFont(bold: boolean): ArrayBuffer {
  const extra = bold ? PX / 2 : 0, list = glyphs(), name = 'Smidge';
  const missing: Glyph = { code: 0, wide: 4, boxes: boxesOf('####/#..#/#..#/#..#/#..#/#..#/####') };
  const all = [missing, ...list], shapes: Uint8Array[] = [], advance: number[] = [], left: number[] = [];
  let maxPoints = 0, maxBoxes = 0, widest = 0;
  for (const g of all) {
    const rects = g.boxes.map(([x, y, w]) => [x * PX, y * PX, (x + w) * PX + extra, (y + 1) * PX]);
    advance.push((g.wide + (g.boxes.length ? 1 : 1)) * PX + extra); widest = Math.max(widest, advance.at(-1)!);
    if (!rects.length) { shapes.push(new Uint8Array(0)); left.push(0); continue; }
    const xMin = Math.min(...rects.map((r) => r[0])), yMin = Math.min(...rects.map((r) => r[1])), xMax = Math.max(...rects.map((r) => r[2])), yMax = Math.max(...rects.map((r) => r[3]));
    left.push(xMin); maxPoints = Math.max(maxPoints, rects.length * 4); maxBoxes = Math.max(maxBoxes, rects.length);
    const points = rects.flatMap(([x0, y0, x1, y1]) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]); // clockwise, so it is filled
    const steps = (axis: 0 | 1) => i16(...points.map((p, i) => p[axis] - (i ? points[i - 1][axis] : 0)));
    const shape = bytes([...i16(rects.length, xMin, yMin, xMax, yMax), ...u16(...rects.map((_, i) => i * 4 + 3), 0), ...points.map((): Part => ['u8', 1]), ...steps(0), ...steps(1)]);
    shapes.push(shape.length % 4 ? bytes([...[...shape].map((n): Part => ['u8', n]), ...Array.from({ length: 4 - (shape.length % 4) }, (): Part => ['u8', 0])]) : shape);
  }
  const places = [0]; for (const s of shapes) places.push(places.at(-1)! + s.length);
  const glyf = new Uint8Array(places.at(-1)!); shapes.forEach((s, i) => glyf.set(s, places[i]));
  // Which character is which glyph: a new stretch whenever the numbers jump
  const runs: [from: number, to: number, first: number][] = [];
  list.forEach((g, i) => { const last = runs.at(-1); if (last && last[1] === g.code - 1) last[1]++; else runs.push([g.code, g.code, i + 1]); });
  const n = runs.length + 1, power = 2 ** Math.floor(Math.log2(n));
  const map = [...u16(4, 16 + n * 8, 0, n * 2, power * 2, Math.log2(power), (n - power) * 2), ...u16(...runs.map((r) => r[1]), 0xffff, 0), ...u16(...runs.map((r) => r[0]), 0xffff), ...u16(...runs.map((r) => (r[2] - r[0]) & 0xffff), 1), ...u16(...Array<number>(n).fill(0))];
  const names: [number, string][] = [[1, name], [2, bold ? 'Bold' : 'Regular'], [3, `${name} ${bold ? 'Bold' : 'Regular'}`], [4, `${name} ${bold ? 'Bold' : 'Regular'}`], [6, `${name}-${bold ? 'Bold' : 'Regular'}`]];
  let at = 0; const records = names.flatMap(([id, s]) => { const r = u16(3, 1, 0x409, id, s.length * 2, at); at += s.length * 2; return r; });
  const codes = list.map((g) => g.code), up = TOP * PX, down = BOTTOM * PX;
  const tables: [string, Uint8Array][] = [
    ['OS/2', bytes([...u16(4), ...i16(Math.round(widest / 2)), ...u16(bold ? 700 : 400, 5, 0), ...i16(PX * 4, PX * 4, 0, PX, PX * 4, PX * 4, 0, PX * 4, PX, PX * 3, 0), ...Array.from({ length: 10 }, (): Part => ['u8', 0]), ...u32(3, 0, 0, 0), ...text('SMDG'), ...u16(bold ? 0x20 : 0x40, codes[0], Math.min(0xffff, codes.at(-1)!)), ...i16(up, -down, 0), ...u16(up, down), ...u32(1, 0), ...i16(PX * 5, PX * 7), ...u16(0, 32, 1)])],
    ['cmap', bytes([...u16(0, 1, 3, 1), ...u32(12), ...map])],
    ['glyf', glyf],
    ['head', bytes([...u32(0x10000, 0x10000, 0, 0x5f0f3cf5), ...u16(3, EM), ...u32(0, 0, 0, 0), ...i16(0, -down, widest, up), ...u16(bold ? 1 : 0, 8), ...i16(2, 1, 0)])],
    ['hhea', bytes([...u32(0x10000), ...i16(up, -down, 0), ...u16(widest), ...i16(0, 0, widest, 1, 0, 0, 0, 0, 0, 0, 0), ...u16(all.length)])],
    ['hmtx', bytes(all.flatMap((_, i) => [...u16(advance[i]), ...i16(left[i])]))],
    ['loca', bytes(u32(...places))],
    ['maxp', bytes([...u32(0x10000), ...u16(all.length, maxPoints, maxBoxes, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)])],
    ['name', bytes([...u16(0, names.length, 6 + names.length * 12), ...records, ...names.flatMap(([, s]) => u16(...[...s].map((c) => c.charCodeAt(0))))])],
    ['post', bytes([...u32(0x30000, 0), ...i16(-PX, PX), ...u32(0, 0, 0, 0, 0)])]
  ];
  const sum = (b: Uint8Array) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + (((b[i] << 24) | ((b[i + 1] ?? 0) << 16) | ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0)) >>> 0)) >>> 0; return s; };
  let place = 12 + tables.length * 16;
  const head: Part[] = [...u32(0x10000), ...u16(tables.length, 128, 3, tables.length * 16 - 128)], where: number[] = [];
  for (const [tag, data] of tables) { where.push(place); head.push(...text(tag), ...u32(sum(data), place, data.length)); place += Math.ceil(data.length / 4) * 4; }
  const file = new Uint8Array(place); file.set(bytes(head)); tables.forEach(([, data], i) => file.set(data, where[i]));
  new DataView(file.buffer).setUint32(where[3] + 8, (0xb1b0afba - sum(file)) >>> 0);
  return file.buffer;
}

// Without it the game still works, in the plain letters of the computer
export function loadFont() {
  try { for (const bold of [false, true]) document.fonts.add(new FontFace('Smidge', buildFont(bold), { weight: bold ? '600 900' : '100 500' })); } catch (error) { console.warn('The pixel lettering did not load', error); }
}
