// The dashboard, used both in the side panel and in the big Lobby tab.
// Everything that comes from your project is added as plain text, never as HTML.
(function () {
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  const lobby = document.body.dataset.place === 'lobby';
  const twoColumns = window.matchMedia('(min-width: 900px)'); // only the Lobby gets that wide
  const memory = { tab: 'now', open: {}, ...vscode.getState() };
  const draft = { quest: '', size: 'small', boss: '' };
  let state = null;
  let shown = '';
  let mascot = null;
  let scene = null;

  const remember = () => vscode.setState(memory);
  function act(name, value) {
    if (name === 'tab') {
      memory.tab = value;
      remember();
      render(true);
    } else {
      vscode.postMessage({ type: 'do', name, value });
    }
  }

  // ---------- Small pictures, one letter for one pixel. Rows of 8 are half a picture: the other half is mirrored ----------
  const INK = {
    k: '#1d1230', w: '#fff0d2', W: '#cdb59b', g: '#ffc95c', G: '#c98a2b', o: '#ff9a4a', p: '#ff6ec7', P: '#a83a86', t: '#5cc8b8', T: '#2f7f78',
    r: '#d9534a', R: '#7c2430', b: '#7b4a38', B: '#4d2c29', l: '#c08a5e', v: '#9d86c4', V: '#5a4886', m: '#baaace', s: '#e0763f', S: '#a94c22',
    c: '#ff9aa8', u: '#8b4fd6', U: '#5a2a9a'
  };
  const ART = {
    play: ['...pp...........', '...pppp.........', '...pwpppp.......', '...pwwpppp......', '...pwwwpppppp...', '...pwwwpppppppp.', '...pwwwppppppppp', '...pwwwppppppppP', '...pwwwpppppppP.', '...pwwwpppppP...', '...pwwppppP.....', '...pwppppP......', '...ppppP........', '...PPP..........'],
    scroll: ['..llllll', '.lWwwwww', '.lWwwwww', '..lwwwww', ['...wkkkkwkkkww..'], ['...wwwwwwwwwww..'], ['...wkkkkkkkwww..'], ['...wwwwwwwwwww..'], ['...wkkkkwwrrww..'], ['...wwwwwwwrrww..'], ['...wkkkwwwrrww..'], '..lwwwww', '.lWwwwww', '.lWwwwww', '..llllll'].flat(),
    chat: ['..wwwwww', '.wwwwwww', '.wwwwwww', '.wwkkkkkkkkkwww.', '.wwwwwww', '.wwkkkkkkwwwwww.', '.wwwwwww', '.wwwwwww', '..WWWWWW', '....www.........', '....ww..........', '....W...........'],
    folder: ['..GGGGG.........', '.GgggggGGGGGGG..', '.GGGGGGGGGGGGG..', '.GwwwwwwwwwwwG..', '.gggggggggggggg.', '.gwwwwwwwwwwwwg.', '.gggggggggggggg.', '.gggggggggggggg.', '.gggggggggggggg.', '.gggggggggggggg.', '.GGGGGGGGGGGGGG.'],
    hat: ['.........uuu....', '........uuuug...', '.......uuuuUgg..', '.......uuuU..g..', '......uuuuU.....', '......ugguUU....', '.....uugguuU....', '.....uuuuuuUU...', '....gggggggggg..', '....ggGwwGgggg..', '..uuuuuuuuuuuuu.', '.uuuuuuuuuuuuuuu', '.UUUUUUUUUUUUUUU'],
    box: ['.......l', '.....lll', '...lllll', '..lllllw', '..blllww', '..bbblww', '..bbbbbwwBBBBB..', '..bbbbbbbBBBBB..', '..bbbbbbbBBBBB..', '..bbbbbbbBBBBB..', '..bbbbbbbBBBBB..', '...bbbbbbBBBB...', '.....bbbbBB.....', '.......bB.......'],
    bug: ['....m...', '.....m..', '.....vvv', '....vwkv', '....vvvv', '.m.rrrrk', '..mrrrrk', '...rkkrk', '.mmrkkrk', '...rrrrk', '...rrkrk', '..mrrrrk', '.m..rrrk', '.....rrk'],
    window: ['.vvvvvvvvvvvvvv.', '.vrvgvtvvvvvvvv.', '.vvvvvvvvvvvvvv.', '.vwwwwwwwwwwwwv.', '.vwttttwwkkkkwv.', '.vwttttwwwwwwwv.', '.vwttttwwkkkwwv.', '.vwwwwwwwwwwwwv.', '.vwkkkkkkkkkwwv.', '.vwwwwwwwwwwwwv.', '.vvvvvvvvvvvvvv.'],
    glass: ['..bbbbbb', '..llllll', '...mwwww', '...mgggg', '...mgggg', '....mggg', '.....mgg', '......mg', '......mg', '.....mwg', '....mwwg', '...mwwgg', '...mwggg', '...mgggg', '..llllll', '..bbbbbb'],
    disk: ['.tttttttttttt...', '.tTmmmmmmmmTtt..', '.tTmmmmmkkmTttt.', '.tTmmmmmkkmTttt.', '.tTmmmmmmmmTttt.', '.tTTTTTTTTTTttt.', '.tttttttttttttt.', '.ttwwwwwwwwwwtt.', '.ttwkkkkkkkwwtt.', '.ttwwwwwwwwwwtt.', '.ttwkkkkkwwwwtt.', '.ttwwwwwwwwwwtt.', '.TTTTTTTTTTTTTT.'],
    star: ['.......g', '.......g', '......gg', '......gg', '.ggggggw', '..gggwww', '...ggwww', '....gwww', '....ggww', '...ggggg', '...gggGG', '..ggGG..', '..gG....'],
    // What Claude does
    thinking: ['.....wwww.......', '...wwwwwwwwww...', '..wwwwwwwwwwww..', '.wwwwwwwwwwwwww.', '.wwwkkwkkwkkwww.', '.wwwkkwkkwkkwww.', '.wwwwwwwwwwwwww.', '..WWwwwwwwwwWW..', '....WWWWWWWW....', '................', '...ww...........', '...ww...........', '.w..............'],
    coding: ['..wwwwwwwwww....', '..wwwwwwwwww.pp.', '..wkkkkkkww.gppp', '..wwwwwwww.gggp.', '..wkkkkww.gggG..', '..wwwwww.gggG...', '..wkkkw.gggG....', '..wwwww.ggG.....', '..wkkww.kG......', '..wwwwwwwwww....', '..wkkkkkkkww....', '..wwwwwwwwww....', '..WWWWWWWWWW....'],
    waiting: ['..wwwwww', '.wwwwrrrrrrwwww.', '.wwwrrrwwrrrwww.', '.wwwwwwwwrrrwww.', '.wwwwwwwrrrwwww.', '.wwwwwwrrrwwwww.', '.wwwwwwwwwwwwww.', '.wwwwwwrrwwwwww.', '.wwwwwwwwwwwwww.', '..WWWWWW', '....www.........', '....ww..........', '....W...........'],
    idle: ['.....gggg..mmmm.', '...ggggg.....m..', '..ggggg.....m...', '..gggg.....mmmm.', '.ggggg..........', '.gggg..mmm......', '.gggg....m......', '.ggggg..m.......', '.gggggg.mmm..g..', '..gggggg...ggg..', '..gggggggggggg..', '...ggggggggGG...', '.....GGGGGG.....'],
    plug: ['......mm..mm....', '......mm..mm....', '......mm..mm....', '....tttttttttt..', '....twtttttttt..', '....twttttttTt..', '.....tttttttt...', '......TTTTTT....', '........TT......', '........tt......', '..tttttttt......', '.ttt............', '.tt.............'],
    // Trophies
    coin: ['.....ggg', '...ggwww', '..gwwggg', '..gwgggG', '.gwgggGG', '.gwggGGG', '.gwgggGG', '.gwggggG', '.gwggggG', '.gwggGGG', '..gwgggg', '..gGgggg', '...GGggg', '.....GGG'],
    flame: ['........r.......', '.......rr.......', '......rrr..r....', '......roor.r....', '...r.rrooorr....', '...rrrooooorr...', '..rrroooooorr...', '..rroooggoorrr..', '..rroogggoorrr..', '..rroogwggoorr..', '..rroogwwgoorr..', '...rroowwgorr...', '....rrowwoorr...', '......rrrr......'],
    gear: ['......mm', '......mm', '..mm.mmm', '..mmmmmm', '...mmmvv', '...mmv..', '.mmmmv..', '.mmmmv..', '.vvvmv..', '...mmv..', '...mmmmm', '..mmmmmm', '..vv.mmm', '......mm', '......vv'],
    sword: ['.............ww.', '............wwm.', '...........wwm..', '..........wwm...', '.........wwm....', '........wwm.....', '..g....wwm......', '..gg..wwm.......', '...ggwwm........', '....ggm.........', '....bggg........', '...bb..gg.......', '..bb............', '.gb.............', '.gg.............'],
    broom: ['.............ll.', '............lb..', '...........lb...', '..........lb....', '.........lb.....', '........lb......', '.......lb.......', '....rrrrb.......', '...grrrrr.......', '..ggGgrrr.......', '..gGggGrr.......', '.ggggGgg........', '.gGggGg.........', '.ggGgg..........', '..gg............'],
    shield: ['.mmm...m', '.mttmmmm', '.mwttttt', '.mwttttw', '.mwtttww', '.mwttwww', '.mwttttw', '.mwttttw', '.mTttttt', '..mTtttt', '..mTTttt', '...mTTtt', '....mTTT', '.....mmT', '.......m'],
    slot: ['.......g', '......gw', '......gw', '......gg', '.......G', '........', '..rrrrrr', '..rrkkkk', '..rrrrrr', '..rwwrrrrrrggr..', '..rwwrrrrrrggr..', '..rrrrrr', '..RRRRRR', '..RRRRRR'],
    flat: ['.....uuu', '...ggggg', '.uuuuuuu', '.UUUUUUU', '..ssssss', '.ssksksssskskss.', '.ssskssssssksss.', '.ssksksssskskss.', '.sccsssk', '.sssssss', '.SSSSSSS', '..SS..SS'],
    bee: ['.......ww..ww...', '......wwwwwwww..', '......wwwwwww...', '.......wwwww....', '...ggggkkggkk...', '..gggggkkggkkg..', '..gkgggkkggkkgkk', '..gggggkkggkkgk.', '..gcgggkkggkkg..', '...GGGGkkGGkk...'],
    wand: ['..........g.....', '..........g.....', '.........gwg....', '.......ggwwwgg..', '........gwwwg...', '........ggggg...', '.......lgg.gg...', '......lb........', '.....lb.....t...', '....lb.....twt..', '...lb...p...t...', '..lb...pwp......', '.lb.....p.......', '.b..............'],
    crown: ['.......g', '.......g', '.g....gg', '.gg...gg', '.ggg.ggg', '.ggggggg', '.gwggggg', '.gwggggr', '.gwggggr', '.ggggggg', '.GGGGGGG', '.ggggggg', '.GGGGGGG'],
    cup: ['...ggggg', '.gggwggg', '.g.gwggg', '.g.gwggg', '.gggwggg', '...Ggggg', '....Gggg', '.....Ggg', '......gG', '......gG', '....bbbb', '...bbbbb', '...BBBBB'],
    // Bosses and project cartridges: X and x get their own color
    ghost: ['.....XXX', '...XXXXX', '..XXXXXX', '..XXXXXX', '.XXwwwXX', '.XXwkkXX', '.XXwkkXX', '.XXwwwXX', '.XXXXXXX', '.XXXXkkk', '.XXXXkkk', '.xXXXXkk', '.xXXXXXX', '.xXXxxXX', '.xx...xX'],
    beast: ['.w......', '.ww..XXX', '..wwXXXX', '..XXXXXX', '.XXkkXXX', '.XXggkXX', '.XXggkXX', '.XXXXXXX', '.XXkkkkk', '.XXwkwkw', '.XXkkkkk', '.xXXwXwX', '..xXXXXX', '...xxXXX', '..xxx.xx'],
    blob: ['......XX', '...XXXXX', '..XXXXXX', '.XXXXwww', '.XXXwwkk', '.XXXwwkk', '.XXXXwww', '.XXXXXXX', 'XXXXXXXX', 'XXkkkkkk', 'XXkwkwkw', 'xXXkkkkk', 'xXXXXXXX', 'xxXXxxXX', '.x...x.x'],
    cartridge: ['..mmmmmm', '.mvvvvvv', '.mvVvVvV', '.mvvvvvv', '.mvwwwww', '.mvwXXXX', '.mvwXXXw', '.mvwXXww', '.mvwXXXw', '.mvwxxxx', '.mvwwwww', '.mvvvvvv', '.mmmvvvv', '...vVvVv']
  };
  const MARKS = { // 7 pixels wide, in one color
    play: ['.#.....', '.###...', '.#####.', '.######', '.#####.', '.###...', '.#.....'], check: ['.......', '......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
    new: ['.......', '...#...', '...#...', '.#####.', '...#...', '...#...', '.......'], edited: ['.....#.', '....###', '...###.', '..###..', '.###...', '.##....', '#......'],
    deleted: ['.......', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '.......'], hammer: ['.#####.', '#######', '.#####.', '...#...', '...#...', '...#...', '...#...'],
    heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
  };
  // ---------- end of art

  // ---------- Small building blocks ----------
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key === 'class') node.className = value;
      else if (key === 'value' || key === 'checked') node[key] = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat(Infinity)) if (child || child === 0) node.append(child);
    return node;
  }
  // data-act names the button, so the keyboard stays on it when the page is redrawn
  const button = (label, name, value, kind, extra) => el('button', { class: kind, 'data-act': `${name} ${JSON.stringify(value) || ''}`, onclick: () => act(name, value), ...extra }, label);
  const p = (text, cls) => el('p', { class: cls }, text);
  const row = (...items) => el('div', { class: 'row' }, items);
  const card = (title, cls, ...children) => el('section', { class: `group card ${cls || ''}` }, title && el('h2', null, title), children);
  const group = (title, cls, ...children) => el('section', { class: `group ${cls || ''}` }, title && el('h2', null, title), children);
  const steps = (list) => el('ol', { class: 'steps' }, list.map((s) => el('li', null, s)));
  const list = (cls, items) => el('ul', { class: cls, role: 'list' }, items);

  function ago(time) {
    const s = Math.max(0, (Date.now() - time) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    const days = Math.floor(s / 86400);
    return days === 1 ? 'yesterday' : `${days} days ago`;
  }
  function until(time) {
    const min = Math.ceil((time - Date.now()) / 60000);
    if (min <= 0) return 'has reset since then';
    if (min < 60) return `resets in ${min} min`;
    if (min < 1440) return `resets in ${Math.floor(min / 60)} h ${min % 60} min`;
    const days = Math.round(min / 1440);
    return `resets in ${days} ${days === 1 ? 'day' : 'days'}`;
  }
  const short = (n) => (n < 1000 ? String(n) : n < 999500 ? `${(n / 1000).toFixed(n < 10000 ? 1 : 0)}K` : `${(n / 1e6).toFixed(1)}M`);
  const when = (time) => el('span', { class: 'when', 'data-time': time }, ago(time));

  // ---------- Pictures ----------
  // An empty picture of w x h squares, where each square is px pixels on the screen
  function sheet(w, h, px) {
    const canvas = el('canvas', { class: 'pixels', width: w, height: h, 'aria-hidden': 'true' });
    canvas.style.width = `${w * px}px`;
    canvas.style.height = `${h * px}px`;
    return canvas;
  }
  function stamp(c, rows, x, y, color) {
    rows.forEach((line, j) => [...(line.length === 8 ? line + [...line].reverse().join('') : line)].forEach((ch, i) => {
      const paint = color(ch);
      if (paint) { c.fillStyle = paint; c.fillRect(x + i, y + j, 1, 1); }
    }));
  }
  // X and x in a picture: the same words always give the same colors
  const PAIRS = [['#5cc8b8', '#2f7f78'], ['#ff6ec7', '#a83a86'], ['#ff9a4a', '#b8541f'], ['#8b4fd6', '#5a2a9a'], ['#d9534a', '#7c2430'], ['#7fb2ff', '#3f66b0'], ['#8fd46a', '#4a8a3e']];
  const number = (text) => [...String(text)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const inks = (word) => { const [X, x] = PAIRS[(number(word) >>> 5) % PAIRS.length]; const own = { ...INK, X, x }; return (ch) => own[ch]; };

  const picture = (name, px, word = '') => {
    const rows = ART[name], canvas = sheet(16, rows.length, px);
    stamp(canvas.getContext('2d'), rows, 0, 0, inks(word));
    return canvas;
  };
  const mark = (name, color, px = 2) => {
    const canvas = sheet(7, MARKS[name].length, px);
    canvas.classList.add('mark');
    stamp(canvas.getContext('2d'), MARKS[name], 0, 0, (ch) => ch === '#' && color);
    return canvas;
  };
  // A picture in a spotlight, like the things in the shop. Locked things only show their shape
  function tile(name, px, { word = '', wall = ['#33204f', '#4a3173'], locked = false } = {}) {
    const canvas = sheet(24, 24, px), c = canvas.getContext('2d'), rows = ART[name], ink = inks(word);
    c.fillStyle = locked ? '#241a38' : wall[0];
    c.fillRect(0, 0, 24, 24);
    if (!locked) for (let y = 0; y < 24; y += 2) { const half = Math.round(Math.sqrt(121 - (y - 11) ** 2) / 2) * 2; c.fillStyle = wall[1]; c.fillRect(12 - half, y, half * 2, 2); }
    stamp(c, rows, 4, Math.round((24 - rows.length) / 2), locked ? (ch) => ch !== '.' && '#4a3a68' : ink);
    canvas.classList.add('tile');
    return canvas;
  }
  // A word in the big square letters of the game
  const sign = (word, color, px) => {
    const canvas = el('canvas', { class: 'pixels letters' });
    window.pixelTitle(canvas, word, color);
    if (px) canvas.style.height = `${canvas.height * px}px`;
    return canvas;
  };
  // A thick meter in pieces. Not quite full never looks full
  function meter(name, value, most, cls, pieces = 20) {
    const part = value / most, on = part >= 1 ? pieces : Math.min(pieces - 1, Math.ceil(part * pieces));
    return el('div', { class: `meter ${cls || ''}`, role: 'progressbar', 'aria-label': name, 'aria-valuenow': value, 'aria-valuemin': 0, 'aria-valuemax': most },
      Array.from({ length: pieces }, (_, i) => el('i', { class: i < on ? 'on' : '' })));
  }

  // The festival at night, one square for one pixel: a road with notes, stalls, a big moon and Smidge dancing
  const POSTER = { w: 256, h: 40 };
  function poster() {
    const canvas = sheet(POSTER.w, POSTER.h, 2);
    const c = canvas.getContext('2d'), mid = POSTER.w / 2;
    const r = (color, x, y, w, h = w) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    ['#241647', '#3b2263', '#63306f', '#93456f'].forEach((color, i) => { r(color, 0, i * 7, POSTER.w, 40); if (i) for (let x = i % 2; x < POSTER.w; x += 2) r(color, x, i * 7 - 1, 1); });
    for (let i = 0; i < 60; i++) r('#fff0d2', (i * 89 + 13) % POSTER.w, (i * 37) % 15, 1); // stars
    for (let y = -7; y <= 7; y++) { const half = Math.round(Math.sqrt(56 - y * y)); r('#ffe3a0', mid + 66 - half, 13 + y, half * 2 + 1, 1); }
    r('#e8bf78', mid + 62, 9, 3); r('#e8bf78', mid + 69, 15, 4, 2);
    for (let i = 0; i < 37; i++) { // houses with lit windows
      const x = i * 7, h = 7 + ((i * 41) % 10);
      r('#1c1136', x, 28 - h, 6, h);
      for (let j = 2; j < h - 1; j += 3) r((i + j) % 3 ? '#38245c' : '#ffc95c', x + 1 + ((i + j) % 2) * 2, 28 - h + j, 1);
    }
    for (let x = 0; x < POSTER.w; x++) if (x % 9 === 4) r(['#ffc95c', '#ff6ec7', '#ff9a4a'][((x - 4) / 9) % 3], x, 19 + Math.round(Math.sin((x / 36) * Math.PI) ** 2 * 3), 2); // a string of lights
    r('#170d2c', 0, 28, POSTER.w, 12);
    for (let y = 24; y < 40; y++) { // the road comes towards you
      const half = (y - 20) * 2.2;
      r('#0b0716', mid - half, y, half * 2, 1);
      for (let k = 0; k <= 4; k++) r(k % 4 ? '#4c3288' : '#a86aff', mid - half + (half * k) / 2, y, k % 4 ? 1 : 2, 1);
    }
    [[0, 36, '#ff6ec7'], [1, 31, '#ffc95c'], [2, 34, '#9dff5c'], [3, 29, '#4fd8ff'], [1, 26, '#ffc95c']].forEach(([lane, y, color]) => {
      const half = (y - 20) * 2.2, wide = Math.max(3, half / 2 - 3);
      r(color, mid - half + (half * lane) / 2 + 2, y, wide, y > 30 ? 3 : 2); r('#ffffff', mid - half + (half * lane) / 2 + 3, y, wide - 2, 1);
    });
    const x = mid + 34, y = 21; // Smidge in his wizard hat
    r('#5b2a9a', x + 3, y - 7, 6, 3); r('#ffc95c', x + 8, y - 8, 2); r('#7a35c0', x + 2, y - 4, 9, 3); r('#ffc95c', x + 1, y - 2, 11, 1); r('#7a35c0', x - 2, y - 1, 17, 2);
    r('#e0763f', x, y + 1, 13, 10); r('#f08a50', x, y + 1, 13, 2); r('#c4602e', x, y + 10, 13, 1);
    r('#e0763f', x - 3, y + 1, 3, 2); r('#e0763f', x + 13, y - 1, 3, 2); // both arms up
    r('#170d2c', x + 3, y + 4, 1, 3); r('#170d2c', x + 9, y + 4, 1, 3); r('#170d2c', x + 5, y + 8, 3, 1); r('#ff9aa8', x + 1, y + 7, 2, 1); r('#ff9aa8', x + 10, y + 7, 2, 1);
    r('#a94c22', x + 2, y + 11, 3, 2); r('#a94c22', x + 8, y + 11, 3, 2);
    return canvas;
  }

  // ---------- NOW ----------
  // Which picture goes with a tip
  const TIP = { play: 'play', preview: 'window', askQuest: 'scroll', giveQuests: 'scroll', tab: 'scroll', openFolder: 'folder', setup: 'hat', install: 'box', getMissing: 'box', openProblem: 'bug', findClaude: 'wand' };
  const tipPicture = (tip) => (tip.name === 'askClaude' && ['command', 'problems'].includes(tip.value) ? 'bug' : TIP[tip.name] || 'chat');

  // The first tip is the one big thing to do. The others stand small below it
  function nextCard(s) {
    const waiting = s.claude.connected && s.claude.status === 'waiting'; // then his question comes first, so the gold goes there
    const [first, ...rest] = s.next.filter((tip) => s.isSetUp || tip.name !== 'setup'); // the welcome card has that one
    if (!first) return null;
    return el('section', { class: 'group next' },
      star('What should I do next?', tipPicture(first), waiting || !s.isSetUp, p(first.text, 'say'), row(button(first.label, first.name, first.value, waiting || !s.isSetUp ? '' : 'main'))),
      rest.length > 0 && list('also', rest.map((tip) => el('li', null, picture(tipPicture(tip), 2), el('div', null, p(tip.text), button(tip.label, tip.name, tip.value, 'link'))))));
  }
  const star = (title, art, calm, ...inside) => el('div', { class: `star ${calm ? 'calm' : ''}` }, el('h2', { class: 'flag' }, title),
    el('div', { class: 'star-picture' }, lobby ? tile(art, 6) : picture(art, 3)), el('div', { class: 'star-text' }, inside));
  const welcomeCard = () => star('Welcome to the Cursed Arcade', 'hat', false, p('Make VS Code cozy with one button', 'say'),
    p('You get bigger text, less clutter, dark arcade colors, and Claude on the right side. Your files are saved automatically. VS Code\'s own AI chat (Copilot) is hidden, so it doesn\'t get mixed up with Claude.', 'read'),
    p('Your settings are backed up first. You can put them back any time.', 'read soft'),
    row(button('Set up my cozy workspace', 'setup', undefined, 'main')));

  // What Claude does is written on a sign that hangs from two chains
  function claudeCard(s) {
    const c = s.claude, status = c.connected ? c.status : 'plug';
    const [title, line] = !c.connected ? ['Not connected', '']
      : c.quiet ? ['Probably done', "I haven't heard from Claude for a while."]
        : { thinking: ['Thinking', ''], coding: ['Changing files', ''], waiting: ['Waiting for you', 'Claude has a question in the chat.'], idle: ['Resting', ''] }[status];
    return card('What is Claude doing?', 'claude',
      el('div', { class: `hanging ${c.busy ? 'busy' : ''} ${status === 'waiting' ? 'asks' : ''}` },
        el('span', { class: 'sign-picture' }, picture(status, lobby ? 3 : 2)), el('p', null, title)),
      line && p(line),
      !c.connected ? p('Connect us, and I show you when Claude thinks, changes a file or waits for you.', 'read')
        : c.activity.length ? list('events', c.activity.slice(0, lobby ? 3 : 2).map((a) => el('li', null, el('span', null, a.text), when(a.time))))
          : p('Send Claude a message and its work shows up here.', 'soft'),
      row(!c.connected && c.supported && button('Connect to Claude', 'connect'), button('Talk to Claude', 'claude', undefined, status === 'waiting' ? 'main' : '')));
  }

  function usageCard(u) {
    const limits = u.limits && u.limits.items.map((l) => {
      const over = l.resets && l.resets < Date.now();
      return el('div', { class: 'limit' },
        el('div', { class: 'names' }, el('span', null, l.name), el('b', null, over ? 'not checked since reset' : `${l.percent}% used`)),
        !over && meter(l.name, l.percent, 100, l.percent >= 90 ? 'high' : l.percent >= 75 ? 'warm' : ''),
        l.resets > 0 && el('span', { class: 'when', 'data-until': l.resets }, until(l.resets)));
    });
    const line = (name, t) => el('div', { class: 'names' }, el('span', { class: 'soft' }, name), el('b', null, `${short(t.read + t.wrote)} tokens`));
    return card('How much Claude have I used?', 'usage',
      limits || p(u.ready ? "I can't find your plan limits on this computer. Press Check now to see them in Claude." : 'Counting...', 'soft'),
      row(button('Check now', 'askClaude', 'usage', '', { title: 'Puts /usage in the Claude chat. Press Enter there.' }),
        u.limits && el('span', { class: 'when' }, 'Checked ', when(u.limits.checked))),
      u.ready && section('tokens', `${short(u.today.read + u.today.wrote)} tokens today`,
        u.chat && line('Latest chat here', u.chat), line('Today, all projects', u.today),
        u.today.again > 0 && p(`Plus ${short(u.today.again)} re-read from earlier in your chats today.`, 'read soft'),
        p('Tokens are small pieces of words. Claude reads and writes in tokens.', 'read soft')));
  }

  function projectCard(project) {
    if (!project) return card('What am I working on?', '', el('div', { class: 'cart' }, picture('folder', 3), el('div', null, p('No project is open.'), row(button('Open a folder', 'openFolder')))));
    const files = !project.counted ? 'Counting files...' : `${project.limited ? 'More than ' : ''}${project.files} ${project.files === 1 ? 'file' : 'files'}`;
    return card('What am I working on?', '', el('div', { class: 'cart' }, picture('cartridge', 3, project.name),
      el('div', null, el('b', { class: 'big wrap' }, project.name), p(project.type, 'soft'), p(files, 'soft'))), row(button('My Files', 'myFiles')));
  }

  function runCard(s) {
    const project = s.project, canRun = project.command || project.page || project.debug;
    return card('How do I run my project?', '', steps(project.steps),
      !s.trusted && canRun && p('This folder is in safe mode, so running is off until you trust it.', 'read warn'),
      row(canRun && button([mark('play', '#ffc95c'), 'Play Project'], 'play'),
        project.install && button('Get the pieces', 'install'),
        project.missing && button(`Get ${project.missing.name}`, 'getMissing'),
        project.previewUrl && button('Open preview', 'preview'),
        project.kind === 'unknown' && button('Ask Claude how to run it', 'askClaude', 'run')));
  }

  // A long path breaks after a slash, not in the middle of a name
  const slashes = (name) => name.split(/(?<=[\\/])/).map((part, i) => (i ? [el('wbr'), part] : part));
  const changedCard = (recent) => card('What changed?', '', recent.length
    ? list('files', recent.map((f) => el('li', null, mark(f.kind, { new: '#5cc8b8', edited: '#ffc95c', deleted: '#ffa097' }[f.kind]),
      el('span', { class: 'name' }, f.kind === 'deleted' ? slashes(f.name) : button(slashes(f.name), 'openFile', f.name, 'link')),
      el('span', { class: 'when' }, f.kind, ' ', when(f.time)))))
    : p('Nothing yet. Files you or Claude change show up here.', 'soft'));

  function errorCard(s) {
    const { command, count, items } = s.errors;
    if (!command && !count) return card('What went wrong?', 'well', el('p', null, mark('check', '#5cc8b8', 3), 'Nothing that I can see. Nice work!'), p('I check the files you open and anything you start with Play Project.', 'read soft'));
    const boss = (text) => s.mode === 'arcade' && button('Make it a boss', 'addBoss', text, 'quiet');
    const all = count + (command ? 1 : 0);
    return el('section', { class: 'group trouble box' },
      el('h2', null, picture('bug', 2), 'What went wrong?', el('span', { class: 'count' }, String(all))),
      el('div', { class: 'slips' }, command && el('div', { class: 'slip' },
        el('p', { class: 'wrap' }, el('b', null, 'This command stopped: '), el('code', null, command.command)),
        p(command.what, 'read'), p(command.fix, 'read soft'),
        row(button('Ask Claude', 'askClaude', 'command'), boss(command.what), button('Dismiss', 'dismissError', undefined, 'quiet'))),
      items.map((e) => el('div', { class: 'slip' },
        button([slashes(e.file), `, line ${e.line}`], 'openProblem', e.index, 'link'),
        p(e.what, 'read'), p(e.fix, 'read soft'), el('p', { class: 'wrap' }, el('code', null, e.message))))),
      count > 0 && row(button('Ask Claude to help', 'askClaude', 'problems'),
        count > items.length && button(`See all ${count}`, 'thingsToFix', undefined, 'quiet'),
        items[0] && boss(`${items[0].file}: ${items[0].message}`)));
  }

  // The game is a ticket: the picture, your numbers, and the part you tear off to get in
  function festivalCard(f) {
    const fact = (value, what) => el('span', null, el('b', null, value), what);
    const facts = [f.songs > 0 && fact(String(f.songs), f.songs === 1 ? 'song' : 'songs'), f.coins > 0 && fact(f.coins.toLocaleString('en-US'), f.coins === 1 ? 'Smidget' : 'Smidgets'),
      f.streak > 0 && fact(String(f.streak), 'streak')].filter(Boolean);
    return el('section', { class: 'group card festival' },
      el('h2', { class: 'poster', onclick: () => act('festival') }, poster(), el('span', null, sign('SMIDGE', '#FFC95C', 3), sign('FESTIVAL', '#FF6EC7', 3))),
      el('div', { class: 'ticket' },
        el('div', { class: 'ticket-text' }, facts.length ? el('p', { class: 'facts' }, facts) : p('A 3D rhythm game with 48 songs, and Endless, where the music never stops.')),
        button([mark('play', '#1d1230'), 'Play'], 'festival', undefined, 'stub', { 'aria-label': 'Play Smidge Festival' })),
      facts.length > 0 && !f.dailyDone && p(f.streak > 0 ? "Today's daily song keeps your streak alive." : "Today's daily song is waiting for you."),
      f.best.length > 0 && p(`Endless best: ${f.best.map((b) => `${b.name} ${b.score.toLocaleString('en-US')}`).join(' · ')}`, 'soft'),
      el('p', { class: 'soft' }, 'Your keys: ', f.keys.map((k) => [el('kbd', null, k), ' ']), el('span', { class: 'power' }, 'Smidge Power: ', el('kbd', null, f.boost))),
      row(button('Change keys', 'festival', 'settings'), button('Open in browser', 'festivalBrowser', undefined, 'link')));
  }

  function nowTab(s) {
    const welcome = !s.isSetUp && welcomeCard(), next = nextCard(s), claude = claudeCard(s), usage = usageCard(s.usage), festival = festivalCard(s.festival);
    const project = projectCard(s.project), changed = changedCard(s.recent), run = s.project && runCard(s), errors = errorCard(s);
    if (lobby && twoColumns.matches) return columns([welcome, next, festival, project, run, errors], [claude, usage, changed]);
    // One column: what happens right now comes first, and a question from Claude before everything
    const first = s.claude.connected && s.claude.status === 'waiting' ? [claude, welcome, next] : [welcome, next, claude];
    return [...first, festival, project, usage, changed, run, errors];
  }
  const columns = (main, side) => [el('div', { class: 'main-side' }, main), el('div', { class: 'small-side' }, side)];

  // ---------- QUESTS ----------
  function questsTab(s) {
    const open = s.quests.filter((q) => !q.done);
    const done = s.quests.filter((q) => q.done).sort((a, b) => b.done - a.done);
    const xp = (size) => (s.questSizes[size] || { xp: 0 }).xp;
    const check = (q) => el('input', { type: 'checkbox', checked: !!q.done, id: `q-${q.id}`, onchange: () => act('toggleQuest', q.id) });
    const remove = (q) => button(mark('deleted', q.done ? '#baaace' : '#6b4f43'), 'removeQuest', q.id, 'x', { 'aria-label': `Remove ${q.title}`, title: 'Remove' });

    const board = el('section', { class: 'group quests' }, el('h2', null, 'Quest board'),
      el('div', { class: 'board' },
        open.length > 0 && list('notes', open.map((q) => el('li', { class: 'note' }, remove(q),
          el('div', { class: 'todo' }, check(q), el('label', { for: `q-${q.id}` }, q.title)),
          el('div', { class: 'note-foot' }, button('Ask Claude', 'askQuest', q.id, 'link'), el('span', { class: 'xp' }, `${xp(q.size)} XP`))))),
        !open.length && el('div', { class: 'note empty' }, p('Nothing on the board yet.'), row(button('Give me 3 quests', 'giveQuests', undefined, 'main'))),
        el('form', {
          onsubmit: (e) => {
            e.preventDefault();
            if (!draft.quest.trim()) return;
            act('addQuest', { title: draft.quest, size: draft.size });
            draft.quest = '';
          }
        },
        el('input', { type: 'text', id: 'new-quest', maxlength: 140, 'aria-label': 'New quest', placeholder: 'Or write your own quest', value: draft.quest, oninput: (e) => { draft.quest = e.target.value; } }),
        el('select', { id: 'quest-size', 'aria-label': 'Quest size', onchange: (e) => { draft.size = e.target.value; } },
          Object.entries(s.questSizes).map(([id, size]) => el('option', { value: id, selected: id === draft.size }, `${size.label}, ${size.xp} XP`))),
        el('button', { id: 'pin-quest' }, 'Add my own quest'))),
      row(open.length > 0 && button('Give me 3 quests', 'giveQuests'), button('Ask Claude for ideas', 'askClaude', 'quests', open.length ? 'quiet' : '')),
      done.length > 0 && section('done', `Finished (${done.length})`, list('finished', done.map((q) => el('li', null, check(q), el('label', { for: `q-${q.id}` }, q.title), el('span', { class: 'when' }, `${xp(q.size)} XP`), remove(q))))));

    const bosses = el('section', { class: 'group bosses' }, el('h2', null, 'Boss battles'),
      s.bosses.map((b) => bossItem(b, s.bossRules.hearts)),
      p(`Stuck on a bug? Turn it into a boss. Winning gives ${s.bossRules.xp} XP.`, 'soft'),
      el('form', {
        onsubmit: (e) => {
          e.preventDefault();
          if (!draft.boss.trim()) return;
          act('addBoss', draft.boss);
          draft.boss = '';
        }
      },
      el('input', { type: 'text', id: 'new-boss', maxlength: 140, 'aria-label': 'Describe the bug', placeholder: 'What is the bug?', value: draft.boss, oninput: (e) => { draft.boss = e.target.value; } }),
      el('button', { id: 'summon' }, 'Summon boss')));
    return lobby && twoColumns.matches ? columns([board], [bosses]) : [board, bosses];
  }

  function bossItem(b, total) {
    return el('div', { class: 'boss box' },
      el('div', { class: 'boss-top' }, tile(['ghost', 'beast', 'blob'][number(b.name) % 3], 3, { word: b.name, wall: ['#2a1020', '#4d1c30'] }),
        el('div', null, el('h3', null, b.name),
          el('div', { class: 'hearts', role: 'img', 'aria-label': `${b.hearts} of ${total} hearts left` },
            Array.from({ length: total }, (_, i) => mark('heart', i < b.hearts ? '#ff6ec7' : '#403060', 3))))),
      el('p', { class: 'read wrap' }, b.bug),
      b.hearts === 1 && p('One heart left! Only fixing the bug can finish it.'),
      row(button('The bug is gone!', 'defeatBoss', b.id),
        b.hearts > 1 && button('I tried a fix', 'hitBoss', b.id),
        button('Ask Claude', 'askBoss', b.id, 'quiet'),
        button('Run away', 'removeBoss', b.id, 'quiet')));
  }

  // ---------- INVENTORY ----------
  const TROPHY = {
    'First Token': 'coin', 'On a Roll': 'flame', 'Quest Machine': 'gear', 'Bug Slayer': 'sword', 'Dungeon Cleaner': 'broom', 'Never Give Up': 'shield',
    'Insert Coin': 'slot', 'Sorry, Little Guy': 'flat', 'Busy Bee': 'bee', 'Magic Link': 'wand', 'High Score': 'crown'
  };
  function inventoryTab(s) {
    const won = s.achievements.filter((a) => a.when).length;
    return [
      group('My projects', 'shelf',
        s.projects.length
          ? list('carts', s.projects.map((x) => el('li', null, picture('cartridge', 3, x.name),
            el('div', { class: 'cart-text' }, el('b', { class: 'wrap' }, x.name), el('p', { class: 'read soft path', title: x.path }, x.path),
              x.current ? el('span', { class: 'here' }, 'Open now') : button('Open', 'openProject', x.path)),
            button(mark('deleted', '#baaace'), 'forgetProject', x.path, 'x', { 'aria-label': `Take ${x.name} off this list`, title: 'Take off this list (your files stay)' }))))
          : p('Projects you open stand here.', 'soft'),
        row(button('Add a project', 'addProject'), s.projects.length > 0 && p('Taking one off the list never deletes its files.', 'read soft'))),
      el('section', { class: 'group' }, el('h2', null, 'Achievements ', el('small', null, `${won} of ${s.achievements.length}`)),
        list('trophies', s.achievements.map((a) => el('li', { class: a.when ? '' : 'locked' }, el('div', { class: 'wall' }, tile(TROPHY[a.name] || 'cup', 3, { locked: !a.when })),
          el('div', { class: 'won' }, el('b', null, a.name), p(a.how), el('span', { class: 'unseen' }, a.when ? 'You have it' : 'Not yet'))))))
    ];
  }

  // ---------- HELP ----------
  function section(id, title, ...children) {
    const node = el('details', { open: !!memory.open[id] }, el('summary', { id: `open-${id}` }, title), el('div', { class: 'inside' }, children));
    node.addEventListener('toggle', () => { memory.open[id] = node.open; remember(); });
    return node;
  }

  // The VS Code window, with a number on every part
  const PLACES = [['1', '#5cc8b8', 7, 3, 15, 33], ['2', '#fff0d2', 23, 3, 30, 22], ['3', '#ff9a4a', 54, 3, 17, 33], ['4', '#ff6ec7', 23, 26, 30, 10]];
  const DIGITS = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '###', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'] };
  function digit(c, n, x, y) { DIGITS[n].forEach((line, j) => [...line].forEach((ch, i) => { if (ch === '#') { c.fillStyle = '#1d1230'; c.fillRect(x + i, y + j, 1, 1); } })); }
  function plan() {
    const canvas = sheet(72, 40, lobby ? 4 : 3), c = canvas.getContext('2d');
    const r = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    r('#0a0611', 0, 0, 72, 40); r('#5a4886', 0, 0, 72, 2); r('#5a4886', 0, 37, 72, 3); r('#2d2145', 0, 3, 6, 33);
    for (let i = 0; i < 5; i++) r('#9d86c4', 2, 5 + i * 5, 2, 2);
    for (const [n, color, x, y, w, h] of PLACES) { r('#2d2145', x, y, w, h); r(color, x + w - 7, y, 7, 7); digit(c, n, x + w - 5, y + 1); }
    for (let i = 0; i < 6; i++) r('#9d86c4', 9, 6 + i * 4, [8, 5, 6, 4, 6, 5][i], 1); // names of files
    [[8, '#ff6ec7'], [14, '#5cc8b8'], [10, '#ffc95c'], [12, '#9d86c4'], [6, '#5cc8b8']].forEach(([w, color], i) => r(color, 25 + (i % 3) * 2, 6 + i * 3, w, 1)); // code
    r('#9d86c4', 56, 12, 9, 4); r('#ff9a4a', 60, 19, 9, 4); r('#9d86c4', 56, 26, 8, 4); // the chat
    r('#5cc8b8', 25, 30, 2, 1); r('#fff0d2', 28, 30, 9, 1);
    canvas.classList.add('plan');
    return canvas;
  }
  function numbered(n) {
    const canvas = sheet(7, 7, 3), c = canvas.getContext('2d');
    c.fillStyle = PLACES[n - 1][1]; c.fillRect(0, 0, 7, 7); digit(c, n, 2, 1);
    return canvas;
  }

  function helpTab(s) {
    const how = (id, art, title, ...inside) => section(id, [picture(art, 2), title], ...inside);
    const place = (n, name, real, text, action) => el('div', null, n > 0 && numbered(n),
      el('dt', null, action ? button(name, action, undefined, 'link') : name, el('span', null, ` ${real}`)), el('dd', null, text));
    const howTo = group('How do I...?', 'how',
      how('open', 'folder', 'Open my projects', steps([
        'Choose File > Open Folder at the top left.', 'Pick the folder your project is in. One folder is one project.',
        ...(s.mode === 'arcade' ? ['Or pick one from the Inventory tab here.'] : [])]), row(button('Open a folder', 'openFolder'))),
      how('chat', 'chat', 'Chat with Claude Code', steps([
        'Press the Claude button along the bottom edge.', 'Say what you want in normal words, like "Make the background purple".',
        'Claude may ask before changing files. Read what it says, then choose.', 'Ask "explain that simply" as often as you like.']), row(button('Talk to Claude', 'claude'))),
      how('run', 'play', 'Run my project', steps(['Open the Now tab and find "How do I run my project?".', 'Press Play Project there, or on the bottom edge.']), row(button('Go to Now', 'tab', 'now'))),
      how('preview', 'window', 'Preview my work', steps([
        'Web page: Play Project opens it in your browser.', 'Website with a server: press "Open preview" when the button appears.',
        'Other programs: look at what they print in the Command Center.'])),
      how('errors', 'bug', 'Fix common errors', steps([
        'Look at "What went wrong?" in the Now tab.', 'Check the line it points to, and the line just above.',
        'Undo your last change with Ctrl+Z if it worked before.', 'Still stuck? Press Ask Claude. That is not cheating!'])),
      how('usage', 'glass', 'Check my Claude limits', steps([
        'Look at "How much Claude have I used?" in the Now tab.',
        'For the newest numbers, type /usage in the Claude chat and press Enter.',
        'If you run out, wait for the reset time shown there. Starting a new chat for each new task helps your limit last longer.'])),
      how('save', 'disk', 'Save my progress', steps([
        'Press Ctrl+S to save the file you are in. A dot on a tab means "not saved yet".',
        'To get an older version back, right-click a file in My Files and choose Open Timeline. VS Code keeps copies each time you save.',
        'For big milestones, copy your whole project folder somewhere safe.',
        'Later on, ask Claude about "Git". It is a tool that keeps save points for a whole project.'])),
      s.mode === 'arcade' && how('xp', 'star', 'Get XP', steps([
        'Work: 1 XP for every 2 minutes.', 'SMASH Smidge: 1 XP too, once every 2 minutes.', `Finish quests, and beat bosses for ${s.bossRules.xp} XP.`])));
    const controls = group('Arcade controls', 'controls',
      row(button(`Animations: ${s.animations ? 'on' : 'off'}`, 'toggleAnimations'),
        button(s.isSetUp ? 'Put my old settings back' : 'Set up my cozy workspace', s.isSetUp ? 'restore' : 'setup'),
        s.claude.supported && button(s.claude.connected ? 'Disconnect from Claude' : 'Connect to Claude', s.claude.connected ? 'disconnect' : 'connect')),
      p('To hide the Arcade, press "Hide and focus" or click another icon on the far left.', 'read soft'));
    const where = group('What is everything?', 'where', plan(), el('dl', null,
      place(1, 'My Files', '(Explorer)', 'Every file in your project. Click one to open it.', 'myFiles'),
      place(2, 'Editor', '', 'Where you read and change code. Each open file is a tab.'),
      place(3, 'Claude Code', '', 'Your AI helper. Tell it what you want in normal words.', 'claude'),
      place(4, 'Command Center', '(Terminal)', 'A place to type commands. It stays hidden until you need it.', 'commandCenter'),
      place(0, 'Things to Fix', '(Problems)', 'A list of mistakes VS Code noticed in your code.', 'thingsToFix'),
      place(0, 'Fix Bugs', '(Run and Debug)', 'Runs code one step at a time to find mistakes. You can ignore it for now.', 'fixBugs'),
      place(0, 'Add-ons', '(Extensions)', 'Extra powers for VS Code. Only install ones you trust.', 'addOns'),
      place(0, 'All commands', '(Ctrl+Shift+P)', 'Search for anything VS Code can do. Type "Cursed Arcade" to see mine.', 'allCommands')));
    return lobby && twoColumns.matches ? columns([howTo, controls], [where]) : [howTo, where, controls];
  }

  // ---------- Putting it together ----------
  const TABS = {
    now: ['Now', nowTab, false], quests: ['Quests', questsTab, true],
    inventory: ['Inventory', inventoryTab, true], help: ['Help', helpTab, false]
  };

  const title = () => el('h1', { class: 'title' }, sign('CURSED', '#FFC95C'), sign('ARCADE', '#FF6EC7'));

  // An update waits until the window is loaded again, and only you decide when
  const newVersion = (version) => el('section', { class: 'newer', role: 'status' },
    el('p', null, `Version ${version} is ready`), button('Reload', 'reload', undefined, '', { title: 'Loads this window again with the new version' }));

  function level(s) {
    const { level: n, title: name, into, needed } = s.level;
    return el('div', { class: 'level', title: '+1 XP for every 2 minutes of work. Bonks count too, once every 2 minutes.' },
      el('p', null, el('b', null, `Level ${n}`), ` ${name}`), meter('Experience', into, needed, 'xp-bar', lobby ? 20 : 10), el('span', { class: 'soft' }, `${into}/${needed} XP`));
  }

  // How long you worked on each of the last 7 days: today is gold
  function weekChart(week) {
    if (!week || !week.days || !week.days.length) return null;
    const most = Math.max(30, ...week.days.map((d) => d.minutes)), today = week.days.at(-1).minutes;
    const canvas = sheet(week.days.length * 5 - 1, 10, 3), c = canvas.getContext('2d');
    week.days.forEach((d, i) => {
      const high = d.minutes > 0 ? Math.max(2, Math.round((d.minutes / most) * 10)) : 1;
      c.fillStyle = d.minutes > 0 ? (d.today ? '#ffc95c' : '#9d86c4') : '#5a4886';
      c.fillRect(i * 5, 10 - high, 4, high);
    });
    const line = week.streak > 1 ? `${week.streak} days in a row` : today > 0 ? `${today} min today` : 'This week';
    const label = `Work this week: ${week.days.map((d) => `${d.today ? 'today' : d.day} ${d.minutes} minutes`).join(', ')}. ${line}`;
    return el('div', { class: 'week', role: 'img', 'aria-label': label, title: label },
      el('div', null, canvas, el('p', { class: 'days' }, week.days.map((d) => el('i', { class: d.today ? 'today' : '' }, d.day[0])))), el('p', { class: 'soft' }, line));
  }

  function render(force) {
    if (!state) return;
    const key = JSON.stringify(state);
    if (!force && key === shown) return; // nothing changed, so leave the page alone
    shown = key;

    // Remember where the typing cursor and scroll position were.
    const active = document.activeElement;
    const same = (name) => [...app.querySelectorAll('[data-act]')].filter((n) => n.dataset.act === name); // the same button can be there twice
    const focus = active && (active.id || active.dataset.act) ? { id: active.id, act: active.dataset.act, nth: same(active.dataset.act).indexOf(active), start: active.selectionStart, end: active.selectionEnd } : null;
    const scroll = window.scrollY;

    const arcade = state.mode === 'arcade';
    document.body.classList.toggle('still', !state.animations);
    if (!TABS[memory.tab] || (TABS[memory.tab][2] && !arcade)) memory.tab = 'now';

    const controls = [
      button(arcade ? 'Beginner Mode' : 'Arcade Mode', 'toggleMode', undefined, lobby ? '' : 'quiet', { title: arcade ? 'Switch to a calmer view' : 'Switch to the playful view' }),
      button('Hide and focus', 'hide', undefined, 'quiet')];
    const parts = [];
    if (lobby && arcade) {
      if (!scene) {
        scene = el('canvas', { class: 'pixels', role: 'img', 'aria-label': 'Smidge, a small orange creature in a wizard hat' });
        mascot = new window.Mascot(scene);
      }
      parts.push(el('header', { class: 'hero' }, el('div', { class: 'scene' }, scene), title(),
        el('div', { class: 'progress' }, level(state), weekChart(state.week)),
        el('div', { class: 'row' }, button([mark('hammer', '#1d1230'), 'SMASH!'], 'smash', undefined, 'smash'), controls)));
    } else {
      parts.push(el('header', { class: 'plain' }, title(), el('div', { class: 'controls-row' }, controls), arcade && el('div', { class: 'progress' }, level(state), weekChart(state.week))));
    }
    if (mascot) {
      mascot.setAnimate(arcade && state.animations);
      mascot.setMood(state.claude.status === 'coding' ? 'thinking' : state.claude.status);
    }

    const tabs = Object.entries(TABS).filter(([, t]) => arcade || !t[2]);
    const other = (e) => { // the arrow keys go to the next tab
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const to = tabs[(tabs.findIndex(([id]) => id === memory.tab) + step + tabs.length) % tabs.length][0];
      e.preventDefault();
      act('tab', to);
      document.getElementById(`tab-${to}`).focus();
    };
    parts.push(el('div', { class: 'tabs', role: 'tablist', onkeydown: other }, tabs.map(([id, t]) => el('button', {
      role: 'tab', id: `tab-${id}`, 'aria-selected': String(id === memory.tab), 'aria-controls': 'panel', onclick: () => act('tab', id)
    }, t[0]))));
    if (state.newer) parts.push(newVersion(state.newer));
    parts.push(el('div', { class: `page page-${memory.tab}`, role: 'tabpanel', id: 'panel', 'aria-labelledby': `tab-${memory.tab}` }, TABS[memory.tab][1](state)));
    app.replaceChildren(...parts);

    window.scrollTo(0, scroll);
    const target = focus && (focus.id ? document.getElementById(focus.id) : same(focus.act)[focus.nth] || same(focus.act)[0]);
    if (target) {
      target.focus({ preventScroll: true });
      if (target.type === 'text') target.setSelectionRange(focus.start, focus.end);
    }
  }
  if (lobby) twoColumns.addEventListener('change', () => render(true));

  window.addEventListener('message', ({ data }) => {
    if (data.type === 'state') {
      state = data.state;
      render();
    } else if (data.type === 'react' && mascot) {
      mascot.react(data.kind);
    }
  });
  // Keep "3 min ago" up to date without redrawing the page.
  setInterval(() => {
    if (!document.hidden) document.querySelectorAll('[data-time]').forEach((n) => { n.textContent = ago(Number(n.dataset.time)); });
    if (!document.hidden) document.querySelectorAll('[data-until]').forEach((n) => { n.textContent = until(Number(n.dataset.until)); });
  }, 30000);
  vscode.postMessage({ type: 'ready' });
})();
