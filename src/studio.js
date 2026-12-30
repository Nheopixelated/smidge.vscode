// Theme Studio: a tab where you choose the colors of smidge.vscode's own panels, of VS Code itself, and what Smidge wears.
// The page only makes proposals: every color is checked here again (src/palette.js, src/smidge-look.js, src/workbench.js)
// before it is kept, shown or written. VS Code itself only changes after a question.
const vscode = require('vscode');
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const { KEY, TOKENS, PRESETS, PAIRS, cleanPalette, checkPalette, resolve, varsFor, writeFile } = require('./palette');
const smidge = require('./smidge-look');
const { COLORS, GROUPS, SETTING, color, check, isTooSolid, workbench } = require('./workbench');
const { follow } = require('../media/shades');
const themes = require('./themes');

const FILE_TYPE = { 'smidge.vscode colors': ['json'] };
const PLAIN_THEME = 'workbench.colorTheme';
const CHOICES = 'vscodeChoices'; // which VS Code colors you chose, for each theme. In globalState for all projects, in workspaceState for one
const BEFORE = 'themeBefore'; // your own colors and look, put aside when you choose a ready one on the dashboard
const MAX_THEMES = 20; // that many themes keep their choices
const TABS = ['themes', 'panels', 'vscode', 'smidge', 'files'];
const SCOPES = ['user', 'project'];
const WORK = ['save', 'look', 'apply', 'use', 'back', 'reset', 'resetLook', 'restore', 'export', 'import', 'saveOwn', 'copyOwn', 'renameOwn', 'removeOwn'];
const STRIP = ['dashboard.side', 'dashboard.raised', 'dashboard.glow', 'dashboard.main', 'dashboard.pink']; // shows a palette in five colors

