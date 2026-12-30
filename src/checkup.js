// "Check smidge.vscode for Problems": a list that says what is fine and what to do about the rest. It only looks. The one thing
// it writes is a tiny test file in its own folder, and that is gone again right away. Nothing is sent anywhere,
// and no line shows a folder, a file name of yours or anything from your settings.
const vscode = require('vscode');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { claudePlaces, isConnected, removeHooks } = require('./claude');
const { levelFor } = require('./save');
const { isSetUp } = require('./setup');
const { findNewer } = require('./newer');

const GAME = ['index.html', 'festival.js', 'festival.css', 'songs/monkeys-spinning-monkeys.js', 'songs/pixelland.js'];
const SYSTEMS = { win32: 'Windows', darwin: 'macOS', linux: 'Linux' };
const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const read = (file) => { try { return { text: fs.readFileSync(file, 'utf8') }; } catch (error) { return { error }; } };
const parsed = (text) => { try { return JSON.parse(text.replace(/^\uFEFF/, '')); } catch { return undefined; } };
const names = (dir) => { try { return fs.readdirSync(dir); } catch { return []; } };

// One line of the list. state: 'fine', 'look' (something to do) or 'info' (you can leave it like that).
// offer: [words on the button, command, ...what it gets]. fact: the same as a yes or no, for a bug report
const line = (state, name, text, fact, offer) => ({ state, name, text, fact, offer });

const RELOAD = ['Reload the window', 'workbench.action.reloadWindow'];
const ADD_ONS = ['Show my add-ons', 'workbench.view.extensions'];
const AGAIN = 'Install smidge.vscode again. Your saves stay.';

function versionLine(version, newer) {
  return newer ? line('look', 'smidge.vscode', `This window still runs ${version}, but ${newer} is installed. Reload the window to use it.`, `${version} (newer one installed: ${newer})`, RELOAD)
    : line('fine', 'smidge.vscode', `Version ${version}.`, version);
}

function folderLine() {
  if (!vscode.workspace.workspaceFolders?.length) return line('info', 'Project folder', 'No folder is open. That is fine for the game and the colors. Play Project needs one.', 'none open', ['Open a folder', 'workbench.action.files.openFolder']);
  return vscode.workspace.isTrusted ? line('fine', 'Project folder', 'You trust this folder, so Play Project and the Agent Hub can work.', 'yes')
    : line('look', 'Project folder', 'This folder is in safe mode, so Play Project and the Agent Hub are off. Trust it only if you know where it came from.', 'no', ['Trust settings', 'workbench.trust.manage']);
}

function claudeLine(storage, platform) {
  const name = 'Smidge watches Claude Code';
  if (platform !== 'win32') return line('info', name, 'This part only works on Windows for now.', 'no');
  const { settingsFile, script } = claudePlaces(storage);
  const { text, error } = read(settingsFile);
  const settings = error?.code === 'ENOENT' ? {} : parsed(text?.trim() ? text : error ? '' : '{}');
  let ours;
  try { ours = JSON.stringify(removeHooks(settings)) !== JSON.stringify(settings); } catch {
    return line('look', name, 'The settings file of Claude Code can\'t be read, or something in it is unusual. smidge.vscode leaves it alone. Ask Claude Code to check its settings.', 'no (its settings readable: no)');
  }
  const connect = ['Connect again', 'cursedArcade.connectClaude'];
  if (!ours) return line('info', name, 'Not connected. You only need this if you want Smidge to react to Claude Code.', 'no', ['Connect', 'cursedArcade.connectClaude']);
  if (!fs.existsSync(script)) return line('look', name, 'Connected, but the small script for it is missing. Connect again to put it back.', 'yes (script there: no)', connect);
  if (!isConnected(settings)) return line('look', name, 'Only a part of the connection is there. Connect again to complete it.', 'no (a part of it: yes)', connect);
  return line('fine', name, 'Connected, and its script is there. If nothing shows up, start a new Claude chat.', 'yes');
}

function gameLine(home) {
  const missing = GAME.filter((file) => { try { return fs.statSync(path.join(home, 'media', 'festival', file)).size === 0; } catch { return true; } });
  return missing.length ? line('look', 'Smidge Festival', `${missing.length === 1 ? 'One file' : `${missing.length} files`} of the game can't be found. ${AGAIN}`, 'no', ADD_ONS)
    : line('fine', 'Smidge Festival', 'All files of the game are there.', 'yes');
}

// Really writes something, because a folder can look fine and still refuse
function folderCheck(storage) {
  const name = 'Room for your saves';
  const file = path.join(storage, `checkup-${crypto.randomBytes(6).toString('hex')}.tmp`);
  try {
    try {
      fs.writeFileSync(file, 'test', { flag: 'wx' });
      if (fs.readFileSync(file, 'utf8') !== 'test') throw new Error('it came back different');
    } finally { fs.rmSync(file, { force: true }); }
    return line('fine', name, 'smidge.vscode can save in its own folder.', 'yes');
  } catch (error) {
    const why = {
      ENOSPC: 'Your disk is full, so nothing new can be saved. Make some room, then check again.', ENOENT: 'The folder for your saves is not there. Reload the window, then smidge.vscode tries to make a new one. If that does not help, a virus scanner can be the reason.',
      EROFS: 'This computer does not let smidge.vscode write in its own folder.', EACCES: 'This computer does not let smidge.vscode write in its own folder. A virus scanner can be the reason.'
    };
    return line('look', name, why[error.code === 'EPERM' ? 'EACCES' : error.code] ?? 'Saving did not work. Restart VS Code, then check again.', 'no', error.code === 'ENOENT' ? RELOAD : undefined);
  }
}

