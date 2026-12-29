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
setTimeout(() => { log('TIME LIMIT'); d.kill(); process.exit(2); }, Number(process.env.LIMIT || 600) * 1000);

// ---------- Helpers for every part ----------
// The names as the packed add-on shows them, so a new name never breaks the robot
const parts = () => JSON.parse(fs.readFileSync(path.join(d.ext, fs.readdirSync(d.ext).find((x) => x.startsWith('cursed')), 'package.json'), 'utf8')).contributes;
const named = (id) => { const c = parts().commands.find((x) => x.command === `cursedArcade.${id}`); return `${c.category}: ${c.title}`; };
const companion = () => { const { views, viewsContainers } = parts(); const [place, list] = Object.entries(views).find(([, v]) => v.some((x) => x.id === 'cursedArcade.mascot')); return `${viewsContainers.activitybar.find((x) => x.id === place).title}: Focus on ${list.find((x) => x.id === 'cursedArcade.mascot').name} View`; };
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
  await d.command(named('themeStudio'));
  same('the command shows the same tab again', (await tabs()).filter((t) => /Theme Studio/.test(t)).length, 1);

  // Change a color: the preview has it at once, the real panels don't
  await d.command(companion()); const friend = await frame('mascot'); const board = await frame('dashboard');
  check('the companion and the dashboard are open', !!friend && !!board);
  await d.command(named('themeStudio'));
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
  await d.command(named('themeStudio')); const second = await frame('studio'); if (!check('Theme Studio opens again', !!second)) return lobby;
  same('and knows the color', (await second.inner(`return document.querySelector(${JSON.stringify(field(GOLD))})?.value`))?.toLowerCase(), GOLD.fresh);

  // All original colors back, but only after a clear yes
  await click(second, '[data-do="reset"]'); await sleep(800); await shot('t6-question');
  check('it asks first', /clicked/.test(await d.dialog('Cancel'))); await sleep(600);
  same('Cancel changes nothing', await second.inner(`return document.querySelector(${JSON.stringify(field(GOLD))})?.value.toLowerCase()`), GOLD.fresh);
  await click(second, '[data-do="reset"]'); await sleep(800); check('Reset all says yes', /clicked/.test(await d.dialog('Reset all')));
  await d.command(named('openLobby')); lobby = await frame('lobby'); await d.command(companion()); const last = await frame('mascot');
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

// ---------- Festival Focus Mode ----------
// Talks to the game in its tab. It has no debug handle here, so everything is read from the page and from the little counters below.
const VK = { a: ['KeyA', 65], s: ['KeyS', 83], k: ['KeyK', 75], l: ['KeyL', 76], f: ['KeyF', 70], Escape: ['Escape', 27] };
async function findGame(tries = 30) {
  const ask = async (f, body) => { for (const contextId of [...f.ctx].reverse()) { const r = await Promise.race([f.send('Runtime.evaluate', { contextId, expression: `document.querySelector('canvas.world')?(async()=>{${body}})():'__no'`, awaitPromise: true, returnByValue: true }), sleep(3000)]); if (r?.result?.exceptionDetails) return 'ERR ' + r.result.exceptionDetails.exception?.description; const v = r?.result?.result?.value; if (v !== '__no' && v !== undefined) return v; } return '__none'; };
  for (let i = 0; i < tries; i++, await sleep(300)) for (const t of await d.targets()) {
    if (t.type !== 'iframe' || !/vscode-webview/.test(t.url)) continue;
    let f = d.frames.get(t.id);
    if (!f) { f = new d.Tab(t.webSocketDebuggerUrl); await f.open; f.name = t.id; await f.send('Runtime.enable'); d.frames.set(t.id, f); await sleep(200); }
    if ((await ask(f, 'return 1')) !== 1) continue;
    const g = { id: t.id, run: (body) => ask(f, body) };
    g.key = async (k) => { const [code, windowsVirtualKeyCode] = VK[k]; for (const type of ['keyDown', 'keyUp']) await f.send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode }); };
    g.click = async (find) => { const at = await g.run(`const b=${find}; if(!b) return null; b.scrollIntoView({block:'nearest'}); const q=b.getBoundingClientRect(); return [q.x+q.width/2,q.y+q.height/2]`); if (!Array.isArray(at)) return false; for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await f.send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); await sleep(450); return true; };
    const button = (label) => `[...document.querySelectorAll('button')].find(b=>[...[...b.querySelectorAll('svg')].map(x=>x.getAttribute('aria-label')||''),b.textContent].some(x=>x.trim().toLowerCase()===${JSON.stringify(label.toLowerCase())}))`;
    g.has = (label) => g.run(`return !!${button(label)}`);
    g.press = async (label) => check(`the game has a button ${label}`, await g.click(button(label)));
    // sound: how many players of sound were ever made. time: the musical clock. ears: what listens to keys and the window
    g.facts = () => g.run("const a=window.__sound||[]; return {page:window.__page, sound:a.length, time:Math.max(0,...a.map(x=>x.currentTime)), ears:window.__ears, score:Number((document.querySelector('.hud-score')?.innerText||'').replace(/\\D/g,'')||[...document.querySelectorAll('.hud-score svg')].map(x=>x.getAttribute('aria-label')).join('').replace(/\\D/g,'')||0), playing:!!document.querySelector('.hud'), paused:!!document.querySelector('.pause')}");
    return g;
  }
  return null;
}
const COUNTERS = `{const A=window.AudioContext;window.__page=Math.random();window.__sound=[];window.AudioContext=class extends A{constructor(...x){super(...x);window.__sound.push(this)}};
window.__ears=0;for(const place of [window,document]){const add=place.addEventListener,off=place.removeEventListener,mine=['keydown','keyup','blur','focus','message','resize','visibilitychange'];place.addEventListener=function(t,...x){if(mine.includes(t))window.__ears++;return add.call(this,t,...x)};place.removeEventListener=function(t,...x){if(mine.includes(t))window.__ears--;return off.call(this,t,...x)}}}`;
const look = () => d.main.js("(()=>{const on=(p)=>{const e=document.querySelector('.part.'+p);return !!e&&e.offsetWidth>0&&e.offsetHeight>0&&getComputedStyle(e).visibility!=='hidden'};return {side:on('sidebar'),aux:on('auxiliarybar'),panel:on('panel'),groups:[...document.querySelectorAll('.editor-group-container')].map(e=>Math.round(e.getBoundingClientRect().width))}})()");
const alike = (a, b) => ['side', 'aux', 'panel'].every((x) => a[x] === b[x]) && a.groups.length === b.groups.length && a.groups.every((w, i) => Math.abs(w - b.groups[i]) <= 4);
const looks = (name, wanted) => until(async () => { const is = await look(); return alike(is, wanted) || is; }).then((is) => check(name, is === true, { is, wanted }));

