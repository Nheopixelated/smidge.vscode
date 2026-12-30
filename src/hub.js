// Agent Hub: a tab for AI tools that are already on this computer. It finds them, starts them after you said yes, and shows
// what they answer. The page never starts anything. It only sends names from the list in receive(), and everything it
// says is checked here. How a tool is found, started and stopped is in src/agents/, without VS Code.
const vscode = require('vscode');
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const { PROVIDERS, provider } = require('./agents/providers');
const { find, version } = require('./agents/find');
const { start, noQuestions } = require('./agents/run');
const { Sessions, MAX_QUESTION, MAX_OPEN } = require('./agents/sessions');
const { clean, words, mark, MAX_TOOLS } = require('./agents/custom');
const { refuse, redact, canStartOthers } = require('./agents/guard');
const { cssFor } = require('./palette');

const KEY = 'agents'; // your own tools and the hidden ones, for all projects
const YES = 'agentsAllowed'; // what you said yes to, only for this project
const TELL_EVERY = 100; // ms between two messages to the page while an answer is written
const HOW = { chat: 'Quick chat (text only)', terminal: 'Real terminal' };

class Hub {
  constructor(context, { trusted, folders, colors }) {
    Object.assign(this, { context, trusted, folders, colors });
    this.panel = null;
    this.folder = null; // the folder you chose yourself
    this.choosing = false; // a question or a file window is open
    this.seen = new Map(); // tool id -> its program, so the page doesn't search the disk with every change
    this.versions = new Map(); // program -> its version, or null while it is being asked. Only after a click
    this.running = new Set(); // programs that were only started to ask for their version
    this.terminals = new Map(); // id -> { terminal, agent, cwd, started }
    this.count = 0;
    this.news = new Map(); // chat id -> new text for the page
    this.timer = null;
    this.desk = new Sessions({ find: (tool) => this.find(tool), start, tool: (id) => this.tool(id), allow: (x) => this.allow(x), onChange: (id, entry) => this.note(id, entry) });
    context.subscriptions.push({ dispose: () => this.dispose() },
      vscode.window.onDidCloseTerminal((closed) => { for (const [id, x] of this.terminals) if (x.terminal === closed) { this.terminals.delete(id); this.tell(); } }),
      vscode.workspace.onDidGrantWorkspaceTrust(() => this.tell()),
      vscode.workspace.onDidChangeWorkspaceFolders(() => this.tell()));
  }

  // ---------- The tools ----------
  get stored() {
    const raw = this.context.globalState.get(KEY);
    return { own: clean(raw?.own), off: (Array.isArray(raw?.off) ? raw.off : []).filter((id) => !!provider(id)) };
  }

  tool(id) { return typeof id === 'string' ? provider(id) ?? this.stored.own.find((t) => t.id === id) ?? null : null; }

  find(tool) {
    const claude = tool.id === 'claude' && vscode.extensions.getExtension('anthropic.claude-code')?.extensionPath; // the add-on brings its own copy
    const program = find(tool, { env: process.env, platform: process.platform, extra: claude ? [path.join(claude, 'resources', 'native-binary')] : [] });
    this.seen.set(tool.id, program);
    return program;
  }

  known(tool) { return this.seen.has(tool.id) ? this.seen.get(tool.id) : this.find(tool); }

  describe(tool, sessions) {
    const own = !tool.command;
    const program = this.known(tool);
    const wrong = own && program ? refuse(program.file, tool.args) : null;
    const mine = sessions.filter((s) => s.agent === tool.id);
    const status = mine.some((s) => ['working', 'stopping', 'open'].includes(s.state)) ? 'Running'
      : !program ? 'Not found' : wrong ? 'Not allowed'
        : mine.some((s) => s.needsSignIn) ? 'Needs setup' : mine.some((s) => s.state === 'error') ? 'Error' : 'Available';
    return {
      id: tool.id, name: tool.name, status, own, off: this.stored.off.includes(tool.id), found: !!program,
      company: own ? 'Added by you' : tool.company, about: own ? wrong || 'A tool you added yourself.' : tool.about,
      tried: own ? null : tool.tried, chat: !!this.desk.chatOf(tool), terminal: !own || tool.mode === 'terminal',
      limits: own ? [tool.mode === 'chat' ? 'Each question starts it again, so it does not remember the one before.' : 'It opens in the real terminal.'] : tool.limits,
      signIn: own ? '' : tool.signIn, file: program ? program.before[0] ?? program.file : own ? tool.file : '', words: own ? tool.args : [],
      version: (program && this.versions.get(this.nameOf(program))) || ''
    };
  }

