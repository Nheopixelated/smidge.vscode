// Walks through the shop with the arrow keys
const { open, sleep, main, done, check } = require('./lib.cjs');
main('arrows', async () => { const p = await open({ limit: 40, w: 1280, h: 720 }); await p.past(); await p.run("festival.go('shop')"); await sleep(400);
 const at = () => p.run("document.activeElement.dataset.item||document.activeElement.textContent"); const cards = JSON.parse(await p.run("JSON.stringify([...document.querySelectorAll('[data-item]')].map(x=>x.dataset.item))"));
 const go = async (...k) => { for (const x of k) { await p.tap(x); await sleep(60); } return at(); };
 check('starts on the first card', (await at()) === cards[0], await at());
 check('right', (await go('ArrowRight')) === cards[1]); check('down', cards.slice(2, 5).includes(await go('ArrowDown'))); check('down again', cards.slice(5).includes(await go('ArrowDown')));
 check('down to Back', (await go('ArrowDown')) === 'Back'); check('up to the tabs', /Today|closet|Everything/.test(await go('ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp')), await at());
 await done(p, 'arrows'); });
