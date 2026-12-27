// Uses a hidden Edge window to open sound files, so no extra programs are needed.
// Sound travels between this script and the window through a tiny web server that only this computer can reach.
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const RATE = 48000; // samples per second
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Runs inside the window
async function decodeInPage(rate) {
  const data = await (await fetch('/in')).arrayBuffer();
  const sound = await new OfflineAudioContext(2, 1, rate).decodeAudioData(data);
  const left = sound.getChannelData(0), right = sound.getChannelData(sound.numberOfChannels > 1 ? 1 : 0);
  await fetch('/out', { method: 'POST', body: new Blob([left, right]) });
}

async function openBrowser() {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); // other programs go first, and Edge inherits this
  if (!EDGE) throw new Error('Microsoft Edge was not found.');
  let incoming = Buffer.alloc(0), answered = () => {};
  const server = http.createServer((req, res) => {
    if (req.url === '/in') return res.end(incoming);
    if (req.url === '/out') {
      const parts = [];
      return req.on('data', (d) => parts.push(d)).on('end', () => { answered(Buffer.concat(parts)); res.end(); });
    }
    res.setHeader('Content-Type', 'text/html');
    res.end('<!doctype html><title>Sound</title>');
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));

  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'prepare-songs-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${home}`, '--no-first-run', '--mute-audio', '--disable-extensions',
    '--disable-sync', '--disable-component-update', '--disable-background-networking', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
  let port = '';
  for (let i = 0; i < 150 && !port; i++) {
    await sleep(100);
    try { port = fs.readFileSync(path.join(home, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {}
  }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done) => { socket.onopen = done; });
  const waiting = new Map();
  let id = 0;
  socket.onmessage = (m) => { const answer = JSON.parse(m.data); waiting.get(answer.id)?.(answer); waiting.delete(answer.id); };
  const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, done); socket.send(JSON.stringify({ id, method, params })); });
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
  while ((await send('Runtime.evaluate', { expression: 'document.title' })).result.result?.value !== 'Sound') await sleep(50);
  const run = async (job, data, ...args) => {
    incoming = data;
    const out = new Promise((done) => { answered = done; });
    const { result } = await send('Runtime.evaluate', { expression: `(${job})(${args.map((a) => JSON.stringify(a)).join()})`, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'The window reported a problem');
    return out;
  };

  return {
    // Any sound file in, plain samples out: [left, right]
    async decode(file) {
      const raw = await run(decodeInPage, file, RATE);
      const all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
      return [all.subarray(0, all.length / 2), all.subarray(all.length / 2)];
    },
    async close() {
      const gone = new Promise((done) => edge.once('exit', done));
      await Promise.race([send('Browser.close').then(() => gone), sleep(3000)]);
      edge.kill();
      server.close();
      try { fs.rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {} // Edge sometimes holds on to it a bit longer
    }
  };
}

module.exports = { openBrowser, RATE };
