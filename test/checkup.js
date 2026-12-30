// Tests for "Check smidge.vscode for Problems". It has to find real problems, and looking must never change or show anything private.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { ROOT, withArcade, fakeVscode, forget, temp } = require('./fake-vscode');
const Module = require('module');

const COMMAND = 'cursedArcade.checkup';
const NAMES = ['smidge.vscode', 'VS Code', 'Project folder', 'Smidge watches Claude Code', 'Smidge Festival', 'Room for your saves', 'XP and quests', 'Scores and Smidgets', 'Your old VS Code settings'];
const lines = (question) => Object.fromEntries(question.buttons.filter((x) => x.line).map((x) => [x.line.name, x.line]));
// Opens the list, and says what was in it. choose: which line to pick
async function openList(world, choose = () => undefined) {
  const from = world.log.asked.length;
  world.vscode.version = '1.151.1';
  const old = world.answer;
  world.answer = (q) => (q.kind === 'pick' ? choose(q.buttons) : old(q));
  await world.commands[COMMAND]();
  world.answer = old;
  const [question, ...rest] = world.log.asked.slice(from);
  return { question, rest, lines: lines(question) };
}
// The add-on saves its project list just after the start. That is not the checkup, so wait for it
const started = () => new Promise((done) => setTimeout(done, 100));
// Everything in a folder, with its content
const all = (dir, from = dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((x) => {
  const file = path.join(dir, x.name);
  return x.isDirectory() ? [[path.relative(from, file), 'folder'], ...all(file, from)] : [[path.relative(from, file), fs.readFileSync(file, 'utf8')]];
});
const settingsFile = () => path.join(process.env.CLAUDE_CONFIG_DIR, 'settings.json');
const claudeModule = () => require(path.join(ROOT, 'src', 'claude'));

test('checkup: the command is there, and a healthy add-on is told so', () => withArcade({ trusted: true }, async (world) => {
  const { commands } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).contributes;
  assert.deepEqual(commands.find((c) => c.command === COMMAND), { command: COMMAND, category: 'smidge.vscode', title: 'Check smidge.vscode for Problems' });
  const { question, lines: found } = await openList(world);
  assert.deepEqual(Object.keys(found), NAMES);
  assert.deepEqual(Object.values(found).filter((l) => l.state === 'look'), []);
  assert.match(question.options.placeHolder, /Everything looks fine/);
  assert.match(found['smidge.vscode'].text, new RegExp(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version.replace(/\./g, '\\.')));
  for (const item of question.buttons) assert.ok(item.detail.length > 10 && !/undefined|null|\[object|!/.test(item.label + item.detail), item.detail);
}));

test('checkup: looking changes nothing and shows nothing private', () => withArcade({ memory: { festival: { settings: {} } } }, async (world) => {
  await started();
  fs.writeFileSync(settingsFile(), JSON.stringify({ env: { SECRET: 'sk-ant-very-private' }, hooks: {} }));
  fs.writeFileSync(path.join(world.storage, 'save.json'), '{ broken');
  const before = [all(world.storage), all(process.env.CLAUDE_CONFIG_DIR), structuredClone(world.memory), world.log.kept.length, world.log.config.length];
  let copied;
  world.vscode.env.clipboard.writeText = async (text) => { copied = text; };
  const { question } = await openList(world, (items) => items.find((x) => x.copy));
  assert.deepEqual([all(world.storage), all(process.env.CLAUDE_CONFIG_DIR), structuredClone(world.memory), world.log.kept.length, world.log.config.length], before);
  assert.deepEqual([world.log.opened, world.log.terminals], [[], []]);
  const shown = JSON.stringify(question.buttons) + copied;
  for (const secret of [world.storage, world.project, ROOT, os.homedir(), os.userInfo().username, os.hostname(), path.basename(world.project), 'very-private', process.env.CLAUDE_CONFIG_DIR]) {
    assert.ok(!shown.includes(secret) && !shown.includes(JSON.stringify(secret).slice(1, -1)), secret);
  }
  // Versions, yes and no
  for (const row of copied.split('\n')) assert.match(row, /^[\w .]+: (?:[\d.]+|yes|no|none yet|none open|not needed|(?:Windows|macOS|Linux|other) \S+)(?: \([\w .]+: (?:yes|no|[\d.]+)\))?$/, row);
  assert.match(copied, /Save readable: no/);
}));

test('checkup: a damaged save is found, and stays where it is', () => withArcade({}, async (world) => {
  await started();
  const file = path.join(world.storage, 'save.json');
  for (const text of ['', '{ "xp": 5', '[]', 'null', '7']) {
    fs.writeFileSync(file, text);
    const line = (await openList(world)).lines['XP and quests'];
    assert.equal(line.state, 'look', text);
    assert.equal(fs.readFileSync(file, 'utf8'), text);
  }
  fs.writeFileSync(file, JSON.stringify({ xp: 150 }));
  fs.writeFileSync(`${file}.damaged-1700000000000`, 'x');
  const line = (await openList(world)).lines['XP and quests'];
  assert.equal(line.state, 'fine');
  assert.match(line.text, /level 2\. An older save was damaged/);
}));

test('checkup: a damaged save of the game is found, and the game is offered', () => withArcade({ memory: { festival: 'nonsense' } }, async (world) => {
  world.answer = (q) => q.buttons[0];
  const { rest } = await openList(world, (items) => items.find((x) => x.line?.name === 'Scores and Smidgets'));
  assert.deepEqual([rest[0].kind, rest[0].buttons], ['warning', ['Open the game']]);
  assert.deepEqual(world.log.ran.at(-1), ['cursedArcade.festival']);
}));

test('checkup: nothing happens until you press the button', () => withArcade({ trusted: false }, async (world) => {
  const ran = () => world.log.ran.filter(([name]) => !name.startsWith('setContext')).length;
  const before = ran();
  const first = await openList(world, (items) => items.find((x) => x.line?.name === 'Project folder'));
  assert.equal(first.lines['Project folder'].state, 'look');
  assert.match(first.question.options.placeHolder, /One thing needs a look/);
  assert.equal(ran(), before);
  world.answer = () => 'Trust settings';
  await openList(world, (items) => items.find((x) => x.line?.name === 'Project folder'));
  assert.deepEqual(world.log.ran.at(-1), ['workbench.trust.manage']);
}));

test('checkup: without a folder that is only good to know', () => withArcade({ roots: [] }, async (world) => {
  const line = (await openList(world)).lines['Project folder'];
  assert.deepEqual([line.state, line.offer[1]], ['info', 'workbench.action.files.openFolder']);
}));

test('checkup: every state of the connection to Claude Code', () => withArcade({}, async (world) => {
  const { look } = require(path.join(ROOT, 'src', 'checkup'));
  const { addHooks, claudePlaces } = claudeModule();
  const { script, log } = claudePlaces(world.storage);
  const state = async (settings, platform = 'win32') => {
    if (settings === undefined) fs.rmSync(settingsFile(), { force: true });
    else fs.writeFileSync(settingsFile(), typeof settings === 'string' ? settings : JSON.stringify(settings));
    const line = (await look(world.context, platform)).find((l) => l.name === 'Smidge watches Claude Code');
    return [line.state, line.fact];
  };
  const full = addHooks({ model: 'x' }, script, log);
  assert.deepEqual(await state(undefined), ['info', 'no']);
  assert.deepEqual(await state(''), ['info', 'no']);
  assert.deepEqual(await state({ hooks: { Stop: [{ hooks: [{ type: 'command', command: 'other' }] }] } }), ['info', 'no']);
  assert.deepEqual(await state(full), ['look', 'yes (script there: no)']);
  fs.writeFileSync(script, 'x');
  assert.deepEqual(await state(full), ['fine', 'yes']);
  const { Stop, ...some } = full.hooks;
  assert.ok(Stop);
  assert.deepEqual(await state({ hooks: some }), ['look', 'no (a part of it: yes)']);
  for (const odd of ['{ broken', '[]', '7', '{"hooks":[]}', '{"hooks":{"Stop":5}}']) assert.deepEqual(await state(odd), ['look', 'no (its settings readable: no)'], odd);
  assert.deepEqual(await state('{ broken', 'darwin'), ['info', 'no']); // not even looked at
}));

test('checkup: missing or empty files of the game, a newer version, and backups', () => withArcade({}, async (world) => {
  const { look } = require(path.join(ROOT, 'src', 'checkup'));
  const beside = temp();
  const home = path.join(beside, 'cursed-arcade.cursed-arcade-1.0.0');
  const put = (name, text) => { const file = path.join(home, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  put('package.json', JSON.stringify({ publisher: 'cursed-arcade', name: 'cursed-arcade', version: '1.0.0' }));
  for (const name of ['index.html', 'festival.js', 'festival.css', 'songs/monkeys-spinning-monkeys.js', 'songs/pixelland.js']) put(`media/festival/${name}`, 'x');
  const context = { ...world.context, extensionPath: home };
  const line = async (name) => (await look(context)).find((l) => l.name === name);
  assert.equal((await line('Smidge Festival')).state, 'fine');
  put('media/festival/festival.js', '');
  assert.match((await line('Smidge Festival')).text, /^One file of the game can't be found/);
  fs.rmSync(path.join(home, 'media'), { recursive: true });
  assert.match((await line('Smidge Festival')).text, /^5 files/);
  assert.equal((await line('smidge.vscode')).state, 'fine');
  fs.mkdirSync(path.join(beside, 'cursed-arcade.cursed-arcade-1.0.1'));
  fs.writeFileSync(path.join(beside, 'cursed-arcade.cursed-arcade-1.0.1', 'package.json'), '{"version":"1.0.1"}');
  assert.deepEqual([(await line('smidge.vscode')).state, (await line('smidge.vscode')).offer[1]], ['look', 'workbench.action.reloadWindow']);

  assert.equal((await line('Your old VS Code settings')).fact, 'not needed');
  await world.context.globalState.update('cozyBackup', { 'editor.fontSize': { old: null, wasSet: false, applied: 16 } });
  assert.deepEqual([(await line('Your old VS Code settings')).state, (await line('Your old VS Code settings')).offer[1]], ['info', 'cursedArcade.restore']);
  fs.mkdirSync(path.join(world.storage, 'backups'), { recursive: true });
  fs.writeFileSync(path.join(world.storage, 'backups', 'vscode-settings-1700000000000.json'), '{}');
  assert.equal((await line('Your old VS Code settings')).state, 'fine');
}));

test('checkup: a folder that can not be written is found, and no test file stays behind', () => withArcade({}, async (world) => {
  const { look } = require(path.join(ROOT, 'src', 'checkup'));
  const line = async () => (await look(world.context)).find((l) => l.name === 'Room for your saves');
  const real = fs.writeFileSync;
  for (const [code, words] of [['ENOSPC', /disk is full/], ['EACCES', /does not let/], ['EPERM', /does not let/], ['EROFS', /does not let/], ['EIO', /did not work/]]) {
    fs.writeFileSync = (file, ...rest) => { if (/checkup-/.test(file)) { real(file, 'half'); throw Object.assign(new Error(`private ${file}`), { code }); } return real(file, ...rest); };
    try {
      const found = await line();
      assert.equal(found.state, 'look', code);
      assert.match(found.text, words);
      assert.doesNotMatch(found.text, /private/);
    } finally { fs.writeFileSync = real; }
  }
  assert.deepEqual(fs.readdirSync(world.storage).filter((x) => /checkup/.test(x)), []);
  assert.equal((await line()).state, 'fine');
  world.context.globalStorageUri = { fsPath: path.join(world.storage, 'gone') };
  assert.match((await line()).text, /is not there/);
  assert.ok(!fs.existsSync(path.join(world.storage, 'gone')), 'looking must not make the folder');
}));

test('checkup: it still works when the rest of the add-on could not start', async () => {
  const storage = path.join(temp(), 'a file, not a folder');
  fs.writeFileSync(storage, '');
  const world = fakeVscode({ storage });
  const load = Module._load, claude = process.env.CLAUDE_CONFIG_DIR, error = console.error;
  console.error = () => {};
  process.env.CLAUDE_CONFIG_DIR = temp();
  Module._load = (name, ...rest) => (name === 'vscode' ? world.vscode : load(name, ...rest));
  forget();
  try {
    require(path.join(ROOT, 'src', 'extension')).activate(world.context);
    const { lines: found } = await openList(world);
    assert.deepEqual(Object.keys(found), NAMES);
    assert.equal(found['Room for your saves'].state, 'look');
    assert.equal(found['Smidge Festival'].state, 'fine');
  } finally {
    Module._load = load;
    console.error = error;
    if (claude === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = claude;
    forget();
  }
});
