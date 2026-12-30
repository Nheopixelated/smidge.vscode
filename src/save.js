// The save file: XP, quests, bosses, achievements and the project list.
// It is one JSON file. Every change re-reads it first, so two VS Code windows
// open at once don't wipe out each other's progress.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const QUEST_SIZES = {
  small: { label: 'Small', xp: 25 },
  medium: { label: 'Medium', xp: 50 },
  big: { label: 'Big', xp: 100 }
};
const BOSS_XP = 150;
const BOSS_HEARTS = 5;
const EARN_EVERY = 2 * 60 * 1000; // work and bonks each give 1 XP per 2 minutes
const BOSS_NAMES = [
  'The Semicolon Lich', 'Baron von Undefined', 'The Missing Bracket Beast', 'Queen Infinite Loop',
  'The Typo Troll', 'Sir Crash-a-Lot', 'The Null Phantom', 'Grandmaster Glitch'
];
const TITLES = [
  'Arcade Newcomer', 'Token Collector', 'Dungeon Doodler', 'Potion Brewer', 'Neon Knight',
  'Pixel Wizard', 'Bug Whisperer', 'Crystal Coder', 'Cabinet Keeper', 'Cursed Champion'
];

const ACHIEVEMENTS = [
  { id: 'firstQuest', name: 'First Token', how: 'Finish your first quest', test: (s) => s.stats.quests >= 1 },
  { id: 'fiveQuests', name: 'On a Roll', how: 'Finish 5 quests', test: (s) => s.stats.quests >= 5 },
  { id: 'twentyQuests', name: 'Quest Machine', how: 'Finish 20 quests', test: (s) => s.stats.quests >= 20 },
  { id: 'firstBoss', name: 'Bug Slayer', how: 'Defeat your first boss', test: (s) => s.stats.bosses >= 1 },
  { id: 'fiveBosses', name: 'Dungeon Cleaner', how: 'Defeat 5 bosses', test: (s) => s.stats.bosses >= 5 },
  { id: 'stubborn', name: 'Never Give Up', how: 'Land 10 hits on bosses', test: (s) => s.stats.hits >= 10 },
  { id: 'firstPlay', name: 'Insert Coin', how: 'Press Play Project once', test: (s) => s.stats.plays >= 1 },
  { id: 'smash', name: 'Sorry, Little Guy', how: 'SMASH the mascot 10 times', test: (s) => s.stats.smashes >= 10 },
  { id: 'worker', name: 'Busy Bee', how: 'Earn 60 XP just by working (2 hours)', test: (s) => s.stats.workXp >= 60 },
  { id: 'connected', name: 'Magic Link', how: 'Connect the mascot to Claude Code', test: (s) => s.stats.connected >= 1 },
  { id: 'levelFive', name: 'High Score', how: 'Reach level 5', test: (s) => levelFor(s.xp).level >= 5 }
];

// Level 2 needs 100 XP, level 3 needs 200 more, level 4 needs 300 more...
function levelFor(xp) {
  const level = Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2);
  const start = 50 * level * (level - 1);
  return {
    level,
    title: TITLES[Math.min(level, TITLES.length) - 1],
    into: xp - start,
    needed: 100 * level
  };
}

// ---------- The last seven days ----------
// Every 2 minutes of work are written down under the day they happened, by the clock of this computer
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysBack = (now, n) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12); }; // noon, so a change of summer time can't skip a day
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const KEEP_DAYS = 400;

function weekOf(state, now = Date.now()) {
  const minutes = (n) => state.days[dayKey(daysBack(now, n))] || 0;
  const days = [6, 5, 4, 3, 2, 1, 0].map((n) => ({ day: DAY_NAMES[daysBack(now, n).getDay()], minutes: minutes(n), today: n === 0 }));
  // The streak is still alive when you haven't worked yet today
  let streak = 0;
  for (let n = minutes(0) ? 0 : 1; n < KEEP_DAYS && minutes(n); n++) streak++;
  return { days, streak };
}

