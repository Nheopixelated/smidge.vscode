// Theme Studio, part 2 of 4: the previews. The two panels are built with their real style sheets, VS Code is only drawn (studio-code.css).
// Each preview lives in its own shadow root, so the style sheets can't get in each other's way.
(function () {
  const S = window.Studio;
  const { el } = S;
  const files = document.body.dataset;
  const boards = S.boards = {};

  // spot: which color this part shows. A click on it goes to that color
  const spot = (id, node) => {
    node.dataset.color = id;
    node.title = S.nameOf(boards.building, id);
    return node;
  };
  const quiet = (node) => { // it only looks like a button
    node.tabIndex = -1;
    return node;
  };
  // list: which list of colors the spots belong to
  function board(name, list, styles, build) {
    const host = el('div', { class: `board ${name}`, 'aria-hidden': 'true' });
    const root = host.attachShadow({ mode: 'open' });
    const ready = styles.map((href) => new Promise((done) => {
      root.append(el('link', { rel: 'stylesheet', href, onload: done, onerror: done }));
    }));
    host.classList.add('loading');
    Promise.all(ready).then(() => host.classList.remove('loading'));
    boards.building = list;
    root.append(...build());
    host.addEventListener('mousedown', (e) => e.preventDefault()); // the keyboard stays where it is
    host.addEventListener('click', (e) => {
      e.preventDefault();
      const picture = e.composedPath().find((n) => n.tagName === 'CANVAS' && 'smidge' in n.dataset);
      const part = picture && S.tab === 'smidge' ? partAt(picture, e) : null;
      if (part) return S.jump('smidge', part);
      const node = e.composedPath().find((n) => n.dataset?.color);
      if (node) S.jump(list, node.dataset.color);
    });
    boards[name] = { host, root, list };
    return host;
  }
  // The colors of Smidge are plain squares, so the square you click tells which part it is
  function partAt(canvas, e) {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [Math.floor(((e.clientX - box.left) / box.width) * canvas.width), Math.floor(((e.clientY - box.top) / box.height) * canvas.height)];
    const [r, g, b] = canvas.getContext('2d').getImageData(x, y, 1, 1).data;
    const color = `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
    return S.lists.smidge.items.find((item) => S.lists.smidge.now(item.id) === color)?.id;
  }
  let model = null; // Smidge in the preview
  let flip = null; // turns the switch in the preview on or off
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
    const canvas = el('canvas', { class: 'pixels', 'data-smidge': true });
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


  // ---------- VS Code, drawn. Only the parts you know from the real one, not a copy of it ----------
  function codeBoard() {
    const v = spot;
    const line = (...d) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 16 16');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d.join(''));
      svg.append(path);
      return svg;
    };
    const ICONS = ['M4 1.5h5l3 3v7H4zM9 1.5v3h3M4 4H2v10.500h7.500v-3', 'M9.500 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM6.500 9 2 13.500', 'M4 2.500v11M4 5h.1M12 5c0 4-8 2-8 6M2.500 2.500h3M10.500 3h3v3h-3zM2.500 13.500h3', 'M4 2.500 13 8l-9 5.500z', 'M2 6h4v4H2zM6 10h4v4H6zM2 10h4v4H2zM9.500 2.500h4v4h-4z'];
    const div = (cls, ...children) => el('div', { class: cls }, children);
    const span = (cls, ...children) => el('span', { class: cls }, children);

    const title = v('titleBar.activeBackground', div('title',
      v('titleBar.activeForeground', span('menu', 'File', el('span', null, 'Edit'), el('span', null, 'View'))),
      v('commandCenter.background', div('center', v('commandCenter.foreground', span('', 'my-project')))),
      span('window', el('i'), el('i'), el('i'))));
    const activity = v('activityBar.background', div('activity', ICONS.map((d, i) => v(i ? 'activityBar.inactiveForeground' : 'activityBar.foreground',
      div(i ? 'icon' : 'icon on', line(d), i === 2 && v('activityBarBadge.background', span('badge', '3')))))));

    const file = (id, cls, name, sign) => v(id, div(`file ${cls}`, span('name', name), sign && span('sign', sign)));
    const side = v('sideBar.background', div('side',
      v('sideBarTitle.foreground', div('sidetitle', 'EXPLORER')),
      v('sideBarSectionHeader.background', div('section', v('sideBarSectionHeader.foreground', span('', 'MY-PROJECT')))),
      file('sideBar.foreground', 'folder', 'pictures'),
      v('tree.indentGuidesStroke', div('inside', file('gitDecoration.untrackedResourceForeground', 'new', 'cat.png', 'U'), file('gitDecoration.ignoredResourceForeground', 'ignored', 'old.png'))),
      file('list.activeSelectionBackground', 'chosen', 'index.html'),
      file('list.hoverBackground', 'hover', 'game.js'),
      file('gitDecoration.modifiedResourceForeground', 'changed', 'style.css', 'M'),
      file('list.errorForeground', 'broken', 'score.js', '1'),
      file('sideBar.foreground', '', 'README.md')));

    const tabs = v('editorGroupHeader.tabsBackground', div('tabs',
      v('tab.activeBackground', div('tab active', v('tab.activeForeground', span('', 'index.html')))),
      v('tab.inactiveBackground', div('tab', v('tab.inactiveForeground', span('', 'style.css')))),
      v('tab.hoverBackground', div('tab hover', v('tab.inactiveForeground', span('', 'game.js'))))));
    const path = v('breadcrumb.background', div('path', v('breadcrumb.foreground', span('', 'my-project > index.html'))));
    const [k, a, s, c] = ['word', 'part', 'text', 'note'].map((cls) => (text) => span(cls, text));
    const guide = (on) => v(on ? 'editorIndentGuide.activeBackground1' : 'editorIndentGuide.background1', span(on ? 'guide on' : 'guide', '  '));
    const lines = [
      [c('<!-- My first page -->')],
      ['<', k('body'), '>'],
      [guide(), '<', k('h1'), ' ', a('class'), '=', s('"big"'), '>Hello', v('editorCursor.foreground', span('cursor')), '</', k('h1'), '>'],
      [guide(), v('editor.selectionBackground', span('selected', '<', k('p'), '>Click the ', v('editor.findMatchBackground', span('found', 'button')), '</', k('p'), '>'))],
      [guide(), '<', k('button'), ' ', a('id'), '=', v('editor.findMatchHighlightBackground', span('other', s('"button"'))), '>'],
      [guide(), guide(true), v('editorError.foreground', span('wrong', 'Pres')), ' me'],
      [guide(), '</', k('button'), '>'],
      [v('editorBracketMatch.border', span('pair', '{')), ' ', v('editorWhitespace.foreground', span('dots', '\u00b7\u00b7')), ' ', v('editorBracketMatch.border', span('pair', '}'))],
      ['</', k('body'), '>']
    ];
    const code = v('editor.background', div('code', lines.map((parts, i) => {
      const number = v(i === 2 ? 'editorLineNumber.activeForeground' : 'editorLineNumber.foreground', span(i === 2 ? 'number on' : 'number', String(i + 1)));
      const git = i === 4 ? v('editorGutter.modifiedBackground', span('git changed')) : i === 5 ? v('editorGutter.addedBackground', span('git added')) : span('git');
      const text = v('editor.foreground', span('line', parts));
      return i === 2 ? v('editor.lineHighlightBackground', div('row here-now', number, git, text)) : div('row', number, git, text);
    }),
    v('scrollbarSlider.background', span('slider')),
    v('editorWidget.background', div('find', v('input.background', span('field', v('input.foreground', span('', 'button')))), v('input.placeholderForeground', span('field empty', 'Replace'))))));

    const panel = v('panel.background', div('panel',
      div('titles', v('panelTitle.inactiveForeground', span('', 'PROBLEMS')), v('panelTitle.inactiveForeground', span('', 'OUTPUT')), v('panelTitle.activeForeground', span('on', 'TERMINAL'))),
      v('terminal.background', div('terminal',
        v('terminal.foreground', div('', v('terminal.ansiGreen', span('ansi-green', 'my-project')), ' > npm run dev')),
        v('terminal.foreground', div('', v('terminal.ansiCyan', span('ansi-cyan', 'Ready')), ' at ', v('terminal.ansiBlue', span('ansi-blue', 'localhost:5173')))),
        div('', v('terminal.ansiYellow', span('ansi-yellow', '1 warning')), ' ', v('terminal.ansiRed', span('ansi-red', '1 mistake')), ' ', v('terminal.ansiMagenta', span('ansi-magenta', 'v1.2'))),
        v('terminalCursor.foreground', div('', v('terminal.ansiGreen', span('ansi-green', 'my-project')), ' > ', span('block')))))));

    const toast = v('notifications.background', div('toast',
      v('notifications.foreground', el('p', null, 'Save your changes first?')),
      div('deeds', v('button.background', span('button', 'Save')), v('button.secondaryBackground', span('button second', 'Later')))));
    const status = v('statusBar.background', div('status',
      v('statusBarItem.remoteBackground', span('remote', '><')), v('statusBar.foreground', span('', 'main')), v('statusBarItem.hoverBackground', span('hover', '1 mistake')),
      span('gap'), v('statusBar.foreground', span('wide', 'Ln 3, Col 24')), v('statusBar.foreground', span('', 'HTML'))));
    boards.window = div('window-frame', title, div('middle', activity, side, div('work', tabs, path, code, panel, toast)), status);
    return [el('p', { class: 'sign' }, 'Preview, not your real VS Code'), boards.window];
  }
  // Only the colors that changed are written. words: the colors of code words in a ready theme. Without them they are examples, for a dark or a bright editor
  const painted = new Map();
  S.paintCode = (words) => {
    const { lists } = S;
    const { style } = boards.window;
    for (const { id } of lists.vscode.items) {
      const color = lists.vscode.now(id);
      if (painted.get(id) === color) continue;
      painted.set(id, color);
      const name = `--v-${id.replaceAll('.', '-')}`;
      if (color) style.setProperty(name, color);
      else style.removeProperty(name);
    }
    for (const [cls, name] of [['word', 'tag'], ['part', 'attribute'], ['text', 'string'], ['note', 'comment']]) {
      if (words) style.setProperty(`--c-${cls}`, words[name]);
      else style.removeProperty(`--c-${cls}`);
    }
    boards.window.classList.toggle('bright', S.light((lists.vscode.now('editor.background') ?? '#000000').slice(0, 7)) > 0.3);
  };

  // ---------- Smidge: some of his faces, to see if they all look good ----------
  const FACES = [['Calm', { eyes: 'open', mouth: 'cat' }], ['Happy', { eyes: 'happy', mouth: 'open' }], ['Surprised', { eyes: 'wide', mouth: 'round' }], ['Tired', { eyes: 'half', mouth: 'small' }]];
  const faces = FACES.map(([name, face]) => ({ name, face, canvas: el('canvas', { class: 'pixels portrait', 'aria-hidden': 'true' }) }));
  S.paintSmidge = (worn) => {
    model.setLook(worn);
    for (const { canvas, face } of faces) window.Mascot.portrait(canvas, worn, face);
  };
  S.buildBoards = () => el('div', { class: 'boards' },
    board('dashboard', 'panels', [files.arcade], dashboardBoard), board('companion', 'panels', [files.look, files.companion], companionBoard), board('code', 'vscode', [files.code], codeBoard),
    el('ul', { class: 'faces', 'aria-label': 'Some faces of Smidge' }, faces.map(({ name, canvas }) => el('li', null, canvas, name))));
  S.paintPanels = () => {
    const { panels } = S.lists;
    for (const sheet of ['dashboard', 'companion']) window.paintPalette(boards[sheet].host, sheet, Object.fromEntries(panels.items.filter((t) => t.sheet === sheet && panels.own(t.id)).map((t) => [t.cssVar, panels.now(t.id)])));
  };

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
  // The color you have open is marked in the preview, so you can see what it does. False when it has no place there
  S.look = (list, id) => {
    let shown = false;
    for (const key of ['dashboard', 'companion', 'code']) {
      const { root, list: own } = boards[key];
      const mine = own === list && (list !== 'panels' || id.startsWith(key));
      const wanted = mine ? NEAR[id] || id : null;
      for (const n of root.querySelectorAll('[data-color]')) {
        n.classList.toggle('show-hover', mine && HOVER[id] === n.dataset.color && n.tagName === 'BUTTON');
        n.classList.toggle('here', key === 'code' && n.dataset.color === wanted);
      }
      if (!mine) continue;
      if (key === 'companion') {
        if (['companion.on', 'companion.cream', 'companion.off', 'companion.knob'].includes(id)) flip(id === 'companion.on' || id === 'companion.cream');
        root.querySelector('.smash').classList.toggle('show-focus', id === 'companion.outline');
      }
      const frame = S.preview.getBoundingClientRect();
      const spots = [...root.querySelectorAll('[data-color]')].filter((n) => n.dataset.color === wanted).map((n) => n.getBoundingClientRect()).filter((r) => r.width);
      shown = spots.length > 0;
      if (shown && !spots.some((r) => r.top < frame.bottom - 20 && r.bottom > frame.top + 20)) S.preview.scrollTop += spots[0].top - frame.top - frame.height / 3;
    }
    return shown;
  };
})();
