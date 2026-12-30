// The real link to Claude Code, using its official "hooks" feature.
// Claude Code runs our small script on certain events; the script adds a line to a
// signal file; this module reads those lines. No link = no claims about Claude.
const fs = require('fs');
const os = require('os');
const path = require('path');

const SCRIPT = 'claude-signal.ps1';
const EDIT_TOOLS = 'Edit|Write|NotebookEdit';
// Event -> which tools it applies to (null = always)
const EVENTS = {
  UserPromptSubmit: null,
  PreToolUse: EDIT_TOOLS,
  PostToolUseFailure: null,
  Notification: null,
  Stop: null,
  StopFailure: null,
  Interrupt: null
};

const isOurs = (hook) => !!hook && Array.isArray(hook.args) && hook.args.some((a) => typeof a === 'string' && a.endsWith(SCRIPT));

function checkShape(settings) {
  const isObject = (x) => x && typeof x === 'object' && !Array.isArray(x);
  if (!isObject(settings)) throw new Error('the file is not in the expected shape');
  if (settings.hooks === undefined) return;
  if (!isObject(settings.hooks)) throw new Error('its "hooks" section is not in the expected shape');
  for (const groups of Object.values(settings.hooks)) {
    if (!Array.isArray(groups)) throw new Error('its "hooks" section is not in the expected shape');
  }
}

// Takes out only our own entries. Everyone else's hooks stay exactly as they are.
function removeHooks(settings) {
  checkShape(settings);
  const next = structuredClone(settings);
  if (!next.hooks) return next;
  for (const [event, groups] of Object.entries(next.hooks)) {
    const kept = [];
    let changed = false;
    for (const group of groups) {
      if (!group || !Array.isArray(group.hooks) || !group.hooks.some(isOurs)) {
        kept.push(group);
        continue;
      }
      changed = true;
      const hooks = group.hooks.filter((h) => !isOurs(h));
      if (hooks.length) kept.push({ ...group, hooks });
    }
    if (!changed) continue;
    if (kept.length) next.hooks[event] = kept;
    else delete next.hooks[event];
  }
  if (!Object.keys(next.hooks).length) delete next.hooks;
  return next;
}

function addHooks(settings, script, log) {
  const next = removeHooks(settings);
  next.hooks = next.hooks || {};
  for (const [event, matcher] of Object.entries(EVENTS)) {
    const hook = {
      type: 'command',
      command: 'powershell.exe',
      // Everything after -File is an input for our script, so -Out must come last.
      args: ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script, '-Out', log],
      async: true, // runs in the background so Claude never waits for the mascot
      timeout: 5
    };
    next.hooks[event] = [...(next.hooks[event] || []), matcher ? { matcher, hooks: [hook] } : { hooks: [hook] }];
  }
  return next;
}

const isConnected = (settings) => {
  try {
    checkShape(settings);
    return Object.keys(EVENTS).every((e) => (settings.hooks?.[e] || []).some((g) => (g?.hooks || []).some(isOurs)));
  } catch {
    return false;
  }
};

// What a signal means: a mood for the mascot and a sentence for the dashboard.
function describe(signal) {
  const file = signal.file || 'a file';
  switch (signal.event) {
    case 'UserPromptSubmit': return { status: 'thinking', react: null, text: 'Claude got a message and is thinking' };
    case 'PreToolUse': return { status: 'coding', react: 'coding', text: `Claude is about to write in ${file}` };
    case 'PostToolUseFailure': return { status: 'thinking', react: 'error', text: "A step didn't work. Claude usually tries another way" };
    case 'Notification':
      return /permission|elicitation/.test(signal.notice || '')
        ? { status: 'waiting', react: null, text: 'Claude is waiting for your answer. Check the chat' }
        : /idle/.test(signal.notice || '')
          ? { status: 'idle', react: null, text: 'Claude is ready for your next message' }
          : null;
    case 'Stop': return { status: 'idle', react: 'success', text: 'Claude finished replying. Your turn' };
    case 'StopFailure': return { status: 'idle', react: 'error', text: 'Claude had to stop because of a connection or account problem' };
    case 'Interrupt': return { status: 'idle', react: null, text: 'You stopped Claude' };
    default: return null;
  }
}