function blank() {
  return {
    version: 1,
    xp: 0,
    stats: { quests: 0, bosses: 0, hits: 0, plays: 0, smashes: 0, connected: 0, workXp: 0, bonkXp: 0 },
    earned: {},
    days: {},
    achievements: {},
    quests: [],
    bosses: [],
    projects: [],
    given: []
  };
}

const clean = (text, max = 140) => String(text || '').replace(/\s+/g, ' ').trim().slice(0, max);
const newId = () => crypto.randomBytes(6).toString('hex');
// Windows treats C:\Game and c:\game as the same folder, so we do too.
const samePath = (a, b) => (process.platform === 'win32' ? String(a).toLowerCase() === String(b).toLowerCase() : a === b);

// One broken entry must not stop the whole dashboard, so entries are checked one by one.
const isObject = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const number = (x, fallback = 0) => (Number.isFinite(x) ? Math.max(0, x) : fallback);
const numbers = (x) => Object.fromEntries(Object.entries(isObject(x) ? x : {}).map(([k, v]) => [k, number(v)]));
const list = (x, check) => (Array.isArray(x) ? x.filter(isObject).filter(check) : []);
const isText = (...values) => values.every((v) => typeof v === 'string');

function tidy(data) {
  const base = blank();
  return {
    ...base,
    ...data,
    xp: number(data.xp),
    stats: { ...base.stats, ...numbers(data.stats) },
    achievements: numbers(data.achievements),
    earned: numbers(data.earned),
    days: Object.fromEntries(Object.entries(numbers(data.days)).filter(([day]) => /^\d{4}-\d\d-\d\d$/.test(day))),
    quests: list(data.quests, (q) => isText(q.id, q.project, q.title))
      .map((q) => ({ ...q, size: Object.hasOwn(QUEST_SIZES, q.size) ? q.size : 'small', done: number(q.done) })),
    bosses: list(data.bosses, (b) => isText(b.id, b.project, b.name, b.bug))
      .map((b) => ({ ...b, hearts: Math.min(BOSS_HEARTS, Math.max(1, Math.round(number(b.hearts, BOSS_HEARTS)))) })),
    projects: list(data.projects, (p) => isText(p.path, p.name)),
    given: list(data.given, (g) => isText(g.project, g.title))
  };
}

// A virus scanner can hold a file for a moment, so try a few times before giving up.
function replaceFile(from, to) {
  for (let tries = 0; ; tries++) {
    try {
      return fs.renameSync(from, to);
    } catch (err) {
      if (tries >= 5 || !['EPERM', 'EACCES', 'EBUSY'].includes(err.code)) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
    }
  }
}

class SaveFile {
  constructor(dir) {
    this.file = path.join(dir, 'save.json');
    fs.mkdirSync(dir, { recursive: true });
  }

  read() {
    let text;
    try {
      text = fs.readFileSync(this.file, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return blank();
      throw err;
    }
    let data = null;
    try {
      data = JSON.parse(text);
    } catch { /* handled just below */ }
    if (isObject(data)) return tidy(data);
    // Damaged save: move it aside instead of throwing progress away. It is moved, not
    // copied, so the next look doesn't find it again and make another copy.
    replaceFile(this.file, `${this.file}.damaged-${Date.now()}`);
    return blank();
  }

  // Runs one change and reports what it unlocked.
  change(fn) {
    const state = this.read();
    const before = levelFor(state.xp).level;
    const result = fn(state);
    state.xp = Math.max(0, state.xp);
    const unlocked = [];
    for (const a of ACHIEVEMENTS) {
      if (!state.achievements[a.id] && a.test(state)) {
        state.achievements[a.id] = Date.now();
        unlocked.push(a.name);
      }
    }
    const temp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(state, null, 2));
    replaceFile(temp, this.file);
    const level = levelFor(state.xp).level;
    return { state, result, unlocked, levelUp: level > before ? level : 0 };
  }

  bump(stat) {
    return this.change((s) => { s.stats[stat] = (s.stats[stat] || 0) + 1; });
  }

