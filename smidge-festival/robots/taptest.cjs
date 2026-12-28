// taptest.cjs: presses 70 ms after every tick of the tap test, uses the answer, and checks it is about right
const { open, check, done, main, sleep, robot } = require('./lib.cjs'); const path = require('path'); const PICTURES = process.env.PICTURES || '';
main('taptest', async () => {
  const w = +process.env.W || 1000, h = +process.env.H || 700, p = await open({ limit: 90, w, h }); await p.past();
  // Remembers when the ticks are heard, on the computer's own clock
  await p.run("(()=>{window.TK=[];const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(at){if(this.context!==festival.conductor.ctx)TK.push([this.context,at]);return o.call(this,at)}})()");
  const click = (text) => p.run(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(${JSON.stringify(text)}));b?.click();return Boolean(b)})()`);
  await p.run("festival.go('settings','main')"); await sleep(300); check('the test can be started', await click('Start the test')); await sleep(200);
  check('the music rests', await p.run('festival.conductor.paused'));
  await p.run("(()=>{const hit=(i)=>{if(i>=TK.length)return;const go=()=>{const [c,at]=TK[i];const heard=c.currentTime-(c.outputLatency||c.baseLatency||0);if(heard>=at+0.07){window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true,cancelable:true}));hit(i+1)}else setTimeout(go,2)};go()};hit(0)})()");
  await sleep(6000); if (PICTURES) await p.shot(path.join(PICTURES, `tap-${w}.jpg`)); await p.until("document.querySelector('.tap-answer')?.textContent", 12000); await sleep(1200); if (PICTURES) await p.shot(path.join(PICTURES, `tap-end-${w}.jpg`));
  const say = await p.run("document.querySelector('.tap-answer').textContent"); check('it says late', /ms late/.test(say), say); check('the button to use it has the focus', (await p.run('document.activeElement.textContent')).startsWith('Use'), await p.run('document.activeElement.textContent'));
  await p.tap('Enter'); await sleep(300); const ms = await p.run('festival.settings.offset'); check('the offset is about 70 ms', ms > 45 && ms < 110, ms + ' ms'); check('and the music is back', await p.until('!festival.conductor.paused', 2000));
  await click('Start the test'); await sleep(500); await p.tap('Escape'); await sleep(300); check('Esc stops the test, not the settings', (await p.scr()) === 'settings' && !(await p.run("Boolean(document.querySelector('.tap-test'))"))); check('with the offset as it was', (await p.run('festival.settings.offset')) === ms); check('and the music plays on', await p.until('!festival.conductor.paused', 2000));
  await done(p, 'taptest');
});
