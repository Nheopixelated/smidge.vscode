// Tests for the colors of VS Code itself (src/workbench.js). The first rule: nobody ever loses a setting.
// Settings are played by test/fake-vscode.js, which behaves like the real ones, also when something fails or VS Code closes halfway.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const { ROOT, part, fakeVscode } = require('./fake-vscode');

const W = part('workbench.js');
const go = W ? test : test.skip;
const COLORS = 'workbench.colorCustomizations', THEME = 'workbench.colorTheme';
const PICKED = ['workbench.preferredDarkColorTheme', 'workbench.preferredLightColorTheme', 'workbench.preferredHighContrastColorTheme', 'workbench.preferredHighContrastLightColorTheme'];
const MAY_WRITE = [COLORS, THEME, ...PICKED];
const copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const text = (x) => JSON.stringify(x);

// ---------- How the tests talk to the module. When its shape changes, change it here ----------
// The part that needs VS Code gets it passed in
function connect(world) {
  const make = [W.Workbench && ((...x) => new W.Workbench(...x)), W.connect, W.create, W.workbench].find((x) => typeof x === 'function');
  assert.ok(make, `src/workbench.js needs a way to get VS Code passed in, like new Workbench(vscode, context). It has: ${Object.keys(W)}`);
  return make(world.vscode, world.context);
}
// How many colors a plan would change. Every name that says it clearly is fine
function counts(plan) {
  const num = (...names) => { const x = names.map((n) => plan[n] ?? plan.counts?.[n]).find((v) => v !== undefined); return Array.isArray(x) ? x.length : typeof x === 'object' && x ? Object.keys(x).length : Number(x ?? NaN); };
  return [num('new', 'added', 'fresh', 'add'), num('replaced', 'replace', 'yours', 'theirs'), num('removed', 'remove', 'gone')];
}

// A small generator with a fixed start, so a failure can be repeated
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

// One VS Code. store and memory are the same objects again after a restart
function start(store = {}, more = {}) {
  const world = fakeVscode({ settings: store, ...more });
  const bench = connect(world);
  world.context.bench = bench;
  const all = {
    world, bench, store, memory: world.memory, workspace: world.workspace,
    plan: (colors, options) => bench.planApply({ colors, scope: 'user', ...options }),
    // The whole way, as the page will do it: plan, ask, apply
    async apply(colors, options = {}) {
      const { keepMine = false, ...rest } = options;
      const plan = await all.plan(colors, rest);
      if (!plan || plan.ok === false) return plan ?? { ok: false, text: '' };
      return bench.apply(plan, { keepMine });
    },
    restore: (scope = 'user') => bench.restore(scope),
    // VS Code closes and opens again. Unfinished work gets finished or taken back, if the module does that
    async restart(options) {
      const next = start(store, { memory: world.memory, workspace: world.workspace, project: world.project, storage: world.storage, kind: world.kind, ...options });
      await next.bench.resume?.();
      return next;
    }
  };
  return all;
}
const only = (world) => { for (const [section, key] of world.log.config) assert.ok(MAY_WRITE.includes(section ? `${section}.${key}` : key), `it wrote ${section}.${key}`); };
// Same words in the same order, so the file of the user looks the same too
const letterByLetter = (is, was, what = 'your settings changed') => { assert.deepEqual(is, was, what); assert.equal(text(is), text(was), what); };

// Somebody who already has a lot of own colors, and also some odd ones
const NIGHT = '[Night Owl]';
const MINE = () => ({
  'editor.fontSize': 13, 'files.exclude': { '**/dist': true },
  [THEME]: 'Night Owl',
  [COLORS]: {
    'editor.background': '#101010', foreground: 'red', 'titleBar.border': null, 'my.own.idea': '#123', number: 5, list: ['a', { b: 1 }], 'tab.border': 'default',
    '[Monokai]': { 'editor.background': '#272822', 'sideBar.background': '#111111' },
    [NIGHT]: { 'sideBar.background': '#222222', 'tab.activeBackground': 'default', odd: { a: [1] }, 'statusBar.background': '#FFF', 'not.a.color': '#abcdef' },
    '[Night Owl][Monokai]': { 'panel.background': '#333333' }, '[*Night*]': { 'panel.border': '#444444' }, '[Broken]': 'text', '[]': {}, '[Night Owl': { a: 1 }
  }
});
const NEW = { 'editor.background': '#0b0914', 'sideBar.background': '#151023', 'statusBar.background': '#a855f7', 'activityBar.background': '#0b0914' };

// ---------- The list of colors ----------
// What VS Code 1.151 says "must not be opaque" about, read from the program itself
const SEE_THROUGH = `chat.findMatchBackground chat.findMatchHighlightBackground chat.linesAddedForeground chat.linesRemovedForeground chat.requestBubbleBackground chat.requestBubbleHoverBackground chat.requestCodeBorder commandCenter.debuggingBackground
diffEditor.insertedLineBackground diffEditor.insertedTextBackground diffEditor.removedLineBackground diffEditor.removedTextBackground editor.findMatchHighlightBackground editor.findRangeHighlightBackground editor.findRangeHighlightBorder editor.foldBackground
editor.hoverHighlightBackground editor.inactiveSelectionBackground editor.rangeHighlightBackground editor.selectionHighlightBackground editor.symbolHighlightBackground editor.wordHighlightBackground editor.wordHighlightStrongBackground editor.wordHighlightTextBackground
editorError.background editorInfo.background editorWarning.background editorOverviewRuler.findMatchForeground editorOverviewRuler.rangeHighlightForeground editorOverviewRuler.selectionHighlightForeground editorOverviewRuler.wordHighlightForeground editorOverviewRuler.wordHighlightStrongForeground editorOverviewRuler.wordHighlightTextForeground
inlineEdit.modifiedBackground inlineEdit.modifiedChangedLineBackground inlineEdit.modifiedChangedTextBackground inlineEdit.originalBackground inlineEdit.originalChangedLineBackground inlineEdit.originalChangedTextBackground
merge.commonContentBackground merge.commonHeaderBackground merge.currentContentBackground merge.currentHeaderBackground merge.incomingContentBackground merge.incomingHeaderBackground
minimap.findMatchHighlight minimap.selectionHighlight minimap.selectionOccurrenceHighlight terminal.dropBackground terminal.findMatchBackground terminal.findMatchHighlightBackground`.split(/\s+/);

// The official list, made by the Theme Designer from the page of VS Code: { id: { seeThrough?, newer?, deprecated? } }
function official() {
  const file = JSON.parse(fs.readFileSync(path.join(ROOT, 'test', 'data', 'vscode-colors.json'), 'utf8'));
  const list = Array.isArray(file.colors) ? Object.fromEntries(file.colors.map((c) => [c.id ?? c, Object(c)])) : file.colors;
  return { file, list };
}

