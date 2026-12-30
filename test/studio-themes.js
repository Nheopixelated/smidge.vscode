// Tests for whole themes in Theme Studio and on the dashboard: putting one on, going back, your own list, and theme files.
// The rules: one question before anything happens, everything or nothing, only the few settings and keys that are named here,
// and nobody loses a color. The themes themselves have their tests in themes.js, the sums for VS Code in studio.js.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT, checkPage, temp } = require('./fake-vscode');
const { STUDIO, atLevel, moment, nothing, studio } = require('./fakes/studio');
const P = require(path.join(ROOT, 'src', 'palette'));
const W = require(path.join(ROOT, 'src', 'workbench'));
const L = require(path.join(ROOT, 'src', 'smidge-look'));
const T = require(path.join(ROOT, 'src', 'themes'));
const S = require(path.join(ROOT, 'media', 'shades'));

const ready = /themeBack/.test(fs.readFileSync(path.join(ROOT, 'src', 'studio.js'), 'utf8'));
if (!ready) test('src/studio.js can put on a whole theme', () => assert.fail('useTheme() and themeBack() are not there'));
const go = ready ? test : test.skip;
const page = (title, options, run) => go(title, () => studio(options(), run));
const text = (x) => JSON.stringify(x);
const copy = (x) => (x === undefined ? undefined : JSON.parse(text(x)));

const COLORS = 'workbench.colorCustomizations', THEME = 'workbench.colorTheme', DARK = 'workbench.preferredDarkColorTheme', AUTO = 'window.autoDetectColorScheme';
const SETTINGS = [COLORS, THEME, DARK, 'workbench.preferredLightColorTheme', 'workbench.preferredHighContrastColorTheme', 'workbench.preferredHighContrastLightColorTheme'];
const KEYS = ['palette', 'smidgeLook', 'themeBefore', 'ownThemes', 'vscodeChoices', 'vscodeColors'];
const EMBER = T.theme('smidge-ember'), FOREST = T.theme('smidge-forest'), LIGHT = T.theme('smidge-minimal-light');
const gold = 'dashboard.gold', bg = 'editor.background', NIGHT = '[Night Owl]';
const galaxy = L.LOOKS.find((x) => x.level === 8);
// Somebody with settings, colors and a Smidge of his own
const MINE = (more) => ({ 'editor.fontSize': 13, [THEME]: 'Night Owl', [COLORS]: { 'my.own.idea': '#123', '[Monokai]': { [bg]: '#272822' }, [NIGHT]: { 'sideBar.background': '#222222' }, '[smidge-ember]': { 'tab.border': '#010203' } }, ...more });
const WORN = () => ({ palette: { [gold]: '#abcdef' }, smidgeLook: { base: 'ocean', pattern: 'none', colors: { body: '#123456' } } });
// VS Code only knows the themes that add-ons tell it about
const THEMES_OF = { packageJSON: { contributes: { themes: [{ label: 'Night Owl', uiTheme: 'vs-dark' }, { label: 'Monokai', uiTheme: 'vs-dark' }, { id: 'Dark Modern', label: '%darkModern%', uiTheme: 'vs-dark' }, { id: 'Light Modern', label: 'Light Modern', uiTheme: 'vs' }, { id: 'Default High Contrast', label: 'Dark High Contrast', uiTheme: 'hc-black' }, { id: 'Default High Contrast Light', label: 'Light High Contrast', uiTheme: 'hc-light' }] } } };
const extensions = { 'cursed-arcade.cursed-arcade': { id: 'cursed-arcade.cursed-arcade', packageJSON: JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) }, 'vscode.themes': THEMES_OF };
const me = ({ user, ...more } = {}) => ({ extensions, settings: { user: MINE(user) }, memory: WORN(), ...more });
const own = (more) => ({ name: 'Mine', base: EMBER.id, panels: { [gold]: '#fedcba' }, vscode: { [bg]: '#101010' }, smidge: { base: 'forest', pattern: 'stars', colors: {} }, ...more });
const stored = (more, id = 'own-aaaa1111') => ({ id, ...own(more) });

const wearsIt = (s, theme, what = theme.name) => {
  assert.deepEqual(P.resolve(s.memory.palette), P.resolve(theme.panels), `${what}: the panels`);
  assert.deepEqual(L.resolveLook(s.memory.smidgeLook), L.resolveLook(theme.look ?? theme.smidge), `${what}: Smidge`);
};
const paper = (s) => text([P.resolve(s.memory.palette), L.resolveLook(s.memory.smidgeLook)]); // what the panels and Smidge show
const everywhere = (q) => q.buttons.find((b) => /everywhere/.test(b)), onlyPanels = (q) => q.buttons.find((b) => /^Only/.test(b));
const use = (s, theme, answer = everywhere, scope = 'user') => s.ask('use', typeof theme === 'string' ? { id: theme, scope } : { made: theme, scope }, answer);
const last = (s) => s.questions.at(-1);
const plain = (s) => assert.doesNotMatch(text(s.questions.map((q) => [q.message, q.options, q.buttons])), /undefined|null|NaN|\[object|%/, 'a question says something odd');

// ---------- What the page and the dashboard hear ----------
page('the ready themes come first, once, and only with colors', () => me(), async (s) => {
  const heard = s.panel.webview.heard, list = heard.filter((m) => m.type === 'studio-themes');
  assert.equal(list.length, 1);
  assert.ok(heard.indexOf(list[0]) < heard.findIndex((m) => m.type === 'studio-state'), 'the state talks about themes the page does not know yet');
  assert.deepEqual(list[0].themes.map(({ id, name, about, dark }) => [id, name, about, dark]), T.THEMES.map(({ id, name, about, dark }) => [id, name, about, dark]));
  const known = new Set(W.COLORS.map((c) => c.id));
  for (const t of list[0].themes) {
    assert.deepEqual(Object.keys(t.vscode).filter((id) => !known.has(id)), [], t.name);
    assert.deepEqual(P.resolve(t.panels), P.resolve(T.theme(t.id).panels));
    assert.deepEqual(t.worn, copy(L.wornLook(T.theme(t.id).look)));
    for (const x of Object.values(t.picture).flat()) assert.match(x, /^#[0-9a-f]{6}$/, `${t.name}: ${x}`);
  }
  assert.equal(new Set(list[0].themes.map((t) => text(t.picture))).size, 9, 'two cards look the same');
  checkPage(s.panel.webview.html);
  assert.deepEqual([s.state.own, s.state.on, s.state.back, s.state.codeName], [[], null, null, 'Night Owl']);
  assert.deepEqual([s.log.asked, s.log.config], [[], []]);
});

page('the dashboard gets small cards, right before the message it had already', () => me({ memory: { ...WORN(), ownThemes: [stored()] } }), async (s, world) => {
  const friend = await world.side('mascot');
  await s.click('nothing');
  const { themes, own: mine, on, back, vscode, wears } = s.gallery;
  assert.deepEqual(themes.map((t) => [t.id, t.name, t.about]), T.THEMES.map((t) => [t.id, t.name, t.about]));
  assert.deepEqual([mine.map((t) => [t.id, t.name]), on, back, vscode], [[['own-aaaa1111', 'Mine']], null, null, 'Night Owl']);
  assert.ok(wears.panels.name && wears.panels.strip.length === 5 && wears.look.name && wears.look.look.colors.body === '#123456', text(wears));
  const order = s.board.heard.filter((m) => ['gallery', 'themes'].includes(m.type)).map((m) => m.type);
  assert.deepEqual(order.slice(0, 2), ['gallery', 'themes']);
  assert.ok(!friend.heard.some((m) => m.type === 'gallery'));
  assert.doesNotMatch(text(s.gallery), /my\.own\.idea|fontSize/);
});

go('a theme name of VS Code is shown the way people know it', async () => {
  for (const [id, name] of [['smidge-ember', 'Ember'], ['Cursed Arcade', 'smidge.vscode'], ['Light Modern', 'Light Modern'], ['Dark Modern', 'Dark Modern'], ['Never Heard Of It', 'Never Heard Of It']]) await studio(me({ user: { [THEME]: id } }), (s) => assert.equal(s.state.codeName, name));
});

// ---------- Use a theme ----------
go('every ready theme can be used everywhere: one question, then the panels, Smidge and VS Code', async () => {
  for (const theme of T.THEMES) await studio(me(), async (s) => {
    const photo = s.photo();
    let during;
    const result = await use(s, theme.id, (q) => { during = s.photo(); return everywhere(q); });
    assert.equal(during, photo, 'something was written before the answer');
    assert.deepEqual([s.log.asked.length, s.questions.length], [1, 1]);
    const { message, options, buttons } = last(s);
    assert.deepEqual([message, buttons], [`Use "${theme.name}"?`, ['Use it everywhere', 'Only the panels and Smidge']]);
    for (const word of ['Night Owl', theme.name, THEME, 'your own VS Code settings', 'for all projects', 'backed up', 'go back']) assert.ok(options.detail.includes(word), `${word} is not in: ${options.detail}`);
    assert.doesNotMatch(options.detail, /\bGit\b|follows the light|high contrast|opens at level/);
    plain(s);
    assert.deepEqual([result.do, result.ok], ['use', true], text(result));
    wearsIt(s, theme);
    assert.equal(text(s.settings.user), text(MINE({ [THEME]: theme.id })), 'more than the theme has changed');
    assert.deepEqual(s.settings.project, {});
    assert.deepEqual(s.state.on, { id: theme.id, name: theme.name, code: true });
    assert.deepEqual([s.state.vscode.backup.user, s.state.vscode.applied.user, s.state.codeName], [true, {}, theme.name]);
    assert.ok(s.state.back?.name.includes('Night Owl'), text(s.state.back));
  });
});

page('Cancel writes nothing at all, whatever way the question is closed', () => me(), async (s) => {
  for (const answer of [undefined, null, '', 'Cancel', 'use it everywhere', 'Use it', 'Use it in VS Code', 0, { title: 'Use it everywhere' }]) {
    await nothing(s, () => use(s, EMBER.id, () => answer), `answer ${text(answer)}`);
    assert.deepEqual([s.result.ok, s.result.cancelled], [false, true]);
  }
  assert.deepEqual([s.state.on, s.state.back], [null, null]);
});

page('only the panels and Smidge: VS Code is not touched, and the way back needs no question', () => me(), async (s) => {
  const result = await use(s, EMBER.id, onlyPanels);
  assert.ok(result.ok, text(result));
  wearsIt(s, EMBER);
  assert.deepEqual([text(s.settings.user), s.log.config, s.memory.vscodeColors, s.memory.vscodeChoices], [text(MINE()), [], undefined, undefined]);
  assert.deepEqual(s.state.on, { id: EMBER.id, name: 'Ember', code: false });
  const back = await s.ask('back');
  assert.ok(back.ok, text(back));
  assert.equal(s.questions.length, 1);
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook], [WORN().palette, WORN().smidgeLook]);
  assert.deepEqual([s.state.back, s.state.on, s.log.config], [null, null, []]);
});

