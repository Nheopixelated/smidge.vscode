// Theme Studio: a tab where you choose the colors of smidge.vscode's own panels and what Smidge wears. The page only makes proposals:
// every color is checked here again (src/palette.js, src/smidge-look.js) before it is kept, shown or written to a file.
const vscode = require('vscode');
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const { KEY, MAX_FILE, TOKENS, PRESETS, PAIRS, cleanPalette, checkPalette, varsFor, openFile, writeFile } = require('./palette');
const smidge = require('./smidge-look');

const FILE_TYPE = { 'smidge.vscode colors': ['json'] };
const same = (a, b) => JSON.stringify(cleanPalette(a)) === JSON.stringify(cleanPalette(b));

class Studio {
  // level: tells your XP level, because some looks open later
  constructor(context, onChange, level = () => 1) {
    this.context = context;
    this.onChange = onChange;
    this.level = level;
    this.panel = null;
    this.draft = null; // colors you have not saved yet. Kept until VS Code closes, also when you close the tab
    this.turn = null; // what is going on now: saving, a question or a file window
    this.next = new Map(); // the newest save and the newest look that came in meanwhile
    this.known = this.worn;
  }

  get palette() { return cleanPalette(this.context.globalState.get(KEY)); }
  get look() { return smidge.cleanLook(this.context.globalState.get(smidge.KEY)); }

  // Everything the panels show, as one text. Another text means they have to be painted again
  get worn() { return JSON.stringify([this.palette, smidge.wornLook(this.look)]); }

  // What the panels need to paint themselves
  get message() { return { type: 'palette', dashboard: varsFor('dashboard', this.palette), companion: varsFor('companion', this.palette) }; }
  get lookMessage() { return { type: 'look', look: smidge.wornLook(this.look) }; }

  // The same look for the first picture of a page: something to put in its body tag, or nothing for the classic Smidge
  get lookTag() {
    const look = smidge.wornLook(this.look);
    return look ? ` data-smidge="${JSON.stringify(look).replace(/"/g, '&quot;')}"` : '';
  }

  // Another window may have saved a palette or a look
  lookAgain() {
    const now = this.worn;
    if (now === this.known) return;
    this.known = now;
    this.tell();
    this.onChange();
  }

  open() {
    if (this.panel) return this.panel.reveal();
    const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    const panel = vscode.window.createWebviewPanel('cursedArcade.themeStudio', 'Theme Studio', vscode.ViewColumn.Active, {
      enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [media]
    });
    this.panel = panel;
    panel.iconPath = vscode.Uri.joinPath(media, 'arcade.svg');
    panel.onDidDispose(() => {
      this.panel = null;
      this.closed().catch((error) => console.error('Theme Studio:', error));
    });
    panel.webview.onDidReceiveMessage((msg) => this.receive(msg));
    panel.webview.html = this.html(panel.webview);
  }

  // A tab can't ask before it closes, so this asks afterwards
  async closed() {
    await this.turn;
    if (!this.draft) return;
    const pick = await vscode.window.showWarningMessage('Theme Studio was closed, but your new colors are not saved yet.', 'Save them', 'Open again');
    if (pick === 'Open again') this.open();
    else if (pick === 'Save them' && this.draft) {
      const result = await this.save(this.draft);
      this.tell(result);
      if (!result.ok) vscode.window.showErrorMessage(result.text);
    }
  }

  tell(result) {
    this.panel?.webview.postMessage({
      type: 'studio-state', palette: this.palette, draft: this.draft, tokens: TOKENS, presets: PRESETS, pairs: PAIRS,
      smidge: { look: this.look, worn: smidge.wornLook(this.look), parts: smidge.PARTS, looks: smidge.LOOKS, patterns: smidge.PATTERNS, level: this.level() },
      ...(result && { result })
    });
  }

  async receive(msg) {
    if (msg?.type !== 'studio' || typeof msg.do !== 'string') return;
    if (msg.do === 'ready') return this.tell();
    if (msg.do === 'draft') { // comes with every change, and is only remembered
      const colors = checkPalette(msg.colors);
      if (colors) this.draft = same(colors, this.palette) ? null : colors;
      return;
    }
    if (!['save', 'reset', 'export', 'import', 'look'].includes(msg.do)) return;
    if (this.turn) { // one at a time. Of the saves that wait, only the last one counts, and the same for the looks
      if (msg.do === 'save' || msg.do === 'look') this.next.set(msg.do, msg);
      return this.turn;
    }
    this.turn = (async () => {
      for (let now = msg; now; [now] = this.next.values()) {
        this.next.delete(now.do);
        await this.work(now);
      }
    })().finally(() => { this.turn = null; });
    return this.turn;
  }

  async work(msg) {
    const jobs = { save: () => this.save(msg.colors), look: () => this.wear(msg.look), reset: () => this.reset(), export: () => this.exportFile(msg.colors, msg.name), import: () => this.importFile() };
    let result;
    try {
      result = await jobs[msg.do]();
    } catch (error) {
      console.error('Theme Studio:', error);
      result = { ok: false, text: { export: 'The file could not be written. Try another folder.', import: 'The file could not be read.' }[msg.do] || 'That did not work. Your colors here are still as you left them.' };
    }
    this.tell({ do: msg.do, ...result });
  }