go('every color is a real one of VS Code, once, with a name and a group', () => {
  const { list, file } = official(), known = new Set(Object.keys(list));
  // The list itself has to be believable: long, with what we know for sure, and without inventions
  assert.ok(known.size > 600, `${known.size} is not the whole list`);
  for (const id of ['editor.background', 'terminal.ansiBrightBlack', 'statusBarItem.remoteBackground', 'gitDecoration.modifiedResourceForeground', 'focusBorder', 'chat.requestBorder']) assert.ok(known.has(id), id);
  assert.ok(!known.has('editor.backgroundColor') && [...known].every((id) => /^[a-zA-Z][\w.-]*$/.test(id)));
  assert.match(text({ ...file, colors: 0 }), /code\.visualstudio\.com/, 'the file has to say where the list comes from');

  const ids = W.COLORS.map((c) => c.id), groups = new Set(W.GROUPS.map((g) => g.id ?? g));
  assert.deepEqual(ids.filter((id) => !known.has(id)), [], 'VS Code does not know these');
  assert.deepEqual(ids.filter((id) => list[id]?.deprecated), [], 'VS Code asks people to use another one');
  assert.deepEqual(ids.filter((id) => list[id]?.newer), [], 'VS Code 1.100 does not know these yet');
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 120 && ids.length <= 220, `${ids.length} colors`);
  for (const c of W.COLORS) {
    assert.ok(typeof c.name === 'string' && c.name.trim() && c.name !== c.id, `${c.id} has no name for people`);
    assert.ok(groups.has(c.group), `${c.id}: group ${c.group}`);
    assert.ok(['no', 'may', 'must'].includes(c.alpha), `${c.id}: alpha ${c.alpha}`);
  }
  for (const g of groups) assert.ok(W.COLORS.some((c) => c.group === g), `${g} is empty`);
  const main = W.COLORS.filter((c) => c.main);
  assert.ok(main.length >= 8 && main.length <= 16, `${main.length} main colors`);
  const byId = new Map(W.COLORS.map((c) => [c.id, c]));
  for (const c of W.COLORS.filter((x) => x.follows)) {
    const seen = new Set();
    let at = c;
    while (at?.follows) { assert.ok(!seen.has(at.id), `${c.id} follows itself`); seen.add(at.id); at = byId.get(at.follows); }
    assert.ok(at?.main, `${c.id} should end at a main color`);
  }
});

go('everything the owner asked for by name can be changed', () => {
  const ids = new Set(W.COLORS.map((c) => c.id));
  const ansi = ['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'].flatMap((c) => [`terminal.ansi${c}`, `terminal.ansiBright${c}`]);
  const wanted = [...ansi, ...`editor.background editor.foreground editor.lineHighlightBackground editorLineNumber.activeForeground editorLineNumber.foreground editor.selectionBackground editor.inactiveSelectionBackground editorCursor.foreground editorWhitespace.foreground
    editorIndentGuide.background1 editorBracketMatch.background editorBracketMatch.border editor.findMatchBackground editor.findMatchHighlightBackground sideBar.background sideBar.foreground sideBarSectionHeader.background sideBarSectionHeader.foreground
    list.activeSelectionBackground list.activeSelectionForeground list.hoverBackground tree.indentGuidesStroke activityBar.background activityBar.foreground activityBar.inactiveForeground activityBar.activeBorder activityBarBadge.background activityBarBadge.foreground
    tab.activeBackground tab.inactiveBackground tab.activeForeground tab.inactiveForeground tab.activeModifiedBorder tab.border titleBar.activeBackground titleBar.activeForeground terminal.background terminal.foreground terminalCursor.foreground terminal.selectionBackground
    terminal.tab.activeBorder statusBar.background statusBar.foreground statusBar.debuggingBackground statusBarItem.remoteBackground statusBarItem.hoverBackground statusBar.border panel.background panel.border panelTitle.activeForeground panelTitle.activeBorder
    gitDecoration.modifiedResourceForeground gitDecoration.untrackedResourceForeground button.background input.background menu.background notifications.background`.trim().split(/\s+/)];
  assert.deepEqual(wanted.filter((id) => !ids.has(id)), []);
});

go('what VS Code wants see-through is see-through here', () => {
  const must = new Set(SEE_THROUGH), data = official().list;
  for (const c of W.COLORS) {
    if (must.has(c.id)) assert.equal(c.alpha, 'must', c.id);
    else if (c.alpha === 'must') assert.ok(data[c.id]?.seeThrough, `${c.id} may be solid`); // only the page says it
    if (data[c.id]?.seeThrough) assert.equal(c.alpha, 'must', c.id);
  }
});

// ---------- One color ----------
const OK = /^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/;
const strange = [undefined, null, 5, NaN, true, {}, [], ['#fff'], { toString: () => '#ffffff' }, '', ' ', '#', '#1', '#12', '#12345', '#1234567', '#123456789', '#ggg', 'red', 'transparent', 'default', 'rgb(1,2,3)', 'rgba(0,0,0,.5)', 'hsl(1 2% 3%)', 'var(--x)', 'url(https://evil.example/x)', '#fff;background:url(x)', '#ffffff}',
  '</style><script>alert(1)</script>', 'javascript:alert(1)', '#fff\u0000', '#ff\u202effff', '#ＦＦＦ', `#fff${' '.repeat(1e5)}`, '#'.repeat(1e6), '__proto__', 'constructor'];
go('only plain colors are colors', () => {
  for (const alpha of ['no', 'may', 'must']) {
    for (const x of strange) assert.equal(W.color(x, alpha), null, `${String(typeof x === 'object' ? text(x) : x).slice(0, 40)} with ${alpha}`);
  }
  for (const [x, wanted] of [['#abc', '#aabbcc'], ['#A855F7', '#a855f7'], [' #a855f7 ', '#a855f7']]) for (const alpha of ['no', 'may']) assert.equal(W.color(x, alpha), wanted);
  assert.equal(W.color('#a855f780', 'may'), '#a855f780');
  assert.equal(W.color('#ABC8', 'may'), '#aabbcc88');
  assert.equal(W.color('#a855f780', 'no'), null);
  assert.equal(W.color('#abc8', 'no'), null);
  assert.equal(W.color('#a855f7', undefined), '#a855f7');
});