page('the buttons only offer what can happen', () => me({ trusted: false, memory: { ...WORN(), ownThemes: [stored({ panels: undefined, smidge: undefined }, 'own-code0000'), stored({ base: undefined, vscode: undefined }, 'own-paper000')] } }), async (s) => {
  await use(s, 'own-code0000', () => undefined);
  assert.deepEqual(last(s).buttons, ['Use it in VS Code']);
  await use(s, 'own-paper000', () => undefined);
  assert.deepEqual(last(s).buttons, ['Use it']);
  assert.doesNotMatch(last(s).options.detail, /Night Owl|workbench\./, 'VS Code has nothing to do with this one');
  // A folder that is not trusted, and a place that says so
  await use(s, EMBER.id, () => undefined, 'project');
  assert.deepEqual(last(s).buttons, ['Only the panels and Smidge']);
  assert.match(last(s).options.detail, /trust/);
  const count = s.questions.length;
  await nothing(s, () => use(s, 'own-code0000', (q) => q.buttons[0], 'project'), 'there is nothing left to use');
  assert.ok(s.questions.length === count && !s.result.ok && /trust/.test(s.result.text), text(s.result));
  await use(s, EMBER.id, (q) => q.buttons[0], 'project');
  assert.ok(s.result.ok);
  wearsIt(s, EMBER);
  assert.deepEqual([text(s.settings.user), s.log.config], [text(MINE()), []]);
  // Everything is on already
  await use(s, EMBER.id);
  assert.deepEqual(s.state.on, { id: EMBER.id, name: 'Ember', code: true });
  const [asked, settings] = [s.questions.length, text(s.settings)];
  assert.ok((await use(s, EMBER.id)).ok);
  assert.deepEqual([s.questions.length, text(s.settings)], [asked, settings]);
  // VS Code has it, the panels don't
  await s.say('save', { colors: { [gold]: '#111111' } });
  await use(s, EMBER.id, (q) => q.buttons[0]);
  assert.deepEqual([last(s).buttons, text(s.settings)], [['Use it'], settings]);
  wearsIt(s, EMBER);
  plain(s);
});

page('a theme of your own brings its colors for VS Code, and what you set yourself wins', () => me({ memory: { ...WORN(), ownThemes: [stored({ vscode: { [bg]: '#101010', 'editor.foreground': '#eeeeee', 'tab.border': '#444444' } })] } }), async (s) => {
  const chosen = { [bg]: '#101010', 'editor.foreground': '#eeeeee', 'tab.border': '#444444' }, along = S.follow(chosen, W.COLORS);
  const result = await use(s, 'own-aaaa1111');
  assert.ok(result.ok, text(result));
  const { detail } = last(s).options;
  assert.match(detail, new RegExp(`\\b${Object.keys(chosen).length + Object.keys(along).length - 1} colors\\b`));
  assert.match(detail, /3 chosen/);
  assert.match(detail, /set 1 color yourself/);
  assert.ok(detail.includes(COLORS) && /comments/.test(detail));
  assert.equal(s.settings.user[THEME], EMBER.id);
  const { '[smidge-ember]': block, ...rest } = s.settings.user[COLORS], { '[smidge-ember]': was, ...others } = MINE()[COLORS];
  assert.deepEqual(rest, others);
  assert.deepEqual(copy(new Map(Object.entries(block)).size), Object.keys({ ...chosen, ...along }).length);
  assert.deepEqual(block, { ...chosen, ...along, ...was }, 'his own color has to stay');
  assert.deepEqual(s.memory.vscodeChoices, { [EMBER.id]: chosen });
  wearsIt(s, stored());
  assert.deepEqual(s.state.on, { id: 'own-aaaa1111', name: 'Mine', code: true });
  plain(s);
  // A ready one afterwards takes them out again, and says so
  assert.ok((await use(s, EMBER.id)).ok);
  assert.match(last(s).options.detail, /taken out/);
  assert.equal(text(s.settings.user[COLORS]), text(MINE()[COLORS]));
  assert.equal(s.state.on.id, EMBER.id);
});

go('without a base the colors go to the theme of now, and without colors VS Code is left alone', async () => {
  await studio(me({ memory: { ...WORN(), ownThemes: [stored({ base: undefined })] } }), async (s) => {
    assert.ok((await use(s, 'own-aaaa1111')).ok);
    assert.equal(s.settings.user[THEME], 'Night Owl');
    assert.equal(s.settings.user[COLORS][NIGHT][bg], '#101010');
    assert.equal(s.settings.user[COLORS][NIGHT]['sideBar.background'], '#222222');
    assert.ok(last(s).options.detail.includes('Night Owl'));
  });
  await studio(me(), async (s) => {
    for (const made of [{ panels: { [gold]: '#111111' } }, { smidge: { base: 'ember', pattern: 'none', colors: {} } }]) {
      assert.ok((await use(s, made, (q) => q.buttons[0])).ok);
      assert.deepEqual([last(s).buttons, s.log.config], [['Use it'], []]);
    }
    assert.deepEqual([s.memory.palette, s.memory.smidgeLook.base], [{ [gold]: '#111111' }, 'ember'], 'a part that is not there stays as it is');
  });
});

