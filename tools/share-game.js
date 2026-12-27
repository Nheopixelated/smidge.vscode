// Packs the finished game into ONE file you can send to friends. They open it in a browser, nothing to install.
//   node tools/share-game.js                  makes "Smidge Festival.html" in the main folder: small, without the real recordings
//   node tools/share-game.js --full           makes "Smidge Festival (all songs).html": much bigger, with every song
//   node tools/share-game.js "D:\my game.html"   puts it somewhere else (--full works here too)
// Build the game first (npm run build in smidge-festival), so your friends get the newest version.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const GAME = path.join(ROOT, 'media', 'festival');
const PACKAGES = path.join(ROOT, 'smidge-festival', 'node_modules');
const LIBRARIES = ['react', 'react-dom', 'scheduler', 'three']; // other people's work inside the game

function read(file, help) {
  try { return fs.readFileSync(file, 'utf8'); } catch { throw new Error(`I could not find ${file}\n${help}`); }
}

function share(output, full = false) {
  const build = 'Build the game first: run "npm run build" in the smidge-festival folder.';
  let page = read(path.join(GAME, 'index.html'), build);
  // Inside a page, these two pieces of text would end or upset the script. \x3c is another way to write <
  const script = read(path.join(GAME, 'festival.js'), build).replace(/<(?=\/script|!--)/gi, '\\x3c');
  const songs = path.join(GAME, 'songs');
  const extra = !full ? ['window.__FESTIVAL_SMALL__ = true;'] // tells the game to leave the recordings out of its list
    : fs.readdirSync(songs).filter((n) => n.endsWith('.js')).map((n) => read(path.join(songs, n), build));
  for (const code of extra) if (/<\/script|<!--/i.test(code)) throw new Error('A song file contains something that does not fit in a page.');
  const style = read(path.join(GAME, 'festival.css'), build).replace(/<(?=\/style)/gi, '\\3c ');
  new vm.Script(script); // only checks that the script is still correct, and never runs it
  const licences = LIBRARIES.map((name) =>
    `${name}\n\n${read(path.join(PACKAGES, name, 'LICENSE'), 'Their licences must be included. Run "npm install" in the smidge-festival folder.').trim()}`);

  if (full) licences.push(`The recordings\n\n${read(path.join(songs, 'LICENSE.txt'), build).trim()}`);

  const swap = (from, to) => {
    if (page.split(from).length !== 2) throw new Error(`The built page looks different than expected: ${from}\n${build}`);
    page = page.replace(from, () => to);
  };
  swap('<script defer src="./festival.js"></script>', '');
  swap('<link rel="stylesheet" href="./festival.css">', `<style>${style}</style>`);
  swap('<div id="root"></div>', `<div id="root"></div>
    ${[...extra, script].map((code) => `<script>${code}</script>`).join('\n    ')}
    <!--
This game includes these works by other people:

${licences.join('\n\n----------\n\n').replace(/--+(?=!?>)/g, '')}
-->`);
  fs.writeFileSync(output, page);
  return page;
}

module.exports = { share, LIBRARIES };

if (require.main === module) {
  const full = process.argv.includes('--full');
  const place = process.argv.slice(2).find((a) => a !== '--full');
  const output = path.resolve(place || path.join(ROOT, full ? 'Smidge Festival (all songs).html' : 'Smidge Festival.html'));
  try {
    const page = share(output, full);
    console.log(`Done: ${output} (${(Buffer.byteLength(page) / 1e6).toFixed(1)} MB)`);
    console.log('Send this one file to a friend. They open it in Edge, Chrome or Firefox.');
    const own = path.join(GAME, 'smidge');
    if (fs.existsSync(own) && fs.readdirSync(own).some((n) => /\.(glb|png)$/i.test(n))) {
      console.log('Note: your own Smidge file is not inside. Friends will see the block Smidge.');
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