go('a color that must stay see-through never comes out solid', () => {
  for (const x of ['#abc', '#aabbcc', '#abcf', '#aabbccff', '#AABBCCFF', '#aabbccfe', '#aabbcc80', '#abc4']) {
    const is = W.color(x, 'must');
    assert.match(is, /^#aabbcc[0-9a-f]{2}$/, x);
    assert.ok(parseInt(is.slice(7), 16) < 255, `${x} became ${is}`);
  }
  assert.equal(W.color('#aabbcc40', 'must'), '#aabbcc40', 'what is fine stays as it is');
  for (const c of W.COLORS.filter((x) => x.alpha === 'must')) assert.ok(parseInt((W.check({ [c.id]: '#123456' }) ?? {})[c.id]?.slice(7) || 'ff', 16) < 255, c.id);
});

// ---------- Many colors ----------
go('a list of colors keeps only what is known, and a broken one is refused', () => {
  assert.deepEqual(copy(W.check(NEW)), NEW);
  assert.deepEqual(copy(W.check({})), {});
  assert.deepEqual(copy(W.check({ 'editor.background': '#FFF', 'future.color': '#123456' })), { 'editor.background': '#ffffff' });
  for (const raw of [undefined, null, 5, 'x', [], [NEW], text(NEW), () => NEW, { 'future.color': '#123456' }, { 'editor.background': 'red' }, { ...NEW, 'editor.background': null }, { ...NEW, 'sideBar.background': { a: 1 } }, { '[Monokai]': NEW }]) assert.equal(W.check(raw), null, text(raw)?.slice(0, 60));
  assert.equal(W.check(Object.fromEntries([...Object.entries(NEW), ...Array.from({ length: 5000 }, (_, i) => [`x${i}`, '#fff'])])), null, 'far too many');
  assert.equal(W.check({ ...NEW, note: 'x'.repeat(5e6) }), null, 'far too long');
  const trap = { get 'editor.background'() { throw new Error('no'); } };
  assert.equal(W.check(trap), null);
  const round = { ...NEW };
  round.self = round;
  assert.doesNotThrow(() => W.check(round));
});

go('names like __proto__ get nowhere', () => {
  for (const name of ['__proto__', 'constructor', 'prototype', 'toString', 'hasOwnProperty', 'valueOf']) {
    const raw = JSON.parse(`{"editor.background":"#ffffff","${name}":{"editor.foreground":"#000000","evil":"yes"}}`);
    const out = W.check(raw);
    if (out) assert.deepEqual([Object.keys(out), out.evil, out['editor.foreground']], [['editor.background'], undefined, undefined]);
    assert.equal(W.check(JSON.parse(`{"${name}":"#ffffff"}`)), null, name);
  }
  assert.deepEqual(Object.keys(W.check(Object.create(NEW)) ?? {}), [], 'inherited colors do not count');
  assert.deepEqual([{}.evil, {}['editor.foreground']], [undefined, undefined]);
});

// ---------- Which theme is worn ----------
go('the theme is found the way VS Code does it', () => {
  const night = { 'workbench.preferredDarkColorTheme': 'D', 'workbench.preferredLightColorTheme': 'L', 'workbench.preferredHighContrastColorTheme': 'H', 'workbench.preferredHighContrastLightColorTheme': 'HL' };
  const auto = { ...night, [THEME]: 'Plain', 'window.autoDetectColorScheme': true };
  const cases = [
    ['never chosen', {}, 2, 'Dark Modern'], ['chosen', { user: { [THEME]: 'Night Owl' } }, 2, 'Night Owl'],
    ['another one for this project', { user: { [THEME]: 'Night Owl' }, project: { [THEME]: 'Monokai' } }, 2, 'Monokai'],
    ['follows the computer, dark', { user: auto }, 2, 'D'], ['follows the computer, light', { user: auto }, 1, 'L'],
    ['high contrast', { user: auto }, 3, 'H'], ['light high contrast', { user: auto }, 4, 'HL'],
    ['does not follow the computer', { user: { ...auto, 'window.autoDetectColorScheme': false } }, 1, 'Plain'],
    ['signs in the name', { user: { [THEME]: 'One Dark (Pro) + ü' } }, 2, 'One Dark (Pro) + ü']
  ];
  for (const [name, store, kind, wanted] of cases) {
    const { bench, world } = start(copy(store), { kind });
    assert.equal(world.settings.theme(), wanted, `the pretend VS Code is wrong about: ${name}`);
    const is = bench.activeTheme();
    assert.equal(is?.id ?? is?.name ?? is, wanted, name);
  }
});

go('without a clear theme nothing is guessed and nothing is written', async () => {
  for (const odd of ['', 5, null, {}, ['Monokai']]) {
    const s = start({ user: { [THEME]: odd } });
    assert.ok(!s.bench.activeTheme(), text(odd));
    const result = await s.apply(NEW);
    assert.equal(result.ok, false);
    assert.ok(result.text, 'it should say why');
    assert.deepEqual([s.world.log.written, s.store.user], [[], { [THEME]: odd }]);
  }
});

// ---------- Applying ----------
go('a plan tells what would change, and changes nothing', async () => {
  const s = start({ user: MINE() });
  const plan = await s.plan({ ...NEW, 'statusBar.background': '#ffffff' });
  const [fresh, replaced] = counts(plan);
  assert.equal(fresh, 2);
  assert.ok(replaced === 1 || replaced === 2, `${replaced}: one takes the place of an own one. The other is the same color, only written as #FFF`);
  assert.ok(!plan.themeChange && !plan.themeChanges);
  assert.deepEqual([s.world.log.written, s.world.log.kept, s.store.user], [[], [], MINE()]);
  await s.apply(NEW);
  assert.deepEqual(counts(await s.plan(NEW)), [0, 0, 0], 'nothing left to do');
  assert.deepEqual(counts(await s.plan({ 'editor.background': '#ffffff' })), [0, 0, 3], 'our own old color is not one of yours');
});

go('only our colors in the block of one theme change', async () => {
  const s = start({ user: MINE() });
  const result = await s.apply(NEW);
  assert.equal(result.ok, true, result.text);
  const wanted = MINE();
  Object.assign(wanted[COLORS][NIGHT], NEW);
  letterByLetter(s.store.user, wanted);
  only(s.world);
  assert.ok(s.world.log.written.length <= 1, 'one write is enough for the colors');
  assert.deepEqual(s.store.project, {});
});

go('and it goes back exactly as it was', async () => {
  const cases = { 'a lot of own colors': MINE(), nothing: {}, 'only a theme': { [THEME]: 'Night Owl' }, 'an empty setting': { [COLORS]: {} }, 'an empty block': { [THEME]: 'Night Owl', [COLORS]: { [NIGHT]: {} } }, 'only other blocks': { [THEME]: 'Night Owl', [COLORS]: { '[Monokai]': { 'editor.background': '#111111' } } } };
  for (const [name, user] of Object.entries(cases)) for (const theme of [undefined, 'Cursed Arcade']) for (const keepMine of [false, true]) {
    const s = start({ user: copy(user) });
    assert.equal((await s.apply(NEW, { keepMine, theme })).ok, true);
    assert.notDeepEqual(s.store.user, user);
    const next = await s.restart();
    assert.equal((await next.restore()).ok ?? true, true);
    assert.deepEqual(s.store.user, user, `${name}, theme ${theme}, keep mine ${keepMine}`);
  }
});

go('your own colors stay when you say so', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW, { keepMine: true });
  const wanted = MINE(); // the editor stays too: you chose that color for all your themes, and ours would hide it
  Object.assign(wanted[COLORS][NIGHT], { 'activityBar.background': NEW['activityBar.background'] });
  letterByLetter(s.store.user, wanted);
  await s.apply({ ...NEW, 'activityBar.background': '#ffffff' }, { keepMine: true });
  assert.equal(s.store.user[COLORS][NIGHT]['activityBar.background'], '#ffffff', 'a color of ours from last time is not one of yours');
  assert.equal(s.store.user[COLORS][NIGHT]['sideBar.background'], '#222222');
  await s.restore();
  letterByLetter(s.store.user, MINE());
});

