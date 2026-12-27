// Checks how well the notes to play fit the sound of the recordings, on all four levels.
//   node tools/prepare-songs/check.js            all songs
//   node tools/prepare-songs/check.js carefree   only this one
// It looks for the starts of sounds in another way than listen.js does, so it can't simply repeat the same mistake.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { openBrowser, RATE } = require('./browser');

const GAME = path.join(__dirname, '..', '..', 'smidge-festival');

// Splits the sound into four heights, and finds each moment where one of them suddenly gets louder. In seconds
function starts([left, right]) {
  const once = (x, pitch, high) => { // a simple filter that lets only low or only high sounds through
    const pull = 1 - Math.exp((-2 * Math.PI * pitch) / RATE), out = new Float32Array(x.length);
    let low = 0;
    for (let i = 0; i < x.length; i++) { low += (x[i] - low) * pull; out[i] = high ? x[i] - low : low; }
    return out;
  };
  // Forwards and then backwards, so nothing gets late
  const filter = (x, pitch, high) => once(once(once(x, pitch, high), pitch, high).reverse(), pitch, high).reverse();
  const sound = left.map((v, i) => (v + right[i]) / 2);
  const found = [];
  for (const [from, to] of [[0, 250], [250, 1200], [1200, 4500], [4500, 0]]) {
    let part = from ? filter(sound, from, true) : sound;
    if (to) part = filter(part, to, false);
    const wide = from ? 3 : 8; // milliseconds on both sides. Deep sounds swing slowly and need more
    const sums = new Float64Array(part.length + 1);
    for (let i = 0; i < part.length; i++) sums[i + 1] = sums[i] + part[i] ** 2;
    const loud = Float32Array.from({ length: Math.floor(part.length / 48) }, (_, t) => {
      const a = Math.max(0, (t - wide) * 48), b = Math.min(part.length, (t + wide) * 48);
      return (sums[b] - sums[a]) / (b - a);
    });
    const soft = (loud.reduce((a, b) => a + b, 0) / loud.length) * 0.02; // quieter than this doesn't count
    const rise = loud.map((_, t) => 10 * Math.log10(((loud[t + 6] ?? 0) + soft) / ((t < 6 ? 0 : loud[t - 6]) + soft)));
    rise.forEach((v, t) => {
      if (v < 6) return; // decibels. That is a sudden doubling
      for (let k = -25; k <= 25; k++) if (rise[t + k] > v || (rise[t + k] === v && k < 0)) return;
      found.push(t / 1000);
    });
  }
  return found.sort((a, b) => a - b);
}

async function main() {
  const only = process.argv[2];
  const vite = await import(pathToFileURL(path.join(GAME, 'node_modules', 'vite', 'dist', 'node', 'index.js')).href);
  const game = await vite.createServer({ root: GAME, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  const browser = await openBrowser();
  try {
    const { FAMOUS } = await game.ssrLoadModule('/src/music/famous.ts');
    const { openRecording } = await game.ssrLoadModule('/src/music/recordings.ts');
    const { ChartWriter } = await game.ssrLoadModule('/src/game/chart.ts');
    for (const info of FAMOUS.filter((s) => s.kind === 'recording' && (!only || s.id === only))) {
      const text = fs.readFileSync(path.join(GAME, 'public', 'songs', `${info.id}.js`), 'utf8').match(/= '([^']+)'/)[1];
      const sound = await browser.decode(Buffer.from(text, 'base64'));
      const real = starts(sound), song = openRecording(info);
      const off = (time) => { let least = 9; for (const t of real) if (Math.abs(t - time) < Math.abs(least)) least = t - time; return least * 1000; };
      console.log(`${info.title}: ${(sound[0].length / RATE).toFixed(2)} seconds of sound, the map ends at ${song.endsAt.toFixed(2)}, ${(real.length / song.endsAt).toFixed(1)} starts a second`);
      for (const level of ['easy', 'normal', 'hard', 'expert']) {
        const writer = new ChartWriter(level, info.seed), notes = [];
        for (let i = 0; song.section(i).start < song.endsAt - 0.01; i++) notes.push(...writer.write(song.section(i)));
        const sorted = (list) => list.map(Math.abs).sort((a, b) => a - b), at = (list, part) => list[Math.min(list.length - 1, Math.floor(list.length * part))].toFixed(0);
        const late = notes.map((n) => off(n.time)), away = sorted(late), middle = [...late].sort((a, b) => a - b);
        // The same notes at the wrong moment, to see that a good result means something
        const wrong = sorted(notes.map((n, i) => off(n.time + song.section(0).step * (0.35 + ((i * 0.618) % 1) * 0.3))));
        const worst = late.reduce((best, v, i) => (Math.abs(v) > Math.abs(late[best]) ? i : best), 0);
        console.log(`  ${level.padEnd(6)} ${String(notes.length).padStart(4)} notes (${(notes.length / song.endsAt).toFixed(1)} a second, ${notes.filter((n) => n.dur).length} holds)  typical ${at(away, 0.5)} ms (sound ${at(middle, 0.5)} ms after the note), 95% within ${at(away, 0.95)} ms, ` +
          `worst ${at(away, 1)} ms at ${notes[worst].time.toFixed(1)} s, within 45 ms: ${((away.filter((v) => v <= 45).length / away.length) * 100).toFixed(1)}% | wrong on purpose: typical ${at(wrong, 0.5)} ms`);
      }
    }
  } finally { await browser.close(); await game.close(); }
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
