// Turns the original recordings into what the game needs: a small sound file and a beat map for each song.
//   node tools/prepare-songs "folder with the mp3 files"            all songs
//   node tools/prepare-songs "folder with the mp3 files" carefree   only this one
// The mp3 files come from https://incompetech.com/music/royalty-free/mp3-royaltyfree/ and are not part of the project.
// Afterwards, run check.js to see how well the notes fit the sound.
const fs = require('fs');
const path = require('path');
const { openBrowser, RATE } = require('./browser');
const { listen } = require('./listen');
const { loudness } = require('./loudness');
const { makeMp3 } = require('./mp3');

const GAME = path.join(__dirname, '..', '..', 'smidge-festival');
const LOUDNESS = -14; // measured inside the game, this sounds as loud as the game's own songs
const BITRATE = 128000;

// form: which part of the song is how many bars long. ends: the step of the last hit, counted from the end of those bars.
// tail: bars in which the sound dies away. again: the song is made to go round and round, so its beginning also fits after its end.
// busy: notes a second in the tune
const SONGS = [
  { id: 'monkeys-spinning-monkeys', file: 'Monkeys Spinning Monkeys', bpm: 144, ends: 0, tail: 2, again: true, busy: 3.3,
    form: [['intro', 8], ['verse', 8], ['chorus', 8], ['verse', 8], ['break', 7], ['build', 4], ['chorus', 8], ['chorus', 8], ['build', 8], ['climax', 8]] },
  { id: 'sneaky-snitch', file: 'Sneaky Snitch', bpm: 87, ends: -4, tail: 1, busy: 2.2,
    form: [['intro', 8], ['verse', 8], ['chorus', 8], ['verse', 8], ['break', 8], ['climax', 8]] },
  { id: 'carefree', file: 'Carefree', bpm: 96, ends: 0, tail: 2, busy: 3.4,
    form: [['intro', 8], ['verse', 8], ['chorus', 8], ['verse', 8], ['verse', 8], ['climax', 8], ['verse', 8]] },
  { id: 'local-forecast-elevator', file: 'Local Forecast - Elevator', bpm: 82, ends: 0, tail: 2, busy: 3.2,
    form: [['intro', 4], ['break', 4], ['verse', 8], ['chorus', 4], ['verse', 8], ['chorus', 4], ['verse', 4], ['climax', 8]] },
  { id: 'pixelland', file: 'Pixelland', bpm: 115, ends: 0, tail: 2, busy: 3.6, // 230 in the original, counted half as fast
    form: [['intro', 8], ['verse', 8], ['chorus', 8], ['verse', 8], ['break', 8], ['chorus', 8], ['build', 8], ['climax', 8]] }
];
const barsOf = (song) => song.form.reduce((sum, [, bars]) => sum + bars, 0);

// Shortens the song, lets it die away after the last hit, and brings it to the right loudness
function cut(original, song) {
  const bar = (240 / song.bpm) * RATE, end = Math.round(barsOf(song) * bar), length = Math.round((barsOf(song) + song.tail) * bar);
  const sound = original.map((side) => {
    const out = new Float32Array(length);
    for (let i = 0; i < length; i++) out[i] = song.again && i >= end ? side[i - end] : side[i] ?? 0;
    for (let i = end; i < length; i++) out[i] *= Math.cos((((i - end) / (length - end)) * Math.PI) / 2) ** 2;
    return out;
  });
  const gain = 10 ** ((LOUDNESS - loudness(sound)) / 20);
  // Turning it up would push a few sharp peaks too high. Around those, it gets softer for a moment
  const top = 0.89, reach = 240; // 5 milliseconds
  const allowed = Float32Array.from({ length }, (_, i) => Math.min(1, top / (Math.max(Math.abs(sound[0][i]), Math.abs(sound[1][i])) * gain)));
  for (let i = 1; i < length; i++) allowed[i] = Math.min(allowed[i], allowed[i - 1] + (1 - allowed[i - 1]) * 0.0003); // back up slowly
  for (let i = length - 2; i >= 0; i--) allowed[i] = Math.min(allowed[i], allowed[i + 1] + 1 / reach); // down just in time
  return sound.map((side) => side.map((v, i) => v * gain * allowed[i]));
}

// Compares the finished file with what went in: is anything missing, late or damaged?
function compare(before, after) {
  if (before[0].length !== after[0].length) throw new Error(`The length changed from ${before[0].length} to ${after[0].length} samples`);
  const [a, b] = [before[0], after[0]];
  const alike = (shift, from, to) => { let ab = 0, aa = 1e-9, bb = 1e-9; for (let i = from; i < to; i++) { const y = b[i + shift] ?? 0; ab += a[i] * y; aa += a[i] ** 2; bb += y ** 2; } return ab / Math.sqrt(aa * bb); };
  let late = 0;
  for (let shift = -1000; shift <= 1000; shift++) if (alike(shift, 960000, 1056000) > alike(late, 960000, 1056000)) late = shift;
  let worst = 1, gaps = 0;
  for (let i = 0; i + 4800 <= a.length; i += 4800) { // every tenth of a second
    let old = 0, now = 0;
    for (let k = i; k < i + 4800; k++) { old += a[k] ** 2; now += b[k] ** 2; }
    if (Math.sqrt(old / 4800) < 0.003) continue; // silence
    worst = Math.min(worst, alike(late, i, i + 4800));
    if (now < old / 4) gaps++;
  }
  return { late, worst, gaps };
}

async function main() {
  const [folder, only] = process.argv.slice(2);
  if (!folder) throw new Error('Tell me where the mp3 files are: node tools/prepare-songs "folder"');
  const songs = path.join(GAME, 'public', 'songs'), maps = path.join(GAME, 'src', 'music', 'maps');
  for (const place of [songs, maps]) fs.mkdirSync(place, { recursive: true });
  const browser = await openBrowser();
  try {
    for (const song of SONGS.filter((s) => !only || s.id === only)) {
      const made = cut(await browser.decode(fs.readFileSync(path.join(folder, `${song.file}.mp3`))), song);
      const file = makeMp3(made, BITRATE);
      const heard = await browser.decode(file); // everything below looks at the finished file
      const { late, worst, gaps } = compare(made, heard);
      fs.writeFileSync(path.join(songs, `${song.id}.js`), `(window.__SONGS__ ??= {})['${song.id}'] = '${file.toString('base64')}';\n`);
      // A map that exists stays, so the notes of a song never change by accident. Delete the map to make a new one
      const map = path.join(maps, `${song.id}.json`);
      if (!fs.existsSync(map)) fs.writeFileSync(map, writeMap(song, listen(heard, song)));
      const peak = Math.max(...heard.map((side) => side.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
      console.log(`${song.id}: ${(made[0].length / RATE).toFixed(3)} seconds, ${(file.length / 1e6).toFixed(2)} MB (${((file.length * 4) / 3e6).toFixed(2)} MB as text), ` +
        `${loudness(heard).toFixed(1)} LUFS, highest peak ${peak.toFixed(2)}, starts ${late} samples late, sameness at least ${worst.toFixed(3)}, ${gaps} gaps`);
    }
  } finally { await browser.close(); }
}

// One line for each section keeps the file small but still readable
const writeMap = (song, sections) => `{
  "bpm": ${song.bpm},
  "sections": [
${sections.map((s) => `    ${JSON.stringify(s)}`).join(',\n')}
  ]
}
`;

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