go('applying again and again still goes back to the beginning', async () => {
  const s = start({ user: MINE() });
  const sets = [NEW, { ...NEW, 'editor.background': '#ffffff', 'panel.background': '#eeeeee' }, { 'sideBar.background': '#dddddd' }, NEW, NEW];
  let now = s;
  for (const colors of sets) {
    assert.equal((await now.apply(colors)).ok, true);
    const wanted = { ...MINE()[COLORS][NIGHT], ...colors };
    assert.deepEqual(s.store.user[COLORS][NIGHT], wanted, 'colors that are no longer chosen go away, and yours come back under them');
    now = await now.restart();
  }
  await now.restore();
  assert.deepEqual(s.store.user, MINE());
  const { length } = now.world.log.written;
  await now.restore();
  assert.equal(now.world.log.written.length, length, 'there is nothing left to put back');
});

go('taking away all colors is like putting the old ones back', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW);
  await s.apply({});
  assert.deepEqual(s.store.user, MINE());
});

go('what you change by hand stays, and is counted', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW);
  const block = s.store.user[COLORS][NIGHT];
  block['sideBar.background'] = '#777777'; // changed
  delete block['statusBar.background']; // thrown out
  block['panel.background'] = '#888888'; // new
  s.store.user[COLORS]['[Monokai]'].foreground = '#999999';
  s.store.user['editor.fontSize'] = 20;
  const wanted = copy(s.store.user);
  delete wanted[COLORS][NIGHT]['editor.background'];
  delete wanted[COLORS][NIGHT]['activityBar.background'];
  const result = await (await s.restart()).restore();
  assert.deepEqual(s.store.user, wanted);
  const kept = Array.isArray(result.kept) ? result.kept.length : result.kept;
  assert.equal(kept, 2, text(result));
});

go('a color you chose after our first one is yours too', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW);
  s.store.user[COLORS][NIGHT]['sideBar.background'] = '#777777'; // your newest own color
  assert.equal(counts(await s.plan(NEW))[1], 1, 'it takes the place of a color of yours, so it has to ask');
  await s.apply(NEW);
  await s.restore();
  assert.equal(s.store.user[COLORS][NIGHT]['sideBar.background'], '#777777');
});

go('blocks and settings that we made go away again, but not with something of yours in them', async () => {
  const s = start({ user: { [THEME]: 'Night Owl' } });
  await s.apply(NEW);
  assert.deepEqual(s.store.user[COLORS], { [NIGHT]: NEW });
  s.store.user[COLORS][NIGHT].foreground = '#123456';
  await s.restore();
  assert.deepEqual(s.store.user, { [THEME]: 'Night Owl', [COLORS]: { [NIGHT]: { foreground: '#123456' } } });
});

go('settings you change while the question is open are not overwritten', async () => {
  const s = start({ user: MINE() });
  const plan = await s.plan(NEW);
  s.store.user[COLORS].foreground = '#abcdef';
  s.store.user[COLORS][NIGHT]['panel.background'] = '#fedcba';
  s.store.user[COLORS]['[New one]'] = { a: '#000000' };
  const before = copy(s.store.user);
  const result = await s.bench.apply(plan, { keepMine: false });
  if (result.ok) Object.assign(before[COLORS][NIGHT], NEW); // saying "something changed, look again" is just as good
  assert.deepEqual(s.store.user, before);
  await s.restore();
  assert.equal(s.store.user[COLORS][NIGHT]['panel.background'], '#fedcba');
});

go('a color you change while the question is open is not lost without asking', async () => {
  for (const keepMine of [true, false]) {
    const s = start({ user: MINE() });
    const plan = await s.plan(NEW);
    s.store.user[COLORS][NIGHT]['activityBar.background'] = '#777777';
    await s.bench.apply(plan, { keepMine });
    assert.equal(s.store.user[COLORS][NIGHT]['activityBar.background'], '#777777', 'the question said nothing about this one');
  }
});

go('settings in a shape we do not expect are never thrown away', async () => {
  for (const odd of ['text', 5, null, [], ['#fff'], true]) for (const where of ['setting', 'block']) {
    const user = { [THEME]: 'Night Owl', [COLORS]: where === 'setting' ? odd : { foreground: '#111111', [NIGHT]: odd } };
    const s = start({ user: copy(user) });
    const result = await s.apply(NEW);
    if (result.ok === false) assert.ok(result.text && !s.world.log.written.length, `${where} ${text(odd)}`);
    await s.restore();
    assert.deepEqual(s.store.user, user, `${where} ${text(odd)}`);
  }
});

