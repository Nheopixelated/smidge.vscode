// Theme Studio: a tab where you choose the colors of smidge.vscode's own panels, of VS Code itself, and what Smidge wears.
// The page only makes proposals: every color is checked here again (src/palette.js, src/smidge-look.js, src/workbench.js)
// before it is kept, shown or written. VS Code itself only changes after a question.
const vscode = require('vscode');
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const { KEY, MAX_FILE, TOKENS, PRESETS, PAIRS, cleanPalette, checkPalette, resolve, varsFor, openFile, writeFile } = require('./palette');
const smidge = require('./smidge-look');
const { COLORS, GROUPS, SETTING, color, check, isTooSolid, workbench } = require('./workbench');
const { follow } = require('../media/shades');

const FILE_TYPE = { 'smidge.vscode colors': ['json'] };
const CHOICES = 'vscodeChoices'; // which VS Code colors you chose, for each theme. In globalState for all projects, in workspaceState for one
const BEFORE = 'themeBefore'; // your own colors and look, put aside when you choose a ready one on the dashboard
const MAX_THEMES = 20; // that many themes keep their choices
const TABS = ['themes', 'panels', 'vscode', 'smidge', 'files'];
const SCOPES = ['user', 'project'];
const STRIP = ['dashboard.side', 'dashboard.raised', 'dashboard.glow', 'dashboard.main', 'dashboard.pink']; // shows a palette in five colors

// The ready palettes as texts, to see quickly which one is worn. null when it is one of your own
const READY = PRESETS.map((p) => [p.id, JSON.stringify(cleanPalette(p.colors))]);
const readyPalette = (palette) => READY.find(([, text]) => text === JSON.stringify(palette))?.[0] ?? null;
const readyLook = (look) => (Object.keys(look.colors).length || smidge.LOOKS.find((x) => x.id === look.base).pattern !== look.pattern ? null : look.base);
const strip = (palette) => { const all = resolve(palette); return STRIP.map((id) => all[id]); };
const number = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (colors) => Object.entries(colors).sort(([a], [b]) => (a < b ? -1 : 1));
const same = (a, b) => JSON.stringify(cleanPalette(a)) === JSON.stringify(cleanPalette(b));

