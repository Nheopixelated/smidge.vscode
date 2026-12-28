// five.cjs: five lanes on Expert: clean play on three songs, hammering, and Endless
const { open, sleep, main, done, check } = require('./lib.cjs');
main('five', async () => { const p = await open({ limit: 110, w: 1366, h: 768 }); await p.past(); await p.run('festival.change({fifthLane:true})');
  for (const id of ['blanket-fort-rave', 'shopping-cart-drift', 'fur-elise']) { const info = await p.near(id, 'expert', 9); await p.run('T.bot(0)'); await p.until("festival.screen==='results'", 20000); const r = await p.run('festival.ui.get().results');
    const b = await p.run('festival.ui.get().songBests'); check('clean ' + id, r.full && r.accuracy === 1 && r.lanes === 5 && b[id + '-5']?.expert && !b[id], { notes: info.notes, combo: r.combo, counts: r.counts }); }
  await p.near('shopping-cart-drift', 'expert', 22); const t0 = Date.now(); while (Date.now() - t0 < 30000 && (await p.scr()) !== 'results') { for (const k of ['KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL']) { await p.down(k); await p.up(k); } await sleep(50); }
  const r = await p.run('festival.ui.get().results'); check('hammering five keys on Expert stays under 40%', r.accuracy < 0.4 && r.grade === 'D', { acc: r.accuracy, strays: r.strays, counts: r.counts });
  await p.run("festival.play('hard',5)"); await p.run('T.bot(0)'); await sleep(9000); await p.run('festival.pause()'); await sleep(300); const s = await p.run("({lanes:festival.lanes,five:festival.ui.get().songBests['endless-5'],bests:festival.ui.get().bests,notes:[...new Set(festival.judge.notes.map(n=>n.lane))].length})");
  check('Endless with five lanes has its own best', s.lanes === 5 && s.five?.hard?.score > 0 && !s.bests.hard && s.notes === 5, s);
  await p.run('festival.finish()'); await p.run('festival.change({fifthLane:false})'); await p.near('fur-elise', 'normal', 6); check('off again: four lanes', (await p.run('festival.lanes')) === 4 && (await p.run('Math.max(...festival.judge.notes.map(n=>n.lane))')) <= 3);
  await done(p, 'five'); });
