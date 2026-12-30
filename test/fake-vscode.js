// A pretend VS Code for the tests. It writes down everything the add-on asks for, so a test can also check
// what did NOT happen. What a test does not care about answers with "anything", a thing that accepts every call.
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');
const assert = require('node:assert/strict');

// Tests can look at another copy of the project: ARCADE_ROOT=C:/other/copy node test/theme.js
const ROOT = path.resolve(__dirname, process.env.ARCADE_ROOT || '..');
const made = [];
const temp = () => made[made.push(fs.mkdtempSync(path.join(os.tmpdir(), 'cursed arcade '))) - 1];
process.on('exit', () => { for (const dir of made) try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* still in use */ } });

const anything = () => new Proxy(function () {}, {
  get: (t, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : anything()), set: () => true, apply: anything, construct: anything
});
const having = (known) => new Proxy(known, { get: (t, k) => (k in t ? t[k] : anything()) });

const uri = (file) => ({ scheme: 'file', fsPath: file, path: file.split(path.sep).join('/'), toString: () => `file:///${file.split(path.sep).join('/')}` });
const joinPath = (base, ...parts) => uri(path.join(base.fsPath, ...parts));

// One webview. say() is what its page would send, and heard is everything the page was told.
// reply: a pretend page. It gets every message, and what it does with it happens a moment later, like in a real one.
function webview() {
  const listeners = [];
  const heard = [];
  const web = {
    listeners, reply: null,
    heard, options: undefined, html: '', cspSource: 'https://safe.example',
    asWebviewUri: (u) => `https://safe.example/${path.relative(ROOT, u.fsPath).split(path.sep).join('/')}`,
    postMessage: async (m) => { const copy = structuredClone(m); heard.push(copy); if (web.reply) setImmediate(() => web.reply?.(copy, web)); return true; }, // a real page gets a copy too
    onDidReceiveMessage: (f, self) => { if (self) f = f.bind(self); listeners.push(f); return { dispose() { listeners.splice(listeners.indexOf(f), 1); } }; },
    say: (m) => Promise.all(listeners.map((f) => f(m)))
  };
  return web;
}

// ---------- Settings ----------
// They behave like those of the real VS Code (checked in 1.151):
//   get() gives all places merged, also inside objects, and is a picture from the moment of getConfiguration()
//   inspect() always gives the newest values, one for each place, as copies
//   update() writes one whole setting in one place, or fails with an error
const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const merge = (a, b) => (isObject(a) && isObject(b) ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, Object.hasOwn(b, k) ? (Object.hasOwn(a, k) ? merge(a[k], b[k]) : b[k]) : a[k]])) : b);
// Settings that VS Code knows, with their values when you never touched them. Others can't be read with inspect() or written
const DEFAULTS = {
  'workbench.colorTheme': 'Dark Modern', 'workbench.preferredDarkColorTheme': 'Dark Modern', 'workbench.preferredLightColorTheme': 'Light Modern',
  'workbench.preferredHighContrastColorTheme': 'Default High Contrast', 'workbench.preferredHighContrastLightColorTheme': 'Default High Contrast Light',
  'window.autoDetectColorScheme': false, 'window.autoDetectHighContrast': true, 'workbench.colorCustomizations': {}, 'workbench.iconTheme': 'vs-seti',
  'editor.tokenColorCustomizations': {}, 'editor.semanticTokenColorCustomizations': {},
  'editor.fontSize': 14, 'editor.lineHeight': 0, 'editor.padding.top': 0, 'editor.wordWrap': 'off', 'editor.cursorBlinking': 'blink', 'editor.guides.bracketPairs': false,
  'terminal.integrated.fontSize': 14, 'terminal.integrated.lineHeight': 1, 'editor.minimap.enabled': true, 'editor.stickyScroll.enabled': true, 'breadcrumbs.enabled': true,
  'chat.disableAIFeatures': false, 'workbench.startupEditor': 'welcomePage', 'explorer.compactFolders': true, 'workbench.tree.indent': 8, 'workbench.editor.wrapTabs': false,
  'files.autoSave': 'off', 'files.exclude': { '**/.git': true }
};

