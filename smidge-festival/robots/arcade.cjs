// The parts of smidge.vscode around the game, in a separate, throwaway VS Code. It opens a window, so don't touch the mouse.
//   tools\build.ps1                                                                      packs the add-on first
//   powershell -ExecutionPolicy Bypass -File robots\vscode.ps1 arcade.cjs                 all parts
//   powershell -ExecutionPolicy Bypass -File robots\vscode.ps1 arcade.cjs theme           only one
// A new part is one more function in PARTS. Each part starts with VS Code open and leaves it open.
const d = require('./vscode-driver.cjs'); const fs = require('fs'); const path = require('path'); const { sleep, shot, frame } = d;
const log = (...a) => fs.writeSync(1, a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n');
let failed = 0;
const check = (name, ok, more = '') => { if (!ok) failed++; log(ok ? 'ok  ' : 'BAD ', name, ok ? '' : more); return !!ok; };
const same = (name, is, wanted) => check(name, JSON.stringify(is) === JSON.stringify(wanted), { is, wanted });
setTimeout(() => { log('TIME LIMIT'); d.kill(); process.exit(2); }, Number(process.env.LIMIT || 300) * 1000);

// ---------- Helpers for every part ----------
const settingsFile = path.join(d.udd, 'User', 'settings.json');
// What the add-on keeps between two starts. Only read while VS Code is closed
function kept() {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(path.join(d.udd, 'User', 'globalStorage', 'state.vscdb'), { readOnly: true });
  try { return JSON.parse(db.prepare('SELECT value FROM ItemTable WHERE lower(key) = ?').get('cursed-arcade.cursed-arcade')?.value ?? '{}'); } finally { db.close(); }
}
const tabs = () => d.main.js("[...document.querySelectorAll('.tab[role=tab]')].map(t=>(t.getAttribute('aria-label')||t.textContent).trim())");
// Asks again until it is true, because a page can take a moment
async function until(question, tries = 30) { let answer; for (let i = 0; i < tries; i++) { answer = await question(); if (answer === true) return true; await sleep(200); } return answer; }
const color = (page, name) => page.inner(`return getComputedStyle(document.documentElement).getPropertyValue(${JSON.stringify(name)}).trim()`);
const wears = (page, name, wanted) => until(async () => { const is = await color(page, name); return is === wanted || is; });
// A real click and real typing in the page. sign: how to find the thing, as a CSS selector
async function click(page, sign) {
  const at = await page.inner(`const b=document.querySelector(${JSON.stringify(sign)}); if(!b) return null; b.scrollIntoView({block:'center'}); await new Promise(r=>setTimeout(r,150)); const q=b.getBoundingClientRect(); return [q.x+q.width/2,q.y+q.height/2]`);
  if (!Array.isArray(at)) return check(`there is a ${sign}`, false, at);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
  await sleep(300); return true;
}
async function type(page, sign, text) {
  await click(page, sign); await page.inner(`document.querySelector(${JSON.stringify(sign)})?.select()`);
  await page.send('Input.insertText', { text }); await sleep(300);
}
const open = async (again) => { d.start(); await d.connect(); const lobby = await frame('lobby'); check(again ? 'VS Code opens again with the Lobby' : 'the Lobby opens', !!lobby); await sleep(1500); return lobby; };
const close = async () => check('VS Code closes by itself when asked', await d.quit());

// ---------- Theme Studio ----------
async function theme(lobby) {
  const GOLD = { id: 'dashboard.gold', name: '--gold', old: '#ffd166', fresh: '#7fffd4' };
  const PAPER = { id: 'companion.paper', name: '--paper', old: '#fff0d2', fresh: '#c8f0ff' };
  const field = (t) => `[data-id="${t.id}"] .hex`;
  const write = async (page, t, text) => { await click(page, `#tab-${t.id.split('.')[0]}`); await type(page, field(t), text); };
  const state = (page) => page.inner("return document.querySelector('.state')?.innerText||''");

  await lobby.inner("[...document.querySelectorAll('button')].find(b=>b.textContent==='Theme Studio')?.scrollIntoView({block:'center'})"); await shot('t1-card');
  same('the dashboard has a button for it', await lobby.inner("const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='Theme Studio'); if(!b) return 'missing'; setTimeout(()=>b.click(),50); return 'ok'"), 'ok');
  const studio = await frame('studio'); if (!check('Theme Studio opens', !!studio)) return lobby;
  await sleep(800); await shot('t2-studio');
  await d.command('smidge.vscode: Open Theme Studio');
  same('the command shows the same tab again', (await tabs()).filter((t) => /Theme Studio/.test(t)).length, 1);

  // Change a color: the preview has it at once, the real panels don't
  await d.command('smidge.vscode: Focus on Companion View'); const friend = await frame('mascot'); const board = await frame('dashboard');
  check('the companion and the dashboard are open', !!friend && !!board);
  await d.command('smidge.vscode: Open Theme Studio');
  await write(studio, GOLD, GOLD.fresh.toUpperCase()); await write(studio, PAPER, PAPER.fresh);
  same('the preview has the new color at once', await until(() => studio.inner(`return getComputedStyle(document.querySelector('.board.dashboard').shadowRoot.querySelector('.level b')).color==='rgb(127, 255, 212)'`)), true);
  check('it says that this is not saved yet', /not saved/i.test(await state(studio)), await state(studio));
  same('the dashboard waits for Save', await color(board, GOLD.name), GOLD.old);
  await write(studio, GOLD, 'url(x)');
  same('something that is no color is refused', await studio.inner(`return document.querySelector(${JSON.stringify(field(GOLD))}).getAttribute('aria-invalid')`), 'true'); await shot('t3-wrong');
  await write(studio, GOLD, GOLD.fresh);

  await click(studio, '#save'); await sleep(500); await shot('t4-saved');
  same('the dashboard wears it', await wears(board, GOLD.name, GOLD.fresh), true);
  same('the companion wears its own', await wears(friend, PAPER.name, PAPER.fresh), true);
  check('nothing is waiting any more', !/not saved/i.test(await state(studio)), await state(studio));

  // Start VS Code again with the same data
  await close();
  same('both colors are kept, and nothing else', kept().palette, { [GOLD.id]: GOLD.fresh, [PAPER.id]: PAPER.fresh });
  const game = kept().festival;
  check('the game has something to lose', game?.purse?.earned === 1500, game);
  lobby = await open(true); if (!lobby) return null;
  same('the Lobby still wears it', await wears(lobby, GOLD.name, GOLD.fresh), true); await shot('t5-again');
  await d.command('smidge.vscode: Open Theme Studio'); const second = await frame('studio'); if (!check('Theme Studio opens again', !!second)) return lobby;
  same('and knows the color', (await second.inner(`return document.querySelector(${JSON.stringify(field(GOLD))})?.value`))?.toLowerCase(), GOLD.fresh);

  // All original colors back, but only after a clear yes
  await click(second, '[data-do="reset"]'); await sleep(800); await shot('t6-question');
  check('it asks first', /clicked/.test(await d.dialog('Cancel'))); await sleep(600);
  same('Cancel changes nothing', await second.inner(`return document.querySelector(${JSON.stringify(field(GOLD))})?.value.toLowerCase()`), GOLD.fresh);
  await click(second, '[data-do="reset"]'); await sleep(800); check('Reset all says yes', /clicked/.test(await d.dialog('Reset all')));
  await d.command('smidge.vscode: Open the Lobby'); lobby = await frame('lobby'); await d.command('smidge.vscode: Focus on Companion View'); const last = await frame('mascot');
  same('the Lobby has its old color', lobby && await wears(lobby, GOLD.name, GOLD.old), true);
  same('so has the companion', last && await wears(last, PAPER.name, PAPER.old), true); await shot('t7-original');
  await close();
  const { palette, festival } = kept();
  same('no palette is left', palette ?? {}, {});
  same('the game is untouched', festival, game);
  return open(true);
}

// ---------- The name smidge.vscode, and people who still have the old one in their settings ----------
async function name(lobby) {
  same('the title is spelled out for screen readers', await lobby.inner("return document.querySelector('h1.title')?.getAttribute('aria-label')"), 'smidge.vscode');
  check('no page says the old name', !/cursed/i.test(await lobby.inner('return document.body.innerText+document.title')));
  const bars = await d.main.js("[...document.querySelectorAll('.activitybar [aria-label], .statusbar [aria-label], .tab[aria-label], .part.titlebar [aria-label]')].map(n=>n.getAttribute('aria-label')).join(' | ')");
  check('the left bar says smidge.vscode', /smidge\.vscode/.test(bars), bars); check('no bar says the old name', !/cursed/i.test(bars), bars);
  // The color theme is still found under the name that older versions wrote into the settings
  const before = fs.readFileSync(settingsFile, 'utf8');
  const look = () => d.main.js("(()=>{const w=document.querySelector('.monaco-workbench');return w.className.includes('cursed-arcade')+' '+getComputedStyle(document.querySelector('.part.sidebar')).backgroundColor})()");
  fs.writeFileSync(settingsFile, before.replace('{', '{ "workbench.colorTheme": "Cursed Arcade",'));
  same('an old theme setting still gives the dark theme', await until(async () => { const is = await look(); return is === 'true rgb(21, 16, 35)' || is; }), true); await shot('n1-name');
  fs.writeFileSync(settingsFile, before); await sleep(1500);
}

const PARTS = { theme, name };

(async () => { try {
  // A game with some Smidgets, so we can see that nothing happens to it
  const e = fs.readdirSync(d.ext).find((x) => x.startsWith('cursed')); const ff = path.join(d.ext, e, 'src', 'festival.js');
  fs.writeFileSync(ff, fs.readFileSync(ff, 'utf8').replace('this.panel = null;', "this.panel = null; if (!context.globalState.get(PLACE)) context.globalState.update(PLACE, { settings: { keys: ['KeyA','KeyS','KeyK','KeyL'] }, bests: { hard: { score: 1200 } }, purse: { earned: 1500, bought: { wings: 700 }, daily: { day: '', streak: 0, best: 0 } } });"));
  const settings = fs.readFileSync(settingsFile);
  const wanted = process.argv.slice(2).filter((x) => Object.hasOwn(PARTS, x));
  let lobby = await open();
  for (const name of wanted.length ? wanted : Object.keys(PARTS)) { log(`--- ${name}`); lobby = (await PARTS[name](lobby)) ?? lobby; }
  await close();
  check('settings.json is the same, letter by letter', fs.readFileSync(settingsFile).equals(settings), fs.readFileSync(settingsFile, 'utf8'));
  const logs = fs.readdirSync(path.join(d.udd, 'logs'), { recursive: true }).filter((f) => /exthost\.log$/.test(f)).map((f) => fs.readFileSync(path.join(d.udd, 'logs', f), 'utf8')).join('\n');
  const bad = logs.split('\n').filter((x) => /\[error\]/.test(x) && /cursed|theme studio/i.test(x)); check('no errors in the log', !bad.length, bad.slice(0, 4));
} catch (e) { failed++; log('FAILED', e.stack); await Promise.race([shot('fail'), sleep(3000)]).catch(() => {}); } finally { d.kill(); log(failed ? `${failed} BAD` : 'all good', '- pictures:', path.join(d.sandbox, 'pictures')); process.exit(failed ? 1 : 0); } })();
