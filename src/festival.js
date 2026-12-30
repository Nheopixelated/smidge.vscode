// Smidge Festival: opens the rhythm game in a tab. The game itself is already built and
// packed in media/festival (its source code lives in the smidge-festival folder).
const vscode = require('vscode');
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const shop = require('./shop');
const { findNewer } = require('./newer');
const { Focus } = require('./focus');

const PLACE = 'festival';
const NAMES = {
  Space: 'Space', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Semicolon: ';', Comma: ',', Period: '.', Slash: '/', Quote: "'",
  Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', ShiftLeft: 'L Shift', ShiftRight: 'R Shift'
};
const keyName = (code) => NAMES[code] || String(code).replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ').slice(0, 12);
const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const LEVELS = ['easy', 'normal', 'hard', 'expert'];

// Two VS Code windows can each have the game open. Keep the higher score from both,
// so one window can't erase a record set in the other.
function mergeBests(old, fresh) {
  const score = (bests, level) => (isObject(bests?.[level]) && Number.isFinite(bests[level].score) ? bests[level].score : -1);
  const out = {};
  for (const level of LEVELS) {
    const winner = score(fresh, level) >= score(old, level) ? fresh : old;
    if (score(winner, level) >= 0) out[level] = winner[level];
  }
  return out;
}

// Best results of the songs you picked: song id -> difficulty -> numbers.
// Each number is the best ever, so the two sides are merged number by number.
// The same checks run on what is already stored, so nothing broken can stay or get in.
const MAX_SONGS = 200;
const MAX_SAVE = 120000; // letters in one save. 88 results on all four difficulties need at most 40,000
const goodId = (id) => /^[a-z0-9][a-z0-9-]{0,39}$/i.test(id) && !(id in {});
const goodNumber = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const goodResult = (r) => isObject(r) && goodNumber(r.score) && goodNumber(r.combo) && goodNumber(r.accuracy) && r.accuracy <= 1;

function mergeSongBests(...sides) {
  const out = {};
  for (const side of sides) {
    if (!isObject(side)) continue; // older versions of the game send no song results
    for (const [id, levels] of Object.entries(side)) {
      if (!goodId(id) || !isObject(levels)) continue;
      if (!Object.hasOwn(out, id) && Object.keys(out).length >= MAX_SONGS) continue;
      for (const level of LEVELS) {
        const fresh = levels[level];
        if (!goodResult(fresh)) continue;
        const old = out[id]?.[level] ?? { score: 0, accuracy: 0, combo: 0, full: false };
        out[id] = {
          ...out[id],
          [level]: {
            score: Math.max(old.score, fresh.score), accuracy: Math.max(old.accuracy, fresh.accuracy),
            combo: Math.max(old.combo, fresh.combo), full: old.full || fresh.full === true
          }
        };
      }
    }
  }
  return out;
}

