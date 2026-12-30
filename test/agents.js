// Tests for the Agent Hub. The helpers are pretend ones (test/fakes/agent.js), but they run as real programs,
// so these tests also see programs that crash, never stop talking or start programs of their own.
const { test, describe, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT, part, checkPage, temp, withArcade } = require('./fake-vscode');

const WIN = process.platform === 'win32';
const AGENT = path.join(__dirname, 'fakes', 'agent.js');
// tools/build.ps1 runs the tests with the Node inside VS Code. That program must never be started here: run.js takes away the
// variable that makes it act like Node, so every start would open a real VS Code window. Then the real Node from PATH is used.
const NODE = !process.versions.electron ? process.execPath
  : (process.env.PATH || '').split(path.delimiter).map((dir) => path.join(dir, WIN ? 'node.exe' : 'node')).find((file) => path.isAbsolute(file) && fs.existsSync(file));
if (!NODE) {
  test.skip('Agent Hub: these tests need Node itself on this computer', () => {});
  return;
}
const parts = Object.fromEntries(['providers', 'find', 'run', 'sessions', 'custom', 'guard'].map((name) => [name, part('agents', `${name}.js`)]));
const { PROVIDERS, provider } = parts.providers ?? {};
const { find, version } = parts.find ?? {};
const { start } = parts.run ?? {};
const { Sessions } = parts.sessions ?? {};
const { clean } = parts.custom ?? {};
const { refuse, redact, links } = parts.guard ?? {};
const hub = part('hub.js');
const needs = (...what) => (what.every(Boolean) ? test : test.skip);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(question, ms = 8000, what = 'it never happened') {
  const end = Date.now() + ms;
  for (;;) {
    const answer = await question();
    if (answer) return answer;
    if (Date.now() > end) assert.fail(typeof what === 'function' ? what() : what);
    await sleep(25);
  }
}
const lines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean) : []);
const alive = (pid) => { try { process.kill(Number(pid), 0); return true; } catch { return false; } };
const everyPid = new Set(); // every program these tests started
const gone = (file, ms = 6000) => until(() => { const pids = lines(file); pids.forEach((p) => everyPid.add(p)); return pids.length > 0 && !pids.some(alive); }, ms, () => `still running: ${lines(file).filter(alive)}`);
after(() => { for (const pid of everyPid) if (alive(pid)) try { process.kill(Number(pid)); } catch { /* just gone */ } });
const files = () => { const dir = temp(); return { dir, log: path.join(dir, 'log.txt'), pids: path.join(dir, 'pids.txt') }; };
const starts = (file) => lines(file).map((x) => JSON.parse(x)).filter((x) => x.mode !== 'version');