  nameOf(program) { return [program.file, ...program.before].join('\n'); }

  // Starts a known tool for a moment, only to ask for its version. This needs your click, or your yes to a chat.
  // Nobody knows what your own tool would do with that question, so it is never asked
  async askVersion(tool) {
    if (!tool?.command || !this.trusted()) return;
    const program = this.find(tool);
    if (!program || this.versions.has(this.nameOf(program)) || refuse(program.file, program.before)) return;
    this.versions.set(this.nameOf(program), null);
    let run;
    const text = await version(program, (x) => { run = x; this.running.add(x); });
    this.running.delete(run);
    this.versions.set(this.nameOf(program), text ?? 'It gave no answer');
    this.tell();
  }

  // ---------- The page ----------
  open() {
    if (this.panel) return this.panel.reveal();
    const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    const panel = vscode.window.createWebviewPanel('cursedArcade.agentHub', 'Agent Hub', vscode.ViewColumn.Active, {
      enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [media]
    });
    this.panel = panel;
    panel.iconPath = vscode.Uri.joinPath(media, 'arcade.svg');
    panel.onDidDispose(() => { if (this.panel === panel) this.panel = null; }); // the chats stay until VS Code closes
    panel.webview.onDidReceiveMessage((msg) => this.receive(msg));
    panel.webview.html = this.html(panel.webview);
  }

  post(msg) { this.panel?.webview.postMessage(msg); }
  recolor() { this.post(this.colors.message); }

  get sessions() {
    return [...this.desk.list(), ...[...this.terminals].map(([id, x]) => ({ id, agent: x.agent, mode: 'terminal', cwd: x.cwd, state: 'open', title: '', started: x.started, last: x.started, links: [] }))];
  }

  // The folder a new chat would use, or null when you have to choose first
  get here() { return this.folder ?? (this.folders().length === 1 ? this.folders()[0] : null); }

  tell() {
    if (!this.panel) return;
    const { sessions } = this;
    this.post({
      type: 'hub-state', still: vscode.workspace.getConfiguration('cursedArcade').get('animations') === false, trusted: this.trusted(), folder: this.here, folders: this.folders().length, most: { letters: MAX_QUESTION, chats: MAX_OPEN },
      agents: [...PROVIDERS, ...this.stored.own].map((tool) => this.describe(tool, sessions)), sessions
    });
  }

  // Something changed in a chat. The page hears about it a few times a second, however fast the text comes
  note(id, entry) {
    if (!this.panel) return;
    const list = this.news.get(id) ?? [];
    this.news.set(id, list);
    if (!entry) list.changed = true;
    else if (entry.more && list.at(-1)?.n === entry.n) list.at(-1).text += entry.text;
    else list.push({ ...entry });
    this.timer ??= setTimeout(() => this.flush(), TELL_EVERY);
  }

  flush() {
    clearTimeout(this.timer);
    this.timer = null;
    let changed = false;
    for (const [id, list] of this.news) {
      const s = this.desk.get(id);
      changed ||= !!list.changed;
      if (s && list.length) this.post({ type: 'hub-add', id, first: this.first(s), entries: [...list] });
    }
    this.news.clear();
    if (changed) this.tell();
  }

  first(s) { return s.entries.find((e) => e.kind !== 'gone')?.n ?? 0; } // older entries are gone
  say(text, id) { this.post({ type: 'hub-note', id, text }); }

