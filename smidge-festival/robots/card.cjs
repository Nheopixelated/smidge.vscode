// The stamp card, and racing your best score
const { open, sleep, main, done, check } = require('./lib.cjs');
main('card', async () => { const p = await open({ limit: 70, w: 480, h: 640 }); await p.past(); const hud = (what) => p.run(`festival.hud.get().${what}`);
 await p.run("festival.ui.set({songBests:{'can-can':{hard:{score:900,accuracy:.96,combo:9,full:true}}}});festival.change({lastSong:'can-can',songLevel:'hard'});festival.go('card')"); await sleep(500);
 check('one stamp, and it is gold', (await p.run("document.querySelectorAll('.stamp.has.gold').length+'/'+document.querySelectorAll('.stamp.has').length")) === '1/1');
 check('opens at the last song, in view', await p.run("(()=>{const e=document.activeElement.getBoundingClientRect(),b=document.querySelector('.stamps').getBoundingClientRect();return /^Can-Can/.test(document.activeElement.getAttribute('aria-label'))&&e.top>=b.top-6&&e.bottom<=b.bottom+6})()"));
 await p.press('Easy'); await sleep(150); check('the card for Easy is empty', (await p.run("document.querySelectorAll('.stamp.has').length")) === 0); check('looking changes no setting', (await p.run('festival.settings.songLevel')) === 'hard');
 await p.press('Hard'); await sleep(150); await p.run("document.querySelector('.stamp[aria-label^=\"Can-Can\"]').focus()"); await p.tap('ArrowLeft'); const name = await p.run("document.activeElement.getAttribute('aria-label')"); await p.tap('Enter'); await sleep(500);
 check('Enter opens the song in the list', (await p.scr()) === 'songs' && name.startsWith('Für Elise') && (await p.run('festival.settings.lastSong')) === 'fur-elise', name);
 await p.run("festival.go('card')"); await sleep(300); await p.tap('Escape'); await sleep(300); check('Esc goes back to Play', (await p.scr()) === 'mode');
 // Behind, then past the old best
 await p.run("festival.ui.set({songBests:{'can-can':{hard:{score:2500,accuracy:.9,combo:9,full:false}}}});festival.playSong('can-can','hard')"); await sleep(300); check('the race starts at 0', (await hud('race')) === 0 && (await hud('best')) === 2500);
 await p.run('T.bot(0)'); await p.until('festival.hud.get().beaten', 20000); const now = await p.run('(()=>{const h=festival.hud.get();return [h.race,h.score]})()'); /* both at once: a note may land in between */ check('past the best: the real lead', now[0] === now[1] - 2500, now); check('a ribbon says so', /NEW BEST/.test(await hud('banner')));
 await p.run("festival.ui.set({songBests:{}});festival.restart()"); await sleep(300); check('no race without a best', (await hud('best')) === 0 && !(await p.run("!!document.querySelector('.hud-race')")));
 await p.run("festival.ui.set({bests:{hard:{score:700,accuracy:.9,combo:9}}});festival.play('hard')"); await sleep(300); check('Endless counts down', (await hud('race')) === -700); await done(p, 'card'); });
