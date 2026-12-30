// Tests for the ready themes (src/themes.js, tools/build-themes.js, themes/), for your own themes and for theme files.
// First the colors: everything has to be readable and to be told apart. Then what a stranger's file may never do.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');
const { ROOT, part, temp } = require('./fake-vscode');
const P = require(path.join(ROOT, 'src', 'palette'));
const W = require(path.join(ROOT, 'src', 'workbench'));
const L = require(path.join(ROOT, 'src', 'smidge-look'));

const T = part('themes.js');
const go = T ? test : test.skip;
const read = (...names) => fs.readFileSync(path.join(ROOT, ...names), 'utf8');
const text = (x) => JSON.stringify(x);
const copy = (x) => JSON.parse(text(x));
const NAMES = ['Midnight Arcade', 'Neon Circuit', 'Retro Terminal', 'Sakura', 'Arctic', 'Ember', 'Forest', 'Minimal Dark', 'Minimal Light'];
const slug = (theme) => theme.id.replace(/^smidge-/, '');
const fileOf = (theme) => `smidge-${slug(theme)}.json`;
const official = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'vscode-colors.json'), 'utf8')).colors;

// ---------- Colors ----------
const rgba = (x) => { const d = x.slice(1), all = d.length < 6 ? [...d].map((c) => c + c).join('') : d; return [0, 2, 4, 6].map((i) => (i < all.length ? parseInt(all.slice(i, i + 2), 16) : 255)); };
// What you see when a color, maybe see-through, lies on others. The last one is the lowest
function seen(...layers) {
  return layers.map(rgba).reduceRight((under, [r, g, b, a]) => [r, g, b].map((c, i) => c * (a / 255) + under[i] * (1 - a / 255)), [0, 0, 0]);
}
const linear = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (rgb) => { const [r, g, b] = rgb.map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// OKLab: how far two colors are apart for the eye. 0.02 can just be seen, black and white are 1 apart
function lab(rgb, eyes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
  const plain = rgb.map(linear), [r, g, b] = eyes.map((row) => Math.min(1, Math.max(0, row[0] * plain[0] + row[1] * plain[1] + row[2] * plain[2])));
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
// How people see who mix up red and green (Machado, Oliveira and Fernandes, 2009, the strongest form)
const EYES = {
  'most people': undefined,
  'without red': [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  'without green': [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]]
};
const apart = (a, b, eyes) => Math.hypot(...lab(a, EYES[eyes]).map((x, i) => x - lab(b, EYES[eyes])[i]));
const strength = (rgb) => Math.hypot(...lab(rgb).slice(1)); // 0 is gray, 0.3 is as loud as a screen can be

test('the sums in this file are right', () => {
  assert.equal(ratio([0, 0, 0], [255, 255, 255]).toFixed(1), '21.0');
  assert.equal(ratio(seen('#767676'), seen('#fff')).toFixed(2), '4.54');
  assert.deepEqual(seen('#ffffff80', '#000').map(Math.round), [128, 128, 128]);
  assert.ok(Math.abs(apart([0, 0, 0], [255, 255, 255], 'most people') - 1) < 0.001);
  // This red and this green are the usual example of colors that some people can't tell apart
  assert.ok(apart(seen('#a05050'), seen('#6e6e3a'), 'without green') < apart(seen('#a05050'), seen('#6e6e3a'), 'most people') / 2);
});

// ---------- The list ----------
// The built theme as VS Code would read it, made from the real file
const themeFile = (theme) => JSON.parse(read('themes', fileOf(theme)));
const each = (title, look) => go(title, () => {
  const wrong = [];
  for (const theme of T.THEMES) {
    let file;
    try { file = themeFile(theme); } catch (error) { wrong.push(`${theme.name}: ${error.message.split('\n')[0]}`); continue; }
    look(theme, file, (what) => wrong.push(`${theme.name}: ${what}`));
  }
  assert.deepEqual(wrong, []); // all of them at once, so nobody has to repair them one by one
});

go('there are nine themes, with the names the owner asked for', () => {
  assert.deepEqual(T.THEMES.map((t) => t.name), NAMES);
  for (const t of T.THEMES) {
    assert.equal(slug(t), t.name.toLowerCase().replace(/ /g, '-'));
    assert.ok(typeof t.about === 'string' && t.about.length >= 8 && t.about.length <= 90, `${t.name}: ${t.about}`);
    assert.doesNotMatch(t.about, /\p{Extended_Pictographic}|!|#[0-9a-f]{3}/iu, t.name);
    assert.equal(typeof t.dark, 'boolean', t.name);
    for (const key of ['panels', 'vscode', 'code', 'look']) assert.ok(t[key] && typeof t[key] === 'object', `${t.name}: ${key}`);
  }
  assert.equal(new Set(T.THEMES.map((t) => t.about)).size, 9);
  assert.deepEqual([T.THEMES.find((t) => t.name === 'Minimal Dark').dark, T.THEMES.find((t) => t.name === 'Minimal Light').dark], [true, false]);
});

go('the colors of our own panels are complete, known and readable', () => {
  const wrong = [];
  for (const { name, panels } of T.THEMES) {
    const kept = P.checkPalette(panels);
    if (!kept) { wrong.push(`${name}: not a palette`); continue; }
    for (const [id, color] of Object.entries(panels)) {
      if (!P.TOKENS.some((t) => t.id === id)) wrong.push(`${name}: ${id} is unknown`);
      else if (P.resolve(panels)[id] !== P.hex(color)) wrong.push(`${name}: ${id} gets lost`);
    }
    for (const pair of P.problems(panels)) wrong.push(`${name}: ${pair.name} is ${pair.ratio.toFixed(2)}, not ${pair.min}`);
    // A shade that is left out would stay the purple one of today
    for (const t of P.TOKENS) if (t.follows && !t.like && kept[t.follows] && !Object.hasOwn(panels, t.id)) wrong.push(`${name}: ${t.follows} is changed, but ${t.id} is not`);
  }
  assert.deepEqual(wrong, []);
});

go('every Smidge in a theme is a real look that is open from the start', () => {
  for (const { name, look } of T.THEMES) {
    assert.ok(L.checkLook(look, 1), `${name}: ${text(look)}`);
    assert.deepEqual(L.cleanLook(look), { base: look.base, pattern: look.pattern ?? L.cleanLook(look).pattern, colors: look.colors ?? {} }, `${name}: something of the look gets lost`);
  }
});

go('the colors for VS Code are official ones, and Theme Studio takes them', () => {
  const wrong = [], ours = new Map(W.COLORS.map((c) => [c.id, c]));
  for (const { name, vscode } of T.THEMES) for (const [id, color] of Object.entries(vscode)) {
    if (!official[id]) wrong.push(`${name}: VS Code has no ${id}`);
    else if (official[id].deprecated) wrong.push(`${name}: ${id} is old, VS Code asks for another one`);
    if (ours.has(id) && W.color(color, ours.get(id).alpha) !== String(color).toLowerCase()) wrong.push(`${name}: ${id} ${color} becomes ${W.color(color, ours.get(id).alpha)}`);
  }
  assert.deepEqual(wrong, []);
});

// ---------- The files ----------
each('every file is a real color theme, and nothing else is in it', (theme, file, wrong) => {
  const extra = Object.keys(file).filter((k) => !['$schema', 'name', 'type', 'semanticHighlighting', 'semanticTokenColors', 'colors', 'tokenColors'].includes(k));
  if (extra.length) wrong(`${extra} does not belong in a theme`);
  if (file.$schema !== undefined && file.$schema !== 'vscode://schemas/color-theme') wrong(`$schema ${file.$schema}`);
  if (file.type !== (theme.dark ? 'dark' : 'light')) wrong(`type ${file.type}`);
  if (file.semanticHighlighting !== true) wrong('semanticHighlighting is off');
  if (!String(file.name).includes(theme.name)) wrong(`it is called ${file.name}`);
  for (const [id, color] of Object.entries(file.colors ?? {})) {
    if (!official[id] || official[id].deprecated) wrong(`colors: ${id} is not a color of VS Code`);
    if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color)) wrong(`${id}: ${color}`);
    else if (official[id]?.seeThrough && rgba(color)[3] === 255) wrong(`${id} hides what is under it`);
  }
  for (const [id, color] of Object.entries(theme.vscode)) if (String(file.colors[id]).toLowerCase() !== String(color).toLowerCase()) wrong(`${id} is ${color} in the list, but ${file.colors[id]} in the file`);
  if (!Array.isArray(file.tokenColors) || file.tokenColors.length < 10) return wrong('no colors for code');
  for (const rule of file.tokenColors) {
    const s = rule.settings ?? {};
    if (Object.keys(rule).some((k) => !['name', 'scope', 'settings'].includes(k)) || Object.keys(s).some((k) => !['foreground', 'fontStyle'].includes(k))) wrong(`odd rule ${text(rule)}`);
    if (s.foreground !== undefined && !/^#[0-9a-f]{6}$/i.test(s.foreground)) wrong(`${rule.scope}: ${s.foreground}`);
    if (s.fontStyle !== undefined && !/^(|(italic|bold|underline|strikethrough)( (italic|bold|underline|strikethrough))*)$/.test(s.fontStyle)) wrong(`${rule.scope}: ${s.fontStyle}`);
    if (![rule.scope].flat().every((x) => typeof x === 'string' && x.trim())) wrong(`a rule without a scope: ${text(rule)}`);
  }
});

// What a missing one of these would show is the plain gray and blue of VS Code, in the middle of the theme
const MUST_BE_THERE = `foreground descriptionForeground errorForeground focusBorder icon.foreground editor.background editor.foreground editorCursor.foreground editor.lineHighlightBackground editorLineNumber.foreground editorLineNumber.activeForeground editor.selectionBackground editor.inactiveSelectionBackground
  editor.findMatchBackground editor.findMatchHighlightBackground editorBracketMatch.background editorBracketMatch.border editorWhitespace.foreground editorIndentGuide.background1 editorIndentGuide.activeBackground1 editorWidget.background editorSuggestWidget.background editorSuggestWidget.selectedBackground editorHoverWidget.background
  editorError.foreground editorWarning.foreground editorInfo.foreground editorBracketHighlight.foreground1 editorBracketHighlight.foreground2 editorBracketHighlight.foreground3 editorGutter.addedBackground editorGutter.modifiedBackground editorGutter.deletedBackground diffEditor.insertedTextBackground diffEditor.removedTextBackground
  sideBar.background sideBar.foreground sideBarSectionHeader.background sideBarSectionHeader.foreground sideBarTitle.foreground list.activeSelectionBackground list.activeSelectionForeground list.inactiveSelectionBackground list.hoverBackground list.highlightForeground tree.indentGuidesStroke
  activityBar.background activityBar.foreground activityBar.inactiveForeground activityBar.activeBorder activityBarBadge.background activityBarBadge.foreground tab.activeBackground tab.activeForeground tab.inactiveBackground tab.inactiveForeground tab.border editorGroupHeader.tabsBackground
  titleBar.activeBackground titleBar.activeForeground titleBar.inactiveBackground titleBar.inactiveForeground statusBar.background statusBar.foreground statusBar.noFolderBackground statusBar.debuggingBackground statusBar.debuggingForeground statusBarItem.remoteBackground statusBarItem.remoteForeground
  panel.background panel.border panelTitle.activeForeground panelTitle.activeBorder panelTitle.inactiveForeground terminal.background terminal.foreground terminalCursor.foreground terminal.selectionBackground button.background button.foreground button.hoverBackground button.secondaryBackground button.secondaryForeground
  input.background input.foreground input.border input.placeholderForeground dropdown.background dropdown.foreground badge.background badge.foreground menu.background menu.foreground menu.selectionBackground menu.selectionForeground quickInput.background quickInput.foreground notifications.background notifications.foreground
  gitDecoration.addedResourceForeground gitDecoration.modifiedResourceForeground gitDecoration.deletedResourceForeground gitDecoration.untrackedResourceForeground gitDecoration.ignoredResourceForeground gitDecoration.conflictingResourceForeground textLink.foreground scrollbarSlider.background`.trim().split(/\s+/);
const COLOR_WORDS = ['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'];
const ANSI = COLOR_WORDS.flatMap((c) => [`terminal.ansi${c}`, `terminal.ansiBright${c}`]);
test('the lists in this test only name real colors', () => { assert.deepEqual([...MUST_BE_THERE, ...ANSI].filter((id) => !official[id]), []); });
each('no important place is left to the plain colors of VS Code', (theme, file, wrong) => {
  const missing = [...MUST_BE_THERE, ...ANSI].filter((id) => !file.colors[id]);
  if (missing.length) wrong(`not there: ${missing.join(' ')}`);
});

// ---------- Readable ----------
// [words, what they stand on, how much, the layers under it]
const ON = [
  ...['editor.foreground', 'editorLineNumber.activeForeground'].map((x) => [x, 'editor.background', 4.5]), ['editorLineNumber.foreground', 'editor.background', 3], ['editorCursor.foreground', 'editor.background', 3],
  ['editor.foreground', 'editor.lineHighlightBackground', 4.5, 'editor.background'], ['editor.foreground', 'editor.selectionBackground', 4.5, 'editor.background'], ['editor.foreground', 'editor.inactiveSelectionBackground', 4.5, 'editor.background'],
  ['editor.foreground', 'editor.findMatchBackground', 4.5, 'editor.background'], ['editor.foreground', 'editor.findMatchHighlightBackground', 4.5, 'editor.background'], ['editor.foreground', 'diffEditor.insertedTextBackground', 4.5, 'editor.background'], ['editor.foreground', 'diffEditor.removedTextBackground', 4.5, 'editor.background'],
  ['editorError.foreground', 'editor.background', 3], ['editorWarning.foreground', 'editor.background', 3], ['editorInfo.foreground', 'editor.background', 3], ['textLink.foreground', 'editor.background', 4.5],
  ...['foreground', 'descriptionForeground', 'errorForeground'].flatMap((x) => [[x, 'sideBar.background', 4.5], [x, 'editor.background', 4.5]]),
  ['editorWidget.foreground', 'editorWidget.background', 4.5], ['editorSuggestWidget.foreground', 'editorSuggestWidget.background', 4.5], ['editorSuggestWidget.selectedForeground', 'editorSuggestWidget.selectedBackground', 4.5, 'editorSuggestWidget.background'], ['editorSuggestWidget.highlightForeground', 'editorSuggestWidget.background', 4.5], ['editorHoverWidget.foreground', 'editorHoverWidget.background', 4.5],
  ['sideBar.foreground', 'sideBar.background', 4.5], ['sideBarTitle.foreground', 'sideBar.background', 4.5], ['sideBarSectionHeader.foreground', 'sideBarSectionHeader.background', 4.5, 'sideBar.background'],
  ['list.activeSelectionForeground', 'list.activeSelectionBackground', 4.5, 'sideBar.background'], ['list.inactiveSelectionForeground', 'list.inactiveSelectionBackground', 4.5, 'sideBar.background'], ['list.hoverForeground', 'list.hoverBackground', 4.5, 'sideBar.background'], ['list.focusForeground', 'list.focusBackground', 4.5, 'sideBar.background'], ['list.highlightForeground', 'sideBar.background', 4.5],
  ['sideBar.foreground', 'list.hoverBackground', 4.5, 'sideBar.background'], ['activityBar.foreground', 'activityBar.background', 3], ['activityBar.inactiveForeground', 'activityBar.background', 3], ['activityBar.activeBorder', 'activityBar.background', 3], ['activityBarBadge.foreground', 'activityBarBadge.background', 4.5],
  ['tab.activeForeground', 'tab.activeBackground', 4.5], ['tab.inactiveForeground', 'tab.inactiveBackground', 4.5], ['tab.hoverForeground', 'tab.hoverBackground', 4.5, 'tab.inactiveBackground'], ['breadcrumb.foreground', 'editor.background', 3],
  ['titleBar.activeForeground', 'titleBar.activeBackground', 4.5], ['titleBar.inactiveForeground', 'titleBar.inactiveBackground', 3], ['commandCenter.foreground', 'commandCenter.background', 4.5, 'titleBar.activeBackground'],
  ['statusBar.foreground', 'statusBar.background', 4.5], ['statusBar.foreground', 'statusBarItem.hoverBackground', 4.5, 'statusBar.background'], ['statusBar.debuggingForeground', 'statusBar.debuggingBackground', 4.5], ['statusBarItem.remoteForeground', 'statusBarItem.remoteBackground', 4.5], ['statusBarItem.errorForeground', 'statusBarItem.errorBackground', 4.5], ['statusBarItem.warningForeground', 'statusBarItem.warningBackground', 4.5], ['statusBarItem.prominentForeground', 'statusBarItem.prominentBackground', 4.5, 'statusBar.background'],
  ['panelTitle.activeForeground', 'panel.background', 4.5], ['panelTitle.inactiveForeground', 'panel.background', 4.5], ['terminal.foreground', 'terminal.background', 4.5], ['terminal.foreground', 'terminal.selectionBackground', 4.5, 'terminal.background'], ['terminalCursor.foreground', 'terminal.background', 3],
  ['button.foreground', 'button.background', 4.5], ['button.foreground', 'button.hoverBackground', 4.5], ['button.secondaryForeground', 'button.secondaryBackground', 4.5], ['button.secondaryForeground', 'button.secondaryHoverBackground', 4.5], ['input.foreground', 'input.background', 4.5], ['input.placeholderForeground', 'input.background', 3],
  ['inputOption.activeForeground', 'inputOption.activeBackground', 4.5, 'input.background'], ['dropdown.foreground', 'dropdown.background', 4.5], ['badge.foreground', 'badge.background', 4.5], ['checkbox.foreground', 'checkbox.background', 3], ['menu.foreground', 'menu.background', 4.5], ['menu.selectionForeground', 'menu.selectionBackground', 4.5, 'menu.background'],
  ['quickInput.foreground', 'quickInput.background', 4.5], ['quickInputList.focusForeground', 'quickInputList.focusBackground', 4.5, 'quickInput.background'], ['notifications.foreground', 'notifications.background', 4.5], ['notificationLink.foreground', 'notifications.background', 4.5],
  ...['added', 'modified', 'deleted', 'untracked', 'conflicting', 'renamed'].map((x) => [`gitDecoration.${x}ResourceForeground`, 'sideBar.background', 4.5]), ['gitDecoration.ignoredResourceForeground', 'sideBar.background', 3],
  ...[1, 2, 3, 4, 5, 6].map((n) => [`editorBracketHighlight.foreground${n}`, 'editor.background', 4.5]), ['focusBorder', 'editor.background', 3], ['focusBorder', 'sideBar.background', 3]
];
each('words can be read everywhere in VS Code', (theme, { colors }, wrong) => {
  for (const [front, back, min, under] of ON) {
    if (!colors[front] || !colors[back] || (under && !colors[under])) continue; // the list above says what has to be there
    const below = seen(colors[back], ...(under ? [colors[under]] : [])), hexBelow = `#${below.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
    const is = ratio(seen(colors[front], hexBelow), below);
    if (is < min) wrong(`${front} on ${back} is ${is.toFixed(2)}, not ${min}`);
  }
});

// Notes for people: comments, the notes above a Python function, and quotes in Markdown
const isDim = (scope) => /^(comment|punctuation\.definition\.comment|string\.quoted\.docstring|markup\.quote)/.test(scope.trim().split(/\s+/).at(-1));
each('code can be read, also in the line you are in and when it is selected', (theme, { colors, tokenColors, semanticTokenColors = {} }, wrong) => {
  const words = tokenColors.filter((r) => r.settings.foreground).map((r) => [[r.scope].flat(), r.settings.foreground]);
  for (const [name, x] of Object.entries(semanticTokenColors)) { const color = typeof x === 'string' ? x : x.foreground; if (color) words.push([[name], color]); }
  for (const [scopes, color] of words) {
    const dim = scopes.every(isDim);
    for (const [where, min] of [[[colors['editor.background']], dim ? 3 : 4.5], [[colors['editor.lineHighlightBackground'], colors['editor.background']], dim ? 3 : 4.5], [[colors['editor.selectionBackground'], colors['editor.background']], dim ? 2 : 3]]) {
      if (where.some((x) => !x)) continue;
      const is = ratio(seen(color), seen(...where));
      if (is < min) wrong(`${scopes[0]} ${color} is ${is.toFixed(2)}, not ${min}${where.length > 1 ? ` on ${where[0]}` : ''}`);
    }
  }
});

each('all 16 colors of the terminal can be read and told apart', (theme, { colors }, wrong) => {
  const back = colors['terminal.background'] ?? colors['panel.background'];
  for (const id of ANSI.filter((x) => colors[x])) {
    const min = /Black|White/.test(id) ? 3 : 4.5, is = ratio(seen(colors[id]), seen(back));
    if (is < min) wrong(`${id} is ${is.toFixed(2)}, not ${min}`);
  }
  const plain = COLOR_WORDS.slice(1, 7);
  for (const [i, a] of plain.entries()) {
    for (const b of plain.slice(i + 1)) for (const bright of ['', 'Bright']) {
      const [x, y] = [a, b].map((c) => colors[`terminal.ansi${bright}${c}`]);
      if (x && y && apart(seen(x), seen(y), 'most people') < 0.05) wrong(`${bright}${a} and ${bright}${b} look the same: ${x} ${y}`);
    }
    const [x, y] = ['', 'Bright'].map((bright) => colors[`terminal.ansi${bright}${a}`]);
    if (x && y && text(seen(x)) === text(seen(y))) wrong(`${a} is as bright as Bright${a}`);
  }
});

// Red and green mean "wrong" and "good" all over VS Code, and about one man in twelve mixes them up
each('signs with a meaning can be told apart, also by people who mix up red and green', (theme, { colors }, wrong) => {
  const editor = colors['editor.background'];
  const pairs = [
    ['terminal.ansiRed', 'terminal.ansiGreen', 0.08], ['terminal.ansiBrightRed', 'terminal.ansiBrightGreen', 0.08], ['terminal.ansiYellow', 'terminal.ansiGreen', 0.035],
    ['gitDecoration.addedResourceForeground', 'gitDecoration.deletedResourceForeground', 0.08], ['gitDecoration.untrackedResourceForeground', 'gitDecoration.deletedResourceForeground', 0.08], ['gitDecoration.modifiedResourceForeground', 'gitDecoration.deletedResourceForeground', 0.05], ['gitDecoration.modifiedResourceForeground', 'gitDecoration.addedResourceForeground', 0.05],
    ['editorGutter.addedBackground', 'editorGutter.deletedBackground', 0.08], ['editorGutter.addedBackground', 'editorGutter.modifiedBackground', 0.05],
    ['editorError.foreground', 'editorWarning.foreground', 0.05], ['editorError.foreground', 'editorInfo.foreground', 0.05], ['editorWarning.foreground', 'editorInfo.foreground', 0.05],
    ['diffEditor.insertedTextBackground', 'diffEditor.removedTextBackground', 0.03], ['editor.findMatchBackground', 'editor.findMatchHighlightBackground', 0.03],
    ['editorBracketHighlight.foreground1', 'editorBracketHighlight.foreground2', 0.05], ['editorBracketHighlight.foreground2', 'editorBracketHighlight.foreground3', 0.05], ['editorBracketHighlight.foreground1', 'editorBracketHighlight.foreground3', 0.05]
  ];
  for (const [a, b, min] of pairs) for (const eyes of Object.keys(EYES)) {
    if (!colors[a] || !colors[b]) continue;
    const is = apart(seen(colors[a], editor), seen(colors[b], editor), eyes);
    if (is < min) wrong(`${a} and ${b} for ${eyes}: ${is.toFixed(3)}, not ${min}`);
  }
  // These have to be seen at all
  for (const id of ['editor.selectionBackground', 'editor.findMatchBackground', 'editor.findMatchHighlightBackground', 'diffEditor.insertedTextBackground', 'diffEditor.removedTextBackground']) {
    if (colors[id] && apart(seen(colors[id], editor), seen(editor), 'most people') < 0.03) wrong(`${id} can't be seen`);
  }
});

// ---------- Code words ----------
const WORDS = {
  comment: 'comment.line.double-slash.js', string: 'string.quoted.single.js', number: 'constant.numeric.decimal.js', 'true and null': 'constant.language.boolean.true.js', 'if and return': 'keyword.control.conditional.js', const: 'storage.type.js', 'function name': 'entity.name.function.js',
  'TypeScript type': 'entity.name.type.ts', 'HTML tag': 'entity.name.tag.html', 'HTML attribute': 'entity.other.attribute-name.html', 'CSS property': 'support.type.property-name.css', 'CSS value': 'support.constant.property-value.css', 'CSS color': 'constant.other.color.rgb-value.hex.css', 'CSS class': 'entity.other.attribute-name.class.css',
  'JSON key': 'support.type.property-name.json', 'Markdown heading': 'markup.heading.markdown', 'Markdown bold': 'markup.bold.markdown', 'Markdown italic': 'markup.italic.markdown', 'Markdown code': 'markup.inline.raw.string.markdown', 'Markdown link': 'markup.underline.link.markdown',
  'Python def': 'storage.type.function.python', 'Python decorator': 'entity.name.function.decorator.python', 'Python self': 'variable.language.special.self.python', 'wrong code': 'invalid.illegal'
};
function colorOf(scope, rules) { // the longest rule wins, and of two the later one
  let best = -1, found = {};
  for (const { scope: list, settings } of rules) for (const one of [list].flat().flatMap((x) => x.split(',')).map((x) => x.trim().split(/\s+/).at(-1))) {
    if ((scope === one || scope.startsWith(`${one}.`)) && one.length >= best) { best = one.length; found = { ...found, ...settings }; }
  }
  return found;
}
each('all usual languages have colors, and the important words differ', (theme, { tokenColors, colors }, wrong) => {
  const is = Object.fromEntries(Object.entries(WORDS).map(([what, scope]) => [what, colorOf(scope, tokenColors)]));
  for (const [what, s] of Object.entries(is)) if (!s.foreground && !s.fontStyle) wrong(`${what} has no color`);
  if (!/bold/.test(is['Markdown bold'].fontStyle)) wrong('bold text in Markdown is not bold');
  if (!/italic/.test(is['Markdown italic'].fontStyle)) wrong('italic text in Markdown is not italic');
  const all = Object.values(is).map((s) => s.foreground?.toLowerCase()).filter(Boolean);
  const wanted = /^Minimal|Retro/.test(theme.name) ? 3 : 5;
  if (new Set(all).size < wanted) wrong(`only ${new Set(all).size} different colors for code`);
  const dim = is.comment.foreground;
  for (const other of ['string', 'if and return', 'function name']) if (dim && is[other].foreground && apart(seen(dim), seen(is[other].foreground), 'most people') < 0.06) wrong(`a comment looks like ${other}`);
  if (dim && ratio(seen(dim), seen(colors['editor.background'])) > ratio(seen(colors['editor.foreground']), seen(colors['editor.background']))) wrong('comments are louder than the code');
});

// ---------- Character ----------
const BIG = ['editor.background', 'sideBar.background', 'panel.background', 'terminal.background', 'activityBar.background', 'editorGroupHeader.tabsBackground', 'titleBar.activeBackground'];
each('large areas are calm, and dark is dark', (theme, { colors }, wrong) => {
  const most = theme.name.startsWith('Minimal') ? 0.02 : 0.08;
  for (const id of BIG.filter((x) => colors[x])) {
    const c = seen(colors[id], colors['editor.background']), loud = strength(c), [light] = lab(c);
    if (loud > most) wrong(`${id} ${colors[id]} is loud: ${loud.toFixed(3)}, not ${most}`);
    if (theme.dark ? light > 0.4 : light < 0.85) wrong(`${id} ${colors[id]} is not ${theme.dark ? 'dark' : 'light'}`);
    if (['#000000', '#ffffff'].includes(colors[id].toLowerCase()) && theme.dark && id === 'editor.background') wrong('pure black is hard on the eyes');
  }
  if (P.resolve(theme.panels)['dashboard.side'] && (lab(seen(P.resolve(theme.panels)['dashboard.side']))[0] < 0.5) !== theme.dark) wrong('our own panels are dark where VS Code is light, or the other way round');
});

go('every theme has a character of its own', () => {
  const files = T.THEMES.map(themeFile);
  for (const [i, a] of files.entries()) for (const [j, b] of files.entries()) if (i < j) {
    const same = ['editor.background', 'sideBar.background', 'statusBar.background', 'button.background', 'activityBarBadge.background', 'editorCursor.foreground', 'tab.activeForeground', 'terminal.ansiBlue'].filter((id) => a.colors[id] && a.colors[id] === b.colors[id]);
    assert.ok(same.length <= 3, `${NAMES[i]} and ${NAMES[j]} share ${same}`);
    const far = ['editor.background', 'button.background', 'editorCursor.foreground', 'editor.foreground'].reduce((sum, id) => sum + (a.colors[id] && b.colors[id] ? apart(seen(a.colors[id]), seen(b.colors[id]), 'most people') : 0), 0);
    assert.ok(far > 0.12, `${NAMES[i]} and ${NAMES[j]} look nearly the same (${far.toFixed(3)})`);
  }
  assert.ok(new Set(T.THEMES.map((t) => text(L.resolveLook(t.look)))).size >= 6, 'too many themes with the same Smidge');
  // Midnight Arcade is close to the look of today
  const old = JSON.parse(read('themes', 'cursed-arcade-color-theme.json')).colors;
  for (const id of ['editor.background', 'sideBar.background', 'editor.foreground']) assert.ok(apart(seen(old[id]), seen(files[0].colors[id]), 'most people') < 0.1, `Midnight Arcade: ${id} is far from today`);
});

// ---------- package.json ----------
go('VS Code finds all nine themes, and the old one is still the first', () => {
  const { themes } = JSON.parse(read('package.json')).contributes;
  assert.deepEqual(themes[0], { id: 'Cursed Arcade', label: 'smidge.vscode', uiTheme: 'vs-dark', path: './themes/cursed-arcade-color-theme.json' });
  assert.deepEqual(themes.slice(1), T.THEMES.map((t) => ({ id: `smidge-${slug(t)}`, label: `smidge: ${t.name}`, uiTheme: t.dark ? 'vs-dark' : 'vs', path: `./themes/${fileOf(t)}` })));
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'themes')).sort(), themes.map((t) => path.basename(t.path)).sort(), 'files that nobody uses, or that are missing');
  for (const t of themes) assert.ok(fs.statSync(path.join(ROOT, t.path)).size < 60000, t.path);
});

