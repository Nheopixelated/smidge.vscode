// Tests for Theme Studio's way into the colors of VS Code itself, and for the themes on the dashboard: everything the page
// and the dashboard can ask for, played against a pretend VS Code. The rules: nothing is written without a clear yes,
// nobody loses a color, and the page is never believed. The sums behind it (src/workbench.js) have their own tests in studio.js.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT, checkPage, temp, withArcade } = require('./fake-vscode');
const P = require(path.join(ROOT, 'src', 'palette'));
const W = require(path.join(ROOT, 'src', 'workbench'));
const L = require(path.join(ROOT, 'src', 'smidge-look'));

let S = null;
try { S = require(path.join(ROOT, 'media', 'shades.js')); } catch (error) { test('media/shades.js can be loaded', () => { throw error; }); }
const go = S ? test : test.skip;
const text = (x) => JSON.stringify(x);
const copy = (x) => (x === undefined ? undefined : JSON.parse(text(x)));
const STUDIO = 'cursedArcade.themeStudio', SETTING = 'workbench.colorCustomizations', THEME = 'workbench.colorTheme', CHOICES = 'vscodeChoices', BACKUP = 'vscodeColors', BEFORE = 'themeBefore';
const NIGHT = '[Night Owl]';
// Somebody who already has settings of his own, also some of the colors that Theme Studio changes
const MINE = () => ({ 'editor.fontSize': 13, [THEME]: 'Night Owl', [SETTING]: { 'my.own.idea': '#123', '[Monokai]': { 'editor.background': '#272822' }, [NIGHT]: { 'sideBar.background': '#222222', 'tab.activeBackground': 'default' } } });
const PICK = { 'editor.background': '#0b0914', 'statusBar.background': '#a855f7' };
const more = (chosen) => S.follow(chosen, W.COLORS); // the shades that come along
const atLevel = (level) => { const storage = temp(); fs.writeFileSync(path.join(storage, 'save.json'), text({ version: 1, xp: 50 * level * (level - 1) })); return storage; };
const locked = () => L.LOOKS.filter((x) => x.level > 1);
const gold = 'dashboard.gold';

// ---------- One Theme Studio in one VS Code ----------
const moment = async (n = 4) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const kindOf = (q) => ['info', 'warning', 'error'].includes(q.kind) && q.options.modal === true;
function helpers(world) {
  const all = {
    world, settings: world.settings.store, memory: world.memory, log: world.log,
    get panel() { return world.panels.filter((x) => x.type === STUDIO).at(-1); },
    get state() { return all.panel.webview.heard.filter((m) => m.type === 'studio-state').at(-1); },
    get result() { return all.panel.webview.heard.filter((m) => m.result).at(-1)?.result; },
    get questions() { return world.log.asked.filter(kindOf); },
    open: async () => { await world.commands[STUDIO](); await all.say('ready'); return all; },
    say: (what, rest = {}) => all.panel.webview.say({ type: 'studio', do: what, ...rest }),
    async apply(colors, scope = 'user', answer = (q) => q.buttons.at(-1)) { world.answer = answer; await all.say('apply', { colors, scope }); return all.result; },
    async restore(scope = 'user', answer = (q) => q.buttons[0]) { world.answer = answer; await all.say('restore', { scope }); return all.result; },
    async click(name, value) { all.board ??= await world.side('dashboard'); await all.board.say({ type: 'do', name, value }); await moment(); return all.themes; },
    // It comes as a message of its own, because it only changes now and then
    get themes() { const { type, ...rest } = all.board.heard.filter((m) => m.type === 'themes').at(-1); return rest; },
    // Everything that stays when VS Code closes: both settings files, both memories and the names of the files
    photo: () => text([world.settings.store, world.memory, world.workspace, fs.readdirSync(world.storage, { recursive: true }).map(String).sort()]),
    // How often something was written, so also "written and put back" is seen
    writes: () => [world.log.config.length, world.log.kept.length, world.log.written.length]
  };
  return all;
}
const studio = (options, run) => withArcade(options, async (world) => { const s = helpers(world); await moment(); await s.open(); await moment(); return run(s, world); });
const page = (title, options, run) => go(title, () => studio(options(), run));
// Runs something, and nothing at all may be different afterwards
async function nothing(s, job, what) {
  const [photo, writes] = [s.photo(), text(s.writes())];
  await job();
  await moment();
  assert.equal(s.photo(), photo, `${what}: something changed`);
  assert.equal(text(s.writes()), writes, `${what}: something was written`);
}

// ---------- What the page gets ----------
page('the page is safe, and all its files are there', () => ({}), (s) => {
  checkPage(s.panel.webview.html);
  assert.match(s.panel.webview.html, /shades\.js/);
});

page('the page hears everything about VS Code that it needs, and nothing more', () => ({ settings: { user: MINE() } }), (s) => {
  const { vscode, smidge } = s.state;
  assert.deepEqual(Object.keys(vscode).sort(), ['applied', 'backup', 'colors', 'draft', 'groups', 'project', 'theme']);
  assert.deepEqual([vscode.theme, vscode.applied, vscode.draft, vscode.backup, vscode.project], ['Night Owl', { user: {}, project: {} }, null, { user: false, project: false }, 'ready']);
  assert.deepEqual([vscode.colors, vscode.groups], [copy(W.COLORS), copy(W.GROUPS)]);
  assert.equal(smidge.draft, null);
  assert.doesNotMatch(text(s.state), /my\.own\.idea|fontSize/, 'other settings are not for the page');
  assert.deepEqual([s.log.config, s.questions], [[], []], 'only opening it changes nothing');
});

go('without a folder, and in a folder that is not trusted, the page knows it', async () => {
  await studio({ roots: [] }, (s) => assert.equal(s.state.vscode.project, null));
  await studio({ trusted: false }, (s) => assert.equal(s.state.vscode.project, 'untrusted'));
});

page('it follows when you choose another theme', () => ({ settings: { user: MINE() } }), async (s, world) => {
  await s.apply(PICK);
  assert.deepEqual(s.state.vscode.applied.user, PICK);
  s.settings.user[THEME] = 'Monokai';
  await s.say('ready');
  assert.deepEqual([s.state.vscode.theme, s.state.vscode.applied.user], ['Monokai', {}], 'colors belong to one theme');
  s.settings.user[THEME] = 'Night Owl';
  await s.say('ready');
  assert.deepEqual(s.state.vscode.applied.user, PICK);
  assert.equal(world.panels.length, 1);
});