go('when one part fails, the others go back and it says which one', async () => {
  const look = { base: 'cyber', pattern: 'none', colors: {} };
  const ways = [
    ['how it was', /how it is now/i, (w) => { w.refuse = (k) => k === 'themeBefore'; }], ['the panels', /panels/i, (w) => { w.refuse = (k) => k === 'palette'; }], ['Smidge', /Smidge/, (w) => { w.refuse = (k) => k === 'smidgeLook'; }],
    ['your choices', /VS Code itself/, (w) => { w.refuse = (k) => k === 'vscodeChoices'; }], ['the backup', /VS Code itself/, (w) => { w.refuse = (k) => k === 'vscodeColors'; }], ['the readable copy', /VS Code itself/, (w) => { w.noDisk = true; }],
    ['all settings', /VS Code itself/, (w) => { w.settings.fail = () => 'no'; }], ['the theme', /VS Code itself/, (w) => { w.settings.fail = (key) => key === THEME; }], ['the colors', /VS Code itself/, (w) => { w.settings.fail = (key) => key === COLORS; }]
  ];
  for (const [what, says, breakIt] of ways) await studio(me({ memory: { ...WORN(), ownThemes: [stored()] } }), async (s, world) => {
    await s.say('draft', { colors: { [gold]: '#00ff00' }, look, vscode: { scope: 'user', colors: { [bg]: '#00ff00' } } });
    const [memory, settings] = [copy(world.memory), text(s.settings)];
    breakIt(world);
    const result = await use(s, 'own-aaaa1111');
    world.refuse = world.settings.fail = null;
    world.noDisk = false;
    assert.ok(!result.ok && !result.cancelled, what);
    assert.match(result.text, says, what);
    assert.doesNotMatch(result.text, /may still/, `${what}: everything is back, but it says something else`);
    assert.equal(text(s.settings), settings, `${what}: the settings`);
    assert.deepEqual(copy(world.memory), memory, `${what}: something is half done`);
    assert.deepEqual([s.state.draft, s.state.smidge.draft, s.state.vscode.draft], [{ [gold]: '#00ff00' }, look, { scope: 'user', colors: { [bg]: '#00ff00' } }], `${what}: what you had not saved yet is gone`);
    assert.deepEqual([s.state.on, s.state.back], [null, null]);
    assert.ok((await use(s, 'own-aaaa1111')).ok, `${what}: it does not work a second time`);
    wearsIt(s, stored(), what);
    assert.equal(s.settings.user[THEME], EMBER.id);
  });
});

go('when the memory breaks at any moment, and also while everything goes back, your own colors are never gone', async () => {
  const lost = [];
  for (const [how, bad] of [['only write', (i, n) => i === n], ['every write from', (i, n) => i >= n], ['two writes from', (i, n) => i === n || i === n + 1]]) for (const code of [true, false]) for (let n = 0; n < 14; n++) await studio(me({ memory: { ...WORN(), ownThemes: [stored()] } }), async (s, world) => {
    let i = 0;
    world.refuse = (key) => KEYS.includes(key) && bad(i++, n);
    if (!code) world.settings.fail = () => 'no'; // VS Code says no as well, so there is more to take back
    const result = await use(s, 'own-aaaa1111'), what = `${how} ${n}${code ? '' : ', and no settings'}`;
    world.refuse = world.settings.fail = null;
    const asBefore = paper(s) === paper({ memory: WORN() });
    if (/as before|nothing was changed/i.test(result.text) && !(asBefore && text(s.settings.user) === text(MINE()))) lost.push(`${what}: it says "${result.text}", but that is not true`);
    if (result.ok) wearsIt(s, stored(), what);
    else if (!asBefore) { // it could not go back by itself. Then there has to be a way for you
      if (s.state.back) await s.ask('back');
      else { await s.click('wearPalette', 'own'); await s.click('wearLook', 'own'); }
      if (paper(s) !== paper({ memory: WORN() })) lost.push(`${what}: your own colors or Smidge are gone`);
    }
  });
  assert.deepEqual(lost, []);
});

go('a look he wears already comes back too, also when it would open later today', async () => {
  const worn = { base: galaxy.id, pattern: 'none', colors: {} };
  await studio(me({ storage: atLevel(1), memory: { smidgeLook: worn } }), async (s, world) => {
    world.settings.fail = () => 'no';
    const result = await use(s, EMBER.id);
    world.settings.fail = null;
    assert.ok(!result.ok);
    assert.deepEqual(s.memory.smidgeLook, worn, `Smidge lost what he wore. It says: ${result.text}`);
  });
  await studio(me({ storage: atLevel(1), memory: { smidgeLook: worn } }), async (s) => {
    await use(s, EMBER.id);
    assert.ok((await s.ask('back')).ok);
    assert.deepEqual(s.memory.smidgeLook, worn);
  });
});

go('when VS Code follows the light and dark times, the right one of its themes changes', async () => {
  const store = () => ({ [AUTO]: true, [DARK]: 'Monokai', 'workbench.preferredLightColorTheme': 'Light Modern' });
  for (const theme of [EMBER, LIGHT]) await studio(me({ user: store() }), async (s) => {
    const result = await use(s, theme.id), { detail } = last(s).options;
    assert.ok(result.ok, text(result));
    assert.ok(detail.includes(DARK) && detail.includes('Monokai') && !detail.includes(`"${THEME}"`), detail);
    assert.match(detail, /light and dark times/);
    assert.equal(text(s.settings.user), text(MINE({ ...store(), [DARK]: theme.id })));
    assert.equal(s.world.settings.theme(), theme.id, 'you do not see it');
    assert.ok((await s.ask('back')).ok);
    assert.equal(text(s.settings.user), text(MINE(store())));
  });
  await studio(me({ kind: 1, user: store() }), async (s) => {
    await use(s, EMBER.id);
    assert.equal(s.settings.user['workbench.preferredLightColorTheme'], EMBER.id);
    assert.equal(s.world.settings.theme(), EMBER.id);
  });
  await studio(me({ kind: 3 }), async (s) => { // high contrast wins over the usual theme
    await use(s, EMBER.id);
    assert.match(last(s).options.detail, /high contrast/);
    assert.deepEqual([s.settings.user[THEME], s.settings.user['workbench.preferredHighContrastColorTheme']], ['Night Owl', EMBER.id]);
    await s.ask('back');
    assert.equal(text(s.settings.user), text(MINE()));
  });
});

go('a project with a theme of its own: it says what you will see, and the file of the project stays', async () => {
  const both = () => ({ extensions, memory: WORN(), settings: { user: MINE(), project: { [THEME]: 'Monokai', 'editor.tabSize': 3 } } });
  await studio(both(), async (s) => {
    const result = await use(s, EMBER.id);
    assert.match(last(s).options.detail, /This project has a theme of its own[^.]*Monokai/);
    assert.ok(result.ok && /Monokai/.test(result.text), result.text);
    assert.deepEqual([s.settings.user[THEME], s.settings.project], [EMBER.id, both().settings.project]);
    assert.notEqual(s.state.on?.code, true, 'here you still see the other one');
    assert.ok((await s.ask('back')).ok);
    assert.equal(text(s.settings), text(both().settings));
  });
  await studio(both(), async (s) => { // and only for this project
    const result = await use(s, EMBER.id, everywhere, 'project');
    assert.match(last(s).options.detail, /\.vscode\/settings\.json/);
    assert.match(last(s).options.detail, /\bGit\b/);
    assert.ok(result.ok, result.text);
    assert.deepEqual([text(s.settings.user), s.settings.project], [text(MINE()), { [THEME]: EMBER.id, 'editor.tabSize': 3 }]);
    assert.equal(s.state.on.code, true);
    assert.ok((await s.ask('back')).ok);
    assert.equal(text(s.settings), text(both().settings));
  });
});