// store: { user, project }, two plain objects like the two settings.json files. Give the same store again to restart VS Code with the same files.
// life counts the writes until VS Code "dies": that write never happens and never comes back. Writes to the memory count too.
function fakeSettings({ store, world, log, folders }) {
  store.user ??= {};
  store.project ??= {};
  const known = { ...DEFAULTS };
  const listeners = [];
  const places = () => [known, store.user, ...(folders() ? [store.project] : [])];
  const everything = () => { const keys = new Set(places().flatMap(Object.keys)); return Object.fromEntries([...keys].map((k) => [k, copy(places().filter((p) => Object.hasOwn(p, k)).map((p) => p[k]).reduce(merge))])); };
  const inside = (all, name) => { // 'workbench' gives an object with everything below it
    if (Object.hasOwn(all, name)) return all[name];
    const out = {};
    for (const [k, v] of Object.entries(all)) if (k.startsWith(`${name}.`)) { const words = k.slice(name.length + 1).split('.'); const last = words.pop(); let at = out; for (const w of words) at = isObject(at[w]) ? at[w] : (at[w] = {}); at[last] = v; }
    return Object.keys(out).length ? out : undefined;
  };
  const settings = {
    store, known, fail: null, // fail: (key, place, value) => what goes wrong, or nothing
    get: (key) => everything()[key],
    // The theme that VS Code really shows, by its own rules. world.kind: 1 light, 2 dark, 3 high contrast, 4 light high contrast
    theme() {
      const all = everything();
      const { kind } = world;
      if (kind >= 3 && all['window.autoDetectHighContrast']) return all[kind === 3 ? 'workbench.preferredHighContrastColorTheme' : 'workbench.preferredHighContrastLightColorTheme'];
      if (all['window.autoDetectColorScheme']) return all[kind === 1 || kind === 4 ? 'workbench.preferredLightColorTheme' : 'workbench.preferredDarkColorTheme'];
      return all['workbench.colorTheme'];
    }
  };
  const write = async (section, short, value, target) => {
    const key = section ? `${section}.${short}` : short;
    log.config.push([section, short, value, target].slice(0, target === undefined ? 3 : 4));
    await null;
    await world.alive();
    if (!Object.hasOwn(known, key) && !key.startsWith('cursedArcade.')) throw new Error(`Unable to write to Settings because ${key} is not a registered configuration.`);
    const place = target === true || target === 1 ? 'user' : target === false || target === 2 || target === 3 ? 'project' : folders() && Object.hasOwn(store.project, key) ? 'project' : 'user';
    if (place === 'project' && !folders()) throw new Error('Unable to write to Workspace Settings because no workspace is opened. Please open a workspace first and try again.');
    const wrong = settings.fail?.(key, place, value);
    if (wrong) throw wrong instanceof Error ? wrong : new Error('Unable to write into user settings. Please open the user settings to correct errors/warnings in it and try again.');
    if (value === undefined) delete store[place][key];
    else store[place][key] = copy(value);
    log.written.push([place, key]);
    for (const f of [...listeners]) f({ affectsConfiguration: (x) => key === x || key.startsWith(`${x}.`) });
  };
  settings.api = {
    getConfiguration: (section = '') => {
      const all = everything();
      const full = (k) => (section ? `${section}.${k}` : k);
      return {
        get: (k, d) => copy(inside(all, full(k))) ?? d, has: (k) => inside(all, full(k)) !== undefined,
        inspect: (k) => { const key = full(k); return Object.hasOwn(known, key) ? { key, defaultValue: copy(known[key]), globalValue: copy(store.user[key]), workspaceValue: folders() ? copy(store.project[key]) : undefined, workspaceFolderValue: undefined } : undefined; },
        update: (...args) => write(section, ...args)
      };
    },
    onDidChangeConfiguration: (f) => { listeners.push(f); return { dispose() { listeners.splice(listeners.indexOf(f), 1); } }; }
  };
  return settings;
}