// ---------- Apply ----------
page('one question says how many, where and what stays. Then exactly that happens', () => ({ settings: { user: { [THEME]: 'Night Owl', 'editor.fontSize': 13 } } }), async (s) => {
  const along = more(PICK), all = { ...PICK, ...along }, count = Object.keys(all).length;
  assert.ok(Object.keys(along).length > 5, 'this test needs shades that follow');
  const photo = s.photo();
  let during;
  const result = await s.apply(PICK, 'user', (q) => { during = s.photo(); return q.buttons[0]; });
  assert.equal(during, photo, 'something was written before the answer');
  assert.equal(s.questions.length, 1);
  assert.equal(s.log.asked.length, 1);
  const [{ message, options, buttons }] = s.questions;
  assert.equal(message, `Change ${count} colors of VS Code?`);
  assert.match(options.detail, new RegExp(`\\b2 you chose, ${count - 2} that follow them`));
  assert.match(options.detail, /your own VS Code settings, for all projects/);
  assert.ok(options.detail.includes(SETTING) && options.detail.includes('Night Owl'), options.detail);
  for (const word of [/other settings stay/i, /back(ed )?up/i, /comments/i]) assert.match(options.detail, word);
  assert.doesNotMatch(options.detail, /undefined|null|NaN|\[object|Git/);
  assert.deepEqual(buttons, ['Apply']);
  assert.deepEqual([result.do, result.ok, !!result.cancelled], ['apply', true, false]);
  assert.deepEqual(s.settings, { user: { [THEME]: 'Night Owl', 'editor.fontSize': 13, [SETTING]: { [NIGHT]: s.settings.user[SETTING][NIGHT] } }, project: {} });
  assert.deepEqual(new Map(Object.entries(s.settings.user[SETTING][NIGHT])), new Map(Object.entries(all)));
  assert.deepEqual(s.memory[CHOICES], { 'Night Owl': PICK }, 'only what you chose, not the shades');
  assert.deepEqual([s.state.vscode.applied.user, s.state.vscode.backup, s.state.vscode.draft], [PICK, { user: true, project: false }, null]);
  for (const [section, key] of s.log.config) assert.equal([section, key].filter(Boolean).join('.'), SETTING);
});

page('Cancel writes nothing at all, whatever way the question is closed', () => ({ settings: { user: MINE() } }), async (s) => {
  for (const answer of [undefined, 'Cancel', 'Apply ', 'apply', '', null, 0, { title: 'Apply' }]) {
    await nothing(s, () => s.apply(PICK, 'user', () => answer), `answer ${text(answer)}`);
    assert.deepEqual([s.result.ok, s.result.cancelled], [false, true], text(answer));
  }
  assert.equal(s.questions.length, 8);
  assert.deepEqual([s.state.vscode.applied.user, s.state.vscode.backup.user], [{}, false]);
});

go('your own colors: the question counts them, and you decide', async () => {
  // The side bar is his. Theme Studio wants it too, and also tab.activeBackground, which follows the editor
  const wish = { ...PICK, 'sideBar.background': '#151023' };
  for (const [button, kept] of [['Keep mine', true], ['Replace mine', false]]) await studio({ settings: { user: MINE() } }, async (s) => {
    const all = { ...wish, ...more(wish) };
    assert.ok(Object.hasOwn(all, 'tab.activeBackground'), 'this test needs a shade on one of his colors');
    const result = await s.apply(wish, 'user', () => button);
    const [{ message, options, buttons }] = s.questions;
    assert.deepEqual(buttons, ['Keep mine', 'Replace mine']);
    assert.equal(message, `Change ${Object.keys(all).length} colors of VS Code?`);
    assert.match(options.detail, /\b2\b[^.]*yourself/);
    assert.ok(result.ok, text(result));
    const now = s.settings.user[SETTING], was = MINE()[SETTING];
    for (const id of ['sideBar.background', 'tab.activeBackground']) assert.equal(now[NIGHT][id], kept ? was[NIGHT][id] : all[id], `${button}: ${id}`);
    assert.equal(now[NIGHT]['editor.background'], wish['editor.background']);
    assert.deepEqual([now['my.own.idea'], now['[Monokai]']], [was['my.own.idea'], was['[Monokai]']]);
    assert.ok((await s.restore()).ok);
    assert.equal(text(s.settings.user), text(MINE()), 'his settings came back different');
  });
});

page('your own colors, and Apply is not a button then', () => ({ settings: { user: MINE() } }), async (s) => {
  await nothing(s, () => s.apply({ 'sideBar.background': '#151023' }, 'user', () => 'Apply'), 'a button that was not there');
});

page('for one project: the file is named, Git is mentioned, and your own settings stay', () => ({ settings: { user: MINE(), project: { 'editor.tabSize': 3 } } }), async (s, world) => {
  const result = await s.apply(PICK, 'project');
  const [{ options }] = s.questions;
  assert.match(options.detail, /\.vscode\/settings\.json in this folder/);
  assert.match(options.detail, /\bGit\b/);
  assert.ok(result.ok, text(result));
  assert.equal(text(s.settings.user), text(MINE()));
  assert.deepEqual(Object.keys(s.settings.project).sort(), ['editor.tabSize', SETTING].sort());
  assert.equal(s.settings.project[SETTING][NIGHT]['editor.background'], PICK['editor.background']);
  assert.deepEqual([world.workspace[CHOICES], s.memory[CHOICES], s.memory[BACKUP]], [{ 'Night Owl': PICK }, undefined, undefined], 'it belongs to this project');
  assert.deepEqual([s.state.vscode.applied, s.state.vscode.backup], [{ user: {}, project: PICK }, { user: false, project: true }]);
  assert.ok((await s.restore('project')).ok);
  assert.deepEqual([s.settings.project, world.workspace[CHOICES]], [{ 'editor.tabSize': 3 }, undefined]);
});

go('no folder, no trust or no such place: no question, a clear answer, nothing written', async () => {
  for (const options of [{ roots: [] }, { trusted: false }]) await studio({ settings: { user: MINE() }, ...options }, async (s) => {
    await nothing(s, () => s.apply(PICK, 'project'), text(options));
    assert.ok(!s.result.ok && !s.result.cancelled && s.result.text.length > 15, text(s.result));
    await nothing(s, () => s.restore('project'), text(options));
    assert.equal(s.result.ok, false);
    assert.deepEqual(s.questions, []);
  });
  await studio({ settings: { user: MINE() } }, async (s) => {
    for (const scope of [undefined, null, 'both', 'User', '__proto__', 'constructor', 1, ['user'], {}]) for (const what of ['apply', 'restore']) {
      s.world.answer = (q) => q.buttons.at(-1);
      await nothing(s, () => s.say(what, { colors: PICK, scope }), `${what} ${text(scope)}`);
      assert.equal(s.result.ok, false);
    }
    assert.deepEqual(s.questions, []);
  });
});

page('fewer colors, and none: ours are taken out again, and yours stay', () => ({ settings: { user: MINE() } }), async (s) => {
  await s.apply({ ...PICK, 'list.activeSelectionBackground': '#332255' });
  const before = Object.keys(s.settings.user[SETTING][NIGHT]).length;
  await s.apply(PICK);
  const gone = 1 + Object.keys(more({ 'list.activeSelectionBackground': '#332255' })).length;
  assert.match(s.questions.at(-1).options.detail, new RegExp(`\\b${gone} colors?[^.]*taken out`));
  assert.equal(Object.keys(s.settings.user[SETTING][NIGHT]).length, before - gone);
  assert.deepEqual(s.memory[CHOICES], { 'Night Owl': PICK });
  const count = s.questions.length;
  await nothing(s, () => s.apply({}, 'user', () => undefined), 'not taken out after all');
  const result = await s.apply({});
  assert.equal(s.questions.length, count + 2, 'taking them out is a change too, so it asks');
  assert.ok(result.ok && !/\b0 colors/.test(s.questions.at(-1).message), s.questions.at(-1).message);
  assert.equal(text(s.settings.user), text(MINE()));
  assert.deepEqual(s.state.vscode.applied.user, {});
});

page('when everything is there already, there is no question', () => ({ settings: { user: MINE() } }), async (s) => {
  await s.apply(PICK);
  const [count, settings] = [s.questions.length, text(s.settings)];
  const result = await s.apply(PICK);
  assert.deepEqual([result.ok, s.questions.length, text(s.settings)], [true, count, settings]);
  assert.deepEqual(s.state.vscode.applied.user, PICK);
});

page('what you change while the question is open is yours', () => ({ settings: { user: MINE() } }), async (s) => {
  const result = await s.apply(PICK, 'user', (q) => { s.settings.user[SETTING][NIGHT]['editor.background'] = '#777777'; return q.buttons.at(-1); });
  assert.ok(result.ok, text(result));
  assert.equal(s.settings.user[SETTING][NIGHT]['editor.background'], '#777777');
});

go('when VS Code refuses, everything is as before, also your choices', async () => {
  const first = { 'editor.background': '#111111' };
  await studio({ settings: { user: MINE() } }, async (s, world) => {
    await s.apply(first);
    const before = text([s.settings, s.memory[CHOICES]]);
    world.settings.fail = () => 'no';
    await s.say('draft', { vscode: { scope: 'user', colors: PICK } });
    const result = await s.apply(PICK);
    assert.ok(!result.ok && !result.cancelled && result.text, text(result));
    assert.equal(text([s.settings, s.memory[CHOICES]]), before);
    assert.deepEqual([s.state.vscode.applied.user, s.state.vscode.draft], [first, { scope: 'user', colors: PICK }], 'the new ones are still there to try again');
    world.settings.fail = null;
    assert.ok((await s.apply(PICK)).ok);
    assert.equal(s.state.vscode.draft, null);
  });
  await studio({ settings: { user: MINE() } }, async (s, world) => { // and when its memory can't be written
    world.broken = true;
    const before = text(s.settings), result = await s.apply(PICK);
    world.broken = false;
    assert.ok(!result.ok && !result.cancelled && result.text, text(result));
    assert.deepEqual([text(s.settings), s.memory[CHOICES], s.memory[BACKUP]], [before, undefined, undefined]);
  });
  await studio({ settings: { user: MINE() } }, async (s, world) => { // and when the readable copy can't be written
    world.noDisk = true;
    const before = text(s.settings), result = await s.apply(PICK);
    assert.equal(result.ok, false);
    assert.deepEqual([text(s.settings), s.memory[CHOICES]], [before, undefined]);
  });
});

page('every theme keeps its own choices, at most 20 of them', () => ({ settings: { user: { [THEME]: 'Theme 0' } } }), async (s) => {
  const color = (i) => `#0000${(i + 16).toString(16)}`;
  for (let i = 0; i < 23; i++) { s.settings.user[THEME] = `Theme ${i}`; assert.ok((await s.apply({ 'editor.background': color(i) })).ok); }
  const kept = s.memory[CHOICES];
  assert.equal(Object.keys(kept).length, 20);
  for (let i = 3; i < 23; i++) assert.deepEqual(kept[`Theme ${i}`], { 'editor.background': color(i) }, 'the newest ones stay');
  assert.ok((await s.restore()).ok);
  assert.deepEqual([s.settings.user, s.memory[CHOICES]], [{ [THEME]: 'Theme 22' }, undefined], 'also the colors of the oldest themes go');
});

go('damaged choices in the memory do no harm', async () => {
  const nasty = [5, 'x', [], [PICK], { 'Night Owl': 5 }, { 'Night Owl': [] }, { 'Night Owl': { 'editor.background': 'url(x)' } }, { 'Night Owl': { evil: '#123456', 'editor.fontSize': '#123456' } }, JSON.parse('{"__proto__":{"editor.background":"#123456"}}'), Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`t${i}`, PICK]))];
  for (const raw of nasty) await studio({ settings: { user: MINE() }, memory: { [CHOICES]: raw }, workspace: { [CHOICES]: copy(raw) } }, async (s) => {
    assert.doesNotMatch(text(s.state.vscode.applied), /evil|url|fontSize/);
    for (const scope of ['user', 'project']) for (const [id, x] of Object.entries(s.state.vscode.applied[scope])) assert.ok(W.color(x, 'may') === x && id.includes('.'), id);
    assert.ok((await s.apply(PICK)).ok);
    assert.deepEqual(s.memory[CHOICES]['Night Owl'], PICK);
    assert.equal({}['editor.background'], undefined);
  });
});

