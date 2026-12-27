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
    return { keys: keys.map(keyName), boost: keyName(boost), best };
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
      if (msg?.type !== 'festival-save' || !isObject(msg.data) || JSON.stringify(msg.data).length > 20000) return;
      await this.context.globalState.update(PLACE, {
        settings: msg.data.settings, bests: mergeBests(this.context.globalState.get(PLACE)?.bests, msg.data.bests)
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
