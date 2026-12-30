// Runs all tests of the add-on:   node test/unit.js
// The tests in this file are the quick ones for the parts that don't need a VS Code window. The others are in the files below.
const { test, run } = require('node:test');
const FILES = [ // the slowest first
  'agents', // Agent Hub
  'focus', // Festival Focus Mode
  'look', // The looks of Smidge, and the longer list of panel colors
  'studio', // The colors of VS Code itself
  'studio-page', // Theme Studio and the colors of VS Code itself, and the themes on the dashboard
  'studio-themes', // Whole themes: use, back, your own list, files, and what happens when saving fails
  'package', // Packing, and looking into the package
  'themes', // The nine ready themes, your own ones, and theme files
  'theme', // Theme Studio
  'checkup', // The list that says what is fine
  'others' // Computers that are not like ours: links, read-only files, no Claude Code, another name for Python
];
const HERE = '--only-this-file';
// Most of the time goes into waiting, so the files run beside each other, each in a process of its own.
// Not inside VS Code's own Node (tools/build.ps1): starting that program again could open real windows. There, and in "node --test", all of them run right here.
if (!process.versions.electron && !process.env.NODE_TEST_CONTEXT && !process.argv.includes(HERE)) {
  const { spec } = require('node:test/reporters');
  run({ files: [FILES[0], 'unit', ...FILES.slice(1)].map((name) => require('path').join(__dirname, `${name}.js`)), concurrency: 4, argv: [HERE] })
    .on('test:fail', () => { process.exitCode = 1; })
    .compose(spec).pipe(process.stdout);
  return;
}
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { SaveFile, levelFor, weekOf, EARN_EVERY, samePath } = require('../src/save');
const { IDEAS, pickQuests } = require('../src/ideas');
const { explain, plainText } = require('../src/explain');
const { detectProject } = require('../src/project');
const { Usage, readLimits } = require('../src/usage');
const { findNewer } = require('../src/newer');
const { ClaudeLink, addHooks, removeHooks, isConnected, describe, isInside } = require('../src/claude');

const made = [];
const temp = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cursed arcade ')); made.push(dir); return dir; };
// Nothing stays behind on the disk
process.on('exit', () => made.forEach((dir) => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch { /* still in use */ } }));
const folderWith = (files) => {
  const dir = temp();
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), text);
  return dir;
};

test('levels go up at the right XP', () => {
  assert.deepEqual([0, 99, 100, 299, 300, 600].map((x) => levelFor(x).level), [1, 1, 2, 2, 3, 4]);
  assert.equal(levelFor(150).into, 50);
  assert.equal(levelFor(150).needed, 200);
});

test('ticking a quest gives XP once, and unticking takes it back', () => {
  const save = new SaveFile(temp());
  save.addQuest('p', '  Make   a button ', 'big');
  const id = save.read().quests[0].id;
  assert.equal(save.read().quests[0].title, 'Make a button');
  const done = save.toggleQuest(id);
  assert.equal(done.state.xp, 100);
  assert.equal(done.levelUp, 2);
  assert.deepEqual(done.unlocked, ['First Token']);
  assert.equal(save.toggleQuest(id).state.xp, 0);
  assert.equal(save.addQuest('p', '   ', 'big'), null);
});

test('work and bonks each give 1 XP, at most every 2 minutes', () => {
  const dir = temp();
  const a = new SaveFile(dir);
  const b = new SaveFile(dir); // a second window
  const t = 1e12;
  assert.equal(a.earn('bonk', t).state.xp, 1);
  assert.equal(a.earn('bonk', t + 60000), null);
  assert.equal(b.earn('bonk', t + 60000), null);
  assert.equal(b.earn('work', t + 60000).state.xp, 2); // counted separately from bonks
  assert.equal(a.earn('bonk', t + 120000).state.xp, 3);
  assert.equal(a.earn('bonk', t - 9e9).state.xp, 4); // a clock that moved back can't lock you out
  assert.equal(a.read().stats.bonkXp, 3);
});

test('work is written down per day, for the week and the streak', () => {
  const file = new SaveFile(temp());
  const noon = (n) => new Date(2026, 2, 10 + n, 12).getTime();
  assert.equal(weekOf(file.read(), noon(0)).streak, 0);
  for (const [day, times] of [[0, 1], [2, 2], [3, 1], [4, 3]]) for (let i = 0; i < times; i++) file.earn('work', noon(day) + i * EARN_EVERY);
  file.earn('bonk', noon(5)); // a bonk is no work
  const week = weekOf(file.read(), noon(5)); // nothing yet today, so yesterday still counts
  assert.deepEqual(week.days.map((d) => d.minutes), [0, 2, 0, 4, 2, 6, 0]);
  assert.deepEqual([week.days.at(-1).today, week.days.at(-1).day, week.streak], [true, 'Sun', 3]);
  assert.equal(weekOf(file.read(), noon(6)).streak, 0);
  fs.writeFileSync(file.file, JSON.stringify({ days: { '2026-03-10': 4, nonsense: 5, '2026-03-11': 'x' } }));
  assert.deepEqual(file.read().days, { '2026-03-10': 4, '2026-03-11': 0 });
});

test('given quests fit the project and never repeat', () => {
  const save = new SaveFile(temp());
  const seen = [];
  for (;;) {
    const list = pickQuests('web', save.usedTitles('p'));
    if (!list.length) break;
    if (!seen.length) assert.deepEqual(list.map((q) => q.size), ['small', 'medium', 'big']);
    seen.push(...list.map((q) => q.title));
    save.addQuests('p', list);
    save.removeQuest(save.read().quests[0].id); // removed quests must not come back either
  }
  assert.equal(new Set(seen).size, seen.length);
  assert.equal(seen.length, IDEAS.web.length + IDEAS.any.length);
  assert.equal(pickQuests('web', save.usedTitles('another project')).length, 3);
  assert.equal(pickQuests('unknown', []).length, 3);
  const everything = Object.values(IDEAS).flat();
  assert.ok(everything.every(([size, title]) => ['small', 'medium', 'big'].includes(size) && title.length <= 140));
});

test('bosses can only be finished by the player', () => {
  const save = new SaveFile(temp());
  save.addBoss('p', 'It will not start');
  const { id } = save.read().bosses[0];
  for (let i = 0; i < 9; i++) save.hitBoss(id);
  assert.equal(save.read().bosses[0].hearts, 1);
  assert.equal(save.defeatBoss(id).state.xp, 150);
  assert.equal(save.read().bosses.length, 0);
});

test('two windows sharing one save file keep both changes', () => {
  const dir = temp();
  const a = new SaveFile(dir);
  const b = new SaveFile(dir);
  a.addQuest('p', 'one', 'small');
  b.addQuest('p', 'two', 'small');
  assert.equal(a.read().quests.length, 2);
});