// ---------- Put it back ----------
page('Restore asks first, brings back every letter, and leaves the other place and our own panels alone', () => ({ settings: { user: MINE(), project: { 'editor.tabSize': 3 } }, memory: { palette: { [gold]: '#abcdef' }, smidgeLook: { base: 'ember', pattern: 'none', colors: {} } } }), async (s, world) => {
  await nothing(s, () => s.restore(), 'nothing to put back');
  assert.deepEqual([s.result.ok, s.questions.length], [false, 0]);
  await s.apply(PICK);
  await s.apply(PICK, 'project');
  for (const answer of [undefined, 'Cancel', 'x']) {
    await nothing(s, () => s.restore('user', () => answer), `answer ${answer}`);
    assert.equal(s.result.cancelled, true);
  }
  await s.say('draft', { vscode: { scope: 'user', colors: { 'editor.background': '#222222' } } });
  const result = await s.restore('user');
  assert.ok(s.questions.at(-1).options.modal && s.questions.at(-1).options.detail);
  assert.ok(result.ok, text(result));
  assert.equal(text(s.settings.user), text(MINE()));
  assert.ok(s.settings.project[SETTING][NIGHT]['editor.background'], 'the project was not asked for');
  assert.deepEqual([s.memory[CHOICES], world.workspace[CHOICES], s.memory[BACKUP]], [undefined, { 'Night Owl': PICK }, undefined]);
  assert.deepEqual([s.state.vscode.applied.user, s.state.vscode.backup], [{}, { user: false, project: true }]);
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook], [{ [gold]: '#abcdef' }, { base: 'ember', pattern: 'none', colors: {} }]);
});