go('a look that opens later stays closed. Everything else of the theme is used, and it says so', async () => {
  const look = { base: galaxy.id, pattern: 'stars', colors: {} };
  for (const [level, open] of [[1, false], [7, false], [8, true]]) for (const way of ['own', 'made', 'dashboard']) await studio(me({ storage: atLevel(level), memory: { ...WORN(), ownThemes: [stored({ smidge: look })] } }), async (s, world) => {
    const what = `${way} at level ${level}`;
    if (way === 'dashboard') { world.answer = everywhere; await s.click('useTheme', 'own-aaaa1111'); } else await use(s, way === 'own' ? 'own-aaaa1111' : own({ smidge: look, name: undefined }));
    assert.deepEqual(s.memory.smidgeLook, open ? look : WORN().smidgeLook, what);
    assert.deepEqual([s.memory.palette, s.settings.user[THEME]], [own().panels, EMBER.id], what);
    assert.equal(/Galaxy opens at level 8/.test(last(s).options.detail), !open, what);
    if (!open) assert.match(way === 'dashboard' ? text(s.log.asked) : s.result.text, /Galaxy opens at level 8/, what);
    if (way !== 'dashboard') assert.equal(s.state.own[0].open, open);
  });
  await studio(me({ storage: atLevel(1), memory: { ownThemes: [stored({ base: undefined, vscode: undefined, panels: undefined, smidge: look })] } }), async (s) => { // nothing but the look
    await use(s, 'own-aaaa1111', (q) => q.buttons[0]);
    assert.equal(s.memory.smidgeLook, undefined);
    assert.match(s.result.text, /level 8/);
  });
});

page('what you change on the page while the question is open is still there', () => me(), async (s) => {
  await use(s, EMBER.id, async (q) => { await s.say('draft', { colors: { [gold]: '#777777' } }); return everywhere(q); });
  assert.ok(s.result.ok);
  wearsIt(s, EMBER);
  assert.deepEqual(s.state.draft, { [gold]: '#777777' });
});

// ---------- And back ----------
page('Back brings every letter of the settings, the colors and Smidge back, after a question', () => me(), async (s) => {
  await use(s, EMBER.id);
  for (const answer of [undefined, 'Cancel', 'go back']) {
    await nothing(s, () => s.ask('back', {}, () => answer), `answer ${answer}`);
    assert.equal(s.result.cancelled, true);
  }
  const result = await s.ask('back');
  assert.ok(last(s).options.modal && last(s).message.includes('Night Owl') && last(s).buttons.includes('Go back'), text(last(s)));
  assert.ok(result.ok, text(result));
  assert.equal(text(s.settings.user), text(MINE()));
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook, s.memory.vscodeColors, s.memory.vscodeChoices], [WORN().palette, WORN().smidgeLook, undefined, undefined]);
  assert.deepEqual([s.state.on, s.state.back], [null, null]);
  await nothing(s, () => s.ask('back'), 'there is nothing more to go back to');
  assert.equal(s.result.ok, false);
  plain(s);
});

page('from one theme of the list back to the other: the same question as for using it', () => me({ memory: { ...WORN(), ownThemes: [stored()] } }), async (s) => {
  for (const id of ['own-aaaa1111', EMBER.id, FOREST.id]) await use(s, id);
  assert.deepEqual([s.state.on.id, s.state.back.name], [FOREST.id, 'Ember']);
  await nothing(s, () => s.ask('back', {}, () => undefined), 'cancelled');
  assert.equal(last(s).message, 'Use "Ember"?');
  await s.ask('back', {}, everywhere);
  assert.equal(s.state.on.id, EMBER.id);
  wearsIt(s, EMBER);
  assert.deepEqual([s.settings.user[THEME], s.state.back.name], [EMBER.id, 'Forest']);
  // His own colors from the very beginning are still kept, and so are his settings
  const [themes, look] = [await s.click('wearPalette', 'own'), await s.click('wearLook', 'own')];
  assert.ok(themes && look);
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook], [WORN().palette, WORN().smidgeLook]);
  await s.restore();
  assert.equal(text(s.settings.user), text(MINE()));
});

page('Back is only offered while the theme is still on', () => me(), async (s) => {
  await use(s, EMBER.id);
  assert.ok(s.state.back);
  await s.say('save', { colors: { [gold]: '#111111' } });
  assert.equal(s.state.back, null, 'it would throw away what you made since then');
  await nothing(s, () => s.ask('back'), 'too late');
  assert.equal(s.result.ok, false);
});

page('what you changed yourself in the settings since then stays when you go back', () => me(), async (s) => {
  await use(s, EMBER.id);
  s.settings.user['editor.fontSize'] = 20;
  s.settings.user[COLORS]['[smidge-ember]'][bg] = '#777777';
  assert.ok((await s.ask('back')).ok);
  const want = MINE({ 'editor.fontSize': 20 });
  want[COLORS]['[smidge-ember]'][bg] = '#777777';
  assert.equal(text(s.settings.user), text(want));
});

go('when Back fails, it says so and works the next time', async () => {
  for (const [what, breakIt] of [['settings', (w) => { w.settings.fail = () => 'no'; }], ['panels', (w) => { w.refuse = (k) => k === 'palette'; }], ['Smidge', (w) => { w.refuse = (k) => k === 'smidgeLook'; }]]) await studio(me(), async (s, world) => {
    await use(s, EMBER.id);
    const before = paper(s);
    breakIt(world);
    const result = await s.ask('back');
    world.refuse = world.settings.fail = null;
    assert.ok(!result.ok && !result.cancelled && result.text, `${what}: ${text(result)}`);
    if (what === 'settings') assert.equal(paper(s), before);
    assert.ok(s.state.back, `${what}: there is no way back any more, although it says "try again"`);
    assert.ok((await s.ask('back')).ok, what);
    assert.equal(text(s.settings.user), text(MINE()));
    assert.deepEqual([s.memory.palette, s.memory.smidgeLook], [WORN().palette, WORN().smidgeLook], what);
  });
});

go('damaged notes about how it was do no harm', async () => {
  const to = { palette: P.cleanPalette(EMBER.panels), look: EMBER.look };
  const notes = [5, 'x', [], {}, { to }, { to: 5 }, { to, palette: 'x', look: 5, name: 5, id: 5, code: 'evil' }, { to, palette: { evil: 'url(x)' }, look: { base: 'nope' }, name: '<img src=x>'.repeat(9999), id: '__proto__', code: '__proto__' }, { to, palette: {}, look: {}, id: 'evil', code: 'user', name: 'x' }];
  for (const note of notes) await studio(me({ memory: { palette: P.cleanPalette(EMBER.panels), smidgeLook: EMBER.look, themeBefore: { last: note } } }), async (s) => {
    assert.ok((s.state.back?.name ?? '').length <= 200);
    await s.click('nothing');
    await s.ask('back');
    await s.click('themeBack');
    assert.equal(text(s.settings.user), text(MINE()));
    assert.doesNotMatch(text([s.memory.palette, s.memory.smidgeLook]), /evil|url|nope/);
    assert.ok((await use(s, FOREST.id)).ok);
  });
});