function isInside(child, parent) {
  const norm = (p) => {
    const full = path.resolve(p);
    return process.platform === 'win32' ? full.toLowerCase() : full;
  };
  const rel = path.relative(norm(parent), norm(child));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

// Where everything of the connection is. This only makes names, it doesn't touch a file
function claudePlaces(storageDir) {
  const dir = path.join(storageDir, 'claude');
  return {
    settingsFile: path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'settings.json'),
    dir, script: path.join(dir, SCRIPT), log: path.join(dir, 'signals.jsonl')
  };
}

class ClaudeLink {
  constructor(storageDir, extensionDir) {
    Object.assign(this, claudePlaces(storageDir));
    this.source = path.join(extensionDir, 'hooks', SCRIPT);
    this.offset = 0;
    fs.mkdirSync(this.dir, { recursive: true });
  }

  readSettings() {
    let text;
    try {
      text = fs.readFileSync(this.settingsFile, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return { text: null, data: {} };
      throw err;
    }
    return { text, data: text.trim() ? JSON.parse(text.replace(/^\uFEFF/, '')) : {} };
  }

  get connected() {
    try {
      return fs.existsSync(this.script) && isConnected(this.readSettings().data);
    } catch {
      return false;
    }
  }

  installScript() {
    fs.copyFileSync(this.source, this.script);
  }

  // Both connect and disconnect: read, back up, change only our part, write.
  update(change) {
    const { text, data } = this.readSettings();
    const next = change(data);
    let backup = null;
    if (text !== null) {
      // Kept beside the original because that file can hold private values.
      backup = `${this.settingsFile}.before-cursed-arcade-${Date.now()}`;
      fs.writeFileSync(backup, text);
    }
    fs.mkdirSync(path.dirname(this.settingsFile), { recursive: true });
    fs.writeFileSync(this.settingsFile, JSON.stringify(next, null, 2) + '\n');
    return backup;
  }

  connect() {
    this.installScript();
    return this.update((data) => addHooks(data, this.script, this.log));
  }

  disconnect() {
    return this.update(removeHooks);
  }

  // Returns signals added since last time, only for the given project folders.
  readNew(folders) {
    let size;
    try {
      size = fs.statSync(this.log).size;
    } catch {
      this.offset = 0;
      return [];
    }
    if (size < this.offset) this.offset = 0; // the file was restarted
    if (size === this.offset) return [];
    const buffer = Buffer.alloc(size - this.offset);
    const handle = fs.openSync(this.log, 'r');
    let got;
    try {
      got = fs.readSync(handle, buffer, 0, buffer.length, this.offset);
    } finally {
      fs.closeSync(handle);
    }
    const end = buffer.subarray(0, got).lastIndexOf(10) + 1; // only whole lines
    this.offset += end;
    const signals = [];
    for (const line of buffer.toString('utf8', 0, end).split('\n')) {
      if (!line.trim()) continue;
      try {
        const s = JSON.parse(line);
        if (s.folder && folders.some((f) => isInside(s.folder, f))) signals.push(s);
      } catch { /* skip a damaged line */ }
    }
    return signals.sort((a, b) => a.time - b.time);
  }

  watch(onChange) {
    let timer;
    const watcher = fs.watch(this.dir, () => {
      clearTimeout(timer);
      timer = setTimeout(onChange, 60);
    });
    watcher.on('error', () => {});
    return { dispose: () => { clearTimeout(timer); watcher.close(); } };
  }
}

module.exports = { ClaudeLink, claudePlaces, addHooks, removeHooks, isConnected, describe, isInside };