page('when Restore fails, the backup and your choices are still there', () => ({ settings: { user: MINE() } }), async (s, world) => {
  await s.apply(PICK);
  world.settings.fail = () => 'no';
  const result = await s.restore();
  assert.ok(!result.ok && !result.cancelled && result.text);
  assert.deepEqual([s.state.vscode.applied.user, s.state.vscode.backup.user], [PICK, true]);
  world.settings.fail = null;
  assert.ok((await s.restore()).ok);
  assert.equal(text(s.settings.user), text(MINE()));
});

// ---------- VS Code closes in the middle ----------
go('wherever VS Code closes during Apply, the next start leaves nothing half done, and Restore still works', async () => {
  const want = { ...PICK, ...more(PICK) };
  let whole = 0, untouched = 0;
  for (let life = 0; ; life++) {
    assert.ok(life < 40, 'it never ends');
    const [settings, memory, workspace, storage, project] = [{ user: MINE() }, {}, {}, temp(), temp()];
    let ended = false;
    await studio({ settings, memory, workspace, storage, project }, async (s, world) => {
      world.answer = (q) => q.buttons[0]; // "Keep mine"
      world.life = life;
      await Promise.race([s.say('apply', { colors: PICK, scope: 'user' }).then(() => { ended = true; }), new Promise((r) => setTimeout(r, 25))]);
    });
    await studio({ settings, memory, workspace, storage, project }, async (s) => {
      for (let i = 0; i < 20; i++) await moment();
      const block = s.settings.user[SETTING][NIGHT], found = Object.keys(want).filter((id) => block[id] === want[id]).length;
      const mine = ['sideBar.background', 'tab.activeBackground'].every((id) => block[id] === MINE()[SETTING][NIGHT][id]);
      assert.ok(mine, `closed after ${life} writes: a color of his own is gone`);
      const full = Object.keys(want).filter((id) => !Object.hasOwn(MINE()[SETTING][NIGHT], id)).length;
      assert.ok([0, full].includes(found), `closed after ${life} writes: ${found} of ${full} colors`);
      if (found) { whole++; assert.deepEqual(s.state.vscode.applied.user, PICK, `closed after ${life} writes: the page does not know your colors`); assert.ok(s.state.vscode.backup.user); } else { untouched++; assert.equal(text(s.settings.user), text(MINE())); }
      if (s.state.vscode.backup.user) assert.ok((await s.restore()).ok);
      assert.equal(text(s.settings.user), text(MINE()), `closed after ${life} writes`);
    });
    if (ended) break;
  }
  assert.ok(whole >= 2 && untouched >= 2, `this test did not see both ways: ${whole} ${untouched}`);
});

go('the colors are finished at the start also when the cozy setup before them fails', async () => {
  for (const [name, change] of [['works', () => {}], ['fails', (memory) => { memory.cozyTodo = 5; }]]) {
    let resumed = false;
    for (let life = 0; life < 40 && !resumed; life++) {
      const [settings, memory, storage, project] = [{ user: MINE() }, {}, temp(), temp()];
      await studio({ settings, memory, storage, project }, async (s, world) => {
        world.answer = (q) => q.buttons[0];
        world.life = life;
        await Promise.race([s.say('apply', { colors: PICK, scope: 'user' }), new Promise((r) => setTimeout(r, 25))]);
      });
      if (!memory[BACKUP]?.todo || settings.user[SETTING][NIGHT]['editor.background']) continue; // not the moment we look for
      change(memory);
      await studio({ settings, memory, storage, project }, async () => { for (let i = 0; i < 20; i++) await moment(); });
      assert.equal(settings.user[SETTING][NIGHT]['editor.background'], PICK['editor.background'], `the setup ${name}, and the colors stayed half done`);
      resumed = true;
    }
    assert.ok(resumed, 'this test never found the moment between the backup and the settings');
  }
});

// ---------- What is not saved yet ----------
page('what you play with is only remembered, each part for itself, also when you close the tab', () => ({ settings: { user: MINE() } }), async (s, world) => {
  const look = { base: locked()[0].id, pattern: 'stars', colors: {} };
  await nothing(s, async () => {
    await s.say('draft', { colors: { [gold]: '#abcdef' } });
    await s.say('draft', { look });
    await s.say('draft', { vscode: { scope: 'project', colors: PICK } });
    // One broken part does not stop the others, and does not throw away what was there
    await s.say('draft', { colors: 5, look: 'x', vscode: { scope: 'nowhere', colors: PICK } });
    await s.say('draft', { colors: { [gold]: '#fedcba' }, look: { base: 'nope' }, vscode: { scope: 'user', colors: 7 } });
    await s.say('draft', { colors: null, vscode: [] });
  }, 'playing');
  await s.say('ready');
  const seen = () => [s.state.draft, s.state.smidge.draft, s.state.vscode.draft], want = [{ [gold]: '#fedcba' }, look, { scope: 'project', colors: PICK }];
  assert.deepEqual(seen(), want);
  const first = s.panel;
  world.answer = () => undefined;
  first.dispose();
  await moment();
  assert.equal(s.log.asked.length, 1, 'closing it with something unsaved says so, once');
  await s.open();
  assert.notEqual(s.panel, first);
  assert.deepEqual(seen(), want);
  // Back to what you have already: nothing is waiting any more
  await s.say('draft', { colors: {}, look: { base: 'classic', pattern: 'none', colors: {} }, vscode: { scope: 'user', colors: {} } });
  await s.say('ready');
  assert.deepEqual(seen(), [null, null, null]);
  s.log.asked.length = 0;
  s.panel.dispose();
  await moment();
  assert.deepEqual(s.log.asked, [], 'nothing to say');
});

