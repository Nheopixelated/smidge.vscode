// One Theme Studio in one pretend VS Code, for test/studio-page.js and test/studio-themes.js
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { temp, withArcade } = require('../fake-vscode');

const STUDIO = 'cursedArcade.themeStudio';
const text = (x) => JSON.stringify(x);
const atLevel = (level) => { const storage = temp(); fs.writeFileSync(path.join(storage, 'save.json'), text({ version: 1, xp: 50 * level * (level - 1) })); return storage; };
const moment = async (n = 4) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const kindOf = (q) => ['info', 'warning', 'error'].includes(q.kind) && q.options.modal === true;
function helpers(world) {
  const all = {
    world, settings: world.settings.store, memory: world.memory, log: world.log,
    get panel() { return world.panels.filter((x) => x.type === STUDIO).at(-1); },
    get state() { return all.panel.webview.heard.filter((m) => m.type === 'studio-state').at(-1); },
    get result() { return all.panel.webview.heard.filter((m) => m.result).at(-1)?.result; },
    get questions() { return world.log.asked.filter(kindOf); },
    open: async () => { await world.commands[STUDIO](); await all.say('ready'); return all; },
    say: (what, rest = {}) => all.panel.webview.say({ type: 'studio', do: what, ...rest }),
    async apply(colors, scope = 'user', answer = (q) => q.buttons.at(-1)) { world.answer = answer; await all.say('apply', { colors, scope }); return all.result; },
    async restore(scope = 'user', answer = (q) => q.buttons[0]) { world.answer = answer; await all.say('restore', { scope }); return all.result; },
    async click(name, value) { all.board ??= await world.side('dashboard'); await all.board.say({ type: 'do', name, value }); await moment(); return all.themes; },
    // It comes as a message of its own, because it only changes now and then
    get themes() { const { type, ...rest } = all.board.heard.filter((m) => m.type === 'themes').at(-1); return rest; },
    get gallery() { return all.board.heard.filter((m) => m.type === 'gallery').at(-1); },
    // One message, one answer to every question, and what the page hears back
    async ask(what, rest, answer = (q) => q.buttons[0]) { world.answer = answer; await all.say(what, rest); await moment(); return all.result; },
    // Everything that stays when VS Code closes: both settings files, both memories and the names of the files
    photo: () => text([world.settings.store, world.memory, world.workspace, fs.readdirSync(world.storage, { recursive: true }).map(String).sort()]),
    // How often something was written, so also "written and put back" is seen
    writes: () => [world.log.config.length, world.log.kept.length, world.log.written.length]
  };
  return all;
}
// Starts everything, opens Theme Studio and lets its page say hello
const studio = (options, run) => withArcade(options, async (world) => { const s = helpers(world); await moment(); await s.open(); await moment(); return run(s, world); });
// Runs something, and nothing at all may be different afterwards
async function nothing(s, job, what) {
  const [photo, writes] = [s.photo(), text(s.writes())];
  await job();
  await moment();
  assert.equal(s.photo(), photo, `${what}: something changed`);
  assert.equal(text(s.writes()), writes, `${what}: something was written`);
}

module.exports = { STUDIO, atLevel, moment, nothing, studio };
