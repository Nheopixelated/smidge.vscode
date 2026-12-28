// Chunky pixel lettering, drawn from the same alphabet style as the Cursed Arcade.
import { memo } from 'react';

export const FONT: Record<string, string> = {
  A: '.##./#..#/####/#..#/#..#', B: '###./#..#/###./#..#/###.', C: '.###/#.../#.../#.../.###', D: '###./#..#/#..#/#..#/###.',
  E: '####/#.../###./#.../####', F: '####/#.../###./#.../#...', G: '.###/#.../#.##/#..#/.###', H: '#..#/#..#/####/#..#/#..#',
  I: '###/.#./.#./.#./###', J: '..##/...#/...#/#..#/.##.', K: '#..#/#.#./##../#.#./#..#', L: '#.../#.../#.../#.../####',
  M: '#...#/##.##/#.#.#/#...#/#...#', N: '#..#/##.#/#.##/#..#/#..#', O: '.##./#..#/#..#/#..#/.##.', P: '###./#..#/###./#.../#...',
  Q: '.##./#..#/#..#/#.#./.#.#', R: '###./#..#/###./#.#./#..#', S: '.###/#.../.##./...#/###.', T: '###/.#./.#./.#./.#.',
  U: '#..#/#..#/#..#/#..#/.##.', V: '#...#/#...#/#...#/.#.#./..#..', W: '#...#/#...#/#.#.#/##.##/#...#', X: '#..#/#..#/.##./#..#/#..#',
  Y: '#...#/.#.#./..#../..#../..#..', Z: '####/...#/.##./#.../####', 0: '.##./#..#/#..#/#..#/.##.', 1: '.#./##./.#./.#./###',
  2: '###./...#/.##./#.../####', 3: '###./...#/.##./...#/###.', 4: '#..#/#..#/####/...#/...#', 5: '####/#.../###./...#/###.',
  6: '.##./#.../###./#..#/.##.', 7: '####/...#/..#./.#../.#..', 8: '.##./#..#/.##./#..#/.##.', 9: '.##./#..#/.###/...#/.##.',
  '!': '#/#/#/./#', '.': '././././#', ',': '../../../.#/#.', '%': '#...#/...#./..#../.#.../#...#', '-': '.../.../###/.../...', "'": '#/#/././.',
  ' ': '../../../../..', '×': '.../#.#/.#./#.#/...', '?': '###./...#/.##./..../.#..', ':': './#/./#/.', '+': '.../.#./###/.#./...', '&': '.#../#.#./.#../#.#./.#.#', '/': '..#/..#/.#./#../#..', '(': '.#/#./#./#./.#', ')': '#./.#/.#/.#/#.'
};

// The alphabet has no accents or curly marks, so É becomes E
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').toUpperCase();

export const PixelText = memo(function PixelText({ text, className = '' }: { text: string; className?: string }) {
  let x = 0, d = '';
  for (const ch of plain(text)) {
    const rows = (FONT[ch] ?? FONT['?']).split('/');
    rows.forEach((row, y) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') { let n = 1; while (row[i + n] === '#') n++; d += `M${x + i} ${y}h${n}v1h-${n}z`; i += n; }
    });
    x += rows[0].length + 1;
  }
  return (
    <svg className={`pixel ${className}`} viewBox={`0 0 ${Math.max(1, x - 1)} 5`} style={{ width: `${Math.max(1, x - 1) / 5}em` }} role="img" aria-label={text} shapeRendering="crispEdges">
      {/* The shadow is simply a second copy, which is cheaper to draw than a CSS shadow. */}
      <path className="pixel-shadow" d={d} transform="translate(0 0.34)" />
      <path d={d} fill="currentColor" />
    </svg>
  );
});

// A long title in as few lines as fit, about equally long. most: letters in one line
export function rowsOf(text: string, most: number) {
  const fill = (width: number) => { const rows: string[] = []; for (const word of text.split(' ')) { const last = rows.at(-1); if (last !== undefined && last.length + 1 + word.length <= width) rows[rows.length - 1] = `${last} ${word}`; else rows.push(word); } return rows; };
  const best = fill(most); let width = Math.ceil(text.length / best.length);
  while (width < most && fill(width).length > best.length) width++;
  return fill(width);
}
export const Lines = ({ text, most }: { text: string; most: number }) => <span className="lines">{rowsOf(text, most).map((row, i) => <PixelText key={i} text={row} />)}</span>;
