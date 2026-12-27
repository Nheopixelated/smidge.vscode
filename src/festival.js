// Smidge Festival: opens the rhythm game in a tab. The game itself is already built and
// packed in media/festival (its source code lives in the smidge-festival folder).
const vscode = require('vscode');
const crypto = require('crypto');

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
const MAX_SONGS = 100;
const MAX_SAVE = 40000; // letters in one save. 44 songs on all four difficulties need about 18,000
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
function addToPurse(stored, bought, gain) {
  const old = isObject(stored) ? stored : {};
  const was = isObject(old.daily) ? old.daily : {};
  const best = whole(was.best) ? was.best : 0;
  // A day in the future comes from a wrong clock, and would block the daily song until then
  const good = dayNumber(was.day) <= dayNumber(dayOf()) + 1 && whole(was.streak) && was.streak > 0;
  let daily = good ? { day: was.day, streak: was.streak, best: Math.max(best, was.streak) } : { day: '', streak: 0, best };
  const last = dayNumber(daily.day), now = dayNumber(gain?.day);
  if (!Number.isNaN(now) && !(last >= now)) {
    const streak = last === now - 1 ? daily.streak + 1 : 1;
    daily = { day: gain.day, streak, best: Math.max(daily.best, streak) };
  }
  return {
    earned: Math.min(MAX_COINS, (whole(old.earned) ? old.earned : 0) + (whole(gain?.coins) ? gain.coins : 0)),
    bought: { ...cleanBought(bought), ...cleanBought(old.bought) },
    daily
  };
}

class Festival {
  constructor(context, onChange) {
    this.context = context;
    this.onChange = onChange;
    this.panel = null;
  }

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
    const { earned, bought, daily } = addToPurse(data.purse);
    const coins = Math.max(0, earned - Object.values(bought).reduce((sum, paid) => sum + paid, 0));
    const today = dayNumber(dayOf()), last = dayNumber(daily.day);
    return {
      keys: keys.map(keyName), boost: keyName(boost), best, songs: Object.keys(mergeSongBests(data.songBests)).length,
      coins, streak: last >= today - 1 ? daily.streak : 0, dailyDone: last >= today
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
    panel.onDidDispose(() => { this.panel = null; });
    // Stops the music when you switch to another tab
    panel.onDidChangeViewState(() => panel.webview.postMessage({ type: 'festival-visible', visible: panel.visible }));
    panel.webview.onDidReceiveMessage(async (msg) => {
      if (msg?.type !== 'festival-save' || !isObject(msg.data) || JSON.stringify(msg.data).length > MAX_SAVE) return;
      const kept = this.context.globalState.get(PLACE);
      await this.context.globalState.update(PLACE, {
        settings: msg.data.settings,
        bests: mergeBests(kept?.bests, msg.data.bests),
        songBests: mergeSongBests(kept?.songBests, msg.data.songBests),
        purse: addToPurse(kept?.purse, msg.data.bought, msg.data.gain)
      });
      this.onChange();
    });
    panel.webview.html = this.html(panel.webview, screen);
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
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} data: blob:; connect-src ${webview.cspSource} blob:">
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

  openInBrowser() {
    return vscode.env.openExternal(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'festival', 'index.html'));
  }
}

module.exports = { Festival };
