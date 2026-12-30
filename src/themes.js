// The ready themes, the rules for your own ones, and theme files. No VS Code in here.
// A theme is a whole set that belongs together: our panels, VS Code itself, the colors of code words, and what Smidge wears.
// tools/build-themes.js writes themes/<id>.json from this file. After a change here it has to run again.
const crypto = require('crypto');
const { hex, TOKENS, cleanPalette, openFile } = require('./palette');
const { COLORS, color } = require('./workbench');
const { PARTS, PATTERNS, LOOKS, cleanLook } = require('./smidge-look');

const KEY = 'ownThemes'; // where your own themes are kept
const MAX_OWN = 30;
const MAX_FILE = 60 * 1024; // letters in a theme file
const FORMAT = 2;
const MAX_KEYS = 400;

// ---------- Mixing colors ----------
const parts = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const two = (n) => Math.round(n).toString(16).padStart(2, '0');
// t = 0 is all a, t = 1 is all b
const mix = (a, b, t) => { const [x, y] = [parts(a), parts(b)]; return `#${x.map((n, i) => two(n + (y[i] - n) * t)).join('')}`; };
const see = (c, percent) => c + two(percent * 2.55); // see-through

// ---------- What each theme is made of ----------
// A few chosen colors for each theme. Everything else is a shade of them, made by the rules below.
//   ground: editor, side bar, activity and title bar, panel at the bottom, small windows, lines
//   words:  normal, quieter, dim
//   tone:   accent and keyboard outline, mark (icon and tab in use), button, words on it, chosen item in a list
//   signs:  good, warning, trouble, hint, special. Good is always lighter and bluer than trouble, so they also differ for people who mix up red and green
//   bar:    status bar and its words
//   edges:  how much of the line color is seen between the parts, 0 to 1
//   code:   in the order of CODE. style: thick or slanted words
//   ansi:   the 8 terminal colors, then the 8 bright ones: black red green yellow blue magenta cyan white
//   find:   search results, when the warning color would look like selected words
//   pop:    the SMASH button in the Lobby, when the special color would be too loud
//   bubble: Smidge's speech bubble and its words. smash: his button and the words on it. on: his switch
const CODE = ['comment', 'string', 'escape', 'number', 'keyword', 'operator', 'function', 'type', 'variable', 'parameter', 'self', 'property', 'tag', 'attribute', 'punctuation', 'heading', 'link'];
const list = (text) => text.split(' ').map((x) => `#${x}`);