// The ready palettes as texts, to see quickly which one is worn. null when it is one of your own
const READY = PRESETS.map((p) => [p.id, JSON.stringify(cleanPalette(p.colors))]);
const full = (palette) => JSON.stringify(resolve(palette)); // two palettes with the same colors give the same text
const fullLook = (look) => JSON.stringify(smidge.resolveLook(look));
const THEME_PANELS = new Set(themes.THEMES.map((t) => full(t.panels)));
const THEME_LOOKS = new Set(themes.THEMES.map((t) => fullLook(t.look)));
const readyPalette = (palette) => READY.find(([, text]) => text === JSON.stringify(palette))?.[0] ?? null;
const readyLook = (look) => (Object.keys(look.colors).length || smidge.LOOKS.find((x) => x.id === look.base).pattern !== look.pattern ? null : look.base);
const strip = (palette) => { const all = resolve(palette); return STRIP.map((id) => all[id]); };
const number = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// VS Code knows themes by an id. This is the name people know: ours by the name on its card, others as in VS Code's own list
function themeName(id) {
  const ready = themes.theme(id);
  if (ready) return ready.name;
  if (id === 'Cursed Arcade') return 'smidge.vscode';
  const all = vscode.extensions?.all;
  for (const e of Array.isArray(all) ? all : []) {
    const list = e?.packageJSON?.contributes?.themes;
    const found = Array.isArray(list) && list.find((t) => t && (t.id || t.label) === id);
    if (found && typeof found.label === 'string' && found.label.trim() && !found.label.startsWith('%')) return found.label.trim().slice(0, 100); // %...% is a word that was never filled in
  }
  return id;
}
const following = (mine, along) => `${along} that ${along === 1 ? 'follows' : 'follow'} ${mine === 1 ? 'it' : 'them'}`;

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
    const last = isObject(raw) && isObject(raw.last) && isObject(raw.last.to) ? raw.last : null; // how it was before the last theme you used
    return {
      palette: Object.keys(palette).length ? palette : null, look: isObject(raw) && isObject(raw.look) ? smidge.cleanLook(raw.look) : null,
      ...(last && { last: {
        palette: cleanPalette(last.palette), look: smidge.cleanLook(last.look), name: typeof last.name === 'string' ? last.name.slice(0, 200) : '',
        ...(typeof last.id === 'string' && { id: last.id }), ...(SCOPES.includes(last.code) && { code: last.code }),
        to: { palette: cleanPalette(last.to.palette), look: smidge.cleanLook(last.to.look) }
      } })
    };
  }
  get summary() {
    const { palette, look, before } = this;
    const [paletteId, lookId] = [readyPalette(palette), readyLook(look)];
    const [mine, myLook] = [!this.knows(palette), !this.knowsLook(look)]; // made by you, and kept nowhere else
    const [ownPalette, ownLook] = [mine ? palette : before.palette, myLook ? look : before.look];
    const { theme, applied, backup } = this.vscodeState;
    const level = this.level();
    return {
      type: 'themes',
      palettes: PRESETS.map(({ id, name, about, colors }) => ({ id, name, about, strip: strip(colors) })), palette: paletteId ?? (mine ? 'own' : null), ownPalette: ownPalette && strip(ownPalette),
      looks: smidge.LOOKS.map((x) => ({ id: x.id, name: x.name, level: x.level, open: smidge.isOpen(x.id, level), look: smidge.wornLook({ base: x.id }) })),
      look: lookId ?? (myLook ? 'own' : null), ownLook: ownLook && smidge.resolveLook(ownLook),
      vscode: { theme, colors: new Set([...Object.keys(applied.user), ...Object.keys(applied.project)]).size, backup: backup.user || backup.project }
    };
  }

  // One click there puts a ready palette or look on at once. If you wore something of your own, it is put aside first and never lost
  wearPalette(id) {
    return this.alone(async () => {
      const { palette, before } = this;
      const next = id === 'own' ? before.palette : PRESETS.find((p) => p.id === id)?.colors;
      // Your own colors are on already: an outdated page asks for the ones from before, and that would throw the new ones away
      if (!next || (id === 'own' && !this.knows(palette))) return null;
      return this.swap(this.knows(palette) ? null : { ...before, palette }, () => this.save(next));
    });
  }
  wearLook(id) {
    return this.alone(async () => {
      const { look, before } = this;
      const next = id === 'own' ? before.look : smidge.LOOKS.some((x) => x.id === id) ? { base: id } : null;
      if (!next || (id === 'own' && !this.knowsLook(look))) return null;
      return this.swap(this.knowsLook(look) ? null : { ...before, look }, () => this.wear(next));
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

  // ---------- Whole themes: the ready ones and your own (src/themes.js) ----------
  get own() { return themes.cleanOwn(this.context.globalState.get(themes.KEY)); }
  find(id) { return themes.theme(id) ?? this.own.find((t) => t.id === id) ?? null; }
  // One of the ready ones, or in the list of your themes. Such colors can always be found again
  knows(palette) { return !!readyPalette(palette) || THEME_PANELS.has(full(palette)) || this.own.some((t) => t.panels && full(t.panels) === full(palette)); }
  knowsLook(look) { return !!readyLook(look) || THEME_LOOKS.has(fullLook(look)) || this.own.some((t) => t.smidge && fullLook(t.smidge) === fullLook(look)); }
  // What a theme is made of. A ready one is its own base. A part that is not there stays as it is
  parts(theme) { return themes.theme(theme.id) ? { name: theme.name, base: theme.id, panels: theme.panels, vscode: {}, smidge: theme.look } : theme; }
  isOpen(look) { return look.base === this.look.base || smidge.isOpen(look.base, this.level()); } // what he wears already may stay

  // The theme that is on now. code: in VS Code too. That one counts more than one that is only on the panels
  get on() {
    const [palette, look, active] = [full(this.palette), fullLook(this.look), this.code.activeTheme()];
    const chosen = { ...this.applied('user'), ...this.applied('project') };
    let found = null;
    for (const theme of [...this.own, ...themes.THEMES]) {
      const { base, panels, vscode: colors, smidge: worn } = this.parts(theme);
      if ((panels && full(panels) !== palette) || (worn && fullLook(worn) !== look && this.isOpen(worn))) continue;
      const code = Boolean(base || colors) && (!base || base === active) && equal(sorted(colors ?? {}), sorted(chosen));
      if (code) return { id: theme.id, name: theme.name, code };
      if (panels || worn) found ??= { id: theme.id, name: theme.name, code };
    }
    return found;
  }
  get backTo() {
    const { last } = this.before;
    return last && full(last.to.palette) === full(this.palette) && fullLook(last.to.look) === fullLook(this.look) ? last : null;
  }

  // The few colors of the tiny window that stands for a theme
  picture(theme) {
    const { base, panels, vscode: colors } = this.parts(theme);
    const ready = themes.theme(base);
    const v = { ...ready?.vscode, ...colors, ...(colors && follow(colors, COLORS)) };
    const p = resolve(panels ?? ready?.panels ?? this.palette);
    const pick = (id, instead) => (v[id] ?? p[`dashboard.${instead}`]).slice(0, 7);
    return {
      title: pick('titleBar.activeBackground', 'side'), bar: pick('activityBar.background', 'side'), side: pick('sideBar.background', 'side'), chosen: pick('list.activeSelectionBackground', 'raised'), names: pick('sideBar.foreground', 'soft'),
      tabs: pick('editorGroupHeader.tabsBackground', 'side'), editor: pick('editor.background', 'bg'), text: pick('editor.foreground', 'text'), status: pick('statusBar.background', 'raised'), mark: pick('tab.activeBorderTop', 'tab'), button: pick('button.background', 'main'),
      words: ready ? [ready.code.keyword, ready.code.function, ready.code.string, ready.code.comment] : ['pink', 'cyan', 'gold', 'faint'].map((id) => p[`dashboard.${id}`])
    };
  }
  // null is the classic Smidge, as in wornLook()
  worns(theme) { return smidge.wornLook(this.parts(theme).smidge ?? this.look); }

  // For the dashboard, next to the summary
  get gallery() {
    const { palette, look, on, backTo } = this;
    const card = (t) => ({ id: t.id, name: t.name, look: this.worns(t), picture: this.picture(t) });
    const named = (key, id, list) => list.find((x) => x.id === id)?.name ?? (on && this.parts(this.find(on.id))[key] ? on.name : null);
    return {
      type: 'gallery', themes: themes.THEMES.map((t) => ({ ...card(t), about: t.about })), own: this.own.map(card), on, back: backTo && { name: backTo.name }, vscode: themeName(this.code.activeTheme()),
      wears: {
        panels: { name: named('panels', readyPalette(palette), PRESETS) ?? 'Your own colors', strip: strip(palette) },
        look: { name: named('smidge', readyLook(look), smidge.LOOKS) ?? 'Your own look', look: smidge.wornLook(look) }
      }
    };
  }
  useTheme(id) { return this.alone(() => this.spoken(() => this.use({ id, scope: 'user' }))); }
  themeBack() { return this.alone(() => this.spoken(() => this.back())); }
  // On the dashboard there is no line for answers, so VS Code says what is worth knowing
  async spoken(job) {
    let result;
    try { result = await job(); } catch (error) {
      console.error('Theme Studio:', error);
      result = { ok: false, text: 'That did not work. Please try again.' };
    }
    this.tell();
    if (!result.ok && !result.cancelled) vscode.window.showErrorMessage(result.text);
    else if (result.ok && result.note) vscode.window.showInformationMessage(result.note);
    return result;
  }

  // Checks what the page sent as "what you see now". One bad value and it is refused, so nothing gets lost without a word
  made(raw) {
    if (!isObject(raw)) return null;
    const out = {};
    for (const [key, good] of [['base', (x) => themes.theme(x)?.id], ['panels', checkPalette], ['vscode', check], ['smidge', (x) => smidge.checkLook(x, Infinity)]]) {
      if (raw[key] === undefined || raw[key] === null) continue;
      out[key] = good(raw[key]);
      if (!out[key]) return null;
    }
    return Object.keys(out).length ? out : null;
  }

  // Puts a whole theme on: panels, Smidge and VS Code. First the question, then everything, or nothing
  async use({ id, made, name, scope }) {
    const theme = id === undefined ? this.made(made) : this.find(id);
    if (!theme) return { ok: false, text: id === undefined ? 'This theme could not be read, so nothing was changed.' : 'This theme is not there any more.' };
    if (!SCOPES.includes(scope)) return { ok: false, text: 'Choose first where the colors should go.' };
    const { base, panels, vscode: colors, smidge: look } = this.parts(theme);
    const called = theme.name ?? (typeof name === 'string' && themes.plainName(name) || 'these colors');
    const quoted = theme.name || called !== 'these colors' ? `"${called}"` : called;

    const chosen = colors ?? {};
    const hasCode = Boolean(base || Object.keys(chosen).length);
    const shades = follow(chosen, COLORS);
    const plan = hasCode ? this.code.planApply({ colors: { ...chosen, ...shades }, theme: base, scope }) : null;
    const locked = look && !this.isOpen(look) ? smidge.LOOKS.find((x) => x.id === look.base) : null;
    const stays = locked && `${locked.name} opens at level ${locked.level}, so Smidge keeps the look he has.`;
    const [newPanels, newLook] = [panels && full(panels) !== full(this.palette), look && !locked && fullLook(look) !== fullLook(this.look)];
    const newCode = plan?.ok && !plan.nothing;
    if (!newPanels && !newLook && !newCode) {
      if (plan && !plan.ok) return { ok: false, text: plan.text };
      if (plan) await this.remember(scope, plan.themeId, chosen);
      return this.used(theme, scope, chosen, `${called[0].toUpperCase()}${called.slice(1)} ${theme.name || quoted !== called ? 'is' : 'are'} on already.${stays ? ` ${stays}` : ''}`);
    }

    const hasPaper = Boolean(panels || look);
    const lines = [
      panels && "The dashboard, the Lobby, the Agent Hub and Smidge's panel get its colors.",
      look && !locked && 'Smidge wears its look.', stays,
      ...(newCode ? this.codeLines(plan, chosen, shades, base) : []),
      plan?.nothing && 'VS Code itself wears this already.',
      plan && !plan.ok && `VS Code itself can't change now. ${plan.text}`,
      newCode ? 'You can go back any time: "Back to ..." in the tab Themes, or "Put my old colors back" in Theme Studio.' : 'You can go back any time, with "Back to ..." in the tab Themes.'
    ].filter(Boolean);
    const everywhere = hasPaper ? 'Use it everywhere' : 'Use it in VS Code';
    const only = 'Only the panels and Smidge';
    const buttons = newCode ? [everywhere, ...(hasPaper ? [only] : [])] : [plan && !plan.ok ? only : 'Use it'];
    const pick = await vscode.window.showInformationMessage(`Use ${quoted}?`, { modal: true, detail: lines.join('\n\n') }, ...buttons);
    if (!buttons.includes(pick)) return { ok: false, cancelled: true, text: '' };
    const withCode = newCode && pick !== only;

    const was = { palette: this.palette, look: this.look, before: this.context.globalState.get(BEFORE), choices: withCode ? this.store(scope).get(CHOICES) : null };
    const [{ on }, kept] = [this, this.before];
    const oldTheme = themeName(this.code.activeTheme());
    // Your own colors and look are put aside first, and so is everything the way back needs
    const last = {
      palette: was.palette, look: was.look, ...(on?.code && { id: on.id }), ...(withCode && { code: scope }), name: on?.code || (on && !withCode) ? on.name : [this.gallery.wears.panels.name, withCode && oldTheme].filter(Boolean).join(' and '),
      to: { palette: panels ?? was.palette, look: look && !locked ? look : was.look }
    };
    const undo = async (partly) => {
      await Promise.all([this.save(was.palette), this.wear(was.look, true)]);
      const done = full(this.palette) === full(was.palette) && fullLook(this.look) === fullLook(was.look); // how it is counts, not which write failed
      // Not everything is back: your own colors stay put aside, and "Back to ..." starts from how it is now
      const { code, id, ...panelsOnly } = last;
      const aside = done ? was.before : { ...this.context.globalState.get(BEFORE), last: { ...(partly ? last : panelsOnly), to: { palette: this.palette, look: this.look } } };
      await Promise.resolve(this.context.globalState.update(BEFORE, aside)).catch(() => {});
      this.draft = drafts.panels; // trying again must find everything as it was on the page
      this.draftLook = drafts.look;
      return done;
    };
    const drafts = { panels: this.draft, look: this.draftLook };
    const failed = async (what, text, partly) => ({ ok: false, text: await undo(partly) ? `${what} ${text} Everything is as before.` : `${what} ${text} The panels may still wear the new colors. Press "Reset the panels", or choose a theme again.` });
    try {
      await this.context.globalState.update(BEFORE, { ...kept, ...(!this.knows(was.palette) && newPanels && { palette: was.palette }), ...(!this.knowsLook(was.look) && newLook && { look: was.look }), last });
    } catch (error) {
      console.error('Theme Studio could not remember how it was:', error);
      return { ok: false, text: 'VS Code could not save how it is now, so nothing was changed.' };
    }
    if (newPanels && !(await this.save(panels)).ok) return failed('The panels could not get their colors.', 'VS Code could not save them.');
    if (newLook && !(await this.wear(look)).ok) return failed('Smidge could not change.', 'VS Code could not save his look.');
    let text = '';
    if (withCode) {
      let result;
      try {
        await this.remember(scope, plan.themeId, chosen);
        result = await this.code.apply(plan, { keepMine: true });
      } catch (error) {
        console.error('Theme Studio:', error);
        result = { ok: false, text: 'VS Code could not save your choices.' };
      }
      if (!result.ok) {
        if (!result.partly) await Promise.resolve(this.store(scope).update(CHOICES, was.choices)).catch(() => {});
        return failed('VS Code itself could not change.', result.text.replace(/ ?Nothing was changed\.|, so nothing was changed/, ''), result.partly);
      }
      if (plan.themeHidden) text = ` This project has a theme of its own, so here you still see "${themeName(this.code.activeTheme())}".`;
    }
    const where = withCode ? hasPaper ? 'everywhere now' : 'on in VS Code now' : 'on the panels now';
    return this.used(theme, scope, chosen, `${theme.name || quoted !== called ? `${called} is` : 'These colors are'} ${where}.${text}${stays ? ` ${stays}` : ''}`, [text.trim(), stays].filter(Boolean).join(' '));
  }
  // What was used is no draft any more. Something you changed in the meantime still is
  used(theme, scope, chosen, text, note) {
    const { base, smidge: look } = this.parts(theme);
    if (look && equal(this.draftLook, look)) this.draftLook = null; // also one that is not open yet
    const { draftCode } = this;
    if (draftCode?.scope === scope && (draftCode.base ?? this.code.activeTheme()) === (base ?? this.code.activeTheme()) && equal(sorted(draftCode.colors), sorted(chosen))) this.draftCode = null;
    this.onChange();
    return { ok: true, text, ...(note && { note }) };
  }

  // What the question says about VS Code itself
  codeLines(plan, chosen, shades, base) {
    const [mine, along] = [Object.keys(chosen).length, Object.keys(shades).length];
    const yours = plan.replaced + plan.covered;
    // Nothing is written with this plan. It only tells which colors of the theme you have set yourself, because those win
    const ready = themes.theme(plan.themeId);
    const own = !base || !ready ? null : this.code.planApply({ colors: this.colorsOf(ready), theme: base, scope: plan.scope });
    const over = own?.ok ? own.replaced + own.covered : yours;
    const auto = { 'workbench.preferredDarkColorTheme': 'dark', 'workbench.preferredLightColorTheme': 'light' }[plan.themeKey];
    const git = plan.scope === 'user' ? ', for all projects.' : '. That file can end up in Git, and then others get this too.';
    const now = plan.new + plan.changed + plan.replaced - yours;
    return [
      plan.theme && plan.themeHidden ? `The theme of VS Code changes to "${themeName(plan.themeId)}" in your own settings.` : plan.theme ? `The theme of VS Code changes from "${themeName(plan.oldTheme)}" to "${themeName(plan.themeId)}".` : `VS Code keeps its theme "${themeName(plan.themeId)}".`,
      plan.theme && auto && `VS Code follows the light and dark times of your computer. This changes your theme for the ${auto} time. In the ${auto === 'dark' ? 'light' : 'dark'} time you see the other one.`,
      plan.theme && !auto && plan.themeKey !== PLAIN_THEME && 'VS Code uses high contrast now, so this changes the theme for high contrast.',
      now > 0 && `${number(now, 'color')} of VS Code ${now === 1 ? 'is' : 'are'} added to that theme: ${mine} chosen, ${following(mine, along)}${mine + along > now ? '. The others are there already or stay yours' : ''}.`,
      plan.removed && `${number(plan.removed, 'color')} you added to that theme before ${plan.removed === 1 ? 'is' : 'are'} taken out again. To keep ${plan.removed === 1 ? 'it' : 'them'}, press Cancel and save your colors as a theme of your own first.`,
      over && `You have set ${number(over, 'color')} yourself in your settings. ${over === 1 ? 'It stays' : 'They stay'}, also with this theme.`,
      plan.themeHidden && `This project has a theme of its own, so here you will still see "${themeName(plan.oldTheme)}". In your other projects you see the new one.`,
      `Written to ${plan.where}: ${[plan.theme && `"${plan.themeKey}"`, (now > 0 || plan.removed) && `the part for this theme in "${SETTING}"`].filter(Boolean).join(' and ')}${git} All other settings stay, and your old ones are backed up first.${now > 0 || plan.removed ? ` If you wrote notes (comments) inside "${SETTING}", they get lost.` : ''}`
    ];
  }
  colorsOf(ready) { return Object.fromEntries(COLORS.filter((c) => Object.hasOwn(ready.vscode, c.id)).map((c) => [c.id, ready.vscode[c.id]])); }

  // "Back to ...": how it was before the last theme you used
  async back() {
    const { backTo: last } = this;
    if (!last) return { ok: false, text: 'There is nothing to go back to.' };
    if (last.code && last.id && this.find(last.id)) return this.use({ id: last.id, scope: last.code });
    const code = last.code && this.code.hasBackup(last.code) ? last.code : null;
    if (code) {
      const pick = await vscode.window.showWarningMessage(`Go back to ${last.name}?`, {
        modal: true,
        detail: `The panels and Smidge look like before again.\n\n${this.restoreWords(code)}`
      }, 'Go back');
      if (pick !== 'Go back') return { ok: false, cancelled: true, text: '' };
      const result = await this.restoreNow(code); // the part that can fail comes first
      if (!result.ok) return result;
    }
    const done = [await this.save(last.palette), await this.wear(last.look, true)].every((x) => x.ok);
    if (!done) { // so that trying again is possible
      const now = { palette: last.palette, look: last.look, name: last.name, to: { palette: this.palette, look: this.look } };
      await Promise.resolve(this.context.globalState.update(BEFORE, { ...this.before, last: now })).catch((error) => console.error('Theme Studio:', error));
      this.onChange();
      return { ok: false, text: `${code ? 'VS Code has its old colors back, but the' : 'The'} panels or Smidge could not go back. Please try again.` };
    }
    const { last: gone, ...rest } = this.before;
    const kept = Object.entries(rest).filter(([, x]) => x); // nothing put aside leaves nothing behind
    await Promise.resolve(this.context.globalState.update(BEFORE, kept.length ? Object.fromEntries(kept) : undefined)).catch((error) => console.error('Theme Studio:', error));
    this.onChange();
    return { ok: true, text: `Back to ${last.name}.` };
  }

  // ---------- The list of your own themes ----------
  async keepOwn(change, text) {
    const raw = this.context.globalState.get(themes.KEY); // read now, because another window may have changed it
    const next = change(raw);
    if (!next.ok) return next;
    try {
      await this.context.globalState.update(themes.KEY, next.list.length ? next.list : undefined);
      if (!equal(this.own, themes.cleanOwn(next.list))) throw new Error('the list did not arrive');
    } catch (error) {
      console.error('Theme Studio could not save your themes:', error);
      if (!equal(this.context.globalState.get(themes.KEY), raw)) await Promise.resolve(this.context.globalState.update(themes.KEY, raw)).catch(() => {});
      return { ok: false, text: 'VS Code could not save your list of themes. It is as it was before.' };
    }
    this.onChange();
    return { ok: true, id: next.theme.id, text: text(next.theme.name) };
  }
  saveOwn({ name, made: raw }) {
    const made = this.made(raw);
    if (!made) return { ok: false, text: 'These colors could not be read, so nothing was saved.' };
    if (typeof name !== 'string' || !themes.plainName(name)) return { ok: false, text: 'Type a name first.' };
    return this.keepOwn((list) => themes.addOwn(list, { ...made, name }), (called) => `"${called}" is one of your themes now.`);
  }
  async removeOwn({ id }) {
    const theme = this.own.find((t) => t.id === id);
    if (!theme) return this.keepOwn((list) => themes.removeOwn(list, id), () => ''); // says why not
    const pick = await vscode.window.showWarningMessage(`Delete "${theme.name}"?`, {
      modal: true, detail: 'It goes out of the list of your themes. This can\'t be taken back.\n\nWhat you wear now stays on. To keep a copy, press Cancel and use Export first.'
    }, 'Delete it');
    if (pick !== 'Delete it') return { ok: false, cancelled: true, text: '' };
    return this.keepOwn((list) => themes.removeOwn(list, id), (called) => `"${called}" is deleted.`);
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

  // The ready themes never change, so the page gets them only once
  tellThemes() {
    this.panel?.webview.postMessage({ type: 'studio-themes', themes: themes.THEMES.map((t) => ({ id: t.id, name: t.name, about: t.about, dark: t.dark, look: t.look, worn: this.worns(t), panels: t.panels, vscode: this.colorsOf(t), code: t.code, picture: this.picture(t) })) });
  }

  tell(result) {
    const { on, backTo } = this;
    this.panel?.webview.postMessage({
      type: 'studio-state', palette: this.palette, draft: this.draft, tokens: TOKENS, presets: PRESETS, pairs: PAIRS,
      smidge: { look: this.look, draft: this.draftLook, worn: smidge.wornLook(this.look), parts: smidge.PARTS, looks: smidge.LOOKS, patterns: smidge.PATTERNS, level: this.level() },
      own: this.own.map((t) => ({ ...t, worn: this.worns(t), open: !t.smidge || this.isOpen(t.smidge), picture: this.picture(t) })), on, back: backTo && { name: backTo.name }, wears: this.gallery.wears,
      vscode: this.vscodeState, codeName: themeName(this.code.activeTheme()), tab: this.tab,
      ...(result && { result })
    });
    if (this.panel) this.tab = null;
  }

  async receive(msg) {
    if (msg?.type !== 'studio' || typeof msg.do !== 'string') return;
    if (msg.do === 'ready') {
      this.tellThemes();
      return this.tell();
    }
    if (msg.do === 'draft') { // comes with every change, and is only remembered
      const colors = checkPalette(msg.colors);
      if (colors) this.draft = same(colors, this.palette) ? null : colors;
      const look = smidge.checkLook(msg.look, Infinity); // you may play with a look that opens later. It can't be saved
      if (look) this.draftLook = equal(look, this.look) ? null : look;
      const code = isObject(msg.vscode) && SCOPES.includes(msg.vscode.scope) && check(msg.vscode.colors);
      const base = code && themes.theme(msg.vscode.base)?.id; // you look at another theme than the one VS Code has now
      const other = base && base !== this.code.activeTheme() ? { base } : null;
      if (code) this.draftCode = !other && equal(sorted(code), sorted(this.applied(msg.vscode.scope))) ? null : { scope: msg.vscode.scope, colors: code, ...other };
      return;
    }
    if (msg.do === 'copy' || msg.do === 'paste') return this.clipboard(msg);
    if (!WORK.includes(msg.do)) return;
    if (this.turn) { // one at a time. Of the ones that wait, only the newest of each kind counts
      if (['save', 'look', 'apply', 'use'].includes(msg.do)) this.next.set(msg.do, msg);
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
      use: () => this.use(msg), back: () => this.back(), saveOwn: () => this.saveOwn(msg), removeOwn: () => this.removeOwn(msg),
      copyOwn: () => this.keepOwn((list) => themes.copyOwn(list, msg.id), (called) => `"${called}" is one of your themes now.`),
      renameOwn: () => this.keepOwn((list) => themes.renameOwn(list, msg.id, msg.name), (called) => `It is called "${called}" now.`),
      export: () => this.exportFile(msg), import: () => this.importFile()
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
  async wear(raw, level) { // level: only when he wore it before, so it may come back
    const wrong = level ? null : this.refuses(raw);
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
  async apply({ colors: raw, scope, base }) {
    const chosen = check(raw);
    if (!chosen || (base !== undefined && base !== null && !themes.theme(base))) return { ok: false, text: 'Those colors could not be read, so nothing was changed.' };
    const shades = follow(chosen, COLORS);
    const plan = this.code.planApply({ colors: { ...chosen, ...shades }, theme: base, scope });
    if (!plan.ok) return { ok: false, text: plan.text };
    if (plan.theme) return this.use({ made: { base, vscode: chosen }, name: themes.theme(base).name, scope }); // a new theme for VS Code too, with the question that says so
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
      total && `${mine} you chose, ${following(mine, along)}.${now < total ? ` ${total - now} of these are there already.` : ''}`,
      plan.removed && `${number(plan.removed, 'color')} from last time ${plan.removed === 1 ? 'is' : 'are'} taken out again.`,
      yours && `You have set ${yours} of these yourself before. "Keep mine" leaves ${yours === 1 ? 'it' : 'them'} as ${yours === 1 ? 'it is' : 'they are'}, and then ${number(now - yours, 'other color')} change${now - yours === 1 ? 's' : ''}.`,
      soft && `${number(soft, 'color')} ${soft === 1 ? 'stays' : 'stay'} a bit see-through, so you can still see what is under ${soft === 1 ? 'it' : 'them'}.`,
      plan.hidden && `${number(plan.hidden, 'color')} will not be visible here, because other color settings win over ${plan.hidden === 1 ? 'it' : 'them'}.`,
      `Where: ${plan.where}${scope === 'user' ? ', for all projects.' : '. That file can end up in Git, and then others get these colors too.'}`,
      `Only the setting "${SETTING}" is written, and only its part for the theme "${themeName(plan.themeId)}". Your theme and all other settings stay. If you wrote notes (comments) inside that setting, they get lost.`,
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
      detail: `${this.restoreWords(scope)}\n\nThe panels of smidge.vscode and Smidge stay as they are.`
    }, 'Put them back');
    if (pick !== 'Put them back') return { ok: false, cancelled: true, text: '' };
    return this.restoreNow(scope);
  }
  restoreWords(scope) { return `Everything Theme Studio changed in ${scope === 'user' ? 'your own VS Code settings' : 'the settings of this project'} goes back to how it was before: the theme of VS Code, and all colors you added. What you changed yourself since then stays.`; }
  async restoreNow(scope) {
    const result = await this.code.restore(scope);
    if (!result.ok) return { ok: false, text: result.text };
    await Promise.resolve(this.store(scope).update(CHOICES, undefined)).catch((error) => console.error('Theme Studio:', error));
    if (this.draftCode?.scope === scope) this.draftCode = null;
    this.onChange();
    return { ok: true, text: result.text };
  }

  // Both files are only ever touched after you chose them in a window
  // A whole theme (format 2), or only the colors of the panels (format 1, which older versions open too)
  async exportFile({ id, made, colors: raw, name }) {
    const colors = raw === undefined ? null : checkPalette(raw);
    const theme = raw !== undefined ? null : id === undefined ? this.made(made) : this.find(id);
    if (!colors && !theme) return { ok: false, text: 'Those colors could not be read, so there is no file.' };
    const title = theme?.name ?? (typeof name === 'string' ? themes.plainName(name) : '');
    const file = theme && title ? `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'my-theme'}.json` : theme ? 'my-theme.json' : 'my-arcade-colors.json';
    const defaultUri = vscode.Uri.file(path.join(os.homedir(), file));
    const place = await vscode.window.showSaveDialog({ title: 'Export your colors', saveLabel: 'Export', defaultUri, filters: FILE_TYPE });
    if (!place) return { ok: false, cancelled: true, text: '' };
    const called = title || path.basename(place.fsPath || '', '.json');
    await vscode.workspace.fs.writeFile(place, Buffer.from(theme ? themes.writeTheme({ ...theme, name: called }) : writeFile(colors, called)));
    return { ok: true, text: 'Exported. You can give this file to a friend.' };
  }

  // What is in the file is only shown. Nothing is kept or put on before you say so
  async importFile() {
    const [place] = (await vscode.window.showOpenDialog({ title: 'Import a theme', openLabel: 'Import', canSelectMany: false, filters: FILE_TYPE })) || [];
    if (!place) return { ok: false, cancelled: true, text: '' };
    const wrong = { ok: false, text: 'There are no colors in that file that Theme Studio can use. Nothing was changed.' };
    if ((await vscode.workspace.fs.stat(place)).size > themes.MAX_FILE * 4) return wrong; // letters can be up to four bytes long
    const file = themes.openTheme(Buffer.from(await vscode.workspace.fs.readFile(place)).toString('utf8'));
    if (!file?.usable) return wrong;
    const { panels, vscode: colors, usable, left, ...rest } = file;
    if (panels && this.draft && !same(this.draft, panels)) {
      const pick = await vscode.window.showWarningMessage('Replace the colors you have not saved yet?', {
        modal: true, detail: `The colors of "${file.name}" take their place in Theme Studio. The colors you saved before stay until you press Save.`
      }, 'Replace them');
      if (pick !== 'Replace them') return { ok: false, cancelled: true, text: '' };
    }
    if (panels) this.draft = same(panels, this.palette) ? null : panels;
    return { ok: true, text: `This is "${file.name}". Nothing is changed yet.`, name: file.name, ...(panels && { colors: panels }), file: { ...rest, ...(panels && { panels }), ...(colors && { vscode: colors }), left } };
  }

  html(webview) {
    const nonce = crypto.randomBytes(16).toString('base64');
    const media = (name) => webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', name));
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'">
${['look.css', 'studio.css'].map((s) => `<link rel="stylesheet" href="${media(s)}">`).join('\n')}
<title>Theme Studio</title>
</head>
<body data-place="studio" data-arcade="${media('arcade.css')}" data-look="${media('look.css')}" data-companion="${media('companion.css')}" data-code="${media('studio-code.css')}"${this.lookTag}>
<main id="app"></main>
${['font.js', 'mascot.js', 'palette.js', 'shades.js', 'theme-card.js', 'studio-colors.js', 'studio-boards.js', 'studio-themes.js', 'studio.js'].map((s) => `<script nonce="${nonce}" src="${media(s)}"></script>`).join('\n')}
</body>
</html>`;
  }
}

module.exports = { Studio };
