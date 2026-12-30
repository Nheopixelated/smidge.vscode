// The dashboard, used both in the side panel and in the big Lobby tab.
// Everything that comes from your project is added as plain text, never as HTML.
(function () {
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  const lobby = document.body.dataset.place === 'lobby';
  const memory = { tab: 'now', open: {}, ...vscode.getState() };
  const draft = { quest: '', size: 'small', boss: '' };
  let state = null;
  let shown = '';
  let mascot = null;
  let hero = null;
  let look = window.Mascot.first; // what Smidge wears, null is the classic one
  let themes = null; // what the tab Themes shows: ready palettes and looks, and what is in use
  let gallery = null; // and the whole themes
  const puttingOn = {}; // the theme, palette or look you just clicked, until the add-on answers
  const wornBefore = {}; // what was on before that click, so you can go back

  const remember = () => vscode.setState(memory);
  function act(name, value) {
    if (name === 'tab') {
      memory.tab = value;
      remember();
      for (const list of ['palette', 'look']) delete wornBefore[list];
      render(true);
    } else {
      vscode.postMessage({ type: 'do', name, value });
    }
  }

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
  const card = (title, options, ...children) => el('section', { class: `card ${options || ''}` }, title && el('h2', null, title), children);
  const steps = (list) => el('ol', null, list.map((s) => el('li', null, s)));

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

  function pixels(rows, colors) {
    const canvas = el('canvas', { class: 'pixels', width: rows[0].length, height: rows.length, 'aria-hidden': 'true' });
    const ctx = canvas.getContext('2d');
    rows.forEach((line, y) => [...line].forEach((ch, x) => {
      if (!colors[ch]) return;
      ctx.fillStyle = colors[ch];
      ctx.fillRect(x, y, 1, 1);
    }));
    return canvas;
  }
  const HEART = ['.oo.oo.', 'owooooo', 'ooooooo', '.ooooo.', '..ooo..', '...o...'];
  const CUP = ['.oooooo.', 'oowoooDo', 'o.woooDo', 'oowooDoo', '..oooD..', '...oD...', '..oooD..', '.ooooDD.'];

  // The festival at night, one square for one pixel: a road with notes, stalls, a big moon and Smidge dancing
  const POSTER = { w: 256, h: 40 };
  function poster() {
    const canvas = el('canvas', { class: 'pixels', width: POSTER.w, height: POSTER.h, 'aria-hidden': 'true' });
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
    // Smidge in his wizard hat. Up here some of his own colors are a bit different, so he stands out from the road
    const s = { body: '#2f56b8', light: '#5a82e4', low: '#1c367e', foot: '#24449a', cheek: '#ff9aa8', eye: '#170d2c', hat: '#7a35c0', hatDark: '#5b2a9a', band: '#ffc95c', ...window.Mascot.changed(look) };
    const x = mid + 34, y = 21;
    r(s.hatDark, x + 3, y - 7, 6, 3); r(s.band, x + 8, y - 8, 2); r(s.hat, x + 2, y - 4, 9, 3); r(s.band, x + 1, y - 2, 11, 1); r(s.hat, x - 2, y - 1, 17, 2);
    r(s.body, x, y + 1, 13, 10); r(s.light, x, y + 1, 13, 2); r(s.low, x, y + 10, 13, 1);
    r(s.body, x - 3, y + 1, 3, 2); r(s.body, x + 13, y - 1, 3, 2); // both arms up
    r(s.eye, x + 3, y + 4, 1, 3); r(s.eye, x + 9, y + 4, 1, 3); r(s.eye, x + 5, y + 8, 3, 1); r(s.cheek, x + 1, y + 7, 2, 1); r(s.cheek, x + 10, y + 7, 2, 1);
    r(s.foot, x + 2, y + 11, 3, 2); r(s.foot, x + 8, y + 11, 3, 2);
    return canvas;
  }

  // ---------- NOW: the six questions ----------
  function festivalCard(f) {
    const name = ['SMIDGE', 'FESTIVAL'].map((word, i) => { const canvas = el('canvas', { class: 'pixels' }); window.pixelTitle(canvas, word, i ? '#FF6EC7' : '#FFC95C'); return canvas; });
    const tile = (value, what) => el('div', null, el('b', null, value), el('span', null, what));
    const tiles = [f.songs > 0 && tile(String(f.songs), f.songs === 1 ? 'song finished' : 'songs finished'), f.coins > 0 && tile(f.coins.toLocaleString('en-US'), f.coins === 1 ? 'Smidget' : 'Smidgets'),
      f.streak > 0 && tile(f.streak === 1 ? '1 day' : `${f.streak} days`, 'daily streak')].filter(Boolean);
    return card('', 'glow festival',
      el('h2', null, el('button', { class: 'poster', 'data-act': 'poster', 'aria-label': 'Play Smidge Festival', onclick: () => act('festival') }, poster(), el('span', { 'aria-hidden': 'true' }, name))),
      tiles.length > 0 ? el('div', { class: 'tiles' }, tiles) : p('A 3D rhythm game with 48 songs, and Endless, where the music never stops. Smidge runs or sings along.'),
      tiles.length > 0 && !f.dailyDone && p(f.streak > 0 ? "Today's daily song keeps your streak alive." : "Today's daily song is waiting for you.", 'soft small'),
      el('p', { class: 'soft' }, 'Your keys: ', f.keys.map((k) => [el('code', null, k), ' ']), ' Smidge Power: ', el('code', null, f.boost)),
      f.best.length > 0 && p(`Endless best: ${f.best.map((b) => `${b.name} ${b.score.toLocaleString('en-US')}`).join(' · ')}`, 'soft small'),
      row(button('Play', 'festival', undefined, 'main'), button('Change keys', 'festival', 'settings'), button('Open in browser', 'festivalBrowser', undefined, 'link')));
  }

  function nowTab(s) {
    const cards = [];
    if (!s.isSetUp) {
      cards.push(card('Welcome to smidge.vscode', 'glow wide',
        p('One button gives VS Code bigger text, less clutter, the dark arcade colours, and Claude on the right side. It also saves your files automatically, and hides VS Code\'s built-in AI chat (Copilot) so it doesn\'t get mixed up with Claude.'),
        p('Your current settings are backed up first, and you can put them back any time.', 'soft'),
        row(button('Set up my cozy workspace', 'setup', undefined, 'main'))));
    }

    cards.push(card('What should I do next?', '',
      el('ul', { class: 'list' }, s.next.map((tip, i) => el('li', null, p(tip.text), row(button(tip.label, tip.name, tip.value, i === 0 && s.isSetUp ? 'main' : '')))))));

    cards.push(festivalCard(s.festival));

    const project = s.project;
    cards.push(card('What am I working on?', '', project
      ? [el('p', { class: 'wrap' }, el('b', null, project.name)), p(project.type, 'soft'),
        p(!project.counted ? 'Counting files...' : `${project.limited ? 'More than ' : ''}${project.files} ${project.files === 1 ? 'file' : 'files'}`, 'soft'),
        row(button('My Files', 'myFiles'))]
      : [p('No project is open.', 'soft'), row(button('Open a folder', 'openFolder'))]));

    cards.push(claudeCard(s));
    cards.push(usageCard(s.usage));

    cards.push(card('What changed?', '', s.recent.length
      ? el('ul', { class: 'list' }, s.recent.map((f) => el('li', { class: 'item' },
        el('span', { class: `tag ${f.kind}` }, f.kind),
        el('span', { class: 'grow' }, f.kind === 'deleted' ? f.name : button(f.name, 'openFile', f.name, 'link')),
        when(f.time))))
      : p('Nothing yet. Files you or Claude change will show up here.', 'soft')));

    if (project) {
      const canRun = project.command || project.page || project.debug;
      cards.push(card('How do I run my project?', '', steps(project.steps),
        !s.trusted && canRun && p('This folder is in safe mode, so running is off until you trust it.', 'soft'),
        row(
          canRun && button('Play Project', 'play'),
          project.install && button('Get the pieces', 'install'),
          project.missing && button(`Get ${project.missing.name}`, 'getMissing'),
          project.previewUrl && button('Open preview', 'preview', undefined, 'main'),
          project.kind === 'unknown' && button('Ask Claude how to run it', 'askClaude', 'run'))));
    }

    cards.push(errorCard(s));
    cards.push(card('AI tools on this computer', '', p('Talk to Codex, Claude Code and others in one place. It only starts what you already have, and it asks first.', 'soft'), row(button('Agent Hub', 'agentHub'))));
    return cards;
  }

  function claudeCard(s) {
    const c = s.claude;
    const talk = button('Talk to Claude', 'claude');
    if (!c.connected) {
      return card('What is Claude doing?', '',
        p("I can't see that yet. Connect me to Claude Code and I'll show you when it is thinking, writing a file, or waiting for you."),
        row(c.supported && button('Connect to Claude', 'connect'), talk));
    }
    const line = c.quiet
      ? "I haven't heard from Claude for a while, so it is probably finished."
      : { thinking: 'Claude is thinking.', coding: 'Claude is changing your files.', waiting: 'Claude is waiting for your answer in the chat.', idle: "Claude isn't working right now." }[c.status];
    return card('What is Claude doing?', c.status !== 'idle' ? 'glow' : '', p(line),
      c.activity.length
        ? el('ul', { class: 'list' }, c.activity.map((a) => el('li', { class: 'item' }, el('span', { class: 'grow soft' }, a.text), when(a.time))))
        : p('Connected. Send Claude a message and its activity will show here.', 'soft'),
      row(talk));
  }

  function usageCard(u) {
    const limits = u.limits && u.limits.items.map((l) => {
      const over = l.resets && l.resets < Date.now();
      const fill = el('span', { class: l.percent >= 90 ? 'high' : l.percent >= 75 ? 'warm' : '' });
      fill.style.width = `${over ? 0 : l.percent}%`;
      return el('div', { class: 'meter' },
        el('div', { class: 'names' }, el('b', null, l.name), el('span', null, over ? 'not checked since reset' : `${l.percent}% used`)),
        !over && el('div', { class: 'bar', role: 'progressbar', 'aria-label': l.name, 'aria-valuenow': l.percent, 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill),
        l.resets > 0 && el('span', { class: 'when', 'data-until': l.resets }, until(l.resets)));
    });
    const line = (name, t) => el('div', { class: 'names' }, el('span', null, name), el('b', null, `${short(t.read + t.wrote)} tokens`));
    return card('How much Claude have I used?', '',
      limits || p(u.ready ? "I can't find your plan limits on this computer. Press Check now to see them in Claude." : 'Counting...', 'soft'),
      u.ready && el('div', { class: 'meter' },
        u.chat && line('Latest chat here', u.chat),
        line('Today, all projects', u.today),
        u.today.again > 0 && p(`Plus ${short(u.today.again)} re-read from earlier in your chats today.`, 'when')),
      p('Tokens are small pieces of words. Claude reads and writes in tokens.', 'soft small'),
      el('div', { class: 'row' }, button('Check now', 'askClaude', 'usage', '', { title: 'Puts /usage in the Claude chat. Press Enter there.' }),
        u.limits && el('span', { class: 'when' }, 'Limits checked ', when(u.limits.checked))));
  }

  function errorCard(s) {
    const { command, count, items } = s.errors;
    if (!command && !count) {
      return card('What went wrong?', '', p('Nothing that I can see. Nice work!'),
        p('I check the files you open and anything you start with Play Project.', 'soft small'));
    }
    const boss = (text) => s.mode === 'arcade' && button('Make it a boss', 'addBoss', text, 'quiet');
    return card('What went wrong?', 'trouble',
      command && el('div', { class: 'list' },
        el('p', { class: 'wrap' }, 'This command had a problem: ', el('code', null, command.command)),
        p(command.what), p(command.fix, 'soft'),
        row(button('Ask Claude', 'askClaude', 'command'), boss(command.what), button('Dismiss', 'dismissError', undefined, 'quiet'))),
      count > 0 && el('ul', { class: 'list' }, items.map((e) => el('li', null,
        button(`${e.file}, line ${e.line}`, 'openProblem', e.index, 'link'),
        p(e.what), p(e.fix, 'soft'),
        el('p', { class: 'soft small wrap' }, 'Original message: ', el('code', null, e.message))))),
      count > 0 && row(button('Ask Claude to help', 'askClaude', 'problems'),
        count > items.length && button(`See all ${count}`, 'thingsToFix', undefined, 'quiet'),
        items[0] && boss(`${items[0].file}: ${items[0].message}`)));
  }

  // ---------- QUESTS ----------
  function questsTab(s) {
    const open = s.quests.filter((q) => !q.done);
    const done = s.quests.filter((q) => q.done).sort((a, b) => b.done - a.done);
    const line = (q) => el('li', { class: 'item' },
      el('input', { type: 'checkbox', checked: !!q.done, id: `q-${q.id}`, onchange: () => act('toggleQuest', q.id) }),
      el('div', { class: 'grow' },
        el('label', { class: q.done ? 'done' : '', for: `q-${q.id}` }, q.title),
        el('div', { class: 'under' }, el('span', { class: 'xp' }, `${s.questSizes[q.size].xp} XP`),
          !q.done && button('Ask Claude', 'askQuest', q.id, 'link'))),
      button('×', 'removeQuest', q.id, 'quiet x', { 'aria-label': `Remove ${q.title}`, title: 'Remove' }));

    return [
      card('Quest board', '',
        p('Small things you want to build in this project.', 'soft'),
        open.length ? el('ul', { class: 'list' }, open.map(line)) : p('No quests yet. Want me to pick some for you?'),
        row(button('Give me 3 quests', 'giveQuests', undefined, open.length ? '' : 'main'), button('Ask Claude for ideas', 'askClaude', 'quests', 'quiet')),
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
          Object.entries(s.questSizes).map(([id, size]) => el('option', { value: id, selected: id === draft.size }, `${size.label} quest (${size.xp} XP)`))),
        row(el('button', null, 'Add my own quest'))),
        done.length > 0 && section('done', `Finished (${done.length})`, el('ul', { class: 'list' }, done.map(line)))),
      card('Boss battles', '',
        p(`Stuck on a tricky bug? Turn it into a boss. Winning gives ${s.bossRules.xp} XP.`, 'soft'),
        s.bosses.length > 0 && el('ul', { class: 'list' }, s.bosses.map((b) => bossItem(b, s.bossRules.hearts))),
        el('form', {
          onsubmit: (e) => {
            e.preventDefault();
            if (!draft.boss.trim()) return;
            act('addBoss', draft.boss);
            draft.boss = '';
          }
        },
        el('input', { type: 'text', id: 'new-boss', maxlength: 140, 'aria-label': 'Describe the bug', placeholder: 'What is the bug?', value: draft.boss, oninput: (e) => { draft.boss = e.target.value; } }),
        row(el('button', null, 'Summon boss'))))
    ];
  }

  function bossItem(b, total) {
    return el('li', null,
      el('p', null, el('b', null, b.name)),
      el('div', { class: 'hearts', role: 'img', 'aria-label': `${b.hearts} of ${total} hearts left` },
        Array.from({ length: total }, (_, i) => pixels(HEART, i < b.hearts ? { o: '#FF4FD8', w: '#FFFFFF' } : { o: '#3A2B5C', w: '#3A2B5C' }))),
      el('p', { class: 'soft wrap' }, b.bug),
      b.hearts === 1 && p('One heart left! Only fixing the bug can finish it.', 'small'),
      row(b.hearts > 1 && button('I tried a fix', 'hitBoss', b.id),
        button('The bug is gone!', 'defeatBoss', b.id),
        button('Ask Claude', 'askBoss', b.id, 'quiet'),
        button('Run away', 'removeBoss', b.id, 'quiet')));
  }

  // ---------- INVENTORY ----------
  function inventoryTab(s) {
    return [
      card('My projects', '',
        s.projects.length
          ? el('ul', { class: 'list' }, s.projects.map((x) => el('li', { class: 'item' },
            el('div', { class: 'grow' }, el('b', null, x.name), el('div', { class: 'when wrap' }, x.path)),
            x.current ? el('span', { class: 'tag new' }, 'open now') : button('Open', 'openProject', x.path),
            button('×', 'forgetProject', x.path, 'quiet x', { 'aria-label': `Take ${x.name} off this list`, title: 'Take off this list (your files stay)' }))))
          : p('Projects you open will be listed here.', 'soft'),
        p('Taking a project off this list never deletes its files.', 'soft small'),
        row(button('Add a project', 'addProject'))),
      card(`Achievements (${s.achievements.filter((a) => a.when).length} of ${s.achievements.length})`, '',
        el('div', { class: 'trophies' }, s.achievements.map((a) => el('div', { class: `trophy ${a.when ? '' : 'locked'}` },
          pixels(CUP, { o: '#FFD166', w: '#FFF3CC', D: '#D99A3C' }),
          el('div', null, el('b', null, a.name), el('div', { class: 'when' }, a.how, a.when ? ' (done)' : ''))))))
    ];
  }

  // ---------- THEMES: one click puts a ready palette or look on. Everything finer is in Theme Studio ----------
  const PAINT = ['..yyyy..', '.yrryyy.', 'yyrryccy', 'yyyyyccy', 'ygg.yyyy', 'ygg..yy.', '.yyyyy..'];
  const LOCK = ['.ooo.', 'o...o', 'ooooo', 'oo.oo', 'ooooo'];
  const strip = (colors) => el('span', { class: 'strip', 'aria-hidden': 'true' }, colors.map((color) => { const i = el('i'); i.style.backgroundColor = color; return i; }));
  const portrait = (worn) => { const canvas = el('canvas', { class: 'pixels', 'aria-hidden': 'true' }); window.Mascot.portrait(canvas, worn); return canvas; };

  // Panels, VS Code and Smidge together. VS Code asks before anything changes
  function wholeThemes() {
    const { on, back } = gallery;
    const use = (t) => {
      if (puttingOn.theme || (on?.id === t.id && on.code)) return;
      puttingOn.theme = t.name;
      render(true);
      act('useTheme', t.id);
    };
    const tile = (t) => button([
      window.themeCard({ picture: t.picture, worn: t.look }), el('b', null, t.name), on?.id === t.id && el('span', { class: 'xp' }, on.code ? 'In use' : 'On the panels')
    ], 'useTheme', t.id, 'theme', { 'aria-pressed': String(on?.id === t.id), title: t.about, onclick: () => use(t) });
    return card('Themes', '', p('For everything at once: these panels, VS Code itself and Smidge. VS Code asks you first.', 'soft'),
      puttingOn.theme ? el('div', { role: 'status' }, p(`${puttingOn.theme}: VS Code has a question for you.`, 'soft'))
        : back && button(`Back to ${back.name.replace(/^Your own/, 'your own')}`, 'themeBack', undefined, 'link'),
      el('div', { class: 'themes whole' }, gallery.themes.map(tile)),
      gallery.own.length > 0 && [el('h3', null, 'Your themes'), el('div', { class: 'themes whole' }, gallery.own.map(tile))]);
  }

  function themesTab() {
    if (!themes || !gallery) return [card('In use now', 'glow', p('Loading your colors...', 'soft'))];
    const lists = {
      palette: { action: 'wearPalette', own: themes.ownPalette, ownName: 'Your own colors', items: themes.palettes.map((x) => ({ ...x, open: true, picture: strip(x.strip) })), ownPicture: strip },
      look: { action: 'wearLook', own: themes.ownLook, ownName: 'Your own look', items: themes.looks.map((x) => ({ ...x, picture: portrait(x.look) })), ownPicture: portrait }
    };
    const tiles = (key) => {
      const { action, own, ownName, items, ownPicture } = lists[key];
      const on = themes[key];
      const all = own ? [{ id: 'own', name: ownName, open: true, picture: ownPicture(own) }, ...items] : items;
      const nameOf = (id) => all.find((x) => x.id === id)?.name;
      const wear = (id) => {
        if (puttingOn[key] || id === themes[key]) return;
        puttingOn[key] = id;
        wornBefore[key] = themes[key];
        render(true);
        act(action, id);
      };
      const before = wornBefore[key];
      const news = puttingOn[key] ? p(`Putting it on: ${nameOf(puttingOn[key])}...`, 'soft')
        : before && before !== on && nameOf(before) && row(el('span', null, el('b', null, nameOf(on)), ' is on now.'), button(`Back to ${before === 'own' ? ownName.toLowerCase() : nameOf(before)}`, action, before, 'link', { onclick: () => wear(before) }));
      return [
        news && el('div', { role: 'status' }, news),
        el('div', { class: 'themes' }, all.map((x) => button([
          x.picture, el('b', null, x.name), x.id === on ? el('span', { class: 'xp' }, 'In use') : !x.open && el('span', { class: 'when lock' }, pixels(LOCK, { o: '#B7ABD6' }), `Opens at level ${x.level}`)
        ], action, x.id, 'theme', { 'aria-pressed': String(x.id === on), disabled: !x.open && x.id !== on, onclick: () => wear(x.id) })))
      ];
    };
    const { vscode } = themes;
    const paint = pixels(PAINT, { y: '#D99A3C', r: '#FF4FD8', c: '#55EFFF', g: '#B6FF65' });
    paint.classList.add('icon');
    const line = (picture, what, name, more) => el('li', { class: 'item inuse' }, picture, el('div', { class: 'grow' }, el('div', { class: 'when' }, what), el('b', null, name), more && el('div', { class: 'when' }, more)));
    return [
      card('In use now', 'glow',
        el('ul', { class: 'list' },
          line(strip(gallery.wears.panels.strip), 'Panels', gallery.wears.panels.name),
          line(portrait(gallery.wears.look.look), 'Smidge', gallery.wears.look.name),
          line(paint, 'VS Code', gallery.vscode ?? 'Unknown theme', vscode.colors ? `${vscode.colors} ${vscode.colors === 1 ? 'color' : 'colors'} from you` : 'No colors from you')),
        row(button('Open Theme Studio', 'themeStudio', undefined, 'main'), vscode.backup && button('Put old VS Code colors back', 'themeStudio', 'files', 'quiet'))),
      wholeThemes(),
      card('One part at a time', '',
        section('palettes', 'Only panel colors', p('For this dashboard, the Lobby, the Agent Hub and Smidge\'s panel. One click puts them on.', 'soft'), tiles('palette')),
        section('looks', 'What Smidge wears', tiles('look'))),
      card('Colors of VS Code itself', '', p('The editor, the files on the left, the tabs and the terminal. You choose them in Theme Studio, and VS Code asks you before anything changes.', 'soft'), row(button('Choose VS Code colors', 'themeStudio', 'vscode')))
    ];
  }

  // ---------- HELP ----------
  function section(id, title, ...children) {
    const node = el('details', { open: !!memory.open[id] }, el('summary', { 'data-act': `section ${id}` }, title), children);
    node.addEventListener('toggle', () => { memory.open[id] = node.open; remember(); });
    return node;
  }

  function helpTab(s) {
    const place = (name, real, text, action) => [
      el('dt', null, action ? button(name, action, undefined, 'link') : name, el('span', null, ` ${real}`)), el('dd', null, text)];
    return [
      card('How do I...?', '',
        section('open', 'Open my projects', steps([
          'Choose File > Open Folder at the top left.', 'Pick the folder your project is in. One folder is one project.',
          ...(s.mode === 'arcade' ? ['Or pick one from the Inventory tab here.'] : [])]), row(button('Open a folder', 'openFolder'))),
        section('chat', 'Chat with Claude Code', steps([
          'Press the Claude button along the bottom edge.', 'Say what you want in normal words, like "Make the background purple".',
          'Claude may ask before changing files. Read what it says, then choose.', 'Ask "explain that simply" as often as you like.']), row(button('Talk to Claude', 'claude'))),
        section('run', 'Run my project', steps(['Open the Now tab and find "How do I run my project?".', 'Press Play Project there, or on the bottom edge.']), row(button('Go to Now', 'tab', 'now'))),
        section('preview', 'Preview my work', steps([
          'Web page: Play Project opens it in your browser.', 'Website with a server: press "Open preview" when the button appears.',
          'Other programs: look at what they print in the Command Center.'])),
        section('errors', 'Fix common errors', steps([
          'Look at "What went wrong?" in the Now tab.', 'Check the line it points to, and the line just above.',
          'Undo your last change with Ctrl+Z if it worked before.', 'Still stuck? Press Ask Claude. That is not cheating!'])),
        section('usage', 'Check my Claude limits', steps([
          'Look at "How much Claude have I used?" in the Now tab.',
          'For the newest numbers, type /usage in the Claude chat and press Enter.',
          'If you run out, wait for the reset time shown there. Starting a new chat for each new task helps your limit last longer.'])),
        section('colors', 'Change the colors of smidge.vscode', steps([
          'Open the Themes tab here and click a theme. VS Code asks you before it changes.', 'For your own colors, open Theme Studio. Its preview shows every change, and Save keeps it.',
          'To go back, press "Back to ..." in the Themes tab.']), row(button('Go to Themes', 'tab', 'themes'), button('Theme Studio', 'themeStudio'))),
        section('save', 'Save my progress', steps([
          'Press Ctrl+S to save the file you are in. A dot on a tab means "not saved yet".',
          'To get an older version back, right-click a file in My Files and choose Open Timeline. VS Code keeps copies each time you save.',
          'For big milestones, copy your whole project folder somewhere safe.',
          'Later on, ask Claude about "Git". It is a tool that keeps save points for a whole project.']))),
      card('What is everything?', '', el('dl', null,
        place('My Files', '(Explorer)', 'Every file in your project. Click one to open it.', 'myFiles'),
        place('Editor', '(the big middle part)', 'Where you read and change code. Each open file is a tab.'),
        place('Claude Code', '(right side)', 'Your AI helper. Tell it what you want in normal words.', 'claude'),
        place('Command Center', '(Terminal)', 'A place to type commands. It stays hidden until you need it.', 'commandCenter'),
        place('Things to Fix', '(Problems)', 'A list of mistakes VS Code noticed in your code.', 'thingsToFix'),
        place('Fix Bugs', '(Run and Debug)', 'Runs code one step at a time to find mistakes. You can ignore it for now.', 'fixBugs'),
        place('Add-ons', '(Extensions)', 'Extra powers for VS Code. Only install ones you trust.', 'addOns'),
        place('All commands', '(Ctrl+Shift+P)', 'Search for anything VS Code can do. Type "smidge.vscode" to see mine.', 'allCommands'))),
      card('smidge.vscode controls', '',
        row(button(`Animations: ${s.animations ? 'on' : 'off'}`, 'toggleAnimations'),
          button(s.isSetUp ? 'Put my old settings back' : 'Set up my cozy workspace', s.isSetUp ? 'restore' : 'setup'),
          s.claude.supported && button(s.claude.connected ? 'Disconnect from Claude' : 'Connect to Claude', s.claude.connected ? 'disconnect' : 'connect')),
        p('To hide smidge.vscode, press "Hide and focus" or click another icon on the far left.', 'soft'))
    ];
  }

  // ---------- Putting it together ----------
  const TABS = {
    now: ['Now', nowTab, false], quests: ['Quests', questsTab, true],
    inventory: ['Inventory', inventoryTab, true], themes: ['Themes', themesTab, false], help: ['Help', helpTab, false]
  };

  function title() {
    return el('h1', { class: 'title', 'aria-label': 'smidge.vscode' }, ['SMIDGE', '.VSCODE'].map((word, i) => {
      const canvas = el('canvas', { class: 'pixels' });
      window.pixelTitle(canvas, word, i ? '#B6FF65' : '#FF4FD8');
      return canvas;
    }));
  }

  // An update waits until the window is loaded again, and only you decide when
  const newVersion = (version) => el('section', { class: 'card glow newer', role: 'status' },
    el('p', null, el('b', null, `Version ${version} is ready`)), button('Reload', 'reload', undefined, 'main', { title: 'Loads this window again with the new version' }));

  function level(s) {
    const { level: n, title: name, into, needed } = s.level;
    const fill = el('span');
    fill.style.width = `${(into / needed) * 100}%`;
    return el('div', { class: 'level' },
      el('div', { class: 'names' }, el('span', null, el('b', null, `Level ${n}`), ` ${name}`), el('span', { class: 'soft' }, `${into} / ${needed} XP`)),
      el('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Experience', 'aria-valuenow': into, 'aria-valuemin': 0, 'aria-valuemax': needed }, fill),
      p('+1 XP for every 2 minutes of work. Bonks count too, once every 2 minutes.', 'when'));
  }

  function render(force) {
    if (!state) return;
    const key = JSON.stringify(state);
    if (!force && key === shown) return; // nothing changed, so leave the page alone
    shown = key;

    // Remember where the typing cursor and scroll position were.
    const active = document.activeElement;
    const focus = active && (active.id || active.dataset.act) ? { id: active.id, act: active.dataset.act, start: active.selectionStart, end: active.selectionEnd } : null;
    const scroll = window.scrollY;

    const arcade = state.mode === 'arcade';
    document.body.classList.toggle('still', !state.animations);
    if (!TABS[memory.tab] || (TABS[memory.tab][2] && !arcade)) memory.tab = 'now';

    const controls = row(
      button(arcade ? 'Beginner Mode' : 'Arcade Mode', 'toggleMode', undefined, '', { title: arcade ? 'Switch to a calmer view' : 'Switch to the playful view' }),
      button('Hide and focus', 'hide', undefined, 'quiet'));
    const parts = [];
    if (lobby && arcade) {
      if (!hero) {
        const canvas = el('canvas', { class: 'pixels stage', role: 'img', 'aria-label': 'Smidge, a small square creature in a wizard hat' });
        mascot = new window.Mascot(canvas);
        mascot.setLook(look);
        hero = { canvas };
      }
      parts.push(el('header', { class: 'hero' }, hero.canvas, el('div', null, el('div', { class: 'top' }, title()), level(state),
        el('div', { class: 'row' }, button('SMASH!', 'smash', undefined, 'smash'), controls))));
    } else {
      parts.push(el('header', { class: 'top' }, title(), controls));
      if (arcade) parts.push(level(state));
    }
    if (mascot) {
      mascot.setAnimate(arcade && state.animations);
      mascot.setMood(state.claude.status === 'coding' ? 'thinking' : state.claude.status);
    }

    if (state.newer) parts.push(newVersion(state.newer));
    const tabs = Object.entries(TABS).filter(([, t]) => arcade || !t[2]);
    parts.push(el('div', { class: 'tabs', role: 'tablist', onkeydown: arrows }, tabs.map(([id, t]) => el('button', {
      role: 'tab', id: `tab-${id}`, 'aria-selected': String(id === memory.tab), tabindex: id === memory.tab ? 0 : -1, 'aria-controls': 'panel', onclick: () => act('tab', id)
    }, t[0]))));
    parts.push(el('div', { class: 'cards', role: 'tabpanel', id: 'panel', 'aria-labelledby': `tab-${memory.tab}` }, TABS[memory.tab][1](state)));
    app.replaceChildren(...parts);

    window.scrollTo(0, scroll);
    const target = focus && (focus.id ? document.getElementById(focus.id) : [...app.querySelectorAll('[data-act]')].find((n) => n.dataset.act === focus.act));
    if (target) {
      target.focus({ preventScroll: true });
      if (target.type === 'text') target.setSelectionRange(focus.start, focus.end);
    } else if (active && active !== document.body) document.getElementById(`tab-${memory.tab}`).focus({ preventScroll: true }); // it is gone, like "Back to ..." after you pressed it
  }

  // Left and right in the row of tabs, like everywhere else
  function arrows(e) {
    const tabs = [...e.currentTarget.children];
    const next = { ArrowLeft: tabs.indexOf(e.target) - 1, ArrowRight: tabs.indexOf(e.target) + 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const { id } = tabs[(next + tabs.length) % tabs.length];
    document.getElementById(id).focus();
    document.getElementById(id).click(); // draws the page again, and keeps the keyboard on that tab
  }

  // Two messages belong together, and sometimes only one of them comes. The page is drawn once
  let drawing = null;
  function themesNews() {
    drawing ??= setTimeout(() => { drawing = null; if (memory.tab === 'themes') render(true); });
  }

  window.addEventListener('message', ({ data }) => {
    if (data.type === 'state') {
      state = data.state;
      render();
    } else if (data.type === 'gallery') {
      gallery = data;
      delete puttingOn.theme;
      if (themes) themesNews();
    } else if (data.type === 'themes') {
      themes = data;
      for (const list of ['palette', 'look']) delete puttingOn[list];
      themesNews();
    } else if (data.type === 'look') {
      look = data.look;
      mascot?.setLook(look);
      app.querySelector('.poster canvas')?.replaceWith(poster()); // the first picture in that button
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
