// Checks everything and packs the add-on, in the right order:   node tools/verify.mjs
// It stops at the first thing that is wrong and then ends with an error code. It deletes nothing, apart from the old
// game in media/festival and the old smidge-vscode.vsix, which the build replaces with new ones.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME = path.join(ROOT, 'smidge-festival');
const BUILT = path.join(ROOT, 'media', 'festival');
const WORKERS = 6; // more need a lot of memory, and the timing tests get shaky
const LIMIT = 10 * 60 * 1000; // no stage may hang longer than this
const tool = (...names) => path.join(GAME, 'node_modules', ...names);
const TOOLS = { tests: tool('vitest', 'vitest.mjs'), types: tool('typescript', 'bin', 'tsc'), build: tool('vite', 'bin', 'vite.js') };

const say = (text = '') => console.log(text);
const plain = (text) => text.replace(/\u001b\[[0-9;]*m/g, '');
const notes = []; // said at the end, so nobody misses them
const tellNotes = () => { if (notes.length) say(`\nPlease read:\n${notes.map((x) => `- ${x}`).join('\n')}`); };
const stop = (text) => { tellNotes(); say(`\nSTOPPED. ${text}`); process.exit(1); };

// ---------- Is everything there that is needed? ----------
const [major, minor] = process.versions.node.split('.').map(Number);
if (process.versions.electron) stop('This runs with the Node inside VS Code. It needs a real Node.js from https://nodejs.org');
if (major < 22 || (major === 22 && minor < 15)) stop(`This needs Node.js 22.15 or newer, and here is ${process.versions.node}. Get the newer one from https://nodejs.org`);
if (!Object.values(TOOLS).every(existsSync)) stop('The pieces for building the game are missing (node_modules). Get them once:\n  cd smidge-festival\n  npm ci --ignore-scripts\nThen run this again.');

// ---------- Running a stage ----------
const running = new Set();
// With everything it started, and only things we started ourselves
function end(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === 'win32' && process.env.SystemRoot) spawnSync(path.join(process.env.SystemRoot, 'System32', 'taskkill.exe'), ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  else child.kill();
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { for (const child of running) end(child); stop('You stopped it. Nothing was checked completely.'); });

// Always Node with a script of its own, never a shell. Gives { ok, output }
function run(args, cwd) {
  return new Promise((done) => {
    let output = '', late = false;
    const child = spawn(process.execPath, args, { cwd, shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: undefined } });
    const timer = setTimeout(() => { late = true; end(child); }, LIMIT);
    running.add(child);
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', (text) => { output += text; });
    const finish = (ok) => { clearTimeout(timer); running.delete(child); done({ ok, output: plain(output) + (late ? `\nIt took longer than ${LIMIT / 60000} minutes.` : '') }); };
    child.on('error', (error) => { output += error.message; finish(false); });
    child.on('close', (code) => finish(code === 0 && !late));
  });
}

let failed = null; // the first stage that went wrong
// job gives { ok, output, words }. words: what to show when it is fine
async function stage(name, job) {
  say(`      ${name} ...`);
  const from = performance.now();
  let result;
  try { result = await job(); } catch (error) { result = { ok: false, output: error.stack }; }
  if (failed) return; // another one beside it failed first, and this one was stopped
  const time = `${((performance.now() - from) / 1000).toFixed(1)} s`.padStart(8);
  say(`${result.ok ? 'OK   ' : 'WRONG'} ${name.padEnd(34)}${time}${result.ok && result.words ? `   ${result.words}` : ''}`);
  if (result.ok) return;
  failed = name;
  for (const child of running) end(child);
  say(`\n${result.output.trim()}`);
}
// Beside each other when they don't disturb each other. The next step only begins when all of them are fine
async function step(...stages) {
  await Promise.all(stages.map(([name, job]) => stage(name, job)));
  if (failed) stop(`"${failed}" is not fine, see above. The stages after it did not run.`);
}

