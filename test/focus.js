// Tests for Festival Focus Mode: the game gets the whole window, and afterwards everything is as it was.
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT, part, withArcade } = require('./fake-vscode');
const { Focus } = part('focus') ?? {};
const go = Focus ? test : test.skip;

const CLOSE = { side: 'workbench.action.closeSidebar', aux: 'workbench.action.closeAuxiliaryBar', panel: 'workbench.action.closePanel' };
const OPEN = { side: 'workbench.action.focusSideBar', aux: 'workbench.action.focusAuxiliaryBar', panel: 'workbench.action.focusPanel' };
const BIG = 'workbench.action.toggleMaximizeEditorGroup';
const LAYOUT = ['vscode.getEditorLayout', 'vscode.setEditorLayout'];
const ALL = [...Object.values(CLOSE), ...Object.values(OPEN), BIG, ...LAYOUT];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The window of VS Code in numbers: two side bars, a panel and editor groups next to each other. The game is in the group "game".
// Closing something gives its room to the groups, but the game only sees that after "delay" milliseconds.
function fakeWindow({ side = true, aux = true, panel = true, groups = [1], game = 0, delay = 0, missing = [], broken = [], silent = false } = {}) {
  const w = { open: { side, aux, panel }, groups: [...groups], big: false, keyboard: 'game', ran: [], silent, gone: false };
  const WIDE = 1600 - 48, HIGH = 900 - 57;
  const size = () => {
    const wide = WIDE - (w.open.side ? 300 : 0) - (w.open.aux ? 280 : 0);
    const share = w.big ? 1 : w.groups[game] / w.groups.reduce((a, b) => a + b, 0);
    return { w: Math.round(wide * share), h: HIGH - (w.open.panel ? 250 : 0) };
  };
  let seen = size();
  const changed = () => { const now = size(); if (delay) setTimeout(() => { seen = now; }, delay); else seen = now; };
  w.known = ALL.filter((x) => !missing.includes(x));
  w.run = async (name, ...args) => {
    w.ran.push(name);
    if (missing.includes(name)) throw new Error(`command '${name}' not found`);
    if (broken.includes(name)) throw new Error('it broke');
    for (const [bar, command] of Object.entries(CLOSE)) if (name === command) { w.open[bar] = false; changed(); }
    for (const [bar, command] of Object.entries(OPEN)) if (name === command) { w.open[bar] = true; w.keyboard = bar; changed(); }
    if (name === BIG && w.groups.length > 1) { w.big = !w.big; changed(); }
    if (name === LAYOUT[0]) return { orientation: 0, groups: w.groups.map((x) => ({ size: x * 1000 })) };
    if (name === LAYOUT[1]) { w.groups = args[0].groups.map((x) => x.size / 1000); changed(); }
  };
  w.byHand = (change) => { change(w); changed(); };
  w.measure = async () => (w.silent || w.gone ? null : { ...seen });
  w.now = () => ({ open: { ...w.open }, groups: [...w.groups], big: w.big });
  w.changes = [];
  w.reveals = 0;
  w.focus = () => new Focus({ run: w.run, known: async () => w.known, measure: w.measure, reveal: () => { w.reveals++; w.keyboard = 'game'; }, onChange: (on) => w.changes.push(on) });
  return w;
}
const full = { side: false, aux: false, panel: false };

