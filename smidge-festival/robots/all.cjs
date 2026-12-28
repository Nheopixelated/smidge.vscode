// node robots/all.cjs [name...]   Runs the robots, two at a time (one at a time with ONE=1, for when somebody uses the computer), and ends with a short list. The speed test and the tap test measure time, so they run first and alone.
const { spawn } = require('child_process'); const path = require('path');
const ALL = [['speed', '15'], ['taptest'], ['random', String(Date.now() % 1000)], ['random', '7'], ['five'], ['saves'], ['savefile'], ['endless', 'recap'], ['endless', 'climb'], ['preview', 'game'], ['preview', 'menu'], ['end', 'a'], ['end', 'b'], ['card'], ['dress'], ['again'], ['first'], ['loading'], ['mash'], ['stray'], ['arrows']];
const wanted = process.argv.slice(2), list = ALL.filter(([name]) => !wanted.length || wanted.includes(name)); const bad = [];
const run = ([name, ...args]) => new Promise((next) => {
  let text = ''; const child = spawn(process.execPath, [path.join(__dirname, name + '.cjs'), ...args]); child.stdout.on('data', (d) => (text += d)); child.stderr.on('data', (d) => (text += d));
  child.on('close', (code) => { const title = [name, ...args].join(' '); console.log(code ? 'BAD ' : 'ok  ', title, code && !text.includes('==') ? `(stopped before its end, code ${code})` : ''); if (code) { bad.push(title); console.log(text.split('\n').filter((l) => l && !l.startsWith('ok')).map((l) => '     ' + l.slice(0, 400)).join('\n')); } next(); });
});
(async () => {
  if (!list.length) { console.log('No robot with that name. There are: ' + [...new Set(ALL.map(([n]) => n))].join(', ')); process.exit(1); }
  while (['speed', 'taptest'].includes(list[0]?.[0])) await run(list.shift());
  const lane = async () => { while (list.length) await run(list.shift()); }; await Promise.all(process.env.ONE ? [lane()] : [lane(), lane()]);
  console.log(bad.length ? `\n${bad.length} need a look: ${bad.join(', ')}` : '\nEverything is fine.'); process.exit(bad.length ? 1 : 0);
})();