// ---------- tools/build-themes.js ----------
// The tool runs right here, in a copy of the project. Starting process.execPath could open a window when VS Code itself runs the tests
async function build(dir, ...args) {
  const file = path.join(dir, 'tools', 'build-themes.js'), said = [];
  const stop = new Error('exit'), main = { exports: {}, filename: file, id: '.' };
  const pretend = { ...process, argv: [process.execPath, file, ...args], env: { ...process.env }, exitCode: undefined, platform: process.platform, cwd: () => dir, stdout: { write: (x) => said.push(String(x)) }, stderr: { write: (x) => said.push(String(x)) }, exit(code) { pretend.exitCode = code ?? pretend.exitCode; throw stop; }, on() { return pretend; } };
  const log = (...x) => { said.push(x.map(String).join(' ')); };
  const need = createRequire(file), load = Object.assign((name) => { const x = need(name); return /^(node:)?fs$/.test(name) ? { ...x, writeSync: (fd, y) => said.push(String(y)) } : /^(node:)?process$/.test(name) ? pretend : x; }, { main, resolve: need.resolve, cache: need.cache });
  let crash = null;
  try {
    vm.runInThisContext(`(function (require, module, exports, __filename, __dirname, process, console) {${fs.readFileSync(file, 'utf8').replace(/^#!.*/, '')}\n})`, { filename: file })(load, main, main.exports, file, path.dirname(file), pretend, { log, info: log, warn: log, error: log });
    await new Promise((r) => setTimeout(r, 50)); // in case it does its work a moment later
  } catch (error) { if (error !== stop) crash = error; }
  return { code: crash ? 1 : pretend.exitCode ?? 0, said: said.join('\n'), crash };
}
function project() {
  const dir = temp();
  for (const name of ['src', 'themes', 'tools/build-themes.js', 'package.json', 'test/data']) { fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); fs.cpSync(path.join(ROOT, name), path.join(dir, name), { recursive: true }); }
  return dir;
}
const tree = (dir) => Object.fromEntries(fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => { const file = path.join(x.parentPath, x.name); return [path.relative(dir, file).split(path.sep).join('/'), fs.readFileSync(file, 'latin1')]; }).sort());
const hasTool = fs.existsSync(path.join(ROOT, 'tools', 'build-themes.js'));
const tool = T && hasTool ? test : test.skip;
go('tools/build-themes.js is there', () => assert.ok(hasTool));

