// What the Agent Hub never does, and how it cleans text from a tool. Every start goes through refuse(),
// also the ones that are built in, so a mistake somewhere else can't switch off the questions of a tool.
const fs = require('fs');
const path = require('path');

// Without quotes and spaces around it, and in small letters
const bare = (text) => text.replace(/^[\s"'`]+|[\s"'`]+$/g, '').toLowerCase();

// ---------- Programs ----------
const SHELLS = new Set(['cmd', 'command', 'powershell', 'powershell_ise', 'pwsh', 'bash', 'sh', 'zsh', 'fish', 'dash', 'ksh', 'csh', 'tcsh', 'ash', 'nu', 'elvish', 'xonsh', 'wsl', 'wslhost', 'busybox', 'git-bash',
  'wscript', 'cscript', 'mshta', 'rundll32', 'regsvr32', 'msiexec', 'msbuild', 'installutil', 'wmic', 'forfiles', 'conhost', 'wt', 'explorer', 'schtasks', 'osascript',
  'env', 'sudo', 'su', 'doas', 'nohup', 'xargs', 'nice', 'timeout', 'script', 'expect', 'start', 'ssh', 'npx', 'npm', 'pnpm', 'yarn', 'bunx', 'uvx', 'pipx']);
const SCRIPTS = /\.(bat|cmd|ps1|psm1|vbs|vbe|js|jse|wsf|wsh|hta|lnk|msi|msc|scr|pif|cpl|reg|sh|bash)$/;
const LANGUAGE = /^(node|nodejs|python|pythonw|pypy|py|pyw|deno|bun|ruby|rubyw|perl|php|php-cgi|lua|tclsh|java|javaw|tsx|ts-node)[\d.]*$/;

function programProblem(file, args) {
  if (/^[\\/]{2}(?:(?![?.][\\/])|[?.][\\/]+unc[\\/])/i.test(file)) return 'That program is on another computer. Only programs on this one can be started.';
  const name = file.split(/[\\/]/).pop().toLowerCase().replace(/[\s.]+$/, '');
  if (!name) return 'There is no program to start.';
  if (SCRIPTS.test(name)) return 'That is a script file, and Windows would open a command window to run it. Choose the program itself.';
  const plain = name.replace(/\.(exe|com)$/, '');
  if (SHELLS.has(plain)) return `"${plain}" can run any command, so the Agent Hub does not start it. Choose the AI tool itself.`;
  if (!LANGUAGE.test(plain)) return null;
  const script = args[0];
  let real = false;
  try { real = !!script && !script.startsWith('-') && path.isAbsolute(script) && !/^[\\/]{2}/.test(script) && fs.statSync(script).isFile(); } catch { /* not there */ }
  return real ? null : `"${plain}" can run any code. It is only allowed when the first word after it is the full path of a script on this computer.`;
}

// ---------- Words that switch off the questions of a tool ----------
const OFF = ['dangerouslyskippermissions', 'yolo', 'yesalways', 'fullauto', 'autoapprove', 'alwaysapprove', 'approveforme', 'assistedapproval', 'autopilot', 'skiptrust', 'trustfolder', 'trustall', 'allowall', 'allowtool',
  'skippermissions', 'nosandbox', 'permissionprompttool', 'force'];
const OFF_INSIDE = /dangerous|yolo|bypass|autopilot|fullauto|autoapprove|alwaysapprove|approve(for|all)|assistedapproval|skip(permission|approval|trust|confirm)|noconfirm/;
const OFF_START = /^(allow|trust|yes$|yesal|nosandbox|noapproval|permissionprompttool|force$)/;
// These hand over a whole command or a whole set of rules, so nobody can see what is in them
const HIDDEN = new Set(['settings', 'exec', 'bg', 'execute', 'eval']);
// Settings that are fine, but not with every value
const VALUES = {
  permissionmode: (v) => !/^(default|manual|plan)$/.test(v),
  approvalmode: (v) => !/^(default|plan)$/.test(v),
  mode: (v) => /auto|accept|yolo|bypass|full/.test(v),
  sandbox: (v) => /danger|full|^(off|none|false|no)$/.test(v),
  askforapproval: (v) => /never|fail/.test(v),
  config: (v) => /approv|sandbox|permission|trust/.test(v)
};
const SHORT = { s: 'sandbox', a: 'askforapproval', c: 'config' };
const LOOSE = /danger-?_?full-?_?access|bypass-?_?permissions|^accept-?_?edits$|^auto-?_?edit$|^dont-?_?ask$/;

function wordProblem(args) {
  const words = args.map(bare);
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const found = /^(-{1,2})([^\s=]*)(?:\s*=\s*([\s\S]*))?/.exec(word);
    const next = words[i + 1];
    let bad = LOOSE.test(word);
    if (found && found[2]) {
      const [, dashes, raw, given] = found;
      const name = raw.replace(/[-_.]/g, '');
      const value = given === undefined ? (next === undefined || next.startsWith('-') ? '' : next) : bare(given);
      const wrong = (key, v) => !!v && Object.hasOwn(VALUES, key) && VALUES[key](v);
      bad ||= OFF_INSIDE.test(name) || OFF_START.test(name) || HIDDEN.has(name) || wrong(name, value);
      if (dashes === '--') bad ||= (name.length > 3 || name === 'yol') && OFF.some((x) => x.startsWith(name)); // many tools also take the start of a long word
      if (dashes === '-') {
        const key = SHORT[raw[0]];
        bad ||= /^(y|[a-z]{1,2}y$)/.test(raw) || (!!key && wrong(key, raw.length > 1 ? word.slice(2).replace(/^=/, '') : value));
      }
      if (dashes === '--' && /^ye?$/.test(name)) bad = true;
    }
    if (bad) return `"${args[i].trim().slice(0, 60)}" can switch off the questions a tool asks before it changes something. The Agent Hub never does that.`;
  }
  return null;
}

// Words that are fine for an AI tool, but that can make it start other programs. Your own tools may use them.
// The question before the first start says so, and shows which ones
const STARTS = /^(config|mcpconfig|mcpserver.*|plugin.*|extensions?|hooks?|addons?|editor|notifications.*|.*(cmd|command))$/;
function canStartOthers(args) {
  return args.filter((arg) => {
    const [, dashes, name] = /^(-{1,2})([^\s=]*)/.exec(bare(arg)) || [];
    return !!name && (STARTS.test(name.replace(/[-_.]/g, '')) || (dashes === '-' && name[0] === 'c'));
  }).map((arg) => arg.slice(0, 60));
}

// Gives the reason in plain words, or null when the program may be started
function refuse(file, args) {
  if (typeof file !== 'string' || !file.trim()) return 'There is no program to start.';
  if (!Array.isArray(args) || args.some((a) => typeof a !== 'string')) return 'The words for this program could not be read.';
  if (/\u0000/.test(file) || args.some((a) => a.includes('\u0000'))) return 'The words for this program could not be read.';
  return programProblem(file.trim(), args) || wordProblem(args);
}

// ---------- Text from a tool ----------
// Colors and commands for a real terminal, invisible letters, and signs that turn the direction of the text around
const plain = (text) => (typeof text === 'string' ? text : '')
  .replace(/\u001b\][^\u0007\u001b]{0,4096}(?:\u0007|\u001b\\)/g, '')
  .replace(/\u001b\[[0-?]{0,64}[ -/]{0,8}[@-~]/g, '')
  .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, '');

