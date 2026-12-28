// pictures.cjs <folder> [width] [height] [runner|singer]: a picture of every menu, and of a song in each of the seven places
const { open, robot, done, main, sleep } = require('./lib.cjs'); const fs = require('fs');
const [, , out = 'pictures', w = 1366, h = 768, mode = 'runner'] = process.argv; fs.mkdirSync(out, { recursive: true });
const PLACES = { market: 'blanket-fort-rave', forest: 'mosslight-stampede', neon: 'shopping-cart-drift', toys: 'my-first-tree-fort', castle: 'final-form-probably', sky: 'ladder-to-the-moon', street: 'my-robot-skipped-school' };
main('pictures', async () => {
  const p = await open({ limit: 400, w: +w, h: +h }); await p.past(); const snap = (name) => p.shot(`${out}/${name}.jpg`);
  for (const screen of ['main', 'mode', 'card', 'play', 'songs', 'shop', 'dress', 'customize', 'settings', 'help', 'credits']) { await p.run(`festival.go('${screen}')`); await sleep(900); await snap(screen); }
  await p.run(`festival.go('main');festival.change({smidge:'${mode}'})`);
  for (const [place, id] of Object.entries(PLACES)) {
    await p.run(`festival.playSong('${id}','hard')`); const r = robot(p);
    await p.until("festival.conductor.beatAt(festival.conductor.songTime()).section.kind==='chorus'", 70000); await sleep(5000); await snap(`${mode}-${place}`);
    await r.stop(); if (place === 'market') { await p.tap('Escape'); await sleep(500); await snap('pause'); } await p.run("festival.go('main')"); await sleep(600);
  }
  await p.near(PLACES.market, 'normal', 5); await p.run('T.bot(0)'); await p.until("festival.screen==='results'", 20000); await sleep(2500); await snap('results');
  await done(p, 'pictures');
});