  async save(colors) {
    const before = this.palette;
    const next = checkPalette(colors);
    if (!next) return { ok: false, text: 'Those colors could not be read, so nothing was changed.' };
    const empty = Object.keys(next).length === 0;
    try {
      await this.context.globalState.update(KEY, empty ? undefined : next);
      if (!same(this.palette, next)) throw new Error('the palette did not arrive');
    } catch (error) {
      console.error('Theme Studio could not save:', error);
      // VS Code may show the new colors although they were not stored. What you see must be what is kept.
      if (!same(this.palette, before)) await Promise.resolve(this.context.globalState.update(KEY, before)).catch(() => {});
      this.draft = next;
      return { ok: false, text: 'VS Code could not save your colors. They are still here, so you can try again.' };
    }
    if (this.draft && same(this.draft, next)) this.draft = null; // you may have changed something in the meantime
    this.known = this.worn;
    this.onChange();
    return { ok: true, text: empty ? 'Saved. The original colors are back.' : 'Saved. smidge.vscode wears your colors now.' };
  }

  // What Smidge wears. The page shows a lock too, but this is the place that counts
  async wear(raw) {
    const before = this.look;
    const next = smidge.checkLook(raw, raw?.base === before.base ? Infinity : this.level()); // what he wears already may stay
    if (!next) {
      const later = smidge.checkLook(raw, Infinity) && smidge.LOOKS.find((x) => x.id === raw.base);
      return { ok: false, text: later ? `${later.name} opens at level ${later.level}.` : 'That look could not be read, so nothing was changed.' };
    }
    const same = () => JSON.stringify(this.look) === JSON.stringify(next);
    try {
      const plain = JSON.stringify(next) === JSON.stringify(smidge.cleanLook({}));
      await this.context.globalState.update(smidge.KEY, plain ? undefined : next);
      if (!same()) throw new Error('the look did not arrive');
    } catch (error) {
      console.error('Theme Studio could not save the look:', error);
      if (JSON.stringify(this.look) !== JSON.stringify(before)) await Promise.resolve(this.context.globalState.update(smidge.KEY, before)).catch(() => {});
      return { ok: false, text: 'VS Code could not save the look. Smidge wears what he wore before, so you can try again.' };
    }
    this.known = this.worn;
    this.onChange();
    return { ok: true, text: 'Saved. Smidge wears it now.' };
  }

  async reset() {
    const pick = await vscode.window.showWarningMessage('Put all the original colors back?', {
      modal: true,
      detail: 'This removes your own colors from the dashboard, the Lobby and Smidge\'s panel. Your XP, quests, game and VS Code settings stay as they are.\n\nIf you want to keep your colors, press Cancel and use Export first.'
    }, 'Reset all');
    if (pick !== 'Reset all') return { ok: false, cancelled: true, text: '' };
    const result = await this.save({});
    if (!result.ok) return { ok: false, text: 'VS Code could not put the original colors back. Please try again.' };
    this.draft = null;
    return result;
  }

  // Both files are only ever touched after you chose them in a window
  async exportFile(raw, name) {
    const colors = checkPalette(raw);
    if (!colors) return { ok: false, text: 'Those colors could not be read, so there is no file.' };
    const defaultUri = vscode.Uri.file(path.join(os.homedir(), 'my-arcade-colors.json'));
    const place = await vscode.window.showSaveDialog({ title: 'Export your colors', saveLabel: 'Export', defaultUri, filters: FILE_TYPE });
    if (!place) return { ok: false, cancelled: true, text: '' };
    const called = typeof name === 'string' && name.trim() ? name : path.basename(place.fsPath || '', '.json');
    await vscode.workspace.fs.writeFile(place, Buffer.from(writeFile(colors, called)));
    return { ok: true, text: 'Exported. You can give this file to a friend.' };
  }

  // The colors are only shown. Nothing is kept until you press Save
  async importFile() {
    const [place] = (await vscode.window.showOpenDialog({ title: 'Import colors', openLabel: 'Import', canSelectMany: false, filters: FILE_TYPE })) || [];
    if (!place) return { ok: false, cancelled: true, text: '' };
    const wrong = { ok: false, text: 'There are no colors in that file that Theme Studio can use. Nothing was changed.' };
    if ((await vscode.workspace.fs.stat(place)).size > MAX_FILE * 4) return wrong;
    const file = openFile(Buffer.from(await vscode.workspace.fs.readFile(place)).toString('utf8'));
    if (!file?.usable) return wrong;
    if (this.draft && !same(this.draft, file.colors)) {
      const pick = await vscode.window.showWarningMessage('Replace the colors you have not saved yet?', {
        modal: true, detail: `The colors of "${file.name}" take their place in Theme Studio. The colors you saved before stay until you press Save.`
      }, 'Replace them');
      if (pick !== 'Replace them') return { ok: false, cancelled: true, text: '' };
    }
    this.draft = same(file.colors, this.palette) ? null : file.colors;
    return { ok: true, text: `These are the colors of "${file.name}". Press Save to keep them.`, colors: file.colors, name: file.name };
  }

  html(webview) {
    const nonce = crypto.randomBytes(16).toString('base64');
    const media = (name) => webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', name));
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}'">
${['look.css', 'studio.css'].map((s) => `<link rel="stylesheet" href="${media(s)}">`).join('\n')}
<title>Theme Studio</title>
</head>
<body data-place="studio" data-arcade="${media('arcade.css')}" data-look="${media('look.css')}" data-companion="${media('companion.css')}"${this.lookTag}>
<main id="app"></main>
${['font.js', 'mascot.js', 'palette.js', 'studio.js'].map((s) => `<script nonce="${nonce}" src="${media(s)}"></script>`).join('\n')}
</body>
</html>`;
  }
}

module.exports = { Studio };
