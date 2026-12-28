// dress.cjs: the dressing room. Mix clothes, paint, turn him around, keep a look, and find it all again after a reload
const { open, check, done, main, sleep } = require('./lib.cjs');
main('dress', async () => {
  const p = await open({ limit: 80, w: 1280, h: 720 });
  await p.run("localStorage.clear();localStorage.setItem('smidge-festival-coins',JSON.stringify({earned:2000,bought:{cow:350,cap:180,nose:70,cape:450},daily:{day:'',streak:0,best:0}}))");
  const again = async () => { await p.send('Page.reload'); await sleep(1200); await p.until("Boolean(window.festival&&document.querySelector('.menu'))"); if ((await p.scr()) === 'title') await p.tap('Enter'); await sleep(400); };
  const click = async (find) => { const r = await p.run(`(()=>{const b=${find};if(!b)return null;b.scrollIntoView({block:'center'});const q=b.getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2]})()`); if (!r) return check('there is a ' + find, false); for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); await sleep(250); };
  const button = (text) => `[...document.querySelectorAll('.menu button')].find((b)=>b.textContent.trim().startsWith('${text}'))`, item = (id) => `document.querySelector('[data-item="${id}"]')`;
  const outfit = () => p.run('festival.settings.outfit'), is = async (name, want) => { const o = await outfit(); check(name, Object.keys(want).every((k) => (o[k] ?? '') === want[k]), o); };
  await again(); await click("[...document.querySelectorAll('.menu button')].find((b)=>/customize/i.test(b.outerHTML))"); check('Customize opens the dressing room', (await p.scr()) === 'dress', await p.scr());
  await click(item('cow')); await click(`document.querySelector('[aria-label="Teal"]')`); await is('a painted cow', { color: 'cow', paint: '#45c4c0' });
  await click(button('Hat')); check('only your own hats', (await p.run("[...document.querySelectorAll('[data-item]')].map(x=>x.dataset.item).join()")) === 'wizard,cap'); await click(item('cap')); await click(button('Face')); await click(item('nose')); await click(button('Body')); await click(item('cape')); await sleep(500);
  await is('everything mixed', { color: 'cow', hat: 'cap', face: 'nose', body: 'cape', paint: '#45c4c0' }); check('the cape shows his back', await p.run('festival.stage.turnAround'));
  await click(button('My looks')); check('facing you again', !(await p.run('festival.stage.turnAround'))); await click(button('Empty')); check('look kept', (await p.run('festival.settings.looks.length')) === 1);
  const turn = async (type, x) => p.send('Input.dispatchMouseEvent', { type, x, y: 400, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }); await turn('mousePressed', 900); await turn('mouseMoved', 1000); await turn('mouseReleased', 1000); const twist = await p.run('festival.stage.twist'); check('dragging turns him', Math.abs(twist - 1.2) < 0.05, twist);
  await turn('mouseMoved', 1100); check('and stops when you let go', (await p.run('festival.stage.twist')) === twist);
  const owned = new Set(['clay', 'cow', 'wizard', 'cap', 'nose', 'cape', '']); let good = true, last = JSON.stringify(await outfit()), same = 0; for (let i = 0; i < 12; i++) { await p.run(`${button('Surprise me')}.click()`); await sleep(60); const o = await outfit(), now = JSON.stringify(o); if (now === last) same++; last = now; for (const k of ['color', 'hat', 'face', 'body']) if (!owned.has(o[k])) good = false; } check('surprises are your own clothes, and always different', good && !same, same);
  await click(button('Look 1')); await is('the kept look is back', { color: 'cow', hat: 'cap', face: 'nose', body: 'cape', paint: '#45c4c0' });
  await click(button('Road')); check('the road tab', (await p.scr()) === 'customize'); await click(button('Hat')); check('and back to the hats', (await p.scr()) === 'dress' && (await p.run("document.querySelector('.tab[aria-pressed=true]').textContent")) === 'Hat'); await click(button('No hat')); await is('hat off', { hat: '' });
  await p.tap('Escape'); await sleep(800); check('Esc goes to the main menu, and he turns back', (await p.scr()) === 'main' && (await p.run('festival.stage.twist')) === 0, await p.run('festival.stage.twist'));
  await again(); await is('all there after a reload', { color: 'cow', hat: '', face: 'nose', body: 'cape', paint: '#45c4c0' }); check('look too', (await p.run('festival.settings.looks[0].hat')) === 'cap');
  // Something you don't own can't be put on, also not from a changed save
  await p.run("festival.dressUp({hat:'tophat'})"); await is('not yours, not worn', { hat: '' });
  await p.run("festival.go('shop')"); await sleep(400); await click(button('My closet')); check('the shop leads to the closet', (await p.scr()) === 'dress');
  // Something you don't own: he only tries it on, and nothing is saved
  await click(button('Hat')); const other = (id) => `document.querySelector('[data-other="${id}"]')`; check('hats you don\'t have are shown apart', await p.run("document.querySelectorAll('[data-other]').length") === 11);
  await p.run(`${other('bunny')}.focus()`); await sleep(200); check('he tries it on', await p.run("Boolean(document.querySelector('.is-tried'))&&/trying it on/.test(document.querySelector('.shop-note').innerText)")); await is('trying is not wearing', { hat: '' });
  await p.run(`${item('wizard')}.focus()`); await sleep(150); check('and gives it back', !(await p.run("Boolean(document.querySelector('.is-tried'))")));
  await done(p, 'dress');
});
