// The colors of VS Code itself: which ones Theme Studio offers, and the safe way to put them in and take them out again.
// They go into the setting "workbench.colorCustomizations", in the block of one theme, like "[Cursed Arcade]".
// The promise: everything in that setting that is not from us stays as it is, and what we replaced can always come back.
// The first half is plain JavaScript. Only workbench() at the end talks to VS Code, which is passed in.
const { hex } = require('./palette');

const KEY = 'vscodeColors'; // our backup: in globalState for all projects, in workspaceState for one project
const SETTING = 'workbench.colorCustomizations';
const THEME = 'workbench.colorTheme';
const THEMES = { 1: 'workbench.preferredLightColorTheme', 2: 'workbench.preferredDarkColorTheme', 3: 'workbench.preferredHighContrastColorTheme', 4: 'workbench.preferredHighContrastLightColorTheme' }; // when VS Code follows the computer
const COZY = 'cozyBackup'; // the backup of src/setup.js, which can also change the theme
const MAX_TEXT = 20000; // letters in a list of colors
const MAX_KEYS = 400;
const MAX_FILES = 20; // copies of the backup that people can read
const MOST = 0xcc; // the most solid a see-through color may be: 80 percent

// One line per color: official id, name, see-through, and maybe { main, follows, help }.
// see-through: 'no' is always solid, 'may' can be either, 'must' would hide something under it when it were solid.
// main: shown in the simple view. follows: moves along with that main color until you choose it yourself.
// Every id is in test/data/vscode-colors.json, and every one is as old as VS Code 1.100, so no version has to leave any out
const TABLE = {
  Editor: [
    ['editor.background', 'Editor background', 'no', { main: true }],
    ['editor.foreground', 'Words in the editor', 'may', { main: true, help: 'The colors of code words come from the theme.' }],
    ['editorCursor.foreground', 'Cursor', 'may', { main: true }],
    ['editor.lineHighlightBackground', 'Line you are in', 'may', { follows: 'editor.background' }],
    ['editorLineNumber.foreground', 'Line numbers', 'may', { follows: 'editor.foreground' }],
    ['editorLineNumber.activeForeground', 'Number of the line you are in', 'may', { follows: 'editorCursor.foreground' }],
    ['editorWhitespace.foreground', 'Dots for spaces', 'may', { follows: 'editor.foreground' }],
    ['editorIndentGuide.background1', 'Step lines in the code', 'may', { follows: 'editor.foreground' }],
    ['editorIndentGuide.activeBackground1', 'Step line where you are', 'may', { follows: 'focusBorder' }],
    ['editorCodeLens.foreground', 'Small notes above the code', 'may', { follows: 'editor.foreground' }],
    ['editorGutter.background', 'Strip with the line numbers', 'no', { follows: 'editor.background' }],
    ['editorStickyScroll.background', 'Lines that stay at the top', 'no', { follows: 'editor.background' }],
    ['minimap.background', 'Small map of the file', 'may', { follows: 'editor.background' }]
  ],
  'Brackets and trouble signs': [
    ['editorBracketMatch.background', 'Bracket that belongs to yours', 'may', { follows: 'focusBorder' }],
    ['editorBracketMatch.border', 'Edge of the bracket that belongs to yours', 'may', { follows: 'focusBorder' }],
    ['editorBracketHighlight.foreground1', 'Brackets, first color', 'may'],
    ['editorBracketHighlight.foreground2', 'Brackets, second color', 'may'],
    ['editorBracketHighlight.foreground3', 'Brackets, third color', 'may'],
    ['editorBracketHighlight.unexpectedBracket.foreground', 'Bracket without a partner', 'may'],
    ['editorError.foreground', 'Line under a mistake', 'may'],
    ['editorWarning.foreground', 'Line under a warning', 'may'],
    ['editorInfo.foreground', 'Line under a hint', 'may'],
    ['editorGutter.addedBackground', 'New lines, next to the numbers', 'may'],
    ['editorGutter.modifiedBackground', 'Changed lines, next to the numbers', 'may'],
    ['editorGutter.deletedBackground', 'Deleted lines, next to the numbers', 'may']
  ],
  'Selecting and searching': [
    ['editor.selectionBackground', 'Selected words', 'may', { main: true }],
    ['editor.inactiveSelectionBackground', 'Selected words when you are somewhere else', 'must', { follows: 'editor.selectionBackground' }],
    ['editor.selectionHighlightBackground', 'The same words in other places', 'must', { follows: 'editor.selectionBackground' }],
    ['editor.wordHighlightBackground', 'Where a name is used', 'must', { follows: 'editor.selectionBackground' }],
    ['editor.wordHighlightStrongBackground', 'Where a name is changed', 'must', { follows: 'editor.selectionBackground' }],
    ['editor.findMatchBackground', 'Search result you are at', 'may', { help: 'Better a bit see-through, so the selection stays visible.' }],
    ['editor.findMatchBorder', 'Edge of the result you are at', 'may'],
    ['editor.findMatchHighlightBackground', 'Other search results', 'must'],
    ['editor.findRangeHighlightBackground', 'Part you search in', 'must'],
    ['diffEditor.insertedTextBackground', 'New words when you compare', 'must'],
    ['diffEditor.removedTextBackground', 'Deleted words when you compare', 'must'],
    ['diffEditor.insertedLineBackground', 'New lines when you compare', 'must'],
    ['diffEditor.removedLineBackground', 'Deleted lines when you compare', 'must']
  ],
  'Side bar and Explorer': [
    ['sideBar.background', 'Side bar background', 'no', { main: true, help: 'The Explorer with your files is here too.' }],
    ['sideBar.foreground', 'File names and other words', 'may', { follows: 'foreground', help: 'Files that Git watches have their own colors.' }],
    ['sideBar.border', 'Edge of the side bar', 'may', { follows: 'sideBar.background' }],
    ['sideBarTitle.foreground', 'Title of the side bar', 'may', { follows: 'foreground' }],
    ['sideBarSectionHeader.background', 'Section titles, background', 'may', { follows: 'sideBar.background' }],
    ['sideBarSectionHeader.foreground', 'Section titles, words', 'may', { follows: 'foreground' }]
  ],
  'Lists of files and results': [
    ['list.activeSelectionBackground', 'Selected item', 'may', { main: true }],
    ['list.activeSelectionForeground', 'Selected item, words', 'may', { follows: 'foreground' }],
    ['list.inactiveSelectionBackground', 'Selected item when you are somewhere else', 'may', { follows: 'list.activeSelectionBackground' }],
    ['list.inactiveSelectionForeground', 'Selected item when you are somewhere else, words', 'may', { follows: 'foreground' }],
    ['list.hoverBackground', 'Item under the mouse', 'may', { follows: 'list.activeSelectionBackground' }],
    ['list.focusOutline', 'Edge of the item you are at', 'may', { follows: 'focusBorder' }],
    ['list.highlightForeground', 'Letters that match your search', 'may', { follows: 'focusBorder' }],
    ['list.errorForeground', 'Files with mistakes', 'may'],
    ['list.warningForeground', 'Files with warnings', 'may'],
    ['list.dropBackground', 'Place where you drop a file', 'may', { follows: 'list.activeSelectionBackground' }],
    ['tree.indentGuidesStroke', 'Lines that show what is in a folder', 'may', { follows: 'foreground' }]
  ],
  'Activity bar': [
    ['activityBar.background', 'Activity bar background', 'no', { main: true, help: 'The narrow bar with the big icons.' }],
    ['activityBar.foreground', 'Icon in use', 'may', { follows: 'foreground' }],
    ['activityBar.inactiveForeground', 'Other icons', 'may', { follows: 'foreground' }],
    ['activityBar.activeBorder', 'Line next to the icon in use', 'may', { follows: 'focusBorder' }],
    ['activityBar.activeBackground', 'Behind the icon in use', 'may', { follows: 'activityBar.background' }],
    ['activityBar.border', 'Edge of the activity bar', 'may', { follows: 'activityBar.background' }],
    ['activityBarBadge.background', 'Number on an icon, background', 'may', { follows: 'button.background' }],
    ['activityBarBadge.foreground', 'Number on an icon', 'may']
  ],
  Tabs: [
    ['editorGroupHeader.tabsBackground', 'Behind the tabs', 'no', { follows: 'sideBar.background' }],
    ['tab.activeBackground', 'Open tab', 'no', { follows: 'editor.background' }],
    ['tab.activeForeground', 'Open tab, words', 'may', { follows: 'foreground' }],
    ['tab.activeBorderTop', 'Line on top of the open tab', 'may', { follows: 'focusBorder' }],
    ['tab.activeBorder', 'Line under the open tab', 'may', { follows: 'editor.background' }],
    ['tab.inactiveBackground', 'Other tabs', 'no', { follows: 'sideBar.background' }],
    ['tab.inactiveForeground', 'Other tabs, words', 'may', { follows: 'foreground' }],
    ['tab.hoverBackground', 'Tab under the mouse', 'may', { follows: 'sideBar.background' }],
    ['tab.border', 'Line between tabs', 'may', { follows: 'sideBar.background' }],
    ['tab.activeModifiedBorder', 'Open tab that is not saved', 'may', { help: 'Only visible when "Highlight Modified Tabs" is on in VS Code.' }],
    ['tab.inactiveModifiedBorder', 'Other tabs that are not saved', 'may', { help: 'Only visible when "Highlight Modified Tabs" is on in VS Code.' }],
    ['editorGroup.border', 'Line between two editors', 'may', { follows: 'sideBar.background' }],
    ['editorGroup.dropBackground', 'Place where you drop a tab', 'may', { follows: 'focusBorder', help: 'Better see-through, so you can still see the code.' }],
    ['breadcrumb.background', 'Path above the code, background', 'no', { follows: 'editor.background' }],
    ['breadcrumb.foreground', 'Path above the code, words', 'may', { follows: 'foreground' }]
  ],
  'Title bar': [
    ['titleBar.activeBackground', 'Title bar background', 'no', { follows: 'activityBar.background' }],
    ['titleBar.activeForeground', 'Title bar words', 'may', { follows: 'foreground' }],
    ['titleBar.inactiveBackground', 'Title bar when you use another program', 'no', { follows: 'activityBar.background' }],
    ['titleBar.inactiveForeground', 'Title bar when you use another program, words', 'may', { follows: 'foreground' }],
    ['titleBar.border', 'Line under the title bar', 'may', { follows: 'activityBar.background' }],
    ['commandCenter.background', 'Search field in the title bar', 'may', { follows: 'activityBar.background' }],
    ['commandCenter.foreground', 'Search field in the title bar, words', 'may', { follows: 'foreground' }],
    ['commandCenter.border', 'Search field in the title bar, edge', 'may', { follows: 'activityBar.background' }]
  ],
  Terminal: [
    ['terminal.background', 'Terminal background', 'no', { follows: 'panel.background' }],
    ['terminal.foreground', 'Terminal words', 'may', { follows: 'editor.foreground' }],
    ['terminalCursor.foreground', 'Terminal cursor', 'may', { follows: 'editorCursor.foreground' }],
    ['terminal.selectionBackground', 'Selected words in the terminal', 'may', { follows: 'editor.selectionBackground' }],
    ['terminal.findMatchBackground', 'Search result you are at in the terminal', 'must'],
    ['terminal.findMatchHighlightBackground', 'Other search results in the terminal', 'must'],
    ['terminal.tab.activeBorder', 'Line next to the terminal in use', 'may', { follows: 'focusBorder', help: 'In the list of terminals, when there is more than one.' }],
    ...['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'].flatMap((x) => [
      [`terminal.ansi${x}`, x, 'no'], [`terminal.ansiBright${x}`, `Bright ${x.toLowerCase()}`, 'no']
    ])
  ],
  'Status bar': [
    ['statusBar.background', 'Status bar background', 'no', { main: true, help: 'The bar at the very bottom.' }],
    ['statusBar.foreground', 'Status bar words', 'may', { follows: 'foreground' }],
    ['statusBar.border', 'Line above the status bar', 'may', { follows: 'statusBar.background' }],
    ['statusBar.noFolderBackground', 'Status bar when no folder is open', 'no', { follows: 'statusBar.background' }],
    ['statusBar.debuggingBackground', 'Status bar while you look for a mistake', 'no', { help: 'VS Code calls this debugging.' }],
    ['statusBar.debuggingForeground', 'Status bar while you look for a mistake, words', 'may'],
    ['statusBarItem.hoverBackground', 'Status bar item under the mouse', 'may', { follows: 'statusBar.background' }],
    ['statusBarItem.focusBorder', 'Edge of the status bar item you are at', 'may', { follows: 'focusBorder' }],
    ['statusBarItem.remoteBackground', 'Button in the left corner', 'may', { follows: 'button.background', help: 'It connects VS Code to another computer.' }],
    ['statusBarItem.remoteForeground', 'Button in the left corner, words', 'may']
  ],
  'Panel at the bottom': [
    ['panel.background', 'Panel background', 'no', { main: true, help: 'Problems, Output, Debug Console and the terminal are here.' }],
    ['panel.border', 'Edge of the panel', 'may', { follows: 'panel.background' }],
    ['panelTitle.activeForeground', 'Panel title in use', 'may', { follows: 'foreground' }],
    ['panelTitle.inactiveForeground', 'Other panel titles', 'may', { follows: 'foreground' }],
    ['panelTitle.activeBorder', 'Line under the panel title in use', 'may', { follows: 'focusBorder' }],
    ['outputView.background', 'Output, background', 'no', { follows: 'panel.background' }],
    ['problemsErrorIcon.foreground', 'Problems, sign for a mistake', 'may'],
    ['problemsWarningIcon.foreground', 'Problems, sign for a warning', 'may'],
    ['problemsInfoIcon.foreground', 'Problems, sign for a hint', 'may'],
    ['debugConsole.infoForeground', 'Debug Console, notes', 'may'],
    ['debugConsole.warningForeground', 'Debug Console, warnings', 'may'],
    ['debugConsole.errorForeground', 'Debug Console, mistakes', 'may']
  ],
  'Words, buttons and fields': [
    ['foreground', 'Words outside the editor', 'may', { main: true }],
    ['descriptionForeground', 'Quieter words', 'may', { follows: 'foreground' }],
    ['disabledForeground', 'Things you can\'t use now', 'may', { follows: 'foreground' }],
    ['errorForeground', 'Error messages', 'may'],
    ['focusBorder', 'Accent and keyboard outline', 'may', { main: true, help: 'Shows where you are. Many small lines follow it.' }],
    ['textLink.foreground', 'Links', 'may', { follows: 'focusBorder' }],
    ['button.background', 'Button', 'may', { main: true }],
    ['button.foreground', 'Words on a button', 'may'],
    ['button.hoverBackground', 'Button under the mouse', 'may', { follows: 'button.background' }],
    ['button.secondaryBackground', 'Quiet button', 'may', { follows: 'sideBar.background' }],
    ['button.secondaryForeground', 'Words on a quiet button', 'may', { follows: 'foreground' }],
    ['input.background', 'Text field', 'may', { follows: 'sideBar.background' }],
    ['input.foreground', 'Words in a text field', 'may', { follows: 'foreground' }],
    ['input.border', 'Edge of a text field', 'may', { follows: 'sideBar.background' }],
    ['input.placeholderForeground', 'Hint in an empty text field', 'may', { follows: 'foreground' }],
    ['dropdown.background', 'List to choose from', 'no', { follows: 'sideBar.background' }],
    ['dropdown.foreground', 'List to choose from, words', 'may', { follows: 'foreground' }],
    ['badge.background', 'Small number, background', 'may', { follows: 'button.background' }],
    ['badge.foreground', 'Small number', 'may'],
    ['progressBar.background', 'Moving bar while something loads', 'may', { follows: 'focusBorder' }],
    ['scrollbarSlider.background', 'Scroll bar', 'may', { follows: 'foreground', help: 'Better see-through, because it can lie over words.' }],
    ['scrollbarSlider.hoverBackground', 'Scroll bar under the mouse', 'may', { follows: 'foreground' }],
    ['scrollbarSlider.activeBackground', 'Scroll bar while you pull it', 'may', { follows: 'foreground' }]
  ],
  'Menus and small windows': [
    ['menu.background', 'Menu', 'no', { follows: 'sideBar.background' }],
    ['menu.foreground', 'Words in a menu', 'may', { follows: 'foreground' }],
    ['menu.selectionBackground', 'Menu item under the mouse', 'may', { follows: 'list.activeSelectionBackground' }],
    ['menu.selectionForeground', 'Menu item under the mouse, words', 'may', { follows: 'foreground' }],
    ['quickInput.background', 'Command and search box', 'no', { follows: 'sideBar.background', help: 'It opens at the top with Ctrl+Shift+P.' }],
    ['quickInput.foreground', 'Command and search box, words', 'may', { follows: 'foreground' }],
    ['quickInputList.focusBackground', 'Item you are at in the search box', 'may', { follows: 'list.activeSelectionBackground' }],
    ['editorWidget.background', 'Find box in the editor', 'no', { follows: 'sideBar.background' }],
    ['editorSuggestWidget.background', 'Suggestions while you type', 'no', { follows: 'sideBar.background' }],
    ['editorSuggestWidget.selectedBackground', 'Suggestion you are at', 'may', { follows: 'list.activeSelectionBackground' }],
    ['editorHoverWidget.background', 'Info box at a word', 'no', { follows: 'sideBar.background' }],
    ['widget.shadow', 'Shadow of small windows', 'may']
  ],
  Notifications: [
    ['notifications.background', 'Message', 'no', { follows: 'sideBar.background', help: 'The small windows in the lower right corner.' }],
    ['notifications.foreground', 'Words in a message', 'may', { follows: 'foreground' }],
    ['notifications.border', 'Line between two messages', 'may', { follows: 'sideBar.background' }],
    ['notificationToast.border', 'Edge of a message', 'may', { follows: 'focusBorder' }],
    ['notificationLink.foreground', 'Links in a message', 'may', { follows: 'focusBorder' }]
  ],
  'Files that Git watches': [
    ['gitDecoration.addedResourceForeground', 'New file, ready to be saved in Git', 'may'],
    ['gitDecoration.untrackedResourceForeground', 'New file that Git does not know yet', 'may'],
    ['gitDecoration.modifiedResourceForeground', 'Changed file', 'may'],
    ['gitDecoration.deletedResourceForeground', 'Deleted file', 'may'],
    ['gitDecoration.ignoredResourceForeground', 'File that Git leaves out', 'may', { follows: 'foreground' }],
    ['gitDecoration.conflictingResourceForeground', 'File with two versions to choose from', 'may']
  ]
};
const GROUPS = Object.keys(TABLE);
const COLORS = Object.entries(TABLE).flatMap(([group, list]) => list.map(([id, name, alpha, more]) => ({ id, group, name, alpha, ...more })));

