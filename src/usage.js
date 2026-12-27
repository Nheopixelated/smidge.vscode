// How much of Claude have I used? Two sources, both already on this computer:
//  1. Claude Code's chat files, which note how many tokens each reply used.
//  2. Claude Code's own saved copy of your plan limits.
// We only pick out numbers. Messages are never kept, and nothing goes online.
// Neither file is an official format, so anything unexpected is simply left out.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { isInside } = require('./claude');

const count = (n) => (Number.isFinite(n) && n > 0 ? n : 0);
const startOfDay = (now) => new Date(now).setHours(0, 0, 0, 0);

function limitName(kind) {
  if (kind === 'session') return '5-hour limit';
  if (kind === 'weekly_all') return 'Weekly limit';
  return /^weekly/.test(kind) ? 'Weekly limit for certain models' : null;
}

function readLimits(data) {
  const saved = data?.cachedUsageUtilization;
  const u = saved?.utilization;
  if (!u || !Number.isFinite(saved.fetchedAtMs)) return null;
  const raw = Array.isArray(u.limits)
    ? u.limits.map((l) => ({ name: limitName(String(l?.kind)), percent: l?.percent, resets: l?.resets_at }))
    : [{ name: '5-hour limit', percent: u.five_hour?.utilization, resets: u.five_hour?.resets_at },
      { name: 'Weekly limit', percent: u.seven_day?.utilization, resets: u.seven_day?.resets_at }];
  const items = raw
    .filter((l) => l.name && Number.isFinite(l.percent))
    .map((l) => ({ name: l.name, percent: Math.min(100, Math.max(0, Math.round(l.percent))), resets: Date.parse(l.resets) || 0 }));
  return items.length ? { checked: saved.fetchedAtMs, items } : null;
}

class Usage {
  constructor() {
    const custom = process.env.CLAUDE_CONFIG_DIR;
    this.chats = path.join(custom || path.join(os.homedir(), '.claude'), 'projects');
    this.accountFile = path.join(custom || os.homedir(), '.claude.json');
    this.accountStamp = 0;
    this.limits = null;
    this.files = new Map(); // chat file -> how far we have read
    this.replies = new Map(); // reply id -> its token counts
    this.day = 0;
  }

  async update(now = Date.now()) {
    const day = startOfDay(now);
    if (day !== this.day) { // a new day: start counting again
      this.day = day;
      this.files.clear();
      this.replies.clear();
    }
    await this.updateLimits();
    for (const file of await this.chatFiles()) await this.readChat(file);
  }

  async updateLimits() {
    try {
      const { mtimeMs } = await fs.promises.stat(this.accountFile);
      if (mtimeMs === this.accountStamp) return;
      const data = JSON.parse(await fs.promises.readFile(this.accountFile, 'utf8'));
      this.limits = readLimits(data);
      this.accountStamp = mtimeMs;
    } catch { /* missing, or being written right now: try again next time */ }
  }

  // Only chats touched today, so old history costs nothing.
  async chatFiles(dir = this.chats, depth = 0) {
    let entries;
    try {
      entries = await fs.promises.readdir(dir, { withFileTypes: true });
    } catch {
      return [];
    }
    const found = [];
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory() && depth < 3) found.push(...await this.chatFiles(full, depth + 1));
      else if (e.isFile() && e.name.endsWith('.jsonl')) {
        const info = await fs.promises.stat(full).catch(() => null);
        if (info && info.mtimeMs >= this.day) found.push({ path: full, size: info.size });
      }
    }
    return found;
  }

  // Reads only what was added since last time, in small bites so VS Code stays smooth.
  async readChat({ path: file, size }) {
    let from = this.files.get(file) || 0;
    if (size < from) from = 0;
    if (size === from) return;
    let left = Buffer.alloc(0);
    try {
      for await (const chunk of fs.createReadStream(file, { start: from, end: size - 1, highWaterMark: 512 * 1024 })) {
        const data = left.length ? Buffer.concat([left, chunk]) : chunk;
        const end = data.lastIndexOf(10) + 1; // whole lines only
        for (const line of data.toString('utf8', 0, end).split('\n')) this.readLine(line);
        left = data.subarray(end);
        from += end;
      }
    } catch { /* keep what we managed to read */ }
    this.files.set(file, from);
  }

  readLine(line) {
    if (!line.includes('"usage"')) return;
    try {
      const { type, message, timestamp, sessionId, cwd, isSidechain, agentId } = JSON.parse(line);
      const u = message?.usage;
      if (type !== 'assistant' || !u || !message.id) return;
      // One reply is written on several lines. Using its id means it counts once.
      this.replies.set(message.id, {
        time: Date.parse(timestamp) || 0,
        chat: sessionId,
        folder: cwd,
        helper: isSidechain === true, // a background helper, not the chat itself
        who: agentId || sessionId,
        more: message.stop_reason === 'tool_use', // it is about to do another step
        read: count(u.input_tokens) + count(u.cache_creation_input_tokens),
        wrote: count(u.output_tokens),
        again: count(u.cache_read_input_tokens)
      });
    } catch { /* not a line we understand */ }
  }

  // When Claude last replied in one of these folders (0 = not today).
  lastReply(folders) {
    let time = 0;
    for (const r of this.replies.values()) {
      if (r.time > time && r.folder && folders.some((f) => isInside(r.folder, f))) time = r.time;
    }
    return time;
  }

  // Who is in the middle of a job in these folders, going by replies newer than "since"?
  working(folders, since) {
    const latest = new Map(); // each chat or helper -> its newest reply
    for (const r of this.replies.values()) {
      if (r.time > since && r.time >= (latest.get(r.who)?.time || 0) && r.folder && folders.some((f) => isInside(r.folder, f))) latest.set(r.who, r);
    }
    const going = [...latest.values()].filter((r) => r.more);
    return { chat: going.some((r) => !r.helper), any: going.length > 0, time: Math.max(0, ...going.map((r) => r.time)) };
  }

  summary(folders) {
    const total = () => ({ read: 0, wrote: 0, again: 0 });
    const add = (t, r) => { t.read += r.read; t.wrote += r.wrote; t.again += r.again; };
    const today = total();
    let newest = null;
    for (const r of this.replies.values()) {
      if (r.time >= this.day) add(today, r);
      if (r.folder && r.time > (newest?.time || 0) && folders.some((f) => isInside(r.folder, f))) newest = r;
    }
    let chat = null;
    if (newest) {
      chat = total();
      for (const r of this.replies.values()) if (r.chat === newest.chat) add(chat, r);
    }
    return { ready: this.day > 0, limits: this.limits, today, chat };
  }
}

module.exports = { Usage, readLimits };
