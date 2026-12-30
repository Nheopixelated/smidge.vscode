// smidge.vscode: the main file. It gathers facts about your project,
// sends them to the panels, and carries out the buttons you press.
const vscode = require('vscode');
const path = require('path');
const crypto = require('crypto');
const { pickQuests } = require('./ideas');
const { samePath, EARN_EVERY, SaveFile, levelFor, weekOf, ACHIEVEMENTS, QUEST_SIZES, BOSS_XP, BOSS_HEARTS } = require('./save');
const { explain, plainText } = require('./explain');
const { detectProject } = require('./project');
const { ClaudeLink, describe, isInside } = require('./claude');
const { Usage } = require('./usage');
const { Festival } = require('./festival');
const { findNewer } = require('./newer');
const { cssFor } = require('./palette');
const { Studio } = require('./studio');
const { Hub } = require('./hub');
const { checkup } = require('./checkup');
const { sayBroken } = require('./broken');
const setup = require('./setup');

const SKIP = ['node_modules', '.git', 'dist', 'build', 'out', '.next', '.venv', 'venv', '__pycache__', '.cache'];
const SKIP_GLOB = `**/{${SKIP.join(',')}}/**`;
const FILE_LIMIT = 500;
const BONK_EVERY = 10 * 1000; // how often Smidge is bonked while Claude works
const LOOK_EVERY = 3 * 60 * 1000; // how often we look for a newer version of smidge.vscode, at most
const QUIET_AFTER = 5 * 60 * 1000; // no Claude signal for this long = we stop claiming it is busy

const run = (command, ...args) => vscode.commands.executeCommand(command, ...args);
const settings = () => vscode.workspace.getConfiguration('cursedArcade');