const has = (x, key) => Object.hasOwn(x, key);
const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// '#ABC' becomes '#aabbcc'. With see-through allowed, '#abc8' becomes '#aabbcc88'. Everything else is null.
// A color that must stay see-through never comes out more solid than MOST. isTooSolid() tells when that happened
function read(x) {
  const solid = hex(x);
  if (solid) return { rgb: solid, a: null };
  const found = typeof x === 'string' && x.length <= 40 && /^#?([0-9a-f]{4}|[0-9a-f]{8})$/i.exec(x.trim());
  if (!found) return null;
  const digits = found[1].length === 4 ? [...found[1]].map((d) => d + d).join('') : found[1];
  return { rgb: hex(digits.slice(0, 6)), a: digits.slice(6).toLowerCase() };
}
function color(x, alpha = 'no') {
  const c = read(x);
  if (!c || (c.a !== null && alpha !== 'may' && alpha !== 'must')) return null;
  if (alpha === 'must' && (c.a === null || parseInt(c.a, 16) > MOST)) return c.rgb + MOST.toString(16);
  return c.rgb + (c.a ?? '');
}
const isTooSolid = (x, alpha) => { const c = read(x); return alpha === 'must' && !!c && (c.a === null || parseInt(c.a, 16) > MOST); };
const looksSame = (a, b) => { const [x, y] = [read(a), read(b)]; return !!x && !!y && x.rgb === y.rgb && (x.a ?? 'ff') === (y.a ?? 'ff'); };