const RECIPES = [
  {
    id: 'smidge-midnight-arcade', name: 'Midnight Arcade', about: 'An arcade after closing time: violet dark, slime green lights.',
    ground: '0d0b18 151126 100c1e 120e20 1f1833 3b2f61', words: 'eae4ff b5a9d8 9287b8', tone: 'a06bf5 b6ff65 b6ff65 0b0914 3a2a66', signs: '8df0a8 ffd166 ff6a85 6fe0ff d45cc9',
    bar: '1f1833 d3c8f2', edges: 0.45,
    code: '8f85b5 b9f27c 7df0c8 ffb86b c08bff ff8ae0 5fe0ff ffd57a eae4ff ffc9a3 ff8ae0 a9c2ff ff8ae0 ffd57a c4b8ea ff8ae0 62dcff', style: { comment: 'italic', self: 'italic' },
    ansi: '6a5a97 ff6a85 8df0a8 ffd166 86b4ff c25cdd 6fe8ff ddd4f5 8f85b5 ff9aae b9ffcb ffe29a b8d2ff e48bef b5f5ff ffffff',
    bubble: 'fff0d2 1d1230', smash: 'ffc95c 1d1230', on: '2f7f7b', look: { base: 'midnight' }
  },
  {
    id: 'smidge-neon-circuit', name: 'Neon Circuit', about: 'A dark circuit board with thin cyan lines and a little pink.',
    ground: '070b14 0a101d 05080f 080d18 101a2c 1f5a72', words: 'd8ecf7 97b6cb 7393ab', tone: '2fd6f0 2fd6f0 ff6fbf 14020c 12384e', signs: '5cecc0 ffd84a ff5f7a 6fb8ff d95fc4',
    bar: '05080f 5fdcf0', edges: 1,
    code: '7296ad 5cecc0 a5f5dc ffd84a ff79c3 2fd6f0 5cc8ff b9a2ff d8ecf7 ffbfe0 ff79c3 9fe8f5 ff79c3 ffd84a 7fa6bf 2fd6f0 62adff', style: { comment: 'italic' },
    ansi: '3f6a84 ff5f7a 5cecc0 ffd84a 6fb8ff d162d8 45e2f7 c5dde9 7296ad ff94a6 a8f5cc ffe88c a8ccff ea8ae0 94f4ff f4fbff',
    bubble: 'd8f4fb 0a1a28', smash: 'ff6fbf 14020c', on: '14677d', look: { base: 'cyber' }
  },
  {
    id: 'smidge-retro-terminal', name: 'Retro Terminal', about: 'An old screen: green letters, amber for what matters.',
    ground: '0a100b 0c140d 070c08 080d09 142117 2f5036', words: 'aee6a6 82bd7f 689f68', tone: '6bd66f ffb52e ffb52e 1a0f00 1f3d25', signs: '8ff5b4 ffcc4d ff7d52 93e3e0 d57fb0',
    bar: '5fc768 071008', edges: 0.7,
    code: '5f9863 ffc45c ffe0a3 ffd98a e2ffd6 82bd7f 8df58a c9ec86 aee6a6 c6dca0 ffc45c 8fd494 e2ffd6 ffc45c 74ab73 ffb52e 7fd3cf', style: { keyword: 'bold', tag: 'bold' },
    ansi: '457049 ff7d52 74e08a ffcc4d 8cc4f0 cf7cba 93e8e0 bfe6b8 6fa873 ffa180 a9ffbb ffe08c b5dcf8 e3a0d3 c0f7f2 f0ffea',
    pop: 'ff7d52', bubble: 'd9f5cf 0f1f12', smash: 'ffb52e 1a0f00', on: '2d6b36', look: { base: 'forest', colors: { hat: '#2f6b3a', hatLight: '#5aa865', hatDark: '#1d4526', band: '#ffb52e' } }
  },
  {
    id: 'smidge-sakura', name: 'Sakura', about: 'Cherry trees at dusk: plum shadows, soft pink petals, young leaves.',
    ground: '1d151c 251a23 2d1e29 1a1219 34252f 5b3d4d', words: 'f6e6ec d3b4c2 ab8c9c', tone: 'f29bb9 f7b3c8 f7b3c8 3a1424 553343', signs: 'a4e8ca f2cf7e ff8c84 aedaf9 cf7fd6',
    bar: '4d2c3e fbe3eb', edges: 0.5,
    code: 'ab8d9c bfe0a4 d9efc4 f4c48a f29bb9 dba9bb b4cdf8 e6c8f5 f6e6ec f7c9b8 f7b3c8 d9c8e8 f29bb9 f2cf7e cfb0be f7b3c8 a0ccf2', style: { comment: 'italic', parameter: 'italic' },
    ansi: '7d5d6f ff8078 a4e0a8 f2cf7e a3c9f7 cf7acb adece8 ead2dc ab8d9c ffa9a3 c8f0c6 f9e2a8 c4ddfb e6a0df cbf6f3 fff5f8',
    bubble: 'fdeaf0 3a1c2a', smash: 'f7b3c8 3a1424', on: '7d4560', look: { base: 'pastel' }
  },
  {
    id: 'smidge-arctic', name: 'Arctic', about: 'Slate and ice, with a little northern light.',
    ground: '17212b 1c2833 131b24 141d26 263645 40576b', words: 'e3edf4 b0c4d2 8ba2b3', tone: '7fc8e8 dcf3fc 93d5ef 0e1c26 32495c', signs: '96e6cb ecd08a f8958f 94cafb b68aec',
    bar: '29465b e6f3fa', edges: 0.35,
    code: '869eaf 96e6cb c5f2e4 c8adf0 86b9f7 a3c5d9 93d9f0 ecdcae e3edf4 cbd9f0 c8adf0 b7d6e7 86b9f7 a6e6e3 a9bfcd dcf3fc 86b9f7', style: { comment: 'italic' },
    ansi: '5c758b f58d88 96e6b4 ecd08a 90c6fa b886e8 a6ebf4 d5e2ea 869eaf fbb5b2 c2f5d4 f7e6b8 bcdcfd cfaaf4 cbf6fb ffffff',
    bubble: 'eef6fa 1b2b38', smash: '93d5ef 0e1c26', on: '33708c', look: { base: 'ocean' }
  },
  {
    id: 'smidge-ember', name: 'Ember', about: 'Charcoal and copper, warm like the last hour of a fire.',
    ground: '171210 1e1714 120e0c 140f0d 2c211c 50392e', words: 'f3e6dc cbb3a4 a18a7c', tone: 'f0803c ffb454 f58b45 1f0d04 4c2f22', signs: 'b4e3bc ffc857 ff7a6b a6cdea d0739f',
    bar: '5e2c16 ffe9db', edges: 0.5,
    code: 'a08a7a e6cb7c f6e3a8 ff9f8c f58b45 dba588 f7dcb5 a2cad9 f3e6dc e9c6b0 eb95a8 dac2b2 f58b45 ffc857 bfa595 ffb454 93bddd', style: { comment: 'italic' },
    ansi: '7d6152 ff7061 acd69a ffc857 a0c4ee ce70a6 a8e0dc e8d6ca a08a7a ffa196 cdf0be ffdf9a bfdaf6 e397c0 c8f0ec fff8f2',
    find: '6fb4e0', bubble: 'f9e6cb 2a1712', smash: 'f58b45 1f0d04', on: '8f4a26', look: { base: 'ember' }
  },
  {
    id: 'smidge-forest', name: 'Forest', about: 'Bark on the sides, moss in the middle, fireflies in between.',
    ground: '111a15 1f1a14 17130e 0f1612 29241b 4b4b36', words: 'e4ecd9 b7c5a9 8f9f85', tone: '8fc06a e8c15a 9ccc65 10190a 37432a', signs: 'a0e5bd e8c15a f5866a 9adbee ca82c2',
    bar: '2c4a33 e8f3da', edges: 0.4,
    code: '839579 e5c680 f3e0b0 f29f78 93cd7e abbb93 93d6c6 d9dc8e e4ecd9 dcc8ab dba7ce bcd9b3 93cd7e e5c680 a3b397 e8c15a 8accdf', style: { comment: 'italic' },
    ansi: '64755b f07c60 8fd694 e8c15a 9ac8f0 c47ac6 9ee4d9 d9e3cc 8fa285 f7a48f b8f0ba f5dc92 bcdbf6 dc9fdb c2f3eb f8fcf0',
    find: '6fbbd6', bubble: 'f1ecd6 24301f', smash: 'e8c15a 1c1a0a', on: '3f7042', look: { base: 'forest' }
  },
  {
    id: 'smidge-minimal-dark', name: 'Minimal Dark', about: 'One quiet gray and hardly any color. Only the code is there.',
    ground: '1a1a1c 1a1a1c 1a1a1c 1a1a1c 262629 303035', words: 'd8d8da a6a6ab 84848b', tone: '8fa6bf d8d8da a9bccf 15181c 303036', signs: 'a6dcbc dcc489 e58585 a6c9e8 a685c6',
    bar: '1a1a1c a6a6ab', edges: 0.8,
    code: '8b8b93 adc6a5 c5d6bf ceb794 a9bccf a6a6ab ededef bcc7d2 cfcfd3 c4c4c9 a9bccf bfc3c9 a9bccf bcc7d2 9a9aa0 ededef 93b5d6', style: { comment: 'italic' },
    ansi: '6a6a72 e07c7c aed8a9 dcc489 a3c2e8 b183c2 a8dcdc cfcfd3 8f8f98 f0a3a3 cbecc6 ecdaa8 bdd5f1 cda5da c8f0ef f5f5f6',
    pop: 'c4c4c9', bubble: 'ececee 1e1e21', smash: 'a9bccf 15181c', on: '55687c', look: { base: 'monochrome' }
  },
  {
    id: 'smidge-minimal-light', name: 'Minimal Light', about: 'Paper and ink, with one calm blue. Made for bright rooms.', light: true,
    ground: 'fbfbf9 f4f4f1 eeeeea f7f7f4 ffffff d3d3cc', words: '2b2b2e 5a5a60 6a6a70', tone: '3f6690 2f5478 35587d ffffff dde4ea', signs: '00755f 7c6000 8e0e12 1d6cb3 5f1f7d',
    bar: 'eeeeea 4c4c52', edges: 1,
    code: '73737a 3b6b3f 2f7a5f 8a4b1c 2f5c8c 5a5a60 1f1f22 6b4a86 2b2b2e 4c4c52 2f5c8c 40505e 2f5c8c 6b4a86 66666c 1f1f22 1d66a3', style: { comment: 'italic', function: 'bold' },
    ansi: '2b2b2e 960f14 007a62 7c6000 2f62c4 8a2f94 0a738f 77777d 6a6a70 76080a 006652 6a5200 2049a0 6d1f78 075f7a 55555b',
    pop: '4c4c52', bubble: 'ffffff 2b2b2e', smash: '35587d ffffff', on: '35587d', look: { base: 'classic' }
  }
];

