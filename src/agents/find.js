// Finds the program of a tool on this computer. It only looks at files. Nothing is started here, apart from
// version(), which asks a program that was already found for its version.
const fs = require('fs');
const path = require('path');
const { start } = require('./run');
const { plain } = require('./guard');

const MAX_SHIM = 16 * 1024;

const isFile = (file) => { try { return fs.statSync(file).isFile(); } catch { return false; } };
const canRun = (file) => { try { fs.accessSync(file, fs.constants.X_OK); return isFile(file); } catch { return false; } };
const real = (file) => { try { return fs.realpathSync(file); } catch { return null; } };
// Only complete addresses. "bin" or an empty place in PATH would mean the folder you happen to be in
const complete = (dir) => typeof dir === 'string' && path.isAbsolute(dir) && !/^[\\/](?![\\/])/.test(process.platform === 'win32' ? dir : '');

function places({ env = {}, platform = process.platform, extra = [] }, tool) {
  const key = Object.keys(env).filter((name) => (platform === 'win32' ? /^path$/i : /^PATH$/).test(name)).find((name) => env[name]);
  const inPath = String(env[key] ?? '').split(platform === 'win32' ? ';' : ':').map((dir) => dir.trim().replace(/^"(.*)"$/, '$1'));
  const more = tool.folders?.(env, platform) ?? [];
  return [...new Set([...inPath, ...more, ...extra].filter(complete).map((dir) => path.normalize(dir)))].filter((dir) => !tool.skip?.test(dir));
}

// npm puts a small .cmd file in its folder that starts Node with a script. We read which script that is and start it without the .cmd.
// The script has to be inside the node_modules right beside it, and in a package of the maker.
function openShim(dir, name, tool, dirs) {
  for (const [ending, pattern] of [
    ['.cmd', /"(%_prog%|%~?dp0%?\\node\.exe|[^"\r\n]*)"(?:[ \t]+--no-warnings(?:=\w+)?)*[ \t]+"%~?dp0%?\\([^"%\r\n]+)"[ \t]+%\*|"%~?dp0%?\\([^"%\r\n]+\.exe)"[ \t]+%\*/i],
    ['.ps1', /& "(\$basedir\/node\$exe|node\$exe)"(?:[ \t]+--no-warnings(?:=\w+)?)*[ \t]+"\$basedir\/([^"$\r\n]+)"[ \t]+\$args|& "\$basedir\/([^"$\r\n]+\.exe)"[ \t]+\$args/i]
  ]) {
    const shim = path.join(dir, name + ending);
    let text = '';
    try {
      const { size } = fs.statSync(shim);
      if (!isFile(shim) || size === 0 || size > MAX_SHIM) continue;
      text = fs.readFileSync(shim, 'utf8');
    } catch { continue; }
    const found = pattern.exec(text);
    if (!found) continue;
    if (found[1] === '%_prog%' && !/SET "?_prog=node"?\s*$/im.test(text)) continue; // another program than Node
    if (found[1] !== undefined && !/node(\.exe|\$exe)$|^%_prog%$/i.test(found[1])) continue;
    const parts = (found[2] ?? found[3]).split(/[\\/]+/);
    if (parts[0].toLowerCase() !== 'node_modules' || parts.some((p) => p === '..' || p === '.' || p === '' || p.includes(':'))) continue;
    const owner = parts[1].startsWith('@') ? `${parts[1]}/${parts[2]}` : parts[1];
    if (!tool.npm.packages.includes(owner)) continue; // somebody else's package with the same name
    const target = real(path.join(dir, ...parts));
    const home = real(path.join(dir, 'node_modules'));
    if (!target || !home || !isFile(target) || !target.startsWith(home + path.sep)) continue; // gone, or a link to another place
    if (/\.exe$/i.test(target)) return { file: target, before: [] };
    const node = [dir, ...dirs].map((d) => path.join(d, 'node.exe')).find(isFile);
    if (node) return { file: node, before: [target] };
  }
  return null;
}

// Gives { file, before }: the program, and the words that always come first (the script of a tool from npm)
function find(tool, options = {}) {
  if (!tool) return null;
  if (tool.file !== undefined || !tool.command) return typeof tool.file === 'string' && path.isAbsolute(tool.file) && isFile(tool.file) ? { file: tool.file, before: [] } : null;
  const dirs = places(options, tool);
  for (const dir of dirs) {
    if ((options.platform ?? process.platform) !== 'win32') {
      const file = path.join(dir, tool.command);
      if (canRun(file)) return { file, before: [] };
      continue;
    }
    const file = ['.exe', '.com'].map((ending) => path.join(dir, tool.command + ending)).find(isFile);
    if (file) return { file, before: [] };
    const shim = tool.npm && openShim(dir, tool.npm.bin, tool, dirs);
    if (shim) return shim;
  }
  return null;
}

// One short line, or null. hold gets the running program, so the hub can stop it when VS Code closes
function version(found, hold) {
  return new Promise((done) => {
    let line = '';
    let over = false;
    let timer;
    const end = () => { if (over) return; over = true; clearTimeout(timer); done(plain(line).trim().slice(0, 200) || null); };
    const run = start({
      file: found.file, before: found.before, args: ['--version'], cwd: path.dirname(found.file),
      onLine: (text) => { if (!line.trim()) line = text; }, onEnd: end
    });
    timer = setTimeout(() => { run.stop(); end(); }, 10000);
    hold?.(run);
  });
}

module.exports = { find, version };