// Like checkPalette(): the clean colors, or null when something is broken. {} is fine and means "none of ours".
// Names we don't know are left out, but at least one must be known
function check(raw) {
  try {
    if (!isObject(raw) || Object.keys(raw).length > MAX_KEYS || JSON.stringify(raw).length > MAX_TEXT) return null;
    const out = {};
    for (const { id, alpha } of COLORS) {
      if (!has(raw, id)) continue;
      out[id] = color(raw[id], alpha);
      if (!out[id]) return null;
    }
    return Object.keys(out).length || !Object.keys(raw).length ? out : null;
  } catch { return null; } // something that can't even be read
}

// The same rules as in VS Code: "[Name]" is for one theme, "[*Dark*]" for many, "[One][Two]" for two, and the last one wins
function fits(name, theme) {
  const [first, last] = [name.startsWith('*'), name.endsWith('*')];
  return name === theme || (first && last && theme.includes(name.slice(1, -1))) || (last && theme.startsWith(name.slice(0, -1))) || (first && theme.endsWith(name.slice(1)));
}
const isBlock = (key) => key.startsWith('[') && key.endsWith(']');
// What a whole setting means for one theme
function shown(setting, theme) {
  const out = {};
  if (!isObject(setting)) return out;
  for (const [key, value] of Object.entries(setting)) if (typeof value === 'string') out[key] = value;
  for (const [key, value] of Object.entries(setting)) {
    if (!isBlock(key) || !isObject(value) || ![...key.matchAll(/\[(.+?)\]/g)].some((m) => fits(m[1], theme))) continue;
    for (const [id, own] of Object.entries(value)) if (own && typeof own === 'string') out[id] = own;
  }
  return out;
}
// VS Code puts the project's setting over yours, block by block
function layered(under, over) {
  if (!isObject(under) || !isObject(over)) return over === undefined ? under : over;
  const out = { ...under };
  for (const [key, value] of Object.entries(over)) out[key] = isObject(value) && isObject(out[key]) ? { ...out[key], ...value } : value;
  return out;
}