// ---------- The rules ----------
function open(r) {
  const [editor, side, bar, panel, raised, line] = list(r.ground);
  const [text, soft, dim] = list(r.words);
  const [accent, mark, button, onButton, chosen] = list(r.tone);
  const [good, warn, bad, info, special] = list(r.signs);
  const [status, onStatus] = list(r.bar);
  const strong = r.light ? '#000000' : '#ffffff'; // away from the ground
  return {
    editor, side, bar, panel, raised, line, text, soft, dim, accent, mark, button, onButton, chosen, good, warn, bad, info, special, status, onStatus, strong,
    light: !!r.light, bright: mix(text, strong, 0.5), hover: mix(raised, text, 0.07), buttonHover: mix(button, r.light ? '#000000' : '#ffffff', 0.18), shadow: r.light ? '#00000026' : '#00000088',
    edge: (ground) => mix(ground, line, r.edges), code: Object.fromEntries(CODE.map((name, i) => [name, list(r.code)[i]])), ansi: list(r.ansi)
  };
}

function vscodeColors(r) {
  const c = open(r);
  const { editor, side, bar, panel, raised, line, text, soft, dim, accent, mark, button, onButton, chosen, good, warn, bad, info, special, bright, hover, edge } = c;
  const field = mix(raised, editor, c.light ? 0.2 : 0.7);
  // New is bluer and deleted is more orange here, because see-through red and green look alike to some people
  const added = mix(good, '#0090b0', 0.55), removed = mix(bad, '#ff5000', 0.5);
  const fieldLine = mix(line, dim, 0.35);
  const find = r.find ? `#${r.find}` : warn;
  const wash = c.light ? 0.7 : 1; // see-through colors look stronger on paper
  const tint = (x, percent) => see(x, percent * wash);
  const ansi = ['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'];
  return {
    // Words, buttons and fields
    foreground: text, descriptionForeground: soft, disabledForeground: dim, errorForeground: bad, 'icon.foreground': soft, focusBorder: accent, 'selection.background': see(accent, 40),
    'widget.shadow': c.shadow, 'widget.border': line, 'sash.hoverBorder': accent, 'textLink.foreground': info, 'textLink.activeForeground': bright,
    'textPreformat.foreground': c.code.string, 'textPreformat.background': hover, 'textBlockQuote.background': raised, 'textBlockQuote.border': accent, 'textCodeBlock.background': side, 'progressBar.background': accent,
    'button.background': button, 'button.foreground': onButton, 'button.hoverBackground': c.buttonHover, 'button.secondaryBackground': mix(raised, text, 0.1), 'button.secondaryForeground': text, 'button.secondaryHoverBackground': mix(raised, text, 0.17),
    'checkbox.background': field, 'checkbox.border': fieldLine, 'checkbox.foreground': text, 'badge.background': button, 'badge.foreground': onButton,
    'dropdown.background': raised, 'dropdown.listBackground': raised, 'dropdown.border': fieldLine, 'dropdown.foreground': text,
    'input.background': field, 'input.border': fieldLine, 'input.foreground': text, 'input.placeholderForeground': dim,
    'inputOption.activeBackground': see(accent, 30), 'inputOption.activeBorder': accent, 'inputOption.activeForeground': bright,
    'inputValidation.errorBackground': mix(raised, bad, 0.16), 'inputValidation.errorBorder': bad, 'inputValidation.warningBackground': mix(raised, warn, 0.14), 'inputValidation.warningBorder': warn,
    'inputValidation.infoBackground': mix(raised, info, 0.14), 'inputValidation.infoBorder': info,
    'scrollbar.shadow': c.shadow, 'scrollbarSlider.background': see(dim, 30), 'scrollbarSlider.hoverBackground': see(dim, 50), 'scrollbarSlider.activeBackground': see(accent, 65),
    'keybindingLabel.background': hover, 'keybindingLabel.foreground': text, 'keybindingLabel.border': fieldLine, 'keybindingLabel.bottomBorder': fieldLine,

    // Lists
    'list.activeSelectionBackground': chosen, 'list.activeSelectionForeground': bright, 'list.activeSelectionIconForeground': bright, 'list.inactiveSelectionBackground': mix(side, chosen, 0.65), 'list.inactiveSelectionForeground': text,
    'list.hoverBackground': mix(side, chosen, 0.4), 'list.focusOutline': accent, 'list.highlightForeground': mark, 'list.errorForeground': bad, 'list.warningForeground': warn, 'list.dropBackground': see(accent, 25), 'tree.indentGuidesStroke': mix(line, dim, 0.3),

    // The parts around the editor
    'activityBar.background': bar, 'activityBar.foreground': mark, 'activityBar.inactiveForeground': dim, 'activityBar.activeBorder': mark, 'activityBar.activeBackground': mix(bar, chosen, 0.5), 'activityBar.border': edge(bar),
    'activityBarBadge.background': button, 'activityBarBadge.foreground': onButton, 'activityBarTop.foreground': mark, 'activityBarTop.inactiveForeground': dim, 'activityBarTop.activeBorder': mark,
    'sideBar.background': side, 'sideBar.foreground': mix(text, soft, 0.35), 'sideBar.border': edge(side), 'sideBarTitle.foreground': soft, 'sideBarSectionHeader.background': side, 'sideBarSectionHeader.foreground': soft, 'sideBarSectionHeader.border': edge(side),
    'titleBar.activeBackground': bar, 'titleBar.activeForeground': mix(text, soft, 0.35), 'titleBar.inactiveBackground': bar, 'titleBar.inactiveForeground': dim, 'titleBar.border': edge(bar),
    'commandCenter.background': mix(bar, raised, 0.6), 'commandCenter.foreground': soft, 'commandCenter.border': mix(bar, line, 0.7), 'commandCenter.activeBackground': raised, 'commandCenter.activeBorder': accent,
    'menu.background': raised, 'menu.foreground': text, 'menu.selectionBackground': chosen, 'menu.selectionForeground': bright, 'menu.separatorBackground': line, 'menu.border': line,

    // Tabs
    'editorGroup.border': edge(editor), 'editorGroup.dropBackground': see(accent, 15), 'editorGroupHeader.tabsBackground': panel, 'editorGroupHeader.tabsBorder': edge(panel),
    'tab.activeBackground': editor, 'tab.activeForeground': bright, 'tab.activeBorderTop': mark, 'tab.activeBorder': editor, 'tab.inactiveBackground': panel, 'tab.inactiveForeground': soft, 'tab.hoverBackground': mix(panel, chosen, 0.4), 'tab.border': edge(panel),
    'tab.unfocusedActiveBorderTop': fieldLine, 'tab.activeModifiedBorder': warn, 'tab.inactiveModifiedBorder': see(warn, 60),
    'breadcrumb.background': editor, 'breadcrumb.foreground': dim, 'breadcrumb.focusForeground': text, 'breadcrumbPicker.background': raised,

    // The editor
    'editor.background': editor, 'editor.foreground': text, 'editorCursor.foreground': mark, 'editorLineNumber.foreground': mix(dim, editor, c.light ? 0.2 : 0.18), 'editorLineNumber.activeForeground': mark,
    'editor.lineHighlightBackground': mix(editor, text, c.light ? 0.035 : 0.04), 'editor.lineHighlightBorder': '#00000000', 'editorGutter.background': editor,
    'editor.selectionBackground': tint(accent, 30), 'editor.inactiveSelectionBackground': tint(accent, 20), 'editor.selectionHighlightBackground': tint(info, 16), 'editor.wordHighlightBackground': tint(info, 14), 'editor.wordHighlightStrongBackground': tint(special, 18),
    'editor.findMatchBackground': tint(find, c.light ? 32 : 24), 'editor.findMatchBorder': find, 'editor.findMatchHighlightBackground': tint(find, 16), 'editor.findRangeHighlightBackground': tint(dim, 14),
    'editorIndentGuide.background1': mix(editor, line, 0.6), 'editorIndentGuide.activeBackground1': mix(line, dim, 0.5), 'editorWhitespace.foreground': mix(line, dim, 0.2), 'editorRuler.foreground': mix(editor, line, 0.6), 'editorCodeLens.foreground': dim, 'editorLink.activeForeground': info,
    'editorInlayHint.background': see(raised, 80), 'editorInlayHint.foreground': dim, 'editorGhostText.foreground': dim,
    'editorBracketMatch.background': tint(accent, 20), 'editorBracketMatch.border': accent, 'editorBracketHighlight.foreground1': warn, 'editorBracketHighlight.foreground2': special, 'editorBracketHighlight.foreground3': info, 'editorBracketHighlight.unexpectedBracket.foreground': bad,
    'editorError.foreground': bad, 'editorWarning.foreground': warn, 'editorInfo.foreground': info, 'editorHint.foreground': good,
    'editorGutter.addedBackground': good, 'editorGutter.modifiedBackground': info, 'editorGutter.deletedBackground': bad, 'editorOverviewRuler.border': editor, 'minimap.background': editor,
    'editorWidget.background': raised, 'editorWidget.border': fieldLine, 'editorHoverWidget.background': raised, 'editorHoverWidget.border': fieldLine,
    'editorSuggestWidget.background': raised, 'editorSuggestWidget.border': fieldLine, 'editorSuggestWidget.foreground': text, 'editorSuggestWidget.highlightForeground': mark, 'editorSuggestWidget.selectedBackground': chosen, 'editorSuggestWidget.selectedForeground': bright,
    'editorStickyScroll.background': panel, 'editorStickyScrollHover.background': mix(panel, chosen, 0.4),
    'diffEditor.insertedTextBackground': tint(added, c.light ? 30 : 24), 'diffEditor.removedTextBackground': tint(removed, c.light ? 30 : 24), 'diffEditor.insertedLineBackground': tint(added, 14), 'diffEditor.removedLineBackground': tint(removed, 14),
    'peekView.border': accent, 'peekViewEditor.background': panel, 'peekViewResult.background': side, 'peekViewTitle.background': raised, 'peekViewTitleLabel.foreground': bright, 'peekViewTitleDescription.foreground': soft, 'peekViewResult.selectionBackground': chosen, 'peekViewResult.selectionForeground': bright,

    // Terminal and the panel at the bottom
    'panel.background': panel, 'panel.border': mix(panel, line, Math.max(r.edges, 0.6)), 'panelTitle.activeForeground': mark, 'panelTitle.activeBorder': mark, 'panelTitle.inactiveForeground': soft, 'outputView.background': panel,
    'problemsErrorIcon.foreground': bad, 'problemsWarningIcon.foreground': warn, 'problemsInfoIcon.foreground': info, 'debugConsole.infoForeground': info, 'debugConsole.warningForeground': warn, 'debugConsole.errorForeground': bad,
    'terminal.background': panel, 'terminal.foreground': text, 'terminalCursor.foreground': mark, 'terminal.selectionBackground': tint(accent, 33), 'terminal.findMatchBackground': tint(find, 34), 'terminal.findMatchHighlightBackground': tint(find, 18), 'terminal.tab.activeBorder': mark,
    ...Object.fromEntries(ansi.flatMap((name, i) => [[`terminal.ansi${name}`, c.ansi[i]], [`terminal.ansiBright${name}`, c.ansi[i + 8]]])),

    // Status bar
    'statusBar.background': c.status, 'statusBar.foreground': c.onStatus, 'statusBar.border': mix(c.status, line, r.edges), 'statusBar.noFolderBackground': c.status, 'statusBar.debuggingBackground': button, 'statusBar.debuggingForeground': onButton,
    'statusBarItem.hoverBackground': see(c.onStatus, 16), 'statusBarItem.focusBorder': c.onStatus, 'statusBarItem.remoteBackground': mix(c.status, c.onStatus, 0.12), 'statusBarItem.remoteForeground': c.onStatus,
    'statusBarItem.errorBackground': mix(c.light ? '#ffffff' : '#000000', bad, c.light ? 1 : 0.5), 'statusBarItem.errorForeground': '#ffffff',

    // Small windows and messages
    'notifications.background': raised, 'notifications.foreground': text, 'notifications.border': line, 'notificationCenterHeader.background': hover, 'notificationToast.border': fieldLine, 'notificationLink.foreground': info,
    'quickInput.background': raised, 'quickInput.foreground': text, 'quickInputList.focusBackground': chosen, 'quickInputList.focusForeground': bright, 'quickInputTitle.background': hover, 'pickerGroup.border': line, 'pickerGroup.foreground': accent,
    'settings.headerForeground': text, 'settings.modifiedItemIndicator': mark, 'welcomePage.tileBackground': raised, 'welcomePage.progress.foreground': accent, 'debugToolBar.background': raised, 'debugToolBar.border': accent,

    // Git and charts
    'gitDecoration.addedResourceForeground': good, 'gitDecoration.untrackedResourceForeground': good, 'gitDecoration.modifiedResourceForeground': info, 'gitDecoration.deletedResourceForeground': bad, 'gitDecoration.ignoredResourceForeground': dim, 'gitDecoration.conflictingResourceForeground': special,
    'charts.red': bad, 'charts.green': good, 'charts.yellow': warn, 'charts.blue': info, 'charts.purple': special, 'charts.orange': mix(warn, bad, 0.5), 'charts.foreground': text, 'charts.lines': dim
  };
}