  async receive(msg) {
    if (msg?.type !== 'hub' || typeof msg.do !== 'string') return;
    const { id, agent, text, n } = msg;
    const now = { // these need no question
      ready: () => this.ready(),
      ask: () => this.ask(id, text),
      stop: () => this.desk.stop(id),
      close: () => this.close(id)
    };
    const one = { // these can open a question or a window, so there is only one at a time
      new: () => this.newChat(this.tool(agent)),
      terminal: () => (this.terminals.has(id) ? this.terminals.get(id).terminal.show() : this.openTerminal(this.tool(agent))),
      folder: () => this.chooseFolder(),
      check: async () => { if (provider(agent) && (await this.mayRun())) await this.askVersion(provider(agent)); },
      add: () => this.addTool(),
      remove: () => this.removeTool(this.tool(agent)),
      install: () => { const tool = provider(agent); return tool && this.openPage(tool.install, `The page of ${tool.company} explains how to get ${tool.name}.`); },
      link: () => { const list = this.desk.get(id)?.links; return Number.isInteger(n) && Array.isArray(list) && n >= 0 && n < list.length ? this.openPage(list[n], 'This address comes from an AI tool, so look at it first.') : undefined; }
    };
    try {
      if (Object.hasOwn(now, msg.do)) return void await now[msg.do]();
      if (!Object.hasOwn(one, msg.do) || this.choosing) return;
      this.choosing = true;
      try { await one[msg.do](); } finally { this.choosing = false; }
    } catch (error) {
      console.error('Agent Hub:', redact(String(error?.message)).slice(0, 300));
      this.say('That did not work. Please try again.', typeof id === 'string' ? id : undefined);
    }
  }

  ready() {
    this.news.clear();
    this.seen.clear(); // Look again
    this.recolor();
    this.tell();
    for (const { id } of this.desk.list()) {
      const s = this.desk.get(id);
      this.post({ type: 'hub-add', id, all: true, first: this.first(s), entries: s.entries.map((e) => ({ ...e })) });
    }
  }

  // ---------- Before anything starts ----------
  async mayRun() {
    if (this.trusted()) return true;
    const pick = await vscode.window.showWarningMessage('This folder is in safe mode, so no tool can start here. Trust it first if you know where it came from.', 'Trust settings');
    if (pick === 'Trust settings') await vscode.commands.executeCommand('workbench.trust.manage');
    return false;
  }

  async where() {
    if (this.here) return this.here;
    if (this.folders().length > 1) {
      const pick = await vscode.window.showWorkspaceFolderPick({ placeHolder: 'In which folder should the tool work?' });
      return pick?.uri?.scheme === 'file' ? pick.uri.fsPath : null;
    }
    const pick = await vscode.window.showInformationMessage('A tool works in one folder. Open your project folder first, or choose a folder just for the Agent Hub.', 'Choose a folder');
    return pick === 'Choose a folder' ? this.chooseFolder() : null;
  }

  async chooseFolder() {
    const from = this.here ?? this.folders()[0];
    const [picked] = (await vscode.window.showOpenDialog({ title: 'Folder for new chats', openLabel: 'Use this folder', canSelectFiles: false, canSelectFolders: true, canSelectMany: false, ...(from && { defaultUri: vscode.Uri.file(from) }) })) || [];
    if (!picked || picked.scheme !== 'file' || !path.isAbsolute(picked.fsPath)) return null;
    this.folder = picked.fsPath;
    this.tell();
    return this.folder;
  }

