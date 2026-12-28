// Hammering all keys with real key events on the daily song, then a clean robot
const { open, sleep, main, done, check, K } = require('./lib.cjs');
main('mash', async () => { const p = await open({ limit: 75, w: 1366, h: 768 }); await p.past(); await p.run("festival.go('mode')"); await sleep(300); await p.press('Daily song'); const daily = await p.run('festival.settings.lastSong');
  await p.near(daily, 'easy', 25); const t0 = Date.now(); while (Date.now() - t0 < 45000 && (await p.scr()) !== 'results') { for (const k of K) { await p.down(k); await p.up(k); } await sleep(70); }
  await sleep(1000); let r = await p.run('festival.ui.get().results'); const w = await p.run('festival.ui.get().purse');
  check('hammering: grade D, no full combo, no daily, few coins', r.grade === 'D' && !r.full && r.dailyMissed && !w.daily.streak && w.earned < 10, { acc: r.accuracy, strays: r.strays, combo: r.combo, coins: w.earned });
  check('the page says why', /40% accuracy/.test(await p.run('document.body.innerText')) && /Extra presses/.test(await p.run('document.body.innerText')));
  await p.near(daily, 'easy', 6); await p.run('T.bot(0)'); await p.until("festival.screen==='results'", 20000); r = await p.run('festival.ui.get().results');
  check('playing properly: S, full combo, daily done', r.grade === 'S' && r.full && !r.dailyMissed && r.strays === 0 && r.pay.parts.some((x) => x[0] === 'Daily song'), r.pay);
  await done(p, 'mash'); });