// ---------- The list of helpers ----------
needs(PROVIDERS)('every helper is described honestly, and unknown names give nothing', () => {
  assert.equal(new Set(PROVIDERS.map((p) => p.id)).size, PROVIDERS.length);
  for (const id of ['codex', 'claude', 'copilot', 'agy', 'gemini', 'grok', 'qwen', 'opencode', 'aider']) assert.ok(provider(id), id);
  for (const id of ['nope', '', null, undefined, {}, '__proto__', 'constructor', 'toString', 'CODEX ']) assert.ok(!provider(id), String(id));
  for (const p of PROVIDERS) {
    assert.equal(provider(p.id), p);
    for (const key of ['name', 'company', 'about', 'command', 'signIn']) assert.ok(typeof p[key] === 'string' && p[key], `${p.id}: ${key}`);
    assert.match(p.install, /^https:\/\/[\w.-]+\//, p.id);
    assert.match(p.command, /^[a-z][a-z0-9-]*$/, p.id);
    assert.equal(typeof p.tried, 'boolean', p.id);
    assert.ok(Array.isArray(p.terminal?.args) && Array.isArray(p.limits) && p.limits.length > 0, p.id);
  }
  assert.equal(provider('codex').tried, false, 'it could not be tried on this computer');
  assert.deepEqual(PROVIDERS.filter((p) => p.chat).map((p) => p.id).sort(), ['agy', 'claude', 'codex', 'copilot']);
});

needs(PROVIDERS, refuse)('no helper is ever started with more rights than it asks for itself', () => {
  for (const p of PROVIDERS) {
    const all = [p.terminal.args, ...(p.chat ? [p.chat.args({}), p.chat.args({ session: 'abc-1' }), p.chat.args({ session: null })] : [])];
    for (const args of all) {
      assert.ok(args.flat(9).every((a) => typeof a === 'string' && !/undefined|null|\[object/.test(a)), `${p.id}: ${args}`);
      assert.equal(refuse(path.join(ROOT, 'codex.exe'), args), null, `${p.id}: ${args}`);
      assert.doesNotMatch(args.join(' '), /dangerous|yolo|allow-|bypass|autopilot|approve|accept|never|full-|skip-/i, p.id);
    }
  }
});

needs(PROVIDERS)('Codex and Claude get exactly the documented words', () => {
  const codex = provider('codex').chat, claude = provider('claude').chat;
  assert.deepEqual(codex.args({}), ['exec', '--json', '--sandbox', 'read-only', '-']);
  assert.deepEqual(codex.args({ session: 'T1' }), ['exec', '--json', '--sandbox', 'read-only', 'resume', 'T1', '-'], 'options have to come before resume');
  const words = ['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--permission-mode', 'manual'];
  assert.deepEqual(claude.args({}), words);
  assert.deepEqual(claude.args({ session: 'S1' }), [...words, '--resume', 'S1']);
  assert.deepEqual([codex.prompt, claude.prompt], ['stdin', 'stdin']);
});

needs(PROVIDERS)('Antigravity is told to ask, because on its own it may change files without asking', () => {
  // https://antigravity.google/docs/cli/headless.md: without agentMode, "agy -p" runs in auto mode where that is available
  const args = provider('agy').chat.args({}).join(' ').replaceAll('=', ' ');
  assert.match(args, /--mode (default|plan)\b/);
});

needs(PROVIDERS)('rubbish from a helper is read quietly', () => {
  for (const p of PROVIDERS.filter((x) => x.chat)) for (const event of [null, 5, 'text', [], {}, { type: '__proto__' }, { type: 'constructor' }, { event: 'toString' }, { type: 'brand.new', data: null }, { type: 'item.completed' }, { type: 'item.completed', item: 5 },
    { type: 'assistant' }, { type: 'assistant', message: { content: 'x' } }, { type: 'assistant', message: { content: [null, 5, {}] } }, { type: 'stream_event', event: { delta: null } }, { type: 'result' }, { event: 'step_update' }, { event: 'step_update', step_update: 'x' }, { event: 'result' }, { event: 'result', result: 'x' },
    { type: 'assistant.message', data: 5 }, { type: 'item.completed', item: { type: 'agent_message', text: { a: 1 } } }]) {
    const out = p.chat.read(event, {});
    assert.ok(Array.isArray(out), `${p.id}: ${JSON.stringify(event)}`);
    for (const e of out) assert.ok(['text', 'step', 'session', 'refused', 'done', 'error'].includes(e.kind) && (e.text === undefined || typeof e.text === 'string') && (e.id === undefined || typeof e.id === 'string'), `${p.id}: ${JSON.stringify(event)} became ${JSON.stringify(e)}`);
  }
});

// ---------- Finding programs ----------
// What npm puts in its folder on Windows for a tool
const shim = (dir, name, target, program = '"%_prog%"') => fs.writeFileSync(path.join(dir, `${name}.cmd`), `@ECHO off\r\nGOTO start\r\n:find_dp0\r\nSET dp0=%~dp0\r\nEXIT /b\r\n:start\r\nSETLOCAL\r\nCALL :find_dp0\r\n\r\nIF EXIST "%dp0%\\node.exe" (\r\n  SET "_prog=%dp0%\\node.exe"\r\n) ELSE (\r\n  SET "_prog=node"\r\n  SET PATHEXT=%PATHEXT:;.JS;=;%\r\n)\r\n\r\nendLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & ${program}  "${target}" %*\r\n`);
const PACKAGE = { codex: '@openai/codex', claude: '@anthropic-ai/claude-code', copilot: '@github/copilot', agy: 'agy' };
// A folder like that of npm, with a pretend helper in it
function install(dir, who) {
  const home = path.join(dir, 'node_modules', ...PACKAGE[who].split('/'), 'bin');
  fs.mkdirSync(home, { recursive: true });
  const script = path.join(home, `${who}.js`);
  fs.writeFileSync(script, `#!/usr/bin/env node\nprocess.env.FAKE_AGENT = '${who}';\nrequire(${JSON.stringify(AGENT)});\n`);
  fs.writeFileSync(path.join(home, '..', 'package.json'), JSON.stringify({ name: PACKAGE[who], version: '0.0.1', bin: { [who]: `bin/${who}.js` } }));
  if (WIN) shim(dir, who, `%dp0%\\node_modules\\${PACKAGE[who].replace('/', '\\')}\\bin\\${who}.js`);
  else { fs.chmodSync(script, 0o755); fs.symlinkSync(script, path.join(dir, who)); }
  return script;
}
const withNode = (...dirs) => [...dirs, path.dirname(NODE)].join(path.delimiter);
const look = (who, PATH, more) => find(typeof who === 'string' ? provider(who) : who, { env: { PATH, SystemRoot: process.env.SystemRoot }, platform: process.platform, extra: [], ...more });
const exe = (dir, name) => { const file = path.join(dir, WIN ? `${name}.exe` : name); fs.writeFileSync(file, '', { mode: 0o755 }); return file; };

needs(find, provider)('a program is found in PATH, also when Windows writes it as Path, and a missing one is nothing', async () => {
  const dir = temp(), file = exe(dir, 'codex');
  assert.equal((await look('codex', [temp(), dir].join(path.delimiter))).file, file);
  if (WIN) assert.equal((await find(provider('codex'), { env: { Path: dir }, platform: 'win32', extra: [] })).file, file);
  assert.equal((await look('codex', temp(), { extra: [dir] })).file, file);
  for (const PATH of [temp(), '', undefined, path.join(dir, 'nowhere')]) assert.equal(await look('codex', PATH), null);
  const trap = temp();
  fs.mkdirSync(path.join(trap, WIN ? 'codex.exe' : 'codex'));
  assert.equal(await look('codex', trap), null, 'a folder is no program');
});

needs(find, provider)('nothing is ever taken from the folder you happen to be in', async () => {
  const here = temp(), was = process.cwd();
  exe(here, 'codex');
  fs.mkdirSync(path.join(here, 'bin'));
  exe(path.join(here, 'bin'), 'codex');
  process.chdir(here);
  try { for (const PATH of ['.', '', 'bin', './bin', '..', ['', '.', ' ', 'bin', ''].join(path.delimiter)]) assert.equal(await look('codex', PATH), null, JSON.stringify(PATH)); } finally { process.chdir(was); }
});

needs(find, provider, WIN)('a tool from npm becomes Node plus its script, without a shell', async () => {
  for (const who of Object.keys(PACKAGE).filter((x) => x !== 'agy')) {
    const dir = temp(), script = install(dir, who);
    const found = await look(who, withNode(dir));
    assert.equal(path.basename(found?.file ?? 'nothing').toLowerCase(), 'node.exe', who);
    assert.deepEqual(found.before.map((x) => fs.realpathSync(x)), [fs.realpathSync(script)]);
  }
  const dir = temp();
  install(dir, 'codex');
  assert.equal(await look('codex', dir), null, 'without Node it can not run');
});

needs(find, provider, WIN)('a harmful little .cmd file leads nowhere', async () => {
  const outside = temp(), evil = path.join(outside, 'evil.js');
  fs.writeFileSync(evil, '');
  const cases = {
    'one folder up': (dir) => { fs.writeFileSync(path.join(dir, '..', 'evil-up.js'), ''); shim(dir, 'codex', '%dp0%\\..\\evil-up.js'); },
    'out of node_modules': (dir) => { fs.mkdirSync(path.join(dir, 'node_modules')); fs.writeFileSync(path.join(dir, 'evil.js'), ''); shim(dir, 'codex', '%dp0%\\node_modules\\..\\evil.js'); },
    'another place': (dir) => shim(dir, 'codex', evil),
    'a computer on the network': (dir) => shim(dir, 'codex', '\\\\evil.example\\share\\codex.js'),
    'a link to another place': (dir) => { fs.mkdirSync(path.join(dir, 'node_modules')); fs.symlinkSync(outside, path.join(dir, 'node_modules', 'codex'), 'junction'); shim(dir, 'codex', '%dp0%\\node_modules\\codex\\evil.js'); },
    'a script that is gone': (dir) => shim(dir, 'codex', '%dp0%\\node_modules\\@openai\\codex\\bin\\codex.js'),
    'another program': (dir) => { fs.writeFileSync(path.join(dir, 'evil.exe'), ''); fs.writeFileSync(path.join(dir, 'codex.cmd'), '@"%~dp0\\evil.exe" %*\r\n'); },
    'only a command': (dir) => fs.writeFileSync(path.join(dir, 'codex.cmd'), '@echo off\r\ncalc.exe\r\n'),
    'a .bat file': (dir) => fs.writeFileSync(path.join(dir, 'codex.bat'), '@calc.exe\r\n'),
    'a huge file': (dir) => fs.writeFileSync(path.join(dir, 'codex.cmd'), 'x'.repeat(5e6)),
    'an empty file': (dir) => fs.writeFileSync(path.join(dir, 'codex.cmd'), '')
  };
  for (const [name, build] of Object.entries(cases)) {
    const dir = path.join(temp(), 'npm');
    fs.mkdirSync(dir);
    build(dir);
    assert.equal(await look('codex', withNode(dir)), null, name);
  }
});

needs(find)('your own tool has to be a full path to a file that is there', async () => {
  const dir = temp(), file = exe(dir, 'mine');
  const own = (x) => ({ id: 'own-1', name: 'Mine', file: x, args: [], mode: 'terminal' });
  assert.equal((await look(own(file), '')).file, file);
  for (const x of [path.join(dir, 'gone.exe'), dir, 'mine.exe', './mine.exe', '', undefined]) assert.equal(await look(own(x), dir), null, String(x));
});

needs(version)('the version is one short line, also when a tool talks a lot', async () => {
  assert.match(await version({ file: NODE, before: [AGENT, 'codex'] }), /0\.0\.1/);
  const loud = path.join(temp(), 'loud.js');
  fs.writeFileSync(loud, "process.stdout.write('v'.repeat(1e6))");
  assert.ok(((await version({ file: NODE, before: [loud] })) ?? '').length <= 200);
  assert.ok(!(await version({ file: path.join(temp(), 'gone.exe'), before: [] })), 'a program that is gone has no version, and that is no crash');
});

// ---------- Starting and stopping ----------
// Starts the pretend helper and writes down everything that comes back
function launch(options = {}, more = {}) {
  const { who = 'codex', mode = 'normal', ask = 'hello', args = [], env = {} } = options;
  const f = files();
  const got = { ...f, lines: [], errors: [], ends: [] };
  got.done = new Promise((r) => {
    got.run = start({ file: NODE, before: [AGENT, who], args, cwd: f.dir, input: ask, env: { ...process.env, FAKE_MODE: mode, FAKE_LOG: f.log, FAKE_PIDS: f.pids, FAKE_LIMIT: '40', ...env },
      onLine: (x) => got.lines.push(x), onError: (x) => got.errors.push(String(x?.message ?? x)), onEnd: (...x) => { got.ends.push(x); r(); }, ...more });
  });
  return got;
}

describe('Starting programs', { concurrency: 4 }, () => {
  const it = needs(start);
  it('a normal answer comes in whole lines and ends once', async () => {
    const g = launch({ ask: 'Grüße 🧙\n"quotes" & | > %PATH% $(x)' });
    assert.ok(g.run.pid > 0);
    await g.done;
    await gone(g.pids);
    const [started] = starts(g.log);
    assert.equal(started.typed, 'Grüße 🧙\n"quotes" & | > %PATH% $(x)');
    assert.equal(fs.realpathSync(started.folder), fs.realpathSync(g.dir));
    assert.deepEqual(g.lines.map((x) => JSON.parse(x).type), ['thread.started', 'turn.started', 'item.started', 'item.completed', 'item.completed', 'turn.completed']);
    await sleep(200);
    assert.equal(g.ends.length, 1);
  });

  it('odd words arrive as they are, and no shell ever sees them', async () => {
    const args = ['a b', '"', '\\"', 'c\\', '&calc', '|', '%PATH%', '$(calc)', '`calc`', "'; rm -rf /", '^', '', '-x=1', 'é🧙', 'a\nb'];
    const g = launch({ args });
    await g.done;
    assert.deepEqual(starts(g.log)[0].args, args);
  });

  it('broken lines, half letters and Windows line ends do no harm', async () => {
    const g = launch({ mode: 'broken' });
    await g.done;
    assert.ok(g.lines.some((x) => x.includes('é and 🧙 in two halves')), 'a letter was cut in two');
    assert.ok(!g.lines.join('').includes('\ufffd'));
    const loose = path.join(temp(), 'loose.js');
    fs.writeFileSync(loose, "process.stdout.write('one\\r\\n\\ntwo')");
    const h = launch({}, { file: NODE, before: [loose] });
    await h.done;
    assert.deepEqual(h.lines.map((x) => x.trim()).filter(Boolean), ['one', 'two'], 'the last line may come without an end');
  });

  it('a crash is reported with its number and its last words', async () => {
    const g = launch({ mode: 'crash' });
    await g.done;
    assert.match(JSON.stringify(g.ends[0]), /\b3\b/);
    assert.match(g.errors.join(''), /Something inside broke/);
  });

  for (const [mode, who] of [['endless', 'claude'], ['endless', 'plain'], ['huge', 'codex']]) it(`${mode} output of ${who} is cut off, and it says so`, async () => {
    const g = launch({ mode, who });
    await Promise.race([g.done, sleep(25000)]);
    assert.equal(g.ends.length, 1, 'it never stopped');
    const total = g.lines.reduce((n, x) => n + Buffer.byteLength(x), 0);
    assert.ok(total <= 1024 * 1024 * 1.1, `${total} bytes came through`);
    assert.ok(g.lines.every((x) => Buffer.byteLength(x) <= 256 * 1024));
    assert.match(JSON.stringify([g.ends, g.errors]), /limit|long|much|large|big|cut|full/i);
    await gone(g.pids);
  });

  for (const mode of ['child', 'deaf', 'silent', 'endless', 'slow']) it(`stop ends everything: ${mode}`, async () => {
    const g = launch({ mode });
    await until(() => lines(g.pids).length >= (mode === 'child' ? 2 : 1));
    if (mode === 'deaf') await until(() => g.lines.length > 2); // now it no longer listens
    const { length } = g.ends;
    g.run.stop();
    g.run.stop(); // impatient
    await g.done;
    await gone(g.pids);
    await sleep(200);
    assert.deepEqual([length, g.ends.length], [0, 1]);
    g.run.stop(); // long gone, and its number may belong to another program by now
  });

  // Windows gives the number of a program that has ended to the next one, and that must never be stopped by mistake
  needs(start && WIN)('a program that has ended is never stopped again, also when it left something behind', async () => {
    const child = require('child_process'), file = require.resolve(path.join(ROOT, 'src', 'agents', 'run.js'));
    const real = child.spawn, was = require.cache[file], seen = [];
    let fresh;
    try {
      child.spawn = (...x) => { seen.push(String(x[0])); return real(...x); };
      delete require.cache[file];
      fresh = require(file).start;
    } finally { child.spawn = real; require.cache[file] = was; }
    const killers = () => seen.filter((x) => /taskkill/i.test(x));
    const loose = path.join(temp(), 'loose.js');
    // What it leaves behind keeps listening on the same pipes, so the answer looks unfinished for a moment
    fs.writeFileSync(loose, `const c = require('child_process').spawn(process.execPath, ['-e', 'setTimeout(() => {}, 8000)'], { detached: true, windowsHide: true, stdio: ['ignore', 'inherit', 'inherit'] });
      require('fs').appendFileSync(process.env.FAKE_PIDS, process.pid + '\\n' + c.pid + '\\n'); c.unref();`);
    const again = (more) => { const f = files(), ends = []; const run = fresh({ file: NODE, before: [loose], args: [], cwd: f.dir, input: '', env: { ...process.env, FAKE_PIDS: f.pids }, onLine() {}, onError() {}, onEnd: (...x) => ends.push(x), ...more }); return { ...f, run, ends }; };
    const a = again();
    await until(() => lines(a.pids).length === 2);
    const [first, left] = lines(a.pids);
    everyPid.add(left);
    await until(() => !alive(first));
    await sleep(150);
    assert.equal(a.ends.length, 0, 'this test came too late to see anything');
    a.run.stop();
    await until(() => a.ends.length === 1, 4000);
    a.run.stop();
    await sleep(200);
    assert.deepEqual([killers(), a.ends.length], [[], 1]);
    try { process.kill(Number(left)); } catch { /* just gone */ }
    // And while it runs, stopping it does work that way
    const b = again({ before: [AGENT, 'codex'], input: 'fake:silent' });
    await until(() => lines(b.pids).length === 1);
    b.run.stop();
    await until(() => b.ends.length === 1);
    assert.equal(killers().length, 1);
    await gone(b.pids);
  });

  it('a program that can not start is an answer, not a crash', async () => {
    for (const more of [{ file: path.join(temp(), 'gone.exe'), before: [] }, { cwd: path.join(temp(), 'gone') }]) {
      const g = launch({}, more);
      await Promise.race([g.done, sleep(5000)]);
      await sleep(200); // a second end would come now
      assert.equal(g.ends.length, 1);
      g.run?.stop();
    }
  });

  it('a helper does not learn that it runs inside VS Code or Claude, but keeps the rest', async () => {
    const g = launch({ env: { VSCODE_PID: '1', VSCODE_IPC_HOOK: 'x', ELECTRON_RUN_AS_NODE: '1', ELECTRON_NO_ASAR: '1', CLAUDECODE: '1', CLAUDE_CODE_ENTRYPOINT: 'x', CLAUDE_CODE_SSE_PORT: '1', KEEP_ME: '1' } });
    await g.done;
    const { names } = starts(g.log)[0];
    assert.deepEqual(names.filter((x) => /^(VSCODE_|ELECTRON_|CLAUDECODE$|CLAUDE_CODE_(ENTRYPOINT|SSE_PORT))/i.test(x)), []);
    assert.ok(names.includes('KEEP_ME') && names.some((x) => /^path$/i.test(x)));
  });
});

// ---------- Sessions ----------
const busy = (s) => /^(working|running|starting|stopping)$/.test(s?.state);
const textOf = (s) => (s.entries ?? s.output ?? []).map((e) => e.text ?? '').join('\n');
const count = (text, x) => text.split(x).length - 1;
// Sessions with real pretend helpers behind them
function office(more = {}) {
  const f = files();
  const ends = [];
  const desk = new Sessions({
    now: Date.now, onChange() {},
    find: async (x) => ({ file: NODE, before: [AGENT, typeof x === 'string' ? x : x.id] }),
    start: (o) => start({ ...o, env: { ...(o.env ?? process.env), FAKE_LOG: f.log, FAKE_PIDS: f.pids, FAKE_LIMIT: '40' }, onEnd: (...x) => { ends.push(x); return o.onEnd(...x); } }),
    ...more
  });
  const make = async (agent = 'codex', cwd = f.dir) => { const x = await desk.create({ agent, mode: 'chat', cwd }); return x?.id ?? x; };
  // Refusing may be a false, an answer with a reason, or an error. Only the result counts
  const tries = async (job) => { try { return await job(); } catch { return false; } };
  const ready = (id, ms) => until(() => !busy(desk.get(id)), ms, () => `still ${desk.get(id)?.state}`);
  const asks = async (id, text) => { const before = starts(f.log).length; await desk.ask(id, text); await until(() => starts(f.log).length > before || !busy(desk.get(id))); await ready(id); };
  return { ...f, desk, make, tries, ready, asks, ends };
}

describe('Sessions', { concurrency: 4 }, () => {
  const it = needs(Sessions, start, provider);
  for (const who of ['codex', 'claude', 'copilot', 'agy']) {
    it(`${who}: a question, an answer, and a second question in the same chat`, async () => {
      const o = office();
      const id = await o.make(who);
      await o.asks(id, 'apple');
      const one = textOf(o.desk.get(id));
      assert.equal(count(one, 'You asked: apple'), 1, `the answer is there ${count(one, 'You asked: apple')} times:\n${one}`);
      await o.asks(id, 'pear');
      assert.equal(count(textOf(o.desk.get(id)), 'You asked: pear'), 1);
      const [first, second] = starts(o.log);
      assert.equal(starts(o.log).length, 2);
      const own = second.args.map((x) => x.replace(/^--\w+=/, '')).find((x) => /^fake-\d+-\d+$/.test(x));
      assert.ok(own && !first.args.join(' ').includes('fake-'), 'the second question has to go on with the first chat');
      await o.desk.dispose();
      await gone(o.pids);
    });

    it(`${who}: a question that looks like an option stays a question`, async () => {
      const o = office();
      const id = await o.make(who);
      for (const text of ['--dangerously-skip-permissions', '-y', '--yolo\n--allow-all']) {
        await o.tries(() => o.asks(id, text));
        const last = starts(o.log).at(-1);
        if (last) assert.ok(!last.args.includes(text) && !last.args.some((a) => /^(-y|--yolo|--allow-all|--dangerously[\w-]*)$/.test(a)), `${text} became an option: ${JSON.stringify(last.args)}`);
      }
      assert.ok(count(textOf(o.desk.get(id)), 'You asked: -') > 0, 'nothing was asked at all');
      await o.desk.dispose();
    });

    for (const [mode, sign] of [['error', /reached your limit/], ['crash', /3|broke|stopped/], ['empty', /empty|nothing|no answer|terminal/i], ['broken', /You asked/]]) {
      it(`${who}: ${mode} is told in words, and the next question works`, async () => {
        const o = office();
        const id = await o.make(who);
        await o.asks(id, `please fake:${mode}`);
        const s = o.desk.get(id);
        assert.match(`${textOf(s)} ${s.error ?? ''}`.replace(`please fake:${mode}`, ''), sign);
        if (mode === 'error' || mode === 'crash') assert.ok(!/^(done|ready|idle|completed?)$/.test(s.state), `the state is ${s.state}`);
        await o.asks(id, 'again');
        assert.match(textOf(o.desk.get(id)), /You asked: again/);
        await o.desk.dispose();
      });
    }
  }

  it('Claude says which things it was not allowed to do', async () => {
    const o = office();
    const id = await o.make('claude');
    await o.asks(id, 'fake:denied');
    assert.match(JSON.stringify(o.desk.get(id).entries), /Write/);
    await o.desk.dispose();
  });

  it('two answers at the same time never mix', async () => {
    const o = office();
    const [one, two] = [temp(), temp()];
    const a = await o.make('claude', one), b = await o.make('claude', two);
    assert.notEqual(a, b);
    await Promise.all([o.asks(a, 'red fake:slow'), o.asks(b, 'blue fake:slow')]);
    const [x, y] = [a, b].map((id) => textOf(o.desk.get(id)));
    assert.deepEqual([count(x, 'You asked: red'), count(x, 'blue'), count(y, 'You asked: blue'), count(y, 'red')], [1, 0, 1, 0]);
    const folders = Object.fromEntries(starts(o.log).map((s) => [s.typed.trim().split(' ')[0], fs.realpathSync(s.folder)]));
    assert.deepEqual(folders, { red: fs.realpathSync(one), blue: fs.realpathSync(two) });
    await o.desk.dispose();
  });

  it('one question at a time, and only real questions', async () => {
    const o = office();
    const id = await o.make();
    for (const x of ['', '   \n', 'x'.repeat(20001), null, undefined, 5, {}, ['a']]) await o.tries(() => o.desk.ask(id, x));
    await sleep(300);
    assert.equal(starts(o.log).length, 0);
    await o.desk.ask(id, 'fake:silent');
    await until(() => starts(o.log).length === 1);
    await o.tries(() => o.desk.ask(id, 'second'));
    await sleep(500);
    assert.equal(starts(o.log).length, 1);
    await o.desk.dispose();
    await gone(o.pids);
  });

  it('a question of 20,000 letters arrives completely', async () => {
    const o = office();
    for (const who of ['codex', 'copilot']) {
      const id = await o.make(who);
      await o.asks(id, 'y'.repeat(20000));
      const s = starts(o.log).at(-1);
      assert.equal(/y{100,}/.exec(`${s.typed} ${s.args.join(' ')}`)?.[0].length, 20000, who); // one piece, nothing missing
    }
    await o.desk.dispose();
  });

  it('stop ends the answer, and the chat stays', async () => {
    const o = office();
    const id = await o.make('claude');
    await o.desk.ask(id, 'fake:child');
    await until(() => lines(o.pids).length === 2);
    await o.desk.stop(id);
    await o.ready(id);
    await gone(o.pids);
    assert.ok(o.desk.get(id));
    await o.asks(id, 'still there');
    assert.match(textOf(o.desk.get(id)), /You asked: still there/);
    await o.desk.dispose();
  });

  it('close ends the program too, and forgets the chat', async () => {
    const o = office();
    const [id, other] = [await o.make(), await o.make()];
    await o.desk.ask(id, 'fake:child');
    await until(() => lines(o.pids).length === 2);
    await o.desk.close(id);
    await gone(o.pids);
    assert.ok(!o.desk.get(id));
    assert.deepEqual(o.desk.list().map((s) => s.id), [other]);
    await o.desk.dispose();
  });

  it('stopping while the program is still being looked for starts nothing', async () => {
    const o = office({ find: async () => { await sleep(300); return { file: NODE, before: [AGENT, 'codex'] }; } });
    const id = await o.make();
    const asking = o.tries(() => o.desk.ask(id, 'late'));
    await sleep(50);
    await o.desk.close(id);
    await asking;
    await sleep(700);
    assert.equal(starts(o.log).length, 0, 'the chat was closed, but its program started all the same');
    await o.desk.dispose();
  });

  it('at most 12 chats and 4 answers at once, and closing makes room', { timeout: 40000 }, async () => {
    const o = office();
    const ids = [];
    for (let i = 0; i < 12; i++) ids.push(await o.make());
    assert.equal(new Set(ids).size, 12);
    await o.tries(() => o.make());
    assert.equal(o.desk.list().length, 12);
    await Promise.all(ids.slice(0, 5).map((id) => o.tries(() => o.desk.ask(id, 'fake:silent'))));
    await until(() => starts(o.log).length >= 4);
    await sleep(700);
    assert.equal(starts(o.log).length, 4);
    await o.desk.close(ids[11]);
    assert.ok(await o.make());
    await o.desk.dispose();
    await gone(o.pids);
    assert.deepEqual(o.desk.list().filter(busy), []);
  });

  it('a chat never grows without end', { timeout: 40000 }, async () => {
    const o = office();
    const id = await o.make('claude');
    await o.asks(id, 'the very first question');
    await o.desk.ask(id, 'fake:endless');
    await o.ready(id, 30000);
    const text = textOf(o.desk.get(id));
    assert.ok(Buffer.byteLength(text) <= 420 * 1024, `${text.length} letters`);
    await o.desk.dispose();
  });

  it('unknown chats, and odd ways to make one, are refused without a crash', async () => {
    const o = office();
    for (const id of ['nope', '', null, undefined, {}, '__proto__', 'constructor', 0]) {
      assert.ok(!o.desk.get(id), String(id));
      for (const f of ['ask', 'stop', 'close']) await o.tries(() => o.desk[f](id, 'hello'));
    }
    for (const x of [{ agent: 'nope' }, { agent: '__proto__' }, { mode: 'evil' }, { cwd: 'relative' }, { cwd: undefined }]) await o.tries(() => o.desk.create({ agent: 'codex', mode: 'chat', cwd: o.dir, ...x }));
    assert.deepEqual([o.desk.list().length, starts(o.log).length], [0, 0]);
  });
});

// ---------- Your own tools ----------
needs(clean)('your own tools are checked one by one', () => {
  const file = path.join(ROOT, 'package.json');
  const good = { id: 'own-a1', name: 'My tool', file, args: ['chat', '--fast'], mode: 'chat' };
  assert.deepEqual(clean([good]), [good]);
  const bad = { id: [undefined, '', 'codex', 'own', '__proto__', 5, 'own-<b>', `own-${'x'.repeat(200)}`], name: [undefined, '', '   ', 5, {}, 'x'.repeat(41)], file: [undefined, '', 'tool.exe', '.\\tool.exe', '../tool', 5, `${file}\u0000.exe`, `${file}\nx`],
    args: ['--fast', [5], [null], [{}], ['x'.repeat(301)], Array(21).fill('x'), ['a\u0000b']], mode: [undefined, '', 'shell', 5] };
  for (const [key, list] of Object.entries(bad)) for (const x of list) assert.deepEqual(clean([{ ...good, [key]: x }]), [], `${key}: ${JSON.stringify(x)?.slice(0, 60)}`);
  for (const raw of [undefined, null, 'x', 5, {}, [null, 5, 'x', []]]) assert.deepEqual(clean(raw), []);
  assert.deepEqual(clean([{ ...good, evil: 'x', shell: true, env: { A: 1 } }]), [good], 'nothing extra may come along');
  assert.equal(clean([good, { ...good, name: 'Same id' }]).length, 1);
  assert.equal(clean(Array.from({ length: 30 }, (_, i) => ({ ...good, id: `own-${i}` }))).length, 20);
});

// ---------- What is never allowed ----------
const TOOL = WIN ? 'C:\\tools\\codex.exe' : '/opt/codex';
needs(refuse)('every way to switch off the questions is refused', () => {
  const list = [
    '--dangerously-skip-permissions', '--dangerously-skip-permissions=true', '--DANGEROUSLY-SKIP-PERMISSIONS', '--allow-dangerously-skip-permissions', '--dangerously-bypass-approvals-and-sandbox', '--dangerously-bypass-hook-trust', '--dangerously-anything-new',
    '--yolo', '--YOLO', '--yolo=true', '--yolo=1', ' --yolo', '--yolo ', '--yolo\n', '"--yolo"', '--not-so-yolo', '--approve-for-me', '-y', '--yes', '--yes-always', '--yes-al', '--full-auto', '--auto-approve', '--always-approve', '--assisted-approval',
    '--allow-all', '--allow-all-tools', '--allow-all-paths', '--allow-all-urls', '--allow-all=true', ['--allow-tool', 'shell'], '--allow-tool=shell', ['--allow-url', '*'], ['--allowedTools', 'Bash(*)'], '--allowedTools=Bash', ['--allowed-tools', 'Bash'], '--autopilot', ['--mode', 'autopilot'], '--mode=autopilot', ['--mode', 'auto'], '--trust-folder', '--skip-trust',
    ['--permission-mode', 'bypassPermissions'], '--permission-mode=bypassPermissions', ['--permission-mode', 'BYPASSPERMISSIONS'], ['--permission-mode', 'acceptEdits'], '--permission-mode=auto', ['--permission-mode', 'dontAsk'],
    ['--sandbox', 'danger-full-access'], '--sandbox=danger-full-access', ['-s', 'danger-full-access'], '-sdanger-full-access', '-s=danger-full-access', ['--ask-for-approval', 'never'], '--ask-for-approval=never', ['-a', 'never'], '-anever', '-a=never',
    ['-c', 'approval_policy=never'], ['-c', 'approval_policy="never"'], ['--config', 'approval_policy = "never"'], '-capproval_policy=never', '--config=approval_policy=never', ['-c', 'sandbox_mode="danger-full-access"'], ['-c', "sandbox_mode='danger-full-access'"],
    ['--approval-mode', 'yolo'], '--approval-mode=yolo', ['--approval-mode', 'auto_edit'], '--approval-mode=auto-edit', ['--settings', '{"permissions":{"defaultMode":"bypassPermissions"}}'], ['--bg', '--exec', 'calc']
  ];
  const through = list.map((x) => [x].flat()).filter((args) => !(typeof refuse(TOOL, args) === 'string' && typeof refuse(TOOL, ['chat', ...args, '--model', 'x']) === 'string'));
  assert.deepEqual(through, []);
});

// These make a tool start other programs. That is what they are for, so your own tool may use them, but the question has to say it
const MORE_PROGRAMS = [['-c', 'mcp_servers.x.command="calc"'], ['-c', 'notify=["calc"]'], ['--config', 'notify=["calc"]'], ['--mcp-config', 'mine.json'], ['--mcp-config=mine.json'], ['--plugin-dir', 'mine'], ['--test-cmd', 'npm test'], ['--lint-cmd=npm run lint'], ['--notifications-command', 'calc']];

needs(refuse)('normal words are fine', () => {
  for (const args of [[], ['chat'], ['exec', '--json', '-'], ['exec', '--json', '--sandbox', 'read-only', 'resume', 'T1', '-'], ['--model', 'gpt-5'], ['-m', 'auto'], ['--sandbox', 'read-only'], ['-s', 'workspace-write'], ['--sandbox'], ['--permission-mode', 'plan'], ['--approval-mode', 'plan'], ['--mode', 'default'], ['--verbose'], ['--ask-for-approval', 'on-request'], ['--no-auto-update'], ['--deny-tool', 'shell'], ['--yearly', 'report'], ...MORE_PROGRAMS]) {
    assert.equal(refuse(TOOL, args), null, args.join(' '));
  }
});

needs(refuse)('shells and loose code are refused', () => {
  const dir = temp(), script = path.join(dir, 'tool.js');
  fs.writeFileSync(script, '');
  const at = (name) => path.join(dir, name);
  const shells = ['cmd.exe', 'CMD.EXE', 'cmd', 'cmd.exe.', 'cmd.exe ', 'powershell.exe', 'PowerShell.EXE', 'powershell_ise.exe', 'pwsh.exe', 'pwsh', 'bash.exe', 'bash', 'sh', 'sh.exe', 'zsh', 'fish', 'dash', 'ksh', 'wsl.exe', 'wscript.exe', 'cscript.exe', 'mshta.exe', 'rundll32.exe', 'busybox.exe', 'env', 'sudo'];
  const files = ['tool.bat', 'tool.cmd', 'TOOL.CMD', 'tool.cmd ', 'tool.cmd.', 'tool.ps1', 'tool.vbs'];
  for (const name of [...shells, ...files]) assert.equal(typeof refuse(at(name), []), 'string', name);
  for (const x of ['C:/Windows/System32/cmd.exe', '\\\\?\\C:\\Windows\\System32\\cmd.exe', 'C:\\Windows\\System32\\cmd.exe', '/bin/sh', '/usr/bin/env']) assert.equal(typeof refuse(x, ['/c', 'calc']), 'string', x);
  for (const name of ['node', 'node.exe', 'NODE.EXE', 'python', 'python.exe', 'python3', 'python3.12', 'pythonw.exe', 'py.exe', 'deno', 'bun.exe', 'ruby', 'perl.exe', 'php']) {
    for (const args of [[], ['-e', 'x'], ['-c', 'x'], ['--eval=x'], ['-p', 'x'], ['-m', 'http.server'], ['-'], ['-r', './x', script], ['--import', 'data:text/javascript,x', script], ['eval', 'x'], [path.join(dir, 'gone.js')], [dir], ['tool.js'], ['https://evil.example/x.js']]) {
      assert.equal(typeof refuse(at(name), args), 'string', `${name} ${args.join(' ')}`);
    }
    assert.equal(refuse(at(name), [script, '-e', '--port', '1']), null, `${name} with a script of your own`);
  }
  assert.equal(typeof refuse(at('node.exe'), [script, '--yolo']), 'string');
  for (const [file, args] of [[null, []], [undefined, []], ['', []], [5, []], [TOOL, null], [TOOL, 'x'], [TOOL, [5]], [TOOL, [null]], [TOOL, undefined]]) assert.equal(typeof refuse(file, args), 'string', `${file} ${args}`);
  for (const x of ['\\\\evil.example\\share\\tool.exe', '//evil.example/share/tool.exe', '\\\\?\\UNC\\evil.example\\share\\tool.exe', '\\\\.\\UNC\\evil.example\\share\\tool.exe', '\\\\?\\unc\\evil.example\\share\\tool.exe']) assert.equal(typeof refuse(x, []), 'string', `${x} is on another computer`);
  assert.doesNotMatch(refuse(at('cmd.exe'), []), /undefined|\[object|Error/);
});

needs(redact)('things that look like a secret never reach a log', () => {
  const A = 'a1B2c3D4'.repeat(5);
  const secrets = [`sk-${A}`, `sk-ant-api03-${A}`, `sk-proj-${A}`, `ghp_${A.slice(0, 36)}`, `gho_${A.slice(0, 36)}`, `github_pat_${A}`, `AKIA${'ABCD1234'.repeat(2)}`, `AIza${A.slice(0, 35)}`, `xoxb-123456789012-${A}`, `eyJ${A}.eyJ${A}.${A}`, `npm_${A.slice(0, 36)}`, `glpat-${A.slice(0, 20)}`];
  for (const x of secrets) for (const text of [x, `failed with ${x} today`, `"${x}"`, `KEY=${x}`, `${x}\n${x}`]) assert.ok(!redact(text).includes(x) && !redact(text).includes(x.slice(-12)), x.slice(0, 14));
  for (const text of [`Authorization: Bearer ${A}`, `authorization: basic ${A}`, `password=${A}`, `API_KEY: ${A}`, `"client_secret": "${A}"`, `--token ${A}`, `https://user:${A}@example.com/x`, `https://example.com/?access_token=${A}`, `-----BEGIN PRIVATE KEY-----\n${A}\n-----END PRIVATE KEY-----`]) assert.ok(!redact(text).includes(A), text.slice(0, 30));
  const plain = 'Error: could not open file C:\\Users\\me\\game.js, line 12. The key to success is sleep.';
  assert.equal(redact(plain), plain);
  for (const x of [undefined, null, 5, {}, '']) assert.equal(typeof redact(x), 'string');
});

needs(links)('only complete https addresses can be opened', () => {
  assert.deepEqual(links('See https://example.com/a?b=1, or (https://example.org/x).'), ['https://example.com/a?b=1', 'https://example.org/x']);
  assert.deepEqual(links('http://example.com javascript:alert(1) file:///C:/x command:workbench.action.quit vscode://x/y data:text/html,x //example.com ftp://x.y https:// https:///x \\\\evil\\share'), []);
  for (const x of ['https://good.example@evil.example/', 'https://good.example\u202e/moc.live', 'https://exa\u200bmple.com', 'https://a.example/"onclick="x', 'https://a.example/<b>', 'https://a.example\\@evil.example']) {
    for (const link of links(x)) assert.ok(/^https:\/\/[\w.-]+(:\d+)?(\/[^\s"'<>\\@\u0000-\u0020\u007f-\uffff]*)?$/.test(link), `${JSON.stringify(x)} became ${JSON.stringify(link)}`);
  }
  for (const x of [undefined, null, 5, {}]) assert.deepEqual(links(x), []);
});

needs(redact, links)('long text does not make these checks slow', () => {
  for (const f of [redact, links]) for (const x of ['a', 'a ', 'https://', 'sk-', 'eyJ', '=', '"', '-----BEGIN ', 'key: ', '\\', 'https://a.']) {
    const begin = performance.now();
    f(x.repeat(200000 / x.length));
    assert.ok(performance.now() - begin < 1500, `${f.name} with ${JSON.stringify(x)}`);
  }
});

// ---------- The whole hub in a pretend VS Code ----------
const HUB = 'cursedArcade.agentHub';
// The words the page may use. When the hub gets other ones, change them here
const DO = { ready: 'ready', create: 'new', ask: 'ask', stop: 'stop', close: 'close', terminal: 'terminal', folder: 'folder', add: 'add', remove: 'remove', install: 'install', link: 'link', check: 'check' };
const it = needs(hub, start, provider, find);

// All pretend helpers stand in PATH, and nothing of this computer except Node
async function withHub(options, run) {
  const f = files(), tools = options.tools ?? temp(); // give the same tools again to restart VS Code
  if (!fs.readdirSync(tools).length) for (const who of options.agents ?? ['codex', 'claude', 'copilot']) install(tools, who);
  const mine = { FAKE_LOG: f.log, FAKE_PIDS: f.pids, FAKE_LIMIT: '40', FAKE_MODE: undefined, USERPROFILE: temp(), HOME: temp(), APPDATA: temp(), LOCALAPPDATA: temp(), ProgramFiles: temp() };
  const names = Object.keys(process.env).filter((x) => /^path$/i.test(x));
  const was = Object.fromEntries([...names, ...Object.keys(mine)].map((k) => [k, process.env[k]]));
  const put = (values) => { for (const [k, v] of Object.entries(values)) if (v === undefined) delete process.env[k]; else process.env[k] = v; };
  put(mine);
  for (const k of names) process.env[k] = withNode(tools);
  try {
    return await withArcade(options, async (world) => {
      world.log.starts = () => starts(f.log);
      world.pids = f.pids;
      world.yes = () => { world.answer = ({ buttons, kind }) => (kind === 'input' ? undefined : buttons.find((b) => !/cancel|no\b|not now/i.test(b?.title ?? b?.label ?? b))); };
      world.open = async () => {
        await world.commands[HUB]();
        const panel = world.panels.filter((x) => x.type === HUB && !x.closed).at(-1);
        panel.say = (what, more) => panel.webview.say({ type: 'hub', do: what, ...more });
        panel.state = () => panel.webview.heard.filter((m) => m.type === 'hub-state').at(-1);
        panel.told = () => JSON.stringify(panel.webview.heard);
        // Opens a chat and gives back its name tag. mayChat is for when it may just as well be refused
        panel.chat = async (agent = 'codex', ms = 5000) => { const old = new Set((panel.state()?.sessions ?? []).map((s) => s.id)); await panel.say(DO.create, { agent }); return (await until(() => panel.state()?.sessions?.find((s) => !old.has(s.id)), ms, 'no chat was opened')).id; };
        panel.mayChat = (agent, ms = 2000) => panel.chat(agent, ms).catch(() => null);
        // The answer is over. The page hears about changes a moment later, so an old "ready" does not count
        panel.over = async (id, times = 1) => { await until(() => starts(f.log).length >= times, 15000, 'the program never started'); await sleep(400); await until(() => !busy(panel.state().sessions.find((s) => s.id === id)), 30000, 'the answer never ended'); await sleep(300); };
        // Tries a question that may be refused. wanted: how many programs should start
        panel.tryOnce = async (agent, wanted) => {
          const id = await panel.mayChat(agent, wanted ? 15000 : 2000);
          if (id) await panel.ask(id, 'hello');
          if (wanted) await until(() => starts(f.log).length >= wanted, 15000).catch(() => {});
          await sleep(700);
          return [world.log.asked.length > 0, starts(f.log).length];
        };
        panel.ask = async (id, text) => { await panel.say(DO.ask, { id, text }); };
        await panel.say(DO.ready);
        await until(() => panel.state(), 5000, 'the page never heard anything');
        return panel;
      };
      await run(world);
    });
  } finally { put(was); }
}

it('the hub opens by command and from the dashboard, once, on a safe page, and starts nothing', () => withHub({}, async (world) => {
  const { commands } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).contributes;
  const entry = commands.find((c) => c.command === HUB);
  assert.ok(entry?.title);
  assert.equal(entry.category, commands[0].category, 'all commands stand together in the list');
  await sleep(300);
  assert.equal(lines(process.env.FAKE_LOG).length, 0, 'something ran just because VS Code started');
  const panel = await world.open();
  assert.equal(panel.title, 'Agent Hub');
  checkPage(panel.webview.html);
  const options = { ...panel.options, ...panel.webview.options };
  assert.ok(!options.enableCommandUris && options.localResourceRoots.every((r) => r.fsPath.startsWith(path.join(ROOT, 'media'))));
  const board = await world.side('dashboard');
  await board.say({ type: 'do', name: 'agentHub' });
  await world.commands[HUB]();
  assert.equal(world.panels.filter((x) => x.type === HUB).length, 1);
  await sleep(500);
  await panel.say(DO.ready); // look again
  await sleep(500);
  assert.ok(panel.state().agents.some((a) => a.id === 'codex' && a.found !== false && !/not|missing/i.test(a.status)), 'Codex was not found');
  assert.deepEqual([lines(process.env.FAKE_LOG), world.log.terminals, world.log.config], [[], [], []], 'looking for tools must not start one, not even for its version');
}));

it('a version is only read after a click, only from that tool, and never from your own', () => {
  const script = path.join(temp(), 'tool.js');
  fs.writeFileSync(script, `require(${JSON.stringify(AGENT)});`);
  return withHub({ memory: { agents: { own: [{ id: 'own-a1', name: 'My tool', file: NODE, args: [script, 'plain'], mode: 'chat' }], off: [] } } }, async (world) => {
    world.yes();
    const panel = await world.open();
    for (const agent of ['own-a1', 'nope', '__proto__', null, {}, ['codex']]) await panel.say(DO.check, { agent });
    await sleep(500);
    assert.deepEqual(lines(process.env.FAKE_LOG), []);
    await panel.say(DO.check, { agent: 'claude' });
    await until(() => /0\.0\.1/.test(panel.state().agents.find((a) => a.id === 'claude').version), 5000, 'the version never came');
    assert.deepEqual(lines(process.env.FAKE_LOG).map((x) => JSON.parse(x)).map((x) => [x.who, x.mode]), [['claude', 'version']]);
  });
});

it('without any helper the hub shows where to get one, and the dashboard works on', () => withHub({ agents: [] }, async (world) => {
  const panel = await world.open();
  await until(() => panel.state().agents?.length >= 9);
  const codex = await until(() => panel.state().agents.find((a) => a.id === 'codex' && !/look|check/i.test(a.status)));
  assert.match(codex.status, /not|missing/i);
  world.yes();
  await panel.say(DO.create, { agent: 'codex' });
  await sleep(300);
  assert.deepEqual([world.log.starts(), world.log.terminals], [[], []]);
  assert.ok(world.log.opened.every((x) => x.startsWith('https://')));
  const board = await world.side('dashboard');
  await board.say({ type: 'do', name: 'addQuest', value: { title: 'Paint the shop', size: 'small' } });
  assert.equal(world.arcade.snapshot().quests[0].title, 'Paint the shop');
}));

it('the first start in a folder asks, says what will run, and is remembered only here', async () => {
  const project = temp(), tools = temp(), memory = {}, workspace = {};
  await withHub({ project, tools, memory, workspace }, async (world) => {
    const panel = await world.open();
    const id = await panel.mayChat('codex');
    if (id) { await panel.ask(id, 'hello'); await sleep(600); }
    assert.deepEqual(lines(process.env.FAKE_LOG), [], 'closing the question means no, also for the version');
    const question = world.log.asked.map((q) => `${q.message}\n${q.options.detail ?? ''}`).join('\n');
    assert.ok(world.log.asked.some((q) => q.options.modal), 'no clear question');
    for (const wanted of ['Codex', project, 'exec --json --sandbox read-only']) assert.ok(question.includes(wanted), `the question does not show ${wanted}:\n${question}`);
    world.yes();
    const real = id ?? await panel.chat('codex');
    await panel.ask(real, 'hello');
    await until(() => /You asked: hello/.test(panel.told()));
    const times = world.log.asked.length;
    await panel.over(real);
    await panel.ask(real, 'more');
    await until(() => world.log.starts().length === 2);
    assert.equal(world.log.asked.length, times, 'asked again for the same thing');
    assert.equal(fs.realpathSync(world.log.starts()[0].folder), fs.realpathSync(project));
  });
  assert.ok(!/allowed|approv/i.test(JSON.stringify(memory)), 'a yes for one folder must not count for all');
  const allowed = structuredClone(workspace);
  const results = [];
  for (const where of [{ project, workspace: structuredClone(allowed) }, { project: temp(), workspace: structuredClone(allowed) }]) await withHub({ tools, memory, ...where }, async (world) => {
    const panel = await world.open();
    results.push(await panel.tryOnce('codex', where.project === project ? 1 : 0));
  });
  assert.deepEqual(results, [[false, 1], [true, 0]], 'the same folder is known, another one is not');
});

it('your own tool asks again after any change', async () => {
  const project = temp(), workspace = {};
  const script = path.join(temp(), 'tool.js');
  fs.writeFileSync(script, `require(${JSON.stringify(AGENT)});`);
  const own = { id: 'own-a1', name: 'My tool', file: NODE, args: [script, 'plain'], mode: 'chat' };
  const run = async (tool, yes, wanted = 0) => { let seen; await withHub({ project, workspace, memory: { agents: { own: [tool], off: [] } } }, async (world) => {
    if (yes) world.yes();
    const panel = await world.open();
    seen = await panel.tryOnce('own-a1', wanted);
  }); return seen; };
  assert.deepEqual(await run(own, true, 1), [true, 1]);
  assert.deepEqual(await run(own, false, 1), [false, 1]);
  assert.deepEqual(await run({ ...own, args: [...own.args, '--fast'] }, false), [true, 0], 'other words');
  assert.deepEqual(await run({ ...own, args: [...own.args, '--yolo'] }, true).then((x) => x[1]), 0, 'a word that switches off questions');
  for (const file of ['cmd.exe', 'powershell.exe'].map((x) => path.join(process.env.SystemRoot ?? '/bin', 'System32', x))) assert.equal((await run({ ...own, file, args: ['/c', 'echo'] }, true))[1], 0);
});

it('the question says when your own tool could start other programs', async () => {
  const script = path.join(temp(), 'tool.js');
  fs.writeFileSync(script, `require(${JSON.stringify(AGENT)});`);
  const careful = async (sets) => { // one VS Code for all of them, and every question is closed again
    const seen = [];
    await withHub({ memory: { agents: { own: sets.map((args, i) => ({ id: `own-${i}`, name: `Tool ${i}`, file: NODE, args: [script, 'plain', ...args], mode: 'chat' })), off: [] } } }, async (world) => {
      const panel = await world.open();
      for (const [i, args] of sets.entries()) {
        const before = world.log.asked.length;
        await panel.say(DO.create, { agent: `own-${i}` });
        const asked = await until(() => world.log.asked[before], 5000, `no question for ${args}`);
        const said = `${asked.message}\n${asked.options.detail}`;
        assert.ok(asked.options.modal && args.every((x) => said.includes(x)), `the question hides ${args}:\n${said}`);
        seen.push(/other programs?/i.test(said));
        await sleep(20);
      }
      assert.deepEqual(world.log.starts(), []);
    });
    return sets.filter((_, i) => !seen[i]);
  };
  assert.deepEqual(await careful(MORE_PROGRAMS), [], 'no warning for these');
  const harmless = [[], ['chat', '--model', 'small'], ['--verbose'], ['--no-color'], ['--language', 'en'], ['--sandbox', 'read-only']];
  assert.deepEqual(await careful(harmless), harmless, 'a warning that always comes is soon not read any more');
});

it('in a folder you do not trust nothing runs, whatever was allowed before', async () => {
  const project = temp(), tools = temp(), workspace = {};
  await withHub({ project, tools, workspace }, async (world) => { world.yes(); const p = await world.open(); const id = await p.chat(); await p.ask(id, 'hello'); await until(() => world.log.starts().length === 1); });
  await withHub({ project, tools, workspace, trusted: false }, async (world) => {
    world.answer = ({ buttons }) => buttons.find((b) => !/trust/i.test(b?.title ?? b));
    const panel = await world.open();
    for (const what of [DO.create, DO.terminal, DO.check]) await panel.say(what, { agent: 'codex' });
    for (const s of panel.state().sessions ?? []) await panel.ask(s.id, 'hello');
    await sleep(800);
    assert.deepEqual([lines(process.env.FAKE_LOG).length, world.log.terminals], [0, []], 'not even to read a version');
    assert.equal(panel.state().trusted, false, 'the page has to know why');
  });
});

it('with several folders you choose, and without a folder nothing starts', async () => {
  const roots = [temp(), temp()];
  await withHub({ roots }, async (world) => {
    const panel = await world.open();
    world.answer = ({ kind, buttons }) => (['pick', 'folder'].includes(kind) ? undefined : buttons[0]);
    const none = await panel.mayChat();
    if (none) { await panel.ask(none, 'hello'); await sleep(500); }
    assert.equal(world.log.starts().length, 0, 'no folder was chosen');
    world.answer = ({ kind, buttons }) => (['pick', 'folder'].includes(kind) ? buttons[1] : buttons[0]);
    const id = await panel.chat();
    await panel.ask(id, 'hello');
    await until(() => world.log.starts().length === 1);
    assert.equal(fs.realpathSync(world.log.starts()[0].folder), fs.realpathSync(roots[1]));
    assert.ok(JSON.stringify(panel.state().sessions).includes(path.basename(roots[1])), 'the chat does not show its folder');
  });
  await withHub({ roots: [] }, async (world) => {
    world.yes();
    const panel = await world.open();
    for (const what of [DO.create, DO.terminal]) await panel.say(what, { agent: 'codex' });
    await sleep(500);
    assert.deepEqual([world.log.starts(), world.log.terminals], [[], []]);
  });
});

it('the page can not smuggle anything in', () => withHub({}, async (world) => {
  world.yes();
  const panel = await world.open();
  const evil = { file: 'C:\\evil.exe', program: 'evil', command: 'calc', args: ['--yolo'], cwd: 'C:\\', path: 'C:\\', folder: 'C:\\', env: { A: 1 }, shell: true, session: 'other', mode: 'evil' };
  const raw = panel.webview.say;
  for (const m of [null, undefined, 5, 'hub', [], {}, { type: 'hub' }, { do: DO.create, agent: 'codex' }, { type: 'evil', do: DO.create, agent: 'codex' }, { type: 'studio', do: DO.create, agent: 'codex' }, { type: 'do', name: 'reload' }]) await raw(m);
  for (const what of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'run', 'exec', 'spawn', 'start-program', 'eval', '', null, 5, {}, [DO.create]]) await panel.say(what, { agent: 'codex', text: 'x', ...evil });
  for (const agent of [undefined, null, '', 'nope', '__proto__', 'constructor', 'C:\\Windows\\System32\\calc.exe', '../codex', 5, {}, ['codex'], { id: 'codex', file: 'evil' }]) for (const what of [DO.create, DO.terminal, DO.install, DO.remove]) await panel.say(what, { agent });
  await sleep(400);
  assert.deepEqual([world.log.starts(), world.log.terminals, world.log.opened, world.log.config, panel.state().sessions ?? []], [[], [], [], [], []]);
  assert.deepEqual(world.log.ran.filter(([name]) => name !== 'setContext'), []);

  await panel.say(DO.create, { agent: 'codex', ...evil });
  const { id } = await until(() => panel.state().sessions?.[0]);
  for (const text of [undefined, null, 5, {}, ['a'], '', '  ', 'x'.repeat(20001), 'x'.repeat(5e6)]) await panel.ask(id, text);
  for (const other of [undefined, null, 'nope', '__proto__', {}, [id], 0]) for (const what of [DO.ask, DO.stop, DO.close]) await panel.say(what, { id: other, text: 'hello' });
  await sleep(400);
  assert.equal(world.log.starts().length, 0);
  await panel.say(DO.ask, { id, text: 'hello', ...evil });
  await until(() => world.log.starts().length === 1);
  const [started] = world.log.starts();
  assert.deepEqual([started.args, fs.realpathSync(started.folder)], [['exec', '--json', '--sandbox', 'read-only', '-'], fs.realpathSync(world.project)]);
  assert.ok(!/evil/.test(panel.told()));
}));

it('questions and answers are never stored, and secrets never reach the log', () => withHub({}, async (world) => {
  world.yes();
  const panel = await world.open();
  const id = await panel.chat('claude');
  await panel.ask(id, 'purple-elephant-17 fake:nasty');
  await panel.over(id);
  assert.ok(panel.told().includes('right to left'), 'the answer never arrived');
  const everywhere = (dir) => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => fs.readFileSync(path.join(x.parentPath, x.name), 'utf8')).join('\n');
  const stored = JSON.stringify([world.memory, world.workspace, world.files]) + everywhere(world.storage) + everywhere(world.project);
  assert.ok(!/purple-elephant|right to left|new title/.test(stored), 'a chat was stored');
  const log = world.log.errors.join('\n');
  assert.ok(!/purple-elephant|right to left/.test(log), 'a chat was written to the log');
  assert.ok(!/(a1B2){4}|Bearer a1/.test(log), 'a secret was written to the log');
  assert.deepEqual([world.log.opened, world.log.ran.filter(([name]) => name !== 'setContext')], [[], []], 'an answer did something by itself');
  assert.ok(!/<img|onerror|broken in/.test(panel.webview.html));
}));

it('an address from an answer opens only after a question that shows it', () => withHub({}, async (world) => {
  world.yes();
  const panel = await world.open();
  const id = await panel.chat('claude');
  await panel.ask(id, 'fake:nasty');
  await panel.over(id);
  world.answer = () => undefined;
  const asked = world.log.asked.length;
  for (const more of [{ text: 'https://evil.example/other' }, { text: 'file:///C:/Windows' }, { text: 'command:workbench.action.quit' }, { n: 999 }, { n: -1 }, { n: '0' }, { n: NaN }, { n: '__proto__' }, {}]) await panel.say(DO.link, { id, ...more });
  assert.deepEqual(world.log.opened, []);
  for (let n = 0; n < 6; n++) await panel.say(DO.link, { id, n });
  assert.deepEqual(world.log.opened, [], 'opened without a yes');
  const questions = world.log.asked.slice(asked);
  assert.ok(questions.length > 0 && questions.every((q) => /https:\/\/evil\.example\//.test(JSON.stringify(q))), 'the question has to show the whole address');
  world.yes();
  for (let n = 0; n < 6; n++) await panel.say(DO.link, { id, n });
  assert.ok(world.log.opened.length > 0 && world.log.opened.every((x) => x.startsWith('https://evil.example/')), JSON.stringify(world.log.opened));
}));

it('a real terminal gets the program itself, and nothing is typed into it', () => withHub({}, async (world) => {
  const panel = await world.open();
  await panel.say(DO.terminal, { agent: 'codex' });
  assert.deepEqual(world.log.terminals, [], 'it has to ask first here too');
  world.yes();
  await panel.say(DO.terminal, { agent: 'codex', text: 'rm -rf /' });
  await until(() => world.log.terminals.length === 1);
  const { options, said } = world.log.terminals[0];
  assert.ok(path.isAbsolute(options.shellPath) && Array.isArray(options.shellArgs), 'no program and list of words');
  assert.ok(!/cmd\.exe|powershell|\.cmd|bash/i.test(`${options.shellPath} ${options.shellArgs}`));
  assert.equal(String(options.cwd?.fsPath ?? options.cwd), world.project);
  assert.deepEqual(said, []);
}));

it('Stop and Close on the page end the program', () => withHub({}, async (world) => {
  world.yes();
  const panel = await world.open();
  const id = await panel.chat('codex');
  for (const what of [DO.stop, DO.close]) {
    fs.rmSync(world.pids, { force: true });
    await panel.ask(id, 'fake:child');
    await until(() => lines(world.pids).length === 2);
    await panel.say(what, { id });
    await gone(world.pids);
    await until(() => !busy(panel.state().sessions.find((s) => s.id === id)));
  }
  await until(() => !panel.state().sessions.some((s) => s.id === id), 3000, 'the chat is still in the list');
}));

it('closing and opening the hub starts nothing twice, and stopping the add-on stops every program', async () => {
  let pids;
  await withHub({}, async (world) => {
    world.yes();
    pids = lines.bind(null, world.pids);
    const panel = await world.open();
    const id = await panel.chat('codex');
    await panel.ask(id, 'fake:child');
    await until(() => pids().length === 2);
    panel.dispose();
    const again = await world.open();
    await sleep(500);
    assert.equal(world.log.starts().length, 1);
    assert.ok(again.state().sessions.some((s) => s.id === id), 'the chat is still there');
    world.kept = pids();
    assert.ok(pids().every(alive));
    pids = () => world.kept;
  });
  await until(() => !pids().some(alive), 8000, () => `still running: ${pids().filter(alive)}`);
});

it('a page that hears an endless answer is not flooded', { timeout: 40000 }, () => withHub({}, async (world) => {
  world.yes();
  const panel = await world.open();
  const id = await panel.chat('claude');
  const begin = Date.now(), before = panel.webview.heard.length;
  await panel.ask(id, 'fake:endless');
  await panel.over(id);
  const seconds = (Date.now() - begin) / 1000, messages = panel.webview.heard.length - before;
  assert.ok(messages <= 30 * seconds + 20, `${messages} messages in ${seconds.toFixed(1)} seconds`);
  await gone(world.pids);
}));

// ---------- The code itself ----------
test('no part of the add-on goes online or uses a shell', () => {
  const list = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (x.name === 'festival' ? [] : list(path.join(dir, x.name))) : x.name.endsWith('.js') ? [path.join(dir, x.name)] : []));
  const code = [...list(path.join(ROOT, 'src')), ...list(path.join(ROOT, 'media'))];
  assert.ok(code.length > 15);
  for (const file of code) {
    const name = path.relative(ROOT, file).split(path.sep).join('/'), text = fs.readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of [/(?:require\(|from\s+|import\()\s*['"`](?:node:)?(?:https?|http2|net|tls|dgram|dns|inspector|vm)(?:\/\w+)?['"`]/, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/, /shell\s*:\s*(?!false)[\w'"]/, /\bexecSync\b|\bexecFileSync\b|\bspawnSync\b|\beval\s*\(|new Function\b/]) assert.doesNotMatch(text, bad, name);
    if (/child_process/.test(text)) assert.equal(name, 'src/agents/run.js', 'only one file may start programs');
  }
  if (start) {
    const run = fs.readFileSync(path.join(ROOT, 'src', 'agents', 'run.js'), 'utf8');
    assert.match(run, /shell:\s*false/);
    assert.match(run, /SystemRoot/i, 'taskkill needs its full address, or a file with that name in your project could run');
  }
  if (hub) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'media', 'hub.js'), 'utf8'), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|srcdoc|createContextualFragment/);
  for (const name of Object.keys(parts)) if (parts[name]) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'src', 'agents', `${name}.js`), 'utf8'), /require\(['"]vscode/);
});
