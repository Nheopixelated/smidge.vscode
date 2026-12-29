// Festival Focus Mode: gives the game the whole window of VS Code and puts everything back afterwards.
// VS Code never says which bars are open. So the game is asked how big it is before and after closing one:
// when it got bigger, the bar was open. No setting is ever changed, and nothing here is remembered.

const PARTS = [
  { name: 'the side bar', close: 'workbench.action.closeSidebar', open: 'workbench.action.focusSideBar' },
  { name: 'the second side bar', close: 'workbench.action.closeAuxiliaryBar', open: 'workbench.action.focusAuxiliaryBar' },
  { name: 'the panel', close: 'workbench.action.closePanel', open: 'workbench.action.focusPanel' }
];
const GROUPS = 'the editor groups';
const BIG = 'workbench.action.toggleMaximizeEditorGroup';
const READ_LAYOUT = 'vscode.getEditorLayout';
const SET_LAYOUT = 'vscode.setEditorLayout';
const TO_EDITOR = 'workbench.action.focusActiveEditorGroup';

const GREW = 8; // pixels. Less than that is only rounding
const LOOK = 40; // milliseconds between two looks at the size
const PATIENCE = 500; // how long a bar may take to go away
const LATE = 2000; // the same when it is certain that something changes, so a slow picture isn't put down to the next bar
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const same = (a, b) => Math.abs(a.w - b.w) < 1 && Math.abs(a.h - b.h) < 1;

// A layout is a tree: every group has a size and maybe smaller groups in it
const inside = (x) => (Array.isArray(x?.groups) ? x.groups : []);
const count = (x) => (inside(x).length ? inside(x).reduce((sum, y) => sum + count(y), 0) : 1);
const total = (x) => inside(x).reduce((sum, y) => sum + (Number.isFinite(y?.size) ? y.size : 0), 0);
const sameShape = (a, b) => a?.orientation === b?.orientation && inside(a).length === inside(b).length && inside(a).every((x, i) => sameShape(x, inside(b)[i]));
// Compares how the room is shared, because the window itself may have another size by now
const sameShares = (a, b) => inside(a).every((x, i) => {
  const y = inside(b)[i];
  return Math.abs(x.size / total(a) - y.size / total(b)) <= 0.01 && sameShares(x, y);
});

class Focus {
  // run(command, ...args) and known() talk to VS Code, measure() asks the game for { w, h } or null,
  // reveal() puts the keyboard back in the game, onChange(on) hears about every change
  constructor({ run, known, measure, reveal, onChange }) {
    this.ask = { run, known, measure, reveal, onChange };
    this.on = false;
    this.missing = new Set(); // what this VS Code could not do, in words for people
    this.blind = false; // the game did not say how big it is, so the bars were left alone
    this.undo = null; // everything that has to be put back
    this.life = 0; // goes up when the game is closed, which stops an enter() that is still busy
    this.queue = Promise.resolve();
  }

  enter() {
    const life = this.life;
    return this.inTurn(() => (life === this.life && !this.on ? this.makeRoom(life) : undefined));
  }
  leave() { return this.inTurn(() => this.putBack(true)); }
  // The game is gone, so it can't be asked for its size any more
  closed() {
    this.life++;
    return this.inTurn(() => this.putBack(false));
  }

  // One after the other, so quick clicks can't mix two changes
  inTurn(job) {
    return (this.queue = this.queue.then(job).catch((error) => console.error('Festival Focus Mode', error)));
  }

  async makeRoom(life) {
    const gone = () => life !== this.life;
    const undo = this.undo = { layout: null, open: [], big: false };
    this.blind = false;
    this.change(true);
    this.tryTo('reveal'); // the game has to be in front to be measured, and its group is the one to make big
    await this.look();

    undo.layout = await this.layout();
    let size = await this.steady();
    this.blind = !size && !gone();
    for (const part of PARTS) {
      if (gone()) return;
      if (!size) break; // nobody could tell which bars to bring back
      const before = await this.layout();
      if (!(await this.run(part.name, part.close))) continue;
      // The groups usually get wider at once, also when the picture of the game is late or the game is just being closed.
      // They only tell about one direction, so when they say nothing the game has the last word
      const sure = before !== null && total(await this.layout()) - total(before) >= GREW;
      if (sure) undo.open.push(part);
      const now = await this.settled(size, sure ? LATE : PATIENCE);
      if (!sure && now && (now.w - size.w >= GREW || now.h - size.h >= GREW)) undo.open.push(part);
      size = now;
    }
    if (gone()) return;

    if (!undo.layout) this.missing.add(GROUPS);
    else if (count(undo.layout) > 1) {
      const grew = await this.toggleBig(size);
      undo.big = grew !== null && grew >= 0;
      if (grew !== null && grew < 0) { // it was big already, by your own hand. That stays, and so do its odd sizes
        await this.run(GROUPS, BIG);
        undo.layout = null;
      }
      if (gone()) return;
    }
    this.tryTo('reveal');
  }