async function focus(lobby) {
  const ON = named('focusOn'), OFF = named('focusOff'), PLAY = named('festival');
  const small = async (name) => { const is = await look(); check(name, !is.side && !is.aux && !is.panel && Math.max(...is.groups) > 1300, is); };
  // Two groups that are not equally wide, and all three bars open. The game goes in the left one
  await d.key('p', 'KeyP', 80, 2); await sleep(600); await d.main.send('Input.insertText', { text: 'game.js' }); await sleep(900); await d.key('Enter', 'Enter', 13); await sleep(900);
  await d.command('View: Split Editor Right'); for (let i = 0; i < 3; i++) await d.command('View: Increase Current View Size');
  await d.command(companion()); await d.command('View: Focus into Secondary Side Bar'); await d.command('View: Focus into Panel'); await d.command('View: Focus First Editor Group');
  await d.command(PLAY); let g = await findGame(); if (!check('the game opens in a tab', !!g)) return lobby;
  await sleep(1500); const before = await look(); log('the window:', before); await shot('f1-before');
  check('the test starts with all bars and two uneven groups', before.side && before.aux && before.panel && before.groups.length === 2 && Math.abs(before.groups[0] - before.groups[1]) > 40, before);
  for (let i = 0; i < 8 && !(await g.run("return !!document.querySelector('.sheet.front .boxes')")); i++) { await g.key('f'); await sleep(900); }

  // The button in the menu
  await g.press('Focus Mode'); await sleep(2500); await small('the button in the menu clears the window'); await shot('f2-menu');
  await g.press('Leave Focus Mode'); await looks('and brings everything back', before);

  // In the middle of a song
  await g.press('Play'); await g.press('Song Select'); await sleep(300); check('a song starts', await g.click("document.querySelector('.play-song')"));
  for (let i = 0; i < 60 && !(await g.facts()).playing; i++) await sleep(250);
  // The keys of the practice game, see the bottom of this file
  const play = async (ms) => { const end = Date.now() + ms; while (Date.now() < end) { for (const k of ['a', 's', 'k', 'l']) await g.key(k); await sleep(60); } };
  await play(9000); const first = await g.facts(); log('in the song:', first); check('it plays and there are points', first.playing && !first.paused && first.score > 0, first);
  await d.command(ON); await sleep(2500); await small('Focus Mode in the middle of a song'); const held = await g.facts(); await shot('f3-song');
  check('the game waits, because the keyboard was somewhere else', held.paused, held);
  await sleep(1500); const still = await g.facts();
  check('it does not go on by itself', still.paused && Math.abs(still.time - held.time) < 0.05, [held.time, still.time]);
  await g.press('Resume'); await sleep(3500); const going = await g.facts();
  check('Resume goes on at the same place', !going.paused && going.time > still.time + 1 && going.time < still.time + 8, [still.time, going.time]);
  check('the points are still there', going.score >= first.score, [first.score, going.score]);
  same('same page, same sound, same listeners', [going.page, going.sound, going.ears], [first.page, first.sound, first.ears]);

  // Ten times in and out, with the button of the pause screen
  await g.key('Escape'); await sleep(500); await g.press('Leave Focus Mode'); await looks('out again from the pause screen', before);
  for (let i = 1; i <= 10; i++) { await d.command(ON); await sleep(1800); const is = await look(); if (is.side || is.aux || is.panel) check(`time ${i}: in`, false, is); await d.command(OFF); await sleep(700); }
  await looks('ten times in and out: the window is the same', before);
  const ten = await g.facts(); same('and so is the game', [ten.page, ten.sound, ten.ears, ten.paused], [first.page, first.sound, held.ears, true]);
  same('there is one tab with the game', (await tabs()).filter((t) => /Smidge Festival/.test(t)).length, 1);

  // Going to another tab still stops the music
  await g.press('Resume'); await sleep(3500); await d.command('View: Open Next Editor'); await sleep(800); await d.command(PLAY); await sleep(800); check('another tab still means pause', (await g.facts()).paused);

  // Only what was open comes back
  await d.command('View: Hide Panel'); await d.command('View: Hide Secondary Side Bar'); await sleep(500); const less = await look(); await d.command(PLAY);
  await d.command(ON); await sleep(2500); await d.command(OFF); await looks('bars that were closed stay closed', less);

  // Closing the tab in Focus Mode. Ctrl+F4 closes only the tab in front, and typed words could find "Close All Editors"
  await d.command(ON); await sleep(2500); await small('in once more'); await d.key('F4', 'F4', 115, 2); await sleep(1500); const after = await look();
  check('closing the game brings the window back', after.side && !after.aux && !after.panel && after.groups.length === less.groups.length, { after, less }); await shot('f4-closed');
  await d.command(PLAY); g = await findGame(); await sleep(1500); const fresh = await g?.facts();
  check('a new game opens normally', fresh && fresh.page !== first.page && (await look()).side, fresh);
  await d.key('F4', 'F4', 115, 2); await sleep(500);
  await d.command(named('openLobby')); return frame('lobby');
}