describe('Focus Mode by itself', { concurrency: true }, () => {
  for (const [side, aux, panel] of [[1, 1, 1], [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 0], [0, 1, 1]].map((x) => x.map(Boolean))) {
    go(`only what was open comes back: side ${side}, second side ${aux}, panel ${panel}`, async () => {
      const w = fakeWindow({ side, aux, panel });
      const before = w.now();
      const focus = w.focus();
      assert.equal(focus.on, false);
      await focus.enter();
      assert.equal(focus.on, true);
      assert.deepEqual(w.open, full);
      await focus.leave();
      assert.equal(focus.on, false);
      assert.deepEqual(w.now(), before);
      assert.deepEqual([w.changes, w.keyboard], [[true, false], 'game']);
      assert.ok(!w.ran.includes(BIG), 'one group is already as big as it can be');
      assert.ok(!w.ran.includes('vscode.setEditorLayout'), 'nothing changed, so there is nothing to put back');
    });
  }

  for (const groups of [[0.7, 0.3], [0.2, 0.5, 0.3]]) for (const game of [0, groups.length - 1]) {
    go(`${groups.length} groups keep their own widths, with the game in number ${game + 1}`, async () => {
      const w = fakeWindow({ groups, game, aux: false });
      const before = w.now();
      const focus = w.focus();
      await focus.enter();
      assert.deepEqual([w.big, w.open], [true, full]);
      const start = w.ran.length;
      await focus.leave();
      assert.deepEqual(w.now(), before);
      const back = w.ran.slice(start);
      assert.ok(back.indexOf(BIG) >= 0 && back.indexOf(BIG) < back.indexOf(OPEN.side), 'the groups come first, then the bars');
    });
  }

  go('a slow window is waited for', async () => {
    const w = fakeWindow({ delay: 250, aux: false });
    const before = w.now();
    const focus = w.focus();
    await focus.enter();
    await focus.leave();
    assert.deepEqual(w.now(), before);
  });

  go('without an answer from the game nothing is guessed', async () => {
    const w = fakeWindow({ silent: true, side: false });
    const focus = w.focus();
    await focus.enter();
    await focus.leave();
    assert.equal(w.open.side, false, 'a bar that was closed was opened');
    assert.deepEqual([focus.on, w.changes], [false, [true, false]]);
  });

  for (const how of ['missing', 'broken']) for (const bar of Object.keys(CLOSE)) {
    go(`${how}: the command that closes ${bar} is skipped, and the rest works`, async () => {
      const w = fakeWindow({ [how]: [CLOSE[bar]] });
      const before = w.now();
      const focus = w.focus();
      await focus.enter();
      assert.deepEqual([focus.on, w.open], [true, { ...full, [bar]: true }]);
      const named = JSON.stringify([...focus.missing]);
      assert.notEqual(named, '[]', 'nobody hears that a part was skipped');
      if (how === 'missing') assert.ok(!w.ran.includes(CLOSE[bar]), 'a command that is not there must not be called');
      await focus.leave();
      assert.deepEqual(w.now(), before);
    });
  }

  for (const [name, options] of [['opening again', { broken: [OPEN.side] }], ['making a group big', { broken: [BIG], groups: [0.6, 0.4] }], ['making a group big (gone)', { missing: [BIG], groups: [0.6, 0.4] }], ['reading the layout', { broken: [LAYOUT[0]], groups: [0.6, 0.4] }], ['reading the layout (gone)', { missing: LAYOUT }], ['everything', { missing: ALL }], ['everything breaks', { broken: ALL }]]) {
    go(`trouble with ${name} never leaves you stuck`, async () => {
      const w = fakeWindow(options);
      const before = w.now();
      const focus = w.focus();
      await focus.enter();
      await focus.leave();
      assert.deepEqual([focus.on, w.big, w.changes.at(-1) ?? false], [false, false, false]);
      for (const bar of ['aux', 'panel']) assert.equal(w.open[bar], before.open[bar], bar);
      if (!options.broken?.includes(OPEN.side)) assert.deepEqual(w.now(), before);
    });
  }

  go('commands that throw right away, or no list of commands, are no problem either', async () => {
    const w = fakeWindow();
    const focus = new Focus({ run: () => { throw new Error('no'); }, known: () => { throw new Error('no'); }, measure: async () => { throw new Error('no'); }, reveal() {}, onChange() {} });
    await focus.enter();
    await focus.leave();
    await focus.closed();
    assert.equal(focus.on, false);
    assert.deepEqual(w.ran, []);
  });

  go('entering twice and leaving without entering do nothing', async () => {
    const w = fakeWindow();
    const before = w.now();
    const focus = w.focus();
    await focus.leave();
    await focus.closed();
    assert.deepEqual([w.ran, w.reveals, w.changes], [[], 0, []]);
    await focus.enter();
    const { length } = w.ran;
    await focus.enter();
    assert.equal(w.ran.length, length);
    await focus.leave();
    assert.deepEqual(w.now(), before, 'the second time must not write down the empty window as the normal one');
    const end = w.ran.length;
    await focus.leave();
    await focus.closed();
    assert.equal(w.ran.length, end);
  });

  go('impatient clicks are done one after the other', async () => {
    const w = fakeWindow({ groups: [0.7, 0.3], delay: 30 });
    const before = w.now();
    const focus = w.focus();
    await Promise.all([focus.enter(), focus.leave(), focus.enter(), focus.enter(), focus.leave(), focus.leave()]);
    assert.equal(focus.on, false);
    assert.deepEqual(w.now(), before);
    for (let i = 1; i < w.changes.length; i++) assert.notEqual(w.changes[i], w.changes[i - 1], 'on and off must take turns');
  });

  go('ten times in and out leaves no trace', async () => {
    const w = fakeWindow({ groups: [0.7, 0.3], delay: 5 });
    const before = w.now();
    const focus = w.focus();
    for (let i = 0; i < 10; i++) {
      await focus.enter();
      assert.deepEqual([w.open, w.big], [full, true], `time ${i + 1}`);
      await focus.leave();
      assert.deepEqual(w.now(), before, `time ${i + 1}`);
    }
    assert.equal(w.changes.length, 20);
  });

  go('a bar you open yourself meanwhile is not taken away again', async () => {
    const w = fakeWindow({ aux: false });
    const focus = w.focus();
    await focus.enter();
    w.byHand((x) => { x.open.side = true; x.open.aux = true; }); // one that was open, and one that was not
    await focus.leave();
    assert.deepEqual(w.open, { side: true, aux: true, panel: true });
    await focus.enter(); // and the next time counts from how it is now
    await focus.leave();
    assert.deepEqual(w.open, { side: true, aux: true, panel: true });
  });

  go('a new editor group stays when you leave', async () => {
    const w = fakeWindow({ groups: [0.7, 0.3] });
    const focus = w.focus();
    await focus.enter();
    w.byHand((x) => { x.groups = [0.4, 0.3, 0.3]; });
    await focus.leave();
    assert.deepEqual([w.groups, w.ran.includes('vscode.setEditorLayout')], [[0.4, 0.3, 0.3], false], 'the old layout would close a group');
    assert.equal(w.big, false);
  });

  go('closing the game puts everything back, without asking the game anything', async () => {
    const w = fakeWindow({ groups: [0.7, 0.3] });
    const before = w.now();
    const focus = w.focus();
    await focus.enter();
    w.gone = true;
    let asked = 0;
    const measure = w.measure;
    w.measure = async () => { asked++; return measure(); };
    const reveals = w.reveals;
    await focus.closed();
    assert.deepEqual([focus.on, w.now(), w.reveals, w.changes.at(-1)], [false, before, reveals, false]);
    assert.equal(asked, 0);
  });

  go('closing the game in the middle of entering leaves nothing half done', async () => {
    const w = fakeWindow({ groups: [0.7, 0.3], delay: 40 });
    const focus = w.focus();
    const entering = focus.enter();
    while (!w.ran.includes(CLOSE.aux)) await sleep(5);
    w.gone = true;
    await focus.closed();
    await entering;
    await sleep(100);
    assert.deepEqual([focus.on, w.big, w.open.side, w.changes.at(-1) ?? false], [false, false, true, false]);
    const { length } = w.ran;
    await sleep(700);
    assert.equal(w.ran.length, length, 'something still goes on');
  });

  go('it only ever uses these commands of VS Code', async () => {
    const w = fakeWindow({ groups: [0.7, 0.3] });
    const focus = w.focus();
    await focus.enter();
    await focus.leave();
    assert.deepEqual(w.ran.filter((x) => !ALL.includes(x)), []);
    const code = fs.readFileSync(path.join(ROOT, 'src', 'focus.js'), 'utf8').replace(/\/\/.*$/gm, '');
    assert.ok(!/toggleZenMode|toggleFullScreen|getConfiguration|require\(['"]vscode/.test(code));
  });
});

// ---------- The whole add-on ----------
const ON = 'cursedArcade.focusOn', OFF = 'cursedArcade.focusOff', FULL = 'cursedArcade.fullScreen';
const GAME = 'cursedArcade.festival';
const gameOf = (world) => world.panels.filter((x) => x.type === GAME && !x.closed).at(-1);
const heard = (panel, type) => panel.webview.heard.filter((m) => m.type === type);
const context = (world) => world.log.ran.filter(([name, key]) => name === 'setContext' && key === 'cursedArcade.focused').at(-1)?.[2];

// The add-on in a pretend VS Code with a pretend window. Its game answers when it is asked for its size
const inWindow = (options, run) => withArcade(options.vscode, async (world) => {
  const w = fakeWindow(options);
  world.run = (name, ...args) => (ALL.includes(name) ? w.run(name, ...args) : undefined);
  world.known = w.known;
  const { createWebviewPanel } = world.vscode.window;
  world.vscode.window.createWebviewPanel = (...args) => {
    const panel = createWebviewPanel(...args);
    if (args[0] === GAME) panel.webview.reply = async (m, web) => { if (m.type === 'festival-measure') { const size = await w.measure(); if (size) web.say({ type: 'festival-size', n: m.n, ...size }); } };
    return panel;
  };
  await run(world, w);
});

go('the commands and the buttons in the title of the tab are there', () => withArcade({}, async (world) => {
  const { contributes } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const command = (id) => contributes.commands.find((x) => x.command === id);
  for (const id of [ON, OFF, FULL]) {
    assert.ok(command(id)?.title, id);
    assert.equal(command(id).category, contributes.commands[0].category, 'all commands stand together in the list');
    assert.equal(typeof world.commands[id], 'function', id);
  }
  assert.deepEqual([command(ON).icon, command(OFF).icon], ['$(screen-full)', '$(screen-normal)']);
  const menu = (id) => contributes.menus['editor/title'].filter((x) => x.command === id);
  for (const id of [ON, OFF, FULL]) assert.ok(menu(id).length === 1 && menu(id)[0].when.includes(`activeWebviewPanelId == '${GAME}'`), id);
  assert.match(menu(ON)[0].when, /!cursedArcade\.focused/);
  assert.match(menu(OFF)[0].when, /(?<!!)cursedArcade\.focused/);
  assert.match(menu(ON)[0].group, /^navigation/);
  assert.match(menu(OFF)[0].group, /^navigation/, 'the way out has to be in plain sight');
  assert.doesNotMatch(menu(FULL)[0].group ?? '', /^navigation/);
  assert.ok(!(contributes.keybindings ?? []).some((x) => [ON, OFF, FULL].includes(x.command)));
  assert.equal(context(world), false, 'after a restart the window is a normal one');
}));

go('opening the game stays a normal opening', () => inWindow({}, async (world, w) => {
  await world.commands[GAME]();
  await sleep(50);
  assert.deepEqual([w.ran, world.panels.length, context(world)], [[], 1, false]);
}));

go('in, out, and the game stays the same one', () => inWindow({ groups: [0.7, 0.3], aux: false }, async (world, w) => {
  const before = w.now();
  await world.commands[ON](); // no game is open yet
  const panel = gameOf(world);
  assert.deepEqual([w.open, w.big, context(world)], [full, true, true]);
  assert.equal(heard(panel, 'festival-focus').at(-1)?.on, true);
  const { html } = panel.webview;
  const listeners = panel.webview.listeners.length;
  await world.commands[OFF]();
  assert.deepEqual([w.now(), context(world), heard(panel, 'festival-focus').at(-1).on], [before, false, false]);
  assert.ok(panel.revealed > 0, 'the keyboard belongs back in the game');
  for (let i = 0; i < 3; i++) { await world.commands[ON](); await world.commands[OFF](); }
  assert.deepEqual([world.panels.length, panel.webview.html === html, panel.webview.listeners.length], [1, true, listeners], 'not a second game, and not the same game loaded again');
  assert.deepEqual(w.now(), before);
  assert.deepEqual(world.log.config, []);
  assert.deepEqual(world.log.ran.map(([name]) => name).filter((name) => !ALL.includes(name) && name !== 'setContext'), []);
}));

go('the button in the game does the same, and odd messages do nothing', () => inWindow({}, async (world, w) => {
  await world.commands[GAME]();
  const panel = gameOf(world);
  const say = (m) => panel.webview.say(m);
  for (const want of [undefined, null, 1, 0, 'true', 'false', {}, []]) await say({ type: 'festival-focus', want });
  for (const m of [{ type: 'festival-focus' }, { type: 'festival-focus', on: true }, { type: 'festival-size' }, { type: 'festival-size', n: 1, w: 9999, h: 9999 }, { type: 'festival-size', n: 'x', w: 'wide', h: null }, { type: 'festival-command', command: BIG }, null, 'festival-focus', []]) await say(m);
  await sleep(50);
  assert.deepEqual([w.ran, context(world)], [[], false]);
  const until = async (on) => { for (let i = 0; i < 100 && context(world) !== on; i++) await sleep(50); assert.equal(context(world), on); };
  await say({ type: 'festival-focus', want: true });
  await until(true);
  for (let i = 0; i < 40 && w.open.panel; i++) await sleep(50);
  assert.deepEqual(w.open, full);
  await say({ type: 'festival-focus', want: false });
  await until(false);
  for (let i = 0; i < 40 && !w.open.panel; i++) await sleep(50);
  assert.deepEqual(w.open, { side: true, aux: true, panel: true });
}));

go('made-up sizes from the page can not open a bar that was closed', () => inWindow({ side: false, aux: false, panel: false }, async (world, w) => {
  await world.commands[GAME]();
  const { webview } = gameOf(world);
  let n = 0;
  webview.reply = (m, web) => { if (m.type !== 'festival-measure') return; for (const [i, wide] of ['9999', NaN, Infinity, -5, null, {}, 1e12].entries()) web.say({ type: 'festival-size', n: m.n + (i % 2), w: wide, h: wide }); n++; };
  await world.commands[ON]();
  await world.commands[OFF]();
  assert.ok(n > 0);
  assert.deepEqual(w.open, full);
}));

go('a game that never answers does not hang the button', { timeout: 15000 }, () => inWindow({ silent: true }, async (world) => {
  await world.commands[ON]();
  assert.equal(context(world), true);
  await world.commands[OFF]();
  assert.equal(context(world), false);
}));

go('closing the tab puts the window back, and the next game starts normal', () => inWindow({ groups: [0.6, 0.4] }, async (world, w) => {
  const before = w.now();
  await world.commands[ON]();
  const old = gameOf(world);
  w.gone = true;
  old.dispose();
  for (let i = 0; i < 40 && JSON.stringify(w.now()) !== JSON.stringify(before); i++) await sleep(50);
  assert.deepEqual([w.now(), context(world)], [before, false]);
  w.gone = false;
  const start = w.ran.length;
  await world.commands[GAME]();
  const fresh = gameOf(world);
  await sleep(50);
  assert.deepEqual([world.panels.length, w.ran.length, fresh !== old, fresh.revealed], [2, start, true, 0]);
  await world.commands[ON]();
  await world.commands[OFF]();
  assert.deepEqual(w.now(), before);
}));

go('leaving without a game, or without having entered, does nothing', () => inWindow({}, async (world, w) => {
  await world.commands[OFF]();
  assert.deepEqual([world.panels.length, w.ran], [0, []]);
}));

go('what this VS Code can not do is said once, in plain words', () => inWindow({ missing: [CLOSE.aux, BIG], groups: [0.6, 0.4] }, async (world, w) => {
  for (let i = 0; i < 3; i++) { await world.commands[ON](); await world.commands[OFF](); }
  assert.equal(world.log.asked.length, 1, JSON.stringify(world.log.asked.map((x) => x.message)));
  const { message, options } = world.log.asked[0];
  assert.ok(!options.modal && !/workbench\.|undefined|Error/.test(message), message);
  assert.deepEqual(w.open, { side: true, aux: true, panel: true });
}));

go('full screen is only ever switched when you ask for it', () => inWindow({}, async (world) => {
  const times = () => world.log.ran.filter(([name]) => name === 'workbench.action.toggleFullScreen').length;
  await world.commands[ON]();
  await world.commands[OFF]();
  assert.equal(times(), 0);
  await world.commands[FULL]();
  assert.equal(times(), 1);
  await world.commands[GAME]();
  await gameOf(world).webview.say({ type: 'festival-fullscreen' });
  assert.equal(times(), 2);
  assert.ok(!gameOf(world).webview.heard.some((m) => /full/i.test(m.type)), 'nobody knows whether it is on, so nobody may say so');
}));

go('scores are still saved, also in Focus Mode', () => inWindow({}, async (world) => {
  await world.commands[ON]();
  await gameOf(world).webview.say({ type: 'festival-save', data: { settings: {}, bests: { hard: { score: 1200 } } } });
  await sleep(50);
  assert.equal(world.memory.festival.bests.hard.score, 1200);
  assert.deepEqual(Object.keys(world.memory).filter((k) => /focus/i.test(k)), [], 'Focus Mode is not remembered');
}));
