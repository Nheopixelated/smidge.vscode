// savefile.cjs: saves the game to a file, empties the storage and loads the file again, with the real buttons
const fs = require('fs'); const os = require('os'); const path = require('path');
const { open, check, done, main, sleep, SONGS } = require('./lib.cjs'); const A = SONGS[0].id;
const PICTURES = process.env.PICTURES || ''; // a folder: also takes pictures of the page
main('savefile', async () => {
  const w = +process.env.W || 1000, h = +process.env.H || 700, p = await open({ limit: 95, w, h });
  const click = (text) => p.run(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)}&&!b.disabled);b?.click();return Boolean(b)})()`);
  const news = () => p.run("document.querySelector('.file-news')?.textContent??null");
  const fill = async (coins, inner) => { await p.run(`localStorage.clear();${inner};localStorage.setItem('smidge-festival-coins',JSON.stringify({earned:${coins},bought:{},daily:{day:'',streak:0,best:0}}))`); await p.send('Page.reload'); await sleep(700); await p.until("Boolean(window.festival&&document.querySelector('.menu'))", 8000); await sleep(200); await p.run("festival.go('main')"); await p.run("festival.go('settings','main')"); await sleep(300); await click('Save file'); await sleep(200); };
  await fill(4321, `localStorage.setItem('smidge-festival',JSON.stringify({settings:{noteSpeed:8},bests:{},songBests:{'${A}':{hard:{score:777,accuracy:0.9,combo:50,full:true}}}}))`);
  check('the page shows what you have', (await p.run("document.querySelector('.holds')?.innerText??''")).includes('Smidgets')); if (PICTURES) await p.shot(path.join(PICTURES, `file-${w}.png`));
  // Catches the download and the window that asks for a file
  const catcher = "(()=>{HTMLAnchorElement.prototype.click=function(){window.T_name=this.download;fetch(this.href).then(r=>r.text()).then(t=>{window.T_file=t})};HTMLInputElement.prototype.click=function(){const d=new DataTransfer();d.items.add(new File([window.T_file],'x.json'));this.files=d.files;this.dispatchEvent(new Event('change'))}})()";
  await p.run(catcher); check('Save my game can be pressed', await click('Save my game')); await p.until('Boolean(window.T_file)', 3000);
  const file = await p.run('window.T_file'), name = await p.run('window.T_name'); check('it makes a file with the date in its name', /^smidge-festival-save-\d{4}-\d\d-\d\d\.json$/.test(name), name); check('and says so', (await news())?.startsWith('Saved!'), await news());
  await fill(10, "''"); await p.run(catcher); await p.run(`window.T_file='something else'`); await click('Choose a file'); await sleep(300); check('another file is refused', (await news())?.startsWith('This is not'), await news()); check('and changes nothing', (await p.run('festival.ui.get().purse.earned')) === 10);
  await p.run(`window.T_file=${JSON.stringify(file)}`); await click('Choose a file'); await sleep(300); check('loading says it worked', (await news())?.startsWith('Loaded!'), await news()); if (PICTURES) await p.shot(path.join(PICTURES, `file-loaded-${w}.png`));
  const state = "(()=>{const u=festival.ui.get();return [u.purse.earned,u.settings.noteSpeed,u.songBests['" + A + "']?.hard?.score].join()})()"; check('scores, Smidgets and settings are back', (await p.run(state)) === '4321,8,777', await p.run(state));
  await p.run("festival.till.save({coins:5})"); await p.send('Page.reload'); await sleep(700); await p.until("Boolean(window.festival&&document.querySelector('.menu'))", 8000); check('and still there after a reload, with what was earned since', (await p.run(state)) === '4326,8,777', await p.run(state));
  await p.run("festival.go('settings','paused')"); await sleep(200); check('not offered in a paused song', !(await click('Save file')));
  await done(p, 'savefile');
});