test('a damaged save file is kept, not lost', () => {
  const dir = temp();
  fs.writeFileSync(path.join(dir, 'save.json'), '{oops');
  const save = new SaveFile(dir);
  for (let i = 0; i < 3; i++) assert.equal(save.read().xp, 0);
  const kept = fs.readdirSync(dir).filter((n) => n.includes('damaged'));
  assert.equal(kept.length, 1); // one copy, not a new one on every look
  assert.equal(fs.readFileSync(path.join(dir, kept[0]), 'utf8'), '{oops');
});

test('one broken entry does not spoil the rest of the save', () => {
  const dir = temp();
  const quest = { id: 'a', project: 'p', title: 'Real quest', size: 'big', done: 0 };
  fs.writeFileSync(path.join(dir, 'save.json'), JSON.stringify({
    xp: 40, stats: { quests: 'many', plays: 3 }, earned: { work: 'x' }, future: 'kept',
    quests: [null, 5, { id: 1 }, quest, { ...quest, id: 'b', size: 'huge' }],
    bosses: [null, { id: 'c', project: 'p', name: 'Lich', bug: 'It broke', hearts: 'lots' }],
    projects: [null, { name: 'no path' }, { path: '/x', name: 'x', seen: 1 }], given: [null, { project: 'p', title: 'Old' }]
  }));
  const save = new SaveFile(dir);
  const s = save.read();
  assert.deepEqual(s.quests.map((q) => [q.id, q.size]), [['a', 'big'], ['b', 'small']]);
  assert.equal(s.bosses[0].hearts, 5);
  assert.equal(s.projects.length, 1);
  assert.deepEqual([s.xp, s.stats.quests, s.stats.plays, s.earned.work, s.future], [40, 0, 3, 0, 'kept']);
  assert.equal(save.toggleQuest('b').state.xp, 65);
  assert.deepEqual(save.usedTitles('p'), ['Real quest', 'Real quest', 'Old']);
});

test('Windows folder names match in any case', { skip: process.platform !== 'win32' }, () => {
  assert.ok(samePath('C:\\My Game', 'c:\\my game'));
  assert.ok(!samePath('C:\\Game', 'C:\\Game2'));
});

test('project types are recognised', () => {
  const found = () => 'C:\\tools\\x.exe';
  const none = () => null;
  assert.equal(detectProject(temp()).kind, 'empty');
  assert.equal(detectProject(folderWith({ 'index.html': '' })).page, 'index.html');
  const node = folderWith({ 'package.json': JSON.stringify({ scripts: { dev: 'x' }, dependencies: { a: '1' } }) });
  assert.equal(detectProject(node, found).command, 'npm run dev');
  assert.equal(detectProject(node, found).install, 'npm install');
  assert.equal(detectProject(node, none).missing.name, 'Node.js');
  assert.equal(detectProject(folderWith({ 'main.py': '', 'b.py': '' }), found).command, 'python "main.py"');
  assert.equal(detectProject(folderWith({ 'a.py': '', 'b.py': '' }), found).command, undefined);
  assert.equal(detectProject(folderWith({ 'package.json': '{broken' })).kind, 'unknown');
});

test('odd file names never reach the command line', () => {
  for (const name of ['$(calc).py', "a';calc;'.py", 'a&b.py', '-c.py', 'a`b.py']) {
    assert.equal(detectProject(folderWith({ [name]: '' }), () => 'python').command, undefined, name);
  }
});