go('nasty colors never reach your settings', async () => {
  const s = start({ user: MINE() });
  for (const raw of [undefined, null, 'x', [], { 'editor.background': 'url(https://evil.example)' }, { 'editor.background': '</style><script>x</script>' }, { 'files.exclude': {} }, { '[Monokai]': { 'editor.background': '#ffffff' } }, JSON.parse('{"__proto__":{"editor.background":"#ffffff"}}')]) {
    const result = await s.apply(raw).catch((error) => assert.fail(`${text(raw)}: ${error}`));
    assert.equal(result.ok, false, text(raw));
    assert.ok(result.text);
  }
  await s.apply({ ...NEW, 'future.color': '#ffffff', evil: 'x' }).catch(() => {});
  assert.ok(!text(s.store.user).includes('future.color') && !text(s.store.user).includes('evil'));
  for (const theme of [5, {}, '', 'x'.repeat(5000), 'a]"}{', '__proto__\n', null]) {
    const before = copy(s.store.user);
    await s.apply(NEW, { theme }).catch(() => {});
    assert.equal(s.store.user[THEME], before[THEME], text(theme)?.slice(0, 40));
  }
  for (const scope of ['', 'all', '__proto__', 5, null, 'workspaceFolder']) {
    const before = copy(s.store);
    const result = await s.apply({ 'panel.background': '#010203' }, { scope }).catch(() => ({ ok: false }));
    assert.equal(result.ok, false, `scope ${scope}`);
    assert.deepEqual(s.store, before);
  }
  only(s.world);
});

go('a plan that somebody made up does nothing bad', async () => {
  const s = start({ user: MINE() });
  for (const plan of [undefined, null, {}, 5, [], { ok: true }, { colors: { 'files.exclude': 1 }, scope: 'user', theme: 'x' }, { scope: 'user', block: '__proto__', colors: { evil: 'x' } }]) {
    const result = await Promise.resolve().then(() => s.bench.apply(plan, {})).catch(() => ({ ok: false }));
    assert.ok(!result?.ok, text(plan));
  }
  // One that looks real, but wants to write somewhere else
  const real = await s.plan(NEW, { theme: 'Cursed Arcade' });
  for (const more of [{ themeKey: 'files.exclude' }, { themeKey: 'editor.fontSize', wanted: 99 }, { block: 'editor.background' }, { block: '[Monokai]' }, { scope: 'project' }]) {
    await Promise.resolve(s.bench.apply({ ...copy(real), ...more }, { keepMine: false })).catch(() => {});
    assert.deepEqual([s.store.user, s.store.project], [MINE(), {}], text(more));
  }
});

// ---------- The theme ----------
go('a theme changes only when asked, its colors stand in its own block, and yours comes back', async () => {
  const s = start({ user: MINE() });
  const plan = await s.plan(NEW, { theme: 'Cursed Arcade' });
  assert.ok(text(plan).includes('Cursed Arcade'), 'the plan has to say it');
  await s.apply(NEW, { theme: 'Cursed Arcade' });
  const wanted = MINE();
  wanted[THEME] = 'Cursed Arcade';
  wanted[COLORS]['[Cursed Arcade]'] = NEW;
  assert.deepEqual(s.store.user, wanted);
  assert.equal(s.world.settings.theme(), 'Cursed Arcade');
  await s.restore();
  assert.deepEqual(s.store.user, MINE());
});

go('a theme you chose yourself afterwards stays', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW, { theme: 'Cursed Arcade' });
  s.store.user[THEME] = 'Solarized Dark';
  await (await s.restart()).restore();
  assert.deepEqual(s.store.user, { ...MINE(), [THEME]: 'Solarized Dark' });
});

go('colors in the blocks of two themes all go back', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW);
  s.store.user[THEME] = 'Monokai'; // you changed the theme by hand
  await s.apply({ ...NEW, 'editor.background': '#ffffff' });
  assert.equal(s.store.user[COLORS]['[Monokai]']['editor.background'], '#ffffff');
  await s.apply(NEW, { theme: 'Cursed Arcade' });
  await s.restore();
  assert.deepEqual(s.store.user, { ...MINE(), [THEME]: 'Monokai' });
});

go('when VS Code follows the computer, a new theme really shows or it says why not', async () => {
  for (const kind of [1, 2]) {
    const user = { ...MINE(), 'window.autoDetectColorScheme': true, 'workbench.preferredDarkColorTheme': 'Night Owl', 'workbench.preferredLightColorTheme': 'Quiet Light' };
    const s = start({ user: copy(user) }, { kind });
    const result = await s.apply(NEW, { theme: 'Cursed Arcade' });
    if (result.ok) assert.equal(s.world.settings.theme(), 'Cursed Arcade', 'it says it worked, but VS Code still shows the old theme');
    else assert.ok(result.text);
    await s.restore();
    assert.deepEqual(s.store.user, user);
  }
});

// ---------- One project or all of them ----------
go('colors for one project never touch the others, and the other way round', async () => {
  const project = () => ({ 'editor.tabSize': 3, [COLORS]: { 'editor.background': '#050505', [NIGHT]: { 'panel.background': '#060606' } } });
  for (const [scope, other] of [['user', 'project'], ['project', 'user']]) {
    const s = start({ user: MINE(), project: project() });
    const before = copy(s.store);
    assert.equal((await s.apply(NEW, { scope })).ok, true);
    assert.deepEqual(s.store[other], before[other]);
    const wanted = before[scope];
    Object.assign(wanted[COLORS][NIGHT], NEW);
    assert.deepEqual(s.store[scope], wanted, 'nothing from the other place may slip in');
    await s.restore(other);
    assert.deepEqual(s.store[scope], wanted, 'only what was asked for goes back');
    await s.restore(scope);
    assert.deepEqual(s.store, { user: MINE(), project: project() });
  }
});

go('both at once go back in any order', async () => {
  for (const order of [['user', 'project'], ['project', 'user']]) {
    const s = start({ user: MINE() });
    await s.apply(NEW, { scope: 'user', theme: 'Cursed Arcade' });
    await s.apply({ 'editor.background': '#ffffff' }, { scope: 'project', theme: 'Monokai' });
    for (const scope of order) await (await s.restart()).restore(scope);
    assert.deepEqual(s.store, { user: MINE(), project: {} });
  }
});

go('the backup of a project stays with that project', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW, { scope: 'project' });
  const elsewhere = start({ user: s.store.user, project: { [COLORS]: { [NIGHT]: copy(NEW) } } }, { memory: s.memory });
  await elsewhere.bench.resume?.();
  await elsewhere.restore('project');
  assert.deepEqual(elsewhere.store.project, { [COLORS]: { [NIGHT]: NEW } }, 'another project may have the same colors on purpose');
  assert.deepEqual(s.store.user, MINE());
});

go('no folder or no trust: nothing is written for a project', async () => {
  for (const more of [{ roots: [] }, { trusted: false }]) {
    const s = start({ user: MINE() }, more);
    const result = await s.apply(NEW, { scope: 'project' });
    assert.equal(result.ok, false);
    assert.ok(result.text);
    assert.deepEqual([s.world.log.config, s.store.project, s.store.user], [[], {}, MINE()]);
    assert.equal((await s.apply(NEW)).ok, true, 'for all projects it still works');
  }
});

