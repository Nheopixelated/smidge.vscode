// Turns the little text drawings below into pixel-art SVG icons.
// Each letter is one pixel; each row is one line of the picture.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'icons');

const C = {
  k: '#1D1230', l: '#CDBFE4', d: '#9D90BC', D: '#6D5E86', x: '#FFFFFF', w: '#FFF0D2', W: '#D9BFA6', s: '#E6C384',
  y: '#FFC95C', Y: '#C98A3C', b: '#B0703F', B: '#8A5238', n: '#4D2C29', o: '#F2934A',
  p: '#9C55DC', P: '#7430B4', Q: '#511E87', m: '#FF6EC7', M: '#C04A8E', t: '#5CC8B8', T: '#2F7F7B', g: '#94C973', G: '#5A8A4E', r: '#F87878'
};

// 16 x 16, so they are sharp in the file list
const icons = {
  // A plain parchment scroll
  file: [
    '................', '..wwwwwwwwwwww..', '..WWWWWWWWWWWW..', '...wwwwwwwwww...', '...wDDDDDwwww...', '...wwwwwwwwww...', '...wDDDDDDDDw...', '...wwwwwwwwww...',
    '...wDDDDDDwww...', '...wwwwwwwwww...', '...wDDDDDDDww...', '...wwwwwwwwww...', '...WWWWWWWWWW...', '..wwwwwwwwwwww..', '..WWWWWWWWWWWW..', '................'
  ],
  // Folders are treasure chests
  folder: [
    '................', '................', '...bbbbbbbbbb...', '..bbbbbbbbbbbb..', '.ybbbbbbbbbbbby.', '.ybBBBBBBBBBBby.', '.ybbbbbbbbbbbby.', '.nnnnnnyynnnnnn.',
    '.yBBBBywwyBBBBy.', '.ybbbbyYYybbbby.', '.ybbbbbyybbbbby.', '.yBBBBBBBBBBBBy.', '.ybbbbbbbbbbbby.', '.YBBBBBBBBBBBBY.', '.nnnnnnnnnnnnnn.', '................'
  ],
  'folder-open': [
    '................', '...bbbbbbbbbb...', '..bbbbbbbbbbbb..', '.ybBBBBBBBBBBby.', '.ynnnnnnnnnnnny.', '.nnnnnyynnnynnn.', '.nnyyywyyywyynn.', '.nyywyyyyyyywyn.',
    '.yYYYYyyyyYYYYy.', '.yBBBBywwyBBBBy.', '.ybbbbyYYybbbby.', '.ybbbbbyybbbbby.', '.yBBBBBBBBBBBBy.', '.YbbbbbbbbbbbbY.', '.nnnnnnnnnnnnnn.', '................'
  ],
  // JavaScript: a golden potion in a round bottle
  js: [
    '......BBBB......', '......bbbb......', '.....llllll.....', '......l..l......', '......l..l......', '.....ll..ll.....', '....l......l....', '...lyyyyyyyyl...',
    '..lyxxyyyyyyyl..', '..lyxyyyyyyyyl..', '..lyyyyyyyyYyl..', '..lyyyyyyyYYyl..', '...lyyyyyYYYl...', '....lYYYYYYl....', '.....llllll.....', '................'
  ],
  // TypeScript: a teal potion in a pointed bottle
  ts: [
    '......BBBB......', '......bbbb......', '.....llllll.....', '......l..l......', '......l..l......', '......l..l......', '.....l....l.....', '.....lttttl.....',
    '....ltxttttl....', '....ltxttttl....', '...ltxttttTtl...', '...lttttttTtl...', '..lttttttttTTl..', '..lTTTTTTTTTTl..', '...llllllllll...', '................'
  ],
  // Web pages: a portal to another world
  html: [
    '................', '.....mmmmmm.....', '...mmMMMMMMmm...', '..mMMQQQQQQMMm..', '..mMQQPPPPQQMm..', '.mMQQPPooPPQQMm.', '.mMQPPoyyoPPQMm.', '.mMQPoyxxyoPQMm.',
    '.mMQPoyxxyoPQMm.', '.mMQPPoyyoPPQMm.', '.mMQQPPooPPQQMm.', '..mMQQPPPPQQMm..', '..mMMQQQQQQMMm..', '...mmMMMMMMmm...', '.....mmmmmm.....', '................'
  ],
  // Styles: a cut gem
  css: [
    '................', '................', '...tttttttttt...', '..txxtttttttTT..', '.txxttttttttTTT.', '.ttttttttttTTTT.', '.TTTTTTTTTTTTTT.', '..ttttTtttTTTT..',
    '...tttTtttTTT...', '....ttTttTTT....', '.....tTttTT.....', '......tttT......', '.......tT.......', '................', '................', '................'
  ],
  // Data: a key
  json: [
    '................', '................', '................', '..yyyyy.........', '.yywyyyy........', '.yyY.Yyyyyyyyyy.', '.yy...yyyyyyyyy.', '.yyY.YyYYYYYYyy.',
    '.yyyyyyY..yy.yy.', '..yyyyY...yy.yy.', '..........YY.YY.', '................', '................', '................', '................', '................'
  ],
  // Notes: a spellbook
  md: [
    '................', '..QPpppppppppp..', '..QPpppppppppp..', '..QPppppyppppp..', '..QPpppyyypppp..', '..QPpyyywyyypp..', '..QPpppyyypppp..', '..QPppyypyyppp..',
    '..QPpppppppppp..', '..QPpppppppppp..', '..QPPPPPPPPPPP..', '..Qwwwwwwwwwww..', '..QWWWWWWWWWWP..', '..QPpppppppppp..', '................', '................'
  ],
  // Python: a friendly snake
  py: [
    '................', '....ggggggg.....', '...ggggggggg....', '...gkgggkggg....', '...gkgggkggg....', '...ggggggggG....', '..rr.gggggG.....', '......ggggG.....',
    '....gggggG......', '..ggggggG....gg.', '.gggGGGG....gggG', '.ggggggggggggggG', '.GgggggggggggGG.', '..GGGGGGGGGGGG..', '................', '................'
  ],
  // Pictures: a framed night scene
  image: [
    '................', '................', '.yyyyyyyyyyyyyy.', '.yQQQQQQQQQQQQy.', '.yQxQQQQQQwwQQy.', '.yQQQQQQQwwwsQy.', '.yQQQQQQQwwssQy.', '.yPPPxPPPPssPPy.',
    '.yPPPPPPPPPPPPy.', '.yPPPTPPPPPPTPy.', '.yPPTTTPPPPTTTy.', '.yPTTTTTPPTTTTy.', '.yTTTTTTTTTTTTy.', '.YYYYYYYYYYYYYY.', '................', '................'
  ],
  // Settings files: a gear
  config: [
    '................', '......llll......', '..ll..llll..ll..', '..llllllllllll..', '...llllllllll...', '...lllDDDDlll...', '.llllD....Dllll.', '.llllD....Dllll.',
    '.ddddD....Ddddd.', '.ddddD....Ddddd.', '...dddDDDDddd...', '...dddddddddd...', '..dddddddddddd..', '..DD..dddd..DD..', '......DDDD......', '................'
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