// "Nothing there" is something else than an empty or odd value, so what was there before is kept as [value] or []
const at = (x, key) => (isObject(x) && has(x, key) ? [copy(x[key])] : []);
const asList = (x) => (x === undefined ? [] : [x]);
const isOurs = (entry, now) => !!entry && now.length > 0 && entry.ours.some((x) => same(x, now[0]));
const inBlock = (setting, block) => (isObject(setting) ? setting[block] : undefined);

// The setting with a few entries of one block changed, and undefined when the setting itself should go.
// made: what did not exist before us, and may go again when it is empty
function changed(setting, block, items, made) {
  const next = copy(setting) ?? {};
  const inner = isObject(next[block]) ? next[block] : {};
  for (const { id, to } of items) {
    if (to.length) inner[id] = to[0];
    else delete inner[id];
  }
  next[block] = inner;
  if (made.block && !Object.keys(inner).length) delete next[block];
  return made.setting && !Object.keys(next).length ? undefined : next;
}

// A stored backup can be damaged. Parts that make no sense are left out, so they can't stand in the way of the good ones,
// and only the settings for colors and themes can ever come out of it
function cleanBackup(raw) {
  const list = (x) => Array.isArray(x) && x.length <= 1; // [value] or []
  const entry = (x) => isObject(x) && list(x.old) && Array.isArray(x.ours) && x.ours.length > 0;
  const themeKey = (key) => key === THEME || Object.values(THEMES).includes(key);
  const out = { blocks: {}, themes: {} };
  const x = isObject(raw) ? copy(raw) : {};
  if (typeof x.made === 'boolean') out.made = x.made;
  for (const [block, b] of Object.entries(isObject(x.blocks) ? x.blocks : {})) {
    const colors = Object.entries(isObject(b?.colors) ? b.colors : {}).filter(([, e]) => entry(e));
    if (isBlock(block) && colors.length) out.blocks[block] = { made: b.made === true, colors: Object.fromEntries(colors) };
  }
  for (const [key, t] of Object.entries(isObject(x.themes) ? x.themes : {})) {
    if (themeKey(key) && entry(t)) out.themes[key] = { old: t.old, origin: list(t.origin) ? t.origin : null, ours: t.ours, past: Array.isArray(t.past) ? t.past : t.ours };
  }
  const { todo } = x;
  const step = (c) => isObject(c) && list(c.from) && list(c.to);
  if (isObject(todo) && typeof todo.block === 'string' && isBlock(todo.block) && Array.isArray(todo.colors)) {
    const theme = step(todo.theme) && todo.theme.to.length && themeKey(todo.theme.key) ? todo.theme : null;
    out.todo = { block: todo.block, colors: todo.colors.filter((c) => step(c) && typeof c.id === 'string'), theme };
  }
  return out;
}