page('after closing the tab you can still save, or open it again', () => ({ settings: { user: MINE() } }), async (s, world) => {
  await s.say('draft', { colors: { [gold]: '#abcdef' }, look: { base: 'ember' }, vscode: { scope: 'user', colors: PICK } });
  world.answer = (q) => q.buttons.find((b) => /save/i.test(b));
  s.panel.dispose();
  await moment(8);
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook?.base], [{ [gold]: '#abcdef' }, 'ember']);
  assert.equal(text(s.settings.user), text(MINE()), 'saving our own colors never touches VS Code');
  world.answer = (q) => q.buttons.find((b) => /again/i.test(b));
  await s.open();
  assert.deepEqual(s.state.vscode.draft, { scope: 'user', colors: PICK });
  const count = world.panels.length;
  s.panel.dispose();
  await moment(8);
  assert.equal(world.panels.length, count + 1, 'Open again opens it again');
});

page('odd drafts are never taken', () => ({}), async (s) => {
  await nothing(s, async () => {
    for (const x of [undefined, null, 5, 'x', true, [], [5], { evil: '#123456' }, { [gold]: 'url(x)' }, { 'editor.fontSize': '#123456' }, JSON.parse('{"__proto__":{"editor.background":"#123456"}}'), { a: 'x'.repeat(200000) }]) {
      await s.say('draft', { colors: x, look: x, vscode: x });
      for (const scope of ['user', 'project', '__proto__', x]) await s.say('draft', { vscode: { scope, colors: x } });
    }
  }, 'odd drafts');
  await s.say('ready');
  assert.doesNotMatch(text([s.state.draft, s.state.smidge.draft, s.state.vscode.draft]), /evil|url|fontSize|xxx/);
  assert.equal({}['editor.background'], undefined);
});

// ---------- Save ----------
page('Save keeps the panels and Smidge together, without a question and without touching VS Code', () => ({ settings: { user: MINE() } }), async (s) => {
  const look = { base: 'ocean', pattern: 'freckles', colors: { body: '#123456' } };
  await s.say('draft', { colors: { [gold]: '#abcdef' }, look });
  await s.say('save', { colors: { [gold]: '#abcdef' }, look });
  assert.ok(s.result.ok, text(s.result));
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook, s.state.draft, s.state.smidge.draft], [{ [gold]: '#abcdef' }, look, null, null]);
  await s.say('save', { colors: { [gold]: '#112233' } });
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook], [{ [gold]: '#112233' }, look], 'without a look, Smidge keeps his');
  assert.deepEqual([s.log.asked, s.log.config, s.memory[BEFORE]], [[], [], undefined]);
});

go('if one of the two is no good, nothing is saved', () => studio({ storage: atLevel(1), memory: { palette: { [gold]: '#111111' } } }, async (s) => {
  const good = { [gold]: '#abcdef' }, fine = { base: 'ocean', pattern: 'none', colors: {} };
  const pairs = [[good, null], [good, 'x'], [good, 5], [good, []], [good, {}], [good, { base: 'nope' }], [good, { base: '__proto__' }], ...locked().map((x) => [good, { base: x.id, pattern: 'none', colors: {} }]), [undefined, fine], [null, fine], ['x', fine], [[], fine], [5, fine]];
  for (const [colors, look] of pairs) {
    await nothing(s, () => s.say('save', { colors, look }), text([colors, look]));
    assert.ok(!s.result.ok && s.result.text, text([colors, look]));
  }
  for (const { name, level } of locked()) { await s.say('save', { colors: good, look: { base: L.LOOKS.find((x) => x.name === name).id, pattern: 'none', colors: {} } }); assert.ok(s.result.text.includes(String(level)), `it should say when ${name} opens: ${s.result.text}`); }
}));

go('a look that opens later can be saved from its level on', async () => {
  for (const { id, level } of locked()) for (const [at, allowed] of [[level - 1, false], [level, true]]) for (const way of ['save', 'look', 'dashboard']) await studio({ storage: atLevel(at) }, async (s) => {
    const look = { base: id, pattern: 'none', colors: {} };
    if (way === 'dashboard') await s.click('wearLook', id); else await s.say(way, { colors: {}, look });
    assert.equal(s.memory.smidgeLook?.base, allowed ? id : undefined, `${id} at level ${at}, ${way}`);
  });
});

page('when the memory can not be written, nothing is lost and it says so', () => ({ memory: { palette: { [gold]: '#111111' } } }), async (s, world) => {
  world.broken = true;
  await s.say('save', { colors: { [gold]: '#abcdef' }, look: { base: 'ocean' } });
  assert.ok(!s.result.ok && s.result.text);
  assert.deepEqual([s.state.palette, s.state.draft], [{ [gold]: '#111111' }, { [gold]: '#abcdef' }]);
  world.broken = false;
  await s.say('save', { colors: { [gold]: '#abcdef' }, look: { base: 'ocean' } });
  assert.deepEqual([s.result.ok, s.memory.palette, s.memory.smidgeLook.base], [true, { [gold]: '#abcdef' }, 'ocean']);
});

go('Reset only reaches its own part, and only after a yes', async () => {
  const start = () => ({ settings: { user: MINE() }, memory: { palette: { [gold]: '#abcdef' }, smidgeLook: { base: 'ember', pattern: 'stars', colors: {} } } });
  for (const [what, gone, stays] of [['reset', 'palette', 'smidgeLook'], ['resetLook', 'smidgeLook', 'palette']]) await studio(start(), async (s, world) => {
    await s.apply(PICK);
    const [settings, choices, backup] = [text(s.settings), text(s.memory[CHOICES]), text(s.memory[BACKUP])];
    for (const answer of [undefined, 'Cancel']) {
      world.answer = () => answer;
      await nothing(s, () => s.say(what), `${what}: ${answer}`);
      assert.equal(s.result.cancelled, true);
    }
    world.answer = (q) => q.buttons[0];
    await s.say(what);
    assert.ok(s.questions.at(-1).options.modal && s.result.ok, what);
    assert.deepEqual([s.memory[gone], s.memory[stays]], [undefined, start().memory[stays]], what);
    assert.deepEqual([text(s.settings), text(s.memory[CHOICES]), text(s.memory[BACKUP])], [settings, choices, backup], `${what} reached VS Code`);
  });
});