  // The question before the first start. A yes counts for this project only, and only while nothing of it changes
  allow({ tool, program, args, cwd, mode }) {
    const job = async () => {
      const key = mark({ id: tool.id, ...program, args, mode, cwd });
      const known = this.context.workspaceState.get(YES);
      const list = (Array.isArray(known) ? known : []).filter((x) => typeof x === 'string');
      if (list.includes(key)) return true;
      const others = tool.command ? [] : canStartOthers(args);
      const wide = [os.homedir(), path.parse(cwd).root].some((x) => path.relative(x, cwd) === '');
      const pick = await vscode.window.showWarningMessage(`Start ${tool.name} in "${path.basename(cwd) || cwd}"?`, {
        modal: true,
        detail: [
          [`Program: ${program.file}`, program.before.length && `Script: ${program.before.join(' ')}`, `Words it gets: ${args.join(' ') || 'none'}`, `Folder: ${cwd}`, `How: ${HOW[mode]}`].filter(Boolean).join('\n'),
          others.length > 0 && `Careful: ${others.join(' and ')} can make this tool start other programs, and the Agent Hub can't see which ones. Only go on when you know why it is there.`,
          wide && 'Careful: this is not one project. The tool would see everything in it.',
          `${tool.name} can read the files in this folder. It may also change files or run commands, as far as its own rules allow. smidge.vscode does not hold it back.`,
          tool.company && `Your questions go to the AI service that ${tool.name} uses, the same way as without smidge.vscode.`,
          'You are asked again when anything of this changes.'
        ].filter(Boolean).join('\n\n')
      }, 'Start');
      if (pick !== 'Start' || !this.trusted()) return false;
      await this.context.workspaceState.update(YES, [...list, key].slice(-200));
      return true;
    };
    // Two chats that begin at the same time ask one after the other
    const turn = (this.question ?? Promise.resolve()).then(job);
    this.question = turn.catch(() => {});
    return turn;
  }

  // Finds the program, the folder and your yes. Gives nothing when one of them is missing
  async prepare(tool, mode) {
    if (!(await this.mayRun())) return null;
    const program = this.find(tool);
    if (!program) {
      if (!tool.command) { this.say(`${tool.name} is not at its place any more. Remove it and add it again.`); this.tell(); }
      else await this.openPage(tool.install, `${tool.name} was not found on this computer. The page of ${tool.company} explains how to get it. When you have it, come back and press Look again.`);
      return null;
    }
    const args = mode === 'chat' ? this.desk.words(tool, null) : tool.command ? tool.terminal.args : tool.args;
    const wrong = refuse(program.file, [...program.before, ...args]);
    if (wrong) { this.say(wrong); return null; }
    const cwd = await this.where();
    if (!cwd || !(await this.allow({ tool, program, args, cwd, mode }))) return null;
    this.askVersion(tool).catch(() => {});
    return { program, args, cwd };
  }

  // ---------- What the buttons do ----------
  async newChat(tool) {
    if (!tool) return;
    if (!this.desk.chatOf(tool)) return this.say(`${tool.name} only works in the real terminal.`);
    const go = await this.prepare(tool, 'chat');
    if (!go) return;
    const made = this.desk.create({ agent: tool.id, mode: 'chat', cwd: go.cwd });
    if (!made.id) return this.say(made.text);
    this.flush();
    this.post({ type: 'hub-show', id: made.id });
  }

  async ask(id, text) {
    if (typeof id !== 'string' || !this.desk.get(id)) return;
    if (!(await this.mayRun())) return;
    const result = await this.desk.ask(id, text);
    if (!result.ok && this.desk.get(id)) this.say(result.text, id);
  }

  close(id) {
    if (typeof id !== 'string') return;
    if (this.terminals.has(id)) this.terminals.get(id).terminal.dispose(); // VS Code tells us when it is gone
    else this.desk.close(id);
  }

  async openTerminal(tool) {
    if (!tool || (!tool.command && tool.mode !== 'terminal')) return;
    if (this.terminals.size >= MAX_OPEN) return this.say(`${MAX_OPEN} terminals are open. Close one first.`);
    const go = await this.prepare(tool, 'terminal');
    if (!go) return;
    const terminal = vscode.window.createTerminal({
      name: tool.name, shellPath: go.program.file, shellArgs: [...go.program.before, ...go.args], cwd: go.cwd,
      env: Object.fromEntries(noQuestions(process.env).map((name) => [name, null])) // null takes a name away
    });
    this.terminals.set(`terminal-${++this.count}`, { terminal, agent: tool.id, cwd: go.cwd, started: Date.now() });
    terminal.show();
    this.tell();
  }

  async openPage(address, why) {
    const pick = await vscode.window.showInformationMessage('Open this page in your browser?', { modal: true, detail: `${address}\n\n${why}` }, 'Open page');
    if (pick === 'Open page') await vscode.env.openExternal(vscode.Uri.parse(address));
  }

