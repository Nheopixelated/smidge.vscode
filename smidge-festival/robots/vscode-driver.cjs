// Starts a throwaway VS Code with the packed extension and drives it over the debugging port. It never touches your own VS Code.
const fs = require('fs'); const path = require('path'); const { spawn, spawnSync } = require('child_process');
const S = require('os').tmpdir(); const CODE = process.env.OTHER_CODE || process.execPath; // OTHER_CODE: the Code.exe of another unpacked version, for example the oldest one we support
const NAME = 'practice-vscode'; const sandbox = path.join(S, NAME + Date.now()); const shots = path.join(sandbox, 'pictures');
fs.mkdirSync(shots, { recursive: true });
const proj = path.join(sandbox, 'my-first-game'); fs.mkdirSync(proj, { recursive: true });
fs.writeFileSync(path.join(proj, 'index.html'), '<!DOCTYPE html>\n<html>\n  <head>\n    <title>My First Game</title>\n    <link rel="stylesheet" href="style.css">\n  </head>\n  <body>\n    <!-- The hero lives here -->\n    <h1 class="title">Hello, adventurer!</h1>\n    <script src="game.js"></script>\n  </body>\n</html>\n');
fs.writeFileSync(path.join(proj, 'game.js'), '// Move the hero around\nconst hero = { name: "Smidge", x: 0, lives: 3 };\n\nfunction move(steps) {\n  hero.x += steps;\n  if (hero.x > 100) {\n    console.log(`${hero.name} wins!`);\n  }\n  return hero.x;\n}\n\nmove(10);\n');
fs.writeFileSync(path.join(proj, 'style.css'), '.title {\n  color: #ff4fd8;\n}\n');
fs.writeFileSync(path.join(proj, 'notes.md'), '# Ideas\n\n- Add a dragon\n');
fs.writeFileSync(path.join(proj, 'broken.json'), '{ "a": 1,, }\n');
fs.mkdirSync(path.join(proj, 'pictures')); fs.writeFileSync(path.join(proj, 'pictures', 'hero.png'), '');
const udd = path.join(sandbox, 'data'), ext = path.join(sandbox, 'ext'), cfg = path.join(sandbox, 'claude');
fs.mkdirSync(path.join(udd, 'User'), { recursive: true }); fs.mkdirSync(ext); fs.mkdirSync(cfg);
fs.writeFileSync(path.join(udd, 'User', 'settings.json'), '{\n  // my own note\n  "editor.fontSize": 13,\n  "security.workspace.trust.enabled": false,\n  "window.dialogStyle": "custom",\n  "files.simpleDialog.enable": true,\n  "telemetry.telemetryLevel": "off", "update.mode": "none"\n}\n');
const env = { ...process.env, CLAUDE_CONFIG_DIR: cfg }; delete env.ELECTRON_RUN_AS_NODE;
for (const k of Object.keys(env)) if (/^VSCODE_|^ELECTRON_|^CLAUDE_CODE|^CLAUDECODE|^PSExecutionPolicy|^PSModulePath/i.test(k)) delete env[k];
const common = [`--user-data-dir=${udd}`, `--extensions-dir=${ext}`];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cliDir = ['.', ...fs.readdirSync(path.dirname(CODE))].map((n) => path.join(path.dirname(CODE), n, 'resources', 'app', 'out', 'cli.js')).find((f) => fs.existsSync(f));
const inst = spawnSync(CODE, [cliDir, ...common, '--install-extension', path.join(__dirname, '../../smidge-vscode.vsix')], { env: { ...env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8' });
console.log('install:', inst.status, (inst.stdout + inst.stderr).trim().split('\n').slice(-3).join(' | '));
const PORT = Number(process.env.RUNPORT || 9347);
let child;
const start = () => { child = spawn(CODE, [...common, `--remote-debugging-port=${PORT}`, '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes', '--disable-updates', '--window-size=1500,920', proj], { env, stdio: 'ignore' }); };
const GONE = { result: { result: { value: 'no answer from this page' } } };
class Tab { constructor(url) { this.ws = new WebSocket(url); this.id = 0; this.wait = new Map(); this.ctx = [];
  this.ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { this.wait.get(d.id)?.(d); } else if (d.method === 'Runtime.executionContextCreated') this.ctx.push(d.params.context.id); else if (d.method === 'Runtime.exceptionThrown') console.log('EXCEPTION', this.name, JSON.stringify((({ exception: x, text, url, lineNumber, stackTrace }) => [x?.description || x?.value || x?.preview || text, url ?? stackTrace?.callFrames?.[0]?.url, lineNumber])(d.params.exceptionDetails)).slice(0, 600)); };
  this.open = new Promise((r) => { this.ws.onopen = r; }); this.ws.onclose = () => { for (const r of this.wait.values()) r(GONE); this.wait.clear(); }; }
  // A page that is hidden can be gone. Then this gives an answer that fits no check, and does not wait for ever
  send(method, params = {}) { const id = ++this.id; if (this.ws.readyState > 1) return Promise.resolve(GONE); return new Promise((r) => { const late = setTimeout(() => { this.wait.delete(id); r(GONE); }, 60000); this.wait.set(id, (x) => { clearTimeout(late); this.wait.delete(id); r(x); }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async js(expression) { const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; }
  // run inside whichever inner frame holds our page
  async inner(expression) { for (const contextId of [...this.ctx].reverse()) { const r = await this.send('Runtime.evaluate', { contextId, expression: `document.getElementById('app') ? (async()=>{${expression}})() : '__no'`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return 'ERR ' + r.result.exceptionDetails.exception?.description; const v = r.result?.result?.value; if (r.result && v !== '__no') return v; } return '__none'; } }
const targets = async () => { try { return await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch { return []; } };
let main; const frames = new Map();
async function connect() { for (let i = 0; i < 60; i++) { const t = (await targets()).find((x) => x.type === 'page' && /workbench/.test(x.url)); if (t) { main = new Tab(t.webSocketDebuggerUrl); await main.open; await main.send('Page.enable'); await main.send('Runtime.enable'); main.name = 'main'; return; } await sleep(500); } throw new Error('no window'); }
async function frame(place, tries = 40) { for (let i = 0; i < tries; i++) { for (const t of await targets()) { if (t.type !== 'iframe' || !/vscode-webview/.test(t.url)) continue; if (!frames.has(t.id)) { const f = new Tab(t.webSocketDebuggerUrl); await f.open; f.name = t.id; await f.send('Runtime.enable'); frames.set(t.id, f); await sleep(200); } const f = frames.get(t.id); const p = await Promise.race([f.inner('return document.body.dataset.place'), sleep(1500)]); if (p === place) return f; } await sleep(500); } return null; }
const shot = async (name) => { const r = await main.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(shots, name + '.png'), Buffer.from(r.result.data, 'base64')); };
const key = async (k, code, vk, mod = 0) => { for (const type of ['rawKeyDown', 'keyUp']) await main.send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk, modifiers: mod }); };
// Runs a command by its name. With a song playing the box can open late, so look at it instead of waiting a fixed time
const box = () => main.js("(()=>{const w=document.querySelector('.quick-input-widget');if(!w||w.offsetHeight===0)return null;return {typed:w.querySelector('input')?.value||'',first:w.querySelector('.monaco-list-row.focused')?.getAttribute('aria-label')||''}})()");
async function command(title) {
  const words = title.toLowerCase().match(/[\w.]+/g), fits = (label) => words.every((x) => label.toLowerCase().includes(x)); // VS Code changes its own names a little now and then
  const wait = async (ok, ms) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (ok(await box())) return true; return false; };
  for (let i = 1; i <= 3; i++) {
    await key('p', 'KeyP', 80, 10);
    if (await wait((b) => b?.typed.startsWith('>'), 3000)) {
      await main.send('Input.insertText', { text: title });
      if (await wait((b) => b && fits(b.first), 3000)) { await key('Enter', 'Enter', 13); await wait((b) => !b, 3000); await sleep(900); return true; }
    }
    console.log(`note: the command box was not ready for "${title}", try ${i}`, JSON.stringify(await box()));
    if (await box()) { await key('Escape', 'Escape', 27); await sleep(300); }
  }
  console.log('note: could not run', title); return false;
}
const dialog = (label) => main.js(`(()=>{const b=[...document.querySelectorAll('.monaco-dialog-box .monaco-button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(label)}));const t=document.querySelector('.monaco-dialog-box')?.innerText;b?.click();return b? 'clicked: '+t?.slice(0,900):'no button; dialog='+t})()`);
const click = (label) => `const b=[...document.querySelectorAll('button')].find(x=>x.textContent===${JSON.stringify(label)}); if(!b) return 'missing '+${JSON.stringify(label)}; b.click(); await new Promise(r=>setTimeout(r,700)); return 'ok'`;
const kill = () => { if (child && child.exitCode === null) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']); }; // when it is gone already, its number may belong to another program
// Closes VS Code the way a person does, so it writes down everything it wants to keep. After this, start() opens it again with the same data
async function quit() { const gone = new Promise((r) => { if (child.exitCode !== null) r(true); else child.once('exit', () => r(true)); }); await Promise.race([main.js('window.close(); 1'), sleep(6000)]); const polite = await Promise.race([gone, sleep(12000)]); if (!polite) kill(); frames.clear(); main = null; await sleep(1500); return !!polite; }
module.exports = { S, env, sandbox, proj, udd, ext, cfg, start, connect, frame, shot, command, dialog, click, sleep, kill, quit, key, frames, targets, Tab, get main() { return main; } };
