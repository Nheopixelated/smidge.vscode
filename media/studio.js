// Theme Studio, part 4 of 4: the page. Five tabs on the left, the preview always on the right, and a counter at the bottom.
// Everything comes from src/studio.js through the message 'studio-state'. What is sent back is checked again over there.
(function () {
  const S = window.Studio;
  const { el, send, plural } = S;
  const { follow, step } = window.smidgeShades;
  const app = document.getElementById('app');
  const TABS = { themes: 'Themes', panels: 'Panels', vscode: 'VS Code', smidge: 'Smidge', files: 'Files' };
  const ABOUT = {
    themes: 'Click a theme to look at it, or change one color at a time in the next tabs.',
    panels: "The colors of smidge.vscode's own panels: the dashboard, the Lobby and Smidge's panel. The game keeps its colors.",
    vscode: 'The colors of VS Code itself. Nothing changes there until you press Apply, and VS Code asks you first.',
    smidge: 'What Smidge wears in his panel and in the Lobby.',
    files: 'Give your theme to a friend, or put old colors back.'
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
  // What this page shows. panels holds only what differs from the original, code only what you chose.
  // base: the ready theme you look at, when VS Code has another one. from: where all this comes from, { id, name } of a theme or { name, file } of a file
  const now = { panels: {}, look: null, code: {}, base: null, from: null };
  let ready = new Map(); // the ready themes
  let sent = null; // what the page showed when you pressed a button that puts it on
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
  // In a ready theme every color is known. That also helps while VS Code is still changing
  const own = (id) => theme.get(id) ?? null;
  const under = (id) => (now.base ? ready.get(now.base).vscode[id] ?? null : unknown.has(id) && ready.has(host.vscode.theme) ? ready.get(host.vscode.theme).vscode[id] ?? own(id) : own(id));
  const codeNow = (id) => now.code[id] ?? shades[id] ?? under(id);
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
        if (!now.base && !ready.has(host.vscode.theme) && !Object.hasOwn(now.code, id) && unknown.has(id)) return "The theme's own color comes back when you press Apply.";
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
  const picture = () => ({ ...now, tab: S.tab });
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
    if (tab !== S.tab) choose(tab);
    changed();
  }

  const dirty = {
    panels: () => !same(allPanels(), allPanels(saved.panels)),
    look: () => !same([now.look.base, now.look.pattern, sorted(now.look.colors)], [saved.look.base, saved.look.pattern, sorted(saved.look.colors)]),
    code: () => Boolean(now.base) || sorted(now.code) !== sorted(host.vscode.applied[scope])
  };
  const state = () => JSON.stringify([allPanels(), now.look, sorted(now.code), now.base]);
  // The add-on remembers what is not saved yet, because this page is gone when the tab is closed
  let waiting = null;
  function sendDraft() {
    clearTimeout(waiting);
    waiting = null;
    send('draft', { colors: allPanels(), look: now.look, vscode: { scope, colors: now.code, ...(now.base && { base: now.base }) } });
  }
  let drawing = false;
  function changed() {
    S.say('');
    waiting ??= setTimeout(sendDraft, 150);
    if (drawing) return;
    drawing = true; // many changes in one moment are drawn once
    requestAnimationFrame(() => show());
  }

  // ---------- The page ----------
  const act = (name, label, more, cls) => el('button', { 'data-do': name, class: cls, onclick: () => { sendDraft(); sent = state(); send(name, more?.()); } }, label);
  const text = (words, cls = 'help') => el('p', { class: cls }, words);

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
      const canvas = el('canvas', { class: 'pixels portrait', 'aria-hidden': 'true' });
      window.Mascot.portrait(canvas, { colors: x.colors, pattern: x.pattern });
      const about = el('span', { class: 'about' });
      const node = el('button', { class: 'preset look', 'aria-pressed': 'false', 'data-look': x.id, onclick: () => {
        if (!isOpen(x)) return S.say(`${x.name} opens at level ${x.level}.`);
        edit('look', () => { now.look = { base: x.id, pattern: x.pattern, colors: {} }; });
      } }, canvas, el('b', null, x.name), about);
      return { x, node, about };
    });
    page.opens = () => { for (const { x, node, about } of page.looks) { const open = isOpen(x); about.textContent = open ? x.about : `Opens at level ${x.level}`; node.classList.toggle('locked', !open); node.setAttribute('aria-disabled', String(!open)); } };
    page.patterns = choice('Pattern', Object.fromEntries(patterns.map((p) => [p.id, p.name])), (id) => edit('pattern', () => { now.look = { ...now.look, pattern: id }; }));
    return [
      el('h2', null, 'Looks'), el('div', { class: 'shelf small' }, page.looks.map((x) => x.node)),
      el('div', { class: 'line' }, el('h2', null, 'Pattern'), page.patterns.node),
      el('h2', null, 'His colors'), S.lists.smidge.folded(S.lists.smidge.items).node
    ];
  }

  // ---------- Whole themes ----------
  // Everything you see now, as a theme. With a ready theme under it, also when VS Code has that one already
  function made() {
    const base = now.base ?? (ready.has(host.vscode.theme) ? host.vscode.theme : null);
    return { ...(base && { base }), panels: allPanels(), ...((base || Object.keys(now.code).length) && { vscode: now.code }), smidge: now.look };
  }
  // The parts of a theme as this page keeps them. A part that is not in it stays as it is saved
  function partsOf(t) {
    const isReady = ready.has(t.id);
    const base = isReady ? t.id : t.base;
    return {
      panels: t.panels ? differing(t.panels) : saved.panels, look: (isReady ? t.look : t.smidge) ?? saved.look,
      base: base && base !== host.vscode.theme ? base : null, code: base || t.vscode ? (isReady ? {} : t.vscode ?? {}) : host.vscode.applied[scope]
    };
  }
  const fits = (t) => { const x = partsOf(t); return x.base === now.base && sorted(x.code) === sorted(now.code) && sorted(x.panels) === sorted(now.panels) && same([x.look.base, x.look.pattern, sorted(x.look.colors)], [now.look.base, now.look.pattern, sorted(now.look.colors)]); };
  const lookAt = (t, from) => edit(`theme ${t.id}`, () => Object.assign(now, partsOf(t), { from }));
  const isOpen = (x) => x.level <= host.smidge.level || x.id === saved.look.base;
  function use() {
    sendDraft();
    sent = state();
    const seen = page.themes.seen();
    send('use', { scope, ...(seen ? { id: seen.id } : { made: made(), name: page.themes.name() }) });
  }

  function filesTab() {
    const box = (title, words, ...buttons) => el('section', { class: 'box' }, el('h2', null, title), text(words), el('div', { class: 'deeds' }, buttons));
    page.reset = act('reset', 'Reset the panels');
    page.resetLook = act('resetLook', 'Classic Smidge');
    page.olds = ['user', 'project'].map((where) => act('restore', where === 'user' ? 'Put my old VS Code colors back' : 'The same for this project', () => ({ scope: where })));
    page.oldWords = text('');
    return [
      box('Share your theme', 'A small file with everything you see here: the panels, your colors of VS Code, and what Smidge wears. There are only colors and a name in it.', act('export', 'Export', () => ({ made: made(), name: page.themes.title() || undefined })), el('button', { 'data-do': 'exportPanels', onclick: () => send('export', { colors: allPanels() }) }, 'Only the panel colors')),
      box('Open a theme file', 'You see it here first. Nothing changes before you say so. Files with only panel colors open too.', act('import', 'Import')),
      box('Panels', 'Brings the original colors of the dashboard, the Lobby, the Agent Hub and Smidge\'s panel back. VS Code asks you first.', page.reset),
      box('Smidge', 'Makes him dark blue with a purple hat again. Everything else stays.', page.resetLook),
      el('section', { class: 'box' }, el('h2', null, 'VS Code'), page.oldWords, el('div', { class: 'deeds' }, page.olds))
    ];
  }

  function build() {
    buildLists();
    S.preview = page.preview = el('section', { class: 'preview', 'aria-label': 'Preview', tabindex: '0' }, page.hint = text(''), page.boards = S.buildBoards());
    const themesTab = () => (page.themes = S.themesTab({ act, choose, made, fits, original, ready: () => [...ready.values()], host: () => host, from: () => now.from, look: (t) => lookAt(t, { id: t.id, name: t.name }), dirty: () => dirty.panels() || dirty.look() || dirty.code(), locked: () => { const x = readyLook(); return isOpen(x) ? null : x; },
      palette: (preset) => edit('palette', () => { now.panels = differing(preset.colors); now.from = null; }), wears: (preset) => same(allPanels(), allPanels(preset.colors)), codeStrip: () => ['editor.background', 'sideBar.background', 'editor.foreground', 'focusBorder', 'button.background'].map((id) => own(id)) })).nodes;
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
    page.use = el('button', { class: 'main', 'data-do': 'use', onclick: use }, 'Use this theme');
    page.apply = el('button', { class: 'apply', 'data-do': 'apply', onclick: () => { sendDraft(); sent = state(); send('apply', { scope, colors: now.code, ...(now.base && { base: now.base }) }); } }, 'Apply to VS Code');

    app.replaceChildren(
      el('header', { class: 'top' }, el('h1', null, 'Theme Studio'), page.about),
      el('p', { class: 'contrast-note' }, 'VS Code uses a high contrast theme now. smidge.vscode then shows its own high contrast colors. Yours come back with a normal theme.'),
      el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Theme Studio', onkeydown: arrows }, Object.values(page.tabs)),
      el('div', { class: 'bench' }, el('div', { class: 'controls' }, Object.values(page.bodies)), page.preview),
      el('footer', { class: 'counter' }, el('div', { class: 'news' }, page.sign, page.hard, page.other), page.undo, page.redo, page.apply, page.use, page.save));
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
    const was = document.activeElement;
    S.editor.close();
    S.tab = name;
    for (const key of Object.keys(TABS)) {
      page.tabs[key].setAttribute('aria-selected', String(key === name));
      page.tabs[key].tabIndex = key === name ? 0 : -1;
      page.bodies[key].hidden = key !== name;
    }
    page.about.textContent = ABOUT[name];
    page.boards.dataset.show = { vscode: 'vscode', smidge: 'smidge', panels: 'panels' }[name] ?? 'all'; // a whole theme is shown in all three
    page.hint.textContent = `Click a part to find its color.${name === 'vscode' && !words() ? ' The colors of the code words are only examples.' : ''}`;
    page.preview.scrollTop = 0;
    if (focus) page.tabs[name].focus();
    show(focus ? undefined : was);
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

  // was: what the keyboard was on
  function show(was = document.activeElement) {
    drawing = false;
    shades = follow(now.code, host.vscode.colors);
    const list = S.lists[listNow()];
    // A theme you did not make can have its own ideas about contrast. So in VS Code only pairs with a color of yours count
    const bad = list.pairs.filter((p) => (list.id !== 'vscode' || [p.front, p.back].some((id) => list.own(id) || list.follows(id))) && list.ratio(p) > 0 && list.ratio(p) < p.min);
    list.hard = new Set(bad.map((p) => p.front));
    hard = list.items.map((x) => x.id).filter((id) => list.hard.has(id));
    list.show();
    S.editor.show();
    const whole = S.tab === 'themes' || S.tab === 'files';
    if (S.tab === 'vscode' || whole) S.paintCode(words());
    if (S.tab !== 'vscode') S.paintPanels();
    const worn = wornNow();
    const wornText = JSON.stringify(worn);
    if (page.worn !== wornText) S.paintSmidge(worn);
    page.worn = wornText;
    if (whole) page.themes.show();
    if (S.tab === 'smidge') {
      for (const { x, node } of page.looks) node.setAttribute('aria-pressed', String(x.id === now.look.base));
      page.patterns.set(now.look.pattern);
      page.opens();
    }
    news(bad.length);
    // What you were on is gone, like the button of a theme you deleted. Then the keyboard goes to something near
    if (was && was !== document.body && !was.offsetParent) (was.closest('.trying') && S.tab === 'themes' ? page.themes.near() : page.tabs[S.tab]).focus();
  }
  let badPairs = 0;
  function news(count = badPairs) {
    badPairs = count;
    const onCode = S.tab === 'vscode';
    const [paper, code] = [dirty.panels() || dirty.look(), dirty.code()];
    const applied = Object.keys(host.vscode.applied[scope]).length;
    const chosen = Object.keys(now.code).length;
    const onThemes = S.tab === 'themes' && Boolean(now.from ?? page.themes.seen());
    const quiet = onCode ? (applied ? `VS Code wears ${plural(applied, 'color')} from you` : 'VS Code has its own colors') : 'Everything is saved';
    const open = onCode ? (chosen ? `${plural(chosen, 'color')} chosen, not in VS Code yet` : 'Your colors are still in VS Code') : 'Not saved yet';
    const isDirty = onCode ? code : onThemes ? code || paper : paper;
    const sign = message ? message.words : isDirty ? onThemes ? 'You only look at it' : open : quiet;
    if (page.sign.textContent !== sign) page.sign.textContent = sign; // a screen reader says it every time it is written
    page.sign.classList.toggle('dirty', isDirty && !message?.bad);
    page.sign.classList.toggle('bad', Boolean(message?.bad));
    page.hard.hidden = !count;
    page.hard.textContent = count === 1 ? '1 pair is hard to read' : `${count} pairs are hard to read`;
    page.other.hidden = onThemes || !(onCode ? paper : code);
    page.other.textContent = onCode ? 'Panels or Smidge: not saved yet' : 'VS Code: not applied yet';
    page.otherTab = onCode ? (dirty.panels() ? 'panels' : 'smidge') : 'vscode';
    S.off(page.undo, !past.length);
    S.off(page.redo, !ahead.length);
    page.use.hidden = !onThemes;
    const seen = onThemes && page.themes.seen();
    S.off(page.use, !isDirty && !(seen && !(host.on?.id === seen.id && host.on.code)));
    page.save.hidden = onCode || onThemes;
    S.off(page.save, !paper);
    page.apply.hidden = !onCode;
    S.off(page.apply, !code || !host.vscode.theme);
    page.sign.classList.toggle('looking', onThemes && isDirty && !message);
  }
  // What only changes when the add-on tells something new
  function showHost() {
    const { vscode, smidge } = host;
    page.where.set(scope);
    const project = page.where.buttons[1];
    project.disabled = vscode.project !== 'ready';
    project.title = { null: 'Open a project folder first', untrusted: 'VS Code does not trust this folder yet' }[vscode.project] ?? 'Written to .vscode/settings.json in this folder';
    page.themeLine.textContent = vscode.theme ? `Your theme now: ${host.codeName}. The colors you choose go with this theme only.` : 'It is not clear which theme VS Code uses now. Choose one with "Preferences: Color Theme" first.';
    page.restore.hidden = !vscode.backup[scope];
    S.off(page.olds[0], !vscode.backup.user);
    page.olds[1].hidden = !vscode.backup.project;
    page.oldWords.textContent = vscode.backup.user || vscode.backup.project ? 'Takes out what Theme Studio changed in the settings of VS Code. Colors you changed yourself since then stay.' : 'Theme Studio has not changed any colors of VS Code. When it does, you can put your old ones back here.';
    S.off(page.reset, !Object.keys(saved.panels).length && !dirty.panels());
    S.off(page.resetLook, same(smidge.look, { base: 'classic', pattern: 'none', colors: {} }) && !dirty.look());
  }

  window.addEventListener('message', ({ data }) => {
    if (data?.type === 'studio-tab' && host && Object.hasOwn(TABS, data.tab)) return choose(data.tab, true);
    if (data?.type === 'studio-paste' && S.editor.is(data.list, data.id)) return S.editor.paste(data.color);
    if (data?.type === 'studio-themes') { ready = new Map(data.themes.map((t) => [t.id, t])); return; }
    if (data?.type !== 'studio-state') return;
    const first = !host;
    const focused = document.activeElement; // before anything is hidden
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
      now.base = ready.has(vscode.draft?.base) ? vscode.draft.base : null;
    } else {
      const all = done('back') || (done('use') && sent === state()); // unless you changed something while VS Code asked
      const code = done('restore') || (done('apply') && sent === state());
      if (was.panels || all || done('reset')) now.panels = saved.panels;
      if (was.look || all || done('resetLook')) now.look = saved.look;
      if (was.code || all || code) Object.assign(now, { code: vscode.applied[scope], base: null });
      if (done('back', 'restore', 'reset', 'resetLook')) now.from = null;
      if (now.base === vscode.theme) now.base = null;
      if (done('import')) opened(result.file);
      if (done('saveOwn', 'copyOwn', 'renameOwn')) {
        page.themes.stop();
        const { name } = data.own.find((t) => t.id === result.id);
        if (result.do !== 'copyOwn' || page.themes.seen()) now.from = { id: result.id, name };
      }
      if (done('removeOwn')) now.from = null;
    }
    if (scope === 'project' && vscode.project !== 'ready' && !dirty.code()) { scope = 'user'; Object.assign(now, { code: vscode.applied.user, base: null }); }
    readTheme();
    showHost();
    if (first) choose(data.tab ?? 'themes');
    else show(focused);
    if (first && (data.draft || smidge.draft || vscode.draft)) S.say('These are the colors from last time. They are not saved yet.');
    else if (result && !(result.do === 'save' && result.ok && (dirty.panels() || dirty.look()))) S.say(result.text, !result.ok && !result.cancelled); // unless you changed something meanwhile
  });
  // A theme from a file is only shown
  function opened(file) {
    const has = [file.panels && 'panel colors', file.vscode && Object.keys(file.vscode).length && plural(Object.keys(file.vscode).length, 'color') + ' of VS Code', file.base && `the theme ${ready.get(file.base).name} under them`, file.smidge && 'a look for Smidge'].filter(Boolean);
    const words = `From a file. In it: ${has.join(', ') || 'the original colors'}.${file.left ? ` ${plural(file.left, 'value')} could not be used and ${file.left === 1 ? 'was' : 'were'} left out.` : ''}`;
    lookAt(file, { name: file.name, file: words });
    choose('themes');
  }
  // The colors of code words belong to a theme, and only the ready ones are known here
  const words = () => ready.get(now.base ?? host.vscode.theme)?.code ?? null;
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