// memory is what VS Code keeps between two starts. Give the same one again to "restart".
// settings: { user, project }, see above. kind: 1 light, 2 dark, 3 high contrast, 4 light high contrast.
// roots: the open folders. trusted: whether you trust them. world.run answers commands of VS Code, and world.known lists them.
function fakeVscode({ memory = {}, workspace = {}, project = temp(), roots = [project], trusted = true, storage = temp(), values = {}, extensions = {}, settings: store = {}, kind = 2 } = {}) {
  const log = { config: [], ran: [], asked: [], kept: [], opened: [], errors: [], terminals: [], written: [], copied: [], pasted: 0, dialogs: [] };
  const world = { kind, life: Infinity, memory, workspace, run: null, known: null, project, storage, log, panels: [], views: {}, commands: {}, files: {}, answer: () => undefined, pick: undefined, broken: false, clipboard: '', noClipboard: false, refuse: null }; // refuse: (key, box) => true when only this one can't be kept
  const clip = () => { if (world.noClipboard) throw new Error('the clipboard is in use'); };
  // Before every write. world.delay can make it wait, and after world.life writes VS Code was closed in the middle of something
  world.alive = async () => { await world.delay?.(); if (world.life-- <= 0) await new Promise(() => {}); };
  const own = (u) => { const inside = path.relative(storage, u.fsPath); return !inside.startsWith('..') && !path.isAbsolute(inside); };
  const disk = async () => { if (world.noDisk) throw new Error('NoPermissions (FileSystemError): no room'); await world.alive(); };
  const settings = fakeSettings({ store, world, log, folders: () => roots.length > 0 });
  world.settings = settings;
  for (const [k, v] of Object.entries({ mode: 'arcade', animations: true, openLobbyOnStartup: false, statusBarButtons: true, ...values })) settings.known[`cursedArcade.${k}`] = v;
  const ask = (kind) => async (message, ...rest) => {
    const options = typeof rest[0] === 'object' && rest[0] !== null && !('title' in rest[0]) ? rest.shift() : {};
    const question = { kind, message, options, buttons: rest };
    log.asked.push(question);
    return world.answer(question);
  };
  const createWebviewPanel = (type, title, column, options) => {
    const gone = [];
    const looks = [];
    const panel = {
      type, title, options, webview: webview(), visible: true, active: true, closed: false, revealed: 0,
      reveal() { panel.revealed++; },
      onDidDispose: (f) => { gone.push(f); return { dispose() {} }; },
      onDidChangeViewState: (f) => { looks.push(f); return { dispose() {} }; },
      show(visible) { panel.visible = panel.active = visible; for (const f of looks) f({ webviewPanel: panel }); }, // you went to another tab, or came back
      dispose() { if (panel.closed) return; panel.closed = true; for (const f of gone) f(); }
    };
    world.panels.push(panel);
    return panel;
  };
  world.vscode = having({
    ViewColumn: { Active: -1, Beside: -2, One: 1 }, ConfigurationTarget: { Global: 1, Workspace: 2, WorkspaceFolder: 3 }, DiagnosticSeverity: { Error: 0 },
    StatusBarAlignment: { Left: 1, Right: 2 }, ColorThemeKind: { Light: 1, Dark: 2, HighContrast: 3, HighContrastLight: 4 },
    Uri: { file: uri, joinPath, parse: (x) => ({ scheme: x.split(':')[0], toString: () => x }) },
    env: having({ openExternal: async (u) => { log.opened.push(String(u)); return true; }, clipboard: { writeText: async (x) => { clip(); log.copied.push(x); world.clipboard = x; }, readText: async () => { clip(); log.pasted++; return world.clipboard; } } }),
    extensions: having({ getExtension: (id) => extensions[id], all: Object.values(extensions) }),
    commands: having({
      registerCommand: (name, f) => { world.commands[name] = f; return { dispose() {} }; },
      executeCommand: async (name, ...args) => { log.ran.push([name, ...args]); return world.run?.(name, ...args); },
      getCommands: async () => [...(world.known ?? []), ...Object.keys(world.commands)]
    }),
    languages: having({ getDiagnostics: () => [] }),
    workspace: having({
      workspaceFolders: roots.length ? roots.map((dir, index) => ({ name: path.basename(dir), index, uri: uri(dir) })) : undefined, isTrusted: trusted, findFiles: async () => [], asRelativePath: (u) => path.basename(u.fsPath ?? u),
      ...settings.api,
      // The add-on's own folder is a real one in the temp folder. Every other file only exists in world.files
      fs: having({
        stat: async (u) => (own(u) ? (({ size, mtimeMs, ctimeMs }, isDir) => ({ type: isDir ? 2 : 1, size, mtime: mtimeMs, ctime: ctimeMs }))(fs.statSync(u.fsPath), fs.statSync(u.fsPath).isDirectory()) : { type: 1, size: Buffer.byteLength(world.files[u.fsPath]), mtime: 0, ctime: 0 }),
        readFile: async (u) => (own(u) ? fs.readFileSync(u.fsPath) : Buffer.from(world.files[u.fsPath])),
        writeFile: async (u, x) => {
          if (!own(u)) { world.files[u.fsPath] = Buffer.from(x).toString('utf8'); return; }
          await disk();
          fs.mkdirSync(path.dirname(u.fsPath), { recursive: true }); // the real one does that too
          fs.writeFileSync(u.fsPath, x);
        },
        createDirectory: async (u) => { if (own(u)) { await disk(); fs.mkdirSync(u.fsPath, { recursive: true }); } },
        readDirectory: async (u) => (own(u) ? fs.readdirSync(u.fsPath, { withFileTypes: true }).map((x) => [x.name, x.isDirectory() ? 2 : 1]) : []),
        delete: async (u, { recursive = false } = {}) => { if (own(u)) { await disk(); fs.rmSync(u.fsPath, { recursive }); } else delete world.files[u.fsPath]; },
        rename: async (a, b, { overwrite = false } = {}) => { await disk(); if (!overwrite && fs.existsSync(b.fsPath)) throw new Error('FileExists'); fs.renameSync(a.fsPath, b.fsPath); }
      })
    }),
    window: having({
      get activeColorTheme() { return { kind: world.kind }; },
      tabGroups: { all: [] }, state: { focused: false, active: false }, createWebviewPanel,
      createStatusBarItem: () => ({ show() {}, hide() {}, dispose() {} }),
      registerWebviewViewProvider: (id, provider) => { world.views[id] = provider; return { dispose() {} }; },
      showInformationMessage: ask('info'), showWarningMessage: ask('warning'), showErrorMessage: ask('error'),
      showQuickPick: async (items, options = {}) => { const question = { kind: 'pick', message: options.title ?? options.placeHolder, options, buttons: await items }; log.asked.push(question); return world.answer(question); },
      showInputBox: async (options = {}) => { const question = { kind: 'input', message: options.title ?? options.prompt, options, buttons: [] }; log.asked.push(question); return world.answer(question); },
      showWorkspaceFolderPick: async (options = {}) => { const question = { kind: 'folder', message: options.placeHolder, options, buttons: world.vscode.workspace.workspaceFolders }; log.asked.push(question); return world.answer(question); },
      createTerminal: (options) => { const terminal = { options, said: [], shown: 0, closed: false, show() { terminal.shown++; }, sendText(...x) { terminal.said.push(x); }, dispose() { terminal.closed = true; } }; log.terminals.push(terminal); return terminal; },
      createOutputChannel: () => { const write = (...x) => { log.errors.push(x.map(String).join(' ')); }; return having({ append: write, appendLine: write, info: write, warn: write, error: write, debug: write, trace: write, dispose() {} }); },
      showSaveDialog: async (options) => { log.dialogs.push(options); return world.pick && uri(world.pick); }, showOpenDialog: async (options) => { log.dialogs.push(options); return world.pick && [uri(world.pick)]; }
    })
  });
  const box = (name, memory) => ({
    get: (k, d) => (Object.hasOwn(memory, k) ? structuredClone(memory[k]) : d), keys: () => Object.keys(memory), setKeysForSync() {},
    update: async (k, v) => {
      if (world.broken || world.refuse?.(k, name)) throw new Error('disk full');
      await world.alive();
      log.kept.push([name, k]);
      if (v === undefined) delete memory[k];
      else memory[k] = JSON.parse(JSON.stringify(v));
    }
  });
  world.context = {
    subscriptions: [], extensionPath: ROOT, extensionUri: uri(ROOT), extension: { id: 'cursed-arcade.cursed-arcade' },
    globalStorageUri: uri(storage), globalState: box('global', memory), workspaceState: box('workspace', workspace), secrets: { get: async () => undefined, store: async (k) => { log.kept.push(['secret', k]); }, delete: async () => {}, onDidChange: () => ({ dispose() {} }) }
  };
  return world;
}

