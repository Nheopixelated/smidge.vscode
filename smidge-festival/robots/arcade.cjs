// The parts of smidge.vscode around the game, in a separate, throwaway VS Code. It opens a window, so don't touch the mouse.
//   tools\build.ps1                                                                      packs the add-on first
//   powershell -ExecutionPolicy Bypass -File robots\vscode.ps1 arcade.cjs                 all parts
//   powershell -ExecutionPolicy Bypass -File robots\vscode.ps1 arcade.cjs theme           only one
// A new part is one more function in PARTS. Each part starts with VS Code open and leaves it open.
const d = require('./vscode-driver.cjs'); const fs = require('fs'); const path = require('path'); const { sleep, shot, frame } = d;
const log = (...a) => fs.writeSync(1, a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n');
let failed = 0;
const check = (name, ok, more = '') => { if (!ok) failed++; log(ok ? 'ok  ' : 'BAD ', name, ok ? '' : more, `[${Math.round(process.uptime())} s]`); return !!ok; }; // the seconds show where it waits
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
// A page that is hidden may never answer. Then asking again only costs time
async function until(question, tries = 30) { let answer; for (let i = 0; i < tries; i++) { answer = await Promise.race([question(), sleep(8000).then(() => 'no answer')]); if (answer === true || answer === 'no answer') return answer; await sleep(200); } return answer; }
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
  const P = require('../../src/palette'), W = require('../../src/workbench');
  const GOLD = { id: 'dashboard.gold', name: '--gold', old: '#ffd166', fresh: '#7fffd4' };
  const PAPER = { id: 'companion.paper', name: '--paper', old: '#fff0d2', fresh: '#c8f0ff' };
  const BAR = 'statusBar.background', SETTING = 'workbench.colorCustomizations', MINT = '#1f7a5c', PLUM = '#7a1f5c';
  const bytes = () => fs.readFileSync(settingsFile, 'utf8');
  const read = (text) => JSON.parse(text.replace(/^\s*\/\/.*$/gm, '')); // the only comments in there are whole lines
  const projectFile = path.join(d.proj, '.vscode', 'settings.json');
  const inProject = () => { try { return read(fs.readFileSync(projectFile, 'utf8')); } catch { return {}; } };
  const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
  // What the real window looks like, not what a page says about it
  const bar = () => d.main.js("getComputedStyle(document.querySelector('.part.statusbar')).backgroundColor");
  const barIs = (wanted) => until(async () => { const is = await bar(); return is === wanted || is; });

  // Several parts of the page can hold the same kind of thing, so take the first one you can really see
  const find = (page, sign, tries = 15) => until(() => page.inner(`document.querySelectorAll('[data-robot]').forEach(x=>x.removeAttribute('data-robot'));const b=[...document.querySelectorAll(${JSON.stringify(sign)})].find(x=>x.checkVisibility());b?.setAttribute('data-robot','1');return !!b`), tries); // not in a folded part, and not in another tab
  const press = async (page, sign) => { if ((await find(page, sign)) !== true) return check(`you can see a ${sign}`, false); return click(page, '[data-robot]'); };
  const fill = async (page, sign, text) => { if ((await find(page, sign)) !== true) return check(`you can see a ${sign}`, false); return type(page, '[data-robot]', text); };
  const row = (id) => `li[data-id="${id}"]`;
  // Opens the box of one color, the way a person does: the tab, the panel, the group, the row
  async function pick(page, tab, id) {
    await press(page, `[data-tab="${tab}"]`);
    if (tab === 'panels') await press(page, `[data-choice="${id.split('.')[0]}"]`);
    const { group } = [...P.TOKENS, ...W.COLORS].find((x) => x.id === id), button = `${row(id)} button.pick`;
    if ((await find(page, button, 5)) !== true) await press(page, `details[data-group="${group}"] summary`);
    if ((await find(page, button)) === true && (await page.inner("return document.querySelector('[data-robot]').getAttribute('aria-expanded')")) !== 'true') await click(page, '[data-robot]');
  }
  const write = async (page, tab, id, text) => { await pick(page, tab, id); await fill(page, '.editor .hex', text); };
  const value = async (page, tab, id) => { await pick(page, tab, id); return (await find(page, '.editor .hex')) === true ? (await page.inner("return document.querySelector('[data-robot]').value"))?.toLowerCase() : 'no field'; };
  // Presses something, waits for the question of VS Code and answers it
  const answer = async (page, sign, label, name, what = sign) => { await press(page, sign); await until(() => d.main.js("!!document.querySelector('.monaco-dialog-box')")); await sleep(300); await shot(name); const said = await d.dialog(label); check(`${what}: there is a question with ${label}`, /clicked/.test(said), said); await sleep(700); return said; };
  const asked = (page, what, label, name) => answer(page, `[data-do="${what}"]`, label, name, what);
  const unfold = async (page, title) => { await page.inner(`document.querySelectorAll('[data-robot]').forEach(x=>x.removeAttribute('data-robot'));[...document.querySelectorAll('details:not([open]) > summary')].find(x=>x.textContent===${JSON.stringify(title)})?.setAttribute('data-robot','1')`); await click(page, '[data-robot]'); };
  // Only spaces may be different after going back. Then the old file is put there again, for the check at the very end
  const tidy = (name) => { same(name, read(bytes()), read(original)); if (bytes() !== original) { log('note: only spaces or line breaks in settings.json are different'); fs.writeFileSync(settingsFile, original); } };

  // A whole theme: the panels, Smidge and VS Code itself. First from the dashboard, then one of your own from Theme Studio
  async function wholeTheme(lobby) {
    const T = require('../../src/themes'), gone = 'the question went away';
    const status = (id) => { const { path: file } = parts().themes.find((t) => t.id === id); return JSON.parse(fs.readFileSync(path.join(d.ext, fs.readdirSync(d.ext).find((x) => x.startsWith('cursed')), file), 'utf8')).colors[BAR]; };
    const goldOf = (id) => P.resolve(T.theme(id).panels)[GOLD.id];
    const [FOREST, EMBER] = ['smidge-forest', 'smidge-ember'], card = `[data-act='useTheme "${FOREST}"']`;
    await d.command(named('openLobby')); await click(lobby, '#tab-themes'); await sleep(500);
    same('the nine themes are on the dashboard', await lobby.inner("return document.querySelectorAll('[data-act^=useTheme][data-act*=smidge-]').length"), 9);
    const said = await answer(lobby, card, 'Cancel', 't19-use', 'use Forest');
    check('it says what changes', said.includes('Forest') && said.includes('workbench.colorTheme'), said || gone); check('Cancel changes nothing', bytes() === original); same('nor the panels', await color(lobby, GOLD.name), GOLD.old);
    await answer(lobby, card, 'Use it everywhere', 't20-use', 'use Forest again');
    same('the real window wears Forest', await barIs(rgb(status(FOREST))), true); same('and so does the Lobby', await wears(lobby, GOLD.name, goldOf(FOREST)), true); await shot('t21-forest');
    same('only the theme is new in the settings', read(bytes()), { ...read(original), 'workbench.colorTheme': FOREST }); const forest = bytes();

    await close(); lobby = await open(true); if (!lobby) return null;
    same('after a restart the window still wears it', await barIs(rgb(status(FOREST))), true); same('and the Lobby', await wears(lobby, GOLD.name, goldOf(FOREST)), true); check('and nothing was written meanwhile', bytes() === forest);
    await click(lobby, '#tab-themes'); await sleep(500);
    same('the card says that it is in use', await lobby.inner(`return document.querySelector(${JSON.stringify(card)}).innerText.includes('In use')`), true);
    await answer(lobby, "[data-act^='themeBack']", 'Go back', 't22-back', 'back');
    same('the window is back', await barIs(plainBar), true); same('the Lobby too', await wears(lobby, GOLD.name, GOLD.old), true); tidy('and all settings');

    // One of your own: look at Ember, keep it under a name, use it, go back, delete it
    await d.command(named('themeStudio')); const page = await frame('studio'); if (!check('Theme Studio opens for the themes', !!page)) return lobby;
    await sleep(800); await press(page, '[data-tab="themes"]'); await press(page, `[data-theme="${EMBER}"]`); await sleep(500); await shot('t23-try');
    check('looking at a theme changes nothing', bytes() === original); same('not even in the window', await bar(), plainBar);
    const mine = '[data-theme^="own-"]'; await press(page, '[data-do="copyOwn"]'); await press(page, mine); await sleep(300);
    await press(page, '[data-do="renameOwn"]'); await fill(page, '.naming input', 'Robot theme'); await press(page, '.naming [data-do="name"]');
    same('it is in the list of your themes', await until(() => page.inner(`return !!document.querySelector('${mine}')?.innerText.includes('Robot theme')`)), true);
    await press(page, mine); await sleep(400); const own = await asked(page, 'use', 'Use it everywhere', 't24-own'); check('the question knows its name', own.includes('Robot theme'), own);
    same('the window wears it', await barIs(rgb(status(EMBER))), true); await shot('t25-own');
    await asked(page, 'back', 'Go back', 't26-back'); same('and is back again', await barIs(plainBar), true); tidy('with all settings');
    await press(page, mine); await sleep(400); await asked(page, 'removeOwn', 'Delete it', 't27-delete'); same('it is gone from the list', await until(() => page.inner(`return !document.querySelector('${mine}')`)), true);
    return lobby;
  }

  const original = bytes(), plainBar = await bar();
  // The section on the dashboard: one click, at once, and nothing in the settings
  const forest = P.resolve(P.PRESETS.find((p) => p.id === 'forest').colors)[GOLD.id];
  await click(lobby, '#tab-themes'); await sleep(500);
  await shot('t1-section'); await unfold(lobby, 'Only panel colors');
  check('all ready palettes are there', (await lobby.inner("return document.querySelectorAll('[data-act^=\"wearPalette\"]').length")) >= P.PRESETS.length);
  await press(lobby, `[data-act='wearPalette "forest"']`); same('one click wears the forest', await wears(lobby, GOLD.name, forest), true); await shot('t2-forest');
  await press(lobby, `[data-act='wearPalette "original"']`); same('and the original again', await wears(lobby, GOLD.name, GOLD.old), true);
  check('that did not touch settings.json', bytes() === original);

  await press(lobby, '[data-act^="themeStudio"]');
  const studio = await frame('studio'); if (!check('Theme Studio opens', !!studio)) return lobby;
  await sleep(800); await shot('t3-studio');
  await d.command(named('themeStudio'));
  same('the command shows the same tab again', (await tabs()).filter((t) => /Theme Studio/.test(t)).length, 1);

  // Our own panels: the preview has a color at once, the real panels only after Save
  await d.command(companion()); const friend = await frame('mascot'); const board = await frame('dashboard');
  check('the companion and the dashboard are open', !!friend && !!board);
  await d.command(named('themeStudio'));
  await write(studio, 'panels', PAPER.id, PAPER.fresh); await write(studio, 'panels', GOLD.id, GOLD.fresh.toUpperCase());
  same('the dashboard waits for Save', await color(board, GOLD.name), GOLD.old);
  await fill(studio, '.editor .hex', 'url(x)');
  same('something that is no color is refused', await studio.inner("return document.querySelector('[data-robot]').getAttribute('aria-invalid')"), 'true'); await shot('t4-wrong');
  await fill(studio, '.editor .hex', GOLD.fresh);
  await press(studio, '[data-do="save"]'); await sleep(500); await shot('t5-saved');
  same('the dashboard wears it', await wears(board, GOLD.name, GOLD.fresh), true);
  same('the companion wears its own', await wears(friend, PAPER.name, PAPER.fresh), true);
  check('saving did not touch settings.json', bytes() === original);

  // VS Code itself: trying is free
  await write(studio, 'vscode', BAR, MINT); await sleep(600); await shot('t6-try');
  same('there is a picture of VS Code', await find(studio, '.board.code'), true);
  check('trying a color leaves settings.json alone', bytes() === original); same('and the real window', await bar(), plainBar);
  const question = await asked(studio, 'apply', 'Cancel', 't7-question');
  check('the question says what happens', question.includes('VS Code') && question.includes(SETTING) && /for all projects/.test(question), question);
  check('Cancel changes nothing', bytes() === original);
  await asked(studio, 'apply', 'Apply', 't8-question');
  same('the real window wears it', await barIs(rgb(MINT)), true); await shot('t9-applied');
  const applied = bytes(), { [SETTING]: ours, ...others } = read(applied);
  same('only one setting is new', others, read(original)); check('your note is still in the file', applied.includes('// my own note'));
  const [block, ...tooMany] = Object.keys(ours ?? {});
  check('it is only for the theme of now', /^\[[^\][*]+\]$/.test(block) && !tooMany.length && ours[block][BAR] === MINT, ours);

  // Start VS Code again with the same data
  await close();
  const saved = kept();
  same('our own colors are kept, and nothing else', saved.palette, { [GOLD.id]: GOLD.fresh, [PAPER.id]: PAPER.fresh });
  same('and what you chose for VS Code, without the shades', saved.vscodeChoices, { [block.slice(1, -1)]: { [BAR]: MINT } });
  const game = saved.festival; check('the game has something to lose', game?.purse?.earned === 1500, game);
  lobby = await open(true); if (!lobby) return null;
  same('the Lobby still wears it', await wears(lobby, GOLD.name, GOLD.fresh), true); same('so does the window', await barIs(rgb(MINT)), true);
  check('starting changed nothing in settings.json', bytes() === applied);
  await d.command(named('themeStudio')); const second = await frame('studio'); if (!check('Theme Studio opens again', !!second)) return lobby;
  await sleep(800); same('it knows our color', await value(second, 'panels', GOLD.id), GOLD.fresh); same('and the one of VS Code', await value(second, 'vscode', BAR), MINT);

  // Only for this project
  await press(second, '[data-scope="project"]'); await write(second, 'vscode', BAR, PLUM);
  const git = await asked(second, 'apply', 'Apply', 't10-project'); check('it names the file of the project, and Git', /\.vscode\/settings\.json/.test(git) && /Git/.test(git), git);
  same('the project wins', await barIs(rgb(PLUM)), true); same('it is in the file of the project', inProject()[SETTING]?.[block]?.[BAR], PLUM); check('and your own settings did not change', bytes() === applied);
  await press(second, '[data-scope="project"]'); await asked(second, 'restore', 'Put them back', 't11-project-back');
  same('the color for all projects is back', await barIs(rgb(MINT)), true); same('the project has no colors any more', inProject()[SETTING], undefined);

  // A light theme. The colors belong to the dark one
  const light = parts().themes.find((t) => t.uiTheme === 'vs')?.id ?? 'Light Modern';
  fs.writeFileSync(settingsFile, applied.replace('{', `{ "workbench.colorTheme": ${JSON.stringify(light)},`));
  same('VS Code is light now', await until(() => d.main.js("document.querySelector('.monaco-workbench').classList.contains('vs')")), true); await sleep(800);
  check('our dark color stays out of it', (await bar()) !== rgb(MINT)); await shot('t12-light');
  await d.command(companion()); await sleep(600); await shot('t13-light-panels'); await d.command(named('themeStudio'));
  check('Theme Studio does not show the color of the other theme', (await press(second, '[data-scope="user"]')) && (await value(second, 'vscode', BAR)) !== MINT);
  fs.writeFileSync(settingsFile, applied); same('back in the dark', await barIs(rgb(MINT)), true);

  // Everything back
  await press(second, '[data-tab="vscode"]'); await press(second, '[data-scope="user"]');
  await asked(second, 'restore', 'Cancel', 't14-back'); check('Cancel keeps the colors', bytes() === applied);
  await asked(second, 'restore', 'Put them back', 't15-back');
  same('the window is as it was', await barIs(plainBar), true); tidy('all settings are as they were');
  await press(second, '[data-tab="files"]');
  await asked(second, 'reset', 'Cancel', 't16-reset');
  const side = await frame('dashboard'); same('Cancel keeps the panels', side && await wears(side, GOLD.name, GOLD.fresh), true); // the Lobby is hidden behind this tab
  await asked(second, 'reset', 'Reset', 't17-reset');
  await d.command(named('openLobby')); lobby = await frame('lobby'); await d.command(companion()); const last = await frame('mascot');
  same('the Lobby has its old color', lobby && await wears(lobby, GOLD.name, GOLD.old), true);
  same('so has the companion', last && await wears(last, PAPER.name, PAPER.old), true); await shot('t18-original');
  lobby = await wholeTheme(lobby); if (!lobby) return null;
  await close();
  const end = kept();
  same('no color is left', [end.palette ?? {}, end.smidgeLook ?? {}, end.vscodeChoices ?? {}, end.vscodeColors ?? {}, end.themeBefore ?? {}, end.ownThemes ?? []], [{}, {}, {}, {}, {}, []]);
  same('the game is untouched', end.festival, game);
  fs.rmSync(path.dirname(projectFile), { recursive: true, force: true }); // only in the practice project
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
  const small = async (name) => { const is = await look(), wide = await d.main.js('innerWidth'); check(name, !is.side && !is.aux && !is.panel && Math.max(...is.groups) > wide - 60, { ...is, wide }); }; // only the narrow row of icons may be left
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

// ---------- Agent Hub ----------
// With a pretend Codex from test/fakes, so no real AI tool is ever started. It writes down every start
const starts = path.join(d.sandbox, 'starts.txt'), pids = path.join(d.sandbox, 'pids.txt');
function pretendCodex() {
  const bin = path.join(d.sandbox, 'bin'), home = path.join(bin, 'node_modules', '@openai', 'codex', 'bin'); fs.mkdirSync(home, { recursive: true });
  fs.writeFileSync(path.join(home, 'codex.js'), "process.env.FAKE_AGENT = 'codex';\n" + fs.readFileSync(path.join(__dirname, '../../test/fakes/agent.js'), 'utf8'));
  fs.writeFileSync(path.join(bin, 'codex.cmd'), '@ECHO off\r\nIF EXIST "%dp0%\\node.exe" (\r\n  SET "_prog=%dp0%\\node.exe"\r\n) ELSE (\r\n  SET "_prog=node"\r\n)\r\nendLocal & "%_prog%"  "%dp0%\\node_modules\\@openai\\codex\\bin\\codex.js" %*\r\n');
  const key = Object.keys(d.env).find((x) => /^path$/i.test(x)); d.env[key] = bin + ';' + d.env[key];
  Object.assign(d.env, { FAKE_LOG: starts, FAKE_PIDS: pids });
}
async function hub(lobby) {
  const read = (file) => { try { return fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } };
  const asked = () => read(starts).map((x) => JSON.parse(x)).filter((x) => x.mode !== 'version');
  const alive = (pid) => { try { process.kill(Number(pid), 0); return true; } catch { return false; } };
  const words = (page) => page.inner("return document.getElementById('app').innerText");
  const says = (page, sign, tries) => until(async () => { const is = await words(page); return sign.test(is) || is.slice(-600); }, tries);
  const press = async (page, label) => { await page.inner(`document.querySelectorAll('[data-robot]').forEach(x=>x.removeAttribute('data-robot'));[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&b.textContent.trim()===${JSON.stringify(label)})?.setAttribute('data-robot','1')`); return click(page, '[data-robot]'); };
  const ask = async (page, text) => { await type(page, 'textarea', text); await press(page, 'Send'); };

  await lobby.inner("[...document.querySelectorAll('button')].find(x=>x.textContent==='Agent Hub')?.scrollIntoView({block:'center'})"); await shot('h1-card');
  same('the dashboard has a button for the Agent Hub', await lobby.inner("const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='Agent Hub'); if(!b) return 'missing'; setTimeout(()=>b.click(),50); return 'ok'"), 'ok');
  const page = await frame('hub'); if (!check('the Agent Hub opens', !!page)) return lobby;
  // Only ever the pretend tool. Without it the hub shows a real one, and then this part must stop before it presses anything
  await page.inner("[...document.querySelectorAll('.side li button')].find(b=>/OpenAI/.test(b.textContent))?.click()"); await sleep(1500); await shot('h2-hub');
  const shown = await words(page); if (!check('it found the pretend Codex (Node has to be in the PATH)', shown.includes(path.join(d.sandbox, 'bin')), shown.slice(0, 900))) return lobby;
  same('opening it starts no program', read(starts), []);

  await press(page, 'New chat'); await sleep(700); await shot('h3-question'); const question = await d.dialog('Cancel');
  check('it asks first, with the program and the folder', /clicked/.test(question) && /codex\.js/.test(question) && /my-first-game/.test(question) && /read-only/.test(question), question);
  await sleep(1200); same('Cancel starts nothing', read(starts), []);
  await press(page, 'New chat'); await sleep(700); check('Start says yes', /clicked/.test(await d.dialog('Start'))); same('the chat opens', await says(page, /Quick chat: text only/), true);
  same('the yes alone asks no question', asked(), []);

  await ask(page, 'What does this project do?'); same('the answer arrives', await says(page, /Done/), true); await shot('h4-answer');
  const [first] = asked(); check('it ran in the project, read-only', asked().length === 1 && path.basename(first.folder) === 'my-first-game' && first.args.join(' ').includes('--sandbox read-only'), first);
  await ask(page, 'fake:silent please'); same('it works on the next one', await says(page, /Working/), true); await sleep(1500); await press(page, 'Stop'); same('Stop stops it', await says(page, /You stopped this answer/), true);
  same('no pretend tool is left', await until(async () => { const left = read(pids).filter(alive); return !left.length || left; }), true);
  await ask(page, 'fake:nasty text'); await sleep(2500); await shot('h5-nasty');
  same('nasty text stays text', await page.inner("return [document.title, document.querySelectorAll('.log img, .log script, .log a').length]"), ['Agent Hub', 0]);

  // The real terminal is another way of working, so it asks again
  await page.inner("[...document.querySelectorAll('.side li button')].find(b=>/OpenAI/.test(b.textContent))?.click()"); await sleep(400); const before = asked().length;
  await press(page, 'Open in the terminal'); await sleep(700); const again = await d.dialog('Start'); check('the terminal asks for itself', /clicked/.test(again) && /Real terminal/.test(again), again);
  same('it starts in the terminal', await until(() => asked().length === before + 1, 40), true); await sleep(800); await shot('h6-terminal');
  await d.command(named('openLobby')); return frame('lobby');
}

const PARTS = { theme, name, focus, hub };

(async () => { try {
  // A game with some Smidgets, so we can see that nothing happens to it
  const e = fs.readdirSync(d.ext).find((x) => x.startsWith('cursed')); const ff = path.join(d.ext, e, 'src', 'festival.js');
  fs.writeFileSync(ff, fs.readFileSync(ff, 'utf8').replace('this.panel = null;', "this.panel = null; if (!context.globalState.get(PLACE)) context.globalState.update(PLACE, { settings: { keys: ['KeyA','KeyS','KeyK','KeyL'] }, bests: { hard: { score: 1200 } }, purse: { earned: 1500, bought: { wings: 700 }, daily: { day: '', streak: 0, best: 0 } } });")
    .replace('window.__FESTIVAL_DATA__ = ', () => `${COUNTERS}\nwindow.__FESTIVAL_DATA__ = `)); // only in this throwaway copy: counts players of sound and listeners
  const settings = fs.readFileSync(settingsFile);
  const wanted = process.argv.slice(2).filter((x) => Object.hasOwn(PARTS, x));
  pretendCodex();
  let lobby = await open();
  for (const name of wanted.length ? wanted : Object.keys(PARTS)) { log(`--- ${name}`); lobby = (await PARTS[name](lobby)) ?? lobby; }
  await close();
  check('settings.json is the same, letter by letter', fs.readFileSync(settingsFile).equals(settings), fs.readFileSync(settingsFile, 'utf8'));
  const logs = fs.readdirSync(path.join(d.udd, 'logs'), { recursive: true }).filter((f) => /exthost\.log$/.test(f)).map((f) => fs.readFileSync(path.join(d.udd, 'logs', f), 'utf8')).join('\n');
  const bad = logs.split('\n').filter((x) => /\[error\]/.test(x) && /cursed|theme studio/i.test(x)); check('no errors in the log', !bad.length, bad.slice(0, 4));
} catch (e) { failed++; log('FAILED', e.stack); await Promise.race([shot('fail'), sleep(3000)]).catch(() => {}); } finally { d.kill(); log(failed ? `${failed} BAD` : 'all good', '- pictures:', path.join(d.sandbox, 'pictures')); process.exit(failed ? 1 : 0); } })();
