// Quick tests for the parts that don't need a VS Code window.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { SaveFile, levelFor, samePath } = require('../src/save');
const { IDEAS, pickQuests } = require('../src/ideas');
const { explain, plainText } = require('../src/explain');
const { detectProject } = require('../src/project');
const { Usage, readLimits } = require('../src/usage');
const { ClaudeLink, addHooks, removeHooks, isConnected, describe, isInside } = require('../src/claude');

const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cursed arcade '));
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

test('the Arcade starts even when old Claude signals are waiting', async () => {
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
  const vscode = having({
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
  const context = { subscriptions: [], extensionPath: path.join(__dirname, '..'), extensionUri: {}, globalStorageUri: { fsPath: storage }, globalState: { get: (k, d) => d, update: async () => {} } };
  try {
    const arcade = require('../src/extension').activate(context);
    await new Promise((r) => setTimeout(r, 100));
    assert.match(arcade.snapshot().claude.activity[0].text, /finished/);
    assert.equal(arcade.snapshot().errors.count, 1); // not the one from the folder next door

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

test('Smidge Festival opens safely, once, and remembers your keys', async () => {
  const Module = require('module');
  const load = Module._load;
  const posted = [];
  let panels = 0;
  let receive;
  const panel = {
    iconPath: null, visible: true, reveal() {}, onDidDispose() {}, onDidChangeViewState() {},
    webview: { cspSource: 'https://safe.example', asWebviewUri: (u) => u, postMessage: (m) => posted.push(m), onDidReceiveMessage: (f) => { receive = f; }, html: '' }
  };
  const vscode = { ViewColumn: { Active: 1 }, Uri: { joinPath: (...parts) => parts.join('/') }, window: { createWebviewPanel: () => { panels++; return panel; } } };
  Module._load = (name, ...rest) => (name === 'vscode' ? vscode : load(name, ...rest));
  delete require.cache[require.resolve('../src/festival')];
  try {
    const { Festival } = require('../src/festival');
    const kept = {};
    let changes = 0;
    const game = new Festival({ extensionUri: 'ext', globalState: { get: (k) => kept[k], update: async (k, v) => { kept[k] = v; } } }, () => changes++);
    assert.deepEqual(game.summary(), { keys: ['D', 'F', 'J', 'K'], boost: 'Space', best: [] });
    game.open();
    await receive({ type: 'festival-save', data: { settings: { keys: ['KeyA', 'Space', 'ArrowLeft', 'KeyL'], note: '</script><b>' }, bests: { hard: { score: 1200 } } } });
    await receive({ type: 'festival-save', data: 'nonsense' });
    await receive({ type: 'festival-save', data: { settings: 'x'.repeat(30000) } });
    assert.equal(changes, 1);
    assert.deepEqual(game.summary(), { keys: ['A', 'Space', '←', 'L'], boost: 'B', best: [{ name: 'Hard', score: 1200 }] });
    // A second window that knows of no record, or a lower one, can't erase this one.
    await receive({ type: 'festival-save', data: { settings: { keys: ['KeyA', 'Space', 'ArrowLeft', 'KeyL'] }, bests: {} } });
    await receive({ type: 'festival-save', data: { settings: { keys: ['KeyA', 'Space', 'ArrowLeft', 'KeyL'], note: '</script><b>' }, bests: { hard: { score: 900 }, easy: { score: 50 }, hacked: 1 } } });
    assert.deepEqual(kept.festival.bests, { easy: { score: 50 }, hard: { score: 1200 } });
    await receive({ type: 'festival-save', data: { settings: kept.festival.settings, bests: { hard: { score: 1300 } } } });
    assert.deepEqual(kept.festival.bests, { easy: { score: 50 }, hard: { score: 1300 } });
    game.open('settings');
    assert.equal(panels, 1);
    assert.deepEqual(posted, [{ type: 'festival-open', screen: 'settings' }]);
    const page = game.html(panel.webview, 'settings');
    assert.ok(!page.includes('</script><b>'), 'saved text must not break out of the script');
    assert.ok(!page.includes('unsafe'));
  } finally {
    Module._load = load;
    delete require.cache[require.resolve('../src/festival')];
  }
});

test('the packed game is complete', () => {
  const dir = path.join(__dirname, '..', 'media', 'festival');
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const file of ['festival.js', 'festival.css']) {
    assert.ok(page.includes(file));
    assert.ok(fs.statSync(path.join(dir, file)).size > 1000);
  }
  assert.ok(!page.includes('type="module"'), 'module scripts do not run from a file');
});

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