tool('the files are exactly what the tool makes, every time, and it writes nothing else', async () => {
  const dir = project(), before = tree(dir), names = T.THEMES.map((t) => `themes/${fileOf(t)}`);
  for (const name of names) fs.rmSync(path.join(dir, name), { force: true });
  const first = await build(dir);
  assert.deepEqual([first.code, first.crash], [0, null], first.said);
  const now = tree(dir);
  for (const name of names) {
    assert.ok(now[name], `${name} was not made`);
    assert.ok(!now[name].includes('\r') && now[name].endsWith('}\n'), `${name}: line ends`);
    // Git for Windows can write other line ends into a copy of the project. That is no difference
    assert.equal(before[name]?.replace(/\r\n/g, '\n'), now[name], `${name} is older than src/themes.js. Run node tools/build-themes.js`);
  }
  assert.deepEqual(Object.keys(now).filter((k) => !names.includes(k) && now[k] !== before[k]), [], 'it changed something else');
  assert.deepEqual(Object.keys(now), Object.keys(before));
  assert.equal((await build(dir)).code, 0);
  assert.deepEqual(tree(dir), now, 'the second time it came out different');
});

tool('--check only looks, and says when a file is not right', async () => {
  const dir = project(), name = `themes/${fileOf(T.THEMES[0])}`, file = path.join(dir, name);
  await build(dir);
  const good = tree(dir);
  assert.equal((await build(dir, '--check')).code, 0);
  const lines = good[name];
  for (const [what, make] of Object.entries({
    'another color': () => fs.writeFileSync(file, lines.replace(/#[0-9a-f]{6}/i, '#123456'), 'latin1'), 'one line more': () => fs.writeFileSync(file, `${lines}\n`, 'latin1'), 'an empty file': () => fs.writeFileSync(file, ''), 'a missing file': () => fs.rmSync(file)
  })) {
    fs.writeFileSync(file, lines, 'latin1');
    make();
    const was = tree(dir), result = await build(dir, '--check');
    assert.ok(result.code > 0, `${what} was not noticed`);
    assert.match(result.said, new RegExp(slug(T.THEMES[0])), `${what}: it does not say which file`);
    assert.deepEqual(tree(dir), was, `${what}: --check has to leave the files alone`);
  }
  fs.writeFileSync(file, lines.replace(/\r?\n/g, '\r\n'), 'latin1');
  assert.equal((await build(dir, '--check')).code, 0, 'Git for Windows writes these line ends into every new copy of the project, and then the check would always fail');
});

go('src/themes.js loads nothing but its own neighbors', () => {
  const code = read('src', 'themes.js').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual([...code.matchAll(/require\(\s*['"`]([^'"`]+)['"`]\s*\)/g)].map((m) => m[1]).filter((x) => !x.startsWith('./') && !/^(node:)?crypto$/.test(x)), []);
  assert.doesNotMatch(code, /\bfetch\s*\(|\beval\s*\(|new Function\b|import\s*\(/);
});

// ---------- Your own themes ----------
// How the tests talk to these functions. When their shape changes, change it here.
// Each one gives the new list, or something that says no: null, or { ok: false }
const listIn = (r) => (Array.isArray(r) ? r : [r?.list, r?.own, r?.themes, r?.ownThemes].find(Array.isArray));
const saidNo = (r, before) => !r || r.ok === false || (listIn(r) !== undefined && text(listIn(r)) === text(before));
const THEME = () => ({ name: 'Mine', base: T.THEMES[3].id, panels: { 'dashboard.gold': '#abcdef' }, vscode: { 'editor.background': '#101010' }, smidge: { base: 'ember', pattern: 'stars', colors: {} } });
function add(list, theme = THEME()) { const r = T.addOwn(list, theme); return { r, list: listIn(r), id: r?.id ?? listIn(r)?.find((x) => !list.some((y) => y.id === x.id))?.id }; }
const lookOf = (x) => x.look ?? x.smidge;
const NASTY_NAMES = ['<img src=x onerror=alert(1)>', 'a\nb\r\nc', '\u202egnp.exe', 'x'.repeat(5000), '  ', '', null, 5, {}, [], '\u0000\u0007'];
const JUNK = () => [undefined, null, 5, 'x', true, [], {}, [null], [5, 'x', [], {}], { 0: THEME() }, [{ id: '__proto__', name: 'x' }], [JSON.parse('{"__proto__":{"id":"own-1","name":"x"}}')], [{ get id() { throw new Error('no'); } }], [Object.assign(THEME(), { id: 5 })], [{ id: {}, name: {} }]];

go('a new theme of your own gets an id from us, and the ready ones and the old list stay as they were', () => {
  const ready = text(T.THEMES), one = add([]);
  assert.equal(one.list?.length, 1, text(one.r));
  assert.ok(typeof one.id === 'string' && /^[a-z0-9][\w-]{0,60}$/i.test(one.id), one.id);
  const [mine] = one.list;
  assert.equal(mine.name, 'Mine');
  assert.deepEqual([mine.panels, mine.vscode], [THEME().panels, THEME().vscode]);
  assert.deepEqual(L.resolveLook(lookOf(mine)), L.resolveLook(THEME().smidge));
  const frozen = Object.freeze([Object.freeze(mine)]);
  let list = frozen;
  const ids = new Set([mine.id]);
  for (const id of [mine.id, T.THEMES[0].id, '__proto__', '../x', 5, undefined]) {
    const next = add(list, { ...THEME(), id });
    assert.ok(next.id && next.id !== id && !ids.has(next.id), `it took the id ${id}`);
    ids.add(next.id);
    list = next.list;
  }
  assert.equal(frozen.length, 1);
  assert.deepEqual(T.cleanOwn(copy(list)), list, 'reading it again changes it');
  for (const t of T.THEMES) assert.ok(!ids.has(t.id));
  assert.equal(text(T.THEMES), ready);
});

go('at most 30, and one more is refused in words people understand', () => {
  let list = [];
  for (let i = 0; i < 30; i++) list = add(list, { ...THEME(), name: `Theme ${i}` }).list;
  assert.equal(list.length, 30);
  for (const r of [T.addOwn(list, THEME()), T.copyOwn(list, T.THEMES[0].id), T.copyOwn(list, list[0].id)]) {
    assert.ok(saidNo(r, list), text(r)?.slice(0, 200));
    if (r?.text !== undefined) assert.match(r.text, /30/);
  }
  assert.equal(T.cleanOwn([...list, ...list.map((t, i) => ({ ...t, id: `${t.id}x${i}` }))]).length, 30);
});

go('own ones can be copied, renamed and removed. Ready ones can only be copied', () => {
  const { list, id } = add(add([]).list), other = list.find((t) => t.id !== id);
  const named = listIn(T.renameOwn(list, id, '  My\u202e new\nname '));
  assert.equal(named.find((t) => t.id === id).name, 'My new name');
  assert.deepEqual(named.find((t) => t.id === other.id), other);
  assert.deepEqual({ ...named.find((t) => t.id === id), name: 0 }, { ...list.find((t) => t.id === id), name: 0 }, 'only the name may change');
  assert.deepEqual(listIn(T.removeOwn(list, id)), [other]);
  const twin = listIn(T.copyOwn(list, id));
  assert.equal(twin.length, 3);
  const fresh = twin.find((t) => !list.some((x) => x.id === t.id)), from = list.find((t) => t.id === id);
  assert.deepEqual([fresh.panels, fresh.vscode, lookOf(fresh)], [from.panels, from.vscode, lookOf(from)]);
  assert.notEqual(fresh.panels, from.panels, 'both would change together');
  const before = text(list), ready = text(T.THEMES);
  for (const theme of T.THEMES) {
    const made = listIn(T.copyOwn(list, theme.id)).find((t) => !list.some((x) => x.id === t.id));
    assert.ok(made && !T.THEMES.some((t) => t.id === made.id), theme.name);
    assert.deepEqual(P.resolve(made.panels), P.resolve(theme.panels), `${theme.name}: the copy looks different`);
    assert.deepEqual(L.resolveLook(lookOf(made)), L.resolveLook(theme.look), theme.name);
    if (made.base !== undefined) assert.ok(T.THEMES.some((t) => t.id === made.base));
    for (const r of [T.renameOwn(list, theme.id, 'Hacked'), T.removeOwn(list, theme.id)]) assert.ok(saidNo(r, list), `${theme.name} was changed`);
  }
  for (const strange of ['nope', '__proto__', 'constructor', '', null, undefined, 5, {}, [id]]) for (const r of [T.renameOwn(list, strange, 'x'), T.removeOwn(list, strange), T.copyOwn(list, strange)]) assert.ok(saidNo(r, list), `${text(strange)}: ${text(r)?.slice(0, 100)}`);
  assert.deepEqual([text(list), text(T.THEMES)], [before, ready], 'a list that is still in use was changed');
});

go('damaged lists and odd names do no harm', () => {
  for (const raw of JUNK()) assert.deepEqual(T.cleanOwn(raw), [], text(raw === undefined ? null : Object(raw) instanceof Array ? 'a list' : raw));
  const good = add([]).list;
  assert.deepEqual(T.cleanOwn([null, ...good, 5, { id: 'x' }, ...good]), good, 'the good one stays, and only once');
  assert.deepEqual(T.cleanOwn([{ ...good[0], id: T.THEMES[0].id }]).filter((t) => t.id === T.THEMES[0].id), [], 'an own theme can not pretend to be a ready one');
  for (const name of NASTY_NAMES) for (const made of [add([], { ...THEME(), name }).list?.[0], listIn(T.renameOwn(good, good[0].id, name))?.[0], T.cleanOwn([{ ...good[0], name }])[0]]) {
    if (!made) continue; // refused is fine too
    assert.ok(typeof made.name === 'string' && made.name.trim() && [...made.name].length <= 40, text(made.name));
    assert.doesNotMatch(made.name, /[\p{C}\p{Zl}\p{Zp}]/u);
  }
  const bad = { ...good[0], evil: 1, shell: true, panels: { 'dashboard.gold': 'url(x)', 'dashboard.text': '#123', evil: '#123456' }, vscode: { 'editor.background': 'red', 'editor.foreground': '#fff', '[Monokai]': { a: 1 }, 'editor.fontSize': 5, 'chat.requestBorder': '</style>' } };
  const [made] = T.cleanOwn([bad]);
  if (made) {
    assert.doesNotMatch(text(made), /evil|shell|url|red"|Monokai|fontSize|style/);
    assert.equal(P.checkPalette(made.panels) !== null && W.check(made.vscode) !== null, true);
  }
  const huge = Array.from({ length: 20000 }, (_, i) => ({ ...good[0], id: `own-${i}` })), begin = performance.now();
  assert.ok(T.cleanOwn(huge).length <= 30);
  assert.ok(performance.now() - begin < 1500, 'a very long list takes too long');
});

// ---------- Files ----------
const FULL = () => ({ smidgeTheme: 2, name: 'From a friend', base: T.THEMES[1].id, panels: { 'dashboard.gold': '#abcdef' }, vscode: { 'editor.background': '#101010', 'statusBar.background': '#202020' }, smidge: { base: 'ocean', pattern: 'freckles', colors: { body: '#123456' } } });
const open = (x) => T.openTheme(typeof x === 'string' ? x : JSON.stringify(x));
const lets = (r) => !!r && r.ok !== false && r.usable !== false;
const inside = (r) => r.theme ?? r;

go('a theme goes into a file and comes out the same', () => {
  const file = T.writeTheme({ ...THEME(), name: 'My <b>theme' });
  assert.equal(typeof file, 'string');
  assert.ok(file.endsWith('}\n') && !file.includes('\r') && file.split('\n').length > 5);
  const raw = JSON.parse(file);
  assert.equal(raw.smidgeTheme, 2);
  assert.deepEqual(Object.keys(raw).filter((k) => !['smidgeTheme', 'name', 'base', 'panels', 'vscode', 'smidge'].includes(k)), []);
  const back = inside(open(file));
  assert.deepEqual([back.name, back.base, back.panels, back.vscode], ['My <b>theme', THEME().base, THEME().panels, THEME().vscode]);
  assert.deepEqual(L.resolveLook(lookOf(back)), L.resolveLook(THEME().smidge));
  for (const t of T.THEMES) {
    const again = open(T.writeTheme(t));
    assert.ok(lets(again), t.name);
    assert.deepEqual(P.resolve(inside(again).panels ?? {}), P.resolve(t.panels), t.name);
    assert.ok(T.writeTheme(t).length < 60000);
  }
  // Only what a file is for. No id, no path, nothing of this computer
  assert.doesNotMatch(T.writeTheme({ ...THEME(), id: 'own-secret', path: 'C:\\Users\\me', evil: 1 }), /secret|Users|evil/);
});

go('palette files of 1.16 and 1.17 still open', () => {
  const before = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'before-looks.json'), 'utf8')).presets;
  for (const [name, colors] of Object.entries(before)) {
    const r = open(`\ufeff${JSON.stringify({ cursedArcadePalette: 1, name, colors })}`);
    assert.ok(lets(r), name);
    assert.deepEqual([inside(r).name, P.resolve(inside(r).panels ?? inside(r).colors)], [name, P.resolve(colors)]);
    assert.ok(!Object.keys(inside(r).vscode ?? {}).length && !lookOf(inside(r)), 'an old file only knows the panels');
  }
});

go('a file may leave parts out, and unknown colors do not stop it', () => {
  for (const key of ['base', 'panels', 'vscode', 'smidge']) { const x = FULL(); delete x[key]; assert.ok(lets(open(x)), `without ${key}`); }
  const r = open({ ...FULL(), panels: { ...FULL().panels, 'dashboard.future': '#123456' }, vscode: { ...FULL().vscode, 'future.color': '#123456' } });
  assert.ok(lets(r));
  assert.deepEqual([inside(r).panels, inside(r).vscode], [FULL().panels, FULL().vscode]);
  assert.ok(lets(open(`\ufeff${JSON.stringify(FULL(), null, 2).replace(/\n/g, '\r\n')}`)), 'saved with another editor');
});

go('other files, broken files and files that are too big are refused', () => {
  const wrong = ['', ' ', '{', 'null', '5', '"x"', '[]', '{}', 'x'.repeat(100), text([FULL()]), { name: 'x' }, { ...FULL(), smidgeTheme: 1 }, { ...FULL(), smidgeTheme: 3 }, { ...FULL(), smidgeTheme: '2' }, { ...FULL(), smidgeTheme: [2] }, { smidgeTheme: 2 }, { smidgeTheme: 2, name: 'empty' },
    { ...FULL(), panels: [], vscode: [], smidge: [], base: undefined }, { smidgeTheme: 2, name: 'x', panels: { evil: '#fff' }, vscode: { 'editor.fontSize': 5 } }, { $schema: 'vscode://schemas/color-theme', colors: { 'editor.background': '#101010' } },
    { ...FULL(), note: 'x'.repeat(62000) }, `${JSON.stringify(FULL())}${' '.repeat(62000)}`, '['.repeat(50000), `{"smidgeTheme":2,"panels":${'{"a":'.repeat(8000)}1${'}'.repeat(8000)}}`];
  for (const x of wrong) assert.ok(!lets(open(x)), `${(typeof x === 'string' ? x : text(x)).slice(0, 90)} was accepted`);
  for (const x of [undefined, null, 5, {}, [], Buffer.from('x')]) assert.ok(!lets(T.openTheme(x)));
});

go('nothing dangerous comes out of a file', () => {
  const evil = [
    { ...FULL(), 'workbench.colorTheme': 'evil', settings: { 'editor.fontSize': 99 }, tasks: ['evil'], permissions: { allow: ['Bash(evil)'] }, command: 'evil', code: 'evil', tokenColors: ['evil'], extensions: ['evil'], id: T.THEMES[0].id, path: '../evil', url: 'https://evil.example' },
    { ...FULL(), vscode: { ...FULL().vscode, 'security.workspace.trust.enabled': '#000000', 'chat.tools.autoApprove': true, 'editor.fontSize': '#111111', '[Monokai]': { 'editor.background': '#000000' }, 'terminal.integrated.shell': 'evil', evil: '#123456' } },
    { ...FULL(), panels: { ...FULL().panels, evil: '#123456', '--gold': '#123456' } },
    { ...FULL(), smidge: { ...FULL().smidge, evil: 1, colors: { body: '#123456', evil: '#123456', 'background:url(x)': '#123456' } } },
    JSON.stringify(FULL()).replace('"name"', '"__proto__":{"evil":1,"polluted":true},"constructor":{"prototype":{"polluted":true}},"name"'),
    JSON.stringify(FULL()).replace('"dashboard.gold"', '"__proto__":{"polluted":true},"dashboard.gold"')
  ];
  for (const x of evil) {
    const r = open(x);
    if (!lets(r)) continue;
    const t = inside(r);
    assert.doesNotMatch(text(r), /evil|fontSize|Monokai|autoApprove|trust|shell|permissions|url|--gold|polluted/, text(x).slice(0, 80));
    assert.deepEqual(P.checkPalette(t.panels ?? {}), t.panels ?? {});
    assert.deepEqual(copy(W.check(t.vscode ?? {})), t.vscode ?? {});
    assert.ok(!Object.hasOwn(t, 'id') || !T.THEMES.some((y) => y.id === t.id), 'the file chose its own id');
  }
  assert.equal({}.polluted, undefined);
  for (const bad of ['red', 'url(https://evil.example)', '#12', '</style><script>alert(1)</script>', 'var(--x)', null, 5, {}, ['#ffffff']]) for (const [key, id] of [['panels', 'dashboard.gold'], ['vscode', 'editor.background']]) {
    const r = open({ ...FULL(), [key]: { ...FULL()[key], [id]: bad } });
    if (lets(r)) assert.ok(!Object.hasOwn(inside(r)[key] ?? {}, id), `${key}: ${text(bad)} became ${inside(r)[key]?.[id]}`);
  }
  for (const name of NASTY_NAMES) {
    const r = open({ ...FULL(), name });
    if (lets(r)) { assert.ok(inside(r).name.trim() && [...inside(r).name].length <= 40); assert.doesNotMatch(inside(r).name, /[\p{C}\p{Zl}\p{Zp}]/u); }
  }
  for (const base of ['nope', '__proto__', 'constructor', 'Cursed Arcade', 'Monokai', '../../x', 'https://evil.example', 5, {}, [T.THEMES[0].id]]) {
    const r = open({ ...FULL(), base });
    if (lets(r)) assert.ok(inside(r).base === undefined || inside(r).base === null, `base ${text(base)} became ${inside(r).base}`);
  }
  // See-through where VS Code needs it, also when the file says something else
  const solid = open({ ...FULL(), vscode: { 'editor.findMatchHighlightBackground': '#112233' } });
  if (lets(solid) && inside(solid).vscode?.['editor.findMatchHighlightBackground']) assert.ok(rgba(inside(solid).vscode['editor.findMatchHighlightBackground'])[3] < 255);
});

go('a file with a look that opens later does not open it', () => {
  for (const look of L.LOOKS.filter((x) => x.level > 1)) {
    const r = open({ ...FULL(), smidge: { base: look.id, pattern: 'none', colors: {} } });
    if (!lets(r) || !lookOf(inside(r))) continue;
    // Either it is not in there any more, or it is still recognizable, so the host can say no with checkLook()
    assert.equal(lookOf(inside(r)).base, look.id, `${look.name} came in under another name`);
    assert.equal(L.checkLook(lookOf(inside(r)), 1), null);
  }
});