class Studio {
  // level: tells your XP level, because some looks open later
  constructor(context, onChange, level = () => 1) {
    this.context = context;
    this.onChange = onChange;
    this.level = level;
    this.code = workbench(vscode, context); // the colors of VS Code itself
    this.panel = null;
    // What you have not saved yet. Kept until VS Code closes, also when you close the tab
    this.draft = null; // colors of the panels
    this.draftLook = null;
    this.draftCode = null; // { scope, colors } for VS Code, chosen but not applied
    this.tab = null; // where the page should start
    this.turn = null; // what is going on now: saving, a question or a file window
    this.next = new Map(); // the newest of each kind that came in meanwhile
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

  // ---------- VS Code itself ----------
  store(scope) { return scope === 'project' ? this.context.workspaceState : this.context.globalState; }

  // What you chose, for each theme. The shades that follow are counted again every time, so they are not in here
  choices(scope) {
    const raw = this.store(scope).get(CHOICES);
    const out = {};
    for (const [theme, colors] of Object.entries(isObject(raw) ? raw : {}).slice(-MAX_THEMES)) {
      const good = check(colors);
      if (good && Object.keys(good).length) out[theme] = good;
    }
    return out;
  }
  applied(scope, theme = this.code.activeTheme()) {
    const all = this.choices(scope);
    return theme && Object.hasOwn(all, theme) ? all[theme] : {};
  }
  async remember(scope, theme, colors) {
    const next = this.choices(scope);
    delete next[theme];
    if (Object.keys(colors).length) next[theme] = colors; // the newest stands last
    const kept = Object.fromEntries(Object.entries(next).slice(-MAX_THEMES));
    await this.store(scope).update(CHOICES, Object.keys(kept).length ? kept : undefined);
  }
  get vscodeState() {
    return {
      theme: this.code.activeTheme(), applied: { user: this.applied('user'), project: this.applied('project') }, draft: this.draftCode,
      backup: { user: this.code.hasBackup('user'), project: this.code.hasBackup('project') },
      project: !vscode.workspace.workspaceFolders?.length ? null : vscode.workspace.isTrusted === true ? 'ready' : 'untrusted',
      colors: COLORS, groups: GROUPS
    };
  }

  // ---------- For the dashboard ----------
  get before() {
    const raw = this.context.globalState.get(BEFORE);
    const palette = isObject(raw) ? cleanPalette(raw.palette) : {};
    return { palette: Object.keys(palette).length ? palette : null, look: isObject(raw) && isObject(raw.look) ? smidge.cleanLook(raw.look) : null };
  }
  get summary() {
    const { palette, look, before } = this;
    const [paletteId, lookId] = [readyPalette(palette), readyLook(look)];
    const [ownPalette, ownLook] = [paletteId ? before.palette : palette, lookId ? before.look : look];
    const { theme, applied, backup } = this.vscodeState;
    const level = this.level();
    return {
      type: 'themes',
      palettes: PRESETS.map(({ id, name, about, colors }) => ({ id, name, about, strip: strip(colors) })), palette: paletteId ?? 'own', ownPalette: ownPalette && strip(ownPalette),
      looks: smidge.LOOKS.map((x) => ({ id: x.id, name: x.name, level: x.level, open: smidge.isOpen(x.id, level), look: smidge.wornLook({ base: x.id }) })),
      look: lookId ?? 'own', ownLook: ownLook && smidge.resolveLook(ownLook),
      vscode: { theme, colors: new Set([...Object.keys(applied.user), ...Object.keys(applied.project)]).size, backup: backup.user || backup.project }
    };
  }

  // One click there puts a ready palette or look on at once. If you wore something of your own, it is put aside first and never lost
  wearPalette(id) {
    return this.alone(async () => {
      const { palette, before } = this;
      const next = id === 'own' ? before.palette : PRESETS.find((p) => p.id === id)?.colors;
      // Your own colors are on already: an outdated page asks for the ones from before, and that would throw the new ones away
      if (!next || (id === 'own' && !readyPalette(palette))) return null;
      return this.swap(readyPalette(palette) ? null : { ...before, palette }, () => this.save(next));
    });
  }
  wearLook(id) {
    return this.alone(async () => {
      const { look, before } = this;
      const next = id === 'own' ? before.look : smidge.LOOKS.some((x) => x.id === id) ? { base: id } : null;
      if (!next || (id === 'own' && !readyLook(look))) return null;
      return this.swap(readyLook(look) ? null : { ...before, look }, () => this.wear(next));
    });
  }
  async swap(aside, job) {
    let result;
    try {
      if (aside) await this.context.globalState.update(BEFORE, aside);
      result = await job();
    } catch (error) {
      console.error('Theme Studio:', error);
      result = { ok: false, text: 'VS Code could not save that, so nothing was changed.' };
    }
    this.tell();
    if (!result.ok) vscode.window.showErrorMessage(result.text);
    return result;
  }

  // Another window may have saved a palette or a look
  lookAgain() {
    const now = this.worn;
    if (now === this.known) return;
    this.known = now;
    this.tell();
    this.onChange();
  }

  open(tab) {
    const wanted = TABS.includes(tab) ? tab : null;
    if (this.panel) {
      if (wanted) this.panel.webview.postMessage({ type: 'studio-tab', tab: wanted });
      return this.panel.reveal();
    }
    this.tab = wanted;
    const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    const panel = vscode.window.createWebviewPanel('cursedArcade.themeStudio', 'Theme Studio', vscode.ViewColumn.Active, {
      enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [media]
    });
    this.panel = panel;
    panel.iconPath = vscode.Uri.joinPath(media, 'arcade.svg');
    const themes = vscode.window.onDidChangeActiveColorTheme(() => this.tell()); // your choices belong to one theme
    panel.onDidDispose(() => {
      themes.dispose();
      this.panel = null;
      this.closed().catch((error) => console.error('Theme Studio:', error));
    });
    panel.webview.onDidReceiveMessage((msg) => this.receive(msg));
    panel.webview.html = this.html(panel.webview);
  }

  // A tab can't ask before it closes, so this asks afterwards
  async closed() {
    await this.turn;
    const toSave = () => this.draft || this.draftLook;
    if (!toSave() && !this.draftCode) return;
    const pick = toSave()
      ? await vscode.window.showWarningMessage('Theme Studio was closed, but your new colors are not saved yet.', 'Save them', 'Open again')
      : await vscode.window.showInformationMessage('Theme Studio was closed. Your new colors for VS Code are not applied yet.', 'Open again');
    if (pick === 'Open again') this.open();
    else if (pick === 'Save them' && toSave()) {
      const result = await this.saveBoth({ colors: this.draft ?? this.palette, look: this.draftLook ?? undefined });
      this.tell(result);
      if (!result.ok) vscode.window.showErrorMessage(result.text);
    }
  }

  tell(result) {
    this.panel?.webview.postMessage({
      type: 'studio-state', palette: this.palette, draft: this.draft, tokens: TOKENS, presets: PRESETS, pairs: PAIRS,
      smidge: { look: this.look, draft: this.draftLook, worn: smidge.wornLook(this.look), parts: smidge.PARTS, looks: smidge.LOOKS, patterns: smidge.PATTERNS, level: this.level() },
      vscode: this.vscodeState, tab: this.tab,
      ...(result && { result })
    });
    if (this.panel) this.tab = null;
  }

  async receive(msg) {
    if (msg?.type !== 'studio' || typeof msg.do !== 'string') return;
    if (msg.do === 'ready') return this.tell();
    if (msg.do === 'draft') { // comes with every change, and is only remembered
      const colors = checkPalette(msg.colors);
      if (colors) this.draft = same(colors, this.palette) ? null : colors;
      const look = smidge.checkLook(msg.look, Infinity); // you may play with a look that opens later. It can't be saved
      if (look) this.draftLook = equal(look, this.look) ? null : look;
      const code = isObject(msg.vscode) && SCOPES.includes(msg.vscode.scope) && check(msg.vscode.colors);
      if (code) this.draftCode = equal(sorted(code), sorted(this.applied(msg.vscode.scope))) ? null : { scope: msg.vscode.scope, colors: code };
      return;
    }
    if (msg.do === 'copy' || msg.do === 'paste') return this.clipboard(msg);
    if (!['save', 'look', 'apply', 'reset', 'resetLook', 'restore', 'export', 'import'].includes(msg.do)) return;
    if (this.turn) { // one at a time. Of the ones that wait, only the newest of each kind counts
      if (['save', 'look', 'apply'].includes(msg.do)) this.next.set(msg.do, msg);
      return this.turn;
    }
    return this.run(() => this.work(msg));
  }

  // One job, and then everything that came in meanwhile
  run(job) {
    this.turn = (async () => {
      const result = await job();
      for (let [now] = this.next.values(); now; [now] = this.next.values()) {
        this.next.delete(now.do);
        await this.work(now);
      }
      return result;
    })().finally(() => { this.turn = null; });
    return this.turn;
  }
  async alone(job) {
    while (this.turn) await this.turn;
    return this.run(job);
  }

  // What is on your clipboard can be a password. Only a color that fits ever goes to the page
  async clipboard({ do: what, color: raw, list, id }) {
    try {
      if (what === 'copy') {
        const good = color(raw, 'may');
        if (good) await vscode.env.clipboard.writeText(good);
        return;
      }
      const lists = { panels: TOKENS, vscode: COLORS, smidge: smidge.PARTS };
      const part = typeof list === 'string' && Object.hasOwn(lists, list) && lists[list].find((x) => x.id === id);
      if (!part) return;
      this.panel?.webview.postMessage({ type: 'studio-paste', list, id: part.id, color: color(await vscode.env.clipboard.readText(), part.alpha) });
    } catch (error) { console.error('Theme Studio could not use the clipboard:', error); }
  }

  async work(msg) {
    const jobs = {
      save: () => this.saveBoth(msg), look: () => this.wear(msg.look), apply: () => this.apply(msg), restore: () => this.restore(msg.scope), reset: () => this.reset(), resetLook: () => this.resetLook(),
      export: () => this.exportFile(msg.colors, msg.name), import: () => this.importFile()
    };
    let result;
    try {
      result = await jobs[msg.do]();
    } catch (error) {
      console.error('Theme Studio:', error);
      result = { ok: false, text: { export: 'The file could not be written. Try another folder.', import: 'The file could not be read.' }[msg.do] || 'That did not work. Your colors here are still as you left them.' };
    }
    this.tell({ do: msg.do, ...result });
  }

  // The button "Save": the panels, and Smidge too when the page sends a look. If one of the two is no good, nothing is saved
  async saveBoth({ colors, look }) {
    if (look === undefined) return this.save(colors);
    if (!checkPalette(colors)) return this.save(colors); // says what is wrong
    const wrong = this.refuses(look);
    if (wrong) return wrong;
    const first = await this.save(colors);
    if (!first.ok) return first;
    const second = await this.wear(look);
    return second.ok ? first : { ok: false, text: 'Your colors are saved, but VS Code could not save the look of Smidge. It is still here, so you can try again.' };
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
  refuses(raw) {
    if (!smidge.checkLook(raw, Infinity)) return { ok: false, text: 'That look could not be read, so nothing was changed.' };
    if (raw.base === this.look.base || smidge.checkLook(raw, this.level())) return null; // what he wears already may stay
    const later = smidge.LOOKS.find((x) => x.id === raw.base);
    return { ok: false, text: `${later.name} opens at level ${later.level}. Nothing was changed.` };
  }
  async wear(raw) {
    const wrong = this.refuses(raw);
    if (wrong) return wrong;
    const before = this.look;
    const next = smidge.checkLook(raw, Infinity);
    const same = () => JSON.stringify(this.look) === JSON.stringify(next);
    try {
      const plain = JSON.stringify(next) === JSON.stringify(smidge.cleanLook({}));
      await this.context.globalState.update(smidge.KEY, plain ? undefined : next);
      if (!same()) throw new Error('the look did not arrive');
    } catch (error) {
      console.error('Theme Studio could not save the look:', error);
      if (JSON.stringify(this.look) !== JSON.stringify(before)) await Promise.resolve(this.context.globalState.update(smidge.KEY, before)).catch(() => {});
      this.draftLook = next;
      return { ok: false, text: 'VS Code could not save the look. Smidge wears what he wore before, so you can try again.' };
    }
    if (this.draftLook && equal(this.draftLook, next)) this.draftLook = null;
    this.known = this.worn;
    this.onChange();
    return { ok: true, text: 'Saved. Smidge wears it now.' };
  }

  async reset() {
    const pick = await vscode.window.showWarningMessage('Put the original colors of all panels back?', {
      modal: true,
      detail: 'This removes your own colors from the dashboard, the Lobby, the Agent Hub and Smidge\'s panel.\n\nWhat Smidge wears, the colors of VS Code itself, your XP, quests and game stay as they are.\n\nIf you want to keep your colors, press Cancel and use Export first.'
    }, 'Reset the panels');
    if (pick !== 'Reset the panels') return { ok: false, cancelled: true, text: '' };
    const result = await this.save({});
    if (!result.ok) return { ok: false, text: 'VS Code could not put the original colors back. Please try again.' };
    this.draft = null;
    return result;
  }

  async resetLook() {
    const pick = await vscode.window.showWarningMessage('Give Smidge his classic look back?', {
      modal: true, detail: 'He is dark blue with a purple hat again, without a pattern.\n\nAll other colors stay as they are.'
    }, 'Classic Smidge');
    if (pick !== 'Classic Smidge') return { ok: false, cancelled: true, text: '' };
    const result = await this.wear({ base: 'classic' });
    if (result.ok) this.draftLook = null;
    return result;
  }

  // Your choices and the shades that follow go into the settings of VS Code, after a question that says exactly what happens
  async apply({ colors: raw, scope }) {
    const chosen = check(raw);
    if (!chosen) return { ok: false, text: 'Those colors could not be read, so nothing was changed.' };
    const shades = follow(chosen, COLORS);
    const plan = this.code.planApply({ colors: { ...chosen, ...shades }, scope });
    if (!plan.ok) return { ok: false, text: plan.text };
    const before = this.store(scope).get(CHOICES);
    const done = (text) => {
      if (this.draftCode?.scope === scope && equal(sorted(this.draftCode.colors), sorted(chosen))) this.draftCode = null;
      this.onChange();
      return { ok: true, text };
    };
    if (plan.nothing) {
      await this.remember(scope, plan.themeId, chosen);
      return done('VS Code already has these colors.');
    }

    const [mine, along] = [Object.keys(chosen).length, Object.keys(shades).length];
    const [total, now, yours] = [mine + along, plan.new + plan.changed + plan.replaced, plan.replaced + plan.covered];
    const soft = COLORS.filter((c) => Object.hasOwn(raw, c.id) && isTooSolid(raw[c.id], c.alpha)).length;
    const lines = [
      total && `${mine} you chose, ${along} that follow them.${now < total ? ` ${total - now} of these are there already.` : ''}`,
      plan.removed && `${number(plan.removed, 'color')} from last time ${plan.removed === 1 ? 'is' : 'are'} taken out again.`,
      yours && `You have set ${yours} of these yourself before. "Keep mine" leaves ${yours === 1 ? 'it' : 'them'} as ${yours === 1 ? 'it is' : 'they are'}, and then ${number(now - yours, 'other color')} change${now - yours === 1 ? 's' : ''}.`,
      soft && `${number(soft, 'color')} ${soft === 1 ? 'stays' : 'stay'} a bit see-through, so you can still see what is under ${soft === 1 ? 'it' : 'them'}.`,
      plan.hidden && `${number(plan.hidden, 'color')} will not be visible here, because other color settings win over ${plan.hidden === 1 ? 'it' : 'them'}.`,
      `Where: ${plan.where}${scope === 'user' ? ', for all projects.' : '. That file can end up in Git, and then others get these colors too.'}`,
      `Only the setting "${SETTING}" is written, and only its part for the theme "${plan.themeId}". Your theme and all other settings stay. If you wrote notes (comments) inside that setting, they get lost.`,
      'Your old colors are backed up first. "Put my old colors back" brings them back.'
    ].filter(Boolean);
    // The number in the title is what really changes now, not what is there already
    const title = now ? `Change ${number(now, 'color')} of VS Code?` : `Take ${total ? number(plan.removed, 'color') : 'your colors'} out of VS Code again?`;
    const buttons = yours ? ['Keep mine', 'Replace mine'] : [total ? 'Apply' : 'Take them out'];
    const pick = await vscode.window.showInformationMessage(title, { modal: true, detail: lines.join('\n\n') }, ...buttons);
    if (!buttons.includes(pick)) return { ok: false, cancelled: true, text: '' };

    try {
      await this.remember(scope, plan.themeId, chosen); // first, so they are still known when VS Code closes in the middle
    } catch (error) {
      console.error('Theme Studio could not save your choices:', error);
      return { ok: false, text: 'VS Code could not save your choices, so nothing was changed.' };
    }
    const result = await this.code.apply(plan, { keepMine: pick !== 'Replace mine' });
    if (result.ok) return done(result.text);
    if (!result.partly) await Promise.resolve(this.store(scope).update(CHOICES, before)).catch(() => {});
    return { ok: false, text: result.text };
  }

  async restore(scope) {
    if (!SCOPES.includes(scope)) return { ok: false, text: 'Choose first where the colors should go.' };
    if (!this.code.hasBackup(scope)) return { ok: false, text: 'There is nothing to put back.' };
    const pick = await vscode.window.showWarningMessage('Put your old VS Code colors back?', {
      modal: true,
      detail: `Everything Theme Studio changed in ${scope === 'user' ? 'your own VS Code settings' : 'the settings of this project'} goes back to how it was before. Colors you changed yourself since then stay.\n\nThe panels of smidge.vscode and Smidge stay as they are.`
    }, 'Put them back');
    if (pick !== 'Put them back') return { ok: false, cancelled: true, text: '' };
    const result = await this.code.restore(scope);
    if (!result.ok) return { ok: false, text: result.text };
    await Promise.resolve(this.store(scope).update(CHOICES, undefined)).catch((error) => console.error('Theme Studio:', error));
    if (this.draftCode?.scope === scope) this.draftCode = null;
    this.onChange();
    return { ok: true, text: result.text };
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
<body data-place="studio" data-arcade="${media('arcade.css')}" data-look="${media('look.css')}" data-companion="${media('companion.css')}" data-code="${media('studio-code.css')}"${this.lookTag}>
<main id="app"></main>
${['font.js', 'mascot.js', 'palette.js', 'shades.js', 'studio-colors.js', 'studio-boards.js', 'studio.js'].map((s) => `<script nonce="${nonce}" src="${media(s)}"></script>`).join('\n')}
</body>
</html>`;
  }
}

module.exports = { Studio };