// ---------- One thing at a time ----------
page('while a question is open, the newest Save and Apply wait, and the rest is dropped', () => ({ settings: { user: MINE() } }), async (s, world) => {
  let answer;
  world.answer = (q) => (q.kind === 'info' && !answer ? new Promise((r) => { answer = r; }) : q.buttons.at(-1));
  const first = s.say('apply', { colors: { 'editor.background': '#111111' }, scope: 'user' });
  await moment();
  assert.equal(s.questions.length, 1);
  const rest = [];
  for (const color of ['#222222', '#333333']) {
    rest.push(s.say('save', { colors: { [gold]: color } }), s.say('look', { look: { base: color === '#222222' ? 'ember' : 'ocean' } }), s.say('apply', { colors: { 'editor.background': color }, scope: 'user' }));
    for (const what of ['reset', 'resetLook', 'restore', 'import', 'export']) rest.push(s.say(what, { scope: 'user', colors: {} }));
  }
  await s.say('draft', { colors: { 'dashboard.text': '#444444' } }); // playing goes on
  await moment();
  assert.deepEqual([s.questions.length, s.memory.palette, s.memory.smidgeLook, s.log.config], [1, undefined, undefined, []], 'something did not wait');
  answer(s.questions[0].buttons.at(-1));
  await Promise.all([first, ...rest]);
  await moment();
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook.base, s.memory[CHOICES]], [{ [gold]: '#333333' }, 'ocean', { 'Night Owl': { 'editor.background': '#333333' } }]);
  assert.equal(s.questions.length, 2, 'one for the first Apply and one for the last');
  assert.deepEqual(s.state.draft, { 'dashboard.text': '#444444' }, 'what you did meanwhile is still there');
  world.answer = (q) => q.buttons[0];
  assert.ok((await s.restore()).ok, 'it is stuck');
});

// ---------- The page is never believed ----------
page('odd messages do nothing, ask nothing and break nothing', () => ({ settings: { user: MINE() }, memory: { palette: { [gold]: '#111111' } } }), async (s, world) => {
  world.answer = (q) => q.buttons.at(-1);
  await s.apply(PICK);
  s.log.asked.length = 0;
  await nothing(s, async () => {
    for (const m of [null, undefined, 5, 'apply', [], {}, { do: 'apply', colors: PICK, scope: 'user' }, { type: 'do', name: 'wearPalette', value: 'forest' }, { type: 'studio-state' }]) await s.panel.webview.say(m);
    for (const what of ['Apply', 'constructor', '__proto__', 'toString', 'wearPalette', 'wearLook', 'open', 'remember', 'swap', 'closed', 'run', '', null, 5, ['apply'], { toString: () => 'apply' }]) await s.say(what, { colors: PICK, scope: 'user', value: 'forest' });
    for (const colors of [undefined, null, 5, 'x', true, [], [PICK], { a: 'x'.repeat(200000) }, Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`x${i}`, '#123456']))]) { await s.say('apply', { colors, scope: 'user' }); assert.ok(!s.result.ok, text(colors)?.slice(0, 60)); }
  }, 'odd messages');
  assert.deepEqual(s.log.asked, []);
  assert.equal({}.polluted, undefined);
});

page('only known colors get into the settings, whatever the page sends', () => ({ settings: { user: { [THEME]: 'Night Owl' } } }), async (s) => {
  const evil = { 'editor.background': '#0B0914', 'editor.foreground': 'red', 'statusBar.background': 'url(x)', 'editor.fontSize': '#123456', '[Monokai]': { 'editor.background': '#123456' }, 'workbench.colorTheme': '#123456', 'security.workspace.trust.enabled': false, evil: '#123456' };
  await s.apply(JSON.parse(text(evil).replace('{', '{"__proto__":{"evil":"#123456"},')));
  const known = new Set(W.COLORS.map((c) => c.id));
  assert.deepEqual(Object.keys(s.settings.user).filter((k) => ![THEME, SETTING].includes(k)), []);
  for (const [id, color] of Object.entries(s.settings.user[SETTING]?.[NIGHT] ?? {})) assert.ok(known.has(id) && /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(color), `${id}: ${color}`);
  assert.doesNotMatch(text([s.settings, s.memory, s.questions]), /evil|url|fontSize|trust|Monokai/);
});

