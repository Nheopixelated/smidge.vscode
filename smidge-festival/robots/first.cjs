// first.cjs: in your very first song Smidge explains the game. Once you have finished one, he never does again
const { open, robot, check, done, main, sleep } = require('./lib.cjs');
main('first', async () => { const p = await open({ limit: 75, w: 1280, h: 720 }); await p.past();
  const tip = () => p.run('festival.hud.get().tip'), says = () => p.run("document.querySelector('.says')?.textContent||''");
  check('a new player starts on Easy', (await p.run('festival.settings.songLevel')) === 'easy'); check('nothing is said in the menu', !(await says()));
  await p.run("festival.playSong('can-can','hard')"); await sleep(500); let t = await tip(); check('he names the first key', t?.lesson === 'tap' && /Press D/.test(await says()), [t, await says()]);
  await sleep(6500); t = await tip(); check('and waits until you press it', t?.lesson === 'tap', t); // nobody has pressed anything
  await p.run('T.bot(5)'); const seen = new Set(); const t0 = Date.now(); while (Date.now() - t0 < 24000 && !(seen.has('double') && seen.has('power'))) { t = await tip(); if (t) seen.add(t.lesson); await sleep(100); } check('two keys at once and Smidge Power', seen.has('double') && seen.has('power'), [...seen]);
  await p.tap('Space'); await sleep(1700); check('using the power ends that tip', (await tip())?.lesson !== 'power', await tip());
  await p.near('can-can', 'easy', 3); await p.run('T.bot(5)'); await p.until("festival.screen==='results'", 12000); check('the first song is finished', (await p.scr()) === 'results');
  await p.run("festival.playSong('can-can','easy')"); await sleep(900); check('now he trusts you', !(await tip()) && !(await says()), await says());
  await p.run("festival.play('easy')"); await sleep(900); check('in Endless too', !(await tip()));
  await p.run('festival.ui.set({songBests:{},bests:{}});festival.play("easy")'); await sleep(900); check('a first run in Endless gets the lesson as well', (await tip())?.lesson === 'tap');
  await done(p, 'first'); });