function panelColors(r) {
  const c = open(r);
  const [paper, ink] = list(r.bubble), [smash, onSmash] = list(r.smash), [on] = list(r.on);
  const { side, editor, raised, line, text, soft, dim, accent, mark, button, onButton, good, warn, bad, info, special, hover, edge } = c;
  const well = c.light ? editor : mix(editor, raised, 0.12);
  const press = mix(raised, text, c.light ? 0.04 : 0.06); // a normal button
  const push = c.light ? 0.14 : 0.22; // how far a button changes under the mouse
  const stage = c.light ? side : raised;
  const under = c.light ? '#6b6b72' : mix(editor, '#000000', 0.45); // hard shadows
  const pop = r.pop ? `#${r.pop}` : special;
  const dashboard = {
    side, bg: editor, card: raised, well, line, divider: line, glow: accent,
    text, heading: c.bright, soft, faint: soft, done: soft, cyan: info, 'link-hover': c.bright, gold: warn,
    tab: mark, 'tab-text': soft, 'tab-hover': hover, 'tabs-line': edge(side) === side ? line : mix(side, line, 0.8),
    main: button, 'main-hover': mix(button, c.light ? '#000000' : '#ffffff', push), 'main-text': onButton, raised: press, 'raised-hover': mix(raised, text, 0.16), 'raised-text': text, 'button-line': mix(line, dim, 0.2), 'hover-line': accent,
    focus: accent, 'input-line': mix(line, dim, 0.8), hint: mix(dim, text, 0.12),
    progress: accent, green: good, code: c.code.string, limit: good, red: bad, trouble: bad, pink: pop, 'pink-hover': mix(pop, c.light ? '#000000' : '#ffffff', push), 'pink-shadow': mix(pop, '#000000', 0.45)
  };
  const companion = {
    plum: stage, drop: under, muted: soft, cream: c.bright, 'stage-line': c.light ? line : under, outline: c.bright, raised: c.light ? '#e2e2dd' : mix(raised, text, 0.1), on: c.light ? '#a9c0d6' : on, off: under, knob: c.light ? '#ffffff' : soft,
    paper, 'paper-text': ink, gold: smash, 'gold-text': onSmash, 'gold-hover': mix(smash, c.light ? '#000000' : '#ffffff', push), 'gold-light': mix(smash, '#ffffff', 0.45), 'gold-edge': mix(smash, '#000000', 0.4)
  };
  return cleanPalette(Object.fromEntries(TOKENS.map((t) => [t.id, (t.sheet === 'dashboard' ? dashboard : companion)[t.id.slice(t.sheet.length + 1)]])));
}