go('wherever VS Code closes while a theme is put on, nothing of yours is lost after the next start', async () => {
  let [ended, full, none, between] = [false, 0, 0, 0];
  for (let life = 0; !ended; life++) {
    assert.ok(life < 50, 'it never ends');
    const all = { ...me({ memory: { ...WORN(), ownThemes: [stored()] } }), workspace: {}, storage: temp(), project: temp() };
    await studio(all, async (s, world) => {
      world.answer = everywhere;
      world.life = life;
      await Promise.race([s.say('use', { id: 'own-aaaa1111', scope: 'user' }).then(() => { ended = true; }), new Promise((r) => setTimeout(r, 25))]);
    });
    await studio(all, async (s) => {
      for (let i = 0; i < 20; i++) await moment();
      const what = `closed after ${life} writes`, { user } = s.settings, block = user[COLORS]['[smidge-ember]'];
      const [theme, colors] = [user[THEME] === EMBER.id, block[bg] === '#101010'];
      assert.equal(theme, colors, `${what}: VS Code has only the theme or only the colors`);
      assert.deepEqual([block['tab.border'], user[COLORS][NIGHT], user['editor.fontSize']], ['#010203', MINE()[COLORS][NIGHT], 13], what);
      if (theme) full++; else none++;
      if (!theme && P.resolve(s.memory.palette)[gold] === '#fedcba') { between++; assert.ok(s.state.back || s.memory.themeBefore?.palette, `${what}: the panels are new, VS Code is not, and there is no way back`); }
      if (s.state.back) assert.ok((await s.ask('back', {}, (q) => q.buttons[0])).ok, what);
      else { // then the older ways have to be enough
        if (paper(s) !== paper({ memory: WORN() })) { await s.click('wearPalette', 'own'); await s.click('wearLook', 'own'); }
        if (s.state.vscode.backup.user) await s.restore();
      }
      assert.equal(text(user), text(MINE()), what);
      assert.deepEqual([s.memory.palette, s.memory.smidgeLook], [WORN().palette, WORN().smidgeLook], what);
    });
  }
  assert.ok(full >= 2 && none >= 2 && between >= 2, `this test did not see all the ways: ${full} ${none} ${between}`);
});

// ---------- Your own themes ----------
page('save one as your own: no question, a clean and free name, and only the list changes', () => me(), async (s) => {
  const [settings, memory] = [text(s.settings), WORN()];
  const result = await s.ask('saveOwn', { name: '  My\u202e first\none ', made: own({ name: undefined }) });
  assert.ok(result.ok && /^own-[a-z0-9]+$/.test(result.id), text(result));
  const [mine] = s.state.own;
  assert.deepEqual([mine.id, mine.name, mine.base, mine.panels, mine.vscode, mine.smidge, mine.open], [result.id, 'My first one', EMBER.id, own().panels, own().vscode, own().smidge, true]);
  for (const [name, wanted] of [['my first one', 'my first one 2'], ['Ember', 'Ember 2'], ['<img src=x onerror=alert(1)>', '<img src=x onerror=alert(1)>'], ['x'.repeat(500), 'x'.repeat(40)]]) {
    await s.ask('saveOwn', { name, made: own({ name: undefined }) });
    assert.equal(s.state.own.at(-1).name, wanted);
  }
  assert.equal(new Set(s.state.own.map((t) => t.id)).size, 5);
  assert.deepEqual([s.log.asked, text(s.settings), s.memory.palette, s.memory.smidgeLook, s.memory.themeBefore], [[], settings, memory.palette, memory.smidgeLook, undefined]);
  assert.deepEqual([...new Set(s.log.kept.slice(-5).map(([, key]) => key))], ['ownThemes']);
  assert.equal((await use(s, result.id)).ok, true);
  assert.equal(s.state.on.id, result.id);
});

page('something that is not complete and good is not saved, and not used', () => me(), async (s) => {
  const wrong = [undefined, null, 5, 'x', [], {}, { evil: 1 }, { base: 'nope' }, { base: 'Night Owl' }, { base: '__proto__', panels: {} }, own({ panels: { [gold]: 'url(x)' } }), own({ panels: 5 }), own({ vscode: { [bg]: 'red' } }), own({ vscode: { 'editor.fontSize': 5 } }), own({ vscode: [] }), own({ smidge: 'x' }), own({ smidge: { base: 'nope' } }), own({ panels: { x: 'y'.repeat(100000) } })];
  for (const made of wrong) {
    await nothing(s, () => s.ask('saveOwn', { name: 'x', made }), text(made)?.slice(0, 80));
    assert.ok(!s.result.ok && s.result.text, text(made)?.slice(0, 80));
    await nothing(s, () => s.ask('use', { made, scope: 'user' }), text(made)?.slice(0, 80));
    assert.ok(!s.result.ok && !s.result.cancelled, text(made)?.slice(0, 80));
  }
  for (const name of [undefined, null, 5, '', '  ', '\u0000\u0007', {}, ['x']]) { await nothing(s, () => s.ask('saveOwn', { name, made: own() }), `name ${text(name)}`); assert.ok(!s.result.ok && s.result.text); }
  assert.deepEqual(s.questions, []);
});

page('at most 30, and then it says so', () => me({ memory: { ownThemes: Array.from({ length: 29 }, (_, i) => stored({ name: `T${i}` }, `own-${String(i).padStart(8, '0')}`)) } }), async (s) => {
  assert.ok((await s.ask('saveOwn', { name: 'The last one', made: own() })).ok);
  for (const [what, rest] of [['saveOwn', { name: 'x', made: own() }], ['copyOwn', { id: EMBER.id }], ['copyOwn', { id: 'own-00000000' }]]) {
    await nothing(s, () => s.ask(what, rest), what);
    assert.match(s.result.text, /30/);
  }
  assert.equal(s.state.own.length, 30);
});

page('copy, rename and delete', () => me({ memory: { ...WORN(), ownThemes: [stored()] } }), async (s) => {
  const id = 'own-aaaa1111';
  const made = await s.ask('copyOwn', { id });
  assert.ok(made.ok && made.id !== id);
  assert.equal(s.state.own.length, 2);
  const from = await s.ask('copyOwn', { id: EMBER.id });
  assert.deepEqual([P.resolve(s.state.own.at(-1).panels), s.state.own.at(-1).base, s.state.own.at(-1).id], [P.resolve(EMBER.panels), EMBER.id, from.id]);
  assert.ok((await s.ask('renameOwn', { id, name: 'Night shift' })).ok);
  assert.deepEqual([s.state.own[0].name, s.state.own[0].id], ['Night shift', id]);
  assert.deepEqual(s.questions, [], 'none of these needs a question');
  // Deleting can't be taken back, so it asks. What you wear stays on
  await use(s, id);
  const worn = [paper(s), text(s.settings)];
  for (const answer of [undefined, 'Cancel', 'delete it']) await nothing(s, () => s.ask('removeOwn', { id }, () => answer), `answer ${answer}`);
  const gone = await s.ask('removeOwn', { id });
  assert.ok(gone.ok && last(s).options.modal && last(s).message.includes('Night shift') && last(s).buttons[0] === 'Delete it', text(last(s)));
  assert.deepEqual([paper(s), text(s.settings)], worn);
  assert.ok(!s.state.own.some((t) => t.id === id));
  for (const x of s.state.own) await s.ask('removeOwn', { id: x.id });
  assert.deepEqual([s.state.own, s.memory.ownThemes ?? []], [[], []]);
  assert.ok((await s.ask('back')).ok, 'the way back does not need the theme that is gone');
  assert.equal(text(s.settings.user), text(MINE()));
});

page('ready themes and strange ids: nothing to rename or delete', () => me({ memory: { ownThemes: [stored()] } }), async (s) => {
  for (const id of [...T.THEMES.map((t) => t.id), undefined, null, '', 'nope', '__proto__', 'constructor', 5, {}, [], ['own-aaaa1111'], { toString: () => 'own-aaaa1111' }]) for (const what of ['renameOwn', 'removeOwn', ...(T.theme(id) ? [] : ['copyOwn', 'use', 'export'])]) {
    if (id === undefined && ['use', 'export'].includes(what)) continue; // that one means "what is on the page"
    await nothing(s, () => s.ask(what, { id, name: 'Hacked', scope: 'user' }), `${what} ${text(id)}`);
    assert.ok(!s.result.ok && s.result.text, `${what} ${text(id)}`);
  }
  for (const name of ['', '  ', undefined, 5, {}]) { await nothing(s, () => s.ask('renameOwn', { id: 'own-aaaa1111', name }), text(name)); assert.equal(s.result.ok, false); }
  assert.deepEqual([s.questions, s.log.dialogs], [[], []]);
});

