// Starts a private Edge window for testing and talks to it. Only ever stops the one it started.
const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path'); const os = require('os');
const { pathToFileURL } = require('url');
// Another browser made from Chromium works too: set BROWSER to its program file
const EDGE = process.env.BROWSER || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((f) => fs.existsSync(f));
exports.GAME = pathToFileURL(path.join(__dirname, '../../media/festival/index.html')).href;
exports.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
exports.log = (...a) => fs.writeSync(1, a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n');
exports.open = async (url, { w = 1920, h = 1080, limit = 90, dir, ready = 'Boolean(window.festival && document.querySelector(".menu"))' } = {}) => {
  const home = dir || fs.mkdtempSync(path.join(os.tmpdir(), 'fest-'));
  try { fs.unlinkSync(path.join(home, 'DevToolsActivePort')); } catch {}
  const proc = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${home}`, `--window-size=${w},${h}`, '--no-first-run', '--mute-audio', '--disable-extensions', '--disable-component-update', '--disable-background-networking', '--disable-sync', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
  if (process.env.PRIORITY !== 'normal') try { os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL); os.setPriority(proc.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {} // BELOW normal: someone may be using this computer
  const kill = () => { try { proc.kill(); } catch {} };
  // One profile is about 19 MB, and hundreds of them once filled the disk
  const tidy = () => { if (!dir) try { fs.rmSync(home, { recursive: true, force: true, maxRetries: 12, retryDelay: 150 }); } catch {} };
  process.once('exit', tidy);
  const timer = setTimeout(() => { exports.log('TIME LIMIT'); kill(); process.exit(2); }, limit * 1000);
  let port; for (let i = 0; i < 100 && !port; i++) { await exports.sleep(100); try { port = fs.readFileSync(path.join(home, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const waiting = new Map(); const errors = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) errors.push(d.params.type + ': ' + d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 600));
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push('log: ' + d.params.entry.text); };
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result.result.value; };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url }); for (let i = 0; i < 100; i++) { await exports.sleep(100); if (await run(ready).catch(() => false)) break; } await exports.sleep(600);
  const NAMES = { Enter: ['Enter', 13], Escape: ['Escape', 27], ArrowDown: ['ArrowDown', 40], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], Space: [' ', 32], Semicolon: [';', 186] };
  const info = (code) => { const n = NAMES[code]; return n ? { code, key: n[0], windowsVirtualKeyCode: n[1], ...(code === 'Enter' ? { text: '\r' } : {}) } : { code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: code.charCodeAt(3) }; };
  const down = (code) => send('Input.dispatchKeyEvent', { type: 'keyDown', ...info(code) });
  const up = (code) => send('Input.dispatchKeyEvent', { type: 'keyUp', ...info(code) });
  const tap = async (code) => { await down(code); await up(code); await exports.sleep(120); };
  const press = async (text) => { const ok = await run(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>(b.querySelector('svg')?.getAttribute('aria-label')||b.textContent).trim().toLowerCase().startsWith(${JSON.stringify(text.toLowerCase())}));if(!b)return null;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); if (!ok) throw new Error('No button ' + text);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: ok[0], y: ok[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); await exports.sleep(250); };
  const shot = async (file) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(file, Buffer.from(r.result.data, 'base64')); };
  const close = async () => { clearTimeout(timer); await Promise.race([send('Browser.close'), exports.sleep(1500)]); kill(); await exports.sleep(200); tidy(); };
  return { run, down, up, tap, press, shot, send, errors, close, home };
};
// Plays with real key presses, aiming exactly at each note
exports.robot = (p, keys, { skip = () => false, early = 0 } = {}) => {
  let on = true; const planned = new Set(); const wall = () => performance.timeOrigin + performance.now();
  const at = (when, f) => { const go = () => { const left = when - wall(); if (left > 18) setTimeout(go, left - 15); else if (left > 0) setImmediate(go); else f(); }; go(); };
  const loop = (async () => { while (on) {
    const d = await p.run(`(()=>{const f=festival,c=f.conductor;if(!f.live||f.screen!=='playing')return null;const t=c.songTime();return {base:performance.timeOrigin+performance.now()-t*1000,run:f.seed,notes:f.judge.notes.filter(n=>n.state==='waiting'&&n.time<t+1.6&&n.time>t+0.05).map(n=>[n.id,n.time,n.lane,n.dur])}})()`);
    if (d) for (const [id, time, lane, dur] of d.notes) { if (planned.has(id)) continue; planned.add(id); if (skip(id)) continue;
      at(d.base + time * 1000 - early, () => on && p.down(keys[lane])); at(d.base + (time + Math.max(dur + 0.02, 0.05)) * 1000 - Math.min(0, early), () => p.up(keys[lane])); }
    await exports.sleep(300); } })();
  return { planned, stop: async () => { on = false; await loop; } };
};