  async store(change) {
    const { own, off } = { ...this.stored, ...change };
    await this.context.globalState.update(KEY, { own, off });
    this.tell();
  }

  async addTool() {
    if (this.stored.own.length >= MAX_TOOLS) return this.say(`You have ${MAX_TOOLS} tools of your own. Remove one first.`);
    const [picked] = (await vscode.window.showOpenDialog({ title: 'Choose the program of the AI tool', openLabel: 'Choose', canSelectMany: false })) || [];
    if (!picked) return;
    const file = picked.fsPath;
    const name = await vscode.window.showInputBox({
      title: 'Add your own tool (1 of 3)', prompt: 'What should it be called?', value: path.parse(file).name.slice(0, 40),
      validateInput: (x) => (x.trim() && x.length <= 40 ? null : 'Type a name with 1 to 40 letters.')
    });
    if (name === undefined) return;
    const typed = await vscode.window.showInputBox({
      title: 'Add your own tool (2 of 3)', prompt: 'Words it needs when it starts, as its own help page says. You can leave this empty.', placeHolder: 'chat --model small',
      validateInput: (x) => refuse(file, words(x))
    });
    if (typed === undefined) return;
    const how = await vscode.window.showQuickPick([
      { label: HOW.terminal, detail: 'For tools you talk to inside a terminal. If you are not sure, choose this.', mode: 'terminal' },
      { label: HOW.chat, detail: 'For tools that read one question, print one answer and stop.', mode: 'chat' }
    ], { title: 'Add your own tool (3 of 3)', placeHolder: 'How does it work?' });
    if (!how) return;
    const [tool] = clean([{ id: `own-${crypto.randomBytes(5).toString('hex')}`, name, file, args: words(typed), mode: how.mode }]);
    const wrong = tool ? refuse(tool.file, tool.args) : 'The name or the words could not be used.';
    if (wrong) return void await vscode.window.showWarningMessage(wrong);
    const pick = await vscode.window.showInformationMessage(`Add "${tool.name}"?`, {
      modal: true,
      detail: `Program: ${tool.file}\nWords it gets: ${tool.args.join(' ') || 'none'}\nHow: ${HOW[tool.mode]}\n\nYou see it in the Agent Hub in all your projects. In each folder it asks you before it starts for the first time.\n\nOnly add programs you trust.`
    }, 'Add it');
    if (pick !== 'Add it') return;
    await this.store({ own: [...this.stored.own, tool] });
    this.post({ type: 'hub-show', agent: tool.id });
  }

  // Your own tool is taken out. A built-in one is only hidden, and the same button brings it back
  async removeTool(tool) {
    if (!tool) return;
    const { own, off } = this.stored;
    if (tool.command) return this.store({ off: off.includes(tool.id) ? off.filter((id) => id !== tool.id) : [...off, tool.id] });
    const pick = await vscode.window.showWarningMessage(`Remove "${tool.name}" from the Agent Hub?`, { modal: true, detail: 'Its open chats are closed. The program itself stays on your computer.' }, 'Remove it');
    if (pick !== 'Remove it') return;
    for (const s of this.sessions) if (s.agent === tool.id) this.close(s.id);
    await this.store({ own: own.filter((t) => t.id !== tool.id) });
  }

  html(webview) {
    const nonce = crypto.randomBytes(16).toString('base64');
    const media = (name) => webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', name));
    const colors = cssFor('dashboard', this.colors.palette); // your own palette, so the first picture is right
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'nonce-${nonce}'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'">
<link rel="stylesheet" href="${media('hub.css')}">
${colors && `<style nonce="${nonce}" id="first-colors">${colors}</style>\n`}<title>Agent Hub</title>
</head>
<body data-place="hub">
<main id="app"></main>
${['palette.js', 'font.js', 'hub.js'].map((s) => `<script nonce="${nonce}" src="${media(s)}"></script>`).join('\n')}
</body>
</html>`;
  }

  // VS Code closes, or the add-on is turned off: every program we started has to go
  dispose() {
    clearTimeout(this.timer);
    this.panel?.dispose();
    for (const run of this.running) run.stop();
    this.desk.dispose();
  }
}

module.exports = { Hub };
