// "Developed by Nheopix": a soft box in bands of color. The intro builds it out of blocks, the menus wear a small one in the corner.
export const BANDS = ['#5b36b0', '#7a50cf', '#9d74e6', '#ffab6b']; // from top to bottom. The last one is a narrow strip
// Small letters, only the ones that are needed. 9 rows: 7 above the line and 2 below it
export const SOFT: Record<string, string> = {
  D: '###./#..#/#..#/#..#/#..#/#..#/###.', N: '#...#/##..#/##..#/#.#.#/#..##/#..##/#...#', b: '#.../#.../###./#..#/#..#/#..#/###.', d: '...#/...#/.###/#..#/#..#/#..#/.###', h: '#.../#.../###./#..#/#..#/#..#/#..#',
  e: '..../..../.##./#..#/####/#.../.###', i: '#/./#/#/#/#/#', l: '#/#/#/#/#/#/#', o: '..../..../.##./#..#/#..#/#..#/.##.', p: '..../..../###./#..#/#..#/#..#/###./#.../#...', v: '...../...../#...#/#...#/.#.#./.#.#./..#..', x: '..../..../#..#/#..#/.##./#..#/#..#', y: '..../..../#..#/#..#/#..#/#..#/.###/...#/###.', ' ': '..'
};
const letters = (text: string, x: number, y: number) => {
  let d = '';
  for (const ch of text) { const rows = SOFT[ch].split('/'); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') d += `M${x + i} ${y + j}h1v1h-1z`; }); x += rows[0].length + 1; }
  return d;
};
const BOX = 'M2 0h65v1h1v1h1v23h-1v1h-1v1h-65v-1h-1v-1h-1v-23h1v-1h1z';
const FIRST = letters('Developed by', 7, 3), NAME = letters('Nheopix', 7, 14);

export const MadeBy = ({ on }: { on: string }) => (
  <p className={`made-by with-${on}`}><span className="unseen">Developed by Nheopix</span>
    <svg viewBox="0 0 69 29" width="138" height="58" aria-hidden="true" shapeRendering="crispEdges">
      <path d={BOX} transform="translate(0 2)" fill="#0a0611" /><path d={BOX} fill={BANDS[2]} />
      <path d="M2 0h65v1h1v1h1v7h-69v-7h1v-1h1z" fill={BANDS[0]} /><path d="M0 9h69v4h-69z" fill={BANDS[1]} /><path d="M0 24h69v1h-1v1h-1v1h-65v-1h-1v-1h-1z" fill={BANDS[3]} />
      <path d={FIRST + NAME} transform="translate(0 1)" fill="#1d1330" opacity="0.55" /><path d={FIRST + NAME} fill="#fff6e4" /></svg></p>
);