  async putBack(playing) {
    const undo = this.undo;
    if (!undo) return;
    this.undo = null;
    if (undo.big) {
      const now = await this.layout();
      // When a group goes away, VS Code itself makes the others visible again
      if (!now || count(now) >= count(undo.layout)) {
        const grew = await this.toggleBig(playing ? await this.size() : null, playing);
        if (grew !== null && grew > 0) await this.run(GROUPS, BIG); // you had already made it small yourself
      }
    }
    for (const part of undo.open) await this.run(part.name, part.open);
    await this.restore(undo.layout);
    // Opening a bar puts the keyboard in it. It belongs in the game, or in the file that is open now
    if (playing) this.tryTo('reveal');
    else if (undo.open.length) await this.run(null, TO_EDITOR);
    this.change(false);
  }

  // Sets the sizes of the groups again, but never after you added, closed or moved one
  async restore(old) {
    if (!old || count(old) < 2) return;
    for (const wait of [0, 150]) { // the bars may still be sliding in, so look twice
      if (wait) await sleep(wait);
      const now = await this.layout();
      if (!now || !sameShape(old, now) || sameShares(old, now)) return;
    }
    await this.run(GROUPS, SET_LAYOUT, old);
  }

  // The same command makes a group big and small again. Tells which of the two it was: more than 0, less than 0,
  // 0 when nobody can tell, null when it did not work. While one group is big, VS Code still counts the old sizes
  // of the hidden ones, so all sizes together are more than the window. The size of the game is the second way
  async toggleBig(size, playing = true) {
    const before = await this.layout();
    if (!(await this.run(GROUPS, BIG))) return null;
    const after = await this.layout();
    const more = total(after) - total(before);
    if (before && after && Math.abs(more) >= GREW) return more;
    const now = playing && size ? await this.settled(size) : null;
    if (!now) return 0;
    const wider = now.w - size.w, higher = now.h - size.h;
    return Math.abs(wider) >= GREW ? wider : Math.abs(higher) >= GREW ? higher : 0;
  }

  async layout() {
    const layout = await this.run(null, READ_LAYOUT, undefined, true);
    return inside(layout).length ? layout : null;
  }

  async size() {
    try {
      const size = await this.ask.measure();
      return Number.isFinite(size?.w) && Number.isFinite(size?.h) ? size : null;
    } catch { return null; }
  }

  // The size once nothing moves any more: a bar that is still sliding in would look like one that was open
  async steady() {
    const end = Date.now() + PATIENCE;
    let last = await this.size();
    for (let calm = 0; last && calm < 2 && Date.now() < end;) {
      await sleep(LOOK);
      const now = await this.size();
      calm = now && same(now, last) ? calm + 1 : 0;
      last = now;
    }
    return last;
  }

  // Waits until the size is no longer the old one and has stopped changing. A bar that was not open changes nothing
  async settled(old, patience = PATIENCE) {
    const life = this.life, end = Date.now() + patience;
    let last = old;
    while (Date.now() < end && life === this.life) {
      await sleep(LOOK);
      const now = await this.size();
      if (!now) return null;
      if (!same(now, old) && same(now, last)) return now;
      last = now;
    }
    return last;
  }

  // Which commands this VS Code has. Without a list everything is just tried
  async look() {
    try { this.known = new Set(await this.ask.known()); } catch { this.known = null; }
  }

  // Runs one command of VS Code. One that is missing or fails is skipped, and noted under its name when it has one
  async run(name, command, arg, answer = false) {
    try {
      if (this.known && !this.known.has(command)) throw new Error(`no ${command}`);
      const result = await (arg === undefined ? this.ask.run(command) : this.ask.run(command, arg));
      return answer ? result : true;
    } catch {
      if (name) this.missing.add(name);
      return answer ? null : false;
    }
  }

  change(on) {
    if (this.on === on) return;
    this.on = on;
    this.tryTo('onChange', on);
  }
  tryTo(what, ...args) {
    try { this.ask[what](...args); } catch (error) { console.error('Festival Focus Mode', error); }
  }
}

module.exports = { Focus };
