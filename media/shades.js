// Shades that follow a main color, so you choose a few colors and the rest fits. Only sums, nothing else:
// Theme Studio's page shows them, and src/studio.js counts them again before anything is written.
(function () {
  // How each VS Code color comes from the one it follows (the names and who follows whom are in src/workbench.js):
  // 'same', 'away 8': 8 percent away from it, lighter next to dark and darker next to bright, or 'clear 50': the same color, but only 50 percent solid
  const STEPS = {
    'editor.lineHighlightBackground': 'away 6', 'editorGutter.background': 'same', 'editorStickyScroll.background': 'away 4', 'minimap.background': 'same',
    'tab.activeBackground': 'same', 'tab.activeBorder': 'same', 'breadcrumb.background': 'same',

    'editorLineNumber.foreground': 'clear 50', 'editorWhitespace.foreground': 'clear 20', 'editorIndentGuide.background1': 'clear 15', 'editorCodeLens.foreground': 'clear 65', 'terminal.foreground': 'same',
    'editorLineNumber.activeForeground': 'same', 'terminalCursor.foreground': 'same',

    'editorIndentGuide.activeBackground1': 'clear 60', 'editorBracketMatch.background': 'clear 20', 'editorBracketMatch.border': 'same', 'list.focusOutline': 'same', 'list.highlightForeground': 'same',
    'activityBar.activeBorder': 'same', 'tab.activeBorderTop': 'same', 'editorGroup.dropBackground': 'clear 20', 'terminal.tab.activeBorder': 'same', 'statusBarItem.focusBorder': 'same',
    'panelTitle.activeBorder': 'same', 'textLink.foreground': 'same', 'progressBar.background': 'same', 'notificationToast.border': 'same', 'notificationLink.foreground': 'same',

    'editor.inactiveSelectionBackground': 'clear 60', 'editor.selectionHighlightBackground': 'clear 40', 'editor.wordHighlightBackground': 'clear 35', 'editor.wordHighlightStrongBackground': 'clear 50',
    'terminal.selectionBackground': 'same',

    'sideBar.foreground': 'same', 'sideBarTitle.foreground': 'same', 'sideBarSectionHeader.foreground': 'same', 'list.activeSelectionForeground': 'same', 'list.inactiveSelectionForeground': 'same',
    'tree.indentGuidesStroke': 'clear 25', 'activityBar.foreground': 'same', 'activityBar.inactiveForeground': 'clear 60', 'tab.activeForeground': 'same', 'tab.inactiveForeground': 'clear 70',
    'breadcrumb.foreground': 'clear 75', 'titleBar.activeForeground': 'same', 'titleBar.inactiveForeground': 'clear 70', 'commandCenter.foreground': 'same', 'statusBar.foreground': 'same',
    'panelTitle.activeForeground': 'same', 'panelTitle.inactiveForeground': 'clear 70', 'descriptionForeground': 'clear 75', 'disabledForeground': 'clear 50', 'button.secondaryForeground': 'same',
    'input.foreground': 'same', 'input.placeholderForeground': 'clear 60', 'dropdown.foreground': 'same', 'scrollbarSlider.background': 'clear 20', 'scrollbarSlider.hoverBackground': 'clear 32',
    'scrollbarSlider.activeBackground': 'clear 42', 'menu.foreground': 'same', 'menu.selectionForeground': 'same', 'quickInput.foreground': 'same', 'notifications.foreground': 'same',
    'gitDecoration.ignoredResourceForeground': 'clear 55',

    'sideBar.border': 'away 9', 'sideBarSectionHeader.background': 'away 5', 'editorGroupHeader.tabsBackground': 'same', 'tab.inactiveBackground': 'same', 'tab.hoverBackground': 'away 8',
    'tab.border': 'same', 'editorGroup.border': 'away 9', 'button.secondaryBackground': 'away 14', 'input.background': 'away 7', 'input.border': 'away 20', 'dropdown.background': 'away 6',
    'menu.background': 'away 5', 'quickInput.background': 'away 5', 'editorWidget.background': 'away 5', 'editorSuggestWidget.background': 'away 5', 'editorHoverWidget.background': 'away 5',
    'notifications.background': 'away 6', 'notifications.border': 'away 16',

    'list.inactiveSelectionBackground': 'clear 65', 'list.hoverBackground': 'clear 45', 'list.dropBackground': 'clear 60', 'menu.selectionBackground': 'same',
    'quickInputList.focusBackground': 'same', 'editorSuggestWidget.selectedBackground': 'same',

    'activityBar.activeBackground': 'away 7', 'activityBar.border': 'same', 'titleBar.activeBackground': 'same', 'titleBar.inactiveBackground': 'away 3', 'titleBar.border': 'away 9',
    'commandCenter.background': 'away 7', 'commandCenter.border': 'away 18',

    'activityBarBadge.background': 'same', 'statusBarItem.remoteBackground': 'same', 'button.hoverBackground': 'away 12', 'badge.background': 'same',
    'terminal.background': 'same', 'panel.border': 'away 9', 'outputView.background': 'same',
    'statusBar.border': 'same', 'statusBar.noFolderBackground': 'same', 'statusBarItem.hoverBackground': 'away 15'
  };
  const MOST = 0xcc; // like in src/workbench.js: a color that must stay see-through is never more solid than this

  const parts = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const solidness = (color) => (color.length === 9 ? parseInt(color.slice(7), 16) : 255);
  const two = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  const join = (list) => `#${list.map(two).join('')}`;
  const isDark = (color) => { const [r, g, b] = parts(color); return r * 0.3 + g * 0.59 + b * 0.11 < 128; };

  function shade(from, how, alpha) {
    const [way, amount] = how.split(' ');
    const share = Number(amount) / 100;
    let [rgb, solid] = [from.slice(0, 7), solidness(from)];
    if (way === 'away') rgb = join(parts(rgb).map((c) => (isDark(from) ? c + (255 - c) * share : c * (1 - share))));
    if (way === 'clear') solid *= share;
    if (alpha === 'must') solid = Math.min(solid, MOST);
    return alpha === 'no' || solid >= 255 ? rgb : rgb + two(solid);
  }

  // chosen: { id: '#rrggbb' or '#rrggbbaa' }, already checked. list: the colors of src/workbench.js. Gives only the shades, never what you chose
  function follow(chosen, list) {
    const out = {};
    for (const { id, follows, alpha } of list) {
      if (follows && Object.hasOwn(STEPS, id) && Object.hasOwn(chosen, follows) && !Object.hasOwn(chosen, id)) out[id] = shade(chosen[follows], STEPS[id], alpha);
    }
    return out;
  }

  // For the panels and Smidge, where we know both originals: the step between main and shade stays about the same next to another main color
  function step(main, shadeOfIt, next) {
    if (next === main) return shadeOfIt;
    const [from, to, own] = [parts(main), parts(shadeOfIt), parts(next)];
    const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    const lighter = average(to) > average(from);
    const steps = from.flatMap((f, i) => (lighter ? (f < 250 ? [(to[i] - f) / (255 - f)] : []) : (f > 5 ? [to[i] / f] : [])));
    const by = steps.length ? average(steps) : 1;
    return join(own.map((c) => (lighter ? c + (255 - c) * by : c * by)));
  }

  const shades = { STEPS, follow, step };
  if (typeof module === 'object' && module.exports) module.exports = shades;
  else window.smidgeShades = shades;
})();
