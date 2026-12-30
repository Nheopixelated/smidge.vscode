// Tests for computers that are not like ours: links, read-only files, a crash in the middle, no Claude Code, another name for Python.
// Everything happens in temp folders. The real settings of Claude Code are never touched.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const { ROOT, checkPage, fakeVscode, forget, temp, withArcade } = require('./fake-vscode');
const { ClaudeLink, isConnected } = require('../src/claude');
const { detectProject } = require('../src/project');

const WIN = process.platform === 'win32';
const THEIRS = `${JSON.stringify({ model: 'opus', env: { SECRET: 'x' } }, null, 4)}\n`;
const read = (file) => fs.readFileSync(file, 'utf8');
// A connection with a settings folder of its own
function connection(text = THEIRS) {
  const config = temp(), was = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = config;
  let link;
  try { link = new ClaudeLink(temp(), ROOT); } finally { if (was === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = was; }
  assert.equal(path.dirname(link.settingsFile), config);
  if (text !== null) fs.writeFileSync(link.settingsFile, text);
  return { link, config, file: link.settingsFile, copies: () => fs.readdirSync(config).filter((x) => /before-cursed-arcade/.test(x)).sort(), left: (dir = config) => fs.readdirSync(dir).filter((x) => /\.tmp$/.test(x)) };
}
// Runs something while one function of fs behaves differently
function withFs(name, make, job) {
  const real = fs[name];
  fs[name] = make(real);
  try { return job(); } finally { fs[name] = real; }
}
const broken = (code) => Object.assign(new Error(code), { code });

// ---------- The settings of Claude Code ----------
test('Claude settings: the new file takes the place of the old one in one step', () => {
  const { link, config, file, copies, left } = connection();
  const written = [];
  withFs('writeFileSync', (real) => (to, ...rest) => { written.push(String(to)); return real(to, ...rest); }, () => link.connect());
  assert.ok(!written.includes(file), 'the real file must not be written piece by piece');
  assert.ok(isConnected(JSON.parse(read(file))));
  assert.equal(read(path.join(config, copies()[0])), THEIRS);
  link.disconnect();
  assert.deepEqual(JSON.parse(read(file)), JSON.parse(THEIRS));
  assert.deepEqual(left(), []);
});

test('Claude settings: without a file or a folder, both are made', () => {
  const { link, config, file, copies } = connection(null);
  fs.rmSync(config, { recursive: true });
  assert.equal(link.connect(), null);
  assert.ok(isConnected(JSON.parse(read(file))));
  assert.deepEqual(copies(), []);
});

test('Claude settings: when it breaks off, the old file is still there', () => {
  const half = (real) => (to, text, ...rest) => { if (!/\.tmp$/.test(to)) return real(to, text, ...rest); real(to, text.slice(0, 20), ...rest); throw broken('ENOSPC'); };
  for (const [name, make] of [['writeFileSync', half], ['renameSync', () => () => { throw broken('EIO'); }]]) {
    const { link, file, left } = connection();
    withFs(name, make, () => assert.throws(() => link.connect(), /ENOSPC|EIO/));
    assert.equal(read(file), THEIRS, name);
    assert.deepEqual(left(), [], name);
    link.connect();
    assert.ok(link.connected, 'and the next try works');
  }
});

test('Claude settings: what a power cut leaves behind goes away later, and nothing else does', () => {
  const { link, config, file, left } = connection();
  // The computer goes off before the last step, so nobody tidies up either
  withFs('renameSync', () => () => { throw broken('EIO'); }, () => withFs('rmSync', () => () => { throw broken('EIO'); }, () => assert.throws(() => link.connect())));
  assert.equal(read(file), THEIRS);
  const [rest] = left();
  assert.match(rest, /^settings\.json\.smidge-[0-9a-f]{16}\.tmp$/);
  const others = ['settings.json.tmp', 'settings.json.smidge-notes.tmp', `other.json.smidge-${'a'.repeat(16)}.tmp`];
  const old = new Date(Date.now() - 3600e3);
  for (const name of others) { fs.writeFileSync(path.join(config, name), ''); fs.utimesSync(path.join(config, name), old, old); }
  link.connect();
  assert.ok(left().includes(rest), 'a fresh one can belong to another window');
  fs.utimesSync(path.join(config, rest), old, old);
  link.disconnect();
  assert.deepEqual(left().sort(), others.sort());
});

test('Claude settings: a read-only file stays as it is', { skip: !WIN && process.getuid?.() === 0 && 'an administrator may write everything here' }, () => {
  const { link, file, left } = connection();
  fs.chmodSync(file, 0o444);
  try {
    assert.throws(() => link.connect(), /read-only/);
    assert.equal(read(file), THEIRS);
    assert.deepEqual(left(), []);
  } finally { fs.chmodSync(file, 0o644); }
});

test('Claude settings: only you may read it, before and after', () => {
  const { link, config, file, copies } = connection();
  fs.chmodSync(file, 0o600);
  const asked = {}; // Windows has no such numbers, so there the old file only pretends, and we look at what was asked for
  const note = (real) => (x, ...rest) => { asked[/\.tmp$/.test(x) ? 'new' : 'copy'] = rest.at(-1).mode ?? rest.at(-1); return real(x, ...rest); };
  const pretend = (real) => (x, ...rest) => { const found = real(x, ...rest); if (WIN && x === file) found.mode = 0o100600; return found; };
  withFs('statSync', pretend, () => withFs('writeFileSync', note, () => link.update((x) => x)));
  assert.deepEqual(asked, { copy: 0o600, new: 0o600 });
  if (!WIN) for (const x of [file, path.join(config, copies()[0])]) assert.equal(fs.statSync(x).mode & 0o777, 0o600, x);
});

// Making a link to a file needs a special right on Windows. Where it is missing, the same answers of Windows are pretended
test('Claude settings: a link stays a link, and the file it points to is changed', () => {
  const { link, file, left } = connection();
  const elsewhere = temp(), target = path.join(elsewhere, 'my settings.json');
  fs.renameSync(file, target);
  let real = true;
  try { fs.symlinkSync(target, file, 'file'); } catch (error) { if (error.code !== 'EPERM') throw error; real = false; }
  if (real) {
    link.connect();
    assert.ok(fs.lstatSync(file).isSymbolicLink());
  } else {
    const via = (f) => (x, ...rest) => f(x === file ? target : x, ...rest);
    const pretend = [['lstatSync', (f) => (x, ...rest) => (x === file ? { isSymbolicLink: () => true } : f(x, ...rest))], ...['statSync', 'readFileSync', 'accessSync', 'realpathSync'].map((name) => [name, via])];
    pretend.reduce((job, [name, make]) => () => withFs(name, make, job), () => link.connect())();
    assert.ok(!fs.existsSync(file), 'something was put in the place of the link');
  }
  assert.ok(isConnected(JSON.parse(read(target))));
  assert.deepEqual([left(), left(elsewhere)], [[], []]);
});

test('Claude settings: a file with two names keeps both', () => {
  const { link, config, file } = connection();
  const second = path.join(config, 'second.json');
  fs.linkSync(file, second);
  link.connect();
  assert.ok(isConnected(JSON.parse(read(second))));
});

test('Claude settings: the first copy and the newest five stay, and no other file is touched', () => {
  const { link, config, file, copies } = connection();
  const name = (n) => `settings.json.before-cursed-arcade-${n}`;
  const old = [1700000000001, 1700000000002, 1700000000003, 1700000000004, 1700000000005, 1700000000006].map(name);
  for (const x of old) fs.writeFileSync(path.join(config, x), x);
  const others = [name('17'), name('1700000000001.txt'), name('mine'), `my-${name(1700000000001)}`, 'settings.json.before-1700000000001', 'settings.local.json'];
  for (const x of others) fs.writeFileSync(path.join(config, x), x);
  fs.mkdirSync(path.join(config, name(1600000000000)));
  const mine = [link.connect(), link.disconnect()].map((x) => path.basename(x));
  const expected = [old[0], ...old.slice(-3), ...mine];
  assert.equal(new Set(expected).size, 6);
  for (const x of [...expected, ...others, name(1600000000000)]) assert.ok(fs.existsSync(path.join(config, x)), x);
  for (const x of old.slice(1, 3)) assert.ok(!fs.existsSync(path.join(config, x)), x);
  assert.equal(copies().length, 6 + 4 + 1, 'ours, the four that only look like ours, and the folder');
  assert.equal(read(path.join(config, old[0])), old[0]);
  assert.deepEqual(JSON.parse(read(file)), JSON.parse(THEIRS));
});

// ---------- Python has several names ----------
test('Python is found under the name it has on this system', () => {
  const folder = temp();
  fs.writeFileSync(path.join(folder, 'main.py'), '');
  const STORE = 'C:\\Users\\me\\AppData\\Local\\Microsoft\\WindowsApps\\';
  const answer = (platform, there) => detectProject(folder, (name) => there[name] ?? null, platform);
  for (const [platform, there, command] of [
    ['darwin', { python3: '/usr/bin/python3' }, 'python3 "main.py"'],
    ['linux', { python3: '/usr/bin/python3', python: '/usr/bin/python' }, 'python "main.py"'],
    ['linux', { py: '/usr/bin/py' }, undefined], // another program there
    ['win32', { py: 'C:\\Windows\\py.exe' }, 'py "main.py"'],
    ['win32', { python: 'C:\\Python\\python.exe', py: 'C:\\Windows\\py.exe' }, 'python "main.py"'],
    ['win32', { python: `${STORE}python.exe`, python3: `${STORE}python3.exe`, py: 'C:\\Windows\\py.exe' }, 'py "main.py"'],
    ['win32', { python: `${STORE}python.exe`, python3: `${STORE}python3.exe` }, 'python "main.py"']
  ]) {
    const found = answer(platform, there);
    assert.equal(found.command, command, `${platform} ${Object.keys(there)}`);
    assert.equal(found.missing?.name, command ? undefined : 'Python');
    assert.equal(found.steps.some((x) => /was not found/.test(x)), !!command && Object.values(there).every((x) => x.startsWith(STORE)));
  }
});

// ---------- Without Claude Code ----------
test('without Claude Code, the next step is never to get it', async () => {
  const tips = (files, extensions) => {
    const project = temp();
    for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(project, name), text);
    return withArcade({ project, extensions }, (world) => world.arcade.snapshot().next);
  };
  const about = (tip) => /claude/i.test(tip.text + tip.label);
  for (const files of [{}, { 'index.html': '' }, { 'main.xyz': '' }]) {
    const without = await tips(files, {});
    assert.ok(without.length && !about(without[0]), JSON.stringify(without));
    assert.deepEqual(without.filter(about).map((x) => x.name), ['findClaude']);
    assert.equal(without.at(-1).name, 'findClaude');
    assert.match(without.at(-1).text, /don't need it/);
    const withIt = await tips(files, { 'anthropic.claude-code': {} });
    assert.ok(!withIt.some((x) => x.name === 'findClaude'));
  }
  assert.equal((await tips({}, { 'anthropic.claude-code': {} }))[0].name, 'askClaude');
});

// ---------- Pages ----------
const strict = (html) => assert.match(html.match(/Content-Security-Policy" content="([^"]*)"/)[1], /; base-uri 'none'; form-action 'none'$/);
test('no page can be turned to another address or send a form', () => withArcade({}, async (world) => {
  for (const place of ['mascot', 'dashboard']) strict((await world.side(place)).html);
  for (const command of ['openLobby', 'festival', 'agentHub']) {
    const before = world.panels.length;
    await world.commands[`cursedArcade.${command}`]();
    assert.equal(world.panels.length, before + 1, command);
    strict(world.panels.at(-1).webview.html);
  }
}));

test('when the folder for the saves can\'t be made, the panels say so and offer the check', async () => {
  const storage = path.join(temp(), 'a file, not a folder');
  fs.writeFileSync(storage, '');
  const world = fakeVscode({ storage });
  world.vscode.version = '1.151.1';
  const load = Module._load, claude = process.env.CLAUDE_CONFIG_DIR, error = console.error;
  process.env.CLAUDE_CONFIG_DIR = temp();
  console.error = () => {};
  Module._load = (name, ...rest) => (name === 'vscode' ? world.vscode : load(name, ...rest));
  forget();
  try {
    require(path.join(ROOT, 'src', 'extension')).activate(world.context);
    for (const place of ['mascot', 'dashboard']) {
      const said = [];
      const webview = { html: '', cspSource: 'https://safe.example', asWebviewUri: (u) => `https://safe.example/${path.relative(ROOT, u.fsPath).split(path.sep).join('/')}`, onDidReceiveMessage: (f) => { said.push(f); } };
      world.views[`cursedArcade.${place}`].resolveWebviewView({ webview });
      checkPage(webview.html);
      strict(webview.html);
      assert.match(webview.html, /can't start[\s\S]*<button/);
      assert.deepEqual(webview.options.localResourceRoots.map((x) => x.fsPath), [path.join(ROOT, 'media')]);
      const asked = world.log.asked.length;
      for (const odd of [null, 5, 'checkup', { type: 'do', name: 'setup' }]) await said[0](odd);
      assert.equal(world.log.asked.length, asked, 'only the one word counts');
      await said[0]({ type: 'checkup' });
      assert.equal(world.log.asked.at(-1).message, 'Check smidge.vscode for Problems');
    }
  } finally {
    Module._load = load;
    console.error = error;
    if (claude === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = claude;
    forget();
  }
});

// ---------- Licences ----------
test('the licence of Earcut travels with the game, for the version that is inside', (t) => {
  const plain = (file) => read(file).replace(/\r+\n/g, '\n').trim();
  const text = plain(path.join(ROOT, 'smidge-festival', 'licences', 'earcut.txt'));
  assert.match(text, /^ISC License\n\nCopyright \(c\) \d{4}, Mapbox\n/);
  assert.ok(plain(path.join(ROOT, 'media', 'festival', 'LICENSES.txt')).includes(`earcut (a part of three)\n\n${text}`));
  const inside = path.join(ROOT, 'smidge-festival', 'node_modules', 'three', 'src', 'extras', 'lib', 'earcut.js');
  if (fs.existsSync(inside)) assert.match(read(inside), /mapbox\/earcut version 3\.0\.2\b/, 'three brings another version now: get the licence of that one');
  else t.diagnostic('npm install has not run, so the version inside three was not looked at');
});