// A test run only counts when it says how many tests there were
function counted(result, passed, skipped, names) {
  if (!result.ok) return result;
  if (!(passed > 0)) return { ok: false, output: `${result.output}\nIt is not clear how many tests ran, so this does not count.` };
  if (skipped) notes.push(`${skipped} ${skipped === 1 ? 'test was' : 'tests were'} skipped${names.length ? `:\n${names.map((x) => `    ${x}`).join('\n')}` : '.'}`);
  return { ...result, words: `${passed} tests${skipped ? `, ${skipped} skipped` : ''}` };
}
const number = (text, pattern) => Number(pattern.exec(text)?.[1] ?? 0);

// ---------- The stages ----------
async function gameTests() {
  const result = await run([TOOLS.tests, 'run', '--testTimeout=30000', `--maxWorkers=${WORKERS}`], GAME);
  const line = /^\s*Tests\s+.*$/m.exec(result.output)?.[0] ?? '';
  return counted(result, number(line, /(\d+) passed/), number(line, /(\d+) skipped/) + number(line, /(\d+) todo/), []);
}
async function addOnTests() {
  const result = await run(['--test-reporter=spec', path.join('test', 'unit.js')], ROOT);
  const names = [...result.output.matchAll(/^\s*\uFE63 (.*?)(?: \([\d.]+ms\))?(?: # .*)?$/gm)].map(([, name]) => name);
  return counted(result, number(result.output, /^\S+ pass (\d+)$/m), number(result.output, /^\S+ skipped (\d+)$/m) + number(result.output, /^\S+ todo (\d+)$/m), [...new Set(names)]);
}

const fingerprints = () => {
  const list = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? list(path.join(dir, x.name)) : [path.join(dir, x.name)])) : []);
  // Git may write other line ends on another computer. That is no change
  return new Map(list(BUILT).map((file) => [path.relative(ROOT, file).split(path.sep).join('/'), createHash('sha256').update(readFileSync(file).toString('latin1').replace(/\r+\n/g, '\n')).digest('hex')]));
};
async function build() {
  const before = fingerprints();
  const result = await run([TOOLS.build, 'build'], GAME);
  if (!result.ok) return result;
  const after = fingerprints();
  const other = [...new Set([...before.keys(), ...after.keys()])].filter((name) => before.get(name) !== after.get(name));
  if (!other.length) return { ...result, words: 'the same game as before' };
  const text = `The new build of the game is not the same as the one that was there. If you changed the game, commit these files with it. If not, find out why:\n${other.map((x) => `    ${x}`).join('\n')}`;
  notes.push(text);
  if (process.env.GITHUB_ACTIONS) say('::warning title=The game in media/festival is not up to date::The new build differs from the committed one. Run "node tools/verify.mjs" and commit media/festival.');
  return { ...result, words: `${other.length} ${other.length === 1 ? 'file' : 'files'} CHANGED, see below` };
}

const { OUT, check, open } = createRequire(import.meta.url)('./package.js');
async function look() {
  const data = readFileSync(path.join(ROOT, OUT)), wrong = check(data);
  return wrong.length ? { ok: false, output: wrong.join('\n') } : { ok: true, words: `${open(data).length} files, all as on the disk` };
}

const from = performance.now();
say(`Checking smidge.vscode ${JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version} with Node ${process.versions.node}\n`);
await step(['Tests of the game', gameTests], ['Type check of the game', () => run([TOOLS.types, '--noEmit'], GAME)], ['Themes are up to date', () => run([path.join('tools', 'build-themes.js'), '--check'], ROOT)]);
await step(['Build the game', build]); // the tests of the add-on look at the new game, so they come after it
await step(['Tests of the add-on', addOnTests]);
await step(['Pack the add-on', () => run([path.join('tools', 'package.js')], ROOT)]);
await step([`Look into ${OUT}`, look]);

say(`\nEverything above is fine (${Math.round((performance.now() - from) / 1000)} s).`);
tellNotes();
say(`
NOT checked here:
- The robots that play the game in a real browser (about 6 minutes, needs Windows, Microsoft Edge and a graphics card):
    cd smidge-festival
    npm run robots
- The add-on inside a real VS Code (opens a separate VS Code window):
    cd smidge-festival
    powershell -ExecutionPolicy Bypass -File robots\\vscode.ps1
    powershell -ExecutionPolicy Bypass -File robots\\vscode.ps1 arcade.cjs`);