// ---------- When something goes wrong ----------
go('when VS Code can not write, nothing is half done, and it works later', async () => {
  for (const scope of ['user', 'project']) for (const wrong of [COLORS, THEME]) {
    const store = { user: MINE(), project: { [COLORS]: { 'tab.border': '#010101' } } };
    const s = start(copy(store));
    s.world.settings.fail = (key) => key === wrong;
    const result = await s.apply(NEW, { scope, theme: 'Cursed Arcade' });
    assert.equal(result.ok, false);
    assert.ok(result.text && !/undefined|\[object|Error:/.test(result.text), result.text);
    assert.deepEqual(s.store, store, `${scope}: ${wrong} failed, but something was left behind`);
    s.world.settings.fail = null;
    const next = await s.restart();
    assert.deepEqual(s.store, store, 'and it does not come back by itself');
    assert.equal((await next.apply(NEW, { scope, theme: 'Cursed Arcade' })).ok, true);
    await next.restore(scope);
    assert.deepEqual(s.store, store);
  }
});

go('when putting back fails, it can be tried again', async () => {
  for (const wrong of [COLORS, THEME]) {
    const s = start({ user: MINE() });
    await s.apply(NEW, { theme: 'Cursed Arcade' });
    s.world.settings.fail = (key) => key === wrong;
    const result = await Promise.resolve(s.restore()).catch((error) => assert.fail(`it crashed: ${error}`));
    assert.equal(result.ok, false);
    s.world.settings.fail = null;
    await (await s.restart()).restore();
    assert.deepEqual(s.store.user, MINE(), wrong);
  }
});

go('without a backup nothing is touched', async () => {
  const s = start({ user: MINE() });
  s.world.broken = true; // the memory of VS Code can't be written
  const result = await Promise.resolve(s.apply(NEW, { theme: 'Cursed Arcade' })).catch((error) => assert.fail(`it crashed: ${error}`));
  assert.equal(result.ok, false);
  assert.deepEqual([s.store.user, s.world.log.config], [MINE(), []]);
});

// ---------- The copy that people can read ----------
const folder = (s) => path.join(s.world.storage, 'backups');
const copies = (s) => (fs.existsSync(folder(s)) ? fs.readdirSync(folder(s)).sort() : []);
const read = (s, name) => fs.readFileSync(path.join(folder(s), name), 'utf8');

go('before the first change there is a copy that people can read, with your colors and nothing else', async () => {
  for (const scope of ['user', 'project']) {
    const s = start({ [scope]: { ...MINE(), 'my.server.password': 'purple-elephant' } });
    await s.plan(NEW, { theme: 'Cursed Arcade', scope });
    assert.deepEqual(copies(s), [], 'only asking changes nothing');
    assert.equal((await s.apply(NEW, { theme: 'Cursed Arcade', scope })).ok, true);
    const [name, ...more] = copies(s);
    assert.ok(name && !more.length, `${copies(s)}`);
    assert.match(name, /^(?!vscode-settings).*\.json$/, 'the files of the cozy setup have to look different');
    const said = read(s, name);
    assert.ok(said.split('\n').length > 5, 'everything in one line is hard to read');
    const all = [];
    (function look(x) { if (x && typeof x === 'object') { for (const [k, v] of Object.entries(x)) { all.push(k); look(v); } } else all.push(x); })(JSON.parse(said));
    for (const wanted of [COLORS, THEME, 'Night Owl', NIGHT, '#101010', '#222222', '#272822', 'my.own.idea']) assert.ok(all.includes(wanted), `${wanted} is not in it`);
    assert.ok(!/purple-elephant|password|files\.exclude/.test(said), 'other settings are nobody\'s business');
    assert.ok(!said.includes(NEW['editor.background']), 'it has to show how it was before');
    assert.deepEqual(fs.readdirSync(s.world.project), [], 'your project gets no files');
    await s.restore(scope);
    assert.deepEqual(copy(s.store[scope]), { ...MINE(), 'my.server.password': 'purple-elephant' });
  }
});

go('the copy is there and complete before any setting is different, whenever VS Code closes', async () => {
  let changed = 0;
  await cutOff(() => start({ user: MINE() }), (s) => s.apply(NEW, { theme: 'Cursed Arcade' }), async () => {}, (s) => {
    if (text(s.store.user) === text(MINE())) return;
    changed++;
    assert.equal(copies(s).length, 1, 'your settings changed without a copy');
    assert.ok(read(s, copies(s)[0]).includes('#101010') && JSON.parse(read(s, copies(s)[0])));
  });
  assert.ok(changed >= 2);
});

go('without a readable copy nothing is changed, and it works again later', async () => {
  const troubles = {
    'a file stands where the folder should be': [(s) => fs.writeFileSync(folder(s), 'mine'), (s) => { assert.equal(fs.readFileSync(folder(s), 'utf8'), 'mine'); fs.rmSync(folder(s)); }],
    'the disk is full': [(s) => { s.world.noDisk = true; }, (s) => { s.world.noDisk = false; }]
  };
  for (const [what, [breakIt, mend]] of Object.entries(troubles)) {
    const s = start({ user: MINE() });
    breakIt(s);
    const result = await Promise.resolve(s.apply(NEW, { theme: 'Cursed Arcade' })).catch((error) => assert.fail(`${what}: it crashed: ${error}`));
    assert.equal(result.ok, false, what);
    assert.ok(result.text && !/undefined|\[object|FileSystemError|EEXIST/.test(result.text), `${what}: ${result.text}`);
    letterByLetter(s.store.user, MINE(), what);
    assert.deepEqual(s.world.log.config, [], what);
    const later = await s.restart();
    letterByLetter(later.store.user, MINE(), `${what}, after a restart`);
    mend(s);
    assert.equal((await later.apply(NEW, { theme: 'Cursed Arcade' })).ok, true, what);
    assert.equal(copies(s).length, 1);
    await later.restore();
    assert.deepEqual(later.store.user, MINE(), what);
  }
});

go('only the newest 20 of its own copies stay, and no other file is ever touched', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW, {});
  const [first] = copies(s);
  const like = (n) => first.replace(/\d{6,}/, String(n)); // same kind of name with another time
  const other = [...Array.from({ length: 30 }, (_, i) => `vscode-settings-${(i % 2 ? 1000000000000 : 4102444800000) + i}.json`), 'notes.txt', `${first}.bak`, `my-${first}`, first.replace(/\d+/, 'mine'), first.replace(/\d+/, '')];
  for (const name of other) fs.writeFileSync(path.join(folder(s), name), name);
  fs.mkdirSync(path.join(folder(s), 'old'));
  fs.writeFileSync(path.join(folder(s), 'old', like(1000000000001)), 'x');
  const made = [first];
  for (let i = 0; i < 25; i++) {
    const before = new Set(copies(s));
    assert.equal((await s.apply({ ...NEW, 'editor.background': `#0000${String(10 + i)}` }, {})).ok, true);
    const fresh = copies(s).filter((x) => !before.has(x));
    assert.equal(fresh.length, 1, `change ${i} made ${fresh.length} copies`);
    made.push(fresh[0]);
  }
  assert.deepEqual(copies(s).filter((x) => made.includes(x)), made.slice(-20).sort());
  for (const name of other) assert.equal(read(s, name), name, `${name} is not from Theme Studio`);
  assert.equal(read(s, path.join('old', like(1000000000001))), 'x');

  // Applying the same again changes nothing, so it does not push an older copy out
  const now = copies(s);
  await s.apply({ ...NEW, 'editor.background': '#000034' }, {});
  assert.deepEqual(copies(s), now);

  // The clock of the computer was wrong for a while. The copy of right now is still not thrown away
  if (like(1) !== first) {
    const t = start({ user: MINE() });
    fs.mkdirSync(folder(t));
    for (let i = 0; i < 22; i++) fs.writeFileSync(path.join(folder(t), like(4102444800000 + i)), 'old');
    await t.apply(NEW, {});
    assert.equal(copies(t).filter((x) => read(t, x).includes('#101010')).length, 1);
    assert.equal(copies(t).length, 20);
  }
});