const THEMES = RECIPES.map((r) => ({
  id: r.id, name: r.name, about: r.about, dark: !r.light, look: cleanLook(r.look), panels: panelColors(r), vscode: vscodeColors(r), code: open(r).code, style: { ...r.style }
}));
const BY_ID = new Map(THEMES.map((t) => [t.id, t]));
const theme = (id) => (typeof id === 'string' ? BY_ID.get(id) ?? null : null);

// ---------- One theme of your own ----------
// { id, name, base?, panels?, vscode?, smidge? }. base is one of the ready themes. It gives the code colors and every color of
// VS Code you did not choose. A part that is not there was not changed. panels always holds the whole palette, like the setting
// itself, so {} means the original one. vscode holds only the colors you chose.
const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const small = (x) => isObject(x) && Object.keys(x).length <= MAX_KEYS && JSON.stringify(x).length <= MAX_FILE;
const plainName = (x) => [...(typeof x === 'string' ? x : '').slice(0, 400).replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 40).join('').trim();

// Takes over what is known and good, and counts the rest. usable: there is at least one good thing in it
function readParts(raw) {
  const out = {};
  let left = 0;
  let usable = false;
  const take = (name, value, dropped) => { out[name] = value; left += dropped; usable = true; };
  if (raw.base !== undefined) { if (theme(raw.base)) take('base', raw.base, 0); else left++; }
  if (raw.panels !== undefined) {
    const keys = small(raw.panels) ? Object.keys(raw.panels) : null;
    const good = keys?.filter((id) => TOKENS.some((t) => t.id === id) && hex(raw.panels[id])) ?? [];
    if (keys && (good.length || !keys.length)) take('panels', cleanPalette(raw.panels), keys.length - good.length); else left += keys?.length || 1;
  }
  if (raw.vscode !== undefined) {
    const keys = small(raw.vscode) ? Object.keys(raw.vscode) : null;
    const good = {};
    if (keys) for (const { id, alpha } of COLORS) { const x = Object.hasOwn(raw.vscode, id) && color(raw.vscode[id], alpha); if (x) good[id] = x; }
    const { length } = Object.keys(good);
    if (keys && (length || !keys.length)) take('vscode', good, keys.length - length); else left += keys?.length || 1;
  }
  if (raw.smidge !== undefined) {
    const s = small(raw.smidge) ? raw.smidge : {};
    const colors = isObject(s.colors) ? s.colors : {};
    const known = Object.keys(colors).filter((id) => PARTS.some((p) => p.id === id) && hex(colors[id])).length;
    const wrong = Object.keys(colors).length - known;
    if (LOOKS.some((l) => l.id === s.base) || known || PATTERNS.some((p) => p.id === s.pattern)) take('smidge', cleanLook(s), wrong); else left += wrong || 1;
  }
  return { parts: out, left, usable };
}

