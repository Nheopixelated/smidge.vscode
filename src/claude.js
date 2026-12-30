// The real link to Claude Code, using its official "hooks" feature.
// Claude Code runs our small script on certain events; the script adds a line to a
// signal file; this module reads those lines. No link = no claims about Claude.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { replaceFile } = require('./save');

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

// Claude Code must never find half a settings file. So the new one is written beside the old one, and then takes its place in one step.
// When anything goes wrong before that, the old file is still there, untouched.
function writeSafely(file, text) {
  const link = fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink();
  const old = fs.statSync(file, { throwIfNoEntry: false });
  if (old) {
    try { fs.accessSync(file, fs.constants.W_OK); } catch { throw new Error('the settings file is read-only'); }
  }
  // A new file can't take the place of these: a link to a file that isn't there yet, a file with two names, or one that belongs to somebody else
  if (old ? old.nlink > 1 || (process.getuid && old.uid !== process.getuid()) : link) return fs.writeFileSync(file, text);
  const real = link ? fs.realpathSync(file) : file; // the link stays a link
  const dir = path.dirname(real), start = `${path.basename(real)}.smidge-`;
  // What stayed behind when the computer went off in the middle of it. Another window may be writing right now, so only old ones
  for (const name of fs.readdirSync(dir)) {
    const left = path.join(dir, name);
    if (name.startsWith(start) && /^[0-9a-f]{16}\.tmp$/.test(name.slice(start.length)) && Date.now() - (fs.statSync(left, { throwIfNoEntry: false })?.mtimeMs ?? Infinity) > 60000) fs.rmSync(left, { force: true });
  }
  const beside = path.join(dir, `${start}${crypto.randomBytes(8).toString('hex')}.tmp`);
  const mode = old ? old.mode & 0o777 : 0o666;
  try {
    fs.writeFileSync(beside, text, { flag: 'wx', mode, flush: true });
    if (old) fs.chmodSync(beside, mode); // the same people may read it as before
    replaceFile(beside, real);
  } catch (err) {
    try { fs.rmSync(beside, { force: true }); } catch { /* removed next time */ }
    throw err;
  }
}

const BACKUP = /^settings\.json\.before-cursed-arcade-\d{13}$/;
const KEEP_BACKUPS = 5;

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
    fs.mkdirSync(path.dirname(this.settingsFile), { recursive: true });
    if (text !== null) {
      // Kept beside the original because that file can hold private values.
      let now = Date.now();
      while (fs.existsSync(backup = `${this.settingsFile}.before-cursed-arcade-${now}`)) now++;
      fs.writeFileSync(backup, text, { flag: 'wx', mode: fs.statSync(this.settingsFile).mode & 0o777 });
    }
    try { writeSafely(this.settingsFile, JSON.stringify(next, null, 2) + '\n'); } finally { this.tidyBackups(backup); }
    return backup;
  }

  // Every change makes a copy, so they would pile up. The first one always stays: it shows how it was before us
  tidyBackups(latest) {
    const dir = path.dirname(this.settingsFile);
    try {
      const ours = fs.readdirSync(dir, { withFileTypes: true }).filter((x) => x.isFile() && BACKUP.test(x.name)).map((x) => path.join(dir, x.name)).sort();
      for (const file of ours.slice(1, -KEEP_BACKUPS)) if (file !== latest) fs.rmSync(file, { force: true });
    } catch { /* one copy too many does no harm */ }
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
