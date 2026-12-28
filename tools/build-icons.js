// Turns the little text drawings below into pixel-art SVG icons.
// Each letter is one pixel; each row is one line of the picture.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'icons');

const C = {
  k: '#3A2763', p: '#A855F7', P: '#7A35C4', g: '#B6FF65', G: '#6FBF3A',
  m: '#FF4FD8', M: '#B52C97', c: '#55EFFF', C: '#2AA5B8', y: '#FFD166',
  o: '#FF9F5A', O: '#C96A30', w: '#F1EBFF', l: '#C9BCEB', d: '#8F82B8',
  b: '#B0744A', B: '#7C4A2D', r: '#FF5C86'
};

const icons = {
  // A plain parchment scroll
  file: [
    '............', '..llllll....', '..lwwwwll...', '..lwwwwlll..', '..lwwwwwwl..', '..lwddddwl..',
    '..lwwwwwwl..', '..lwddddwl..', '..lwwwwwwl..', '..lwdddwwl..', '..llllllll..', '............'
  ],
  // Folders are treasure chests
  folder: [
    '............', '............', '..bbbbbbbb..', '.bBbbbbbbBb.', '.bBbbbbbbBb.', '.yyyyyyyyyy.',
    '.BBBByyBBBB.', '.bBbbyybbBb.', '.bBbbbbbbBb.', '.bBbbbbbbBb.', '.BBBBBBBBBB.', '............'
  ],
  'folder-open': [
    '..bbbbbbbb..', '.bBBBBBBBBb.', '.bBkkkkkkBb.', '.yyyyyyyyyy.', '..gyygyyyg..', '.yyygyygyyy.',
    '.BBBByyBBBB.', '.bBbbyybbBb.', '.bBbbbbbbBb.', '.bBbbbbbbBb.', '.BBBBBBBBBB.', '............'
  ],
  // JavaScript: a golden potion
  js: [
    '....bbbb....', '....llll....', '.....ll.....', '.....ll.....', '....lwwl....', '...lwyyll...',
    '..lyyyyyyl..', '..lywyyyyl..', '..lyyyywyl..', '..lyyyyyyl..', '...llllll...', '............'
  ],
  // TypeScript: a cyan potion
  ts: [
    '....bbbb....', '....llll....', '.....ll.....', '.....ll.....', '....lwwl....', '...lwccll...',
    '..lccccccl..', '..lcwccccl..', '..lccccwcl..', '..lccccccl..', '...llllll...', '............'
  ],
  // Web pages: a glowing portal
  html: [
    '............', '...mmmmmm...', '..mMMMMMMm..', '.mMoooooMMm.', '.mMoyyyoMMm.', '.mMoywyooMm.',
    '.mMoyyyooMm.', '.mMooooooMm.', '.mMMooooMMm.', '..mMMMMMMm..', '...mmmmmm...', '............'
  ],
  // Styles: a gem
  css: [
    '............', '............', '...cccccc...', '..cwwccccC..', '.cwwccccccC.', '.CCCCCCCCCC.',
    '..cwcccccC..', '...cwcccC...', '....cccC....', '.....cC.....', '............', '............'
  ],
  // Data: a key
  json: [
    '............', '....yyyy....', '...yy..yy...', '...y....y...', '...yy..yy...', '....yyyy....',
    '.....yy.....', '.....yy.....', '.....yyyy...', '.....yy.....', '.....yyyy...', '............'
  ],
  // Notes: a spellbook
  md: [
    '............', '..pppppppp..', '..pPPPPPPp..', '..pPPyyPPp..', '..pPyyyyPp..', '..pPPyyPPp..',
    '..pPPPPPPp..', '..pPPPPPPp..', '..pppppppp..', '..pwwwwwww..', '..pppppppp..', '............'
  ],
  // Python: a friendly snake
  py: [
    '............', '...gggg.....', '..gkggkg....', '..gggggg....', '..rGgggg....', '....ggg.....',
    '...ggg...g..', '..ggg...gg..', '..gggggggg..', '..GggggggG..', '...GGGGGG...', '............'
  ],
  // Pictures: a framed night scene
  image: [
    '............', '.yyyyyyyyyy.', '.ykkkkkkkky.', '.ykkkkkwwky.', '.yklkkkwwky.', '.ykkkkkkkky.',
    '.ykkkGkkkky.', '.ykkGgGkGky.', '.yGGgggGgGy.', '.yyyyyyyyyy.', '............', '............'
  ],
  // Settings files: a gear
  config: [
    '............', '.....ll.....', '..l.llll.l..', '..llllllll..', '...llddll...', '.llld..dlll.',
    '.llld..dlll.', '...llddll...', '..llllllll..', '..l.llll.l..', '.....ll.....', '............'
  ]
};