const isOwnId = (id) => typeof id === 'string' && /^own-[a-z0-9]{4,32}$/.test(id);
const newId = () => `own-${crypto.randomBytes(8).toString('hex')}`;
const no = (text) => ({ ok: false, text });

// The stored list. What is broken goes, the rest stays
function cleanOwn(raw) {
  const out = [];
  try {
    for (const one of Array.isArray(raw) ? raw : []) {
      if (out.length >= MAX_OWN) break;
      try {
        if (!isObject(one) || !isOwnId(one.id) || out.some((t) => t.id === one.id)) continue;
        const { parts: found, usable } = readParts(one);
        if (usable) out.push({ id: one.id, name: plainName(one.name) || 'My theme', ...found });
      } catch { /* one that can't even be read */ }
    }
  } catch { /* the same for the list */ }
  return out;
}

// "Sakura copy", then "Sakura copy 2". Two themes with one name could not be told apart
function freeName(name, taken) {
  const wanted = plainName(name) || 'My theme';
  for (let i = 1; ; i++) {
    const end = i === 1 ? '' : ` ${i}`;
    const next = [...wanted].slice(0, 40 - end.length).join('').trimEnd() + end;
    if (!taken.some((t) => t.name.toLowerCase() === next.toLowerCase())) return next;
  }
}