// SaveFile.read() would put a damaged save aside. This only looks
function saveLine(storage) {
  const name = 'XP and quests';
  const { text, error } = read(path.join(storage, 'save.json'));
  const aside = names(storage).filter((x) => /^save\.json\.damaged-\d+$/.test(x)).length;
  const more = aside ? ` ${aside === 1 ? 'An older save was damaged. It was' : `${aside} older saves were damaged. They were`} kept beside it.` : '';
  const old = aside ? ' (older damaged ones: yes)' : '';
  if (error?.code === 'ENOENT') return line(aside ? 'look' : 'fine', name, `Nothing saved yet. It begins with your first quest.${more}`, `none yet${old}`);
  if (error) return line('look', name, 'The save is there, but it can\'t be read now. Restart VS Code, then check again.', 'no');
  const save = parsed(text);
  if (!isObject(save)) return line('look', name, 'The save is damaged. smidge.vscode keeps the damaged file and starts a new one.', 'no');
  return line('fine', name, `Your save can be read: level ${levelFor(Number.isFinite(save.xp) ? Math.max(0, save.xp) : 0).level}.${more}`, `yes${old}`);
}

function gameSaveLine(memory) {
  const saved = memory.get('festival');
  const name = 'Scores and Smidgets';
  if (saved === undefined) return line('fine', name, 'Nothing saved yet. It begins with your first song.', 'none yet');
  return isObject(saved) ? line('fine', name, 'The save of the game can be read. "Save my game" in its settings makes a copy for another computer.', 'yes')
    : line('look', name, 'The save of the game can\'t be read. If you have a save file, open the game, then Settings, Save file, and choose it there.', 'no', ['Open the game', 'cursedArcade.festival']);
}

function backupLine(context, storage) {
  const name = 'Your old VS Code settings';
  const copies = names(path.join(storage, 'backups')).filter((x) => /^vscode-(settings|colors)-\d+\.json$/.test(x)).length;
  if (!isSetUp(context)) return line('fine', name, 'The cozy workspace is not set up, so there is nothing to put back.', 'not needed');
  const back = ['Put my old settings back', 'cursedArcade.restore'];
  return copies ? line('fine', name, 'They are kept. You can put them back at any time.', 'yes', back)
    : line('info', name, 'VS Code remembers them, so you can put them back. The extra copy in a file is gone.', 'yes (extra copy: no)', back);
}

// A line that breaks must not hide the others
const safely = (name, job) => { try { return job(); } catch (error) { console.error('smidge.vscode (checkup):', error); return line('look', name, 'This could not be checked.', 'not checked'); } };

async function look(context, platform = process.platform) {
  const home = context.extensionPath, storage = context.globalStorageUri.fsPath;
  const version = String(parsed(read(path.join(home, 'package.json')).text ?? '')?.version ?? 'unknown');
  const newer = await findNewer(home);
  return [
    versionLine(version, newer?.version),
    line('fine', 'VS Code', `Version ${vscode.version}.`, vscode.version),
    safely('Project folder', folderLine), safely('Smidge watches Claude Code', () => claudeLine(storage, platform)), safely('Smidge Festival', () => gameLine(home)),
    safely('Room for your saves', () => folderCheck(storage)), safely('XP and quests', () => saveLine(storage)), safely('Scores and Smidgets', () => gameSaveLine(context.globalState)),
    safely('Your old VS Code settings', () => backupLine(context, storage))
  ];
}

// Only versions, yes and no
const ASKED = {
  'Project folder': 'Folder trusted', 'Smidge watches Claude Code': 'Claude Code connected', 'Smidge Festival': 'Game files complete', 'Room for your saves': 'Data folder writable',
  'XP and quests': 'Save readable', 'Scores and Smidgets': 'Game save readable', 'Your old VS Code settings': 'Settings backup there'
};
const report = (lines, platform = process.platform) => [...lines.map((l) => `${ASKED[l.name] ?? l.name}: ${l.fact}`), `System: ${SYSTEMS[platform] ?? 'other'} ${os.release()}`].join('\n');

const SIGNS = { fine: '$(check)', look: '$(warning)', info: '$(info)' };
const WORDS = { fine: 'Fine', look: 'Needs a look', info: 'Good to know' };

async function checkup(context) {
  const lines = await look(context);
  const wrong = lines.filter((l) => l.state === 'look').length;
  const items = lines.map((l) => ({ label: `${SIGNS[l.state]} ${l.name}`, description: WORDS[l.state], detail: l.text, line: l }));
  const pick = await vscode.window.showQuickPick([...items, { label: '$(copy) Copy for a bug report', detail: 'Only versions, yes and no. No folders and no names. Nothing is sent.', copy: true }], {
    title: 'Check smidge.vscode for Problems', matchOnDetail: true,
    placeHolder: wrong ? `${wrong === 1 ? 'One thing needs' : `${wrong} things need`} a look. Pick a line to see what you can do.` : 'Everything looks fine. Press Esc to close this list.'
  });
  if (pick?.copy) {
    await vscode.env.clipboard.writeText(report(lines));
    vscode.window.showInformationMessage('Copied. You can paste it into your bug report.');
  } else if (pick?.line) {
    const { state, name, text, offer } = pick.line;
    const show = state === 'look' ? vscode.window.showWarningMessage : vscode.window.showInformationMessage;
    const pressed = await show(`${name}: ${text}`, ...(offer ? [offer[0]] : []));
    if (offer && pressed === offer[0]) await vscode.commands.executeCommand(...offer.slice(1));
  }
}

module.exports = { checkup, look, report };