page('two windows: what the other one saved is not overwritten', () => me({ memory: { ownThemes: [stored()] } }), async (s, world) => {
  const other = (name, id) => { world.memory.ownThemes = [...(world.memory.ownThemes ?? []), stored({ name }, id)]; };
  const names = () => world.memory.ownThemes.map((t) => t.name);
  other('Other 1', 'own-bbbb1111');
  await s.ask('saveOwn', { name: 'Here', made: own() });
  assert.deepEqual(names(), ['Mine', 'Other 1', 'Here']);
  other('Other 2', 'own-bbbb2222');
  await s.ask('renameOwn', { id: 'own-aaaa1111', name: 'Renamed' });
  assert.deepEqual(names(), ['Renamed', 'Other 1', 'Here', 'Other 2']);
  await s.ask('removeOwn', { id: 'own-aaaa1111' }, (q) => { other('Other 3', 'own-bbbb3333'); return q.buttons[0]; }); // while the question is open
  assert.deepEqual(names(), ['Other 1', 'Here', 'Other 2', 'Other 3']);
  await s.ask('removeOwn', { id: 'own-bbbb1111' }, (q) => { world.memory.ownThemes = world.memory.ownThemes.slice(1); return q.buttons[0]; }); // deleted there too
  assert.deepEqual(names(), ['Here', 'Other 2', 'Other 3']);
  // The other window put on something else while this question was open: Back means that one
  world.memory.palette = { [gold]: '#111111' };
  await use(s, EMBER.id, (q) => { world.memory.palette = { [gold]: '#222222' }; return onlyPanels(q); });
  await s.ask('back');
  assert.deepEqual(world.memory.palette, { [gold]: '#222222' });
});

page('when the list can not be written, it is as it was', () => me({ memory: { ownThemes: [stored()] } }), async (s, world) => {
  const was = text(world.memory);
  world.refuse = (key) => key === 'ownThemes';
  for (const [what, rest] of [['saveOwn', { name: 'x', made: own() }], ['copyOwn', { id: EMBER.id }], ['renameOwn', { id: 'own-aaaa1111', name: 'x' }], ['removeOwn', { id: 'own-aaaa1111' }]]) {
    const result = await s.ask(what, rest);
    assert.ok(!result.ok && !result.cancelled && result.text.length > 15, what);
    assert.equal(text(world.memory), was, what);
    assert.deepEqual(s.state.own.map((t) => t.name), ['Mine']);
  }
  world.refuse = null;
  assert.ok((await s.ask('renameOwn', { id: 'own-aaaa1111', name: 'x' })).ok);
});

go('a damaged list opens without harm', async () => {
  for (const raw of [5, 'x', {}, [null, 5, 'x', [], {}], [{ id: 'own-aaaa1111' }], [{ ...stored(), id: EMBER.id }], [{ ...stored(), id: '../evil' }], [stored({ name: { evil: 1 } })], [stored({ base: 'evil', vscode: { evil: '#123456', [bg]: 'url(evil)' }, panels: { evil: 1 }, smidge: { base: 'evil' } })], Array.from({ length: 9999 }, (_, i) => stored({}, `own-${String(i).padStart(8, '0')}`))]) await studio(me({ memory: { ownThemes: raw } }), async (s) => {
    assert.doesNotMatch(text(s.state.own), /evil|url/);
    assert.ok(s.state.own.length <= 30 && s.state.own.every((t) => !T.theme(t.id)));
    await s.click('nothing');
    assert.ok(s.gallery.own.length === s.state.own.length);
    for (const t of s.state.own) assert.match(t.name, /./);
    for (const t of s.state.own.slice(0, 2)) await use(s, t.id);
    assert.doesNotMatch(text([s.settings, s.memory.palette, s.memory.smidgeLook, s.questions]), /evil|url/);
  });
});

// ---------- Theme files ----------
const FILE = path.join(temp(), 'theme.json');
const importIt = (s, x, answer) => { s.world.pick = FILE; s.world.files[FILE] = typeof x === 'string' ? x : JSON.stringify(x); return s.ask('import', {}, answer); };

page('a theme goes into a file, and a friend sees the same one', () => me({ memory: { ownThemes: [stored({ name: 'Näme/..\\: <x>' })] } }), async (s, world) => {
  for (const id of [EMBER.id, 'own-aaaa1111']) await nothing(s, () => s.ask('export', { id }), 'no place chosen');
  assert.ok(s.result.cancelled && !Object.keys(world.files).length);
  for (const { defaultUri } of s.log.dialogs) assert.match(path.basename(defaultUri.fsPath), /^[a-z0-9-]+\.json$/, 'a name that some computers refuse');
  world.pick = FILE;
  for (const [rest, want] of [[{ id: EMBER.id }, { name: 'Ember', base: EMBER.id, panels: EMBER.panels, look: EMBER.look }], [{ id: 'own-aaaa1111' }, { ...own(), name: 'Näme/..\\: <x>' }], [{ made: own({ name: undefined }), name: 'On the page' }, { ...own(), name: 'On the page' }]]) {
    await nothing(s, () => s.ask('export', rest), text(rest));
    assert.ok(s.result.ok, text(s.result));
    const file = JSON.parse(world.files[FILE]);
    assert.deepEqual(Object.keys(file).filter((k) => !['smidgeTheme', 'name', 'base', 'panels', 'vscode', 'smidge'].includes(k)), []);
    assert.deepEqual([file.smidgeTheme, file.name, file.base], [2, want.name, want.base]);
    assert.ok(!/own-aaaa|editor\.fontSize|Night Owl/.test(world.files[FILE]), 'the file says something about this computer');
    const back = await s.ask('import');
    assert.deepEqual([back.ok, back.file.name, back.file.left, P.resolve(back.file.panels), L.resolveLook(back.file.smidge)], [true, want.name, 0, P.resolve(want.panels), L.resolveLook(want.look ?? want.smidge)]);
    assert.deepEqual(back.file.vscode ?? {}, want.vscode ?? {});
  }
  await s.ask('export', { colors: { [gold]: '#abcdef' }, name: 'Old' }); // the old kind, for older versions
  assert.deepEqual(P.readFile(world.files[FILE]), { name: 'Old', colors: { [gold]: '#abcdef' } });
  for (const made of [undefined, null, 5, {}, own({ panels: { [gold]: 'red' } })]) { delete world.files[FILE]; await nothing(s, () => s.ask('export', { made }), text(made)); assert.ok(!s.result.ok && !world.files[FILE]); }
});

page('opening a file only shows it. Use and Save are up to you', () => me(), async (s) => {
  const file = { smidgeTheme: 2, ...own({ name: 'From a friend' }), panels: { [gold]: '#fedcba', 'dashboard.future': '#111111' }, extra: 1 };
  await nothing(s, () => importIt(s, file), 'import');
  const { file: seen, colors } = s.result;
  assert.deepEqual([seen.name, seen.base, seen.panels, seen.vscode, seen.smidge, seen.left], ['From a friend', EMBER.id, own().panels, own().vscode, own().smidge, 1]);
  assert.deepEqual(colors, own().panels);
  assert.deepEqual([s.questions, s.state.own, s.state.on], [[], [], null]);
  const { name, left, ...made } = seen;
  const saved = await s.ask('saveOwn', { name, made });
  assert.ok(saved.ok, text(saved));
  const used = await use(s, made);
  assert.ok(used.ok, text(used));
  assert.deepEqual([s.state.on.id, s.settings.user[THEME], s.settings.user[COLORS]['[smidge-ember]'][bg]], [saved.id, EMBER.id, '#101010']);
});