// All of these leave the list they get as it is. They give { ok: true, list, theme }, or { ok: false, text } with a sentence for you
function addOwn(raw, made) {
  const own = cleanOwn(raw);
  if (own.length >= MAX_OWN) return no(`You have ${MAX_OWN} themes of your own. Remove one first.`);
  let found;
  try { found = isObject(made) ? readParts(made) : null; } catch { /* below */ }
  // Something you just made must be complete. Leaving out a color without a word would be a surprise
  if (!found?.usable || found.left) return no('These colors could not be read, so nothing was saved.');
  let id = newId();
  while (own.some((t) => t.id === id)) id = newId();
  const next = { id, name: freeName(made.name, [...THEMES, ...own]), ...found.parts };
  return { ok: true, list: [...own, next], theme: next };
}

function copyOwn(raw, id) {
  const ready = theme(id);
  const from = ready ? { name: ready.name, base: ready.id, panels: ready.panels, smidge: ready.look } : cleanOwn(raw).find((t) => t.id === id);
  if (!from) return no('This theme is not there any more.');
  return addOwn(raw, { ...from, name: `${[...from.name].slice(0, 33).join('').trimEnd()} copy` });
}

const change = (raw, id, job) => {
  if (theme(id)) return no('This one came with smidge.vscode, so it always stays as it is. Make a copy to change it.');
  const own = cleanOwn(raw);
  const at = own.findIndex((t) => t.id === id);
  return at < 0 ? no('This theme is not there any more.') : job(own, at);
};
const renameOwn = (raw, id, name) => change(raw, id, (own, at) => {
  if (!plainName(name)) return no('Type a name first.');
  const next = { ...own[at], name: freeName(name, [...THEMES, ...own.filter((_, i) => i !== at)]) };
  return { ok: true, list: own.with(at, next), theme: next };
});
const removeOwn = (raw, id) => change(raw, id, (own, at) => ({ ok: true, list: own.toSpliced(at, 1), theme: own[at] }));

