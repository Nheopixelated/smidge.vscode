// Theme Studio, part 3 of 3: the page. Five tabs on the left, the preview always on the right, and a counter at the bottom.
// Everything comes from src/studio.js through the message 'studio-state'. What is sent back is checked again over there.
(function () {
  const S = window.Studio;
  const { el, send, plural } = S;
  const { follow, step } = window.smidgeShades;
  const app = document.getElementById('app');
  const TABS = { themes: 'Themes', panels: 'Panels', vscode: 'VS Code', smidge: 'Smidge', files: 'Files' };
  const ABOUT = {
    themes: 'Pick a ready palette, or open the next tabs and change one color at a time.',
    panels: "The colors of smidge.vscode's own panels: the dashboard, the Lobby and Smidge's panel. The game keeps its colors.",
    vscode: 'The colors of VS Code itself. Nothing changes there until you press Apply, and VS Code asks you first.',
    smidge: 'What Smidge wears in his panel and in the Lobby.',
    files: 'Give your colors to a friend, or put old colors back.'
  };
  const SMIDGE_GROUPS = { Body: ['body', 'side', 'low', 'light', 'hand', 'foot'], Face: ['cheek', 'line', 'eye'], Hat: ['hat', 'hatLight', 'hatDark', 'band'] };
  // What has to be readable on what in VS Code: front, back, how much, and what lies under a see-through back
  const CODE_PAIRS = [
    ['editor.foreground', 'editor.background', 4.5], ['editorLineNumber.foreground', 'editor.background', 3], ['editorCursor.foreground', 'editor.background', 3],
    ['editor.foreground', 'editor.selectionBackground', 4.5, 'editor.background'], ['editorCodeLens.foreground', 'editor.background', 3],
    ['sideBar.foreground', 'sideBar.background', 4.5], ['sideBarTitle.foreground', 'sideBar.background', 4.5], ['list.activeSelectionForeground', 'list.activeSelectionBackground', 4.5, 'sideBar.background'],
    ['list.inactiveSelectionForeground', 'list.inactiveSelectionBackground', 4.5, 'sideBar.background'], ['list.highlightForeground', 'sideBar.background', 3], ['list.errorForeground', 'sideBar.background', 3],
    ['gitDecoration.untrackedResourceForeground', 'sideBar.background', 3], ['gitDecoration.modifiedResourceForeground', 'sideBar.background', 3],
    ['activityBar.foreground', 'activityBar.background', 3], ['activityBar.inactiveForeground', 'activityBar.background', 3], ['activityBarBadge.foreground', 'activityBarBadge.background', 4.5],
    ['tab.activeForeground', 'tab.activeBackground', 4.5], ['tab.inactiveForeground', 'tab.inactiveBackground', 3], ['breadcrumb.foreground', 'breadcrumb.background', 3],
    ['titleBar.activeForeground', 'titleBar.activeBackground', 4.5], ['statusBar.foreground', 'statusBar.background', 4.5], ['statusBarItem.remoteForeground', 'statusBarItem.remoteBackground', 4.5],
    ['statusBar.debuggingForeground', 'statusBar.debuggingBackground', 4.5],
    ['panelTitle.activeForeground', 'panel.background', 4.5], ['panelTitle.inactiveForeground', 'panel.background', 3], ['terminal.foreground', 'terminal.background', 4.5],
    ...['Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan'].flatMap((x) => [[`terminal.ansi${x}`, 'terminal.background', 3], [`terminal.ansiBright${x}`, 'terminal.background', 3]]),
    ['button.foreground', 'button.background', 4.5, 'sideBar.background'], ['button.secondaryForeground', 'button.secondaryBackground', 4.5, 'sideBar.background'],
    ['input.foreground', 'input.background', 4.5, 'sideBar.background'], ['input.placeholderForeground', 'input.background', 3, 'sideBar.background'], ['dropdown.foreground', 'dropdown.background', 4.5],
    ['menu.foreground', 'menu.background', 4.5], ['quickInput.foreground', 'quickInput.background', 4.5], ['notifications.foreground', 'notifications.background', 4.5], ['badge.foreground', 'badge.background', 4.5],
    ['focusBorder', 'sideBar.background', 3]
  ].map(([front, back, min, under]) => ({ front, back, min, under }));

  let host = null; // the last message of the add-on
  let scope = 'user'; // where Apply writes: all projects, or only this one
  const now = { panels: {}, look: null, code: {} }; // what this page shows. panels holds only what differs from the original, code only what you chose
  let saved = { panels: {}, look: null };
  const page = {};
  S.lists = {};
  S.nameOf = (list, id) => S.lists[list].byId.get(id)?.name ?? '';
  const sorted = (colors) => JSON.stringify(Object.entries(colors).sort(([a], [b]) => (a < b ? -1 : 1)));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---------- The three lists ----------
  const original = (id) => S.lists.panels.byId.get(id).value;
  const panelNow = (id) => now.panels[id] || original(id);
  const allPanels = (palette = now.panels) => Object.fromEntries(host.tokens.map((t) => [t.id, palette[t.id] || t.value])); // also the unchanged ones: a color without a word of its own would take the one of its parent over there
  const differing = (palette) => Object.fromEntries(host.tokens.filter((t) => palette[t.id] && palette[t.id] !== t.value).map((t) => [t.id, palette[t.id]]));

  const readyLook = (id = now.look.base) => host.smidge.looks.find((x) => x.id === id);
  const partNow = (id) => now.look.colors[id] ?? readyLook().colors[id];
  const wornNow = () => ({ colors: Object.fromEntries(host.smidge.parts.map((p) => [p.id, partNow(p.id)])), pattern: now.look.pattern });

  // The colors your theme has without us. VS Code gives them to every page as variables. Where our own colors are on right now,
  // the last value from before is kept, and when there is none, nobody here knows it until our color is taken out
  const theme = new Map();
  const unknown = new Set();
  let themeName;
  let shades = {}; // the VS Code colors that follow what you chose
  const withShades = (colors) => ({ ...colors, ...follow(colors, host.vscode.colors) });
  function readTheme() {
    const css = getComputedStyle(document.documentElement);
    const { applied } = host.vscode;
    const ours = [withShades(applied.user), withShades(applied.project), { ...now.code, ...shades }];
    if (themeName !== host.vscode.theme) { theme.clear(); unknown.clear(); }
    themeName = host.vscode.theme;
    for (const { id } of host.vscode.colors) {
      const color = S.fromCss(css.getPropertyValue(`--vscode-${id.replaceAll('.', '-')}`));
      if (color && ours.some((x) => x[id] === color)) {
        if (!theme.has(id)) { theme.set(id, color); unknown.add(id); }
      } else { theme.set(id, color); unknown.delete(id); }
    }
  }
  const codeNow = (id) => now.code[id] ?? shades[id] ?? theme.get(id) ?? null;
  const solidNow = (id, under) => {
    const color = codeNow(id);
    if (!color) return null;
    if (S.solid(color) === 1) return color;
    const back = under && codeNow(under);
    return back ? S.over(color, back.slice(0, 7)) : null;
  };

  const readsOf = (pairs, ratio, name) => (id) => pairs.filter((p) => p.front === id || p.back === id).map((p) => ({ ratio: ratio(p), min: p.min, words: p.front === id ? `On ${name(p.back)}` : `Under ${name(p.front)}` })).filter((x) => x.ratio);
  function buildLists() {
    const pairs = { panels: host.pairs, vscode: CODE_PAIRS, smidge: [{ front: 'eye', back: 'body', min: 2 }] };
    const ratio = {
      panels: (p) => S.contrast(panelNow(p.front), panelNow(p.back)),
      vscode: (p) => { const back = solidNow(p.back, p.under); const front = back && codeNow(p.front); return front ? S.contrast(S.over(front, back), back) : 0; },
      smidge: (p) => S.contrast(partNow(p.front), partNow(p.back))
    };
    const make = (id, items, more) => {
      const list = S.lists[id] = new S.List({ id, items, ...more });
      list.pairs = pairs[id];
      list.ratio = ratio[id];
      list.reads = readsOf(pairs[id], ratio[id], (x) => `"${S.nameOf(id, x)}"`);
    };
    // For panels and Smidge: some shades belong to another color, like the lower edge of a button. They move along unless you chose them yourself
    const along = (items, value, before, id, color) => items.filter((t) => t.follows === id && value(t.id) === step(before(id), before(t.id), value(id))).map((t) => [t.id, step(before(id), before(t.id), color)]);
    make('panels', host.tokens, {
      now: panelNow, own: (id) => panelNow(id) !== original(id), follows: () => false, alpha: () => 'no', backWord: () => 'Back to the original',
      change(id, color) {
        const next = [[id, color], ...along(host.tokens, panelNow, original, id, color)];
        edit(`panels ${id}`, () => { now.panels = differing({ ...now.panels, ...Object.fromEntries(next) }); });
      },
      back(id) { this.change(id, original(id)); }
    });
    make('smidge', host.smidge.parts.map((p) => ({ ...p, group: Object.keys(SMIDGE_GROUPS).find((g) => SMIDGE_GROUPS[g].includes(p.id)) })), {
      now: partNow, own: (id) => partNow(id) !== readyLook().colors[id], follows: () => false, alpha: () => 'no', backWord: () => `Back to ${readyLook().name}`,
      change(id, color) {
        const ready = readyLook().colors;
        const next = { ...now.look.colors, ...Object.fromEntries([[id, color], ...along(host.smidge.parts, partNow, (x) => ready[x], id, color)]) };
        edit(`smidge ${id}`, () => { now.look = { ...now.look, colors: Object.fromEntries(host.smidge.parts.filter((p) => next[p.id] && next[p.id] !== ready[p.id]).map((p) => [p.id, next[p.id]])) }; });
      },
      back(id) { this.change(id, readyLook().colors[id]); }
    });
    const codes = new Map(host.vscode.colors.map((c) => [c.id, c]));
    make('vscode', host.vscode.colors, {
      now: codeNow, own: (id) => Object.hasOwn(now.code, id), follows: (id) => Object.hasOwn(shades, id), alpha: (id) => codes.get(id).alpha,
      backWord: (id) => (Object.hasOwn(now.code, codes.get(id).follows) ? `Follow "${codes.get(codes.get(id).follows).name}"` : 'Back to the theme'),
      note(id) {
        const { follows } = codes.get(id);
        if (Object.hasOwn(shades, id)) return `It follows "${codes.get(follows).name}" until you choose a color here.`;
        if (!Object.hasOwn(now.code, id) && unknown.has(id)) return "The theme's own color comes back when you press Apply.";
        return S.shownHere === false ? 'This part is not in the preview.' : '';
      },
      change(id, color) { edit(`vscode ${id}`, () => { now.code = { ...now.code, [id]: color }; }); },
      back(id) { edit(`vscode ${id} back`, () => { const { [id]: gone, ...rest } = now.code; now.code = rest; }); }
    });
  }
  const look = S.look;
  S.look = (list, id) => { S.shownHere = look(list, id); };

  // ---------- Changing something, and taking it back ----------
  // Pulling at the color picker sends many small steps. They count as one
  const past = [];
  const ahead = [];
  let lastEdit = '';
  let lastTime = 0;
  const picture = () => ({ panels: now.panels, look: now.look, code: now.code, tab: S.tab });
  function edit(what, change) {
    const time = Date.now();
    if (what !== lastEdit || time - lastTime > 900) {
      past.push(picture());
      if (past.length > 200) past.shift();
    }
    [lastEdit, lastTime] = [what, time];
    ahead.length = 0;
    change();
    changed();
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(picture());
    const { tab, ...was } = from.pop();
    Object.assign(now, was);
    lastEdit = '';
    if (tab !== S.tab && !(tab === 'themes' && S.tab === 'panels')) choose(tab);
    changed();
  }

  const dirty = {
    panels: () => !same(allPanels(), allPanels(saved.panels)),
    look: () => !same([now.look.base, now.look.pattern, sorted(now.look.colors)], [saved.look.base, saved.look.pattern, sorted(saved.look.colors)]),
    code: () => sorted(now.code) !== sorted(host.vscode.applied[scope])
  };
  // The add-on remembers what is not saved yet, because this page is gone when the tab is closed
  let waiting = null;
  function sendDraft() {
    clearTimeout(waiting);
    waiting = null;
    send('draft', { colors: allPanels(), look: now.look, vscode: { scope, colors: now.code } });
  }
  let drawing = false;
  function changed() {
    S.say('');
    waiting ??= setTimeout(sendDraft, 150);
    if (drawing) return;
    drawing = true; // many changes in one moment are drawn once
    requestAnimationFrame(show);
  }

  // ---------- The page ----------
  const act = (name, label, more, cls) => el('button', { 'data-do': name, class: cls, onclick: () => { sendDraft(); send(name, more?.()); } }, label);
  const text = (words, cls = 'help') => el('p', { class: cls }, words);

  function themesTab() {
    const strip = () => el('span', { class: 'strip', 'aria-hidden': 'true' }, Array.from({ length: 5 }, () => el('span')));
    const using = (tab, label, picture) => {
      const x = { picture, name: el('b'), more: el('span', { class: 'about' }) };
      x.node = el('li', null, el('button', { onclick: () => choose(tab, true) }, picture, el('span', { class: 'what' }, label), x.name, x.more));
      return x;
    };
    page.using = { panels: using('panels', 'Panels', strip()), vscode: using('vscode', 'VS Code', strip()), smidge: using('smidge', 'Smidge', el('canvas', { class: 'pixels portrait' })) };
    page.palettes = host.presets.map((preset) => {
      const bar = strip();
      ['dashboard.side', 'dashboard.raised', 'dashboard.glow', 'dashboard.main', 'dashboard.pink'].forEach((id, i) => { bar.children[i].style.backgroundColor = preset.colors[id] || original(id); });
      const node = el('button', { class: 'preset', 'aria-pressed': 'false', 'data-preset': preset.id, onclick: () => edit('palette', () => { now.panels = differing(preset.colors); }) }, bar, el('b', null, preset.name), el('span', { class: 'about' }, preset.about));
      return { node, text: JSON.stringify(allPanels(preset.colors)) };
    });
    return [
      el('h2', null, 'In use now'), el('ul', { class: 'using' }, Object.values(page.using).map((x) => x.node)),
      el('h2', null, 'Ready palettes'), text('They change the panels of smidge.vscode. The preview shows one right away, and Save keeps it.'),
      el('div', { class: 'shelf' }, page.palettes.map((x) => x.node))
    ];
  }

  // A row of buttons where one is chosen
  function choice(label, options, pressed) {
    const buttons = Object.entries(options).map(([id, name]) => el('button', { 'aria-pressed': 'false', 'data-choice': id, onclick: () => pressed(id) }, name));
    return { node: el('div', { class: 'choice', role: 'group', 'aria-label': label }, buttons), buttons, set: (id) => { for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.choice === id)); } };
  }

  let sheet = 'dashboard';
  function panelsTab() {
    const lists = Object.fromEntries(['dashboard', 'companion'].map((name) => [name, S.lists.panels.folded(host.tokens.filter((t) => t.sheet === name)).node]));
    page.sheets = choice('Which panel', { dashboard: 'Dashboard and Lobby', companion: "Smidge's panel" }, (name) => page.sheet(name));
    page.sheet = (name) => {
      sheet = name;
      page.sheets.set(name);
      for (const [key, node] of Object.entries(lists)) node.hidden = key !== name;
      page.boards.dataset.sheet = name;
    };
    return [page.sheets.node, ...Object.values(lists)];
  }

  function codeTab() {
    const list = S.lists.vscode;
    const main = host.vscode.colors.filter((c) => c.main);
    const { node: folded, groups } = list.folded(host.vscode.colors, 0);
    const simple = el('div', { class: 'groups' }, list.flat(main), text(`${host.vscode.colors.filter((c) => c.follows).length} more colors follow these ${main.length}, so everything fits together. You find them under "All colors".`));
    const none = el('p', { class: 'help', hidden: true }, 'No color has that name.');
    const search = page.search = el('input', { type: 'search', class: 'search', placeholder: 'Search, like "tab" or "terminal"', 'aria-label': 'Search a color', oninput: () => { none.hidden = list.search(groups, search.value) > 0 || !search.value.trim(); list.show(); } });
    const all = el('div', null, search, none, folded);
    page.view = choice('How many colors', { simple: 'Main colors', all: `All ${host.vscode.colors.length} colors` }, (name) => page.views(name));
    page.views = (name) => {
      page.view.set(name);
      page.viewName = name;
      simple.hidden = name !== 'simple';
      all.hidden = name !== 'all';
    };
    page.views('simple');
    page.themeLine = text('');
    page.restore = act('restore', 'Put my old colors back', () => ({ scope }));
    page.where = choice('Where the colors go', { user: 'All projects', project: 'Only this project' }, setScope);
    for (const b of page.where.buttons) b.dataset.scope = b.dataset.choice;
    return [el('div', { class: 'line' }, page.themeLine, el('div', { class: 'choice' }, el('span', { class: 'help' }, 'They go to'), page.where.node), page.restore), page.view.node, simple, all];
  }

  function smidgeTab() {
    const { looks, patterns, level } = host.smidge;
    page.looks = looks.map((x) => {
      const canvas = el('canvas', { class: 'pixels portrait' });
      window.Mascot.portrait(canvas, { colors: x.colors, pattern: x.pattern });
      const about = el('span', { class: 'about' });
      const node = el('button', { class: 'preset look', 'aria-pressed': 'false', 'data-look': x.id, onclick: () => {
        if (!opens(x)) return S.say(`${x.name} opens at level ${x.level}.`);
        edit('look', () => { now.look = { base: x.id, pattern: x.pattern, colors: {} }; });
      } }, canvas, el('b', null, x.name), about);
      return { x, node, about };
    });
    const opens = (x) => x.level <= host.smidge.level || x.id === saved.look.base; // what he wears already may stay
    page.opens = () => { for (const { x, node, about } of page.looks) { const open = opens(x); about.textContent = open ? x.about : `Opens at level ${x.level}`; node.classList.toggle('locked', !open); node.setAttribute('aria-disabled', String(!open)); } };
    page.patterns = choice('Pattern', Object.fromEntries(patterns.map((p) => [p.id, p.name])), (id) => edit('pattern', () => { now.look = { ...now.look, pattern: id }; }));
    return [
      el('h2', null, 'Looks'), el('div', { class: 'shelf small' }, page.looks.map((x) => x.node)),
      el('div', { class: 'line' }, el('h2', null, 'Pattern'), page.patterns.node),
      el('h2', null, 'His colors'), S.lists.smidge.folded(S.lists.smidge.items).node
    ];
  }

  function filesTab() {
    const box = (title, words, ...buttons) => el('section', { class: 'box' }, el('h2', null, title), text(words), el('div', { class: 'deeds' }, buttons));
    page.reset = act('reset', 'Reset the panels');
    page.resetLook = act('resetLook', 'Classic Smidge');
    page.olds = ['user', 'project'].map((where) => act('restore', where === 'user' ? 'Put my old VS Code colors back' : 'The same for this project', () => ({ scope: where })));
    page.oldWords = text('');
    return [
      box('Share your panel colors', 'A small file with the colors of the panels, for a friend or another computer. When you open one, you see it here first. Nothing changes until you press Save.', act('export', 'Export', () => ({ colors: allPanels() })), act('import', 'Import')),
      box('Panels', 'Brings the original colors of the dashboard, the Lobby, the Agent Hub and Smidge\'s panel back. VS Code asks you first.', page.reset),
      box('Smidge', 'Makes him dark blue with a purple hat again. Everything else stays.', page.resetLook),
      el('section', { class: 'box' }, el('h2', null, 'VS Code'), page.oldWords, el('div', { class: 'deeds' }, page.olds))
    ];
  }

  function build() {
    buildLists();
    S.preview = page.preview = el('section', { class: 'preview', 'aria-label': 'Preview', tabindex: '0' }, page.hint = text(''), page.boards = S.buildBoards());
    const bodies = { themes: themesTab, panels: panelsTab, vscode: codeTab, smidge: smidgeTab, files: filesTab };
    page.tabs = Object.fromEntries(Object.entries(TABS).map(([name, label]) => [name, el('button', { role: 'tab', id: `tab-${name}`, 'data-tab': name, 'aria-controls': `body-${name}`, onclick: () => choose(name) }, label)]));
    page.bodies = Object.fromEntries(Object.entries(bodies).map(([name, make]) => [name, el('div', { class: `body ${name}`, role: 'tabpanel', id: `body-${name}`, 'aria-labelledby': `tab-${name}` }, make())]));
    page.about = text('');
    page.sign = el('p', { class: 'state', role: 'status' });
    page.other = el('button', { class: 'link', onclick: () => choose(page.otherTab, true) });
    page.hard = el('button', { class: 'link', onclick: nextProblem });
    page.undo = el('button', { 'data-do': 'undo', title: 'Ctrl+Z', onclick: () => travel(past, ahead) }, 'Undo');
    page.redo = el('button', { 'data-do': 'redo', title: 'Ctrl+Y', onclick: () => travel(ahead, past) }, 'Redo');
    page.save = el('button', { class: 'main', 'data-do': 'save', onclick: save }, 'Save');
    page.apply = el('button', { class: 'apply', 'data-do': 'apply', onclick: () => { sendDraft(); send('apply', { scope, colors: now.code }); } }, 'Apply to VS Code');

    app.replaceChildren(
      el('header', { class: 'top' }, el('h1', null, 'Theme Studio'), page.about),
      el('p', { class: 'contrast-note' }, 'VS Code uses a high contrast theme now. smidge.vscode then shows its own high contrast colors. Yours come back with a normal theme.'),
      el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Theme Studio', onkeydown: arrows }, Object.values(page.tabs)),
      el('div', { class: 'bench' }, el('div', { class: 'controls' }, Object.values(page.bodies)), page.preview),
      el('footer', { class: 'counter' }, el('div', { class: 'news' }, page.sign, page.hard, page.other), page.undo, page.redo, page.apply, page.save));
    page.sheet('dashboard');
  }
  function arrows(e) {
    const names = Object.keys(TABS);
    const at = names.indexOf(S.tab);
    const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: names.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    choose(names[(next + names.length) % names.length]);
    page.tabs[S.tab].focus();
  }
  function choose(name, focus) {
    S.editor.close();
    S.tab = name;
    for (const key of Object.keys(TABS)) {
      page.tabs[key].setAttribute('aria-selected', String(key === name));
      page.tabs[key].tabIndex = key === name ? 0 : -1;
      page.bodies[key].hidden = key !== name;
    }
    page.about.textContent = ABOUT[name];
    page.boards.dataset.show = { vscode: 'vscode', smidge: 'smidge' }[name] ?? 'panels';
    page.hint.textContent = `Click a part to find its color.${name === 'vscode' ? ' The colors of the code words are only examples.' : ''}`;
    page.preview.scrollTop = 0;
    if (focus) page.tabs[name].focus();
    show();
  }
  S.jump = (list, id) => {
    if (S.tab !== list) choose(list);
    if (list === 'panels') page.sheet(id.split('.')[0]);
    if (list === 'vscode' && !S.lists.vscode.byId.get(id).main && page.viewName === 'simple') page.views('all');
    if (list === 'vscode' && page.search.value) { page.search.value = ''; page.search.dispatchEvent(new Event('input')); }
    S.lists[list].jump(id);
  };

  function setScope(name) {
    if (name === scope || (name === 'project' && host.vscode.project !== 'ready')) return;
    const untouched = !dirty.code();
    scope = name;
    if (untouched) now.code = host.vscode.applied[scope];
    changed();
  }
  function save() {
    if (!dirty.panels() && !dirty.look()) return;
    sendDraft();
    send('save', { colors: allPanels(), look: now.look });
  }

  // ---------- Bringing everything up to date ----------
  let message = null; // the last answer of VS Code, until you change something
  S.say = (words, bad) => { message = words ? { words, bad } : null; if (words) news(); };
  let hard = []; // hard to read colors of the list you are in, in the order of the page
  let at = -1;
  function nextProblem() {
    at = (at + 1) % hard.length;
    S.jump(S.tab, hard[at]);
  }
  const listNow = () => (S.tab === 'themes' || S.tab === 'files' ? 'panels' : S.tab);

  function show() {
    drawing = false;
    shades = follow(now.code, host.vscode.colors);
    const list = S.lists[listNow()];
    // A theme you did not make can have its own ideas about contrast. So in VS Code only pairs with a color of yours count
    const bad = list.pairs.filter((p) => (list.id !== 'vscode' || [p.front, p.back].some((id) => list.own(id) || list.follows(id))) && list.ratio(p) > 0 && list.ratio(p) < p.min);
    list.hard = new Set(bad.map((p) => p.front));
    hard = list.items.map((x) => x.id).filter((id) => list.hard.has(id));
    list.show();
    S.editor.show();
    if (S.tab === 'vscode') S.paintCode();
    else S.paintPanels();
    const worn = wornNow();
    const wornText = JSON.stringify(worn);
    if (page.worn !== wornText) S.paintSmidge(worn);
    if (page.worn !== wornText) window.Mascot.portrait(page.using.smidge.picture, worn);
    page.worn = wornText;
    if (S.tab === 'themes') inUse();
    if (S.tab === 'smidge') {
      for (const { x, node } of page.looks) node.setAttribute('aria-pressed', String(x.id === now.look.base));
      page.patterns.set(now.look.pattern);
      page.opens();
    }
    news(bad.length);
  }
  function inUse() {
    const { panels, vscode, smidge } = page.using;
    const mine = JSON.stringify(allPanels());
    const ready = page.palettes.findIndex((p) => p.text === mine);
    page.palettes.forEach((p, i) => p.node.setAttribute('aria-pressed', String(i === ready)));
    const paint = (x, colors) => colors.forEach((color, i) => { x.picture.children[i].style.backgroundColor = color ?? ''; });
    paint(panels, ['dashboard.side', 'dashboard.raised', 'dashboard.glow', 'dashboard.main', 'dashboard.pink'].map(panelNow));
    paint(vscode, ['editor.background', 'sideBar.background', 'editor.foreground', 'focusBorder', 'button.background'].map(codeNow));
    const words = (x, name, more) => { x.name.textContent = name; x.more.textContent = more; };
    words(panels, ready < 0 ? 'Your own colors' : host.presets[ready].name, dirty.panels() ? 'Not saved yet' : 'Saved');
    const chosen = Object.keys(now.code).length;
    words(vscode, host.vscode.theme ?? 'Unknown theme', !chosen ? 'No colors from you' : `${plural(chosen, 'color')} from you${dirty.code() ? ', not applied yet' : ''}`);
    const own = Object.keys(now.look.colors).length > 0 || now.look.pattern !== readyLook().pattern;
    words(smidge, own ? `${readyLook().name}, changed by you` : readyLook().name, dirty.look() ? 'Not saved yet' : 'Saved');
  }
  let badPairs = 0;
  function news(count = badPairs) {
    badPairs = count;
    const onCode = S.tab === 'vscode';
    const [paper, code] = [dirty.panels() || dirty.look(), dirty.code()];
    const applied = Object.keys(host.vscode.applied[scope]).length;
    const chosen = Object.keys(now.code).length;
    const quiet = onCode ? (applied ? `VS Code wears ${plural(applied, 'color')} from you` : 'VS Code has its own colors') : 'Everything is saved';
    const open = onCode ? (chosen ? `${plural(chosen, 'color')} chosen, not in VS Code yet` : 'Your colors are still in VS Code') : 'Not saved yet';
    const isDirty = onCode ? code : paper;
    page.sign.textContent = message ? message.words : isDirty ? open : quiet;
    page.sign.classList.toggle('dirty', isDirty && !message?.bad);
    page.sign.classList.toggle('bad', Boolean(message?.bad));
    page.hard.hidden = !count;
    page.hard.textContent = count === 1 ? '1 pair is hard to read' : `${count} pairs are hard to read`;
    page.other.hidden = !(onCode ? paper : code);
    page.other.textContent = onCode ? 'Panels or Smidge: not saved yet' : 'VS Code: not applied yet';
    page.otherTab = onCode ? (dirty.panels() ? 'panels' : 'smidge') : 'vscode';
    page.undo.disabled = !past.length;
    page.redo.disabled = !ahead.length;
    page.save.hidden = onCode;
    page.save.disabled = !paper;
    page.apply.hidden = !onCode;
    page.apply.disabled = !code || !host.vscode.theme;
  }
  // What only changes when the add-on tells something new
  function showHost() {
    const { vscode, smidge } = host;
    page.where.set(scope);
    const project = page.where.buttons[1];
    project.disabled = vscode.project !== 'ready';
    project.title = { null: 'Open a project folder first', untrusted: 'VS Code does not trust this folder yet' }[vscode.project] ?? 'Written to .vscode/settings.json in this folder';
    page.themeLine.textContent = vscode.theme ? `Your theme now: ${vscode.theme}. The colors you choose go with this theme only.` : 'It is not clear which theme VS Code uses now. Choose one with "Preferences: Color Theme" first.';
    page.restore.hidden = !vscode.backup[scope];
    page.olds[0].disabled = !vscode.backup.user;
    page.olds[1].hidden = !vscode.backup.project;
    page.oldWords.textContent = vscode.backup.user || vscode.backup.project ? 'Takes out what Theme Studio changed in the settings of VS Code. Colors you changed yourself since then stay.' : 'Theme Studio has not changed any colors of VS Code. When it does, you can put your old ones back here.';
    page.reset.disabled = !Object.keys(saved.panels).length && !dirty.panels();
    page.resetLook.disabled = same(smidge.look, { base: 'classic', pattern: 'none', colors: {} }) && !dirty.look();
  }

  window.addEventListener('message', ({ data }) => {
    if (data?.type === 'studio-tab' && host && Object.hasOwn(TABS, data.tab)) return choose(data.tab, true);
    if (data?.type === 'studio-paste' && S.editor.is(data.list, data.id)) return S.editor.paste(data.color);
    if (data?.type !== 'studio-state') return;
    const first = !host;
    const was = first ? null : { panels: !dirty.panels(), look: !dirty.look(), code: !dirty.code() }; // which parts you have not touched
    host = data;
    const { result, smidge, vscode } = data;
    const done = (...names) => result?.ok && names.includes(result.do);
    if (first) {
      now.look = smidge.look;
      saved = { panels: data.palette, look: smidge.look };
      scope = vscode.draft?.scope ?? (Object.keys(vscode.applied.project).length ? 'project' : 'user');
      build();
    }
    saved = { panels: differing(data.palette), look: smidge.look };
    if (first) {
      now.panels = differing(data.draft || data.palette);
      now.look = smidge.draft || smidge.look;
      now.code = vscode.draft?.colors ?? vscode.applied[scope];
    } else {
      if (done('import')) edit('import', () => { now.panels = differing(result.colors); });
      else if (was.panels || done('reset')) now.panels = saved.panels;
      if (was.look || done('resetLook')) now.look = saved.look;
      if (was.code || done('restore')) now.code = vscode.applied[scope];
    }
    if (scope === 'project' && vscode.project !== 'ready' && !dirty.code()) { scope = 'user'; now.code = vscode.applied.user; }
    readTheme();
    showHost();
    if (first) choose(data.tab ?? 'themes');
    else show();
    if (first && (data.draft || smidge.draft || vscode.draft)) S.say('These are the colors from last time. They are not saved yet.');
    else if (result && !(result.do === 'save' && result.ok && (dirty.panels() || dirty.look()))) S.say(result.text, !result.ok && !result.cancelled); // unless you changed something meanwhile
  });
  // Another theme, or our own colors just arrived: VS Code writes its colors into the page
  let reading = null;
  new MutationObserver(() => {
    if (!host || reading) return;
    reading = setTimeout(() => { reading = null; readTheme(); show(); }, 80);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

  window.addEventListener('keydown', (e) => {
    if (!host || !(e.ctrlKey || e.metaKey) || e.altKey) return;
    const typing = document.activeElement?.matches('input[type="text"], input[type="search"]');
    const key = e.key.toLowerCase();
    if (key === 's' && !e.shiftKey) {
      e.preventDefault();
      if (typing) document.activeElement.blur(); // takes over what you just typed
      save();
    } else if (!typing && (key === 'z' || key === 'y')) {
      e.preventDefault();
      if (key === 'y' || e.shiftKey) travel(ahead, past);
      else travel(past, ahead);
    }
  });
  send('ready');
})();