// What has to happen so that the block holds these colors, one line for each entry:
// new: nothing there yet. covered: also new, but you chose that color for all your themes, and ours would hide it.
// changed: ours from last time. replaced: your own value. removed: ours from last time, not wanted any more
function compare(setting, block, entries, colors) {
  const inner = inBlock(setting, block);
  const rest = isObject(setting) ? { ...setting } : {};
  delete rest[block];
  const elsewhere = shown(rest, block.slice(1, -1));
  const items = [];
  for (const [id, want] of Object.entries(colors)) {
    const from = at(inner, id);
    if (from.length && looksSame(from[0], want)) continue;
    const kind = from.length ? (isOurs(entries[id], from) ? 'changed' : 'replaced') : has(elsewhere, id) && !looksSame(elsewhere[id], want) ? 'covered' : 'new';
    items.push({ id, kind, from, to: [want] });
  }
  for (const [id, entry] of Object.entries(entries)) {
    const from = at(inner, id);
    if (!has(colors, id) && isOurs(entry, from)) items.push({ id, kind: 'removed', from, to: entry.old });
  }
  return items;
}

const SORRY = 'VS Code could not change its settings. Maybe settings.json is open and not saved, or there is a typing mistake in it.';
const fail = (text, more) => ({ ok: false, text, ...more });
const number = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Everything that needs VS Code. context is the one from activate()
function workbench(vscode, context) {
  const get = (key) => vscode.workspace.getConfiguration().get(key);
  const inspect = (key) => vscode.workspace.getConfiguration().inspect(key);

  // Where to read, write and keep the backup. scope: 'user' for all projects, 'project' for the open one
  function place(scope) {
    if (scope !== 'user' && scope !== 'project') return fail('Choose first where the colors should go.');
    const project = scope === 'project';
    if (project && !vscode.workspace.workspaceFolders?.length) return fail('Open a project folder first. Or choose all projects.');
    if (project && vscode.workspace.isTrusted !== true) return fail('VS Code does not trust this folder yet, so its settings stay as they are.');
    const info = inspect(SETTING);
    if (!isObject(info)) return fail('This VS Code does not let add-ons change its colors.');
    // In a window on another computer, that computer can have settings of its own. globalValue would then be a mix of both
    if (!project && info.globalRemoteValue !== undefined) return fail('The computer you are connected to has its own colors. Please do this in a normal window, or choose only this project.');
    const target = project ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global;
    const store = project ? context.workspaceState : context.globalState;
    const file = vscode.workspace.workspaceFile;
    return {
      ok: true, scope, info,
      where: !project ? 'your own VS Code settings' : typeof file?.path === 'string' ? 'the settings of this workspace' : '.vscode/settings.json in this folder',
      // Never the mixed value from get(): that would copy settings from one place to another
      now: (key = SETTING) => copy(inspect(key)?.[project ? 'workspaceValue' : 'globalValue']),
      write: async (key, value) => vscode.workspace.getConfiguration().update(key, value, target),
      load: () => cleanBackup(store.get(KEY)),
      save: async (x) => {
        const next = x && (Object.keys(x.blocks).length || Object.keys(x.themes).length || x.todo) ? copy(x) : undefined;
        await store.update(KEY, next);
        if (!same(store.get(KEY), next)) throw new Error('the backup did not arrive');
      }
    };
  }

  // Which setting decides the theme now, and what it says. null when that is not certain, because a wrong guess helps nobody
  function slot() {
    const kind = vscode.window.activeColorTheme?.kind; // 1 light, 2 dark, 3 and 4 high contrast
    const kinds = new Map();
    const all = vscode.extensions?.all;
    if (Array.isArray(all)) for (const e of all) {
      const themes = e?.packageJSON?.contributes?.themes;
      if (Array.isArray(themes)) for (const t of themes) kinds.set(t?.id || t?.label, { vs: 1, 'hc-black': 3, 'hc-light': 4 }[t?.uiTheme] ?? 2);
    }
    const named = (key) => { const id = get(key); return { key, id, kind: kinds.get(id) }; };
    const answer = (x) => (typeof x?.id === 'string' && x.id.trim() && x.id.length <= 200 ? { key: x.key, id: x.id, known: kinds } : null);

    const auto = get('window.autoDetectColorScheme') === true;
    const plain = named(THEME);
    if ((kind === 3 || kind === 4) && get('window.autoDetectHighContrast') === true && (auto || plain.kind !== kind)) {
      return answer(named(THEMES[kind]));
    }
    if (!auto) return answer(plain);
    if (kind !== 1 && kind !== 2) return null;
    const [likely, other] = [named(THEMES[kind]), named(THEMES[3 - kind])];
    if (likely.id === other.id) return answer(likely);
    // You can also choose a dark theme for the light time of the day. Then the kind alone does not say which one it is
    if (likely.kind === undefined || likely.kind === kind) return other.kind === kind ? null : answer(likely);
    return other.kind === kind ? answer(other) : null;
  }
  const activeTheme = () => slot()?.id ?? null;

  // Only plans made here count, and only as they were made. What somebody writes into one later is never read
  const plans = new WeakMap();

  // Reads only, and says what apply() would do
  function planApply({ colors: raw, theme, scope } = {}) {
    const colors = check(raw);
    if (!colors) return fail('Those colors could not be read, so nothing was changed.');
    const spot = place(scope);
    if (!spot.ok) return spot;
    const active = slot();
    if (!active) return fail('It is not clear which theme VS Code uses now. Choose one with "Preferences: Color Theme" first, then try again.');
    const wanted = theme === undefined || theme === null ? null : theme;
    const themeId = wanted ?? active.id;
    // These signs have a meaning in the names of the blocks, so such a name could reach other themes too
    if (typeof themeId !== 'string' || !themeId.trim() || themeId.length > 200 || /[[\]*\p{C}]/u.test(themeId)) return fail('Colors can\'t be added to a theme with this name. Choose another theme first.');
    if (wanted && active.known.size && !active.known.has(wanted)) return fail('That theme is not in your VS Code.');

    const setting = spot.now();
    const block = `[${themeId}]`;
    const inner = inBlock(setting, block);
    if ((setting !== undefined && !isObject(setting)) || (inner !== undefined && !isObject(inner))) {
      return fail(`There is something unexpected under "${SETTING}" in your settings. It stays as it is, so the colors can't be added.`);
    }
    const entries = spot.load().blocks[block]?.colors ?? {};
    const items = compare(setting, block, entries, colors);
    const count = (kind) => items.filter((x) => x.kind === kind).length;

    // Would they be visible? Settings of the project win over yours, and a later block wins over an earlier one
    const after = items.length ? changed(setting, block, items, { block: true, setting: true }) : setting;
    const looks = shown(scope === 'user' ? layered(after, spot.info.workspaceValue) : layered(spot.info.globalValue, after), themeId);
    const lower = inspect(active.key);
    const [mine, below] = scope === 'user' ? [lower?.globalValue, lower?.defaultValue] : [lower?.workspaceValue, lower?.globalValue ?? lower?.defaultValue];
    const themeChange = wanted !== null && (mine ?? below) !== wanted;
    const plan = {
      ok: true, scope, where: spot.where, block, themeId, oldTheme: active.id, themeKey: active.key,
      colors, wanted, theme: themeChange,
      new: count('new') + count('covered'), covered: count('covered'), changed: count('changed'), replaced: count('replaced'), removed: count('removed'),
      nothing: !items.length && !themeChange,
      hidden: Object.keys(colors).filter((id) => !looksSame(looks[id], colors[id])).length,
      themeHidden: wanted !== null && scope === 'user' && lower?.workspaceValue !== undefined && lower.workspaceValue !== wanted,
      softened: COLORS.filter((c) => has(colors, c.id) && isTooSolid(raw[c.id], c.alpha)).map((c) => c.id),
      seen: Object.fromEntries([...new Set([...Object.keys(colors), ...Object.keys(entries)])].map((id) => [id, at(inner, id)]))
    };
    plans.set(plan, copy(plan));
    return plan;
  }

  // "Cozy setup" may have saved one of our themes as your old one. Then it gets the theme you really had before us,
  // so both can be taken back in any order and nobody loses the first theme
  async function untangle(spot, state) {
    if (spot.scope !== 'user') return;
    const cozy = copy(context.globalState.get(COZY));
    if (!isObject(cozy)) return;
    let found = false;
    for (const [key, t] of Object.entries(state.themes)) {
      const entry = has(cozy, key) ? cozy[key] : null;
      if (!entry?.wasSet || !t.past.includes(entry.old)) continue;
      const real = t.origin ?? t.old;
      if (same(real, [entry.old])) continue;
      cozy[key] = { ...entry, old: real.length ? real[0] : null, wasSet: real.length > 0 };
      found = true;
    }
    if (found) await context.globalState.update(COZY, cozy);
  }
  const cozyTheme = (spot, key) => {
    const cozy = spot.scope === 'user' ? context.globalState.get(COZY) : null;
    return isObject(cozy) && has(cozy, key) ? cozy[key] : null;
  };

  // After a change: from now on only the values that are really there count as ours
  function settle(spot, state) {
    const setting = spot.now();
    const keep = (entry, now) => {
      if (isOurs(entry, now)) entry.ours = now;
      return isOurs(entry, now) || !same(now, entry.old);
    };
    for (const [block, b] of Object.entries(state.blocks)) {
      for (const [id, entry] of Object.entries(b.colors)) if (!keep(entry, at(inBlock(setting, block), id))) delete b.colors[id];
      if (!Object.keys(b.colors).length) delete state.blocks[block];
    }
    for (const [key, t] of Object.entries(state.themes)) if (!keep(t, asList(spot.now(key)))) delete state.themes[key];
    delete state.todo;
    return state;
  }
  const madeBy = (state, block) => ({ block: !!state.blocks[block]?.made, setting: !!state.made });

  // The same as in src/setup.js: a copy that people can read, in case they ever want to put something back by hand
  async function writeCopy(spot, themeKey) {
    const { fs } = vscode.workspace;
    const file = (...names) => vscode.Uri.joinPath(context.globalStorageUri, 'backups', ...names);
    const ours = /^vscode-colors-(\d+)\.json$/; // the files of setup.js have another name and are never touched
    await fs.createDirectory(file());
    const list = await fs.readDirectory(file());
    const times = (Array.isArray(list) ? list : []).map(([name]) => Number(ours.exec(name)?.[1])).filter(Number.isFinite).sort((a, b) => a - b);
    const time = Math.max(Date.now(), (times.at(-1) ?? 0) + 1); // two in the same moment still get two files
    const show = (x) => (x === undefined ? '(was not set)' : x);
    await fs.writeFile(file(`vscode-colors-${time}.json`), Buffer.from(`${JSON.stringify({
      about: 'How your VS Code colors were before Theme Studio in smidge.vscode changed them.', from: spot.where,
      settings: { [SETTING]: show(spot.now()), [themeKey]: show(spot.now(themeKey)) }
    }, null, 2)}\n`));
    for (const old of times.slice(0, Math.max(0, times.length + 1 - MAX_FILES))) {
      try { await fs.delete(file(`vscode-colors-${old}.json`)); } catch { /* it can stay */ }
    }
  }

  // keepMine: colors you chose yourself stay, also those you chose for all your themes. That is the default
  async function applyNow(shownPlan, { keepMine = true } = {}) {
    const plan = plans.get(shownPlan);
    if (!plan) return fail('Please choose your colors again. Nothing was changed.');
    const spot = place(plan.scope);
    if (!spot.ok) return spot;
    const { block, colors } = plan;
    const setting = spot.now();
    const inner = inBlock(setting, block);
    if ((setting !== undefined && !isObject(setting)) || (inner !== undefined && !isObject(inner))) return fail('Your settings have changed in the meantime. Please try again. Nothing was changed.');

    const before = spot.load();
    const state = spot.load();
    let items;
    let theme;
    let kept;
    try {
      await untangle(spot, state);
      const b = state.blocks[block] ??= { made: inner === undefined, colors: {} };
      if (inner === undefined) b.made = true;
      if (setting === undefined) state.made = true;
      else state.made ??= false;

      const all = compare(setting, block, b.colors, colors);
      // What you changed while the question was open is yours
      items = all.filter((x) => same(x.from, plan.seen[x.id]) && !(keepMine !== false && (x.kind === 'replaced' || x.kind === 'covered')));
      kept = all.length - items.length;
      const now = asList(spot.now(plan.themeKey));
      theme = plan.theme && !same(now, [plan.wanted]) ? { key: plan.themeKey, from: now, to: [plan.wanted] } : null;
      if (!items.length && !theme) return { ok: true, written: 0, removed: 0, kept, theme: false, text: kept ? 'Your own colors stay. There was nothing else to change.' : 'VS Code already has these colors.' };

      for (const id of Object.keys(b.colors)) if (!has(colors, id) && !isOurs(b.colors[id], at(inner, id))) delete b.colors[id]; // yours now
      for (const { id, kind, from, to } of items) {
        if (kind === 'changed') b.colors[id].ours.push(to[0]); // the oldest "before" stays
        else if (kind !== 'removed') b.colors[id] = { old: from, ours: [to[0]] };
      }
      if (theme) {
        const t = state.themes[theme.key];
        if (isOurs(t, now)) state.themes[theme.key] = { ...t, ours: [...t.ours, plan.wanted], past: [...new Set([...t.past, plan.wanted])] };
        else {
          const cozy = cozyTheme(spot, theme.key);
          const origin = cozy && same(now, [cozy.applied]) ? (cozy.wasSet ? [cozy.old] : []) : null;
          state.themes[theme.key] = { old: now, origin, ours: [plan.wanted], past: [plan.wanted] };
        }
      }
      // From here on an interruption can be repaired at the next start, see resume()
      state.todo = { block, colors: items.map(({ id, from, to }) => ({ id, from, to })), theme };
      await writeCopy(spot, plan.themeKey);
      await spot.save(state);
    } catch (error) {
      console.error('Theme Studio could not save a backup:', error);
      await spot.save(before).catch(() => {});
      return fail('VS Code could not save a backup of your colors first, so nothing was changed.');
    }

    const made = madeBy(state, block);
    const was = spot.now();
    const after = items.length ? changed(was, block, items, made) : was;
    try {
      if (items.length) await spot.write(SETTING, after);
      if (theme) await spot.write(theme.key, plan.wanted); // last, so you never see the new theme without its colors
    } catch (error) {
      console.error('Theme Studio could not change the settings:', error);
      const undone = await undo(spot, theme, was, after);
      delete state.todo; // the rest stays complete: nobody knows what the settings really hold now
      await spot.save(undone ? before : state).catch(() => {});
      return undone ? fail(`${SORRY} Nothing was changed.`) : fail(`${SORRY} Only a part was changed. You can put your old colors back.`, { partly: true });
    }
    await spot.save(settle(spot, state)).catch((error) => console.error('Theme Studio:', error)); // the backup from before the change is good too
    const removed = items.filter((x) => x.kind === 'removed').length;
    const written = items.length - removed;
    const parts = [written && `${number(written, 'color')} changed`, removed && `${number(removed, 'color')} taken out`, theme && 'theme changed', kept && `${number(kept, 'color')} of your own kept`].filter(Boolean);
    return { ok: true, written, removed, kept, theme: !!theme, text: `Done: ${parts.join(', ')}.` };
  }

  // Takes back a half-finished change. True when everything is as it was
  async function undo(spot, theme, was, after) {
    try {
      if (theme && same(asList(spot.now(theme.key)), theme.to)) await spot.write(theme.key, theme.from[0]);
      if (!same(was, after) && same(spot.now(), after)) await spot.write(SETTING, was);
    } catch { /* looked at below */ }
    return same(spot.now(), was) && (!theme || same(asList(spot.now(theme.key)), theme.from));
  }

  // Gives back what we changed. Everything you changed since then stays, and is counted
  async function restoreNow(scope) {
    const spot = place(scope);
    if (!spot.ok) return spot;
    const state = spot.load();
    if (!hasBackup(scope)) return fail('There is nothing to put back.', { nothing: true });
    const result = { restored: 0, kept: 0, theme: false, themeKept: false };
    try {
      if (state.todo) { // you want it back, so an unfinished change must not be finished later
        delete state.todo;
        await spot.save(state);
      }
      await untangle(spot, state);
      let missing = false;
      for (const [key, t] of Object.entries(state.themes)) {
        const now = asList(spot.now(key));
        if (!now.length) missing = true;
        const cozy = cozyTheme(spot, key);
        // While the cozy setup is on, its theme comes back, and the setup still knows the one before
        const back = t.origin && !(cozy && same([cozy.applied], t.old)) ? t.origin : t.old;
        if (isOurs(t, now)) {
          if (!same(now, back)) await spot.write(key, back[0]);
          result.theme = true;
        } else if (!same(now, back)) result.themeKept = true;
      }
      const setting = spot.now();
      let next = setting;
      for (const [block, b] of Object.entries(state.blocks)) {
        const items = [];
        for (const [id, entry] of Object.entries(b.colors)) {
          const now = at(inBlock(setting, block), id);
          if (isOurs(entry, now)) items.push({ id, to: entry.old });
          else if (!same(now, entry.old)) result.kept++;
          if (!now.length) missing = true;
        }
        if (items.length) next = changed(next, block, items, madeBy(state, block));
        result.restored += items.length;
      }
      if (result.restored) await spot.write(SETTING, next);
      // A settings.json with a typing mistake looks empty. This changes nothing, but fails then, and the backup is not thrown away
      else if (missing && setting === undefined && scope === 'user') await spot.write(SETTING, undefined);
    } catch (error) { // the backup is still complete. What is back already will just be found in its place next time
      console.error('Theme Studio could not put the colors back:', error);
      return fail(`${SORRY} Your backup is still there, so you can try again.`, { theme: result.theme });
    }
    await spot.save(undefined).catch((error) => console.error('Theme Studio:', error)); // using this backup twice does no harm
    const stays = [result.kept && number(result.kept, 'color'), result.themeKept && 'the theme'].filter(Boolean).join(' and ');
    return { ok: true, ...result, text: `Your old colors are back.${stays ? ` You changed ${stays} yourself since then, so that stays.` : ''}` };
  }

  // Called when VS Code starts: finishes an apply() that was cut off, but only where nothing has changed since. Returns how many things it finished
  async function resumeNow() {
    let finished = 0;
    for (const scope of ['user', 'project']) {
      const spot = place(scope);
      const state = spot.ok && spot.load();
      if (!state?.todo) continue;
      const { block, colors, theme } = state.todo;
      try {
        await untangle(spot, state);
        const setting = spot.now();
        const inner = inBlock(setting, block);
        const odd = (setting !== undefined && !isObject(setting)) || (inner !== undefined && !isObject(inner));
        const items = odd ? [] : colors.filter(({ id, from }) => same(at(inner, id), from));
        if (items.length) await spot.write(SETTING, changed(setting, block, items, madeBy(state, block)));
        finished += items.length;
        if (theme && same(asList(spot.now(theme.key)), theme.from)) {
          await spot.write(theme.key, theme.to[0]);
          finished++;
        }
        await spot.save(settle(spot, state));
      } catch (error) { console.error('Theme Studio could not finish the last change:', error); } // next start, or "put my old colors back"
    }
    return finished;
  }

  const hasBackup = (scope) => {
    const x = cleanBackup((scope === 'project' ? context.workspaceState : context.globalState).get(KEY));
    return Object.keys(x.blocks).length + Object.keys(x.themes).length > 0;
  };

  // One after the other, so quick clicks can't mix two changes
  let queue = Promise.resolve();
  const inTurn = (job) => (...args) => {
    const turn = queue.then(() => job(...args));
    queue = turn.catch(() => {});
    return turn;
  };
  return { activeTheme, planApply, apply: inTurn(applyNow), restore: inTurn(restoreNow), resume: inTurn(resumeNow), hasBackup };
}

module.exports = { KEY, SETTING, GROUPS, COLORS, color, isTooSolid, check, shown, workbench };
