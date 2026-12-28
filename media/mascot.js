// Smidge, the arcade companion. Everything is drawn with small squares on a
// tiny 112 x 72 picture, which is then enlarged so it looks like pixel art.
(function () {
  const W = 112;
  const H = 72;
  const FLOOR = 60;
  const CX = 50;
  const FRAME = 1000 / 14; // 14 pictures a second: smooth enough, very light

  const C = {
    body: '#E88A5C', shade: '#BD6240', light: '#FFB990', eye: '#1A1026', white: '#FFFFFF', cheek: '#FF8AA8',
    hat: '#7A35C4', hatLight: '#A855F7', hatDark: '#542089', gold: '#FFD166', green: '#B6FF65', pink: '#FF4FD8',
    cyan: '#55EFFF', ghost: '#D9F8FF', ghostShade: '#9FDDEB', wood: '#B0744A', woodDark: '#7C4A2D',
    iron: '#8F82B8', ironLight: '#C9BCEB', ironDark: '#5B4F80'
  };

  // Just the letters the mascot needs.
  const FONT = {
    A: ['.##.', '#..#', '####', '#..#', '#..#'], C: ['.###', '#...', '#...', '#...', '.###'],
    D: ['###.', '#..#', '#..#', '#..#', '###.'], E: ['####', '#...', '###.', '#...', '####'],
    F: ['####', '#...', '###.', '#...', '#...'], G: ['.###', '#...', '#.##', '#..#', '.###'], I: ['###', '.#.', '.#.', '.#.', '###'],
    H: ['#..#', '#..#', '####', '#..#', '#..#'], L: ['#...', '#...', '#...', '#...', '####'],
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
    P: ['###.', '#..#', '###.', '#...', '#...'], R: ['###.', '#..#', '###.', '#.#.', '#..#'],
    S: ['.###', '#...', '.##.', '...#', '###.'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
    U: ['#..#', '#..#', '#..#', '#..#', '.##.'], V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
    Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'], '!': ['#', '#', '#', '.', '#'], ' ': ['..', '..', '..', '..', '..']
  };

  // How long each one-time reaction lasts, in milliseconds.
  const LENGTH = { coding: 2600, success: 2600, error: 3200, levelup: 4200 };

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const between = (t, a, b) => clamp((t - a) / (b - a));
  // Same "random" numbers every time, so sparkles don't jump around between frames.
  const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  function painter(ctx) {
    const rect = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const text = (word, cx, y, size, color, shadow) => {
      const letters = [...word].map((ch) => FONT[ch] || FONT[' ']);
      const width = letters.reduce((sum, l) => sum + l[0].length + 1, -1) * size;
      const put = (dx, dy, c) => {
        let x = Math.round(cx - width / 2) + dx;
        for (const letter of letters) {
          letter.forEach((row, ry) => [...row].forEach((p, rx) => {
            if (p === '#') rect(x + rx * size, y + ry * size + dy, size, size, c);
          }));
          x += (letter[0].length + 1) * size;
        }
      };
      if (shadow) put(1, 1, shadow);
      put(0, 0, color);
    };
    const star = (x, y, color, big) => {
      rect(x, y, 1, 1, C.white);
      const r = big ? 2 : 1;
      rect(x - r, y, r, 1, color); rect(x + 1, y, r, 1, color);
      rect(x, y - r, 1, r, color); rect(x, y + 1, 1, r, color);
    };
    return { rect, text, star };
  }

  // ---------- The room: a cozy haunted forest with an arcade machine ----------
  function drawRoom() {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const { rect } = painter(canvas.getContext('2d'));
    ['#0E0A1C', '#120D25', '#171030', '#1D143C', '#241848', '#2C1C54'].forEach((c, i) => rect(0, i * 10, W, 10, c));
    // Speckled edges between the sky colours
    ['#120D25', '#171030', '#1D143C', '#241848', '#2C1C54'].forEach((c, i) => {
      for (let x = i % 2; x < W; x += 2) rect(x, i * 10 + 9, 1, 1, c);
    });
    for (let i = 0; i < 22; i++) rect(noise(i + 1) * W, noise(i + 50) * 34, 1, 1, i % 4 ? '#8F82B8' : '#F1EBFF');
    // Moon
    rect(12, 7, 10, 14, '#F6E7B4'); rect(10, 9, 14, 10, '#F6E7B4'); rect(11, 8, 12, 12, '#F6E7B4');
    rect(14, 11, 3, 3, '#DCC78A'); rect(18, 15, 2, 2, '#DCC78A');
    // Far castle
    rect(66, 34, 22, 20, '#1A1233'); rect(64, 28, 6, 26, '#1A1233'); rect(84, 26, 6, 28, '#1A1233');
    rect(65, 25, 4, 3, '#1A1233'); rect(66, 22, 2, 3, '#1A1233'); rect(85, 23, 4, 3, '#1A1233'); rect(86, 20, 2, 3, '#1A1233');
    rect(66, 33, 2, 3, '#FFD166'); rect(86, 32, 2, 3, '#FFD166'); rect(75, 40, 3, 4, '#FF9F5A');
    // Trees
    for (const [x, h] of [[3, 34], [24, 24], [35, 18], [58, 20], [106, 38]]) {
      rect(x, FLOOR - h + 8, 3, h - 6, '#120C24');
      for (let i = 0; i < 4; i++) rect(x - 5 + i, FLOOR - h + 10 - i * 4 + 6, 13 - i * 2, 5, '#150E2B');
    }
    // Ground
    rect(0, FLOOR - 2, W, H, '#241A3E');
    rect(0, FLOOR - 2, W, 1, '#4C8A3E');
    for (let x = 0; x < W; x += 3) rect(x, FLOOR - 3, 1, 1, noise(x) > 0.5 ? '#6FBF3A' : '#4C8A3E');
    for (let i = 0; i < 26; i++) rect(noise(i + 90) * W, FLOOR + 1 + noise(i + 130) * 10, 2, 1, i % 2 ? '#33264F' : '#1A1230');
    // Mushrooms
    for (const [x, y, c] of [[14, 61, '#FF4FD8'], [21, 65, '#55EFFF'], [72, 64, '#FF4FD8']]) {
      rect(x, y, 2, 3, '#F1EBFF'); rect(x - 2, y - 2, 6, 2, c); rect(x - 1, y - 3, 4, 1, c); rect(x, y - 2, 1, 1, '#FFFFFF');
    }
    // Arcade machine
    rect(86, 30, 20, 32, '#3A2763'); rect(84, 34, 2, 28, '#2A1C4A'); rect(86, 30, 20, 6, '#FF4FD8');
    rect(88, 32, 16, 2, '#FFD166'); rect(88, 38, 16, 11, '#0B0914'); rect(86, 51, 20, 3, '#6B4FA3');
    rect(90, 48, 1, 4, '#C9BCEB'); rect(89, 47, 3, 2, '#FF5C86'); rect(96, 51, 2, 1, '#B6FF65'); rect(100, 51, 2, 1, '#55EFFF');
    rect(93, 56, 6, 4, '#2A1C4A'); rect(95, 57, 2, 1, '#FFD166');
    return canvas;
  }

  // ---------- Smidge ----------
  function drawHat(p, cx, base, wide) {
    const w = 20 + (wide || 0);
    p.rect(cx - w / 2, base - 2, w, 2, C.hatLight);
    p.rect(cx - 7, base - 5, 14, 3, C.hat); p.rect(cx - 7, base - 4, 14, 1, C.gold);
    p.rect(cx - 5, base - 8, 10, 3, C.hat); p.rect(cx - 3, base - 11, 8, 3, C.hat);
    p.rect(cx, base - 13, 6, 2, C.hat); p.rect(cx + 4, base - 13, 4, 2, C.hatDark);
    p.rect(cx + 7, base - 12, 2, 2, C.gold);
    p.rect(cx - 5, base - 8, 1, 3, C.hatLight); p.rect(cx - 3, base - 11, 1, 3, C.hatLight);
  }

  function drawEyes(p, cx, y, eyes, look) {
    for (const side of [-6, 4]) {
      const x = cx + side + look;
      if (eyes === 'blink') p.rect(x - 1, y + 2, 4, 1, C.eye);
      else if (eyes === 'happy') { p.rect(x - 1, y + 2, 1, 1, C.eye); p.rect(x, y + 1, 2, 1, C.eye); p.rect(x + 2, y + 2, 1, 1, C.eye); }
      else if (eyes === 'dizzy') { p.rect(x - 1, y, 1, 1, C.eye); p.rect(x + 1, y, 1, 1, C.eye); p.rect(x, y + 1, 1, 1, C.eye); p.rect(x - 1, y + 2, 1, 1, C.eye); p.rect(x + 1, y + 2, 1, 1, C.eye); }
      else if (eyes === 'wide') { p.rect(x - 1, y - 1, 4, 5, C.white); p.rect(x, y - 1, 2, 3, C.eye); }
      else { p.rect(x, y, 2, 4, C.eye); p.rect(x, y, 1, 1, C.white); }
    }
  }

  function drawBody(p, cx, base, w, h, o) {
    const x = cx - w / 2;
    const y = base - h;
    if (!o.noFeet) for (const f of [-0.36, -0.12, 0.12, 0.36]) p.rect(cx + f * w - 1, base, 3, 2, C.shade);
    p.rect(x + 2, y, w - 4, h, C.body); p.rect(x + 1, y + 1, w - 2, h - 2, C.body); p.rect(x, y + 2, w, Math.max(1, h - 4), C.body);
    p.rect(x + 1, base - 3, w - 2, 2, C.shade); p.rect(x + 2, base - 1, w - 4, 1, C.shade);
    if (h > 8) p.rect(x + 3, y + 2, 5, 1, C.light);
    const arm = o.arms || 0;
    p.rect(x - 3, y + h * 0.45 - arm, 3, 4, C.body); p.rect(x + w, y + h * 0.45 - arm, 3, 4, C.body);
    if (h > 8) {
      const ey = y + h * 0.36;
      drawEyes(p, cx, ey, o.eyes, o.look || 0);
      p.rect(cx - 9, ey + 4, 2, 1, C.cheek); p.rect(cx + 7, ey + 4, 2, 1, C.cheek);
      const mx = cx - 1 + (o.look || 0);
      if (o.mouth === 'open') p.rect(mx, ey + 4, 2, 3, C.eye);
      else if (o.mouth === 'smile') { p.rect(mx - 1, ey + 4, 1, 1, C.eye); p.rect(mx, ey + 5, 2, 1, C.eye); p.rect(mx + 2, ey + 4, 1, 1, C.eye); }
      else p.rect(mx, ey + 5, 2, 1, C.eye);
    }
    drawHat(p, cx, y + 1, o.hatWide);
  }

  function drawGhost(p, cx, base, t) {
    const w = 22;
    const x = cx - w / 2;
    const y = base - 19;
    p.rect(x + 3, y, w - 6, 19, C.ghost); p.rect(x + 1, y + 2, w - 2, 15, C.ghost); p.rect(x, y + 5, w, 11, C.ghost);
    for (let i = 0; i < 4; i++) p.rect(x + i * 6 + (Math.floor(t / 220) % 2 ? 0 : 1), base - 3, 3, 4, C.ghost);
    p.rect(x + w - 3, y + 5, 2, 10, C.ghostShade);
    p.rect(cx - 6, y + 7, 3, 4, C.eye); p.rect(cx + 3, y + 7, 3, 4, C.eye); p.rect(cx - 1, y + 13, 3, 3, C.eye);
    p.rect(cx - 6, y + 7, 1, 1, C.white); p.rect(cx + 3, y + 7, 1, 1, C.white);
    drawHat(p, cx, y - 2 + Math.round(Math.sin(t / 260)), 0);
  }

  // cy is the bottom of the hammer head
  function drawHammer(p, cx, cy) {
    p.rect(cx - 2, cy - 44, 4, 30, C.wood); p.rect(cx + 1, cy - 44, 1, 30, C.woodDark);
    p.rect(cx - 17, cy - 16, 34, 15, C.iron); p.rect(cx - 17, cy - 16, 34, 3, C.ironLight); p.rect(cx - 17, cy - 4, 34, 3, C.ironDark);
    p.rect(cx - 19, cy - 17, 5, 17, C.pink); p.rect(cx + 14, cy - 17, 5, 17, C.cyan);
    p.star(cx, cy - 9, C.gold, true);
  }

  // ---------- One picture for each mood ----------
  const moods = {
    idle(p, t) {
      const blink = t % 3700 < 160;
      const step = Math.floor(t / 1900) % 5;
      drawBody(p, CX, FLOOR - 5 + Math.sin(t / 420) * 2, 26, 17, {
        eyes: blink ? 'blink' : 'open', look: [0, 0, 2, 0, -2][step], mouth: 'smile', arms: Math.sin(t / 420) * 1.5
      });
    },
    thinking(p, t) {
      const y = FLOOR - 6 + Math.sin(t / 300) * 2;
      const glow = Math.floor(t / 400) % 2 ? '#3E2470' : '#4A2A85';
      p.rect(CX - 17, y - 24, 34, 24, glow); p.rect(CX - 20, y - 20, 40, 16, glow); p.rect(CX - 13, y - 28, 26, 30, glow);
      drawBody(p, CX, y, 26, 17, { eyes: t % 2600 < 160 ? 'blink' : 'open', look: Math.round(Math.sin(t / 700) * 2), arms: 3 });
      const colors = [C.cyan, C.pink, C.green, C.gold];
      for (let i = 0; i < 6; i++) {
        const a = t / 650 + (i * Math.PI) / 3;
        p.star(CX + Math.cos(a) * 25, y - 12 + Math.sin(a) * 9, colors[i % 4], i % 2);
      }
      const dots = Math.floor(t / 350) % 4;
      for (let i = 0; i < dots; i++) p.rect(CX + 20 + i * 4, 16 - i, 2, 2, C.white);
    },
    waiting(p, t) {
      drawBody(p, CX, FLOOR - 2, 26, 17, { eyes: 'open', look: 0, mouth: 'open', arms: Math.floor(t / 300) % 2 ? 6 : 2 });
      const y = 12 + Math.round(Math.sin(t / 250));
      p.rect(CX + 16, y, 9, 13, C.white); p.rect(CX + 15, y + 2, 11, 9, C.white); p.rect(CX + 16, y + 13, 3, 2, C.white);
      p.rect(CX + 19, y + 2, 3, 5, C.pink); p.rect(CX + 19, y + 9, 3, 2, C.pink);
    },
    coding(p, t) {
      const drop = between(t, 520, 640);
      const lift = between(t, 1300, 1600);
      const flat = drop >= 1 && lift < 1;
      const bounce = between(t, 1600, 2400);
      const hammerY = -4 + drop * drop * (FLOOR - 2) - lift * (FLOOR + 8);
      if (t < 640) {
        drawBody(p, CX, FLOOR - 2, 26, 17, { eyes: 'wide', mouth: 'open', arms: t > 250 ? 6 : 0 });
        if (drop === 0) p.text('!', CX + 20, 22, 2, C.gold);
      } else if (flat) {
        drawBody(p, CX, FLOOR, 46, 5, { noFeet: true, hatWide: 10 });
      } else {
        const wobble = Math.sin(bounce * Math.PI * 4) * (1 - bounce);
        drawBody(p, CX, FLOOR - 2, 26 - wobble * 9, 17 + wobble * 8, { eyes: bounce < 0.7 ? 'dizzy' : 'happy', mouth: 'smile' });
        for (let i = 0; i < 3; i++) {
          const a = t / 180 + (i * Math.PI * 2) / 3;
          p.star(CX + Math.cos(a) * 14, 24 + Math.sin(a) * 3, C.gold, false);
        }
      }
      if (lift < 1) drawHammer(p, CX, Math.round(hammerY));
      if (t > 640 && t < 1300) {
        const burst = between(t, 640, 1050);
        for (let i = 0; i < 10; i++) {
          const side = i % 2 ? 1 : -1;
          p.rect(CX + side * (20 + burst * (10 + noise(i) * 16)), FLOOR - 2 - Math.sin(burst * Math.PI) * noise(i + 9) * 18, 2, 2, [C.gold, C.pink, C.cyan][i % 3]);
        }
      }
      if (t > 640 && t < 2000) p.text('SMASH!', CX, t < 1300 ? 4 : 5, 2, C.pink, C.hatDark);
    },
    success(p, t) {
      const hop = Math.abs(Math.sin(t / 210)) * 13;
      const land = hop < 2;
      drawBody(p, CX + Math.sin(t / 420) * 8, FLOOR - 2 - hop, land ? 30 : 25, land ? 14 : 18, { eyes: 'happy', mouth: 'open', arms: 5 });
      for (let i = 0; i < 22; i++) {
        const fall = (noise(i + 3) * 60 + t / 26) % 60;
        p.rect(4 + noise(i + 31) * 76 + Math.sin(t / 200 + i) * 2, fall, 2, i % 3 ? 1 : 2, [C.pink, C.cyan, C.green, C.gold][i % 4]);
      }
      for (let i = 0; i < 4; i++) p.star(14 + i * 23, 14 + Math.sin(t / 240 + i * 2) * 5, C.gold, true);
    },
    error(p, t) {
      const puff = between(t, 0, 350);
      const back = between(t, LENGTH.error - 350, LENGTH.error);
      if (back > 0.5) drawBody(p, CX, FLOOR - 2, 26, 17, { eyes: 'open', mouth: 'smile' });
      else drawGhost(p, CX + Math.sin(t / 380) * 5, FLOOR - 6 + Math.sin(t / 260) * 3, t);
      const smoke = puff < 1 ? puff : back > 0 ? back : null;
      if (smoke !== null) {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          const s = Math.round(8 * (1 - smoke)) + 1;
          p.rect(CX + Math.cos(a) * (6 + smoke * 20) - s / 2, FLOOR - 12 + Math.sin(a) * (4 + smoke * 14) - s / 2, s, s, i % 2 ? C.ironLight : C.white);
        }
      }
      if (t > 350 && back === 0) p.text('OOPS!', CX, 5, 2, C.cyan, C.hatDark);
    },
    levelup(p, t) {
      // Slow colour beams (no fast flashing)
      const beams = ['#3B1F6B', '#4B2A80'];
      for (let i = 0; i < 7; i++) p.rect(CX - 28 + i * 8, 0, 8, FLOOR - 2, beams[(i + Math.floor(t / 500)) % 2]);
      const rise = between(t, 0, 700);
      drawBody(p, CX, FLOOR - 2 - Math.sin(rise * Math.PI * 0.5) * 9 + Math.sin(t / 260) * 1.5, 26, 17, { eyes: 'happy', mouth: 'open', arms: 6 });
      for (let i = 0; i < 12; i++) {
        const up = (noise(i + 7) * 56 + t / 28) % 56;
        p.rect(CX - 28 + noise(i + 70) * 56, FLOOR - 4 - up, 2, 3, [C.green, C.cyan, C.gold][i % 3]);
      }
      p.text('LEVEL UP!', CX, 4, 2, Math.floor(t / 600) % 2 ? C.gold : C.green, C.hatDark);
    }
  };
  // The moment that best shows each mood when animations are off.
  const STILL = { idle: 400, thinking: 900, waiting: 700, coding: 900, success: 330, error: 1200, levelup: 900 };

  class Mascot {
    constructor(canvas) {
      canvas.width = W;
      canvas.height = H;
      this.ctx = canvas.getContext('2d');
      this.paint = painter(this.ctx);
      this.room = drawRoom();
      this.base = 'idle';
      this.reaction = null;
      this.queue = [];
      this.animate = true;
      this.start = performance.now();
      this.timer = null;
      this.calm = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.calm.addEventListener('change', () => this.wake());
      document.addEventListener('visibilitychange', () => this.wake());
      this.wake();
    }

    get moving() {
      return this.animate && !this.calm.matches && !document.body.classList.contains('vscode-reduce-motion');
    }

    setAnimate(on) {
      if (this.animate === on) return;
      this.animate = on;
      this.wake();
    }

    setMood(mood) {
      const next = moods[mood] && !LENGTH[mood] ? mood : 'idle';
      if (next === this.base) return;
      this.base = next;
      this.wake();
    }

    react(kind) {
      if (!LENGTH[kind]) return;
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
      const mood = this.reaction ? this.reaction.kind : this.base;
      const t = !this.moving ? STILL[mood] : now - (this.reaction ? this.reaction.start : this.start);
      this.draw(mood, t);
      if (this.moving) this.timer = setTimeout(() => this.tick(), FRAME);
      // Still pictures: only wake up again when the current reaction is over.
      else if (this.reaction) this.timer = setTimeout(() => this.tick(), LENGTH[this.reaction.kind] - (now - this.reaction.start) + 20);
    }

    draw(mood, t) {
      const { ctx, paint } = this;
      const shake = this.moving && mood === 'coding' && t > 640 && t < 900 ? (Math.floor(t / 70) % 2 ? 1 : -1) : 0;
      ctx.setTransform(1, 0, 0, 1, 0, shake);
      ctx.drawImage(this.room, 0, 0);
      // The arcade machine's screen: a tiny game of its own
      const s = Math.floor(t / 500);
      paint.rect(90 + (s % 6) * 2, 45, 3, 1, C.green);
      paint.rect(91 + ((s * 3) % 11), 40 + (s % 4), 1, 1, C.pink);
      paint.rect(90, 39, 5, 1, C.cyan);
      if (mood !== 'coding') paint.rect(CX - 11, FLOOR + 1, 22, 2, '#170F2B'); // shadow
      moods[mood](paint, t);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  // Draws a word in the pixel font, for titles.
  function pixelTitle(canvas, word, color) {
    const letters = [...word].map((ch) => (FONT[ch] || FONT[' '])[0].length + 1);
    canvas.width = letters.reduce((a, b) => a + b, 0) - 1;
    canvas.height = 5;
    painter(canvas.getContext('2d')).text(word, canvas.width / 2, 0, 1, color);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', word);
  }

  window.Mascot = Mascot;
  window.pixelTitle = pixelTitle;
})();