const ghost = [
  '....XXXXXXXX....', '..XXXXXXXXXXXX..', '.XXXXXXXXXXXXXX.', '.XXXXXXXXXXXXXX.',
  '.XXX..XXXX..XXX.', '.XXX..XXXX..XXX.', '.XXX..XXXX..XXX.', '.XXXXXXXXXXXXXX.',
  '.XXXXXXXXXXXXXX.', '.XXXXX....XXXXX.', '.XXXXXXXXXXXXXX.', '.XXXXXXXXXXXXXX.',
  '.XXXXXXXXXXXXXX.', '.XXXXXXXXXXXXXX.', '.XX.XXX..XXX.XX.', '.X...X....X...X.'
];

function svg(rows, colorOf) {
  const w = rows[0].length;
  const h = rows.length;
  let out = '';
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`Row ${y} is ${row.length} wide, expected ${w}: ${row}`);
    for (let x = 0; x < w;) {
      const ch = row[x];
      let n = 1;
      while (x + n < w && row[x + n] === ch) n++;
      if (ch !== '.') {
        const color = colorOf(ch);
        if (!color) throw new Error(`Unknown colour "${ch}"`);
        out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${color}"/>`;
      }
      x += n;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${out}</svg>\n`;
}

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.join(root, 'media'), { recursive: true });
for (const [name, rows] of Object.entries(icons)) {
  fs.writeFileSync(path.join(outDir, `${name}.svg`), svg(rows, (ch) => C[ch]));
}
fs.writeFileSync(path.join(root, 'media', 'arcade.svg'), svg(ghost, () => '#C9BCEB'));

const map = (icon, list) => Object.fromEntries(list.map((x) => [x, icon]));
const theme = {
  iconDefinitions: Object.fromEntries(Object.keys(icons).map((n) => [n, { iconPath: `./${n}.svg` }])),
  file: 'file',
  folder: 'folder',
  folderExpanded: 'folder-open',
  rootFolder: 'folder',
  rootFolderExpanded: 'folder-open',
  fileExtensions: {
    ...map('js', ['js', 'jsx', 'mjs', 'cjs']),
    ...map('ts', ['ts', 'tsx', 'mts', 'cts', 'd.ts']),
    ...map('html', ['html', 'htm', 'vue', 'svelte', 'astro']),
    ...map('css', ['css', 'scss', 'sass', 'less']),
    ...map('json', ['json', 'jsonc', 'yaml', 'yml', 'toml', 'csv', 'xml']),
    ...map('md', ['md', 'mdx', 'markdown']),
    ...map('py', ['py', 'pyw', 'ipynb']),
    ...map('image', ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico', 'bmp']),
    ...map('config', ['env', 'ini', 'cfg', 'conf', 'lock', 'ps1', 'bat', 'cmd', 'sh'])
  },
  fileNames: map('config', ['.gitignore', '.env', '.env.local', '.editorconfig', '.npmrc', '.vscodeignore', 'dockerfile']),
  // Untitled/unsaved files have no extension yet, so match by language too.
  languageIds: {
    javascript: 'js', javascriptreact: 'js', typescript: 'ts', typescriptreact: 'ts', html: 'html',
    css: 'css', scss: 'css', less: 'css', json: 'json', jsonc: 'json', yaml: 'json', markdown: 'md', python: 'py'
  }
};
fs.writeFileSync(path.join(outDir, 'icon-theme.json'), JSON.stringify(theme, null, 2) + '\n');
console.log(`Drew ${Object.keys(icons).length} icons.`);