function activate(context) {
  // First of all, so it can still say what is wrong when something below can't start
  context.subscriptions.push(vscode.commands.registerCommand('cursedArcade.checkup', () => checkup(context)));
  const storage = context.globalStorageUri.fsPath;
  let save, claude;
  try {
    save = new SaveFile(storage);
    claude = new ClaudeLink(storage, context.extensionPath);
  } catch (error) {
    console.error('smidge.vscode can\'t make its folder:', error);
    sayBroken(context);
    return;
  }
  const disposables = context.subscriptions;

  const folder = () => vscode.workspace.workspaceFolders?.find((f) => f.uri.scheme === 'file');
  const folders = () => (vscode.workspace.workspaceFolders || []).filter((f) => f.uri.scheme === 'file').map((f) => f.uri.fsPath);
  const projectKey = () => folder()?.uri.fsPath || '';

  // ---------- Things we have noticed (kept only while VS Code is open) ----------
  let files = { ready: false, count: 0, limited: false, recent: [] };
  const deleted = new Map();
  const touched = new Map(); // files that changed while VS Code was open
  let commandError = null;
  let previewUrl = null;
  let playTerminal = null;
  let activity = [];
  let claudeStatus = { status: 'idle', time: 0 };
  let linked = claude.connected;
  const usage = new Usage();
  let festivalTimer;
  const festival = new Festival(context, () => { clearTimeout(festivalTimer); festivalTimer = setTimeout(() => refresh(), 400); });
  festival.showFocus(false); // after a restart the window is a normal one
  disposables.push({ dispose: () => clearTimeout(festivalTimer) });
  const studio = new Studio(context, () => recolor(), () => levelFor(save.read().xp).level); // Theme Studio: the colors of these panels, and what Smidge wears
  const hub = new Hub(context, { trusted: () => vscode.workspace.isTrusted, folders, colors: studio }); // Agent Hub: AI tools on this computer

  // ---------- Panels ----------
  const views = new Map(); // 'mascot' | 'dashboard' | 'lobby' -> webview
  const seen = new Map(); // the same names -> a question: can you see this panel right now?
  const canSee = (...places) => places.some((place) => views.has(place) && seen.get(place)?.());
  let lobbyPanel = null;

  // New colors: open panels change right away, hidden ones get a new page, so the old colors never flash when they come back
  const redraws = new Set();
  const recolor = () => {
    send(studio.message);
    send(studio.lookMessage);
    hub.recolor();
    for (const redraw of redraws) redraw();
    tellThemes();
  };

  function html(webview, place) {
    const nonce = crypto.randomBytes(16).toString('base64');
    const media = (name) => webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, 'media', name));
    const scripts = (place === 'mascot' ? ['palette.js', 'font.js', 'mascot.js', 'companion.js'] : ['palette.js', 'mascot.js', 'theme-card.js', 'dashboard.js'])
      .map((s) => `<script nonce="${nonce}" src="${media(s)}"></script>`).join('\n');
    const colors = cssFor(place === 'mascot' ? 'companion' : 'dashboard', studio.palette); // your own palette, so the first picture is right
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'nonce-${nonce}'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'">
${(place === 'mascot' ? ['look.css', 'companion.css'] : ['arcade.css']).map((s) => `<link rel="stylesheet" href="${media(s)}">`).join('\n')}
${colors && `<style nonce="${nonce}" id="first-colors">${colors}</style>\n`}<title>smidge.vscode</title>
</head>
<body data-place="${place}"${studio.lookTag}>
<main id="app"></main>
${scripts}
</body>
</html>`;
  }

  function host(panel, place) {
    const { webview } = panel;
    seen.set(place, () => panel.visible);
    let drawn;
    const draw = () => {
      drawn = studio.worn;
      webview.html = html(webview, place);
    };
    // A hidden panel is built again from its page when it comes back
    const redraw = () => { if (!panel.visible && drawn !== studio.worn) draw(); };
    redraws.add(redraw);
    (panel.onDidChangeVisibility ?? panel.onDidChangeViewState)?.(() => {
      redraw();
      lookForNewer();
    }, null, disposables);
    webview.options = { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')] };
    webview.onDidReceiveMessage(async (msg) => {
      if (msg?.type === 'ready') {
        views.set(place, webview);
        webview.postMessage(studio.message);
        webview.postMessage(studio.lookMessage);
        webview.postMessage({ type: 'state', state: snapshot() });
        if (place !== 'mascot') for (const msg of themesNow()) webview.postMessage(msg);
        countSoon();
        lookForNewer();
        return;
      }
      const action = msg?.type === 'do' && Object.hasOwn(actions, msg.name) ? actions[msg.name] : null;
      if (!action) return;
      try {
        await action(msg.value);
      } catch (err) {
        vscode.window.showErrorMessage(`smidge.vscode hit a snag: ${err.message}`);
      }
    }, null, disposables);
    panel.onDidDispose(() => { redraws.delete(redraw); if (views.get(place) === webview) views.delete(place); }, null, disposables);
    draw();
  }

  const send = (msg) => { for (const view of views.values()) view.postMessage(msg); };
  let shown = 'idle'; // the Claude status the panels were last given
  const refresh = () => {
    const state = snapshot();
    shown = state.claude.status;
    send({ type: 'state', state });
    updateStatusBar(state);
    tellThemes();
  };
  // What the section Themes shows. A new level can open a look, so this is looked at together with the rest
  const themesShown = {};
  function themesNow() { // only one section. When something is wrong with it, everything else still works
    try { return [studio.gallery, studio.summary]; } catch (error) { console.error('Theme Studio:', error); return []; }
  }
  function tellThemes(always) { // always: somebody clicked, and waits for an answer
    for (const msg of themesNow()) {
      const text = JSON.stringify(msg);
      if (!always && text === themesShown[msg.type]) continue;
      themesShown[msg.type] = text;
      for (const place of ['dashboard', 'lobby']) views.get(place)?.postMessage(msg);
    }
  }
  const react = (kind, text) => send({ type: 'react', kind, text });

  // ---------- What the panels show ----------
  function problems() {
    const roots = folders();
    const list = [];
    for (const [uri, items] of vscode.languages.getDiagnostics()) {
      if (uri.scheme !== 'file' || !roots.some((r) => isInside(uri.fsPath, r))) continue;
      for (const d of items) {
        if (d.severity !== vscode.DiagnosticSeverity.Error) continue;
        list.push({ uri, range: d.range, file: vscode.workspace.asRelativePath(uri, false), line: d.range.start.line + 1, message: d.message });
      }
    }
    return list;
  }

  function claudeNow() {
    if (!linked) return { connected: false, supported: process.platform === 'win32', status: 'idle', busy: false, activity: [] };
    // Signals alone miss two things: work that goes on after you answer a question, and
    // background helpers (or a second chat) still going after one chat stops. Newer replies show both.
    const { status, time } = claudeStatus;
    const work = usage.working(folders(), Math.max(time, Date.now() - QUIET_AFTER));
    if ((status === 'idle' && work.any) || (status === 'waiting' && work.chat)) {
      return { connected: true, supported: true, status: 'thinking', busy: true, quiet: false, activity: [{ text: 'Claude is still working', time: work.time }, ...activity].slice(0, 5) };
    }
    const busy = status !== 'idle';
    // A new reply in the chat file also proves Claude is still going.
    const lastSeen = Math.max(claudeStatus.time, usage.lastReply(folders()));
    const quiet = busy && Date.now() - lastSeen > QUIET_AFTER;
    return { connected: true, supported: true, status: quiet ? 'idle' : status, busy: work.any || (!quiet && ['thinking', 'coding'].includes(status)), quiet, activity: activity.slice(0, 5) };
  }

  function snapshot() {
    const game = save.read();
    const here = projectKey();
    const project = here ? detectProject(here) : null;
    const found = problems();
    const quests = game.quests.filter((q) => samePath(q.project, here));
    const link = claudeNow();
    const state = {
      mode: settings().get('mode'),
      animations: settings().get('animations'),
      trusted: vscode.workspace.isTrusted,
      isSetUp: setup.isSetUp(context),
      claudeInstalled: !!vscode.extensions.getExtension('anthropic.claude-code'),
      project: project && { ...project, name: folder().name, path: here, files: files.count, limited: files.limited, counted: files.ready, previewUrl },
      recent: files.recent,
      claude: link,
      usage: usage.summary(folders()),
      festival: festival.summary(),
      newer: newer && newer.version,
      errors: {
        command: commandError,
        count: found.length,
        items: found.slice(0, 4).map((p, index) => ({ index, file: p.file, line: p.line, message: p.message, ...explain(p.message) }))
      },
      level: { ...levelFor(game.xp), xp: game.xp },
      week: weekOf(game),
      quests,
      questSizes: QUEST_SIZES,
      bosses: game.bosses.filter((b) => samePath(b.project, here)),
      bossRules: { xp: BOSS_XP, hearts: BOSS_HEARTS },
      achievements: ACHIEVEMENTS.map((a) => ({ name: a.name, how: a.how, when: game.achievements[a.id] || 0 })),
      projects: game.projects.map((p) => ({ ...p, current: samePath(p.path, here) }))
    };
    state.next = suggest(state);
    return state;
  }

  // Simple rules, in order of importance. No guessing.
  function suggest(s) {
    const tips = [];
    const tip = (text, label, name, value) => tips.push({ text, label, name, value });
    if (!s.project) {
      tip('Open a folder. Each project lives in its own folder.', 'Open a folder', 'openFolder');
      return tips;
    }
    if (s.errors.command) tip('The last command had a problem. Ask Claude to help you fix it.', 'Ask Claude', 'askClaude', 'command');
    else if (s.errors.count) tip(`There ${s.errors.count === 1 ? 'is 1 thing' : `are ${s.errors.count} things`} to fix in your code.`, ...(s.claudeInstalled ? ['Ask Claude', 'askClaude', 'problems'] : ['Show me', 'thingsToFix']));
    if (s.project.kind === 'empty' && !s.claudeInstalled) tip('This folder is empty. Make your first file in it.', 'My files', 'myFiles');
    else if (s.project.kind === 'empty') tip('This folder is empty. Tell Claude what you want to make.', 'Start with Claude', 'askClaude', 'start');
    else if (s.project.missing) tip(`Install ${s.project.missing.name} so your project can run.`, `Get ${s.project.missing.name}`, 'getMissing');
    else if (s.project.install) tip('Download the pieces your project needs (first time only).', 'Get the pieces', 'install');
    else if (s.project.command || s.project.page || s.project.debug) tip('Run your project and see how it looks.', 'Play Project', 'play');
    const quest = s.mode === 'arcade' && s.quests.find((q) => !q.done);
    if (quest) tip(`Work on your quest: ${quest.title}`, 'Ask Claude', 'askQuest', quest.id);
    else if (s.mode === 'arcade' && s.project.kind !== 'empty') tip('Need something to do? I have quests for this project.', 'Give me 3 quests', 'giveQuests');
    // Last, because everything here works without it
    if (!s.claudeInstalled) tip('Would you like help from an AI? Claude Code is an add-on for that. You don\'t need it for anything else here.', 'Find Claude Code', 'findClaude');
    return tips.slice(0, 3);
  }

  // Runs a save-file change, then celebrates anything it unlocked.
  function play(change, reaction, text) {
    if (!change) return null;
    if (change.levelUp) react('levelup', `Level ${change.levelUp}! ${levelFor(change.state.xp).title}`);
    else if (change.unlocked.length) react('success', `Trophy: ${change.unlocked[0]}`);
    else if (reaction) react(reaction, text);
    refresh();
    return change.result;
  }

  // ---------- Talking to Claude ----------
  async function openClaude(prompt) {
    const extension = vscode.extensions.getExtension('anthropic.claude-code');
    if (!extension) {
      const pick = await vscode.window.showInformationMessage("Claude Code isn't installed in VS Code yet.", 'Show me');
      if (pick) await actions.findClaude();
      return;
    }
    await extension.activate();
    if (!prompt) return run('claude-vscode.sidebar.open');
    // The message is only placed in the chat box. You read it and press Enter yourself.
    // It is also copied, in case this Claude Code version can't fill the box.
    await vscode.env.clipboard.writeText(prompt);
    await run('claude-vscode.sidebar.open', { prompt });
    vscode.window.setStatusBarMessage('Message ready for Claude. If the chat box is empty, press Ctrl+V.', 8000);
  }

  const SIMPLE = 'I am a beginner, so please explain in simple words what you do.';
  const prompts = {
    start: () => `I want to make a new project in this empty folder. Ask me what I would like to build, suggest three small fun ideas, then help me start. ${SIMPLE}`,
    usage: () => '/usage',
    quests: () => `Please look at this project and suggest 5 small quests (things to build or improve) that fit it. Give each one a size: small, medium or big. Don't change any files yet. ${SIMPLE}`,
    run: () => `How do I run and preview this project? Please check the files and give me short steps. ${SIMPLE}`,
    problems: () => {
      const list = problems().slice(0, 5).map((p) => `- ${p.file}, line ${p.line}: ${p.message}`).join('\n');
      return `Please help me fix these problems:\n${list}\n\n${SIMPLE}`;
    },
    command: () => commandError && `I ran this in the terminal:\n${commandError.command}\n\nIt failed with:\n${commandError.output || `exit code ${commandError.code}`}\n\nWhat went wrong, and how do we fix it? ${SIMPLE}`
  };

  // ---------- Buttons ----------
  const actions = {
    openFolder: () => run('workbench.action.files.openFolder'),
    myFiles: () => run('workbench.view.explorer'),
    fixBugs: () => run('workbench.view.debug'),
    addOns: () => run('workbench.view.extensions'),
    thingsToFix: () => run('workbench.actions.view.problems'),
    commandCenter: () => run('workbench.action.terminal.toggleTerminal'),
    allCommands: () => run('workbench.action.showCommands'),
    findClaude: () => run('workbench.extensions.search', '@id:anthropic.claude-code'),
    claude: () => openClaude(),
    askClaude: (kind) => {
      const text = Object.hasOwn(prompts, kind) && prompts[kind]();
      return text ? openClaude(text) : undefined;
    },
    askQuest: (id) => {
      const quest = save.read().quests.find((q) => q.id === id);
      return quest && openClaude(`Help me with this task: ${quest.title}\n\nPlease go in small steps. ${SIMPLE}`);
    },
    askBoss: (id) => {
      const boss = save.read().bosses.find((b) => b.id === id);
      return boss && openClaude(`I am stuck on this bug: ${boss.bug}\n\nPlease help me find the cause first, then fix it. ${SIMPLE}`);
    },

    play: async () => {
      const here = folder();
      if (!here) return actions.openFolder();
      if (!vscode.workspace.isTrusted) {
        vscode.window.showInformationMessage('This folder is in safe mode, so nothing can run. Trust it first if you know where it came from.');
        return run('workbench.trust.manage');
      }
      const project = detectProject(here.uri.fsPath);
      if (project.missing) return actions.getMissing();
      if (project.debug) await run('workbench.action.debug.start');
      else if (project.page) await vscode.env.openExternal(vscode.Uri.joinPath(here.uri, project.page));
      else if (project.command) startInTerminal(project.command);
      else {
        vscode.window.showInformationMessage(project.steps[0]);
        return;
      }
      play(save.bump('plays'));
    },
    install: () => {
      const project = folder() && vscode.workspace.isTrusted && detectProject(projectKey());
      if (project && project.install) startInTerminal(project.install);
    },
    getMissing: () => {
      const project = folder() && detectProject(projectKey());
      if (project?.missing) return vscode.env.openExternal(vscode.Uri.parse(project.missing.url));
    },
    preview: () => previewUrl && vscode.env.openExternal(vscode.Uri.parse(previewUrl)),

    openFile: async (name) => {
      const known = files.recent.find((f) => f.name === name && f.kind !== 'deleted');
      if (known) await vscode.window.showTextDocument(vscode.Uri.file(known.path)).then(undefined, () => run('vscode.open', vscode.Uri.file(known.path)));
    },
    openProblem: async (index) => {
      const p = problems()[index];
      if (p) await vscode.window.showTextDocument(p.uri, { selection: p.range });
    },
    dismissError: () => { commandError = null; refresh(); },

    addQuest: (q) => play(save.addQuest(projectKey(), q?.title, q?.size), 'success', 'New quest!'),
    giveQuests: () => {
      const list = pickQuests(folder() ? detectProject(projectKey()).kind : 'any', save.usedTitles(projectKey()));
      if (!list.length) {
        vscode.window.showInformationMessage('You have had all my quests for this project! Press "Ask Claude for ideas" for new ones.');
        return;
      }
      play(save.addQuests(projectKey(), list), 'success', `${list.length} new ${list.length === 1 ? 'quest' : 'quests'}!`);
    },
    toggleQuest: (id) => {
      const change = save.toggleQuest(id);
      play(change, change.result?.done ? 'success' : null, `Quest done! +${change.result?.xp} XP`);
    },
    removeQuest: (id) => play(save.removeQuest(id)),
    addBoss: (bug) => {
      const change = save.addBoss(projectKey(), bug);
      play(change, 'error', `${change?.result.name} appears!`);
    },
    hitBoss: (id) => {
      const change = save.hitBoss(id);
      play(change, 'coding', 'Nice hit!');
    },
    defeatBoss: (id) => {
      const change = save.defeatBoss(id);
      play(change, 'success', `Boss defeated! +${BOSS_XP} XP`);
    },
    removeBoss: (id) => play(save.removeBoss(id)),

    addProject: async () => {
      const picked = await vscode.window.showOpenDialog({ canSelectFolders: true, canSelectFiles: false, openLabel: 'Add to my projects' });
      if (picked?.[0]) play(save.rememberProject(picked[0].fsPath, path.basename(picked[0].fsPath)));
    },
    openProject: (target) => {
      const known = save.read().projects.find((p) => p.path === target);
      if (known) return run('vscode.openFolder', vscode.Uri.file(known.path), { forceNewWindow: false });
    },
    forgetProject: (target) => play(save.forgetProject(target)),

    smash: async () => {
      if (settings().get('mode') !== 'arcade') {
        vscode.window.showInformationMessage('The mascot is resting. Switch to Arcade Mode to see it.');
        return;
      }
      if (!canSee('mascot', 'lobby')) {
        await run('cursedArcade.mascot.focus');
        await new Promise((done) => setTimeout(done, 600)); // give the panel a moment to appear
      }
      const change = save.bump('smashes');
      const earned = save.earn('bonk');
      react('coding', earned ? 'SMASH! +1 XP' : 'SMASH!');
      // Let the hammer finish before celebrating.
      if (earned?.levelUp) setTimeout(() => play(earned), 2800);
      else if (change.unlocked.length) setTimeout(() => react('success', `Trophy: ${change.unlocked[0]}`), 2800);
      refresh();
    },
    toggleMode: () => settings().update('mode', settings().get('mode') === 'arcade' ? 'beginner' : 'arcade', vscode.ConfigurationTarget.Global),
    toggleAnimations: () => settings().update('animations', !settings().get('animations'), vscode.ConfigurationTarget.Global),
    openLobby: () => openLobby(),
    festival: (screen) => festival.open(screen === 'settings' ? 'settings' : undefined),
    themeStudio: (tab) => studio.open(tab),
    wearPalette: async (id) => { await studio.wearPalette(id); tellThemes(true); },
    wearLook: async (id) => { await studio.wearLook(id); tellThemes(true); },
    useTheme: async (id) => { await studio.useTheme(id); tellThemes(true); },
    themeBack: async () => { await studio.themeBack(); tellThemes(true); },
    agentHub: () => hub.open(),
    festivalBrowser: () => festival.openInBrowser(),
    reload: () => newer && run('workbench.action.reloadWindow'),
    hide: async () => {
      lobbyPanel?.dispose();
      await run('workbench.view.explorer');
    },

    setup: async () => {
      const { free, chosen } = setup.plan();
      let items = free;
      if (chosen.length) {
        const pick = await vscode.window.showInformationMessage('Some settings are already the way you like them.', {
          modal: true,
          detail: `You chose these yourself:\n${chosen.map((c) => `- ${c.key}`).join('\n')}\n\nShould smidge.vscode change them too? A backup is made either way.`
        }, 'Keep mine', "Use smidge.vscode's");
        if (!pick) return;
        if (pick !== 'Keep mine') items = [...free, ...chosen];
      }
      const failed = await setup.apply(context, items);
      await run('workbench.view.explorer');
      if (vscode.extensions.getExtension('anthropic.claude-code')) await openClaude();
      await run('workbench.action.closePanel');
      refresh();
      react('success', 'Welcome home!');
      vscode.window.showInformationMessage(failed.length
        ? `Your workspace is cozy, but these settings could not be changed: ${failed.join(', ')}`
        : 'Your workspace is cozy! Your old settings are backed up. You can put them back from the Help tab.');
    },
    restore: async () => {
      const result = await setup.restore(context);
      refresh();
      if (!result) vscode.window.showInformationMessage('There is nothing to put back. smidge.vscode has not changed your settings.');
      else if (result.failed.length) vscode.window.showWarningMessage(`Some settings could not be put back: ${result.failed.join(', ')}. The backup is still saved, so you can try again.`);
      else vscode.window.showInformationMessage(`Put back ${result.restored} settings.${result.kept.length ? ` Left ${result.kept.length} alone because you changed them since.` : ''}`);
    },

    connect: async () => {
      if (process.platform !== 'win32') {
        vscode.window.showInformationMessage('Automatic reactions only work on Windows for now. The SMASH button still works.');
        return;
      }
      const pick = await vscode.window.showInformationMessage('Connect the mascot to Claude Code?', {
        modal: true,
        detail: [
          'This adds a few "hooks" to your Claude Code settings. A hook is a small script Claude Code runs when something happens, like starting to edit a file.',
          'The script writes a short note on this computer: the time, what happened, the file name and the project folder. It never saves your messages or code, and never sends anything online.',
          `Settings file: ${claude.settingsFile}`,
          'A backup is made first. It covers all your projects, and you can disconnect any time.'
        ].join('\n\n')
      }, 'Connect');
      if (pick !== 'Connect') return;
      try {
        claude.connect();
      } catch (err) {
        vscode.window.showErrorMessage(`I didn't change your Claude Code settings, because something about them is unusual: ${err.message}`);
        return;
      }
      linked = claude.connected;
      play(save.bump('connected'), 'success', 'Magic link made!');
      vscode.window.showInformationMessage("Connected! Send Claude a message to test it. If nothing shows up, start a new Claude chat.");
    },
    disconnect: () => {
      try {
        claude.disconnect();
      } catch (err) {
        vscode.window.showErrorMessage(`I couldn't change your Claude Code settings: ${err.message}`);
        return;
      }
      linked = claude.connected;
      activity = [];
      claudeStatus = { status: 'idle', time: 0 };
      refresh();
      vscode.window.showInformationMessage('Disconnected. The hooks were removed from your Claude Code settings.');
    }
  };

  // ---------- Command Center ----------
  function startInTerminal(command) {
    playTerminal?.dispose(); // only ever closes the one we opened ourselves
    previewUrl = null;
    playTerminal = vscode.window.createTerminal({
      name: 'Play Project',
      cwd: folder().uri,
      // Windows often blocks script files, which breaks npm and stops VS Code from telling us
      // when a command fails. This allows them in this one terminal only, at Microsoft's
      // "RemoteSigned" level. The computer's own setting is not changed.
      env: process.platform === 'win32' ? { PSExecutionPolicyPreference: 'RemoteSigned' } : {}
    });
    playTerminal.show(true);
    playTerminal.sendText(command);
    refresh();
  }

  async function readCommand(event) {
    const { execution, terminal } = event;
    let tail = '';
    try {
      for await (const chunk of execution.read()) {
        tail = (tail + chunk).slice(-8000);
        const url = terminal === playTerminal && /https?:\/\/(?:localhost|127\.0\.0\.1):\d{2,5}/.exec(plainText(tail));
        if (url && url[0] !== previewUrl) {
          previewUrl = url[0];
          refresh();
        }
      }
    } catch { /* the terminal closed */ }
    return plainText(tail);
  }

  const outputs = new WeakMap();
  // Codes that mean "you stopped it yourself with Ctrl+C", which isn't an error.
  const STOPPED = new Set([130, -1073741510, 3221225786]);
  disposables.push(
    vscode.window.onDidStartTerminalShellExecution((e) => outputs.set(e.execution, readCommand(e))),
    vscode.window.onDidEndTerminalShellExecution(async (e) => {
      if (e.terminal === playTerminal) previewUrl = null;
      if (e.exitCode === undefined || STOPPED.has(e.exitCode)) return refresh();
      if (e.exitCode === 0) {
        commandError = null;
        return refresh();
      }
      const waiting = outputs.get(e.execution);
      const output = waiting ? await Promise.race([waiting, new Promise((r) => setTimeout(() => r(''), 1000))]) : '';
      commandError = {
        command: e.execution.commandLine.value.slice(0, 200),
        code: e.exitCode,
        output: output.trim().slice(-1500),
        time: Date.now(),
        ...explain(output)
      };
      react('error', 'Oops! Let me look at that');
      refresh();
    }),
    vscode.window.onDidCloseTerminal((t) => {
      if (t !== playTerminal) return;
      playTerminal = null;
      previewUrl = null;
      refresh();
    })
  );

  // ---------- Recently changed files ----------
  async function scanFiles() {
    if (!folder()) {
      files = { ready: true, count: 0, limited: false, recent: [] };
      return;
    }
    const uris = await vscode.workspace.findFiles('**/*', SKIP_GLOB, FILE_LIMIT);
    // In a big project the search stops early, so add the files we saw changing.
    const all = new Map(uris.map((uri) => [uri.fsPath, uri]));
    for (const [name, uri] of touched) if (!all.has(name)) all.set(name, uri);
    const stats = await Promise.all([...all.values()].map(async (uri) => {
      try {
        const s = await vscode.workspace.fs.stat(uri);
        return { name: vscode.workspace.asRelativePath(uri, false), path: uri.fsPath, time: s.mtime, kind: s.mtime - s.ctime < 2000 ? 'new' : 'edited' };
      } catch {
        return null;
      }
    }));
    const present = stats.filter(Boolean);
    for (const f of present) deleted.delete(f.name);
    const recent = [...present, ...deleted.values()].sort((a, b) => b.time - a.time).slice(0, 6);
    files = { ready: true, count: present.length, limited: uris.length >= FILE_LIMIT, recent };
  }

  let scanTimer;
  const scanSoon = () => {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => scanFiles().then(refresh, () => {}), 700);
  };
  const skipped = (uri) => uri.fsPath.split(/[\\/]/).some((part) => SKIP.includes(part));
  const watcher = vscode.workspace.createFileSystemWatcher('**/*');
  const noticeFile = (u) => {
    if (skipped(u)) return;
    touched.delete(u.fsPath); // put it back at the end, as the newest
    touched.set(u.fsPath, u);
    if (touched.size > 50) touched.delete(touched.keys().next().value);
    scanSoon();
  };
  watcher.onDidCreate(noticeFile, null, disposables);
  watcher.onDidChange(noticeFile, null, disposables);
  watcher.onDidDelete((u) => {
    if (skipped(u)) return;
    const name = vscode.workspace.asRelativePath(u, false);
    touched.delete(u.fsPath);
    deleted.set(name, { name, path: u.fsPath, time: Date.now(), kind: 'deleted' });
    scanSoon();
  }, null, disposables);
  disposables.push(watcher, { dispose: () => clearTimeout(scanTimer) });

  // ---------- Claude signals ----------
  function readSignals(quietly) {
    const fresh = claude.readNew(folders());
    let last = null;
    for (const signal of fresh) {
      const meaning = describe(signal);
      if (!meaning) continue;
      claudeStatus = { status: meaning.status, time: signal.time };
      activity.unshift({ text: meaning.text, time: signal.time });
      last = meaning;
    }
    activity = activity.slice(0, 20);
    if (!last || !linked) return;
    // Claude editing a file bonks Smidge too, so it earns the same XP.
    refresh();
    countSoon();
    if (quietly || !last.react) return;
    if (last.react === 'coding') bonk(last.text);
    else react(last.react, last.text);
  }
  // Once a minute, stop claiming Claude is busy if it has gone quiet.
  const quietTimer = setInterval(() => {
    const { quiet, status } = claudeNow();
    if (quiet || status !== shown) refresh();
  }, 60000);
  disposables.push({ dispose: () => clearInterval(quietTimer) });

  // ---------- Bonks while Claude works ----------
  let lastBonk = 0;
  function bonk(text) {
    lastBonk = Date.now();
    const earned = save.earn('bonk');
    react('coding', earned ? `${text || 'Bonk!'} +1 XP` : text);
    if (earned) refresh();
    if (earned?.levelUp) setTimeout(() => play(earned), 2800); // let the hammer finish first
  }
  const bonkTimer = setInterval(() => {
    if (!canSee('mascot', 'lobby') || settings().get('mode') !== 'arcade' || !settings().get('animations')) return;
    if (claudeBusy() && Date.now() - lastBonk >= BONK_EVERY) bonk();
  }, 1000);
  disposables.push({ dispose: () => clearInterval(bonkTimer) });

  // ---------- XP for working ----------
  // "Working" means you used this VS Code window in the last minute, or Claude is busy.
  // Leaving VS Code open and walking away earns nothing.
  const TICK = 20000;
  let lastUsed = 0;
  let worked = 0;
  const noticeUse = (state) => { if (state.focused && state.active) lastUsed = Date.now(); };
  const claudeBusy = () => claudeNow().busy;
  function workTick() {
    noticeUse(vscode.window.state);
    if (Date.now() - lastUsed > 60000 && !claudeBusy()) return;
    worked += TICK;
    if (worked < EARN_EVERY) return;
    worked = 0;
    lastBonk = Date.now();
    play(save.earn('work'), 'coding', 'Good work! +1 XP');
  }
  const workTimer = setInterval(workTick, TICK);
  // Coming back to this window: you may have connected or disconnected Claude in another one.
  const noticeLink = (state) => {
    if (!state.focused || claude.connected === linked) return;
    linked = !linked;
    refresh();
  };
  const noticeColors = (state) => { if (state.focused) studio.lookAgain(); };
  disposables.push(vscode.window.onDidChangeWindowState(noticeUse), vscode.window.onDidChangeWindowState(noticeLink), vscode.window.onDidChangeWindowState(noticeColors), { dispose: () => clearInterval(workTimer) });

  // ---------- A newer version of smidge.vscode ----------
  // After an update this window keeps running the old version until it is loaded again
  let newer = null;
  let lookedAt = -Infinity;
  async function lookForNewer() {
    if (performance.now() - lookedAt < LOOK_EVERY || !canSee('dashboard', 'lobby')) return;
    lookedAt = performance.now();
    const found = await findNewer(context.extensionPath);
    if (found?.version === newer?.version) return;
    newer = found;
    refresh();
  }

  // ---------- Tokens and limits ----------
  let counting = false;
  async function countUsage() {
    if (counting || !canSee('mascot', 'dashboard', 'lobby')) return; // nobody is looking, so don't work
    counting = true;
    const before = JSON.stringify(usage.summary(folders()));
    try {
      await usage.update();
    } finally {
      counting = false;
    }
    if (JSON.stringify(usage.summary(folders())) !== before) refresh();
  }
  const countSoon = () => { countUsage().catch((err) => console.error('smidge.vscode (usage):', err)); };
  const usageTimer = setInterval(() => { countSoon(); lookForNewer(); }, 10000); // also how soon the hammer notices Claude is working again
  disposables.push({ dispose: () => clearInterval(usageTimer) });

  // ---------- Buttons along the bottom edge ----------
  const bar = [
    ['$(game) smidge', 'cursedArcade.openLobby', 'Open the Lobby'],
    ['$(comment-discussion) Claude', 'cursedArcade.openClaude', 'Talk to Claude'],
    ['$(play) Play Project', 'cursedArcade.play', 'Run your project'],
    ['$(terminal) Command Center', 'cursedArcade.commandCenter', 'Show or hide the terminal']
  ].map(([text, command, tooltip], i) => {
    const item = vscode.window.createStatusBarItem(`cursedArcade.bar${i}`, vscode.StatusBarAlignment.Left, 100 - i);
    Object.assign(item, { name: `smidge.vscode: ${tooltip}`, text, command, tooltip });
    disposables.push(item);
    return item;
  });
  // The first two also say how things are, so you can leave the panels closed
  function updateStatusBar(state) {
    if (state) {
      const { status } = state.claude;
      const words = status === 'waiting' ? '$(bell) Claude needs you' : status === 'idle' ? '$(comment-discussion) Claude' : `$(${state.animations ? 'loading~spin' : 'loading'}) Claude is working`;
      if (bar[1].text !== words) bar[1].text = words;
      const name = state.mode === 'arcade' ? `$(game) smidge: level ${state.level.level}` : '$(game) smidge';
      if (bar[0].text !== name) bar[0].text = name;
    }
    const show = settings().get('statusBarButtons');
    bar.forEach((item) => (show ? item.show() : item.hide()));
  }

  // ---------- Lobby (the big dashboard tab) ----------
  function openLobby() {
    if (lobbyPanel) return lobbyPanel.reveal();
    lobbyPanel = vscode.window.createWebviewPanel('cursedArcade.lobby', 'Smidge Lobby', vscode.ViewColumn.Active, {});
    lobbyPanel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'media', 'arcade.svg');
    lobbyPanel.onDidDispose(() => { lobbyPanel = null; }, null, disposables);
    host(lobbyPanel, 'lobby');
  }

  for (const place of ['mascot', 'dashboard']) {
    disposables.push(vscode.window.registerWebviewViewProvider(`cursedArcade.${place}`, {
      resolveWebviewView: (view) => host(view, place)
    }));
  }

  const commands = {
    openLobby: 'openLobby', hide: 'hide', toggleMode: 'toggleMode', toggleAnimations: 'toggleAnimations', smash: 'smash',
    setup: 'setup', restore: 'restore', connectClaude: 'connect', disconnectClaude: 'disconnect',
    openClaude: 'claude', play: 'play', commandCenter: 'commandCenter', festival: 'festival', themeStudio: 'themeStudio', agentHub: 'agentHub'
  };
  for (const [command, action] of Object.entries(commands)) {
    disposables.push(vscode.commands.registerCommand(`cursedArcade.${command}`, () => actions[action]()));
  }

  // Not in the list above, because the side panels may not ask for these: only you and the game itself
  for (const name of ['focusOn', 'focusOff', 'fullScreen']) disposables.push(vscode.commands.registerCommand(`cursedArcade.${name}`, () => festival[name]()));
  disposables.push(vscode.commands.registerCommand('cursedArcade.guide', () => vscode.commands.executeCommand('workbench.action.openWalkthrough', `${context.extension.id}#firstSteps`, false)));

  let problemTimer;
  disposables.push(
    vscode.languages.onDidChangeDiagnostics(() => {
      clearTimeout(problemTimer);
      problemTimer = setTimeout(refresh, 800);
    }),
    { dispose: () => clearTimeout(problemTimer) },
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration('cursedArcade')) refresh(); }),
    vscode.window.onDidChangeActiveColorTheme(() => tellThemes()), // the tab Themes says which one is on
    vscode.workspace.onDidGrantWorkspaceTrust(refresh),
    vscode.workspace.onDidChangeWorkspaceFolders(() => scanFiles().then(refresh, () => {}))
  );

  // ---------- Start ----------
  // Everything above is ready by now. Each extra runs on its own, so if one breaks
  // the panels still open.
  const extra = (name, job) => {
    Promise.resolve().then(job).catch((err) => console.error(`smidge.vscode (${name}):`, err));
  };
  updateStatusBar();
  extra('project list', () => { if (folder()) save.rememberProject(projectKey(), folder().name); });
  extra('files', () => scanFiles().then(refresh));
  extra('setup', async () => {
    try { if (await setup.resume(context)) refresh(); } finally { await studio.code.resume(); } // the setup first: both can change the theme
  });
  extra('claude script', () => { if (linked) claude.installScript(); });
  extra('claude signals', () => {
    disposables.push(claude.watch(() => readSignals(false)));
    readSignals(true);
  });
  const nothingOpen = vscode.window.tabGroups.all.every((g) => g.tabs.length === 0);
  if (settings().get('openLobbyOnStartup') && nothingOpen) openLobby();

  return { actions, snapshot, react, workTick }; // used by the automatic tests
}

module.exports = { activate, deactivate() {} };