// ---------- Theme files ----------
// Nothing but a name and plain colors can come out of a file: { name, base?, panels?, vscode?, smidge?, usable, left }, or null
// when it is some other file. left counts what was left out. A look in a file may be one you have not opened yet,
// so the host still has to ask checkLook() with your level before Smidge wears it
function openTheme(text) {
  if (typeof text !== 'string' || text.length > MAX_FILE) return null;
  try {
    const x = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!isObject(x)) return null;
    if (Object.hasOwn(x, 'cursedArcadePalette')) { // a palette from Theme Studio 1
      const old = openFile(text);
      if (!old) return null;
      const { usable, left } = readParts({ panels: x.colors });
      return { name: old.name, ...(usable && { panels: old.colors }), usable: old.usable, left };
    }
    if (x.smidgeTheme !== FORMAT) return null;
    const own = (key) => (Object.hasOwn(x, key) ? x[key] : undefined);
    const { parts: found, left, usable } = readParts({ base: own('base'), panels: own('panels'), vscode: own('vscode'), smidge: own('smidge') });
    return { name: plainName(own('name')) || 'My theme', ...found, usable, left };
  } catch { return null; }
}

// Gives the text of a file, or null when there is nothing in it that could be shared
function writeTheme(from) {
  try {
    const ready = theme(from?.id);
    const { parts: found, usable } = readParts(ready ? { base: ready.id, panels: ready.panels, smidge: ready.look } : isObject(from) ? from : {});
    return usable ? `${JSON.stringify({ smidgeTheme: FORMAT, name: plainName(from.name) || 'My theme', ...found }, null, 2)}\n` : null;
  } catch { return null; }
}

module.exports = { KEY, plainName, MAX_OWN, MAX_FILE, CODE, THEMES, theme, cleanOwn, addOwn, copyOwn, renameOwn, removeOwn, openTheme, writeTheme };