// Lets VS Code close at every single write, one after the other
async function cutOff(prepare, job, look, closed = () => {}) {
  for (let life = 0; ; life++) {
    const s = await prepare();
    s.world.life = life;
    let done = false;
    const work = Promise.resolve(job(s)).then(() => { done = true; });
    await Promise.race([work, new Promise((r) => setTimeout(r, 15))]);
    if (!done) for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
    closed(s); // how it is while VS Code is not running
    await look(await s.restart(), life);
    if (done) return life;
    assert.ok(life < 40, 'it writes without end');
  }
}

go('VS Code may close at any moment while applying', async () => {
  for (const resume of [true, false]) {
    const steps = await cutOff(() => start({ user: MINE() }), (s) => s.apply(NEW, { theme: 'Cursed Arcade' }), async (next, life) => {
      const block = next.store.user[COLORS]['[Cursed Arcade]'];
      if (resume) assert.equal(next.store.user[THEME] === 'Cursed Arcade', !!block, `closed at write ${life}: only half of it is there`);
      assert.deepEqual({ ...next.store.user[COLORS], '[Cursed Arcade]': 0 }, { ...MINE()[COLORS], '[Cursed Arcade]': 0 });
      const last = resume ? next : start(next.store, { memory: next.memory, workspace: next.workspace }); // also when nobody tidied up
      await last.restore();
      assert.deepEqual(next.store.user, MINE(), `closed at write ${life}`);
    });
    assert.ok(steps >= 3, 'the backup, the colors and the theme');
  }
});

go('or while applying a second time, or while putting back', async () => {
  const ready = async () => { const s = start({ user: MINE() }); await s.apply(NEW, { theme: 'Cursed Arcade' }); return s; };
  await cutOff(ready, (s) => s.apply({ 'editor.background': '#ffffff', 'panel.background': '#eeeeee' }, { theme: 'Monokai' }), async (next, life) => {
    await next.restore();
    assert.deepEqual(next.store.user, MINE(), `second time, closed at write ${life}`);
  });
  await cutOff(ready, (s) => s.restore(), async (next, life) => {
    await next.restore();
    assert.deepEqual(next.store.user, MINE(), `putting back, closed at write ${life}`);
  });
});

go('a color you change after such a stop is still yours', async () => {
  await cutOff(() => start({ user: MINE() }), (s) => s.apply(NEW), async (next, life) => {
    next.store.user[COLORS][NIGHT]['sideBar.background'] = '#777777';
    const last = await next.restart();
    await last.restore();
    const wanted = MINE();
    wanted[COLORS][NIGHT]['sideBar.background'] = '#777777';
    assert.deepEqual(next.store.user, wanted, `closed at write ${life}`);
  });
});

go('a theme or color you choose after such a stop stays', async () => {
  // Here nothing gets tidied up in between, so your choice comes before the module can finish its work
  for (let life = 0; life < 6; life++) {
    const s = start({ user: MINE() });
    s.world.life = life;
    s.apply(NEW, { theme: 'Cursed Arcade' });
    await new Promise((r) => setTimeout(r, 15));
    s.store.user[THEME] = 'Solarized Dark';
    (s.store.user[COLORS]['[Cursed Arcade]'] ??= {})['sideBar.background'] = '#777777';
    const next = await s.restart();
    assert.equal(s.store.user[THEME], 'Solarized Dark', `closed at write ${life}`);
    assert.equal(s.store.user[COLORS]['[Cursed Arcade]']['sideBar.background'], '#777777', `closed at write ${life}`);
    await next.restore();
    const wanted = MINE();
    wanted[THEME] = 'Solarized Dark';
    wanted[COLORS]['[Cursed Arcade]'] = { 'sideBar.background': '#777777' };
    assert.deepEqual(s.store.user, wanted, `closed at write ${life}`);
  }
});

go('a damaged backup does no harm', async () => {
  const s = start({ user: MINE() });
  await s.apply(NEW, { theme: 'Cursed Arcade' });
  const after = copy(s.store.user), kept = copy(s.memory);
  assert.ok(Object.keys(kept).length, 'there is a backup');
  for (const key of Object.keys(kept)) for (const bad of ['text', 5, null, [], {}, [null], { colors: 5 }, { theme: { evil: 1 } }, JSON.parse('{"__proto__":{"a":1},"blocks":[1],"old":null,"entries":"x"}'), Object.fromEntries(Object.keys(Object(kept[key])).map((k) => [k, 5])), Object.fromEntries(Object.keys(Object(kept[key])).map((k) => [k, { constructor: 'x', '[Cursed Arcade]': 7 }]))]) {
    const next = start({ user: copy(after) }, { memory: { ...copy(kept), [key]: copy(bad) } });
    await Promise.resolve(next.bench.resume?.()).catch((error) => assert.fail(`resume crashed on ${text(bad)}: ${error}`));
    await Promise.resolve(next.restore()).catch((error) => assert.fail(`restore crashed on ${text(bad)}: ${error}`));
    assert.deepEqual({ ...next.store.user[COLORS], '[Cursed Arcade]': 0 }, { ...after[COLORS], '[Cursed Arcade]': 0 }, text(bad));
    assert.equal(typeof next.store.user[THEME], 'string', text(bad));
    only(next.world);
    // And you are not locked out for ever
    const again = await Promise.resolve(next.apply(NEW)).catch((error) => assert.fail(`apply crashed on ${text(bad)}: ${error}`));
    assert.equal(again.ok, true, `${text(bad)}: ${again.text}`);
  }
});

