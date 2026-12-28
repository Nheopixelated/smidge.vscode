// Is there a newer version of this extension on the computer? VS Code puts every version in its own folder,
// side by side, and an open window keeps the old one until it is loaded again.
const fs = require('fs').promises;
const path = require('path');

const numbers = (version) => version.split('.').map(Number); // so 1.10.0 is newer than 1.9.0
const compare = (a, b) => { const [x, y] = [a, b].map(numbers); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
const read = async (...parts) => JSON.parse(await fs.readFile(path.join(...parts), 'utf8'));

// The newest version next to this one as { version, folder }, or null. Anything that can't be read doesn't count.
async function findNewer(home) {
  try {
    const { publisher, name, version } = await read(home, 'package.json');
    const start = `${publisher}.${name}-`.toLowerCase(), beside = path.dirname(home);
    const removed = await read(beside, '.obsolete').catch(() => null) ?? {}; // versions VS Code is about to delete
    const found = (await fs.readdir(beside)).filter((folder) => folder.toLowerCase().startsWith(start) && !removed[folder])
      .map((folder) => ({ folder: path.join(beside, folder), version: folder.slice(start.length) }))
      .filter((x) => /^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(x.version) && compare(x.version, version) > 0)
      .sort((a, b) => compare(b.version, a.version));
    // The folder comes before its files while VS Code is still unpacking, so look inside too
    for (const x of found) if ((await read(x.folder, 'package.json').catch(() => null))?.version === x.version) return x;
  } catch { /* not installed in the usual way */ }
  return null;
}

module.exports = { findNewer };
