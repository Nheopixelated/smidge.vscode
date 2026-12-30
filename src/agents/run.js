// Starts one program, hands over its output line by line, and stops it with everything it started.
// This is the only file that may start programs. There is never a shell in between.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { StringDecoder } = require('string_decoder');

const WINDOWS = process.platform === 'win32';
const MAX_LINE = 256 * 1024;
const MAX_ALL = 1024 * 1024;

// A tool should not think that it runs inside VS Code or inside Claude
const INSIDE = /^(VSCODE_|ELECTRON_)|^CLAUDECODE$|^CLAUDE_CODE_(ENTRYPOINT|SSE_PORT|EXECPATH|SESSION|CHILD|PARENT|REMOTE)/i;
// These switch off the questions of a tool, without anybody seeing it
const NO_QUESTIONS = /ALLOW_ALL|YOLO|SKIP_PERMISSIONS|BYPASS_PERMISSIONS|ASSISTED_APPROVAL|AUTO_APPROVE|(^|_)YES(_ALWAYS)?$/i;

const noQuestions = (env) => Object.keys(env).filter((name) => NO_QUESTIONS.test(name));
const cleanEnv = (env) => Object.fromEntries(Object.entries(env).filter(([name]) => !INSIDE.test(name) && !NO_QUESTIONS.test(name)));

function whyNot(error) {
  if (error?.code === 'ENOENT') return 'The program could not be found.';
  if (error?.code === 'ENAMETOOLONG' || error?.code === 'E2BIG') return 'The question is too long for this program. Try a shorter one.';
  if (error?.code === 'EACCES' || error?.code === 'EPERM') return 'This computer did not allow the program to start.';
  return 'The program could not be started.';
}

// onEnd comes exactly once: { code, signal, stopped, cut, skipped, error }. cut and error are sentences, or null
function start({ file, before = [], args = [], cwd, input, env = process.env, onLine, onError, onEnd, limit = MAX_ALL }) {
  let child = null;
  let ended = false;
  let stopping = false;
  let cut = null;
  let skipped = 0;
  let total = 0;
  let line = '';
  let tooLong = false; // the rest of a line that is left out
  const timers = [];
  const later = (job, ms) => { const timer = setTimeout(job, ms); timer.unref?.(); timers.push(timer); };
  const letters = new StringDecoder('utf8');
  const words = new StringDecoder('utf8');

  function finish(code, signal, error = null) {
    if (ended) return;
    const rest = line + letters.end();
    line = '';
    if (rest && !tooLong && !cut) give(rest);
    ended = true;
    timers.forEach(clearTimeout);
    for (const stream of child ? [child.stdout, child.stderr, child.stdin] : []) stream?.destroy();
    onEnd?.({ code: code ?? null, signal: signal ?? null, stopped: stopping && !cut, cut, skipped, error });
  }
  const give = (text) => { if (Buffer.byteLength(text) <= MAX_LINE) onLine?.(text.replace(/\r$/, '')); else skipped++; };

  function take(chunk) {
    if (ended || cut || stopping) return;
    total += chunk.length;
    if (total > limit) {
      cut = `The answer was cut off, because it was longer than the limit of ${Math.round(limit / 1024 / 1024 * 10) / 10} MB.`;
      kill();
      return;
    }
    const parts = letters.write(chunk).split('\n');
    for (let i = 0; i < parts.length; i++) {
      if (!tooLong) line += parts[i];
      if (line.length > MAX_LINE) { tooLong = true; line = ''; skipped++; }
      if (i === parts.length - 1) break; // this one is not complete yet
      if (!tooLong && line) give(line);
      line = '';
      tooLong = false;
    }
  }

  let errors = 0;
  function hear(chunk) {
    if (ended || errors > 64 * 1024) return;
    errors += chunk.length;
    const text = words.write(chunk);
    if (text) onError?.(text);
  }

  // Once it has ended, its number may already belong to another program
  const alive = () => !ended && child.exitCode === null && child.signalCode === null;

  function kill() {
    if (stopping || ended || !child?.pid) return;
    stopping = true;
    if (!alive()) return finish(child.exitCode, child.signalCode);
    later(() => finish(null, null, 'The program did not answer when it was told to stop.'), 10000);
    if (WINDOWS) {
      // The full address, or a file named taskkill in your project could run instead
      const root = process.env.SystemRoot || process.env.windir;
      const direct = () => { if (alive()) child.kill(); };
      if (!root || !path.isAbsolute(root)) return direct();
      try {
        const killer = spawn(path.join(root, 'System32', 'taskkill.exe'), ['/PID', String(child.pid), '/T', '/F'], { shell: false, windowsHide: true, stdio: 'ignore' });
        killer.on('error', direct);
        killer.on('exit', (code) => { if (code) later(direct, 300); });
      } catch { direct(); }
      return;
    }
    const tell = (signal) => { if (!ended) try { process.kill(-child.pid, signal); } catch { child.kill(signal); } };
    tell('SIGINT');
    later(() => tell('SIGTERM'), 1500);
    later(() => tell('SIGKILL'), 3000);
  }

  let sick = null;
  try { if (!fs.statSync(cwd).isDirectory()) throw new Error(); } catch { sick = 'The folder is not there any more.'; }
  if (!sick) {
    try {
      child = spawn(file, [...before, ...args], { cwd, env: cleanEnv(env), shell: false, windowsHide: true, detached: !WINDOWS, stdio: [typeof input === 'string' ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    } catch (error) { sick = whyNot(error); }
  }
  if (!child) {
    setImmediate(() => finish(null, null, sick));
    return { pid: undefined, stop() {} };
  }
  child.on('error', (error) => { if (!child.pid) finish(null, null, whyNot(error)); });
  child.stdout?.on('data', take);
  child.stderr?.on('data', hear);
  for (const stream of [child.stdout, child.stderr, child.stdin]) stream?.on('error', () => {}); // it stopped listening
  // A program that was started by the tool can keep the pipes open. The answer is over all the same
  child.on('exit', (code, signal) => later(() => finish(code, signal), 1500));
  child.on('close', (code, signal) => finish(code, signal));
  if (typeof input === 'string') child.stdin?.end(input);
  return { pid: child.pid, stop: kill };
}

module.exports = { start, cleanEnv, noQuestions };