page('old palette files still open, and what you have not saved yet is asked for', () => me(), async (s) => {
  const old = P.writeFile({ [gold]: '#112233' }, 'Old one');
  await importIt(s, old);
  assert.deepEqual([s.result.ok, s.result.colors, s.result.file.name, s.state.draft], [true, { [gold]: '#112233' }, 'Old one', { [gold]: '#112233' }]);
  await s.say('draft', { colors: { [gold]: '#445566' } });
  await nothing(s, () => importIt(s, own({ smidgeTheme: 2 }), () => undefined), 'keep mine');
  assert.deepEqual([s.result.cancelled, s.state.draft], [true, { [gold]: '#445566' }]);
  await importIt(s, own({ smidgeTheme: 2 }));
  assert.deepEqual([s.result.ok, s.state.draft], [true, own().panels]);
  const count = s.questions.length;
  await importIt(s, { smidgeTheme: 2, name: 'Only VS Code', vscode: own().vscode });
  assert.deepEqual([s.result.ok, s.questions.length, s.state.draft], [true, count, own().panels], 'this file has no panel colors, so there is nothing to replace');
});

page('other files, broken ones and files that are too big change nothing', () => me(), async (s) => {
  for (const x of ['', '{', 'null', '[]', '{}', 'x'.repeat(5000), { ...own(), smidgeTheme: 3 }, own(), { smidgeTheme: 2, name: 'empty' }, { smidgeTheme: 2, vscode: { 'editor.fontSize': 5 } }, { ...own(), smidgeTheme: 2, note: 'x'.repeat(62000) }, { ...own(), smidgeTheme: 2, note: 'x'.repeat(3e6) }, '['.repeat(50000), { colors: { [bg]: '#101010' }, tokenColors: [] }]) {
    const what = (typeof x === 'string' ? x : text(x)).slice(0, 60);
    await nothing(s, () => importIt(s, x), what);
    assert.ok(!s.result.ok && !s.result.cancelled && s.result.text && !s.result.file, what);
    assert.equal(s.state.draft, null, what);
  }
  s.world.pick = path.join(temp(), 'gone.json'); // it was deleted in the meantime
  await nothing(s, () => s.ask('import'), 'gone');
  assert.ok(!s.result.ok && s.result.text);
});

page('nothing dangerous comes in with a file, not even when you use it', () => me({ storage: atLevel(1) }), async (s) => {
  const evil = [
    { 'workbench.colorTheme': 'evil', settings: { 'editor.fontSize': 99 }, tasks: ['evil'], command: 'evil', code: 'evil', id: EMBER.id, extensions: ['evil'], url: 'https://evil.example' },
    { base: 'Night Owl' }, { base: '../evil' }, { base: 'https://evil.example' }, { name: '<img src=x onerror=evil()>\u202e\n' + 'x'.repeat(999) },
    { vscode: { [bg]: '#101010', 'security.workspace.trust.enabled': false, 'chat.tools.autoApprove': '#111111', '[Monokai]': { [bg]: '#000000' }, evil: '#123456', 'editor.foreground': 'url(evil)' } },
    { panels: { [gold]: '#fedcba', evil: '#123456', 'dashboard.text': '</style><script>evil' } }, { smidge: { base: galaxy.id, pattern: 'stars', colors: { evil: '#123456' } } }, { smidge: { base: 'forest', pattern: 'evil', colors: { body: 'evil' } } }
  ];
  for (const x of evil) {
    const raw = JSON.stringify({ smidgeTheme: 2, ...own(), ...x }).replace('"name"', '"__proto__":{"polluted":"evil"},"name"');
    await s.say('draft', { colors: WORN().palette });
    await importIt(s, raw);
    const { file } = s.result;
    if (!file) continue;
    const { name, left, ...made } = file;
    assert.ok([...name].length <= 40 && !/[\p{C}\p{Zl}\p{Zp}]/u.test(name));
    assert.doesNotMatch(text({ ...file, name: '' }), /evil|fontSize|trust|autoApprove|Monokai|Night Owl/, raw.slice(0, 200));
    await use(s, made);
    await s.ask('saveOwn', { name, made });
    assert.notEqual(s.memory.smidgeLook?.base, galaxy.id, 'a file opened a look');
  }
  assert.equal({}.polluted, undefined);
  const { [THEME]: theme, [COLORS]: colors, ...rest } = s.settings.user;
  assert.deepEqual(rest, { 'editor.fontSize': 13 });
  assert.ok(theme === 'Night Owl' || T.theme(theme), theme);
  assert.deepEqual([colors['my.own.idea'], colors['[Monokai]']], ['#123', MINE()[COLORS]['[Monokai]']]);
  const known = new Set(W.COLORS.map((c) => c.id));
  for (const [id, color] of Object.entries(colors['[smidge-ember]'])) assert.ok(known.has(id) && /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(color), `${id}: ${color}`);
});

// ---------- Another theme in the other tabs ----------
page('colors for another theme: remembered with it, and Apply changes the theme too', () => me(), async (s) => {
  const colors = { [bg]: '#101010' };
  await nothing(s, async () => {
    await s.say('draft', { vscode: { scope: 'user', colors, base: EMBER.id } });
    await s.say('ready');
    assert.deepEqual(s.state.vscode.draft, { scope: 'user', colors, base: EMBER.id });
    for (const base of ['nope', '__proto__', 5, {}, 'Monokai', 'Night Owl']) {
      await s.say('draft', { vscode: { scope: 'user', colors, base } });
      await s.say('ready');
      assert.ok(!s.state.vscode.draft || !Object.hasOwn(s.state.vscode.draft, 'base'), `base ${text(base)} was taken`);
    }
    await s.say('draft', { vscode: { scope: 'user', colors, base: EMBER.id } });
  }, 'playing');
  for (const base of ['nope', '__proto__', 'Night Owl', 5, {}, [EMBER.id], '']) { await nothing(s, () => s.ask('apply', { colors, scope: 'user', base }), `base ${text(base)}`); assert.equal(s.result.ok, false); }
  assert.deepEqual(s.questions, []);
  await nothing(s, () => s.ask('apply', { colors, scope: 'user', base: EMBER.id }, () => undefined), 'cancelled');
  assert.ok(last(s).options.detail.includes('Night Owl') && last(s).options.detail.includes(THEME), last(s).options.detail);
  assert.ok((await s.ask('apply', { colors, scope: 'user', base: EMBER.id })).ok, text(s.result));
  assert.deepEqual([s.settings.user[THEME], s.settings.user[COLORS]['[smidge-ember]'][bg], s.memory.vscodeChoices], [EMBER.id, '#101010', { [EMBER.id]: colors }]);
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook, s.state.vscode.draft], [WORN().palette, WORN().smidgeLook, null], 'Apply is only for VS Code');
  assert.ok((await s.restore()).ok);
  assert.equal(text(s.settings.user), text(MINE()));
});

// ---------- The dashboard ----------
go('a card on the dashboard asks the same question, also without Theme Studio', async () => {
  await studio(me({ memory: { ...WORN(), ownThemes: [stored()] } }), async (s, world) => {
    s.panel.dispose();
    await s.click('nothing');
    world.answer = () => undefined;
    await nothing(s, () => s.click('useTheme', EMBER.id), 'cancelled');
    const asked = text(last(s));
    world.answer = everywhere;
    await s.click('useTheme', EMBER.id);
    assert.equal(text(last(s)), asked);
    assert.deepEqual([s.gallery.on, s.settings.user[THEME], s.gallery.vscode], [{ id: EMBER.id, name: 'Ember', code: true }, EMBER.id, 'Ember']);
    assert.ok(s.gallery.back);
    assert.deepEqual([s.gallery.wears.panels.name, s.gallery.wears.look.name, s.themes.palette, s.themes.look === 'own'], ['Ember', 'Ember', null, false]);
    await s.click('useTheme', 'own-aaaa1111');
    assert.equal(s.gallery.on.id, 'own-aaaa1111');
    world.answer = (q) => q.buttons[0];
    await s.click('themeBack');
    assert.equal(s.gallery.on.id, EMBER.id);
    assert.equal(world.panels.filter((p) => p.type === STUDIO && !p.closed).length, 0);
    assert.ok(s.log.asked.every((q) => q.options.modal), 'when all is well there is nothing more to say');
  });
  await studio(me({ roots: [] }), async (s, world) => { world.answer = everywhere; await s.click('useTheme', EMBER.id); assert.equal(s.settings.user[THEME], EMBER.id, 'no folder is needed'); });
});

