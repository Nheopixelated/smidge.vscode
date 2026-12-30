// Theme Studio, the page: ready palettes, one row for each color, and a preview built with the real style sheets of the panels.
// The colors come from src/palette.js through the message 'studio-state'. Everything sent back is checked again over there.
(function () {
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  const files = document.body.dataset;
  const SHEETS = { dashboard: 'Dashboard', companion: "Smidge's panel" };

  let tokens = [];
  let presets = [];
  let pairs = [];
  let saved = {}; // the palette VS Code keeps
  let colors = {}; // the palette on this page. Both hold only what differs from the original
  let sheet = 'dashboard';
  const byId = new Map();
  const rows = new Map(); // color id -> the parts of its row
  const boards = {}; // sheet -> its preview
  let model = null; // Smidge in the preview
  let flip = null; // turns the switch in the preview on or off

  // ---------- Small helpers ----------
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
  const send = (name, more) => vscode.postMessage({ type: 'studio', do: name, ...more });

  // The same two rules as in src/palette.js
  function hex(text) {
    const found = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(text).trim());
    if (!found) return null;
    const digits = found[1].toLowerCase();
    return `#${digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits}`;
  }
  const parts = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  function contrast(a, b) {
    const [low, high] = [a, b].map((color) => {
      const [r, g, blue] = parts(color).map((n) => n / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
    }).sort((m, n) => m - n);
    return (high + 0.05) / (low + 0.05);
  }

  const now = (id) => colors[id] || byId.get(id).value;
  // Every color, also the unchanged ones. A color without a word of its own would take the one of its parent over there
  const all = () => Object.fromEntries(tokens.map((t) => [t.id, now(t.id)]));
  const text = (palette) => tokens.map((t) => palette[t.id] || t.value).join();
  const unsaved = () => text(colors) !== text(saved);

  // ---------- Changing colors ----------
  // Some shades belong to another color, like the lower edge of a button. The step between the two stays about the same.
  function shade(token, color) {
    const main = byId.get(token.follows).value;
    if (color === main) return token.value;
    const [from, to, own] = [parts(main), parts(token.value), parts(color)];
    const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    const lighter = average(to) > average(from);
    const steps = from.flatMap((f, i) => (lighter ? (f < 250 ? [(to[i] - f) / (255 - f)] : []) : (f > 5 ? [to[i] / f] : [])));
    const step = steps.length ? average(steps) : 1;
    const out = own.map((c) => Math.max(0, Math.min(255, Math.round(lighter ? c + (255 - c) * step : c * step))));
    return `#${out.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  }
  function put(id, color) {
    if (color === byId.get(id).value) delete colors[id];
    else colors[id] = color;
  }
  function change(id, color) {
    const before = now(id);
    if (color === before) return;
    const along = tokens.filter((t) => t.follows === id && now(t.id) === shade(t, before)); // not the ones you chose yourself
    put(id, color);
    for (const t of along) put(t.id, shade(t, color));
    changed();
  }
  function wear(palette) {
    colors = Object.fromEntries(tokens.filter((t) => palette[t.id] && palette[t.id] !== t.value).map((t) => [t.id, palette[t.id]]));
    for (const row of rows.values()) complain(row, '');
    changed();
  }
  // The host remembers what is not saved yet, because this page is gone when the tab is closed
  let waiting = null;
  function sendDraft() {
    clearTimeout(waiting);
    waiting = null;
    send('draft', { colors: all() });
  }
  function changed() {
    say('');
    show();
    waiting ??= setTimeout(sendDraft, 150);
  }

  // ---------- One row for each color ----------
  function row(token) {
    const id = `c-${token.id.replace('.', '-')}`;
    const bits = {
      picker: el('input', { type: 'color', id, value: now(token.id), oninput: (e) => { complain(r, ''); change(token.id, e.target.value); } }),
      field: el('input', {
        type: 'text', class: 'hex', maxlength: 20, spellcheck: 'false', autocomplete: 'off', 'aria-label': `${token.name}, color code`, 'aria-describedby': `${id}-note`,
        oninput: (e) => typed(r, e.target.value, false), onchange: (e) => typed(r, e.target.value, true)
      }),
      was: el('span'), is: el('span'),
      reset: el('button', { class: 'reset', 'aria-label': `Reset ${token.name}`, title: `Back to ${token.value}`, onclick: () => { complain(r, ''); change(token.id, token.value); show(); r.picker.focus(); } }, 'Reset'),
      note: el('p', { class: 'note', id: `${id}-note` })
    };
    bits.was.style.backgroundColor = token.value;
    const r = { token, wrong: '', ...bits };
    r.node = el('li', { class: 'color', 'data-id': token.id, onfocusin: () => showPart(token.id) },
      r.picker,
      el('div', { class: 'name' }, el('label', { for: id }, token.name), token.help && el('p', { class: 'help' }, token.help)),
      r.field,
      el('span', { class: 'sample', title: 'Left: the original color. Right: yours.', 'aria-hidden': 'true' }, r.was, r.is),
      r.reset, r.note);
    rows.set(token.id, r);
    return r.node;
  }
  function complain(r, words) {
    r.wrong = words;
    if (words) r.field.setAttribute('aria-invalid', 'true');
    else r.field.removeAttribute('aria-invalid');
  }
  // While you type, only a whole code counts. The last good color stays until then
  function typed(r, value, done) {
    const color = hex(value);
    const impossible = !/^\s*#?[0-9a-f]{0,6}\s*$/i.test(value);
    if (color && (done || value.trim().replace('#', '').length === 6)) {
      complain(r, '');
      change(r.token.id, color);
      if (done) r.field.value = color;
      show();
    } else if (done || impossible) {
      complain(r, `This is not a color code, so ${now(r.token.id)} stays. Use # and six signs from 0 to 9 and a to f, like #ffc95c.`);
      show();
    }
  }

  // ---------- The preview ----------
  // Each preview lives in its own shadow root, so the two style sheets can't get in each other's way.
  // spot: which color this part shows. A click on it goes to that color.
  const spot = (id, node) => {
    node.dataset.color = id;
    node.title = byId.get(id).name;
    return node;
  };
  const quiet = (node) => { // it only looks like a button
    node.tabIndex = -1;
    return node;
  };
  function board(name, styles, build) {
    const host = el('div', { class: `board ${name}`, 'aria-hidden': 'true' });
    const root = host.attachShadow({ mode: 'open' });
    const ready = styles.map((href) => new Promise((done) => {
      root.append(el('link', { rel: 'stylesheet', href, onload: done, onerror: done }));
    }));
    host.hidden = true;
    Promise.all(ready).then(() => { host.hidden = false; });
    root.append(...build());
    host.addEventListener('mousedown', (e) => e.preventDefault()); // the keyboard stays where it is
    host.addEventListener('click', (e) => {
      e.preventDefault();
      const part = e.composedPath().find((n) => n.dataset?.color);
      if (part) jump(part.dataset.color);
    });
    boards[name] = host;
    return host;
  }
  const word = (letters, color) => {
    const canvas = el('canvas', { class: 'pixels' });
    window.pixelTitle(canvas, letters, color);
    return canvas;
  };
  function cup() {
    const canvas = el('canvas', { class: 'pixels', width: 8, height: 8 });
    const c = canvas.getContext('2d');
    ['.oooooo.', 'oowoooDo', 'o.woooDo', 'oowooDoo', '..oooD..', '...oD...', '..oooD..', '.ooooDD.'].forEach((line, y) => [...line].forEach((ch, x) => {
      if (ch === '.') return;
      c.fillStyle = { o: '#FFD166', w: '#FFF3CC', D: '#D99A3C' }[ch];
      c.fillRect(x, y, 1, 1);
    }));
    return canvas;
  }

  function dashboardBoard() {
    const d = (id, node) => spot(`dashboard.${id}`, node);
    const button = (id, label, kind) => d(id, quiet(el('button', { class: kind }, label)));
    const card = (id, kind, title, ...children) => d(id, el('section', { class: `card ${kind}` }, title && d('heading', el('h2', null, title)), children));
    const bar = (id, kind, wide) => {
      const fill = d(id, el('span', { class: kind }));
      fill.style.width = `${wide}%`;
      return d('well', el('div', { class: 'bar' }, fill));
    };
    const file = (kind, id, name, when) => el('li', { class: 'item' }, d(id, el('span', { class: `tag ${kind}` }, kind)), el('span', { class: 'grow' }, button('cyan', name, 'link')), d('faint', el('span', { class: 'when' }, when)));
    const trophy = (kind, name, how) => d('well', el('div', { class: `trophy ${kind}` }, cup(), el('div', null, d(kind ? 'done' : 'text', el('b', null, name)), d('faint', el('div', { class: 'when' }, how)))));
    const topic = (title) => el('details', null, quiet(el('summary', null, title)));
    const quest = (id, title, done) => el('li', { class: 'item' },
      d('green', quiet(el('input', { type: 'checkbox', checked: done }))),
      el('div', { class: 'grow' }, d(done ? 'done' : 'text', el('span', { class: done && 'done' }, title)),
        el('div', { class: 'under' }, d('gold', el('span', { class: 'xp' }, '25 XP')), !done && button('cyan', 'Ask Claude', 'link'))));
    return [
      d('side', el('div', { class: 'page', 'data-place': 'dashboard' }, el('div', { id: 'app' },
        el('div', { class: 'top' }, el('div', { class: 'title' }, word('SMIDGE', '#FF4FD8'), word('.VSCODE', '#B6FF65'))),
        el('div', { class: 'level' },
          el('div', { class: 'names' }, el('span', null, d('gold', el('b', null, 'Level 4')), ' Apprentice'), d('soft', el('span', { class: 'soft' }, '65 / 100 XP'))),
          bar('progress', '', 65)),
        d('tabs-line', el('div', { class: 'tabs' }, d('tab', quiet(el('button', { 'aria-selected': 'true' }, 'Now'))), button('tab-text', 'Quests'), button('tab-text', 'Help'))),
        el('div', { class: 'cards' },
          card('glow', 'glow', 'What should I do next?', d('text', el('p', null, 'Run your project and see how it looks.')),
            d('soft', el('p', { class: 'soft' }, 'This card is highlighted.')),
            el('div', { class: 'row' }, button('main', 'Play Project', 'main'), button('raised', 'My Files'), button('focus', 'With the Tab key', 'show-focus'))),
          card('card', '', 'Quest board',
            el('ul', { class: 'list' }, quest('a', 'Make a button', false), quest('b', 'Pick a color', true)),
            d('hint', quiet(el('input', { type: 'text', placeholder: 'Or write your own quest', readonly: true })))),
          card('card', '', 'What changed?', el('ul', { class: 'list' }, file('new', 'green', 'index.html', 'just now'), file('edited', 'cyan', 'style.css', '3 min ago'))),
          card('trouble', 'trouble', 'What went wrong?', el('p', null, 'This command had a problem: ', d('code', el('code', null, 'npm run dev'))),
            el('div', { class: 'meter' }, el('div', { class: 'names' }, el('b', null, 'Claude, this week'), el('span', null, '92% used')), bar('red', 'high', 92)),
            el('div', { class: 'meter' }, bar('gold', 'warm', 78)), el('div', { class: 'meter' }, bar('limit', '', 40))),
          card('card', '', 'Get help', topic('Your first steps'), d('divider', topic('What the colors mean'))),
          el('div', { class: 'trophies' }, trophy('', 'First Token', 'Finish a quest (done)'), trophy('locked', 'Boss Buster', 'Beat a boss')))))),
      d('bg', el('div', { class: 'page', 'data-place': 'lobby' }, el('div', { id: 'app' },
        el('div', { class: 'row' }, button('pink', 'SMASH!', 'smash'), d('soft', el('span', { class: 'soft' }, 'in the big Lobby tab'))))))
    ];
  }

  const HAMMER = [['#1d1230', 'M0 0h12v6H0zM4 6h4v5H4z'], ['#a394c8', 'M3 1h6v1H3z'], ['#6d5e96', 'M3 2h6v3H3z'], ['#fff0d2', 'M1 1h2v4H1zM9 1h2v4H9z'], ['#8a5238', 'M5 6h2v4H5z']];
  function hammer() {
    const svg = (tag, props) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
      return node;
    };
    const picture = svg('svg', { viewBox: '0 0 12 11', width: 36, height: 33, 'shape-rendering': 'crispEdges' });
    for (const [fill, d] of HAMMER) picture.append(svg('path', { fill, d }));
    return picture;
  }
  function companionBoard() {
    const c = (id, node) => spot(`companion.${id}`, node);
    const canvas = el('canvas', { class: 'pixels' });
    const stage = c('stage-line', el('div', { class: 'stage' }, canvas));
    let light;
    const talk = el('div', { class: 'talk' }, c('paper', el('p', { class: 'speech' }, c('paper-text', el('span', null, 'Hello! Do I look good in this color?')))));
    const toggle = c('muted', quiet(el('button', { class: 'quiet', id: 'motion', role: 'switch', 'aria-checked': 'true', onclick: () => flip(toggle.getAttribute('aria-checked') !== 'true') }, // try both sides
      light = c('on', el('span', { class: 'switch' })), 'Animations')));
    flip = (on) => {
      toggle.setAttribute('aria-checked', String(on));
      c(on ? 'on' : 'off', light);
    };
    const panel = c('plum', el('div', { class: 'page' }, stage, talk,
      el('div', { class: 'buttons' }, c('gold', quiet(el('button', { class: 'smash' }, hammer(), 'SMASH!'))), toggle)));
    model = new window.Mascot(canvas); // he wears what he wears in the panels
    model.setAnimate(false); // a still picture: here you look at colors
    // The same sum as in companion.js: the picture fills the panel, every square of it is a whole number of pixels
    new ResizeObserver(([{ contentRect: { width } }]) => {
      if (!width) return;
      let size = Math.ceil(width / 112);
      if (width / size < 84 || (size > 2 && window.innerWidth < 640)) size--;
      const left = Math.round((width - 112 * size) / 2);
      Object.assign(canvas.style, { width: `${112 * size}px`, height: `${72 * size}px`, marginLeft: `${left}px` });
      stage.style.height = `${72 * size}px`;
      talk.style.setProperty('--smidge', `${Math.round(left + 46 * size - width / 2)}px`);
    }).observe(stage);
    return [panel];
  }

  // ---------- The page ----------
  const page = {};
  const labels = { save: 'Save', undo: 'Undo changes' };
  function build() {
    const act = (name, more) => el('button', { onclick: () => { sendDraft(); send(name, more?.()); }, 'data-do': name }, { import: 'Import', export: 'Export', reset: 'Reset all' }[name]);
    page.reset = act('reset');
    const strip = (palette) => el('span', { class: 'strip', 'aria-hidden': 'true' },
      ['dashboard.side', 'dashboard.raised', 'dashboard.glow', 'dashboard.main', 'dashboard.pink'].map((id) => {
        const piece = el('span');
        piece.style.backgroundColor = palette[id] || byId.get(id).value;
        return piece;
      }));
    page.presets = presets.map((preset) => ({ preset, node: el('button', { class: 'preset', 'aria-pressed': 'false', 'data-preset': preset.id, onclick: () => wear(preset.colors) },
      strip(preset.colors), el('b', null, preset.name), el('span', { class: 'about' }, preset.about)) }));

    const groups = (name) => {
      const names = [...new Set(tokens.filter((t) => t.sheet === name).map((t) => t.group))];
      return el('div', { class: 'groups', role: 'tabpanel', id: `list-${name}`, 'aria-labelledby': `tab-${name}` }, names.map((group) => el('section', { class: 'group' },
        el('h3', null, group), el('ul', { class: 'colors' }, tokens.filter((t) => t.sheet === name && t.group === group).map(row)))));
    };
    page.groups = Object.fromEntries(Object.keys(SHEETS).map((name) => [name, groups(name)]));
    page.tabs = Object.fromEntries(Object.entries(SHEETS).map(([name, label]) => [name, el('button', {
      role: 'tab', id: `tab-${name}`, 'aria-controls': `list-${name}`, onclick: () => choose(name),
      onkeydown: (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        choose(e.key === 'Home' || (e.key !== 'End' && sheet === 'companion') ? 'dashboard' : 'companion');
        page.tabs[sheet].focus();
      }
    }, label)]));

    page.sign = el('p', { class: 'state', role: 'status' });
    page.hard = el('button', { class: 'hard link', onclick: nextProblem });
    page.undo = el('button', { id: 'undo', onclick: () => { wear(saved); page.presets[0].node.focus({ preventScroll: true }); } }, labels.undo);
    page.save = el('button', { id: 'save', class: 'main', onclick: save }, labels.save);

    app.replaceChildren(
      el('header', { class: 'top' },
        el('div', null, el('h1', null, 'Theme Studio'),
          el('p', { class: 'help' }, "Change the colors of smidge.vscode's dashboard, the Lobby and Smidge's panel. VS Code itself and the game keep their colors.")),
        el('div', { class: 'tools' }, act('import'), act('export', () => ({ colors: all() })), page.reset)),
      el('p', { class: 'contrast-note' }, 'VS Code uses a high contrast theme now. smidge.vscode then shows its own high contrast colors. Yours come back with a normal theme.'),
      el('section', { class: 'presets', 'aria-labelledby': 'ready' }, el('h2', { id: 'ready' }, 'Ready palettes'), el('div', { class: 'shelf' }, page.presets.map((x) => x.node))),
      el('div', { class: 'bench' },
        el('section', { class: 'controls', 'aria-label': 'Colors' },
          el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Which panel' }, Object.values(page.tabs)),
          Object.values(page.groups)),
        page.preview = el('section', { class: 'preview', 'aria-label': 'Preview', tabindex: '0' },
          el('p', { class: 'help' }, 'Click a part to find its color.'),
          el('div', { class: 'boards' }, board('dashboard', [files.arcade], dashboardBoard), board('companion', [files.look, files.companion], companionBoard)))),
      el('footer', { class: 'counter' }, el('div', { class: 'news' }, page.sign, page.hard), page.undo, page.save));
    choose(sheet);
  }

  function choose(name) {
    sheet = name;
    for (const key of Object.keys(SHEETS)) {
      const on = key === name;
      page.tabs[key].setAttribute('aria-selected', String(on));
      page.tabs[key].tabIndex = on ? 0 : -1;
      page.groups[key].hidden = !on;
      boards[key].classList.toggle('chosen', on);
    }
  }
  // Moves the preview until you can see where a color is used. A color for "under the mouse" shows the button that way for as long as you are at it
  const HOVER = {
    'dashboard.main-hover': 'dashboard.main', 'dashboard.raised-hover': 'dashboard.raised', 'dashboard.hover-line': 'dashboard.raised', 'dashboard.pink-hover': 'dashboard.pink',
    'dashboard.link-hover': 'dashboard.cyan', 'dashboard.tab-hover': 'dashboard.tab-text', 'companion.raised': 'companion.muted', 'companion.gold-hover': 'companion.gold'
  };
  // Parts without a place of their own in the preview are shown by the thing they belong to
  const NEAR = {
    ...HOVER, 'dashboard.button-line': 'dashboard.raised', 'dashboard.raised-text': 'dashboard.raised', 'dashboard.main-text': 'dashboard.main', 'dashboard.pink-shadow': 'dashboard.pink',
    'dashboard.line': 'dashboard.card', 'dashboard.input-line': 'dashboard.hint', 'companion.drop': 'companion.paper', 'companion.cream': 'companion.on', 'companion.knob': 'companion.off',
    'companion.outline': 'companion.gold', 'companion.gold-text': 'companion.gold', 'companion.gold-light': 'companion.gold', 'companion.gold-edge': 'companion.gold'
  };
  function showPart(id) {
    for (const host of Object.values(boards)) {
      for (const n of host.shadowRoot.querySelectorAll('button[data-color]')) n.classList.toggle('show-hover', n.dataset.color === HOVER[id]);
    }
    if (['companion.on', 'companion.cream', 'companion.off', 'companion.knob'].includes(id)) flip(id === 'companion.on' || id === 'companion.cream');
    boards.companion.shadowRoot.querySelector('.smash').classList.toggle('show-focus', id === 'companion.outline');
    const frame = page.preview.getBoundingClientRect();
    const spots = [...boards[byId.get(id).sheet].shadowRoot.querySelectorAll('[data-color]')].filter((n) => n.dataset.color === (NEAR[id] || id)).map((n) => n.getBoundingClientRect());
    if (!spots.length || spots.some((s) => s.top < frame.bottom - 20 && s.bottom > frame.top + 20)) return;
    page.preview.scrollTop += spots[0].top - frame.top - frame.height / 3;
  }
  function jump(id) {
    choose(byId.get(id).sheet);
    const r = rows.get(id);
    r.node.scrollIntoView({ block: 'center' });
    r.picker.focus({ preventScroll: true });
    for (const other of rows.values()) other.node.classList.toggle('found', other === r);
  }

  function save() {
    if (!unsaved()) return;
    sendDraft();
    send('save', { colors: all() });
  }

  // ---------- Bringing everything up to date ----------
  let message = null; // the last answer of VS Code, until you change something
  function say(words, bad) { message = words ? { words, bad } : null; }
  let hard = []; // ids of colors that are hard to read, in the order of the page
  let at = -1;
  function nextProblem() {
    at = (at + 1) % hard.length;
    jump(hard[at]);
  }

  function show() {
    const bad = new Map();
    let count = 0;
    for (const { front, back, min } of pairs) {
      const ratio = contrast(now(front), now(back));
      if (ratio >= min) continue;
      count++;
      for (const [id, other] of [[front, back], [back, front]]) bad.set(id, [...(bad.get(id) || []), { other, ratio, min }]);
    }
    hard = [...rows.keys()].filter((id) => bad.has(id) && pairs.some((p) => p.front === id));

    for (const [id, r] of rows) {
      const color = now(id);
      const own = color !== r.token.value;
      r.picker.value = color;
      if (!r.wrong && document.activeElement !== r.field) r.field.value = color;
      r.is.style.backgroundColor = color;
      r.reset.disabled = !own && !r.wrong;
      const list = (bad.get(id) || []).sort((a, b) => a.ratio - b.ratio);
      const names = list.slice(0, 3).map(({ other, ratio }) => `${byId.get(other).name} (${(Math.floor(ratio * 10) / 10).toFixed(1)} to 1)`);
      const words = r.wrong || (list.length ? `${list.every((x) => x.min < 4.5) ? 'Hard to see next to' : 'Hard to read with'}: ${names.join(', ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''}. Aim for ${Math.max(...list.map((x) => x.min))} to 1 or more.` : '');
      if (r.note.textContent !== words) r.note.textContent = words;
      r.note.classList.toggle('wrong', Boolean(r.wrong));
      if (r.wrong) r.note.setAttribute('role', 'alert');
      else r.note.removeAttribute('role');
    }
    for (const name of Object.keys(SHEETS)) window.paintPalette(boards[name], name, Object.fromEntries(tokens.filter((t) => t.sheet === name && colors[t.id]).map((t) => [t.cssVar, colors[t.id]])));

    const mine = text(colors);
    for (const { preset, node } of page.presets) node.setAttribute('aria-pressed', String(text(preset.colors) === mine));
    const dirty = unsaved();
    page.sign.textContent = message ? message.words : dirty ? 'Not saved yet' : 'Everything is saved';
    page.sign.classList.toggle('dirty', dirty && !message?.bad);
    page.sign.classList.toggle('bad', Boolean(message?.bad));
    page.hard.hidden = !count;
    page.hard.textContent = count === 1 ? '1 pair is hard to read' : `${count} pairs are hard to read`;
    page.undo.disabled = page.save.disabled = !dirty;
    page.reset.disabled = !dirty && !Object.keys(saved).length;
  }

  window.addEventListener('message', ({ data }) => {
    if (data?.type !== 'studio-state') return;
    const first = !tokens.length;
    if (first) {
      ({ tokens, presets, pairs } = data);
      for (const t of tokens) byId.set(t.id, t);
      build();
    }
    const untouched = first || !unsaved();
    const { result } = data;
    saved = data.palette;
    model.setLook(data.smidge.worn);
    if (first) colors = { ...(data.draft || saved) };
    else if (result?.ok && result.do === 'import') wear(result.colors);
    else if (untouched || (result?.ok && result.do === 'reset')) colors = { ...saved };
    if (first && data.draft) say('Not saved yet. These are the colors from last time.');
    else if (result && !(result.do === 'save' && result.ok && unsaved())) say(result.text, !result.ok && !result.cancelled); // unless you changed something meanwhile
    show();
  });
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's' && tokens.length) {
      e.preventDefault();
      if (document.activeElement?.classList.contains('hex')) document.activeElement.blur(); // takes over what you just typed
      save();
    }
  });
  send('ready');
})();