  // Gives 1 XP for 'work' or 'bonk', unless that kind already paid out in the last 2 minutes.
  // The time is in the save file, so two open windows can't earn double.
  earn(kind, now = Date.now()) {
    const wait = EARN_EVERY - 5000; // timers are never perfectly on time
    const tooSoon = (s) => now >= (s.earned[kind] || 0) && now - (s.earned[kind] || 0) < wait;
    if (tooSoon(this.read())) return null;
    return this.change((s) => {
      s.earned[kind] = now;
      s.stats[`${kind}Xp`]++;
      s.xp++;
      if (kind !== 'work') return;
      const today = dayKey(new Date(now));
      s.days[today] = (s.days[today] || 0) + EARN_EVERY / 60000;
      for (const old of Object.keys(s.days).sort().slice(0, -KEEP_DAYS)) delete s.days[old];
    });
  }

  addQuests(project, list) {
    return this.change((s) => {
      for (const q of list) s.quests.push({ id: newId(), project, title: clean(q.title), size: q.size, done: 0 });
      // Remembered so removed quests don't come back.
      s.given = [...s.given, ...list.map((q) => ({ project, title: q.title }))].slice(-500);
    });
  }

  usedTitles(project) {
    const s = this.read();
    return [...s.quests, ...s.given].filter((q) => samePath(q.project, project)).map((q) => q.title);
  }

  addQuest(project, title, size) {
    const name = clean(title);
    if (!name) return null;
    const safeSize = Object.hasOwn(QUEST_SIZES, size) ? size : 'small';
    return this.change((s) => {
      s.quests.push({ id: newId(), project, title: name, size: safeSize, done: 0 });
    });
  }

  // Ticking gives XP, unticking takes the same XP back.
  toggleQuest(id) {
    return this.change((s) => {
      const q = s.quests.find((x) => x.id === id);
      if (!q) return null;
      const sign = q.done ? -1 : 1;
      const xp = QUEST_SIZES[q.size].xp;
      q.done = q.done ? 0 : Date.now();
      s.xp += sign * xp;
      s.stats.quests = Math.max(0, s.stats.quests + sign);
      return { title: q.title, done: !!q.done, xp };
    });
  }

  removeQuest(id) {
    return this.change((s) => { s.quests = s.quests.filter((q) => q.id !== id); });
  }

  addBoss(project, bug) {
    const text = clean(bug);
    if (!text) return null;
    return this.change((s) => {
      const alive = new Set(s.bosses.map((b) => b.name));
      const free = BOSS_NAMES.filter((n) => !alive.has(n));
      const pool = free.length ? free : BOSS_NAMES;
      const name = pool[Math.floor(Math.random() * pool.length)];
      s.bosses.push({ id: newId(), project, name, bug: text, hearts: BOSS_HEARTS });
      return { name };
    });
  }

  // A hit means "I tried a fix". It can't finish the boss: only you know when the bug is gone.
  hitBoss(id) {
    return this.change((s) => {
      const b = s.bosses.find((x) => x.id === id);
      if (!b) return null;
      if (b.hearts > 1) {
        b.hearts--;
        s.stats.hits++;
      }
      return { name: b.name, hearts: b.hearts };
    });
  }

  defeatBoss(id) {
    return this.change((s) => {
      const b = s.bosses.find((x) => x.id === id);
      if (!b) return null;
      s.bosses = s.bosses.filter((x) => x.id !== id);
      s.stats.bosses++;
      s.xp += BOSS_XP;
      return { name: b.name, xp: BOSS_XP };
    });
  }

  removeBoss(id) {
    return this.change((s) => { s.bosses = s.bosses.filter((b) => b.id !== id); });
  }

  rememberProject(folder, name) {
    return this.change((s) => {
      s.projects = s.projects.filter((p) => !samePath(p.path, folder));
      s.projects.unshift({ path: folder, name: clean(name, 60), seen: Date.now() });
      s.projects = s.projects.slice(0, 30);
    });
  }

  // Only removes the project from this list. The real folder is never touched.
  forgetProject(folder) {
    return this.change((s) => { s.projects = s.projects.filter((p) => p.path !== folder); });
  }
}

module.exports = { samePath, EARN_EVERY, SaveFile, replaceFile, levelFor, weekOf, ACHIEVEMENTS, QUEST_SIZES, BOSS_XP, BOSS_HEARTS };