test('errors are explained simply', () => {
  const cases = [
    ["ModuleNotFoundError: No module named 'pygame'", /add-on called "pygame"/],
    ["TypeError: Cannot read properties of undefined (reading 'name')", /"name" on something that is empty/],
    ["npm : The term 'npm' is not recognized as the name of a cmdlet", /doesn't know the command "npm"/],
    ["'npm' is not recognized as an internal or external command", /doesn't know the command "npm"/],
    ['Error: listen EADDRINUSE: address already in use :::3000', /port 3000/],
    ["')' expected.", /"\)" is missing/],
    ["Cannot find name 'foo'.", /name "foo"/],
    ["Error: Cannot find module './app.js'", /file "\.\/app\.js"/],
    ['Python was not found; run without arguments to install from the Microsoft Store', /Python isn't installed/]
  ];
  for (const [message, expected] of cases) assert.match(explain(message).what, expected, message);
  assert.match(explain('Expression expected.').what, /punctuation or typing/);
  for (const unknown of ['zorp blorp', 'Test failed: 3 passed, 4 expected']) assert.equal(explain(unknown).known, false);
  assert.equal(plainText('\x1b[31mred\x1b[0m \x1b]0;title\x07ok'), 'red ok');
});

const theirs = {
  model: 'opus',
  env: { SECRET: 'abc' },
  hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo hi' }] }], PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'check' }] }] }
};

test('install advice names the real add-on', () => {
  const advice = (name) => explain(`Error: Cannot find module '${name}'`).fix;
  assert.match(advice('react-dom/client'), /npm install react-dom$/); // "react-dom/client" would fetch a stranger's project
  assert.match(advice('@scope/tool/part'), /npm install @scope\/tool$/);
  assert.doesNotMatch(advice('@/ui/Button'), /npm install/);
  assert.match(explain("Cannot find package 'express' imported from a.js").fix, /npm install express$/);
  assert.match(explain("ModuleNotFoundError: No module named 'cv2'").fix, /pip install opencv-python$/);
  assert.match(explain('zsh: command not found: node').what, /"node"/);
});

test('connecting keeps other settings, and disconnecting restores them exactly', () => {
  const on = addHooks(theirs, 'C:\\x\\claude-signal.ps1', 'C:\\x\\signals.jsonl');
  assert.ok(isConnected(on));
  assert.equal(on.model, 'opus');
  assert.deepEqual(on.hooks.Stop[0], theirs.hooks.Stop[0]);
  assert.equal(on.hooks.Stop.length, 2);
  assert.deepEqual(addHooks(on, 'C:\\x\\claude-signal.ps1', 'C:\\x\\signals.jsonl'), on); // twice is the same as once
  assert.deepEqual(removeHooks(on), theirs);
  assert.deepEqual(removeHooks(addHooks({}, 'claude-signal.ps1', 'l')), {});
  assert.throws(() => addHooks({ hooks: [] }, 's', 'l'));
  assert.throws(() => addHooks({ hooks: { Stop: 'x' } }, 's', 'l'));
});

test('a setup that gets cut off is finished on the next start, and can still be undone', async () => {
  const Module = require('module');
  const user = { 'editor.fontSize': 13 };
  let writesLeft = 5;
  const config = {
    inspect: (key) => ({ defaultValue: 'default', globalValue: user[key] }),
    update: async (key, value) => {
      if (writesLeft-- <= 0) return new Promise(() => {}); // the add-on "died" here and never comes back
      if (value === undefined) delete user[key];
      else user[key] = value;
    }
  };
  const load = Module._load;
  Module._load = (name, ...rest) => (name === 'vscode' ? { workspace: { getConfiguration: () => config }, ConfigurationTarget: { Global: 1 } } : load(name, ...rest));
  const setup = require('../src/setup');
  Module._load = load;
  const memory = {};
  const context = {
    globalStorageUri: { fsPath: temp() },
    globalState: { get: (k, d) => memory[k] ?? d, update: async (k, v) => { if (v === undefined) delete memory[k]; else memory[k] = structuredClone(v); } }
  };

  setup.apply(context, setup.plan().free);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(Object.keys(user).length, 6); // 5 done + the one the user already had
  assert.equal(user['chat.disableAIFeatures'], undefined); // the risky one waits until last

  user['editor.wordWrap'] = 'off'; // the user changes something before the next start
  writesLeft = 100;
  await setup.resume(context);
  assert.deepEqual(user, { ...setup.COZY, 'editor.fontSize': 13, 'editor.wordWrap': 'off' });
  assert.equal(await setup.resume(context), 0);

  await setup.restore(context);
  assert.deepEqual(user, { 'editor.fontSize': 13, 'editor.wordWrap': 'off' });
});

test('smidge.vscode starts even when old Claude signals are waiting', async () => {
  // This crashed version 1.0.1: signals from an earlier day arrived before the buttons existed.
  const project = temp();
  const config = temp();
  const storage = temp();
  process.env.CLAUDE_CONFIG_DIR = config;
  const link = new ClaudeLink(storage, path.join(__dirname, '..'));
  link.connect();
  fs.writeFileSync(link.log, JSON.stringify({ time: Date.now(), event: 'Stop', folder: project }) + '\n');

  const anything = () => new Proxy(function () {}, {
    get: (t, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : anything()), set: () => true, apply: anything, construct: anything
  });
  const having = (known) => new Proxy(known, { get: (t, k) => (k in t ? t[k] : anything()) });
  const values = { mode: 'arcade', animations: true, openLobbyOnStartup: false, statusBarButtons: true };
  const providers = {};
  const windowListeners = [];
  const ran = []; // commands VS Code was asked to run
  const vscode = having({
    commands: having({ executeCommand: async (name) => { ran.push(name); } }),
    workspace: having({
      workspaceFolders: [{ name: 'game', uri: { scheme: 'file', fsPath: project } }], isTrusted: true, findFiles: async () => [],
      getConfiguration: () => ({ get: (k) => values[k], inspect: () => undefined, update: async () => {} })
    }),
    languages: having({ getDiagnostics: () => [project, `${project}-old`].map((dir) => [
      { scheme: 'file', fsPath: path.join(dir, 'a.js') }, [{ severity: undefined, message: 'Oops', range: { start: { line: 0 } } }]]) }),
    DiagnosticSeverity: { Error: undefined },
    window: having({
      tabGroups: { all: [] }, state: { focused: false, active: false },
      registerWebviewViewProvider: (id, provider) => { providers[id] = provider; return { dispose() {} }; },
      onDidChangeWindowState: (f) => { windowListeners.push(f); return { dispose() {} }; }
    })
  });
  const Module = require('module');
  const load = Module._load;
  Module._load = (name, ...rest) => (name === 'vscode' ? vscode : load(name, ...rest));
  for (const file of ['extension', 'setup']) delete require.cache[require.resolve(`../src/${file}`)];
  const old = path.join(installed({ [`${A}1.2.0`]: '1.2.0', [`${A}1.10.0`]: '1.10.0' }), `${A}1.2.0`);
  const context = { subscriptions: [], extensionPath: path.join(__dirname, '..'), extensionUri: {}, globalStorageUri: { fsPath: storage }, globalState: { get: (k, d) => d, update: async () => {} } };
  try {
    const arcade = require('../src/extension').activate(context);
    await new Promise((r) => setTimeout(r, 100));
    assert.match(arcade.snapshot().claude.activity[0].text, /finished/);
    assert.equal(arcade.snapshot().errors.count, 1); // not the one from the folder next door

    // A newer version was installed: the open dashboard says so, and only the button loads the window again.
    context.extensionPath = old;
    arcade.actions.reload();
    assert.equal(arcade.snapshot().newer, null);
    let hello;
    const states = [];
    const board = { visible: true, onDidDispose() {}, webview: { asWebviewUri: () => '', postMessage: (m) => states.push(m), onDidReceiveMessage: (f) => { hello = f; } } };
    providers['cursedArcade.dashboard'].resolveWebviewView(board);
    await hello({ type: 'ready' });
    for (let i = 0; i < 60 && !arcade.snapshot().newer; i++) await new Promise((r) => setTimeout(r, 50));
    assert.equal(arcade.snapshot().newer, '1.10.0');
    assert.equal(states.at(-1).state.newer, '1.10.0');
    assert.ok(!ran.includes('workbench.action.reloadWindow'));
    await hello({ type: 'do', name: 'reload' });
    assert.ok(ran.includes('workbench.action.reloadWindow'));
    board.visible = false;

    // Claude is busy: Smidge is bonked (and earns XP) only while you can see the panel.
    let ready;
    const view = { visible: false, onDidDispose() {}, webview: { asWebviewUri: () => '', postMessage() {}, onDidReceiveMessage: (f) => { ready = f; } } };
    providers['cursedArcade.mascot'].resolveWebviewView(view);
    await ready({ type: 'ready' });
    fs.appendFileSync(link.log, JSON.stringify({ time: Date.now(), event: 'UserPromptSubmit', folder: project }) + '\n');
    await new Promise((r) => setTimeout(r, 1300));
    assert.equal(arcade.snapshot().claude.status, 'thinking');
    assert.equal(arcade.snapshot().level.xp, 0);
    view.visible = true;
    await new Promise((r) => setTimeout(r, 1300));
    assert.equal(arcade.snapshot().level.xp, 1);
    fs.appendFileSync(link.log, JSON.stringify({ time: Date.now(), event: 'Stop', folder: project }) + '\n');
    await new Promise((r) => setTimeout(r, 300));

    // The hammer must not stop while Claude is still going. The chat files show who is working.
    const chats = path.join(config, 'projects', 'game');
    fs.mkdirSync(chats, { recursive: true });
    let replies = 0;
    const reply = async (who, stop) => {
      const line = { type: 'assistant', sessionId: 'A', ...who, cwd: project, timestamp: new Date().toISOString(), message: { id: `r${replies++}`, stop_reason: stop, usage: { output_tokens: 1 } } };
      fs.appendFileSync(path.join(chats, 'a.jsonl'), JSON.stringify(line) + '\n');
    };
    const signal = async (event, notice) => {
      fs.appendFileSync(link.log, JSON.stringify({ time: Date.now(), event, notice, folder: project }) + '\n');
      await new Promise((r) => setTimeout(r, 300));
    };
    // Looks again until it is true, because a busy disk can take a moment
    const becomes = async (...wanted) => {
      for (let i = 0; i < 60 && String(now()) !== String(wanted); i++) {
        await ready({ type: 'ready' }); // also makes it look at the chat files
        await new Promise((r) => setTimeout(r, 50));
      }
      assert.deepEqual(now(), wanted);
    };
    const now = () => { const { status, busy } = arcade.snapshot().claude; return [status, busy]; };
    const helper = { isSidechain: true, agentId: 'h' };
    await becomes('idle', false);
    await reply(helper, 'tool_use'); // the chat stopped, but its background helper did not
    await becomes('thinking', true);
    assert.match(arcade.snapshot().claude.activity[0].text, /still working/);
    await reply(helper, 'end_turn');
    await becomes('idle', false);
    await signal('UserPromptSubmit');
    await reply({}, 'tool_use');
    await signal('Notification', 'permission_prompt');
    await becomes('waiting', false);
    await reply(helper, 'tool_use'); // a helper works on, but the question still needs you
    await becomes('waiting', true);
    await reply({}, 'tool_use'); // you answered, so the chat carries on
    await becomes('thinking', true);
    await signal('Interrupt');
    await becomes('idle', false);

    // Away from the computer: nothing. Using VS Code for 2 minutes: 1 XP.
    for (let i = 0; i < 20; i++) arcade.workTick();
    assert.equal(arcade.snapshot().level.xp, 1);
    Object.assign(vscode.window.state, { focused: true, active: true });
    for (let i = 0; i < 5; i++) arcade.workTick();
    assert.equal(arcade.snapshot().level.xp, 1);
    arcade.workTick();
    assert.equal(arcade.snapshot().level.xp, 2);

    arcade.actions.giveQuests();
    assert.equal(arcade.snapshot().quests.length, 3);

    // Disconnected in another window: noticed when you come back to this one.
    link.disconnect();
    assert.equal(arcade.snapshot().claude.connected, true);
    for (const f of windowListeners) f({ focused: true, active: true });
    assert.equal(arcade.snapshot().claude.connected, false);
  } finally {
    Module._load = load;
    delete process.env.CLAUDE_CONFIG_DIR;
    for (const d of context.subscriptions) d.dispose?.();
  }
});

// A pretend extensions folder. Each entry is a folder name and the version written inside it
const installed = (folders) => {
  const all = temp();
  for (const [name, version] of Object.entries(folders)) {
    fs.mkdirSync(path.join(all, name));
    if (version) fs.writeFileSync(path.join(all, name, 'package.json'), JSON.stringify({ publisher: 'cursed-arcade', name: 'cursed-arcade', version }));
  }
  return all;
};
const A = 'cursed-arcade.cursed-arcade-';

test('a newer version next to this one is found, compared as numbers', async () => {
  const all = installed({ [`${A}1.9.0`]: '1.9.0', [`${A}1.10.0`]: '1.10.0', [`${A}1.10.2`]: '1.10.2', [`${A}1.8.5`]: '1.8.5', 'cursed-arcade.cursed-arcade-tools-9.0.0': '9.0.0', 'someone.else-7.0.0': '7.0.0' });
  const from = async (version) => (await findNewer(path.join(all, A + version)))?.version ?? null;
  assert.equal(await from('1.9.0'), '1.10.2');
  assert.equal(await from('1.10.0'), '1.10.2');
  assert.equal(await from('1.10.2'), null);
  assert.equal((await findNewer(path.join(all, `${A}1.9.0`))).folder, path.join(all, `${A}1.10.2`));
});

test('broken, half unpacked and removed versions do not count as newer', async () => {
  const all = installed({ [`${A}1.9.0`]: '1.9.0', [`${A}1.11.0`]: '1.11.0', [`${A}1.12.0`]: '1.12.0', [`${A}1.13.0`]: '', [`${A}1.14.0`]: '1.9.0', [`${A}1.x.0`]: '1.x.0', [`${A}2`]: '2' });
  const home = path.join(all, `${A}1.9.0`);
  assert.equal((await findNewer(home)).version, '1.12.0');
  fs.writeFileSync(path.join(all, `${A}1.13.0`, 'package.json'), '{oops');
  fs.writeFileSync(path.join(all, `${A}1.15.0`), 'a file, not a folder');
  fs.writeFileSync(path.join(all, '.obsolete'), JSON.stringify({ [`${A}1.12.0`]: true })); // you went back to an older version
  assert.equal((await findNewer(home)).version, '1.11.0');
  fs.writeFileSync(path.join(all, '.obsolete'), 'null');
  assert.equal((await findNewer(home)).version, '1.12.0');
  assert.equal(await findNewer(path.join(all, 'nowhere')), null);
  assert.equal(await findNewer(undefined), null);
});

test('Open in browser opens the newest version', () => withFestival(async ({ newGame, opened }) => {
  const all = installed({ [`${A}1.9.0`]: '1.9.0', [`${A}1.10.0`]: '1.10.0' });
  const game = newGame();
  for (const version of ['1.9.0', '1.10.0']) {
    game.context.extensionPath = game.context.extensionUri = path.join(all, A + version);
    await game.openInBrowser();
  }
  assert.deepEqual(opened, Array(2).fill([path.join(all, `${A}1.10.0`), 'media', 'festival', 'index.html'].join('/')));
}));

// Loads src/festival.js with a pretend VS Code. Every game made by newGame() is its own window, sharing one memory.
async function withFestival(run) {
  const Module = require('module');
  const load = Module._load;
  const posted = [];
  const opened = []; // what the browser was asked to show
  const kept = {};
  let receive;
  const count = { panels: 0, changes: 0 };
  const store = { slow: false, broken: false }; // how the memory behaves
  const files = { pick: undefined }; // pick: the file you choose in the window that asks for one
  const panel = {
    iconPath: null, visible: true, reveal() {}, onDidDispose() {}, onDidChangeViewState() {},
    webview: { cspSource: 'https://safe.example', asWebviewUri: (u) => u, postMessage: (m) => posted.push(m), onDidReceiveMessage: (f) => { receive = f; }, html: '' }
  };
  const vscode = { ViewColumn: { Active: 1 }, env: { openExternal: async (uri) => { opened.push(uri); return true; } }, Uri: { joinPath: (...parts) => parts.join('/'), file: (p) => p }, window: { createWebviewPanel: () => { count.panels++; return panel; }, showSaveDialog: async () => files.pick, showOpenDialog: async () => files.pick && [files.pick] },
    workspace: { fs: { stat: async (p) => ({ size: files[p].length }), readFile: async (p) => Buffer.from(files[p]), writeFile: async (p, x) => { files[p] = x.toString(); } } } };
  Module._load = (name, ...rest) => (name === 'vscode' ? vscode : load(name, ...rest));
  delete require.cache[require.resolve('../src/festival')];
  try {
    const { Festival } = require('../src/festival');
    const newGame = () => new Festival({ extensionUri: 'ext', globalState: { get: (k) => kept[k], update: async (k, v) => { if (store.broken) throw new Error('disk full'); if (store.slow) await new Promise((f) => setTimeout(f, 5)); kept[k] = JSON.parse(JSON.stringify(v)); } } }, () => count.changes++);
    await run({ newGame, panel, posted, opened, kept, count, store, files, receive: (m) => receive(m), save: (data) => receive({ type: 'festival-save', data }) });
  } finally {
    Module._load = load;
    delete require.cache[require.resolve('../src/festival')];
  }
}

test('Smidge Festival opens safely, once, and remembers your keys', () => withFestival(async ({ newGame, panel, posted, kept, count, receive }) => {
  const game = newGame();
  assert.deepEqual(game.summary(), { keys: ['D', 'F', 'J', 'K'], boost: 'Space', best: [], songs: 0, coins: 0, streak: 0, dailyDone: false });
  game.open();
  await receive({ type: 'festival-save', data: { settings: { keys: ['KeyA', 'Space', 'ArrowLeft', 'KeyL'], note: '</script><b>' }, bests: { hard: { score: 1200 } } } });
  await receive({ type: 'festival-save', data: 'nonsense' });
  await receive({ type: 'festival-save', data: { settings: 'x'.repeat(130000) } });
  assert.equal(count.changes, 1);
  assert.deepEqual(game.summary(), { keys: ['A', 'Space', '←', 'L'], boost: 'B', best: [{ name: 'Hard', score: 1200 }], songs: 0, coins: 0, streak: 0, dailyDone: false });
  // A second window that knows of no record, or a lower one, can't erase this one.
  await receive({ type: 'festival-save', data: { settings: { keys: ['KeyA', 'Space', 'ArrowLeft', 'KeyL'] }, bests: {} } });
  await receive({ type: 'festival-save', data: { settings: { keys: ['KeyA', 'Space', 'ArrowLeft', 'KeyL'], note: '</script><b>' }, bests: { hard: { score: 900 }, easy: { score: 50 }, hacked: 1 } } });
  assert.deepEqual(kept.festival.bests, { easy: { score: 50 }, hard: { score: 1200 } });
  await receive({ type: 'festival-save', data: { settings: kept.festival.settings, bests: { hard: { score: 1300 } } } });
  assert.deepEqual(kept.festival.bests, { easy: { score: 50 }, hard: { score: 1300 } });
  game.open('settings');
  assert.equal(count.panels, 1);
  assert.deepEqual(posted, [{ type: 'festival-open', screen: 'settings' }]);
  const page = game.html(panel.webview, 'settings');
  assert.ok(!page.includes('</script><b>'), 'saved text must not break out of the script');
  assert.ok(!page.includes('unsafe'));
}));

test('song results are saved, given back to the game, and only ever get better', () => withFestival(async ({ newGame, panel, kept, save }) => {
  const game = newGame();
  game.open();
  const settings = { keys: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'] };
  await save({ settings, bests: {}, songBests: { 'neon-run': { hard: { score: 1000, accuracy: 0.9, combo: 50, full: true } } } });
  assert.deepEqual(kept.festival.songBests, { 'neon-run': { hard: { score: 1000, accuracy: 0.9, combo: 50, full: true } } });
  assert.equal(game.summary().songs, 1);
  const page = game.html(panel.webview);
  assert.deepEqual(JSON.parse(page.match(/__FESTIVAL_DATA__ = (.*);/)[1]).songBests, kept.festival.songBests);

  // A second window with older data: some numbers are better, some worse, and it knows another song
  newGame().open();
  await save({ settings, bests: {}, songBests: { 'neon-run': { hard: { score: 1500, accuracy: 0.8, combo: 60, full: false }, easy: { score: 5, accuracy: 1, combo: 5, full: false } }, 'slow-one': { normal: { score: 7, accuracy: 0.5, combo: 2, full: false } } } });
  const all = {
    'neon-run': { hard: { score: 1500, accuracy: 0.9, combo: 60, full: true }, easy: { score: 5, accuracy: 1, combo: 5, full: false } },
    'slow-one': { normal: { score: 7, accuracy: 0.5, combo: 2, full: false } }
  };
  assert.deepEqual(kept.festival.songBests, all);
  assert.equal(game.summary().songs, 2);
  // An empty list, or an older version of the game that sends none, erases nothing
  await save({ settings, bests: {}, songBests: {} });
  await save({ settings, bests: { easy: { score: 3 } } });
  assert.deepEqual(kept.festival.songBests, all);
  assert.deepEqual(kept.festival.bests, { easy: { score: 3 } });
}));

test('broken song results are dropped, and the good ones stay', () => withFestival(async ({ newGame, kept, save }) => {
  const game = newGame();
  game.open();
  const good = { score: 10, accuracy: 0.5, combo: 3, full: false };
  await save(JSON.parse(`{"settings":{},"bests":{},"songBests":{"ok-song":{"easy":${JSON.stringify(good)},"hacked":${JSON.stringify(good)}},"__proto__":{"easy":${JSON.stringify(good)}},
    "constructor":{"easy":${JSON.stringify(good)}},"<b>":{"easy":${JSON.stringify(good)}},"${'x'.repeat(41)}":{"easy":${JSON.stringify(good)}},"":{"easy":${JSON.stringify(good)}},"list":[1],"none":null}}`));
  assert.deepEqual(kept.festival.songBests, { 'ok-song': { easy: good } });
  assert.equal({}.easy, undefined);
  const bad = [{ score: -1 }, { score: Infinity }, { score: '99' }, { accuracy: 1.5 }, { accuracy: NaN }, { combo: null }, { combo: undefined }].map((x) => ({ ...good, ...x }));
  for (const result of [...bad, 'text', null, []]) await save({ settings: {}, bests: {}, songBests: { 'ok-song': { easy: result }, other: { hard: result } } });
  await save({ settings: {}, bests: {}, songBests: { 'ok-song': { easy: { ...good, full: 'yes', extra: 'x' } } } }); // only a real true counts
  assert.deepEqual(kept.festival.songBests, { 'ok-song': { easy: good } });
  for (const songBests of ['text', [], null, 5]) await save({ settings: {}, bests: {}, songBests });
  assert.deepEqual(kept.festival.songBests, { 'ok-song': { easy: good } });
  // Broken data that is already stored does no harm either
  kept.festival.songBests = 'broken';
  assert.equal(game.summary().songs, 0);
  await save({ settings: {}, bests: {}, songBests: { 'ok-song': { easy: good } } });
  assert.deepEqual(kept.festival.songBests, { 'ok-song': { easy: good } });
  // Never more than 200 songs, and the ones already there win
  for (let part = 0; part < 5; part++) {
    await save({ settings: {}, bests: {}, songBests: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`fake-${part}-${i}`, { easy: good }])) });
  }
  assert.equal(Object.keys(kept.festival.songBests).length, 200);
  assert.deepEqual(kept.festival.songBests['ok-song'], { easy: good });
}));

test('Smidge Coins: gains are added up, items are paid once, and the daily streak grows', () => withFestival(async ({ newGame, panel, kept, save }) => {
  const game = newGame();
  game.open();
  const base = { settings: {}, bests: {}, songBests: {} };
  const day = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  await save({ ...base, bought: {}, gain: { coins: 100, day: day(1) } });
  assert.equal(game.summary().dailyDone, false);
  await save({ ...base, bought: {}, gain: { coins: 70, day: day(0) } });
  await save({ ...base, bought: {}, gain: { day: day(0) } });
  await save({ ...base, bought: { wings: 0, sky: 1 } }); // a list of bought things is not believed any more
  await save(base); // an older game knows nothing about coins, and erases nothing
  assert.deepEqual(kept.festival.purse.bought, {});
  kept.festival.purse.bought = { mint: 60, party: 80 };
  await save(base);
  const purse = { earned: 170, bought: { mint: 60, party: 80 }, daily: { day: day(0), streak: 2, best: 2 } };
  assert.deepEqual(kept.festival.purse, purse);
  assert.deepEqual(JSON.parse(game.html(panel.webview).match(/__FESTIVAL_DATA__ = (.*);/)[1]).purse, purse);
  assert.deepEqual([game.summary().coins, game.summary().streak, game.summary().dailyDone], [30, 2, true]);

  for (const gain of ['text', null, 5, { coins: -5 }, { coins: 1.5 }, { coins: '9' }, { coins: NaN }, { day: 'soon' }, { day: day(3) }, { day: 7 }]) await save({ ...base, bought: 'x', gain });
  await save(JSON.parse('{"settings":{},"bests":{},"bought":{"__proto__":{"x":1},"constructor":5,"<b>":1,"cap":-1}}'));
  assert.deepEqual(kept.festival.purse, purse);
  kept.festival.purse = { earned: 'x', bought: [], daily: { day: '2999-01-01', streak: 5, best: 5 } };
  assert.deepEqual([game.summary().coins, game.summary().streak], [0, 0]);
  await save({ ...base, gain: { coins: 5, day: day(0) } });
  assert.deepEqual(kept.festival.purse, { earned: 5, bought: {}, daily: { day: day(0), streak: 1, best: 5 } });
}));

test('the dashboard counts a song once, also with five lanes, and Endless is no song', () => withFestival(async ({ newGame, save }) => {
  const game = newGame();
  game.open();
  const good = { easy: { score: 10, accuracy: 0.5, combo: 3, full: false } };
  await save({ settings: {}, bests: {}, songBests: { 'neon-run': good, 'neon-run-5': good, 'slow-one-5': good, 'endless-5': good } });
  assert.equal(game.summary().songs, 2);
}));

test('the shop sells only what is there today, once, for the real price, and says when it did not', () => withFestival(async ({ newGame, posted, kept, receive, store }) => {
  const shop = require('../src/shop');
  const realNow = Date.now;
  const day = 20815, at = (ms) => { Date.now = () => day * 864e5 + ms; };
  try {
    at(36e5);
    newGame().open();
    const [id, other, third] = shop.shopOn(day).regular, [old] = shop.shopOn(day - 1).regular, [big] = shop.shopOn(day).featured;
    // A purse and clothes from version 1.7.1, with things that are not in the shop today
    const outfit = { color: 'cow', hat: '', face: '', body: 'wings' };
    const purse = { earned: 5000, bought: { cow: 350, wings: 700, 'item-of-the-future': 90 }, daily: { day: '2026-12-27', streak: 3, best: 8 } };
    kept.festival = { settings: { outfit }, bests: {}, songBests: {}, purse: structuredClone(purse) };
    let n = 0;
    const send = async (gain, settings = { outfit }) => { await receive({ type: 'festival-save', n: ++n, data: { settings, bests: {}, songBests: {}, gain } }); const m = posted.at(-1); assert.deepEqual([m.type, m.n, m.purse], ['festival-purse', n, kept.festival.purse]); return m; };
    assert.deepEqual(await send({}), { type: 'festival-purse', n: 1, purse, saved: true, refused: null });
    assert.deepEqual(kept.festival.settings.outfit, outfit);

    assert.equal((await send({ buy: { id, day, price: 1 } })).refused, null);
    purse.bought[id] = shop.PRICES[id];
    assert.deepEqual(kept.festival.purse, purse);
    for (const [buy, why] of [[{ id, day }, 'owned'], [{ id: big, day: day + 1 }, 'clock'], [{ id: old, day }, 'day'], [{ id: old, day: day - 1 }, 'day'], [{ id: 'crown', day }, 'unknown'],
      [{ id: '__proto__', day }, 'unknown'], [{ day }, 'unknown'], ['x', 'unknown'], [[], 'unknown'], [{ id: other }, 'clock'], [{ id: other, day: null }, 'clock']]) assert.equal((await send({ buy })).refused, why);
    assert.deepEqual(kept.festival.purse, purse);
    // What was not sold does not stay on him, and what is his does
    await send({ buy: { id: 'crown', day } }, { outfit: { ...outfit, hat: 'crown' }, noteSpeed: 7 });
    assert.deepEqual(kept.festival.settings, { outfit, noteSpeed: 7 });

    // Just after the reset yesterday's shop still counts
    at(60001);
    assert.equal((await send({ buy: { id: old, day: day - 1 } })).refused, 'day');
    at(60000);
    assert.equal((await send({ buy: { id: old, day: day - 1 } })).refused, null);
    purse.bought[old] = shop.PRICES[old];

    // Two quick purchases, and two windows: every message waits for the one before it
    newGame().open();
    const spent = Object.values(purse.bought).reduce((a, b) => a + b, 0);
    purse.earned = kept.festival.purse.earned = spent + shop.PRICES[other] - 5;
    const before = posted.length;
    const data = (gain) => ({ type: 'festival-save', n: ++n, data: { settings: { outfit }, bests: {}, songBests: {}, gain } });
    store.slow = true;
    await Promise.all([receive(data({ coins: 5, buy: { id: other, day } })), receive(data({ buy: { id: other, day } })), receive(data({ coins: 7 })), receive(data({ buy: { id: third, day } }))]);
    store.slow = false;
    assert.deepEqual(posted.slice(before).map((m) => m.refused), [null, 'owned', null, 'coins']);
    purse.earned += 12;
    purse.bought[other] = shop.PRICES[other];
    assert.deepEqual(kept.festival.purse, purse);

    // Storing fails, or the message is broken or far too long: nothing is sold and the next one works again
    store.broken = true;
    const { error } = console;
    console.error = () => {};
    const m = await send({ coins: 5000, buy: { id: third, day } }).finally(() => { console.error = error; });
    assert.deepEqual([m.saved, m.refused], [false, 'storage']);
    store.broken = false;
    assert.deepEqual(await send({ buy: { id: third, day } }, { x: 'x'.repeat(200000) }), { type: 'festival-purse', n, purse, saved: false, refused: 'storage' });
    await receive({ type: 'festival-save', n: ++n, data: null });
    assert.equal(posted.at(-1).saved, false);
    assert.equal((await send({ coins: 5000, buy: { id: third, day } })).refused, null);
  } finally { Date.now = realNow; }
}));

test('the save file takes everything to another computer, and nothing gets lost', () => withFestival(async ({ newGame, posted, kept, store, files, receive, save }) => {
  newGame().open();
  const ask = async (what) => { posted.length = 0; await receive({ type: 'festival-file', do: what }); assert.equal(posted.length, 1); return posted[0]; };
  const result = (score) => ({ hard: { score, accuracy: 0.9, combo: 10, full: false } });
  assert.deepEqual(await ask('save'), { type: 'festival-file', result: 'cancelled' });
  await save({ settings: { noteSpeed: 8 }, bests: { easy: { score: 70 } }, songBests: { tune: result(500) }, gain: { coins: 900 } });
  kept.festival.purse.bought = { crown: 400 };
  files.pick = 'old.json';
  store.slow = true;
  const busy = save({ settings: { noteSpeed: 9 }, bests: {}, songBests: {}, gain: { coins: 50 } });
  assert.equal((await ask('save')).result, 'saved');
  await busy;
  store.slow = false;
  const file = JSON.parse(files['old.json']);
  assert.equal(file.smidgeFestival, 1);
  assert.equal(file.purse.earned, 950, 'a save that was still on its way is in the file');
  // The new computer already has a little of its own
  kept.festival = { settings: { noteSpeed: 2 }, bests: { easy: { score: 99 } }, songBests: { tune: result(400), other: result(1) }, purse: { earned: 30, bought: { scarf: 20 }, daily: { day: '', streak: 0, best: 3 } } };
  const answer = await ask('load');
  assert.equal(answer.result, 'loaded');
  assert.deepEqual(answer.data, { settings: { noteSpeed: 9 }, bests: { easy: { score: 99 } }, songBests: { tune: result(500), other: result(1) }, purse: { earned: 950, bought: { scarf: 20, crown: 400 }, daily: { day: '', streak: 0, best: 3 } } });
  assert.deepEqual(kept.festival, answer.data);
  await ask('load');
  assert.deepEqual(kept.festival, answer.data, 'loading it twice changes nothing');
  for (const bad of ['hello', '{}', '[]', 'null', 'x'.repeat(900000)]) { files['old.json'] = bad; assert.equal((await ask('load')).result, 'wrong'); }
  files['old.json'] = JSON.stringify(file);
  store.broken = true;
  assert.equal((await ask('load')).result, 'failed');
  files.pick = 'missing.json';
  assert.equal((await ask('load')).result, 'failed');
  assert.deepEqual(kept.festival, answer.data);
}));

test('a full list of song results fits in one save', () => withFestival(async ({ newGame, kept, save }) => {
  newGame().open();
  const list = fs.readFileSync(path.join(__dirname, '..', 'smidge-festival', 'src', 'music', 'songs.ts'), 'utf8');
  const ids = [...list.matchAll(/^\s*(?:song\(|\{ id: )'([^']+)'/gm)].map((m) => m[1]); // the real songs, also when more are added later
  for (let i = ids.length; i < 44; i++) ids.push(`a-song-with-a-long-name-${i}`);
  ids.push(...ids.map((id) => `${id}-5`)); // the same songs with five lanes
  const result = { score: 123456789012, accuracy: 0.98765432109876543, combo: 123456, full: false };
  const levels = { easy: result, normal: result, hard: result, expert: result };
  const settings = { note: 'x'.repeat(1500) }; // more than twice what the real settings need
  const data = { settings, bests: levels, songBests: Object.fromEntries(ids.map((id) => [id, levels])) };
  assert.ok(JSON.stringify(data).length < 60000, // half of MAX_SAVE
     `${JSON.stringify(data).length} letters: raise MAX_SAVE in src/festival.js`);
  await save(data);
  assert.deepEqual(Object.keys(kept.festival.songBests), ids);
}));

test('the packed game is complete', () => {
  const dir = path.join(__dirname, '..', 'media', 'festival');
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const file of ['festival.js', 'festival.css']) {
    assert.ok(page.includes(file));
    assert.ok(fs.statSync(path.join(dir, file)).size > 1000);
  }
  assert.ok(!page.includes('type="module"'), 'module scripts do not run from a file');
});

const songFolder = path.join(__dirname, '..', 'media', 'festival', 'songs');
for (const full of [false, true]) {
  const skip = full && !fs.existsSync(songFolder) && 'the game was built without recordings';
  test(`the game packs into one file for friends (${full ? 'all songs' : 'small'})`, { skip }, () => {
    const file = path.join(temp(), 'game.html');
    const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'share-game.js'), file, ...(full ? ['--full'] : [])], { encoding: 'utf8', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
    assert.equal(run.status, 0, run.stderr);
    const page = fs.readFileSync(file, 'utf8');
    const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    // The recordings, or one line saying they are missing, and then the game
    assert.equal(scripts.length, 1 + (full ? fs.readdirSync(songFolder).filter((n) => n.endsWith('.js')).length : 1));
    assert.equal(page.match(/<\/script/gi).length, scripts.length, 'nothing inside may end a script early');
    let outside = page; // the page without the game's code
    for (const script of scripts) {
      assert.ok(!script.includes('<!--'));
      assert.doesNotThrow(() => new (require('vm').Script)(script));
      outside = outside.replace(script, '');
    }
    assert.equal(scripts[0].includes('__FESTIVAL_SMALL__ = true'), !full);
    assert.doesNotMatch(outside, /<link|<script[^>]+src|festival\.(js|css)|url\((?!['"]?data:)/i);
    assert.equal(outside.match(/Permission is hereby granted/g).length, 4);
    assert.match(outside, /Copyright \(c\) 2024, Mapbox/, 'three has Earcut inside');
    assert.equal(outside.includes('creativecommons.org/licenses/by/4.0'), full, 'recordings must come with their credit');
    assert.equal(outside.match(/-->/g).length, 1);
  });
}

test('tokens are counted once per reply, and only from today', async () => {
  const config = temp();
  const project = temp();
  process.env.CLAUDE_CONFIG_DIR = config;
  const usage = new Usage();
  delete process.env.CLAUDE_CONFIG_DIR;
  const noon = new Date().setHours(12, 0, 0, 0);
  const reply = (id, chat, folder, time, out) => JSON.stringify({
    type: 'assistant', sessionId: chat, cwd: folder, timestamp: new Date(time).toISOString(),
    message: { id, content: 'private words', usage: { input_tokens: 10, cache_creation_input_tokens: 90, cache_read_input_tokens: 1000, output_tokens: out } }
  }) + '\n';
  const dir = path.join(config, 'projects', 'game');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'a.jsonl');
  fs.writeFileSync(file, reply('m0', 'A', project, noon - 864e5, 7) + reply('m1', 'A', project, noon, 1) + reply('m1', 'A', project, noon, 50) + 'broken "usage"\n' + '{"half":');
  fs.writeFileSync(path.join(dir, 'b.jsonl'), reply('m2', 'B', temp(), noon + 5000, 50));
  await usage.update();
  let s = usage.summary([project]);
  assert.deepEqual(s.today, { read: 200, wrote: 100, again: 2000 });
  assert.deepEqual(s.chat, { read: 200, wrote: 57, again: 2000 }); // the whole chat, including yesterday
  assert.equal(s.limits, null);
  assert.equal(usage.lastReply([project]), noon);
  assert.equal(usage.lastReply([temp()]), 0);
  assert.doesNotMatch(JSON.stringify([...usage.replies.values()]), /private/);

  fs.appendFileSync(file, 'x}\n' + reply('m3', 'A', project, noon, 10));
  fs.writeFileSync(path.join(config, '.claude.json'), JSON.stringify({ cachedUsageUtilization: { fetchedAtMs: 5, utilization: { limits: [
    { kind: 'session', percent: 11, resets_at: '2026-12-26T21:50:00+00:00' }, { kind: 'mystery', percent: 5 }, { kind: 'weekly_all', percent: 140, resets_at: null }] } } }));
  await usage.update();
  s = usage.summary([project]);
  assert.equal(s.today.wrote, 110);
  assert.deepEqual(s.limits, { checked: 5, items: [
    { name: '5-hour limit', percent: 11, resets: Date.parse('2026-12-26T21:50:00Z') }, { name: 'Weekly limit', percent: 100, resets: 0 }] });
  for (const odd of [null, {}, { cachedUsageUtilization: 4 }, { cachedUsageUtilization: { fetchedAtMs: 1, utilization: { limits: [null, 3] } } }]) assert.equal(readLimits(odd), null);
});

test('project folder matching', () => {
  const p = path.resolve('/a/game');
  assert.ok(isInside(p, p));
  assert.ok(isInside(path.join(p, 'src'), p));
  assert.ok(!isInside(path.resolve('/a/game2'), p));
  assert.ok(!isInside(path.resolve('/a'), p));
});

test('the real hook script writes a safe note that can be read back', { skip: process.platform !== 'win32' }, () => {
  const config = temp();
  const project = temp();
  const settingsFile = path.join(config, 'settings.json');
  fs.writeFileSync(settingsFile, JSON.stringify(theirs));
  process.env.CLAUDE_CONFIG_DIR = config;
  const link = new ClaudeLink(temp(), path.join(__dirname, '..'));
  delete process.env.CLAUDE_CONFIG_DIR;

  const backup = link.connect();
  assert.ok(link.connected);
  assert.deepEqual(JSON.parse(fs.readFileSync(backup, 'utf8')), theirs);

  // Run it exactly the way the settings file says to.
  const fire = (event, extra) => {
    const hook = JSON.parse(fs.readFileSync(settingsFile, 'utf8')).hooks[event].at(-1).hooks[0];
    const run = spawnSync(hook.command, hook.args, { input: JSON.stringify({ hook_event_name: event, cwd: project, ...extra }), encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, '');
  };
  fire('UserPromptSubmit', { prompt: 'my private words' });
  fire('PreToolUse', { tool_name: 'Edit', tool_input: { file_path: `${project}\\src\\café ★.js`, new_string: 'secret code' } });
  fire('Stop', { cwd: 'C:\\somewhere-else' });

  const signals = link.readNew([project]);
  assert.deepEqual(signals.map((s) => s.event), ['UserPromptSubmit', 'PreToolUse']);
  assert.match(describe(signals[1]).text, /café ★\.js/);
  assert.doesNotMatch(fs.readFileSync(link.log, 'utf8'), /private|secret/);
  assert.deepEqual(link.readNew([project]), []);

  // Bad input must never bother Claude.
  assert.equal(spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', link.script, '-Out', link.log], { input: 'not json' }).status, 0);

  link.disconnect();
  assert.deepEqual(JSON.parse(fs.readFileSync(settingsFile, 'utf8')), theirs);
});

test('the theme is readable (contrast at least 4.5 to 1)', () => {
  const theme = JSON.parse(fs.readFileSync(path.join(__dirname, '../themes/cursed-arcade-color-theme.json'), 'utf8'));
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const c = theme.colors;
  for (const t of theme.tokenColors) {
    assert.ok(ratio(t.settings.foreground, c['editor.background']) >= 4.5, `${t.scope}: ${t.settings.foreground}`);
  }
  const pairs = [
    ['sideBar.foreground', 'sideBar.background'], ['statusBar.foreground', 'statusBar.background'], ['button.foreground', 'button.background'],
    ['tab.inactiveForeground', 'tab.inactiveBackground'], ['badge.foreground', 'badge.background'], ['input.placeholderForeground', 'input.background'],
    ['list.activeSelectionForeground', 'list.activeSelectionBackground'], ['panelTitle.inactiveForeground', 'panel.background'], ['terminal.ansiBrightBlack', 'terminal.background']
  ];
  for (const [fg, bg] of pairs) assert.ok(ratio(c[fg], c[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(c[fg], c[bg]).toFixed(2)}`);
});

if (!process.argv.includes(HERE)) for (const name of FILES) require(`./${name}`);
