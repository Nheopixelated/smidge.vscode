// Looks at a project folder and works out, in simple words, how to run it.
const fs = require('fs');
const path = require('path');

// Finds a program the way the Command Center would, without running anything.
function findProgram(name, env = process.env) {
  const key = Object.keys(env).find((k) => k.toLowerCase() === 'path');
  const endings = process.platform === 'win32' ? ['.exe', '.cmd', '.bat'] : [''];
  for (const dir of (key ? env[key] : '').split(path.delimiter).filter(Boolean)) {
    for (const end of endings) {
      const full = path.join(dir.replace(/^"|"$/g, ''), name + end);
      try {
        fs.lstatSync(full); // lstat also works for the special Microsoft Store shortcuts
        return full;
      } catch { /* not in this folder */ }
    }
  }
  return null;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

// What Python is called here. On macOS and Linux it is often only "python3". On Windows the installer always brings "py", also when
// Python isn't on the PATH, and "python" can be a mere shortcut to the Microsoft Store. So that one only counts when there is no other
function findPython(find, platform) {
  const found = (platform === 'win32' ? ['python', 'py', 'python3'] : ['python', 'python3']).map((name) => ({ name, file: find(name) })).filter((x) => x.file);
  return found.find((x) => !/WindowsApps/i.test(x.file)) ?? found[0];
}

// File names go into a typed command, so only allow plain, harmless ones.
const isPlainName = (name) => /^[\w][\w .-]*$/.test(name);

function detectProject(folder, find = findProgram, platform = process.platform) {
  let names = [];
  try {
    names = fs.readdirSync(folder, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
  } catch { /* unreadable folder: treated as empty */ }
  const has = (n) => names.includes(n);

  const pkg = has('package.json') ? readJson(path.join(folder, 'package.json')) : null;
  if (pkg && pkg.engines && pkg.engines.vscode) {
    return {
      kind: 'extension',
      type: 'A VS Code add-on (extension)',
      steps: ['Press Play Project (or F5).', 'A second VS Code window opens with your add-on inside it.', 'Close that window when you are done.'],
      debug: true
    };
  }

  const script = pkg && pkg.scripts && ['dev', 'start'].find((s) => typeof pkg.scripts[s] === 'string');
  if (script) {
    const type = 'A Node project (JavaScript that runs with a tool called Node.js)';
    if (!find('node') || !find('npm')) {
      return {
        kind: 'node',
        type,
        missing: { name: 'Node.js', url: 'https://nodejs.org' },
        steps: ["This project needs Node.js, and I can't find it on this computer.", 'Install the "LTS" version from nodejs.org.', 'Close and reopen VS Code, then press Play Project.']
      };
    }
    const needsInstall = !!(pkg.dependencies || pkg.devDependencies) && !fs.existsSync(path.join(folder, 'node_modules'));
    const run = script === 'start' ? 'npm start' : 'npm run dev';
    return {
      kind: 'node',
      type,
      install: needsInstall ? 'npm install' : undefined,
      command: run,
      steps: [
        ...(needsInstall ? ['First time only: press "Get the pieces" to download what the project needs.'] : []),
        `Press Play Project. It types "${run}" in the Command Center for you.`,
        'If it is a website, an "Open preview" button appears here once it is ready.',
        'To stop it, click the Command Center and press Ctrl+C.'
      ]
    };
  }

  const page = has('index.html') ? 'index.html' : names.find((n) => /\.html?$/i.test(n));
  if (page) {
    return {
      kind: 'web',
      type: 'A web page',
      page,
      steps: [`Press Play Project. ${page} opens in your web browser.`, 'After changing your code, save it, then refresh the browser with F5.']
    };
  }

  const scripts = names.filter((n) => /\.py$/i.test(n));
  const py = ['main.py', 'app.py'].find(has) || (scripts.length === 1 ? scripts[0] : null);
  if (py) {
    const type = 'A Python project';
    const program = findPython(find, platform);
    if (!program) {
      return {
        kind: 'python',
        type,
        missing: { name: 'Python', url: 'https://www.python.org/downloads/' },
        steps: ["This project needs Python, and I can't find it on this computer.", 'Install it from python.org and tick "Add Python to PATH".', 'Close and reopen VS Code, then press Play Project.']
      };
    }
    if (!isPlainName(py)) {
      return { kind: 'python', type, steps: [`Rename "${py}" using only letters, numbers and dashes, then press Play Project.`] };
    }
    const steps = [`Press Play Project. It runs ${py} in the Command Center.`, 'Anything your program prints appears there.'];
    if (/WindowsApps/i.test(program.file)) {
      steps.push('If it says "Python was not found", install Python from python.org first.');
    }
    return { kind: 'python', type, command: `${program.name} "${py}"`, steps };
  }

  if (scripts.length) {
    return {
      kind: 'python',
      type: 'A Python project',
      steps: ["There are several Python files and I can't tell which one starts it.", 'Open the right file and press the triangle at the top right (this needs the Python add-on), or ask Claude.']
    };
  }
  if (!names.length) {
    return { kind: 'empty', type: 'An empty folder, ready for an idea', steps: ['There is nothing to run yet. Tell Claude what you would like to make!'] };
  }
  return {
    kind: 'unknown',
    type: "I can't tell what kind of project this is",
    steps: ["I don't recognise how to run this one.", 'Press "Ask Claude how to run it".']
  };
}

module.exports = { detectProject, findProgram };