go('two clicks at nearly the same time do not mix', async () => {
  // The second one starts a little later each time, and writing takes a different time each time, like on a real computer
  const wait = async (n) => { for (let i = 0; i < n; i++) await null; };
  const second = [(s) => s.apply({ 'editor.background': '#ffffff', 'panel.background': '#eeeeee' }), (s) => s.apply(NEW, { theme: 'Cursed Arcade' }), (s) => s.restore()];
  for (const job of second) for (let later = 0; later < 40; later++) {
    const s = start({ user: MINE() }), roll = dice(later + 1);
    s.world.delay = () => wait(Math.floor(roll() * 12));
    const first = s.apply({ ...NEW, 'tab.border': '#dddddd' });
    await wait(later);
    await Promise.all([first, job(s)]);
    await s.restore();
    assert.deepEqual(s.store.user, MINE(), `${second.indexOf(job)}, ${later} steps later`);
  }
});

// ---------- Together with "Set up my cozy workspace" ----------
// src/setup.js also sets and restores the theme. Every order has to end with the theme you had in the beginning
function cozy(s) {
  const load = Module._load;
  const file = path.join(ROOT, 'src', 'setup.js');
  delete require.cache[file];
  Module._load = (name, ...rest) => (name === 'vscode' ? s.world.vscode : load(name, ...rest));
  try { return require(file); } finally { Module._load = load; delete require.cache[file]; }
}
const JOBS = {
  setup: async (s) => { const c = cozy(s); const { free, chosen } = c.plan(); await c.apply(s.world.context, [...free, ...chosen]); },
  unsetup: async (s) => { await cozy(s).restore(s.world.context); },
  apply: (s) => s.apply(NEW, { theme: 'Monokai' }),
  colors: (s) => s.apply(NEW),
  restore: (s) => s.restore()
};
// Every order in which each job comes after the one it needs
function orders(list, needs, done = []) {
  if (!list.length) return [done];
  return list.flatMap((x) => (needs[x] && !done.includes(needs[x]) ? [] : orders(list.filter((y) => y !== x), needs, [...done, x])));
}
for (const first of ['apply', 'colors']) {
  go(`the cozy setup and ${first === 'apply' ? 'a new theme' : 'new colors'} in every order`, async () => {
    const all = orders(['setup', 'unsetup', first, 'restore'], { unsetup: 'setup', restore: first });
    assert.equal(all.length, 6);
    const lost = [];
    for (const user of [MINE(), { 'editor.fontSize': 13 }]) for (const order of all) for (const again of [false, true]) {
      let s = start({ user: copy(user) });
      for (const job of order) { await JOBS[job](s); if (again) s = await s.restart(); }
      if (text(s.store.user) !== text(user)) try { assert.deepEqual(s.store.user, user); } catch { lost.push(`${order.join(' > ')}: theme ${user[THEME]} became ${s.store.user[THEME]}, ${Object.keys(s.store.user).length} settings instead of ${Object.keys(user).length}`); }
    }
    assert.deepEqual([...new Set(lost)], []);
  });
}

// ---------- Many random days ----------
go('300 random days: at the end only your own changes are left', async () => {
  const IDS = ['editor.background', 'sideBar.background', 'statusBar.background', 'panel.background', 'tab.border'];
  for (let day = 0; day < 300; day++) {
    const roll = dice(day + 1), pick = (list) => list[Math.floor(roll() * list.length)];
    const user = roll() < 0.5 ? MINE() : { [THEME]: 'Night Owl' };
    let s = start({ user: copy(user) });
    const mine = copy(user), history = []; // mine: what would be there without us
    let n = 0;
    const set = (store, block, id, value) => { const all = (store[COLORS] ??= {}); const b = (all[block] ??= {}); if (value === undefined) delete b[id]; else b[id] = value; };
    for (let step = 0; step < 8; step++) {
      const what = pick(['apply', 'apply', 'hand', 'hand', 'throw out', 'restart', 'other', 'restore']);
      const fresh = () => `#${(0x100000 + day * 64 + ++n).toString(16)}`; // never the same color twice, so it is clear who wrote it
      if (what === 'apply') { const colors = Object.fromEntries(IDS.filter(() => roll() < 0.6).map((id) => [id, fresh()])); const keepMine = roll() < 0.5; history.push([what, colors, keepMine]); await s.apply(colors, { keepMine }); }
      if (what === 'hand') { const id = pick(IDS), value = fresh(); history.push([what, id, value]); set(s.store.user, NIGHT, id, value); set(mine, NIGHT, id, value); }
      if (what === 'throw out') { const id = pick(IDS); history.push([what, id]); if (s.store.user[COLORS]?.[NIGHT]?.[id] !== undefined) { set(s.store.user, NIGHT, id); set(mine, NIGHT, id); } }
      if (what === 'other') { const value = fresh(); history.push([what, value]); set(s.store.user, '[Monokai]', 'foreground', value); set(mine, '[Monokai]', 'foreground', value); }
      if (what === 'restart') { history.push([what]); s = await s.restart(); }
      if (what === 'restore') { history.push([what]); await s.restore(); }
    }
    await s.restore();
    // An empty block says nothing, so it may be there or not
    const plain = (x) => { const y = copy(x); for (const [k, v] of Object.entries(y[COLORS] ?? {})) if (v && typeof v === 'object' && !Object.keys(v).length) delete y[COLORS][k]; if (y[COLORS] && !Object.keys(y[COLORS]).length) delete y[COLORS]; return y; };
    assert.deepEqual(plain(s.store.user), plain(mine), `day ${day}: ${text(history)}`);
  }
});

go('the module itself does not load VS Code, files, programs or the network', () => {
  const code = fs.readFileSync(path.join(ROOT, 'src', 'workbench.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual([...code.matchAll(/require\(\s*['"`]([^'"`]+)['"`]\s*\)/g)].map((m) => m[1]).filter((x) => !x.startsWith('./') && !/^(node:)?crypto$/.test(x)), []);
  assert.doesNotMatch(code, /\bfetch\s*\(|\beval\s*\(|new Function\b|import\s*\(/);
});