// Forgets every loaded file of the add-on, so the next require() is a fresh start
function forget() {
  const own = path.join(ROOT, 'src') + path.sep;
  for (const file of Object.keys(require.cache)) if (file.startsWith(own)) delete require.cache[file];
}

// Starts the whole add-on in a pretend VS Code, and always stops it again
async function withArcade(options, run) {
  const world = fakeVscode(options);
  const load = Module._load;
  const claude = process.env.CLAUDE_CONFIG_DIR;
  const real = { ...console };
  for (const name of ['log', 'info', 'warn', 'error', 'debug']) console[name] = (...args) => { world.log.errors.push(args.map((x) => x?.stack ?? String(x)).join(' ')); }; // some tests break things on purpose
  process.env.CLAUDE_CONFIG_DIR = temp(); // never the real Claude settings
  Module._load = (name, ...rest) => (name === 'vscode' ? world.vscode : load(name, ...rest));
  forget();
  try {
    world.arcade = require(path.join(ROOT, 'src', 'extension')).activate(world.context);
    // Opens a side panel the way VS Code does, and lets its page say hello
    world.side = async (place) => {
      const view = { visible: true, webview: webview(), onDidDispose() {}, onDidChangeVisibility() {} };
      world.views[`cursedArcade.${place}`].resolveWebviewView(view);
      await view.webview.say({ type: 'ready' });
      return view.webview;
    };
    return await run(world);
  } finally {
    for (const d of world.context.subscriptions) d.dispose?.();
    Module._load = load;
    Object.assign(console, real);
    if (claude === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = claude;
    forget();
  }
}

// Loads a file of the add-on for a test. When it isn't there, that is one clear failure and the rest of its tests are skipped
function part(...names) {
  const { test } = require('node:test');
  const load = Module._load;
  Module._load = (name, ...rest) => (name === 'vscode' ? anything() : load(name, ...rest)); // some files ask for VS Code as soon as they load
  try { return require(path.join(ROOT, 'src', ...names)); } catch (error) {
    test(`src/${names.join('/')} can be loaded`, () => { throw error; });
    return null;
  } finally { Module._load = load; }
}

// The page may only load our own files, and only scripts and styles that carry the secret word of this page
function checkPage(html) {
  const policy = html.match(/Content-Security-Policy" content="([^"]*)"/)[1];
  const word = policy.match(/script-src 'nonce-([^']+)'/)?.[1];
  assert.match(policy, /default-src 'none'/);
  assert.ok(word?.length >= 16 && !/unsafe|\*|https?:(?!\/\/safe\.example)/.test(policy), policy);
  for (const [tag] of html.matchAll(/<(?:script|style)\b[^>]*>/g)) assert.ok(tag.includes(`nonce="${word}"`), tag);
  if (/<style/.test(html)) assert.ok(policy.match(/style-src ([^;]*)/)[1].includes(`'nonce-${word}'`), 'the first paint would have the old colors');
  assert.ok(!/\son\w+\s*=|javascript:|\sstyle=/i.test(html), 'code or style inside a tag');
  for (const [, link] of html.matchAll(/(?:src|href)="([^"]*)"/g)) assert.ok(link.startsWith('https://safe.example/media/') && fs.existsSync(path.join(ROOT, link.slice(21))), link);
  return word;
}

module.exports = { ROOT, part, checkPage, temp, anything, having, fakeVscode, withArcade, forget };