// For logs. Better one word too many than a secret
const SECRETS = [
  [/-----BEGIN [^-\n]{0,40}-----[\s\S]*?(?:-----END [^-\n]{0,40}-----|$)/g, '[hidden]'],
  [/\b(?:sk|pk|rk)-[\w-]{16,}|gh[a-z]_\w{20,}|github_pat_\w{20,}|(?:AKIA|ASIA)[A-Z0-9]{12,}|AIza[\w-]{30,}|xox[a-z]-[\w-]{10,}|npm_\w{30,}|glpat-[\w-]{16,}|eyJ[\w-]{10,}(?:\.[\w-]+)*/g, '[hidden]'],
  [/(https?:\/\/)[^\s/@]{1,300}@/gi, '$1[hidden]@'],
  [/(authorization["']?\s{0,3}[:=]\s{0,3}["']?(?:[a-z]{1,20}\s{1,3})?)[^\s"']+/gi, '$1[hidden]'],
  [/(\bbearer\s{1,3})[^\s"']{8,}/gi, '$1[hidden]'],
  [/((?:key|token|secret|passwd|password|pwd|credentials?)["']?\s{0,3}[:=]\s{0,3}["']?)[^\s"',;&]{4,}/gi, '$1[hidden]'],
  [/(--?[\w-]{0,40}(?:key|token|secret|password)\s{1,3})[^\s"']{4,}/gi, '$1[hidden]']
];
const redact = (text) => SECRETS.reduce((t, [find, put]) => t.replace(find, put), typeof text === 'string' ? text : '');

// Only complete https addresses, made of plain letters. Anything that tries to look like another address is left out
function links(text) {
  if (typeof text !== 'string') return [];
  const list = new Set();
  for (const [raw] of text.matchAll(/https:\/\/[^\s"'<>\\`()[\]{}|]+/g)) {
    const link = raw.replace(/[.,;:!?*_]+$/, '');
    if (link.length <= 500 && /^https:\/\/[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)+(?::\d{1,5})?(?:\/[!#-;=?-Z_a-z~]*)?$/i.test(link) && !link.includes('@')) list.add(link);
    if (list.size >= 50) break;
  }
  return [...list];
}

module.exports = { refuse, canStartOthers, redact, links, plain };
