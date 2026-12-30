// Tools you added yourself, and the list of what you said yes to. No VS Code in here, so it is easy to test.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const MAX_TOOLS = 20;
const MAX_ARGS = 20;
const MODES = ['terminal', 'chat'];
const ODD = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/;

const isText = (x, most) => typeof x === 'string' && x.length <= most && !ODD.test(x);

function cleanOne(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const { id, name, file, args, mode } = raw;
  if (typeof id !== 'string' || !/^own-[a-z0-9-]{1,40}$/i.test(id)) return null;
  if (!isText(name, 40) || !name.trim()) return null;
  if (!isText(file, 1000) || !path.isAbsolute(file)) return null;
  if (!Array.isArray(args) || args.length > MAX_ARGS || !args.every((a) => isText(a, 300))) return null;
  if (!MODES.includes(mode)) return null;
  return { id, name: name.trim(), file, args: [...args], mode };
}

// What was stored may be old, broken or made by somebody else, so only complete entries stay
function clean(raw) {
  const list = new Map();
  for (const one of Array.isArray(raw) ? raw : []) {
    const tool = cleanOne(one);
    if (tool && !list.has(tool.id) && list.size < MAX_TOOLS) list.set(tool.id, tool);
  }
  return [...list.values()];
}

// Splits what you typed into words. "two words" in quotes stay together. Nothing else is special here
function words(text) {
  return [...String(text).matchAll(/"([^"]*)"|'([^']*)'|[^\s"']+/g)].map((m) => m[1] ?? m[2] ?? m[0]);
}

// The mark of one yes. It is another one as soon as anything changes: the tool, its program, its words, the folder,
// the way it runs, or the script that Node or Python is told to run
function mark({ id, file, before = [], args = [], mode, cwd }) {
  const hash = crypto.createHash('sha256').update(JSON.stringify([id, file, before, args, mode, path.resolve(cwd)]));
  const script = before[0] ?? args[0];
  if (script && path.isAbsolute(script)) {
    try {
      const { size, mtimeMs } = fs.statSync(script);
      hash.update(size <= 5 * 1024 * 1024 ? fs.readFileSync(script) : `${size} ${mtimeMs}`);
    } catch { hash.update('gone'); }
  }
  return hash.digest('hex');
}

module.exports = { clean, words, mark, MAX_TOOLS, MAX_ARGS };
