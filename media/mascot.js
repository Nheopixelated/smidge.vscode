// Smidge, the arcade companion, in his haunted forest. Everything is drawn with small squares on a
// tiny 112 x 72 picture, which is then enlarged so it looks like pixel art. No picture files.
(function () {
  const W = 112;
  const H = 72;
  const CX = 46; // the middle of Smidge
  const MIDDLE = 56; // the middle of the picture, words go here
  const FLOOR = 64; // the soles of his feet
  const FRAME = 1000 / 14; // 14 pictures a second: smooth enough, very light

  const C = {
    line: '#22122F', ink: '#1D1230', cream: '#FFF0D2', gold: '#FFC95C', goldDark: '#C98A3C', pink: '#FF6EC7', teal: '#5CC8B8', white: '#FFFFFF',
    orange: '#F2934A', red: '#C94A4A', redDark: '#8F3040', wood: '#8A5238', woodLight: '#B0703F', woodDark: '#4D2C29'
  };
  // Smidge as he always was. Theme Studio can give him other colors, the names are the ones in src/smidge-look.js
  const CLASSIC = {
    body: '#2F56B8', side: '#24449A', low: '#1C367E', light: '#6A92F0', hand: '#3E68CC', foot: '#24449A', cheek: '#FF7F9E',
    line: '#22122F', eye: '#1D1230', hat: '#7430B4', hatLight: '#9C55DC', hatDark: '#511E87', band: '#FFC95C'
  };
  // His ghost is always pale, only the hat stays the same
  const GHOST = { body: '#CFD3F0', side: '#AEB1DC', low: '#9A9CCB', light: '#F2F3FF', hand: '#E0E3F8', foot: '#9A9CCB', cheek: '#E3A3CF', line: C.line, eye: C.ink, white: C.cream, shine: C.white };

  // Our small capital letters: 5 squares high.
  const FONT = {
    A: ['.##.', '#..#', '####', '#..#', '#..#'], B: ['###.', '#..#', '###.', '#..#', '###.'], C: ['.###', '#...', '#...', '#...', '.###'],
    D: ['###.', '#..#', '#..#', '#..#', '###.'], E: ['####', '#...', '###.', '#...', '####'], F: ['####', '#...', '###.', '#...', '#...'],
    G: ['.###', '#...', '#.##', '#..#', '.###'], H: ['#..#', '#..#', '####', '#..#', '#..#'], I: ['###', '.#.', '.#.', '.#.', '###'],
    J: ['..##', '...#', '...#', '#..#', '.##.'], K: ['#..#', '#.#.', '##..', '#.#.', '#..#'], L: ['#...', '#...', '#...', '#...', '####'],
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'], O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
    P: ['###.', '#..#', '###.', '#...', '#...'], Q: ['.##.', '#..#', '#..#', '#.#.', '.#.#'], R: ['###.', '#..#', '###.', '#.#.', '#..#'],
    S: ['.###', '#...', '.##.', '...#', '###.'], T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#..#', '#..#', '#..#', '#..#', '.##.'],
    V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'], Z: ['####', '...#', '.##.', '#...', '####'],
    0: ['.##.', '#..#', '#..#', '#..#', '.##.'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###.', '...#', '.##.', '#...', '####'],
    3: ['###.', '...#', '.##.', '...#', '###.'], 4: ['#..#', '#..#', '####', '...#', '...#'], 5: ['####', '#...', '###.', '...#', '###.'],
    6: ['.##.', '#...', '###.', '#..#', '.##.'], 7: ['####', '...#', '..#.', '.#..', '.#..'], 8: ['.##.', '#..#', '.##.', '#..#', '.##.'],
    9: ['.##.', '#..#', '.###', '...#', '.##.'], '!': ['#', '#', '#', '.', '#'], '?': ['##.', '..#', '.#.', '...', '.#.'], '.': ['.', '.', '.', '.', '#'],
    '-': ['...', '...', '###', '...', '...'], "'": ['#', '#', '.', '.', '.'], ' ': ['..', '..', '..', '..', '..']
  };

  // How long each one-time reaction lasts, in milliseconds.
  const LENGTH = { coding: 2600, success: 2600, error: 3200, levelup: 4200 };
  // The same for a click on him. These are only for fun.
  const POKE = { giggle: 900, hop: 1000, tip: 1500, dizzy: 1900 };

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const between = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = (x) => x * x * (3 - 2 * x);
  const mix = (a, b, x) => a + (b - a) * x;
  // Up between a and b, stays, and down again between c and d
  const hold = (t, a, b, c, d) => smooth(between(t, a, b)) * (1 - smooth(between(t, c, d)));
  // Same "random" numbers every time, so nothing jumps around between pictures.
  const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  // Which colors of a look are different from the classic Smidge. Only names we know, and only plain colors like #a855f7
  function changed(look) {
    const given = (look && look.colors) || {};
    const good = (color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
    return Object.fromEntries(Object.keys(CLASSIC).filter((name) => Object.hasOwn(given, name) && good(given[name]) && given[name].toUpperCase() !== CLASSIC[name]).map((name) => [name, given[name]]));
  }
  const parts = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  // Everything the drawing needs to know about a look
  function wear(look) {
    const own = changed(look);
    const all = { ...CLASSIC, ...own };
    const [r, g, b] = parts(all.eye);
    const bright = r * 0.3 + g * 0.59 + b * 0.11 > 140; // light eyes glow without a spot in them, and need something dark around them
    return {
      ...all, white: bright ? all.line : C.cream, shine: bright ? all.eye : C.white,
      bandDark: own.band ? `#${parts(own.band).map((c) => Math.round(c * 0.7).toString(16).padStart(2, '0')).join('')}` : C.goldDark,
      pattern: look && Object.hasOwn(PATTERNS, look.pattern) ? look.pattern : 'none'
    };
  }
  // Small marks on his body: [from the middle, down from his eyes, color, big]. A big one is a cross
  const PATTERNS = {
    none: [],
    freckles: [[-13, 2], [-11, 3], [-14, 4], [10, 3], [12, 2], [13, 4], [-6, 8], [3, 9], [8, 8], [-11, 9]].map((m) => [...m, 'low']),
    stars: [[-12, 1, 'light', 1], [2, -2, 'light'], [-3, 0, 'light'], [12, 0, 'light'], [13, 9, 'light'], [-9, 9, 'light'], [6, 8, 'light', 1]]
  };

  function painter(ctx) {
    const rect = (x, y, w, h, color) => {
      w = Math.round(w); h = Math.round(h);
      if (w < 1 || h < 1) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    // Boxes with one dark line around all of them together, so they stand out from the forest
    const stamp = (boxes, line) => {
      if (line) for (const [x, y, w, h] of boxes) if (w >= 1 && h >= 1) rect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, Math.round(h) + 2, line);
      for (const [x, y, w, h, color] of boxes) rect(x, y, w, h, color);
    };
    const text = (word, cx, y, size, color, edge) => {
      const letters = [...word].map((ch) => FONT[ch] || FONT[' ']);
      const width = letters.reduce((sum, l) => sum + l[0].length + 1, -1) * size;
      const put = (grow, down, c) => {
        let x = Math.round(cx - width / 2);
        for (const letter of letters) {
          letter.forEach((row, ry) => [...row].forEach((p, rx) => {
            if (p === '#') rect(x + rx * size - grow, y + ry * size - grow, size + grow * 2, size + grow * 2 + down, c);
          }));
          x += (letter[0].length + 1) * size;
        }
      };
      if (edge) put(1, 1, edge);
      put(0, 0, color);
    };
    const star = (x, y, color, big) => {
      const r = big ? 2 : 1;
      rect(x - r, y, r * 2 + 1, 1, color); rect(x, y - r, 1, r * 2 + 1, color);
      if (big) rect(x - 1, y - 1, 3, 3, color);
      rect(x, y, 1, 1, C.white);
    };
    return { rect, stamp, text, star, look: null, gaze: null }; // look: what Smidge wears. gaze: where the mouse is, his eyes look there
  }

  // ---------- The haunted forest, from far away to close by ----------
  const LIGHTS = []; // the bulbs on the string: [x, y, color]
  const STRING = []; // from the old tree to the other tree, above the moon
  for (let x = 8; x < 106; x++) {
    const y = Math.round(2 + Math.sin(((x - 8) / 98) * Math.PI) * 5);
    STRING.push([x, y]);
    if (x % 9 === 5) LIGHTS.push([x, y + 1, [C.gold, C.orange, C.pink][LIGHTS.length % 3]]);
  }
  const CABINET = 78; // the left side of the arcade machine

  function drawRoom(canvas, beams) {
    const { rect, text } = painter(canvas.getContext('2d'));

    // The night: dark at the top, warm at the horizon. The edges are speckled like in the game.
    let top = 0;
    [['#281A44', 8], ['#33214F', 8], ['#432B5B', 8], ['#563665', 8], ['#6D436D', 8], ['#8A5670', 16]].forEach(([c, h], i) => {
      rect(0, top, W, h, c);
      if (i) for (let x = i % 2; x < W; x += 2) rect(x, top - 1, 1, 1, c);
      top += h;
    });
    for (let i = 0; i < 20; i++) rect(noise(i + 1) * W, 1 + noise(i + 50) * 28, 1, 1, i % 4 ? '#7E6796' : '#E9D9F2');
    // Long flat clouds
    for (const [x, y, w, c] of [[50, 11, 14, '#432B5B'], [92, 14, 16, '#432B5B'], [44, 26, 18, '#6D436D'], [4, 35, 20, '#8A5670'], [90, 29, 22, '#6D436D']]) { rect(x, y, w, 2, c); rect(x + 4, y + 2, w - 10, 1, c); }

    // Level up: wide flat beams behind everything, they turn slowly
    if (beams !== null) {
      for (let y = 0; y < 54; y++) {
        for (let i = 0; i < 9; i++) {
          const a = -1.75 + ((i + beams / 4) * 3.5) / 9;
          const l = Math.round(CX + Math.tan(clamp(a, -1.5, 1.5)) * (54 - y));
          rect(l, y, Math.round(CX + Math.tan(clamp(a + 0.19, -1.5, 1.5)) * (54 - y)) - l, 1, y < 27 ? '#8A5A86' : '#A8708A');
        }
      }
    }

    // The big moon
    const moon = { x: 28, y: 24, r: 14 };
    for (let y = -moon.r; y <= moon.r; y++) {
      const half = Math.round(Math.sqrt(moon.r * moon.r + 5 - y * y));
      rect(moon.x - half, moon.y + y, half * 2 + 1, 1, y > 6 ? '#CDA06C' : '#E6C384');
    }
    for (const [x, y, w, h] of [[-9, -6, 5, 5], [1, -11, 4, 2], [-3, 3, 3, 2], [-10, 4, 3, 2], [5, 9, 5, 2]]) rect(moon.x + x, moon.y + y, w, h, '#BC8F62');
    rect(moon.x - 12, moon.y + 7, 6, 1, '#E6C384'); rect(moon.x - 2, moon.y + 7, 9, 1, '#E6C384');

    // The castle on its hill. The moon lights its left walls.
    const wall = '#35254F', lit = '#8A6590', dark = '#291B41', roof = '#242148', roofLit = '#6A659A';
    for (let i = 0; i < 14; i++) rect(58 - i * 2, 40 + i, 44 + i * 4, 1, '#4A3060');
    const tower = (x, y, w, tip) => {
      rect(x, y, w, 46 - y, wall); rect(x, y, 1, 46 - y, lit); rect(x + w - 2, y, 2, 46 - y, dark);
      rect(x - 1, y, w + 2, 2, wall); rect(x - 1, y, 1, 2, lit); // the edge under the roof
      for (let i = 0; i < tip; i++) { // pointed roof, a bit crooked
        const half = Math.round(((w + 4) * (1 - i / tip)) / 2);
        rect(x + w / 2 - half + (i > tip * 0.6 ? 1 : 0), y - 1 - i, Math.max(1, half * 2), 1, roof);
        rect(x + w / 2 - half + (i > tip * 0.6 ? 1 : 0), y - 1 - i, 1, 1, roofLit);
      }
    };
    rect(62, 31, 32, 15, wall); // the long wall with teeth
    for (let x = 62; x < 94; x += 4) { rect(x, 29, 2, 2, wall); rect(x, 29, 1, 2, lit); }
    tower(88, 21, 7, 9); tower(60, 25, 6, 8); tower(69, 17, 9, 12);
    rect(74, 1, 1, 5, dark); rect(75, 1, 4, 2, '#B0485E'); // flag
    for (const [x, y] of [[72, 21], [62, 29], [91, 25]]) { rect(x, y, 2, 4, '#FFC563'); rect(x, y, 1, 2, '#FFE6A8'); }
    rect(72, 28, 2, 3, '#C5803F');

    // Pine trees: far ones pale, near ones dark, with moonlight on one side
    const pine = (x, y, h, wide, c, light) => {
      for (let i = 0; i < h; i++) {
        const half = Math.round((i % 5) * 0.7 + (i / h) * wide * 0.5);
        rect(x - half, y - h + i, half * 2 + 1, 1, c);
        if (i % 5 > 1) rect(x - half, y - h + i, i % 5 > 3 ? 2 : 1, 1, light);
      }
      rect(x - 1, y, 3, 4, c);
    };
    for (const [x, h] of [[17, 19], [26, 13], [34, 16], [42, 11], [50, 15], [58, 10], [104, 19]]) pine(x, 51, h, 5, '#54386A', '#7A5682');
    for (const [x, h] of [[11, 25], [21, 14], [107, 30], [67, 15], [73, 11]]) pine(x, 53, h, 7, '#2A2748', '#4F4C76');
    rect(0, 50, W, 4, '#2A2748');
    // Thin mist between the trees
    for (const [x, y, w] of [[24, 47, 26], [30, 49, 38], [52, 46, 14], [2, 50, 18], [60, 50, 20]]) rect(x, y, w, 1, '#7E5A78');

    // The ground: grass, and an old stone path up to the machine
    rect(0, 53, W, 19, '#26293F');
    for (let x = 0; x < W; x++) { const high = Math.round(noise(x * 3 + 1) * 2.4); rect(x, 53 - high, 1, 1 + high, x > 72 ? '#4C7466' : '#3C5A5C'); }
    for (let i = 0; i < 46; i++) { const x = noise(i + 90) * W, y = 56 + noise(i + 130) * 15; rect(x, y, 2, 1, '#34414F'); rect(x + 1, y - 1, 1, 1, '#446264'); }
    let stone = 0;
    for (const [y, h, size, from, to] of [[57, 2, 8, 27, 104], [60, 2, 10, 21, 107], [63, 3, 12, 14, 112], [67, 4, 15, 5, 112]]) {
      rect(from, y - 1, to - from, h + 1, '#241733');
      for (let x = from + 1; x < to;) {
        const wide = Math.min(to - x, Math.round(size * (0.75 + noise(++stone) * 0.5)));
        // Light of the machine: warm close by, a little further away less
        const near = Math.abs(x + wide / 2 - CABINET - 11) + (y - 57) * 1.2;
        const c = near < 15 ? ['#9A6568', '#C08678'] : near < 26 ? ['#6B4A62', '#8A6074'] : [['#493659', '#5E4870'], ['#523D62', '#685078'], ['#433152', '#574268']][Math.floor(noise(stone + 300) * 3)];
        rect(x, y, wide - 1, h, c[0]); rect(x, y, wide - 1, 1, c[1]);
        x += wide;
      }
    }

    // The old bare tree with a hole in it, close by on the left, and its neighbor on the right
    const bark = '#33203F', barkLit = '#7A5268', deep = '#1F132B';
    for (let y = 0; y < 60; y++) {
      const wide = 7 + Math.round(Math.max(0, y - 46) ** 2 / 30) + (y < 8 ? 2 : 0);
      const at = Math.round(Math.sin(y / 9) * 1.4) - 1;
      rect(at, y, wide, 1, bark); rect(at + wide - 1, y, 1, 1, barkLit); if (y % 5 < 3) rect(at + 2, y, 1, 1, deep);
    }
    const limb = (x, y, steps, side) => { for (const [dx, dy, w] of steps) { rect(side > 0 ? x : x - w + 1, y, w, 2, bark); rect(side > 0 ? x : x - w + 1, y, w, 1, barkLit); x += dx * side; y += dy; } };
    limb(6, 14, [[4, -2, 5], [4, -2, 5], [3, -3, 4], [2, -3, 3]], 1); limb(6, 32, [[3, -2, 4], [3, 1, 4], [2, -2, 3]], 1);
    rect(1, 38, 5, 7, deep); rect(2, 37, 3, 9, deep); // the hole
    for (let y = 0; y < 58; y++) {
      const wide = 5 + Math.round(Math.max(0, y - 46) ** 2 / 34);
      rect(W - wide + Math.round(Math.sin(y / 8 + 2)), y, wide + 2, 1, bark); rect(W - wide + Math.round(Math.sin(y / 8 + 2)), y, 1, 1, y > 18 ? '#7A4F62' : barkLit);
    }
    limb(107, 20, [[3, -2, 4], [3, -1, 4], [2, -3, 3]], -1);
    // A few autumn leaves are left
    for (const [x, y, c] of [[13, 7, 0], [17, 4, 1], [20, 6, 0], [4, 1, 1], [9, 2, 0], [15, 28, 1], [12, 29, 0], [102, 15, 0], [99, 13, 1], [106, 3, 0], [109, 7, 1], [110, 1, 0]]) rect(x, y, 3, 2, ['#A8563F', '#7E3D42'][c]);

    // The string of lights
    for (const [x, y] of STRING) rect(x, y, 1, 1, '#1F1330');
    for (const [x, y] of LIGHTS) { rect(x, y, 2, 1, '#1F1330'); rect(x, y + 1, 2, 2, '#8A5648'); }

    // Mushrooms, a pumpkin, a gravestone and some grass in front of them
    const mushroom = (x, y, c, shade) => { rect(x + 2, y - 3, 2, 4, C.cream); rect(x + 3, y - 3, 1, 4, '#D9BFA6'); rect(x, y - 5, 6, 2, c); rect(x + 1, y - 6, 4, 1, c); rect(x, y - 4, 6, 1, shade); rect(x + 1, y - 5, 1, 1, C.cream); rect(x + 4, y - 6, 1, 1, C.cream); };
    rect(13, 51, 7, 8, '#6D5E86'); rect(14, 50, 5, 1, '#6D5E86'); rect(13, 51, 1, 8, '#9485AC'); rect(18, 51, 2, 8, '#4F4268'); rect(15, 53, 3, 1, '#4F4268'); rect(16, 52, 1, 4, '#4F4268');
    mushroom(5, 63, '#E0609F', '#A83E78'); mushroom(1, 67, C.teal, '#3A8C86'); mushroom(103, 66, '#E0609F', '#A83E78');
    rect(10, 66, 8, 5, '#E07B34'); rect(11, 65, 6, 7, '#E07B34'); rect(12, 65, 1, 7, '#B95C28'); rect(15, 65, 1, 7, '#B95C28'); rect(13, 63, 2, 2, '#5F8A5A');
    rect(11, 67, 2, 2, '#FFE08A'); rect(15, 67, 2, 2, '#FFE08A'); rect(12, 70, 4, 1, '#FFE08A');
    for (const [x, y] of [[12, 58], [20, 58], [22, 59], [4, 59], [9, 62], [104, 58], [109, 60], [18, 70], [108, 70], [1, 71]]) { rect(x, y - 1, 1, 2, '#4C7466'); rect(x + 1, y - 3, 1, 4, '#5F8A70'); rect(x + 2, y, 1, 1, '#4C7466'); }

    // The arcade machine
    const a = CABINET;
    rect(a - 4, 59, 31, 2, '#22152F'); // shadow
    rect(a - 1, 20, 25, 40, C.line);
    rect(a - 3, 43, 29, 6, C.line);
    rect(a, 21, 23, 38, '#2F7F7B'); rect(a, 21, 3, 38, '#3F9C93'); rect(a + 20, 21, 3, 38, '#22595F');
    rect(a, 21, 23, 8, '#D84F86'); rect(a + 1, 22, 21, 6, C.cream); rect(a + 1, 27, 21, 1, '#E8C79A');
    text('PLAY', a + 12, 22, 1, '#7430B4');
    rect(a + 2, 30, 19, 13, C.line); // screen
    rect(a - 2, 44, 27, 3, C.woodLight); rect(a - 2, 47, 27, 1, C.woodDark);
    rect(a + 4, 42, 1, 3, C.cream); rect(a + 3, 40, 3, 3, C.pink); rect(a + 3, 40, 1, 1, C.white);
    rect(a + 13, 44, 2, 1, C.gold); rect(a + 17, 44, 2, 1, C.red);
    rect(a + 6, 50, 11, 7, '#1F4A52'); rect(a + 8, 52, 1, 3, C.gold); rect(a + 13, 52, 2, 2, '#D84F86');
    rect(a + 3, 58, 17, 1, '#1F4A52');
  }

  // The moving parts of the forest. Slow on purpose, Smidge is the star.
  function drawLife(p, t, mood) {
    LIGHTS.forEach(([x, y, color], i) => { if ((Math.floor(t / 1100) + i * 2) % 5) p.rect(x, y + 1, 2, 2, color); });
    // Now and then a bat flies past the moon
    const k = (t / 14000 + 0.12) % 1;
    const bx = Math.round(-8 + k * 128);
    const by = Math.round(17 + Math.sin(k * 24) * 3);
    const flap = Math.floor(t / 190) % 2;
    p.rect(bx - 1, by, 3, 2, C.ink); p.rect(bx - 1, by - 1, 1, 1, C.ink); p.rect(bx + 1, by - 1, 1, 1, C.ink);
    for (const side of [-1, 1]) for (const [d, up] of [[2, 0], [3, 1], [4, 1], [5, 0]]) p.rect(bx + side * d, by + (flap ? 1 - up : up - 1) * (d > 2 ? 1 : 0), 1, d === 5 ? 1 : 2, C.ink);
    // Somebody lives in the old tree
    const awake = t % 6400;
    if (awake > 900 && !(awake > 3300 && awake < 3450)) for (const x of [2, 4]) p.rect(x, 41, 1, 2, '#FFD98A');
    // Fireflies over the grass
    for (let i = 0; i < 3; i++) {
      const a = t / 2600 + i * 2.1;
      if (Math.sin(t / 900 + i * 2) > -0.4) p.rect([18, 66, 104][i] + Math.sin(a) * 5, 47 + Math.sin(a * 1.7) * 4, 1, 1, '#FFE6A8');
    }

    // The screen of the arcade machine shows how things are going
    const x = CABINET + 3;
    const s = Math.floor(t / 450);
    if (mood === 'error') {
      p.rect(x, 31, 17, 11, '#4A1B2E');
      for (let i = 0; i < 7; i++) { p.rect(x + 5 + i, 33 + i, 1, 1, '#FF8A80'); p.rect(x + 11 - i, 33 + i, 1, 1, '#FF8A80'); }
      return;
    }
    p.rect(x, 31, 17, 11, '#1C2A4A');
    if (mood === 'success' || mood === 'levelup') {
      p.rect(x + 5, 33, 7, 4, C.gold); p.rect(x + 6, 37, 5, 1, C.gold); p.rect(x + 8, 38, 1, 2, C.gold); p.rect(x + 6, 40, 5, 1, C.goldDark);
      p.rect(x + 3, 34, 2, 2, C.goldDark); p.rect(x + 12, 34, 2, 2, C.goldDark); p.rect(x + 6, 34, 1, 2, C.white);
    } else if (mood === 'thinking' || mood === 'waiting') {
      for (let i = 0; i < 3; i++) p.rect(x + 4 + i * 4, 36, 2, 2, s % 4 > i ? C.teal : '#3A4A74');
    } else {
      // A tiny game: a ghost, a ship and its shot
      const g = x + 3 + Math.abs((s % 12) - 6);
      p.rect(g, 33, 5, 3, C.pink); p.rect(g + (s % 2), 36, 1, 1, C.pink); p.rect(g + 3 + (s % 2), 36, 1, 1, C.pink);
      p.rect(g + 1, 34, 1, 1, C.ink); p.rect(g + 3, 34, 1, 1, C.ink);
      const ship = x + 4 + Math.abs(((s * 2 + 3) % 16) - 8);
      p.rect(ship, 40, 3, 1, C.teal); p.rect(ship + 1, 39, 1, 1, C.teal);
      p.rect(ship + 1, 38 - (Math.floor(t / 150) % 3), 1, 1, C.gold);
    }
  }

  // ---------- Smidge ----------
  // x, y: the middle of the bottom of the hat. lean: how far the tip hangs to one side.
  function hatBoxes({ hat, hatLight, hatDark, band: gold, bandDark }, x, y, lean, brim) {
    const boxes = [];
    const layer = (up, wide, high, k, c) => {
      const at = Math.round(x + lean * k - wide / 2);
      boxes.push([at, y - up, wide, high, c || hat], [at, y - up, 2, high, hatLight], [at + wide - 3, y - up, 3, high, hatDark]);
      return at;
    };
    layer(2, brim, 2, 0); boxes.push([x - brim / 2 + 2, y - 3, brim - 4, 1, hatLight], [x - brim / 2 + 1, y - 1, brim - 2, 1, hatDark]);
    const band = layer(6, 22, 3, 0.15);
    boxes.push([band, y - 6, 22, 3, gold], [band + 18, y - 6, 4, 3, bandDark], [band + 8, y - 6, 5, 3, C.cream], [band + 9, y - 5, 3, 1, bandDark]);
    const low = layer(10, 19, 4, 0.35);
    layer(14, 15, 4, 0.6);
    layer(17, 10, 3, 0.85);
    const tip = Math.round(x + lean + 2);
    boxes.push([tip, y - 19, 8, 3, hat], [tip, y - 19, 8, 1, hatLight], [tip + 6, y - 18, 3, 2, hatDark]);
    boxes.push([tip + 8, y - 17, 3, 3, gold], [tip + 9, y - 18, 1, 5, gold], [tip + 7, y - 16, 5, 1, gold]);
    boxes.push([low + 7, y - 12, 1, 5, gold], [low + 5, y - 10, 5, 1, gold], [low + 6, y - 11, 3, 3, gold]); // the star in front
    return boxes;
  }

  function drawFace(p, cx, y, o) {
    const x = cx + (o.look || 0);
    const up = o.lookUp || 0;
    const { eye, white, shine } = o.skin;
    for (const side of [-1, 1]) {
      const e = x + side * 8 - 1; // eyes are 3 wide
      const row = y - up;
      if (o.eyes === 'closed') p.rect(e - 1, row + 3, 5, 1, eye);
      else if (o.eyes === 'half') { p.rect(e, row + 2, 3, 3, eye); }
      else if (o.eyes === 'happy') { p.rect(e - 1, row + 3, 1, 1, eye); p.rect(e, row + 2, 3, 1, eye); p.rect(e + 3, row + 3, 1, 1, eye); }
      else if (o.eyes === 'dizzy') for (const [dx, dy] of [[-1, 0], [3, 0], [0, 1], [2, 1], [1, 2], [0, 3], [2, 3], [-1, 4], [3, 4]]) p.rect(e + dx, row + dy, 1, 1, eye);
      else if (o.eyes === 'wide') { p.rect(e - 1, row - 1, 5, 7, white); p.rect(e, row + 1 - (o.lookUp || 0), 3, 3, eye); }
      else { p.rect(e, row, 3, 5, eye); p.rect(e + (o.look > 0 ? 1 : 0), row, 2, 2, shine); }
      p.rect(cx + clamp(o.look || 0, -1, 1) + side * 12 - (side > 0 ? 1 : 2), y + 5, 4, 2, o.skin.cheek);
    }
    const m = y + 5 - Math.max(0, up);
    if (o.mouth === 'open') { p.rect(x - 1, m, 3, 3, eye); p.rect(x - 1, m + 2, 3, 1, '#C9506B'); }
    else if (o.mouth === 'yawn') { p.rect(x - 2, m - 1, 5, 6, eye); p.rect(x - 1, m + 3, 3, 2, '#C9506B'); }
    else if (o.mouth === 'small') p.rect(x - 1, m + 1, 3, 1, eye);
    else if (o.mouth === 'round') p.rect(x, m, 2, 2, eye);
    else { p.rect(x - 2, m, 1, 1, eye); p.rect(x + 2, m, 1, 1, eye); p.rect(x - 1, m + 1, 3, 1, eye); p.rect(x, m, 1, 1, eye); } // the little cat mouth
  }

  // x: the middle, y: the soles of his feet. tall and wide: more or less than normal.
  // arms: 0 hangs, 1 straight out, 2 up. hatUp: how high the hat is above his head.
  function drawSmidge(p, options) {
    const o = { x: CX, y: FLOOR, tall: 0, wide: 0, eyes: 'open', arms: 0, lean: 0, hatUp: 0, skin: p.look, ...options };
    const s = o.skin;
    const w = Math.round((32 + o.wide) / 2) * 2;
    const h = Math.max(4, Math.round(20 + o.tall));
    const x = Math.round(o.x) - w / 2;
    const feet = o.feet === undefined ? 3 : o.feet;
    const bottom = Math.round(o.y) - feet;
    const y = bottom - h;
    const boxes = [];
    // Feet
    if (o.wave !== undefined) for (let i = 0; i < 5; i++) boxes.push([x + 1 + i * (w / 5), bottom - 1, 4, 3 + ((i + o.wave) % 2), i > 3 ? s.side : s.body]);
    else if (feet) {
      const step = o.step || [0, 0];
      [-1, 1].forEach((side, i) => boxes.push([o.x + side * (w * 0.29) - 3, bottom - 1 - step[i], 6, feet + 1, s.foot], [o.x + side * (w * 0.29) - 3, bottom + feet - 1 - step[i], 6, 1, s.low]));
    }
    // Arms. The hand moves in a small bow around the shoulder.
    [-1, 1].forEach((side, i) => {
      const a = o.hands ? o.hands[i] : o.arms;
      const shoulder = y + h * 0.42;
      const out = a > 1.4 ? 8 : a > 0.5 ? 7 : 4;
      const hx = side < 0 ? x - out : x + w + out - 5;
      const hy = shoulder + 3 - a * 7;
      const root = side < 0 ? x - 2 : x + w - 1;
      boxes.push([root, shoulder + (a > 1.4 ? -2 : 0), 3, 5, s.side], [hx + (side < 0 ? 2 : -1), mix(shoulder, hy, 0.5), 4, 5, s.side], [hx, hy, 5, 5, s.hand], [hx, hy + 4, 5, 1, s.side]);
    });
    // The clay block
    boxes.push([x + 1, y, w - 2, h, s.body], [x, y + 1, w, Math.max(1, h - 2), s.body]);
    if (h > 7) {
      boxes.push([x + w - 3, y + 1, 3, h - 2, s.side], [x + 1, bottom - 2, w - 2, 2, s.low], [x, bottom - 3, w, 2, s.low], [x + 1, y + 2, w - 5, 1, s.light], [x + 1, y + 3, 1, 4, s.light]);
    } else boxes.push([x + 1, bottom - 1, w - 2, 1, s.low]);
    p.stamp(boxes, s.line);
    if (h > 12) for (const [dx, dy, color, big] of PATTERNS[s.pattern] || []) { // the marks move along when he gets flat or tall
      const [mx, my] = [Math.round(o.x + (dx * w) / 32), Math.round(y + ((8 + dy) * h) / 20)];
      p.rect(mx, my, 1, 1, s[color]);
      if (big) { p.rect(mx - 1, my, 3, 1, s[color]); p.rect(mx, my - 1, 1, 3, s[color]); }
    }
    if (p.gaze && o.eyes === 'open') {
      o.look = clamp(Math.round((p.gaze.x - o.x) / 9), -3, 3);
      o.lookUp = clamp(Math.round((y + 10 - p.gaze.y) / 9), -1, 2);
    }
    if (h > 12) drawFace(p, Math.round(o.x), Math.round(y + h * 0.36 + 1), o);
    else if (h < 7) for (const e of [-9, 7]) p.rect(o.x + e, bottom - 3, 4, 1, s.eye);
    if (o.chin) { p.stamp([[o.x + 10, bottom - 6, 9, 4, s.side], [o.x + 5, bottom - 8, 6, 5, s.hand], [o.x + 5, bottom - 4, 6, 1, s.side]], s.foot); }
    if (!o.noHat) p.stamp(hatBoxes(p.look, Math.round(o.x), y + 1 - Math.round(o.hatUp), o.lean, clamp(w + 4, 32, 40)), s.line);
    return y;
  }

  // His shadow gets smaller when he jumps
  function shadow(p, x, up, wide = 34) {
    const w = Math.round((wide - up) / 2) * 2;
    p.rect(x - w / 2, FLOOR - 1, w, 2, '#22152F'); p.rect(x - w / 2 + 3, FLOOR - 2, w - 6, 4, '#22152F');
  }

  // A jump: duck, stretch, float, land flat, and back. k goes from 0 to 1.
  function jump(k, high) {
    if (k <= 0 || k >= 1) return { up: 0, tall: 0, wide: 0, lean: 0, hatUp: 0 };
    if (k < 0.22) { const d = Math.sin((k / 0.22) * Math.PI * 0.5); return { up: 0, tall: -4 * d, wide: 5 * d, lean: 0, hatUp: -d }; }
    if (k < 0.76) {
      const f = (k - 0.22) / 0.54;
      const fast = Math.abs(f - 0.5) * 2;
      return { up: Math.sin(f * Math.PI) * high, tall: 3 * fast, wide: -3 * fast, lean: (0.5 - f) * -4, hatUp: f > 0.45 ? Math.sin((f - 0.45) * 5.7) * 3 : 0 };
    }
    const f = (k - 0.76) / 0.24;
    return { up: 0, tall: -5 * Math.cos(f * Math.PI * 1.4) * (1 - f), wide: 6 * Math.cos(f * Math.PI * 1.4) * (1 - f), lean: 2 * (1 - f), hatUp: 0 };
  }

  function bubble(p, x, y, w, h) { // cream paper with a small tail to the left
    p.stamp([[x + 1, y, w - 2, h, C.cream], [x, y + 1, w, h - 2, C.cream], [x + 1, y + h, 3, 1, C.cream], [x, y + h + 1, 2, 1, C.cream]], C.line);
    p.rect(x + 1, y + h - 1, w - 2, 1, '#E3C7A0'); p.rect(x + 1, y + h - 1, 3, 1, C.cream);
  }

  // The hammer. y is the bottom of its head.
  function drawHammer(p, y) {
    const top = y - 20;
    p.stamp([[CX - 3, top - 60, 7, 60, C.wood], [CX - 3, top - 60, 2, 60, C.woodLight], [CX + 2, top - 60, 2, 60, C.woodDark]], C.line);
    p.stamp([
      [CX - 20, top + 1, 41, 18, '#6D5E96'], [CX - 20, top + 1, 41, 3, '#A394C8'], [CX - 20, top + 14, 41, 5, '#493C6E'],
      [CX - 24, top, 8, 20, C.gold], [CX - 24, top, 8, 2, '#FFE6A8'], [CX - 24, top + 16, 8, 4, C.goldDark],
      [CX + 17, top, 8, 20, C.gold], [CX + 17, top, 8, 2, '#FFE6A8'], [CX + 17, top + 16, 8, 4, C.goldDark]
    ], C.line);
    p.rect(CX - 1, top + 5, 3, 9, C.cream); p.rect(CX - 4, top + 8, 9, 3, C.cream); p.rect(CX - 2, top + 7, 5, 5, C.cream);
  }

  // Small clouds that fly apart
  function puff(p, x, y, k, wide, high, colors) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const size = Math.round(9 * (1 - k)) + 1;
      const go = 0.35 + k * (0.55 + noise(i) * 0.3);
      p.rect(x + Math.cos(a) * wide * go - size / 2, y + Math.sin(a) * high * go - size / 2, size, size, colors[i % colors.length]);
    }
  }

  // ---------- One picture for each mood ----------
  const BREATH = 420;
  const REST = 3100; // the small gestures start here
  const TURN = Math.PI * 4 * BREATH; // one gesture takes two breaths, then he is back where he started
  // What he does when nothing happens. u: seconds since the gesture started. Each one changes the calm pose a little.
  const gestures = {
    wave(u, o) {
      const on = hold(u, 1.3, 1.6, 3.3, 3.6);
      o.hands = [on * 1.8 + (on > 0.9 ? Math.sin(u * 13) * 0.6 : 0) - hold(u, 1.1, 1.25, 1.3, 1.45) * 0.4, 0.3 * on];
      if (on > 0.5) { o.mouth = 'open'; o.eyes = u > 2.2 ? 'happy' : o.eyes; o.lean = -1.5 + Math.sin(u * 6.5); }
    },
    lookAround(u, o) {
      o.look = Math.round(3 * (hold(u, 2.5, 2.7, 3.9, 4.1) - hold(u, 0.8, 1, 2.2, 2.4)));
      o.lean -= o.look * 0.7;
      if ((u > 0.8 && u < 0.95) || (u > 2.4 && u < 2.55)) o.eyes = 'closed';
    },
    hatSlips(u, o) {
      const slip = hold(u, 0.8, 1.5, 2.5, 2.7);
      o.lean += slip * -5 + (u > 2.7 && u < 4 ? Math.sin((u - 2.7) * 11) * 3 * (4 - u) / 1.3 : 0);
      o.hatUp = -3 * slip + Math.sin(between(u, 2.6, 3) * Math.PI) * 5;
      if (u > 1.2 && u < 2.6) { o.lookUp = 1; o.mouth = 'small'; }
      if (u > 2.3 && u < 3.1) o.hands = [0, 2];
      if (u > 3 && u < 3.9) o.eyes = 'happy';
    },
    firefly(u, o) {
      const k = between(u, 0.3, 4.8);
      o.fly = [CX - 34 + k * 74, 34 - Math.sin(k * Math.PI) * 14 + Math.sin(u * 5) * 2.5, Math.floor(u * 3) % 2];
      if (k > 0 && k < 1) { o.look = Math.round(clamp((k - 0.5) * 9, -3, 3)); o.lookUp = 1; o.mouth = k > 0.3 && k < 0.7 ? 'open' : o.mouth; } else o.fly = null;
    },
    yawn(u, o) {
      const on = hold(u, 1, 1.6, 2.7, 3);
      o.tall += on * 3; o.wide -= on * 2; o.arms = on * 1.7; o.lean += on * 2;
      if (on > 0.3) { o.eyes = 'closed'; o.mouth = 'yawn'; } else if (u > 3 && u < 4) o.eyes = u < 3.5 ? 'half' : 'open';
      const after = hold(u, 3, 3.1, 3.15, 3.4);
      o.tall -= after * 2; o.wide += after * 3;
    },
    hop(u, o) { // he watches the game on the machine, and it goes well
      if (u > 0.6 && u < 4.3) { o.look = 3; o.lean -= 1; }
      const j = jump(between(u, 2.2, 3.1), 8);
      o.up = j.up; o.tall += j.tall; o.wide += j.wide; o.lean += j.lean; o.hatUp = j.hatUp;
      if (u > 2.2 && u < 3.8) { o.eyes = 'happy'; o.mouth = 'open'; o.arms = u < 3.2 ? 2 * hold(u, 2.35, 2.45, 2.9, 3.2) : 0; }
    }
  };
  const ORDER = ['wave', null, 'lookAround', 'hatSlips', null, 'firefly', 'hop', null, 'yawn', null]; // null: just breathing

  const moods = {
    idle(p, t) {
      const breath = Math.sin(t / BREATH);
      const o = { tall: Math.round(breath), wide: breath < -0.4 ? 2 : 0, lean: Math.sin(t / BREATH - 0.9) * 0.9, mouth: 'cat', up: 0 };
      const n = Math.floor((t - REST) / TURN);
      const u = (t - REST - n * TURN) / 1000;
      if ((u > 0.35 && u < 0.5) || (u > 4.55 && u < 4.7)) o.eyes = 'closed';
      const gesture = n >= 0 && ORDER[n % ORDER.length];
      if (gesture) gestures[gesture](u, o);
      shadow(p, CX, o.up);
      drawSmidge(p, { ...o, y: FLOOR - o.up });
      if (o.fly) { const [x, y, lit] = o.fly; if (lit) p.rect(x - 1, y - 1, 3, 3, C.goldDark); p.rect(x, y, 1, 1, '#FFE6A8'); p.rect(x - 1, y - 1 + lit, 1, 1, C.cream); }
    },
    thinking(p, t) {
      // Small magic sparks go around the hat: first the ones behind it, then the ones in front
      const sparks = (front) => {
        for (let i = 0; i < 4; i++) {
          const a = t / 760 + (i * Math.PI) / 2;
          if (Math.sin(a) > 0 === front) p.star(CX + Math.cos(a) * 25, 34 + Math.sin(a) * 6, [C.gold, C.pink, C.teal, C.cream][i], i % 2 === 0);
        }
      };
      const breath = Math.sin(t / 460);
      const turn = Math.floor(t / 2600) % 3;
      shadow(p, CX, 0);
      sparks(false);
      drawSmidge(p, {
        tall: Math.round(breath), wide: breath < -0.4 ? 2 : 0, lean: Math.sin(t / 460 - 0.9) * 1.4, eyes: t % 2600 < 150 ? 'closed' : 'open',
        look: turn === 1 ? -2 : 2, lookUp: 2, mouth: 'small', chin: true, hands: [0.2, -9], step: [Math.floor(t / 260) % 4 === 0 ? 1 : 0, 0]
      });
      sparks(true);
      p.stamp([[68, 17, 2, 2, C.cream]], C.line);
      const y = 3 + Math.round(Math.sin(t / 620));
      p.stamp([[76, y, 19, 12, C.cream], [74, y + 2, 23, 8, C.cream], [79, y - 1, 9, 2, C.cream], [72, y + 11, 3, 3, C.cream]], C.line);
      for (let i = 0; i < Math.floor(t / 420) % 4; i++) p.rect(79 + i * 5, y + 5, 3, 3, C.ink);
    },
    waiting(p, t) {
      const c = t % 2800;
      const j = jump(between(c, 100, 900), 7);
      const waving = c > 850 && c < 2500;
      shadow(p, CX, j.up);
      drawSmidge(p, {
        ...j, y: FLOOR - j.up, eyes: c > 2550 && c < 2700 ? 'closed' : 'open', mouth: 'open',
        hands: c < 850 ? [j.up / 4, j.up / 4] : waving ? [1.8 + Math.sin(c / 85) * 0.6, 0.3] : [0, 0], step: [0, waving && Math.floor(c / 300) % 2 ? 1 : 0]
      });
      const y = 4 - Math.round(j.up / 4);
      bubble(p, 69, y, 13, 14);
      p.rect(74, y + 3, 3, 5, C.red); p.rect(74, y + 10, 3, 2, C.red);
    },
    coding(p, t) {
      const HIT = 640;
      const drop = between(t, 520, HIT);
      const lift = between(t, 1300, 1600);
      const under = FLOOR - 5; // where the hammer stops
      // The hammer peeks in, pulls back, and comes down
      let hammer = -8 + smooth(between(t, 160, 380)) * 22 - smooth(between(t, 400, 520)) * 9;
      hammer = mix(hammer, under, drop * drop) - lift * lift * (under + 10);
      // The hat jumps off and lands again a bit later
      const fly = between(t, HIT, 1880);
      if (t < HIT) {
        const scared = smooth(between(t, 180, 300));
        shadow(p, CX, 0, 34 + between(t, 160, 600) * 16);
        drawSmidge(p, {
          eyes: t > 150 ? 'wide' : 'open', lookUp: Math.round(scared * 1), mouth: t > 150 ? 'round' : 'cat', arms: scared * 2,
          tall: scared * 2 - between(t, 420, 560) * 6, wide: -scared * 2 + between(t, 420, 560) * 6, lean: scared * -1.5
        });
        if (t > 180 && t < 520) p.text('!', 72, 5, 2, C.gold, C.line);
      } else if (t < 1450) { // flat as a pancake. When the hammer goes up he sticks to it for a moment.
        const pull = smooth(between(t, 1330, 1450));
        shadow(p, CX, 0, 58 - pull * 24);
        drawSmidge(p, { feet: 0, y: FLOOR, tall: -15 + pull * 24, wide: 24 - pull * 32, arms: pull * 1.2, noHat: true, eyes: 'dizzy', mouth: 'round' });
      } else {
        const k = between(t, 1450, 2350);
        const wobble = Math.cos(k * Math.PI * 5) * (1 - k) * (1 - k);
        shadow(p, CX, 0);
        drawSmidge(p, {
          tall: wobble * 8, wide: -wobble * 8, noHat: fly < 1, lean: Math.sin(k * 16) * 3 * (1 - k), arms: (1 - k) * 0.8,
          eyes: k < 0.62 ? 'dizzy' : t > 2480 ? 'open' : 'happy', mouth: k < 0.62 ? 'round' : 'cat', look: Math.round(Math.sin(k * 14) * 2 * (1 - k))
        });
        if (t < 2350) for (let i = 0; i < 3; i++) {
          const a = t / 190 + (i * Math.PI * 2) / 3;
          p.star(CX + Math.cos(a) * 21, 37 + Math.sin(a) * 4, C.cream, i === 0);
        }
      }
      if (t < 1600) drawHammer(p, Math.round(hammer));
      if (fly > 0 && fly < 1) {
        const x = CX - Math.sin(Math.min(1, fly * 1.15) * Math.PI) * 32;
        const y = fly < 0.12 ? 42 : 42 + Math.sin(between(fly, 0.12, 0.75) * Math.PI) * 3 - Math.sin(between(fly, 0.75, 1) * Math.PI) * 5;
        p.stamp(hatBoxes(p.look, Math.round(x), Math.round(y), Math.sin(fly * 9) * 5, 36), p.look.line);
      }
      if (t > HIT && t < 1250) { // dust and small stones along the ground
        const k = 1 - (1 - between(t, HIT, 1250)) ** 2;
        for (let i = 0; i < 14; i++) {
          const side = i % 2 ? 1 : -1;
          const size = k < 0.45 ? 4 : k < 0.75 ? 3 : 2;
          p.rect(CX + side * (25 + k * (6 + noise(i) * 24)), FLOOR - 3 - Math.sin(k * Math.PI) * noise(i + 9) * 20, size, size, [C.cream, '#8C6F8E', C.gold, '#6B4F78'][i % 4]);
        }
      }
      if (t > HIT && t < 1800) {
        const pop = t < HIT + 90 ? 2 : 0;
        p.text('SMASH!', MIDDLE, 3 + pop, 3, C.pink, C.line);
      }
    },
    success(p, t) {
      const n = Math.floor(t / 700);
      const last = n > 2;
      const j = last ? jump(0) : jump((t % 700) / 700, 13 - n * 2);
      const x = CX + (last ? 0 : Math.round(Math.sin((t / 700) * Math.PI) * 5));
      shadow(p, x, j.up);
      for (let i = 0; i < 26; i++) { // paper snow
        const speed = 19 + noise(i) * 9;
        const y = -4 - noise(i + 3) * 44 + t / speed;
        if (y < 66) p.rect(4 + noise(i + 31) * 104 + Math.sin(t / 260 + i) * 3, y, Math.floor(t / 210 + i) % 3 ? 2 : 1, 2, [C.pink, C.teal, C.cream, C.gold][i % 4]);
      }
      const wave = last ? 1 - between(t, 2300, 2550) : 1;
      drawSmidge(p, { ...j, x, y: FLOOR - j.up, eyes: t > 2500 ? 'open' : 'happy', mouth: wave ? 'open' : 'cat', hands: last ? [wave * 2, wave * 2] : [clamp(j.up / 4, 0.3, 2), clamp(j.up / 4, 0.3, 2)] });
      for (let i = 0; i < 4; i++) {
        const k = (t / 1300 + i * 0.27) % 1;
        if (k < 0.55) p.star([16, 72, 24, 80][i], [22, 12, 12, 26][i] - k * 6, C.gold, k > 0.12 && k < 0.42);
      }
    },
    error(p, t) {
      const gone = between(t, 150, 520);
      const back = between(t, LENGTH.error - 420, LENGTH.error - 60);
      if (t < 230 || back > 0.25) {
        shadow(p, CX, 0);
        const d = t < 230 ? between(t, 0, 200) : back > 0.25 ? 1 - between(back, 0.25, 0.9) : 0;
        drawSmidge(p, { tall: -5 * d, wide: 6 * d, eyes: t < 230 ? 'wide' : back < 1 ? 'closed' : 'open', mouth: t < 230 ? 'round' : 'cat', hatUp: t < 230 ? d * 4 : 0 });
      } else { // only his ghost is left, a bit embarrassed
        const float = 5 + Math.sin(t / 330) * 2.4;
        const x = CX + Math.round(Math.sin(t / 520) * 4);
        shadow(p, x, 12);
        drawSmidge(p, {
          x, y: FLOOR - float, skin: GHOST, wave: Math.floor(t / 300) % 2, tall: -1, wide: -2, lean: Math.sin(t / 330 - 1) * 2.5, hatUp: 1.5 + Math.sin(t / 330 - 0.8) * 1.2,
          look: [-3, -3, 0, 3, 3, 0][Math.floor(t / 420) % 6], eyes: t % 1500 < 150 ? 'closed' : 'open', mouth: 'round', arms: 0.9 + Math.sin(t / 330) * 0.3
        });
      }
      const k = gone > 0 && gone < 1 ? gone : back > 0 && back < 1 ? back : null;
      if (k !== null) puff(p, CX, FLOOR - 16, k, 30, 24, [C.cream, '#CFC3E0', '#A394C8']);
      if (t > 420 && back === 0) p.text('OOPS!', MIDDLE, t < 520 ? 4 : 3, 2, '#FFA097', C.line);
    },
    levelup(p, t) {
      // A golden step rises out of the street and lifts him up
      const high = 7 * hold(t, 380, 700, 3800, 4050);
      const j = jump(between(t, 100, 1000), 7);
      const bob = t > 1000 && t < 3700 ? Math.sin((t - 1000) / 210) : 0;
      if (high >= 1) {
        const y = FLOOR + 1 - high;
        p.stamp([[CX - 21, y + 2, 42, high, C.goldDark], [CX - 22, y - 1, 44, 3, C.gold], [CX - 22, y - 1, 44, 1, '#FFE6A8']], C.line);
        if (high > 5) p.rect(CX - 2, y + 4, 4, 2, C.cream);
      } else shadow(p, CX, j.up);
      drawSmidge(p, {
        y: FLOOR - Math.round(high) - j.up - (high >= 1 ? 1 : 0), tall: j.tall + Math.round(bob), wide: j.wide - Math.round(bob), lean: j.lean + bob * 1.5, hatUp: t > 1000 && bob > 0.7 ? 1 : 0,
        eyes: t > 3950 ? 'open' : t > 350 ? 'happy' : 'open', mouth: t < 3950 ? 'open' : 'cat', arms: 2 * hold(t, 300, 420, 3700, 3950)
      });
      for (let i = 0; i < 14; i++) { // sparks go up on both sides
        const k = (noise(i + 7) + t / 2300) % 1;
        const side = i % 2 ? 1 : -1;
        if (t > 500 && t < 3900) p.rect(CX + side * (24 + noise(i + 70) * 16), 62 - k * 44, k < 0.7 ? 2 : 1, k < 0.7 ? 3 : 2, [C.gold, C.cream, C.pink, C.teal][i % 4]);
      }
      if (t > 420 && t < 3950) p.text('LEVEL UP!', MIDDLE, t < 520 ? 3 : 2, 2, C.gold, C.line);
    },

    // Clicks on him
    giggle(p, t) {
      const k = 1 - t / POKE.giggle;
      const shake = Math.sin(t / 48) * k;
      shadow(p, CX, 0);
      drawSmidge(p, { tall: -1 + shake * 2, wide: 2 - shake * 2, lean: shake * 3, eyes: 'happy', mouth: 'open', arms: 0.3 + 0.6 * k });
    },
    hop(p, t) {
      const j = jump(between(t, 0, 900), 10);
      shadow(p, CX, j.up);
      drawSmidge(p, { ...j, y: FLOOR - j.up, eyes: j.up > 4 ? 'wide' : 'happy', mouth: j.up > 4 ? 'round' : 'cat', arms: clamp(j.up / 4, 0, 2) });
    },
    tip(p, t) {
      const on = hold(t, 120, 380, 950, 1250);
      shadow(p, CX, 0);
      drawSmidge(p, { tall: -2 * on, wide: 2 * on, hands: [0, 2 * on], hatUp: 6 * on, lean: 3 * on, eyes: on > 0.5 ? 'happy' : 'open', mouth: 'cat' });
    },
    dizzy(p, t) {
      const k = 1 - between(t, 1200, POKE.dizzy);
      const x = CX + Math.round(Math.sin(t / 170) * 4 * k);
      shadow(p, x, 0);
      drawSmidge(p, { x, lean: Math.sin(t / 170 - 1) * 5 * k, tall: Math.sin(t / 85) * k, eyes: k > 0.3 ? 'dizzy' : k > 0 ? 'closed' : 'open', mouth: 'round', arms: 0.8 * k });
      if (k > 0.2) for (let i = 0; i < 3; i++) p.star(x + Math.cos(t / 190 + i * 2.1) * 21, 37 + Math.sin(t / 190 + i * 2.1) * 4, C.cream, i === 0);
    }
  };
  // The moment that best shows each mood when animations are off.
  const STILL = { idle: 700, thinking: 1400, waiting: 1165, coding: 900, success: 350, error: 1300, levelup: 1800 };
  const EYES = { giggle: 'happy', hop: 'wide', tip: 'happy', dizzy: 'dizzy' }; // a click then only changes his face

  // What he wears in the first picture. The page brings it along, and it is missing when he is the classic Smidge
  let first = null;
  try { first = JSON.parse(document.body.dataset.smidge); } catch { /* classic */ }

  class Mascot {
    constructor(canvas) {
      canvas.width = W;
      canvas.height = H;
      this.ctx = canvas.getContext('2d');
      this.paint = painter(this.ctx);
      this.paint.look = wear(first);
      this.rooms = {};
      this.base = 'idle';
      this.reaction = null;
      this.queue = [];
      this.poke = null;
      this.pokes = []; // when the last clicks were
      this.pointer = null;
      this.onpoke = null; // called with 'giggle', 'hop', 'tip' or 'dizzy'
      this.animate = true;
      this.start = performance.now();
      this.timer = null;
      this.calm = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.calm.addEventListener('change', () => this.wake());
      document.addEventListener('visibilitychange', () => this.wake());
      if (canvas.addEventListener) this.listen(canvas);
      this.wake();
    }

    // His eyes follow the mouse, and a click makes him laugh. This never leaves the picture: no XP, no messages.
    listen(canvas) {
      const place = (event) => {
        const box = canvas.getBoundingClientRect();
        return { x: ((event.clientX - box.left) / box.width) * W, y: ((event.clientY - box.top) / box.height) * H };
      };
      const onHim = ({ x, y }) => Math.abs(x - CX) < 22 && y > 22 && y < FLOOR + 1;
      canvas.addEventListener('pointermove', (event) => {
        this.pointer = place(event);
        canvas.style.cursor = onHim(this.pointer) && !this.reaction ? 'pointer' : '';
      });
      canvas.addEventListener('pointerleave', () => { this.pointer = null; });
      canvas.addEventListener('click', (event) => { if (onHim(place(event))) this.touch(); });
    }

    touch() {
      if (this.reaction) return;
      const now = performance.now();
      this.pokes = this.pokes.filter((time) => now - time < 3500);
      this.pokes.push(now);
      const dizzy = this.pokes.length > 5;
      if (this.poke && (!dizzy || this.poke.kind === 'dizzy')) return; // let him finish
      const fun = ['giggle', 'hop', 'tip'].filter((kind) => kind !== this.lastPoke);
      const kind = dizzy ? 'dizzy' : fun[Math.floor(Math.random() * fun.length)];
      if (dizzy) this.pokes = [];
      this.lastPoke = kind;
      this.poke = { kind, start: now };
      this.onpoke?.(kind);
      this.wake();
    }

    get moving() {
      return this.animate && !this.calm.matches && !document.body.classList.contains('vscode-reduce-motion');
    }

    // look: { colors, pattern } from src/smidge-look.js, or null for the classic Smidge
    setLook(look) {
      this.paint.look = wear(look);
      this.wake();
    }

    setAnimate(on) {
      if (this.animate === on) return;
      this.animate = on;
      this.wake();
    }

    setMood(mood) {
      const next = moods[mood] && !LENGTH[mood] && !POKE[mood] ? mood : 'idle';
      if (next === this.base) return;
      this.base = next;
      this.wake();
    }

    react(kind) {
      if (!LENGTH[kind]) return;
      this.poke = null;
      if (this.reaction && this.queue.length < 2) this.queue.push(kind); // let the current one finish
      else if (!this.reaction) this.reaction = { kind, start: performance.now() };
      this.wake();
    }

    wake() {
      clearTimeout(this.timer);
      if (!document.hidden) this.tick();
    }

    tick() {
      const now = performance.now();
      if (this.reaction && now - this.reaction.start > LENGTH[this.reaction.kind]) {
        const kind = this.queue.shift();
        this.reaction = kind ? { kind, start: now } : null;
      }
      if (this.poke && now - this.poke.start > POKE[this.poke.kind]) this.poke = null;
      const short = this.reaction || this.poke; // something that ends by itself
      const mood = short ? short.kind : this.base;
      this.draw(mood, this.moving ? now - (short ? short.start : this.start) : STILL[mood], this.moving ? now - this.start : STILL.idle);
      if (this.moving) this.timer = setTimeout(() => this.tick(), FRAME);
      // Still pictures: only wake up again when the current reaction is over.
      else if (short) this.timer = setTimeout(() => this.tick(), (LENGTH[mood] || POKE[mood]) - (now - short.start) + 20);
    }

    // The forest itself is drawn once and kept. "beams" are the light beams of a level up, null is without.
    room(beams) {
      if (!this.rooms[beams]) {
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        drawRoom(canvas, beams);
        this.rooms[beams] = canvas;
      }
      return this.rooms[beams];
    }

    // t: how long this mood goes on. life: the clock of the forest, it never jumps.
    draw(mood, t, life = t) {
      const { ctx, paint } = this;
      const shake = this.moving && mood === 'coding' && t > 640 && t < 900 ? (Math.floor(t / 70) % 2 ? 1 : -1) : 0;
      ctx.setTransform(1, 0, 0, 1, 0, shake);
      ctx.drawImage(this.room(mood === 'levelup' && t > 420 && t < 3900 ? Math.floor(t / 500) % 4 : null), 0, 0);
      drawLife(paint, life, mood);
      paint.gaze = this.moving && !LENGTH[mood] ? this.pointer : null;
      if (t === undefined) { shadow(paint, CX, 0); drawSmidge(paint, { eyes: EYES[mood], mouth: 'open' }); } else moods[mood](paint, t);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  // Draws a word in the pixel letters, for titles. With a shadow color the picture is one square higher.
  function pixelTitle(canvas, word, color, shadowColor) {
    const letters = [...word].map((ch) => (FONT[ch] || FONT[' '])[0].length + 1);
    canvas.width = letters.reduce((a, b) => a + b, 0) - 1;
    canvas.height = shadowColor ? 6 : 5;
    const { text } = painter(canvas.getContext('2d'));
    if (shadowColor) text(word, canvas.width / 2, 1, 1, shadowColor);
    text(word, canvas.width / 2, 0, 1, color);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', word);
  }

  // Only Smidge, without the forest, drawn once: for the cards where you choose what he wears
  Mascot.portrait = (canvas, look, face) => {
    canvas.width = 56; // this also wipes the old picture
    canvas.height = 52;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 28 - CX, 49 - FLOOR);
    const p = painter(ctx);
    p.look = wear(look);
    drawSmidge(p, { eyes: 'open', mouth: 'cat', ...face });
  };
  Mascot.first = first;
  Mascot.changed = changed;
  window.Mascot = Mascot;
  window.pixelTitle = pixelTitle;
})();
