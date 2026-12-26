// "Cozy workspace" settings: applied only when you press the button,
// with a backup of the old values so everything can be put back.
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

const COZY = {
  // Looks
  'workbench.colorTheme': 'Cursed Arcade',
  'workbench.iconTheme': 'cursed-arcade-icons',
  // Easier reading
  'editor.fontSize': 16,
  'editor.lineHeight': 1.7,
  'editor.padding.top': 14,
  'editor.wordWrap': 'on',
  'editor.cursorBlinking': 'smooth',
  'editor.guides.bracketPairs': 'active',
  'terminal.integrated.fontSize': 14,
  'terminal.integrated.lineHeight': 1.2,
  // Less clutter
  'editor.minimap.enabled': false,
  'editor.stickyScroll.enabled': false,
  'breadcrumbs.enabled': false,
  'chat.disableAIFeatures': true, // hides the built-in Copilot chat; Claude Code is separate
  'workbench.startupEditor': 'none',
  // Easier to find things
  'explorer.compactFolders': false,
  'workbench.tree.indent': 16,
  'workbench.editor.wrapTabs': true,
  // Helpful habits
  'files.autoSave': 'afterDelay',
  // Claude Code opens on the right-hand side
  'claudeCode.preferredLocation': 'sidebar'
};

const KEY = 'cozyBackup';
const TODO = 'cozyTodo';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Changing this one can make VS Code restart its add-ons, so it always goes last.
const RESTARTS = 'chat.disableAIFeatures';
const lastly = (list, keyOf) => [...list].sort((a, b) => (keyOf(a) === RESTARTS) - (keyOf(b) === RESTARTS));

// Sorts the cozy settings into: free to set, already chosen by the user, and not available here.
function plan() {
  const config = vscode.workspace.getConfiguration();
  const free = [];
  const chosen = [];
  for (const [key, value] of Object.entries(COZY)) {
    const info = config.inspect(key);
    if (!info || info.defaultValue === undefined) continue; // this VS Code doesn't have it
    if (same(info.globalValue, value)) continue; // already cozy
    (info.globalValue === undefined ? free : chosen).push({ key, value, old: info.globalValue });
  }
  return { free, chosen };
}

async function apply(context, items) {
  const config = vscode.workspace.getConfiguration();
  // If Set Up runs twice, keep the oldest "before" values.
  const backup = { ...context.globalState.get(KEY, {}) };
  for (const { key, value, old } of items) {
    const before = backup[key] ? backup[key].old : old;
    backup[key] = { old: before === undefined ? null : before, wasSet: backup[key] ? backup[key].wasSet : old !== undefined, applied: value };
  }
  // Save the backup before touching anything. Also write a copy people can read.
  await context.globalState.update(KEY, backup);
  const dir = path.join(context.globalStorageUri.fsPath, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `vscode-settings-${Date.now()}.json`), JSON.stringify(backup, null, 2));

  // Remember what is left, so an interruption can't leave the job half done.
  await context.globalState.update(TODO, items.map(({ key, value }) => ({ key, value, before: config.inspect(key)?.globalValue ?? null })));
  const failed = [];
  for (const { key, value } of lastly(items, (i) => i.key)) {
    try {
      await config.update(key, value, vscode.ConfigurationTarget.Global);
    } catch {
      failed.push(key);
    }
  }
  await context.globalState.update(TODO, undefined);
  return failed;
}

// Called when VS Code starts: finishes a setup that was cut off partway.
async function resume(context) {
  const todo = context.globalState.get(TODO);
  if (!todo) return 0;
  const config = vscode.workspace.getConfiguration();
  let finished = 0;
  for (const { key, value, before } of lastly(todo, (i) => i.key)) {
    const now = config.inspect(key)?.globalValue ?? null;
    if (same(now, value) || !same(now, before)) continue; // done already, or you changed it yourself
    try {
      await config.update(key, value, vscode.ConfigurationTarget.Global);
      finished++;
    } catch { /* this one setting stays as it was */ }
  }
  await context.globalState.update(TODO, undefined);
  return finished;
}

// Puts old values back, but leaves alone anything you changed yourself since then.
async function restore(context) {
  const backup = context.globalState.get(KEY);
  if (!backup) return null;
  const config = vscode.workspace.getConfiguration();
  const kept = [];
  const failed = {};
  let restored = 0;
  await context.globalState.update(TODO, undefined);
  for (const [key, entry] of lastly(Object.entries(backup), ([k]) => k)) {
    const now = config.inspect(key)?.globalValue;
    if (!same(now, entry.applied)) {
      kept.push(key);
      continue;
    }
    try {
      await config.update(key, entry.wasSet ? entry.old : undefined, vscode.ConfigurationTarget.Global);
      restored++;
    } catch {
      failed[key] = entry;
    }
  }
  // Anything that failed stays in the backup so it can be tried again.
  await context.globalState.update(KEY, Object.keys(failed).length ? failed : undefined);
  return { restored, kept, failed: Object.keys(failed) };
}

const isSetUp = (context) => !!context.globalState.get(KEY);

module.exports = { COZY, plan, apply, resume, restore, isSetUp };
