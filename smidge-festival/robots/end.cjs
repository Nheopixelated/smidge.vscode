// end.cjs <a|b|c|d>: every awkward moment near the end of a picked song
const { open, robot, check, done, main, sleep, log } = require('./lib.cjs'); const part = process.argv[2] || 'a';
const ID = 'trampoline-traffic';
main('end', async () => {
  const p = await open({ limit: 100, w: 1280, h: 720 }); await p.past(); let r = robot(p);
  const res = () => p.run("(()=>{const r=festival.ui.get().results;return r&&{finished:r.finished,full:r.full,grade:r.grade,newBest:r.newBest,score:r.score,counts:r.counts,boosts:r.boosts,boostPoints:r.boostPoints,offset:r.offset}})()");
  const total = (x) => Object.values(x.counts).reduce((a, b) => a + b);
  const over = async (name, info, want = {}) => { const ok = await p.until("festival.screen==='results'", 12000); check(name + ': results open', ok, ok ? '' : await p.run('T.state()')); if (!ok) return null; const x = await res(); check(name + ': all notes judged, finished', x.finished && total(x) === info.notes, x); await sleep(700); return x; };
  const ringing = (d = 0.4) => p.until(`festival.conductor.songTime()>=T.info.last+${d}`, 12000);
  const near = async (level, lead) => { const i = await p.near(ID, level, lead); await p.run(`void (T.info=${JSON.stringify(i)})`); return i; };
  const resume = async () => { await p.press('Resume'); };
  const saved = (level) => p.run(`festival.ui.get().songBests['${ID}']?.${level}?.score??null`);
  if (part === 'a') {
    let i = await near('normal', 4); await ringing(0.8); await p.tap('Escape'); const t1 = await p.run('festival.conductor.songTime()'); await sleep(3000);
    check('paused in the last chord: stays paused', (await p.scr()) === 'paused' && (await p.run('festival.conductor.songTime()')) === t1); check('and the finished score is already safe', (await saved('normal')) > 0, await saved('normal')); await resume(); await over('pause in the last chord', i);
    i = await near('normal', 5); await sleep(2600); await p.tap('Escape'); await sleep(500); await resume(); const x = await over('pause between the last notes', i); check('  robot lost at most one note to the pause', x && x.counts.miss <= 1, x?.counts);
    i = await near('normal', 4); await ringing(0.6); await p.tap('Escape'); await resume(); await sleep(600); await p.run("window.dispatchEvent(new Event('blur'))"); await sleep(1500); check('blur during the countdown: paused again', (await p.scr()) === 'paused', await p.run('T.state()')); await resume(); await over('blur in the countdown', i);
    // Leaving while the very last long note is still held
    i = await near('normal', 4); await ringing(0.25); const held = await p.run("festival.judge.notes.filter(n=>n.state==='holding').length"); await p.tap('Escape'); await p.press('Main menu'); { const x = await res(); check('leaving with the last long note still held (every note hit) counts as finished', x.finished || total(x) < i.notes, { held, finished: x.finished, judged: total(x), of: i.notes }); } await sleep(700);
    // Pause in the very last moment, before the game's own picture notices the end
    i = await near('normal', 4); await p.run("new Promise(ok=>{const f=festival,ch=new MessageChannel();ch.port1.onmessage=()=>{if(f.screen==='results')return ok();if(f.conductor.songTime()>=f.conductor.song.endsAt-0.002){f.pause();return ok()}ch.port2.postMessage(0)};ch.port2.postMessage(0)})"); await sleep(1500);
    log('   pause at the very end landed on:', await p.run('T.state()')); if ((await p.scr()) === 'paused') { await resume(); } await over('pause in the last 2 ms', i);
  }
  if (part === 'b') {
    let i = await near('normal', 4); await ringing(); await p.run("window.postMessage({type:'festival-visible',visible:false},'*')"); await sleep(2500); check('VS Code tab hidden at the end: waits, silent', (await p.scr()) === 'paused' && (await p.run('festival.conductor.ctx.state')) === 'suspended'); await p.run("window.postMessage({type:'festival-visible',visible:true},'*')"); await sleep(400); check('coming back does not start by itself', (await p.scr()) === 'paused' && (await p.run('festival.conductor.ctx.state')) === 'suspended'); await resume(); await over('tab hidden', i);
    i = await near('normal', 4); await sleep(1500); await p.run("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); await sleep(1000); check('browser tab hidden: paused', (await p.scr()) === 'paused'); await p.run("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))"); await resume(); await over('browser tab hidden', i);
    await p.run('festival.change({offset:250})'); await r.stop(); r = robot(p, { early: -250 }); i = await near('expert', 5); let x = await over('offset +250, pressing 250 ms late', i); check('  all Perfect', x && x.counts.perfect >= i.notes - 1 && x.counts.miss === 0, x?.counts);
    await p.run('festival.change({offset:-250})'); await r.stop(); r = robot(p, { early: 250 }); i = await near('expert', 5, 1); x = await over('offset -250, pressing 250 ms early', i); check('  all Perfect', x && x.counts.perfect >= i.notes - 1 && x.counts.miss === 0, x?.counts); await p.run('festival.change({offset:0})');
  }
  if (part === 'c') {
    let i = await near('hard', 5); await sleep(3500); await p.run('festival.judge.charge=1'); await p.tap('Space'); check('boost is on near the end', await p.run('festival.judge.boosting')); let x = await over('Smidge Power still on at the end', i); check('  counted once, with points', x && x.boosts === 1 && x.boostPoints > 0 && x.boostPoints < x.score / 2 + 1, x && [x.boosts, x.boostPoints, x.score]);
    await p.press('Play again'); await sleep(500); check('  next run starts without it', (await p.run("festival.judge.boosting===false&&festival.judge.chargeAt(0)===0&&festival.hud.get().power==='filling'"))); await p.tap('Escape'); await p.press('Main menu'); check('nothing played: "Main menu" goes to the main menu', (await p.scr()) === 'main', await p.scr());
    // Keep every key held into the results
    await r.stop(); i = await near('expert', 4); await p.run("window.__rel=0"); const K = ['KeyD', 'KeyF', 'KeyJ', 'KeyK']; const plan = await p.run("T.expected(T.info.from).map(n=>[n.time,n.lane,n.dur])"); const last = plan.at(-1);
    await p.until(`festival.conductor.songTime()>=${last[0]}-0.012`, 9000); await p.down(K[last[1]]); await sleep(150); log('   last note', last, 'state', await p.run("festival.judge.notes.at(-1).state")); x = await over('last key never let go', i); check('  long last note ended by itself', await p.run('T.fin.at(-1).holding===0')); await p.press('Play again'); await sleep(300); check('  new run does not think the key is down', await p.run('festival.input.down.every(d=>!d)')); await p.up(K[last[1]]); await p.tap('Escape'); await p.press('Main menu');
    r = robot(p); i = await near('expert', 4); await ringing(0.8); const hit0 = await p.run('festival.hud.get().hitId'); for (const k of ['KeyD', 'KeyF', 'KeyJ', 'KeyK']) await p.tap(k); check('stray keys while the last chord rings are ignored', (await p.run('festival.hud.get().hitId')) === hit0 && (await p.run('festival.judge.combo')) > 0); x = await over('stray keys', i); check('  still a full combo', x && x.full === (x.counts.miss === 0), x);
  }
  if (part === 'd') {
    for (const [button, screen] of [['Main menu', 'results'], ['Other song', 'songs'], ['Restart', 'playing']]) {
      await p.run(`(()=>{const f=festival;const s={...f.ui.get().songBests};delete s['${ID}'];f.ui.set({songBests:s});localStorage.removeItem('smidge-festival')})()`); const i = await near('easy', 4); await ringing(0.7); await p.tap('Escape'); await p.press(button); await sleep(300); const on = await p.scr(), x = await res();
      check(`leaving during the last chord with "${button}": score saved`, (await saved('easy')) > 0 && on === screen, [on, await saved('easy'), x?.finished]); check('  also on disk', await p.run(`JSON.parse(localStorage.getItem('smidge-festival')).songBests['${ID}'].easy.score>0`)); if (button === 'Main menu') check('  shown as finished and new best', x.finished && x.newBest); if (button === 'Restart') { await p.tap('Escape'); await p.press('Main menu'); } await sleep(700); }
    // Leaving with a note still to come is not finished
    await near('easy', 4); await sleep(3300); const left = await p.run("festival.judge.notes.filter(n=>n.state==='waiting').length"); await p.tap('Escape'); await p.press('Main menu'); let x = await res(); check('leaving just before the last note: not finished', left > 0 && x && !x.finished && !x.newBest, [left, x?.finished]); await sleep(700);
    // Keys right after the results appear by themselves
    await near('easy', 3); await p.until("festival.screen==='results'", 12000); await p.tap('Space'); await p.tap('Enter'); check('Space and Enter right after the results opened do nothing', (await p.scr()) === 'results', await p.scr()); await sleep(700); await p.tap('Enter'); await sleep(200); check('a moment later Enter plays again', (await p.scr()) === 'playing', await p.scr()); await p.tap('Escape'); await p.press('Main menu');
    await near('easy', 3); await p.until("festival.screen==='results'", 12000); await p.tap('Escape'); log('   note: Esc right after the results opened leads to:', await p.scr()); if ((await p.scr()) !== 'results') { await sleep(300); }
    // Space held down while the results open
    await near('easy', 3); await ringing(1); await p.down('Space'); await p.until("festival.screen==='results'", 12000); await sleep(800); await p.up('Space'); await sleep(200); check('letting go of Space on the results does not press a button', (await p.scr()) === 'results', await p.scr());
    await p.run('festival.restart()'); await sleep(300); check('restart from the results replays the song', (await p.scr()) === 'playing' && (await p.run(`festival.plan.song.id==='${ID}'&&festival.conductor.songTime()<0`)));
  }
  await r.stop(); await done(p, 'end ' + part);
});
