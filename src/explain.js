// Turns common error messages into plain English.
// Each rule: a pattern to look for, and a function that explains the match.
// If nothing matches we say so honestly instead of guessing.

// Some Python add-ons are installed under a different name than the one you import.
const PIP_NAMES = { cv2: 'opencv-python', PIL: 'pillow', sklearn: 'scikit-learn', yaml: 'pyyaml', bs4: 'beautifulsoup4', dotenv: 'python-dotenv', serial: 'pyserial' };
const pipName = (name) => { const first = name.split('.')[0]; return Object.hasOwn(PIP_NAMES, first) ? PIP_NAMES[first] : first; };

function missingModule(name) {
  if (/^[./\\~#]|^@\/|^[A-Za-z]:/.test(name)) return { what: `The code asks for the file "${name}", but it isn't there.`, fix: 'Check the file name and folder in that line.' };
  // "react-dom/client" lives inside "react-dom". Asking npm for the long name could fetch a stranger's project.
  const addOn = name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/');
  return { what: `The code needs an add-on called "${addOn}" that isn't installed.`, fix: `Try this in the Command Center: npm install ${addOn}` };
}

const RULES = [
  // ---- Commands and tools ----
  [/command not found: ([\w.-]+)|sh: (?:\d+: )?([\w.-]+): not found/, (m) => ({
    what: `Your computer doesn't know the command "${m[1] || m[2]}".`,
    fix: 'It may not be installed yet, or it may be a typing mistake. After installing something new, close and reopen VS Code.'
  })],
  [/'?"?([\w.-]+)'?"?\s*(?::\s*The term '[^']+' is not recognized|is not recognized as|: command not found)|The term '([^']+)' is not recognized/i,
    (m) => ({
      what: `Your computer doesn't know the command "${m[1] || m[2]}".`,
      fix: 'It may not be installed yet, or it may be a typing mistake. After installing something new, close and reopen VS Code.'
    })],
  [/Python was not found/i, () => ({
    what: "Python isn't installed yet.",
    fix: 'Install it from python.org, tick "Add Python to PATH" in the installer, then reopen VS Code.'
  })],
  [/running scripts is disabled on this system/i, () => ({
    what: 'Windows is blocking script files for safety.',
    fix: 'Ask Claude to help you run this safely, or run the command from a "Command Prompt" terminal instead.'
  })],
  [/(?:EADDRINUSE|address already in use)(?:[^\n]*:(\d{2,5}))?/i, (m) => ({
    what: `Another program is already using the same door (port${m[1] ? ` ${m[1]}` : ''}) your project wants.`,
    fix: 'Your project may already be running in another Command Center tab. Stop that one with Ctrl+C and try again.'
  })],
  [/Missing script: "?([\w:-]+)"?/i, (m) => ({
    what: `This project has no shortcut command called "${m[1]}".`,
    fix: 'Look in package.json under "scripts" to see which names exist.'
  })],
  [/ENOENT.*package\.json/i, () => ({
    what: "npm couldn't find package.json, the file that describes a Node project.",
    fix: 'You are probably in the wrong folder. Open the project folder itself with File > Open Folder.'
  })],
  [/\b(?:EACCES|EPERM)\b|[Pp]ermission denied|Access is denied/, () => ({
    what: "Your computer didn't allow that file or folder to be used.",
    fix: 'Close other programs that may be using the file, then try again.'
  })],
  [/\b(?:ENOTFOUND|ETIMEDOUT|ECONNREFUSED|getaddrinfo|Failed to fetch)\b/, () => ({
    what: "The project tried to reach another computer or website and couldn't.",
    fix: 'Check your internet. If the address says "localhost", make sure that part of your project is running.'
  })],

  // ---- Python ----
  [/ModuleNotFoundError: No module named '([^']+)'/, (m) => ({
    what: `Python can't find an add-on called "${m[1]}".`,
    fix: `If it isn't one of your own files, install it in the Command Center: python -m pip install ${pipName(m[1])}`
  })],
  [/IndentationError|TabError|Expected indented block|Unindent not expected|unexpected indent/i, () => ({
    what: 'The spaces at the start of a line are uneven. Python uses those spaces to understand your code.',
    fix: 'Line up the start of that line with the lines around it.'
  })],
  [/NameError: name '([^']+)' is not defined/, (m) => ({
    what: `The code uses the name "${m[1]}" before it exists.`,
    fix: 'Check the spelling, and check that it is created on an earlier line.'
  })],
  [/KeyError: (.+)/, (m) => ({
    what: `The code looked up ${m[1]} in a collection, but it isn't there.`,
    fix: 'Check the spelling of the name being looked up.'
  })],
  [/IndexError|list index out of range/i, () => ({
    what: 'The code asked for an item past the end of a list.',
    fix: 'Remember that lists count from 0, so a list of 3 items has positions 0, 1 and 2.'
  })],
  [/ZeroDivisionError|division by zero/i, () => ({
    what: 'The code tried to divide by zero, which has no answer.',
    fix: 'Check that the number is not 0 before dividing.'
  })],
  [/FileNotFoundError|ENOENT|No such file or directory/i, () => ({
    what: "The code looked for a file that isn't there.",
    fix: 'Check the file name, capital letters, and which folder it is in.'
  })],

  // ---- JavaScript / TypeScript ----
  [/Cannot find (?:module|package) '([^']+)'/, (m) => missingModule(m[1])],
  [/Cannot read propert(?:y|ies) of (undefined|null)(?: \(reading '([^']+)'\))?/, (m) => ({
    what: `The code tried to use ${m[2] ? `"${m[2]}" on ` : ''}something that is empty (${m[1]}).`,
    fix: 'Find where that value should have been filled in. It is often a spelling mistake or data that has not loaded yet.'
  })],
  [/([\w$.]+) is not a function/, (m) => ({
    what: `The code tries to run "${m[1]}" as an action, but it isn't one.`,
    fix: 'Check the spelling and what was stored in that name.'
  })],
  [/ReferenceError: ([\w$]+) is not defined|Cannot find name '([^']+)'|"([^"]+)" is not defined/, (m) => ({
    what: `The code uses the name "${m[1] || m[2] || m[3]}", but nothing with that name exists here.`,
    fix: 'Check the spelling, or create it before you use it.'
  })],
  [/Assignment to constant variable|Cannot assign to '([^']+)' because it is a constant/, () => ({
    what: 'The code changes a value made with "const", which means "never change this".',
    fix: 'If it should change, use "let" instead of "const".'
  })],
  [/Property '([^']+)' does not exist on type/, (m) => ({
    what: `The code uses "${m[1]}" on something that doesn't have it.`,
    fix: 'Check the spelling of that name.'
  })],
  [/Type '([^']+)' is not assignable to type '([^']+)'/, (m) => ({
    what: `The code puts one kind of value (${m[1]}) where another kind (${m[2]}) belongs.`,
    fix: 'For example, text in quotes is not the same as a number.'
  })],
  [/Expected (\d+) arguments?, but got (\d+)/, (m) => ({
    what: `An action needs ${m[1]} piece(s) of information but was given ${m[2]}.`,
    fix: 'Check what goes between the round brackets ( ).'
  })],
  [/Cannot redeclare|has already been declared/, () => ({
    what: 'The same name is created twice.',
    fix: 'Rename one of them, or remove the extra one.'
  })],
  [/JSON\.parse|in JSON at position|Expected comma|Trailing comma|Property expected|Value expected/i, () => ({
    what: 'A data file (JSON) has a small punctuation mistake.',
    fix: 'Look for a missing comma, an extra comma at the end, or missing "double quotes".'
  })],
  [/'([)}\];,:(])' expected|expected '([)}\];,:(])'|"([)}\]])" was not closed|'([(\[{])' was never closed/i, (m) => ({
    what: `A "${m[1] || m[2] || m[3] || m[4]}" is missing its place or its partner.`,
    fix: 'Brackets come in pairs. Look on this line and the one just above it.'
  })],
  [/Unterminated string|unterminated string literal|EOL while scanning/i, () => ({
    what: 'Some text is missing its closing quote mark.',
    fix: 'Text needs a quote at the start and at the end: "like this".'
  })],
  [/SyntaxError|Unexpected token|Invalid character|(?:Expression|Identifier|Declaration or statement|Variable declaration) expected|Expected (?:expression|class name|":")/, () => ({
    what: "The computer couldn't read a line because of a punctuation or typing mistake.",
    fix: 'Look on that line and the one above it for a missing bracket, comma or quote.'
  })]
];

function explain(message) {
  const text = String(message || '').slice(-6000);
  for (const [pattern, describe] of RULES) {
    const match = pattern.exec(text);
    if (match) return { ...describe(match), known: true };
  }
  return {
    what: "I don't have a simple explanation for this one.",
    fix: 'Press "Ask Claude" and Claude can look at it with you.',
    known: false
  };
}

// Terminal text contains invisible colour codes. This removes them.
function plainText(text) {
  return String(text)
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\x1b[@-_]/g, '')
    .replace(/\r(?!\n)/g, '\n');
}

module.exports = { explain, plainText };