page('a color that must stay see-through does, and the question says so', () => ({ settings: { user: { [THEME]: 'Night Owl' } } }), async (s) => {
  const id = W.COLORS.find((c) => c.alpha === 'must' && !c.follows).id;
  await s.apply({ [id]: '#ff0000' });
  assert.match(s.questions[0].options.detail, /see-through/);
  assert.match(s.settings.user[SETTING][NIGHT][id], /^#ff0000[0-9a-e]/);
});

// ---------- The clipboard ----------
page('Copy only ever writes a color, and Paste never tells the page what else is on your clipboard', () => ({}), async (s, world) => {
  const pasted = () => s.panel.webview.heard.filter((m) => m.type === 'studio-paste');
  await nothing(s, async () => {
    for (const [raw, want] of [['#ABCDEF', '#abcdef'], ['#abc', '#aabbcc'], ['#11223344', '#11223344']]) { await s.say('copy', { color: raw }); assert.equal(world.clipboard, want); }
    assert.equal(s.log.copied.length, 3);
    for (const raw of [undefined, null, 5, '', 'red', '#12', 'rm -rf /', '#abcdef; rm -rf /', '#abcdef\nevil', ['#abcdef'], { toString: () => '#abcdef' }, 'x'.repeat(100000)]) await s.say('copy', { color: raw });
    assert.equal(s.log.copied.length, 3, `it copied ${text(s.log.copied.slice(3))}`);

    for (const [clip, list, id, want] of [['#ABCDEF', 'panels', gold, '#abcdef'], [' #abcdef\r\n', 'vscode', 'editor.background', '#abcdef'], ['#11223344', 'vscode', 'list.activeSelectionBackground', '#11223344'], ['#123', 'smidge', 'body', '#112233']]) {
      world.clipboard = clip;
      await s.say('paste', { list, id });
      assert.deepEqual(pasted().at(-1), { type: 'studio-paste', list, id, color: want });
    }
    const secret = 'hunter2-my-password';
    for (const clip of [secret, `#abcdef ${secret}`, `${secret} #abcdef`, `#abcdef\n${secret}`, '', '#', 'red', '#12345', `#${secret}`, 'x'.repeat(5e6)]) for (const [list, id] of [['panels', gold], ['vscode', 'editor.background'], ['smidge', 'body']]) {
      world.clipboard = clip;
      await s.say('paste', { list, id });
      assert.deepEqual(pasted().at(-1), { type: 'studio-paste', list, id, color: null }, clip.slice(0, 40));
    }
    assert.ok(!text(s.panel.webview.heard).includes('hunter2') && !text(s.log.errors).includes('hunter2'));

    const [reads, answers] = [s.log.pasted, pasted().length];
    for (const [list, id] of [['panels', 'evil'], ['panels', 'editor.background'], ['vscode', gold], ['nope', gold], ['__proto__', gold], ['constructor', 'name'], [undefined, gold], [['panels'], gold], ['panels', '__proto__'], ['panels', undefined], ['panels', { id: gold }]]) await s.say('paste', { list, id });
    assert.deepEqual([s.log.pasted, pasted().length], [reads, answers], 'for a place that does not exist nobody reads your clipboard');
  }, 'the clipboard');
  world.noClipboard = true;
  await s.say('paste', { list: 'panels', id: gold });
  await s.say('copy', { color: '#abcdef' });
  world.noClipboard = false;
  await s.say('ready');
  assert.ok(s.state);
});

page('nobody reads your clipboard unless you press Paste', () => ({ settings: { user: MINE() } }), async (s) => {
  await s.apply(PICK);
  await s.say('save', { colors: { [gold]: '#abcdef' } });
  await s.click('wearPalette', 'forest');
  assert.deepEqual([s.log.pasted, s.log.copied], [0, []]);
});

// ---------- The dashboard ----------
const strip = (colors) => { const all = P.resolve(colors); return new Set(Object.values(all)); };
page('the dashboard hears which palettes and looks there are, and which one is worn', () => ({ storage: atLevel(3), settings: { user: MINE() } }), async (s) => {
  const t = await s.click('nothing');
  assert.deepEqual(Object.keys(t).sort(), ['look', 'looks', 'ownLook', 'ownPalette', 'palette', 'palettes', 'vscode']);
  assert.deepEqual(t.palettes.map(({ id, name, about }) => ({ id, name, about })), P.PRESETS.map(({ id, name, about }) => ({ id, name, about })));
  for (const [i, p] of t.palettes.entries()) { assert.equal(p.strip.length, 5); for (const c of p.strip) assert.ok(strip(P.PRESETS[i].colors).has(c), `${p.name}: ${c}`); }
  assert.equal(new Set(t.palettes.map((p) => text(p.strip))).size, P.PRESETS.length, 'two look the same');
  assert.deepEqual(t.looks.map(({ id, name, level, open }) => ({ id, name, level, open })), L.LOOKS.map(({ id, name, level }) => ({ id, name, level, open: level <= 3 })));
  assert.equal(t.looks[0].look, null, 'the classic Smidge needs nothing');
  for (const x of t.looks.slice(1)) assert.deepEqual(x.look, copy(L.wornLook({ base: x.id })), x.name);
  assert.deepEqual([t.palette, t.look, t.ownPalette, t.ownLook, t.vscode], ['original', 'classic', null, null, { theme: 'Night Owl', colors: 0, backup: false }]);
  await s.apply(PICK);
  await s.apply({ 'editor.background': '#111111', 'panel.background': '#222222' }, 'project');
  await s.click('nothing');
  assert.deepEqual(s.themes.vscode, { theme: 'Night Owl', colors: 3, backup: true });
});

page('the Lobby hears it too, Smidge\'s own panel does not, and nobody hears it twice', () => ({}), async (s, world) => {
  const count = (web) => web.heard.filter((m) => m.type === 'themes').length;
  const [board, friend] = [s.board = await world.side('dashboard'), await world.side('mascot')];
  await world.arcade.actions.openLobby();
  const lobby = world.panels.find((p) => p.type !== STUDIO);
  await lobby.webview.say({ type: 'ready' });
  await s.click('wearPalette', 'forest');
  for (const web of [board, lobby.webview]) assert.equal(web.heard.filter((m) => m.type === 'themes').at(-1).palette, 'forest');
  assert.equal(count(friend), 0);
  const before = count(board);
  for (let i = 0; i < 5; i++) await s.click('nothing');
  await s.say('draft', { colors: { [gold]: '#abcdef' } });
  assert.equal(count(board), before);
});

page('one click there wears a ready palette or look at once, and never touches VS Code', () => ({ settings: { user: MINE() } }), async (s) => {
  for (const { id, colors } of P.PRESETS) {
    const t = await s.click('wearPalette', id);
    assert.equal(t.palette, id);
    assert.deepEqual(P.resolve(s.memory.palette), P.resolve(colors));
    assert.deepEqual(s.state.palette, P.cleanPalette(colors), 'the open Studio did not hear it');
  }
  for (const { id } of L.LOOKS.filter((x) => x.level === 1)) assert.equal((await s.click('wearLook', id)).look, id);
  assert.deepEqual([s.log.config, s.log.asked, s.memory[BEFORE]], [[], [], undefined], 'nothing of your own was there to put aside');
  assert.equal(text(s.settings.user), text(MINE()));
});

page('your own colors and look are put aside first, and come back with one click', () => {
  return { memory: { palette: { [gold]: '#abcdef' }, smidgeLook: { base: 'ember', pattern: 'none', colors: { body: '#123456' } } } };
}, async (s) => {
  const [palette, look] = [copy(s.memory.palette), copy(s.memory.smidgeLook)];
  let t = await s.click('nothing');
  assert.deepEqual([t.palette, t.look], ['own', 'own']);
  const [ownPalette, ownLook] = [t.ownPalette, t.ownLook];
  assert.ok(ownPalette.length === 5 && ownLook.colors.body === '#123456', text([ownPalette, ownLook]));
  for (const id of ['forest', 'ember', 'original']) t = await s.click('wearPalette', id);
  for (const id of ['ocean', 'classic']) t = await s.click('wearLook', id);
  assert.deepEqual([t.palette, t.look, t.ownPalette, t.ownLook], ['original', 'classic', ownPalette, ownLook]);
  assert.deepEqual(s.memory[BEFORE], { palette, look }, 'both are kept, and a second click does not lose them');
  t = await s.click('wearPalette', 'own');
  assert.deepEqual([t.palette, s.memory.palette, s.memory.smidgeLook], ['own', palette, undefined], 'only the colors');
  await s.click('wearLook', 'own');
  assert.deepEqual(s.memory.smidgeLook, look);
});

page('"own" never swaps colors you wear now for older ones', () => ({ memory: { palette: { [gold]: '#abcdef' }, smidgeLook: { base: 'ember', pattern: 'none', colors: { body: '#123456' } } } }), async (s) => {
  await s.click('wearPalette', 'forest');
  await s.click('wearLook', 'ocean');
  const newer = { [gold]: '#fedcba' }, look = { base: 'ocean', pattern: 'none', colors: { body: '#654321' } };
  await s.say('save', { colors: newer, look });
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook], [newer, look]);
  await s.click('wearPalette', 'own');
  await s.click('wearLook', 'own');
  assert.deepEqual([s.memory.palette, s.memory.smidgeLook], [newer, look], 'the newer ones are gone, and nothing remembers them');
});