page('unknown themes on the dashboard do nothing, and trouble is said aloud', () => me(), async (s, world) => {
  await s.click('nothing');
  world.answer = everywhere;
  await nothing(s, async () => { for (const x of [undefined, null, '', 'nope', '__proto__', 'constructor', 5, {}, [], [EMBER.id], { id: EMBER.id }, { made: own() }, { toString: () => EMBER.id }]) await s.click('useTheme', x); }, 'unknown themes');
  await nothing(s, () => s.click('themeBack', { code: 'user' }), 'nothing to go back to');
  assert.deepEqual(s.questions, []);
  world.settings.fail = () => 'no';
  await s.click('useTheme', EMBER.id);
  world.settings.fail = null;
  assert.ok(s.log.asked.some((q) => q.kind === 'error' && /VS Code itself/.test(q.message)), text(s.log.asked));
  assert.deepEqual([s.memory.palette, text(s.settings.user)], [WORN().palette, text(MINE())]);
});

// ---------- One thing at a time, and nothing else ----------
page('while a question is open, the newest theme waits and the rest is dropped', () => me({ memory: { ...WORN(), ownThemes: [stored()] } }), async (s, world) => {
  let answer;
  world.answer = (q) => (answer ? everywhere(q) ?? q.buttons[0] : new Promise((r) => { answer = r; }));
  const first = s.say('use', { id: EMBER.id, scope: 'user' });
  await moment();
  const rest = [s.say('use', { id: 'smidge-arctic', scope: 'user' }), s.say('use', { id: FOREST.id, scope: 'user' })];
  for (const [what, more] of [['back'], ['saveOwn', { name: 'x', made: own() }], ['copyOwn', { id: EMBER.id }], ['renameOwn', { id: 'own-aaaa1111', name: 'x' }], ['removeOwn', { id: 'own-aaaa1111' }], ['import'], ['export', { id: EMBER.id }]]) rest.push(s.say(what, more));
  await moment();
  assert.deepEqual([s.questions.length, s.log.kept.filter(([, k]) => KEYS.includes(k))], [1, []]);
  answer('Use it everywhere');
  await Promise.all([first, ...rest]);
  await moment();
  assert.deepEqual(s.questions.map((q) => q.message), ['Use "Ember"?', 'Use "Forest"?']);
  assert.deepEqual([s.state.on.id, s.state.own.map((t) => t.name), s.log.dialogs], [FOREST.id, ['Mine'], []]);
});

page('odd messages do nothing and ask nothing', () => me({ memory: { ...WORN(), ownThemes: [stored()] } }), async (s, world) => {
  world.answer = (q) => q.buttons[0];
  await nothing(s, async () => {
    for (const scope of [undefined, null, 'both', '__proto__', 1, ['user'], {}]) { await s.say('use', { id: EMBER.id, scope }); assert.equal(s.result.ok, false); }
    for (const m of [{ do: 'use', id: EMBER.id, scope: 'user' }, { type: 'do', name: 'useTheme', value: EMBER.id }, { type: 'gallery' }]) await s.panel.webview.say(m);
    for (const what of ['useTheme', 'themeBack', 'keepOwn', 'made', 'used', 'spoken', 'restoreNow', 'codeLines', 'Use', ['use']]) await s.say(what, { id: EMBER.id, scope: 'user', made: own(), name: 'x' });
  }, 'odd messages');
  assert.deepEqual(s.questions, []);
});

// A long, mixed up afternoon: every message in any order, with any answer, sometimes with a broken disk
go('whatever you click in whatever order, only the named keys and settings are written, and Restore brings the rest back', async () => {
  for (let seed = 1; seed <= 4; seed++) {
    let dice = seed * 7919;
    const roll = (n) => { dice = (dice * 1664525 + 1013904223) % 4294967296; return Math.floor(dice / 4294967296 * n); };
    const any = (list) => list[roll(list.length)];
    const store = () => ({ user: MINE(seed % 2 ? {} : { [AUTO]: true, [DARK]: 'Dark Modern' }), project: { 'editor.tabSize': 3 } });
    await studio({ ...me({ storage: atLevel(1 + seed) }), settings: store() }, async (s, world) => {
      const ids = () => [...T.THEMES.map((t) => t.id), ...s.state.own.map((t) => t.id), 'nope'];
      const steps = [];
      for (let i = 0; i < 70; i++) {
        const scope = any(['user', 'user', 'project']), id = any(ids()), colors = { [any([bg, 'statusBar.background', 'sideBar.background', 'tab.border'])]: any(['#101010', '#aa00aa', '#ffffff']) };
        const [what, more] = any([
          ['use', { id, scope }], ['use', { id, scope }], ['use', { id, scope }], ['use', { made: own({ name: undefined, vscode: colors }), scope }], ['back', {}], ['back', {}], ['saveOwn', { name: any(['A', 'B', 'Ember']), made: own({ vscode: colors, base: any([undefined, EMBER.id, LIGHT.id]) }) }],
          ['copyOwn', { id }], ['renameOwn', { id, name: 'C' }], ['removeOwn', { id }], ['apply', { colors, scope }], ['apply', { colors, scope, base: any([EMBER.id, LIGHT.id]) }], ['apply', { colors: {}, scope }], ['restore', { scope }], ['save', { colors: { [gold]: any(['#111111', '#222222']) } }], ['reset', {}]
        ]);
        world.settings.fail = roll(8) ? null : () => 'no';
        const broken = any(KEYS);
        world.refuse = roll(8) ? null : (key) => key === broken;
        steps.push(`${what} ${more.id ?? ''} ${scope}`);
        await s.ask(what, more, (q) => (roll(5) ? any(q.buttons) : undefined));
        const { [THEME]: theme, [COLORS]: c, ...rest } = s.settings.user, was = store().user;
        const why = `seed ${seed}: ${steps.slice(-4).join(', ')}`;
        assert.equal(rest['editor.fontSize'], 13, why);
        assert.deepEqual([c['my.own.idea'], c['[Monokai]'][bg]], ['#123', '#272822'], why);
        assert.equal(s.settings.project['editor.tabSize'], 3, why);
        assert.deepEqual([Object.keys(s.settings.user).filter((k) => !Object.hasOwn(was, k) && !SETTINGS.includes(k)), Object.keys(s.settings.project).filter((k) => k !== 'editor.tabSize' && !SETTINGS.includes(k))], [[], []], why);
        assert.ok(P.checkPalette(s.memory.palette ?? {}) && L.isOpen(L.cleanLook(s.memory.smidgeLook).base, 1 + seed), why);
      }
      world.settings.fail = world.refuse = null;
      for (const scope of ['project', 'user']) await s.restore(scope);
      for (const [section, key] of s.log.config) assert.ok(SETTINGS.includes([section, key].filter(Boolean).join('.')), `${section}.${key}`);
      assert.deepEqual([...new Set(s.log.kept.map(([, key]) => key))].filter((k) => !KEYS.includes(k)), [], 'an unknown key');
      if (!s.questions.some((q) => q.buttons.includes('Replace mine'))) assert.equal(text(s.settings), text(store()), `seed ${seed}`);
      else assert.deepEqual(s.settings, store(), `seed ${seed}`);
      plain(s);
    });
  }
});