const PARTS = { theme, name, focus };

(async () => { try {
  // A game with some Smidgets, so we can see that nothing happens to it
  const e = fs.readdirSync(d.ext).find((x) => x.startsWith('cursed')); const ff = path.join(d.ext, e, 'src', 'festival.js');
  fs.writeFileSync(ff, fs.readFileSync(ff, 'utf8').replace('this.panel = null;', "this.panel = null; if (!context.globalState.get(PLACE)) context.globalState.update(PLACE, { settings: { keys: ['KeyA','KeyS','KeyK','KeyL'] }, bests: { hard: { score: 1200 } }, purse: { earned: 1500, bought: { wings: 700 }, daily: { day: '', streak: 0, best: 0 } } });")
    .replace('window.__FESTIVAL_DATA__ = ', () => `${COUNTERS}\nwindow.__FESTIVAL_DATA__ = `)); // only in this throwaway copy: counts players of sound and listeners
  const settings = fs.readFileSync(settingsFile);
  const wanted = process.argv.slice(2).filter((x) => Object.hasOwn(PARTS, x));
  let lobby = await open();
  for (const name of wanted.length ? wanted : Object.keys(PARTS)) { log(`--- ${name}`); lobby = (await PARTS[name](lobby)) ?? lobby; }
  await close();
  check('settings.json is the same, letter by letter', fs.readFileSync(settingsFile).equals(settings), fs.readFileSync(settingsFile, 'utf8'));
  const logs = fs.readdirSync(path.join(d.udd, 'logs'), { recursive: true }).filter((f) => /exthost\.log$/.test(f)).map((f) => fs.readFileSync(path.join(d.udd, 'logs', f), 'utf8')).join('\n');
  const bad = logs.split('\n').filter((x) => /\[error\]/.test(x) && /cursed|theme studio/i.test(x)); check('no errors in the log', !bad.length, bad.slice(0, 4));
} catch (e) { failed++; log('FAILED', e.stack); await Promise.race([shot('fail'), sleep(3000)]).catch(() => {}); } finally { d.kill(); log(failed ? `${failed} BAD` : 'all good', '- pictures:', path.join(d.sandbox, 'pictures')); process.exit(failed ? 1 : 0); } })();