page('unknown palettes, looks and tabs do nothing', () => ({ memory: { palette: { [gold]: '#abcdef' } } }), async (s) => {
  await s.click('nothing');
  await nothing(s, async () => {
    for (const x of [undefined, null, '', 'nope', '__proto__', 'constructor', 5, {}, [], ['forest'], { id: 'forest', colors: {} }, { toString: () => 'forest' }, 'Forest', ' forest']) for (const name of ['wearPalette', 'wearLook']) await s.click(name, x);
  }, 'unknown names');
  for (const { id } of locked()) await nothing(s, () => s.click('wearLook', id), `${id} is locked`);
  assert.ok(s.log.asked.every((q) => q.kind === 'error' && !q.options.modal), text(s.log.asked));
});

page('the dashboard opens Theme Studio at the right part', () => ({}), async (s, world) => {
  const heard = () => s.panel.webview.heard.filter((m) => m.type === 'studio-tab').map((m) => m.tab);
  for (const tab of ['themes', 'panels', 'vscode', 'smidge', 'files']) await s.click('themeStudio', tab);
  assert.deepEqual(heard(), ['themes', 'panels', 'vscode', 'smidge', 'files']);
  for (const odd of [undefined, 'nope', '__proto__', 5, {}, ['themes'], '<img src=x>']) await s.click('themeStudio', odd);
  assert.equal(heard().length, 5);
  assert.equal(world.panels.filter((p) => p.type === STUDIO).length, 1);
  s.panel.dispose();
  await s.click('themeStudio', 'vscode');
  await s.say('ready');
  assert.equal(s.state.tab, 'vscode', 'a new page has to know it too');
  checkPage(s.panel.webview.html);
  s.panel.dispose();
  await s.click('themeStudio', '"><script>evil');
  assert.ok(!s.panel.webview.html.includes('evil'));
});

go('damaged colors that were put aside do no harm', async () => {
  for (const raw of [5, 'x', [], { palette: 5, look: 5 }, { palette: { evil: 'url(x)' }, look: { base: 'nope', evil: 1 } }, { palette: [], look: [] }, JSON.parse('{"__proto__":{"palette":{"dashboard.gold":"#123456"}}}')]) await studio({ memory: { [BEFORE]: raw } }, async (s) => {
    const t = await s.click('wearPalette', 'own');
    await s.click('wearLook', 'own');
    assert.doesNotMatch(text([t, s.memory.palette, s.memory.smidgeLook]), /evil|url|nope/);
    assert.equal((await s.click('wearPalette', 'forest')).palette, 'forest');
  });
});

page('when the memory can not be written, the dashboard says it and you keep what you wear', () => ({ memory: { palette: { [gold]: '#abcdef' } } }), async (s, world) => {
  await s.click('nothing');
  world.broken = true;
  await nothing(s, () => s.click('wearPalette', 'forest'), 'a broken memory');
  world.broken = false;
  assert.ok(s.log.asked.some((q) => q.kind === 'error' && q.message.length > 15));
  assert.equal(s.themes.palette, 'own');
  assert.equal((await s.click('wearPalette', 'forest')).palette, 'forest');
  assert.deepEqual(s.memory[BEFORE].palette, { [gold]: '#abcdef' });
});

// ---------- Shades ----------
go('every color that follows another one has a shade that fits, and nothing you chose is touched', () => {
  const byId = new Map(W.COLORS.map((c) => [c.id, c])), following = W.COLORS.filter((c) => c.follows);
  assert.deepEqual(following.filter((c) => !Object.hasOwn(S.STEPS, c.id)).map((c) => c.id), [], 'nobody says how these follow');
  assert.deepEqual(Object.keys(S.STEPS).filter((id) => !byId.get(id)?.follows), [], 'these follow nothing');
  for (const main of new Set(following.map((c) => c.follows))) for (const color of ['#000000', '#ffffff', '#1d1230', '#ff000080', '#12345601']) {
    const own = W.color(color, byId.get(main).alpha);
    if (!own) continue;
    const chosen = Object.freeze({ [main]: own }), out = S.follow(chosen, W.COLORS);
    assert.deepEqual(Object.keys(out).sort(), following.filter((c) => c.follows === main).map((c) => c.id).sort(), main);
    for (const [id, x] of Object.entries(out)) assert.equal(W.color(x, byId.get(id).alpha), x, `${id} from ${main} ${own}: ${x} is not taken`);
    assert.deepEqual(copy(W.check({ ...chosen, ...out })), { ...chosen, ...out }, 'src/workbench.js would change it');
  }
  assert.deepEqual(S.follow({}, W.COLORS), {});
  const [one] = following, chosen = { [one.follows]: '#112233', [one.id]: '#445566' };
  assert.ok(!Object.hasOwn(S.follow(chosen, W.COLORS), one.id), 'what you chose yourself stays');
});

go('with the usual colors the words that follow can be read', () => {
  for (const [back, words] of [['#0b0914', '#eae4ff'], ['#ffffff', '#1f1f22'], ['#1e1e1e', '#d4d4d4']]) {
    const out = S.follow({ 'sideBar.background': back, foreground: words, 'editor.background': back, 'editor.foreground': words }, W.COLORS);
    for (const [id, on] of [['sideBar.foreground', back], ['tab.activeForeground', out['tab.activeBackground']], ['input.foreground', out['input.background']], ['menu.foreground', out['menu.background']], ['quickInput.foreground', out['quickInput.background']], ['notifications.foreground', out['notifications.background']], ['button.secondaryForeground', out['button.secondaryBackground']]]) {
      assert.ok(P.contrast(out[id].slice(0, 7), on.slice(0, 7)) >= 4.5, `${id} ${out[id]} on ${on}: ${P.contrast(out[id].slice(0, 7), on.slice(0, 7)).toFixed(2)}`);
    }
  }
});

go('the shades of the panels and of Smidge keep their step, and the same main color changes nothing', () => {
  const parts = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), sum = (c) => parts(c).reduce((a, b) => a + b, 0);
  for (const [main, shade] of [['#2f56b8', '#24449a'], ['#2f56b8', '#6a92f0'], ['#7430b4', '#511e87'], ['#ffd166', '#ffe39a'], ['#000000', '#222222'], ['#ffffff', '#dddddd']]) {
    assert.equal(S.step(main, shade, main), shade);
    for (const next of ['#d9572b', '#808080', '#000000', '#ffffff', '#00ff00']) {
      const out = S.step(main, shade, next);
      assert.match(out, /^#[0-9a-f]{6}$/, `${main} ${shade} ${next}: ${out}`);
      if (sum(shade) > sum(main)) assert.ok(sum(out) >= sum(next), 'a lighter shade became darker'); else assert.ok(sum(out) <= sum(next), 'a darker shade became lighter');
    }
    assert.notEqual(S.step(main, shade, '#808080'), '#808080', 'there is no step any more');
  }
});