// Smidge Coins, bought shop items and the daily song streak. The same rules as smidge-festival/src/game/coins.ts.
// A save only says what is new (gain), so two windows can't lose coins or count them twice.
const MAX_COINS = 1e9;
const whole = (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= MAX_COINS;
const two = (n) => String(n).padStart(2, '0');
const dayOf = (date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
function dayNumber(day) {
  const [, y, m, d] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day) ?? [];
  const n = y ? Date.UTC(+y, +m - 1, +d) / 864e5 : NaN;
  return Number.isInteger(n) && new Date(n * 864e5).toISOString().startsWith(day) ? n : NaN;
}
function cleanBought(raw) {
  if (!isObject(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([id, paid]) => /^[a-z][a-z0-9-]{0,29}$/.test(id) && !(id in {}) && whole(paid)).slice(0, 200));
}
const balance = ({ earned, bought }) => Math.max(0, earned - Object.values(bought).reduce((sum, paid) => sum + paid, 0));
// Why this can't be bought now, or null when it can
function refusal(purse, buy, now) {
  const { id, day } = isObject(buy) ? buy : {};
  if (typeof id !== 'string' || !Object.hasOwn(shop.PRICES, id) || !shop.PRICES[id]) return 'unknown';
  if (Object.hasOwn(purse.bought, id)) return 'owned';
  if (typeof day !== 'number' || day > shop.shopDay(now)) return 'clock';
  if (!shop.dayCounts(day, now) || !shop.forSale(id, day)) return 'day';
  return balance(purse) < shop.PRICES[id] ? 'coins' : null;
}
// The price always comes from src/shop.js, never from the message.
function addToPurse(stored, gain, now = Date.now()) {
  const old = isObject(stored) ? stored : {};
  const was = isObject(old.daily) ? old.daily : {};
  const best = whole(was.best) ? was.best : 0;
  // A day in the future comes from a wrong clock, and would block the daily song until then
  const good = dayNumber(was.day) <= dayNumber(dayOf()) + 1 && whole(was.streak) && was.streak > 0;
  let daily = good ? { day: was.day, streak: was.streak, best: Math.max(best, was.streak) } : { day: '', streak: 0, best };
  const last = dayNumber(daily.day), next = dayNumber(gain?.day);
  if (!Number.isNaN(next) && !(last >= next)) {
    const streak = last === next - 1 ? daily.streak + 1 : 1;
    daily = { day: gain.day, streak, best: Math.max(daily.best, streak) };
  }
  const purse = { earned: Math.min(MAX_COINS, (whole(old.earned) ? old.earned : 0) + (whole(gain?.coins) ? gain.coins : 0)), bought: cleanBought(old.bought), daily };
  const refused = gain?.buy ? refusal(purse, gain.buy, now) : null;
  if (gain?.buy && !refused) purse.bought[gain.buy.id] = shop.PRICES[gain.buy.id];
  return { purse, refused };
}
// A save file from another computer: the best of both, so loading it twice changes nothing and nothing gets lost.
function mergePurses(own, other) {
  const [a, b] = [own, other].map((x) => addToPurse(x).purse), last = (d) => dayNumber(d.day) || 0;
  const later = last(b.daily) - last(a.daily) || b.daily.streak - a.daily.streak;
  return {
    earned: Math.max(a.earned, b.earned), bought: { ...a.bought, ...b.bought, ...a.bought },
    daily: { ...(later > 0 ? b.daily : a.daily), best: Math.max(a.daily.best, b.daily.best) }
  };
}
// The same file as in smidge-festival/src/game/backup.ts. null when it is some other file
const MAX_FILE = 200000;
const FILE_TYPE = { 'Smidge Festival save': ['json'] };
function readSave(text) {
  if (text.length > MAX_FILE) return null;
  try {
    const x = JSON.parse(text.replace(/^\uFEFF/, ''));
    return isObject(x) && typeof x.smidgeFestival === 'number' ? x : null;
  } catch { return null; }
}
// Something that was not sold must not stay on Smidge
function takeOff(settings, id) {
  if (!isObject(settings?.outfit)) return settings;
  const outfit = Object.fromEntries(Object.entries(settings.outfit).map(([slot, worn]) => [slot, worn === id ? (slot === 'color' ? 'clay' : '') : worn]));
  return { ...settings, outfit };
}

// Saving reads, adds and writes. One at a time, so two quick saves can't overwrite each other
let queue = Promise.resolve();
const inTurn = (job) => (queue = queue.then(job).catch((error) => console.error('Smidge Festival could not save', error)));

const run = (command, ...args) => vscode.commands.executeCommand(command, ...args);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const ANSWER = 500; // milliseconds the game has to say how big it is
const START = 8000; // and as long as this when it has only just been opened
const pixels = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 100000;

class Festival {
  constructor(context, onChange) {
    this.context = context;
    this.onChange = onChange;
    this.panel = null;
    this.asked = new Map(); // questions about the size that wait for an answer: number -> what to do with it
    this.questions = 0;
    this.told = false;
    this.focus = new Focus({
      run, known: () => vscode.commands.getCommands(true), measure: () => this.measure(),
      reveal: () => this.panel?.reveal(),
      onChange: (on) => this.showFocus(on)
    });
  }

  // ---------- Focus Mode: the game gets the whole window (see focus.js) ----------
  showFocus(on) {
    run('setContext', 'cursedArcade.focused', on); // picks the button in the title of the tab
    this.panel?.webview.postMessage({ type: 'festival-focus', on });
  }

  // How big the game is right now, or null when it does not answer in time
  measure(wait = ANSWER) {
    const { panel } = this;
    if (!panel) return Promise.resolve(null);
    const n = ++this.questions;
    return new Promise((done) => {
      const answer = (size) => { clearTimeout(timer); this.asked.delete(n); done(size); };
      const timer = setTimeout(() => answer(null), wait);
      this.asked.set(n, answer);
      panel.webview.postMessage({ type: 'festival-measure', n });
    });
  }

  async focusOn() {
    if (!this.panel) {
      this.open();
      const { panel } = this;
      // The page needs a moment to load, and does not hear questions before that
      for (const end = Date.now() + START; this.panel === panel && Date.now() < end && !(await this.measure());) await sleep(50);
      if (this.panel !== panel) return;
    }
    await this.focus.enter();
    this.tellMissing();
  }
  async focusOff() {
    await this.focus.leave();
    this.tellMissing();
  }
  // Nobody waits for the answer: a message stays until you close it
  tellMissing() {
    const { missing } = this.focus;
    if (this.focus.on && this.focus.blind) {
      vscode.window.showInformationMessage('The game did not answer, so the bars around it stay open. Leave Focus Mode and try again in a moment.');
    } else if (missing.size && !this.told) {
      this.told = true;
      const names = [...missing].join(', ').replace(/, ([^,]*)$/, ' and $1');
      vscode.window.showInformationMessage(`Focus Mode can not change everything in this version of VS Code: it leaves ${names} alone. Everything else works.`);
    }
  }
  // Only VS Code knows whether it is on, so nothing here says so. F11 does the same
  fullScreen() { return run('workbench.action.toggleFullScreen'); }

  // What the dashboard card shows
  summary() {
    const data = this.context.globalState.get(PLACE) || {};
    const keys = Array.isArray(data.settings?.keys) && data.settings.keys.length === 4 ? data.settings.keys : ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
    // The same choice the game makes: Space, or B when Space is already one of the four keys
    const saved = data.settings?.boostKey;
    const boost = typeof saved === 'string' && !keys.includes(saved) ? saved : keys.includes('Space') ? 'KeyB' : 'Space';
    const best = LEVELS.flatMap((name) => {
      const score = data.bests?.[name]?.score;
      return Number.isFinite(score) && score > 0 ? [{ name: name[0].toUpperCase() + name.slice(1), score }] : [];
    });
    const { purse } = addToPurse(data.purse);
    const { daily } = purse;
    // Results with five lanes are saved as <song>-5. It is still the same song, and Endless is not a song
    const songs = new Set(Object.keys(mergeSongBests(data.songBests)).map((id) => id.replace(/-5$/, '')));
    songs.delete('endless');
    const today = dayNumber(dayOf()), last = dayNumber(daily.day);
    return {
      keys: keys.map(keyName), boost: keyName(boost), best, songs: songs.size,
      coins: balance(purse), streak: last >= today - 1 ? daily.streak : 0, dailyDone: last >= today
    };
  }

  open(screen) {
    if (this.panel) {
      this.panel.reveal();
      if (screen === 'settings') this.panel.webview.postMessage({ type: 'festival-open', screen });
      return;
    }
    const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    const panel = vscode.window.createWebviewPanel('cursedArcade.festival', 'Smidge Festival', vscode.ViewColumn.Active, {
      enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [vscode.Uri.joinPath(media, 'festival')]
    });
    this.panel = panel;
    panel.iconPath = vscode.Uri.joinPath(media, 'arcade.svg');
    panel.onDidDispose(() => {
      this.panel = null;
      for (const answer of [...this.asked.values()]) answer(null);
      this.focus.closed();
    });
    // Stops the music when you switch to another tab
    panel.onDidChangeViewState(() => panel.webview.postMessage({ type: 'festival-visible', visible: panel.visible }));
    panel.webview.onDidReceiveMessage((msg) => {
      if (msg?.type === 'festival-file') {
        return (msg.do === 'save' ? this.saveFile() : this.loadFile())
          .catch((error) => { console.error('Smidge Festival: the save file', error); return { result: 'failed' }; })
          .then((answer) => { if (this.panel === panel) panel.webview.postMessage({ type: 'festival-file', ...answer }); });
      }
      if (msg?.type === 'festival-size') {
        if (pixels(msg.w) && pixels(msg.h)) this.asked.get(msg.n)?.({ w: msg.w, h: msg.h });
        return;
      }
      if (msg?.type === 'festival-focus') return msg.want === true ? this.focusOn() : msg.want === false ? this.focusOff() : undefined;
      if (msg?.type === 'festival-fullscreen') return this.fullScreen();
      if (msg?.type !== 'festival-save') return;
      return inTurn(async () => {
        const answer = await this.save(msg.data);
        // The game hears what is really stored, so a purchase that was refused never looks sold
        if (this.panel === panel && (Number.isInteger(msg.n) || answer.refused)) panel.webview.postMessage({ type: 'festival-purse', n: msg.n, ...answer });
      });
    });
    panel.webview.html = this.html(panel.webview, screen);
  }

  // saved: whether the purse, with everything new in it, is stored. refused: why something was not sold, or null
  async save(data) {
    const stored = () => this.context.globalState.get(PLACE);
    if (!isObject(data) || JSON.stringify(data).length > MAX_SAVE) return { purse: addToPurse(stored()?.purse).purse, saved: false, refused: isObject(data?.gain?.buy) ? 'storage' : null };
    const kept = stored();
    const { purse, refused } = addToPurse(kept?.purse, data.gain);
    const lost = refused && !Object.hasOwn(purse.bought, String(data.gain.buy.id));
    try {
      await this.context.globalState.update(PLACE, {
        settings: lost ? takeOff(data.settings, data.gain.buy.id) : data.settings,
        bests: mergeBests(kept?.bests, data.bests),
        songBests: mergeSongBests(kept?.songBests, data.songBests),
        purse
      });
      this.onChange();
    } catch (error) { console.error('Smidge Festival could not save', error); }
    const now = addToPurse(stored()?.purse).purse;
    const saved = JSON.stringify(now) === JSON.stringify(purse);
    return { purse: now, saved, refused: refused ?? (data.gain?.buy && !saved ? 'storage' : null) };
  }

  // Your progress in one file, to take to another computer. You choose the place; nothing is written without asking
  async saveFile() {
    const defaultUri = vscode.Uri.file(path.join(os.homedir(), `smidge-festival-save-${dayOf()}.json`));
    const place = await vscode.window.showSaveDialog({ title: 'Save your Smidge Festival progress', saveLabel: 'Save', defaultUri, filters: FILE_TYPE });
    if (!place) return { result: 'cancelled' };
    await queue; // so the newest score is in it too
    const { settings, bests, songBests, purse } = this.context.globalState.get(PLACE) || {};
    await vscode.workspace.fs.writeFile(place, Buffer.from(JSON.stringify({ smidgeFestival: 1, settings, bests, songBests, purse: addToPurse(purse).purse }, null, 1)));
    return { result: 'saved' };
  }
  async loadFile() {
    const [place] = (await vscode.window.showOpenDialog({ title: 'Load your Smidge Festival progress', openLabel: 'Load', canSelectMany: false, filters: FILE_TYPE })) || [];
    if (!place) return { result: 'cancelled' };
    if ((await vscode.workspace.fs.stat(place)).size > MAX_FILE * 4) return { result: 'wrong' };
    const file = readSave(Buffer.from(await vscode.workspace.fs.readFile(place)).toString('utf8'));
    if (!file) return { result: 'wrong' };
    let answer = { result: 'failed' };
    await inTurn(async () => {
      const kept = this.context.globalState.get(PLACE) || {};
      const data = {
        settings: isObject(file.settings) ? file.settings : kept.settings, bests: mergeBests(kept.bests, file.bests),
        songBests: mergeSongBests(kept.songBests, file.songBests), purse: mergePurses(kept.purse, file.purse)
      };
      await this.context.globalState.update(PLACE, data);
      this.onChange();
      answer = { result: 'loaded', data };
    });
    return answer;
  }

  html(webview, screen) {
    const nonce = crypto.randomBytes(16).toString('base64');
    const file = (name) => webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'festival', name));
    const safe = (value) => JSON.stringify(value ?? null).replace(/</g, '\\u003c');
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} data: blob:; connect-src ${webview.cspSource} blob:; base-uri 'none'; form-action 'none'">
<link rel="stylesheet" href="${file('festival.css')}">
<title>Smidge Festival</title>
</head>
<body>
<div id="root"></div>
<script nonce="${nonce}">
window.__FESTIVAL_DATA__ = ${safe(this.context.globalState.get(PLACE))};
window.__FESTIVAL_START__ = ${safe(screen)};
window.__FESTIVAL_BASE__ = ${safe(`${file('')}`.replace(/\/?$/, '/'))};
</script>
<script nonce="${nonce}" src="${file('festival.js')}"></script>
</body>
</html>`;
  }

  // The newest version on this computer, also when this window still runs an older one
  async openInBrowser() {
    const newer = await findNewer(this.context.extensionPath);
    const home = newer ? vscode.Uri.file(newer.folder) : this.context.extensionUri;
    return vscode.env.openExternal(vscode.Uri.joinPath(home, 'media', 'festival', 'index.html'));
  }
}

module.exports = { Festival };
