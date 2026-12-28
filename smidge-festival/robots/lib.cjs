// Shared by all robots. They play the built game in media/festival, or the page in GAME_URL.
const E = require('./browser.cjs'); const fs = require('fs'); const path = require('path'); const { sleep, log } = E;
const GAME = (process.env.GAME_URL || E.GAME).split('?')[0] + '?debug';
const K = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
// The song list comes from the source, so it matches a fresh build
const SONGS = [...fs.readFileSync(path.join(__dirname, '../src/music/songs.ts'), 'utf8').matchAll(/song\('([^']+)',\s*'([^']+)',\s*'([^']+)',\s*(\d+),\s*(\d+)\)/g)].map((m) => ({ id: m[1], title: m[2], style: m[3], bpm: +m[4], seed: +m[5] }));
// FAMOUS: old tunes and recordings
const famous = path.join(__dirname, '../src/music/famous.ts'); if (fs.existsSync(famous)) for (const m of fs.readFileSync(famous, 'utf8').matchAll(/\{ id: '([^']+)',[^\n]*?kind: '([^']+)'[^\n]*?bpm: (\d+), seed: (\d+)/g)) SONGS.push({ id: m[1], kind: m[2], bpm: +m[3], seed: +m[4] });
// only songs this build has (the source may be newer than the build)
if (GAME.startsWith('file:')) { const page = new URL(GAME.split('?')[0]), beside = new URL('festival.js', page), js = fs.readFileSync(fs.existsSync(beside) ? beside : page, 'utf8'); /* the file for friends has everything in one */ for (let i = SONGS.length; i--;) if (!js.includes(SONGS[i].id)) SONGS.splice(i, 1); }
let bugs = 0;
const check = (name, ok, more = '') => { if (!ok) bugs++; log(ok ? 'ok  ' : 'BUG ', name, more); return ok; };
const INSTALL = `(()=>{ if(window.T)return; const f=festival; const T=window.T={fin:[],jid:0,rec:[],seed:()=>f.last?f.last[1]:f.seed};
 // Every note this run should have, written again from scratch with the game's own writers
 T.source=()=>f.plan.song?.kind==='classic'||f.plan.song?.kind==='recording'?f.conductor.song:new f.conductor.song.constructor(T.seed(),f.plan);
 T.expected=(from=0,songs=1)=>{const C=f.chart.constructor;const s=T.source(),c=new C(f.difficulty,T.seed()),out=[];for(let i=0;;i++){const x=s.section(i);if(f.plan.song?x.start>=s.endsAt-1e-6:x.song>=songs)break;for(const n of c.write(x))if(n.time>=from)out.push({...n,song:x.song,kind:x.kind})}return out};
 T.border=(k)=>{const S=f.conductor.song.constructor,s=new S(T.seed(),f.plan);for(let i=0;;i++)if(s.section(i).song>k)return s.section(i).start};
 T.lead=(k)=>0;
 T.begin=(from,lead=1)=>f.begin(f.difficulty,T.seed(),lead,f.plan,from);
 // Presses inside the page with exact press times, so a busy computer doesn't change the result. early in ms, skip(note)
 T.bot=(early=0,skip=()=>false)=>{clearInterval(T.botId);const e=early/1000,no=new WeakSet();T.botId=setInterval(()=>{const c=f.conductor;if(!f.live||f.screen!=='playing'||c.ctx.state!=='running'||c.paused)return;const t=c.songTime(),now=performance.now();for(const n of [...f.judge.notes]){if(n.time-e>t)break;if(n.state!=='waiting'||no.has(n))continue;if(skip(n)){no.add(n);continue}f.press(n.lane,now-(t-(n.time-e))*1000)}},4)};
 // Which songs can be heard: every run gets its own volume node
 {const b=f.conductor?.band;T.heard=[];const hook=(b)=>{T.heard.push({g:b.song,dead:false});const o=b.newSong.bind(b);const mark=()=>{const x={g:b.song,dead:false},d=b.song.disconnect.bind(b.song);b.song.disconnect=(...a)=>{x.dead=true;return d(...a)};T.heard.push(x)};b.newSong=(...a)=>{o(...a);mark()}};T.hook=()=>{if(!T.hooked&&f.conductor){T.hooked=1;hook(f.conductor.band);const x=T.heard[0],d=x.g.disconnect.bind(x.g);x.g.disconnect=(...a)=>{x.dead=true;return d(...a)}}};T.hook()}
 T.sounding=()=>{T.heard=T.heard.filter(x=>!x.dead);return T.heard.filter(x=>x.g.gain.value>0.02).length};
 T.watch=()=>{const j=f.judge;if(j.__w)return;j.__w=1;T.rec=[];const old=j.emit;j.emit=(e)=>{T.rec.push({type:e.type,id:e.note?e.note.id:null,time:e.note?e.note.time:null,full:e.full,judgment:e.judgment});old(e)}};
 const fin=f.finish.bind(f);f.finish=function(...a){const j=f.judge,c=f.conductor;T.fin.push({arg:a[0],t:c.songTime(),endsAt:c.song.endsAt,judged:j.judged,waiting:j.notes.filter(n=>n.state==='waiting').length,holding:j.notes.filter(n=>n.state==='holding').length,boosting:j.boosting,live:f.live,wall:performance.now()});return fin(...a)};
 T.state=()=>{const c=f.conductor,j=f.judge;return {s:f.screen,live:f.live,paused:c&&c.paused,ctx:c&&c.ctx.state,t:c&&+c.songTime().toFixed(2),song:f.plan.song?.id??null,judged:j.judged}};
 })()`;
const open = async (opt = {}) => {
  const p = await E.open(GAME, opt);
  const has = await p.run('Boolean(window.festival&&festival.playSong)');
  if (!has) { log('THIS BUILD HAS NO SONG SELECT (festival.playSong missing):', GAME); await p.close(); process.exit(3); }
  await p.run(INSTALL);
  p.scr = () => p.run('festival.screen');
  p.until = async (cond, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.run(cond)) return true; await sleep(60); } return false; };
  p.past = async () => { await p.tap('Enter'); await p.until("festival.screen!=='title'&&festival.conductor?.ctx.state==='running'", 6000); await p.run('T.hook()'); };
  // Starts a picked song `lead` seconds before its last note, the way playSong does, then jumps
  p.near = async (id, level, lead = 4, quiet = 1) => p.run(`(()=>{const f=festival;f.playSong('${id}','${level}');const all=T.expected();const last=all.reduce((m,n)=>Math.max(m,n.time),0);const from=last-${lead};T.begin(from,${quiet});T.watch();const c=f.conductor;return {from,last,lastEnd:Math.max(...all.map(n=>n.time+n.dur)),endsAt:c.song.endsAt,notes:all.filter(n=>n.time>=from).length}})()`);
  return p;
};
// Real key presses at each note. Survives pauses, restarts and new runs. early: ms before the note (negative = late)
const robot = (p, { keys = K, skip = () => false, early = 0 } = {}) => {
  if (process.env.ROBOT !== 'keys') { p.run(`T.bot(${early})`); return { stop: () => p.run('clearInterval(T.botId)') }; } // ROBOT=keys sends real key presses instead
  let on = true; const planned = new Set(); const wall = () => performance.timeOrigin + performance.now();
  const at = (when, f) => { const go = () => { const left = when - wall(); if (left > 18) setTimeout(go, left - 15); else if (left > 0) setImmediate(go); else f(); }; go(); };
  const loop = (async () => { while (on) {
    const d = await p.run(`(()=>{const f=festival,c=f.conductor;if(!f.live||f.screen!=='playing'||c.ctx.state!=='running')return null;const t=c.songTime(),j=f.judge;j.__id??=++T.jid;return {base:performance.timeOrigin+performance.now()-t*1000,run:j.__id+'/'+c.turn,notes:j.notes.filter(n=>n.state==='waiting'&&n.time<t+0.9&&n.time>t+0.03+${Math.max(0, early) / 1000}).map(n=>[n.id,n.time,n.lane,n.dur])}})()`).catch(() => null);
    if (d) for (const [id, time, lane, dur] of d.notes) { const k = d.run + ':' + id; if (planned.has(k)) continue; planned.add(k); if (skip(id, time)) continue;
      at(d.base + time * 1000 - early, () => on && p.down(keys[lane])); at(d.base + (time + Math.max(dur + 0.02, 0.045)) * 1000 - early, () => p.up(keys[lane])); }
    await sleep(200); } })();
  return { planned, stop: async () => { on = false; await loop; for (const k of keys) await p.up(k); } };
};
const done = async (p, name) => { check('no page errors', !p.errors.length, p.errors.slice(0, 4)); log(`== ${name}: ${bugs} problem(s)`); await p.close(); process.exit(bugs ? 1 : 0); };
const main = (name, f) => f().catch((e) => { log(name, 'SCRIPT FAILED', e.stack); process.exit(2); });
const FPS = `(()=>{window.__f=[];let l=performance.now();const go=()=>{const n=performance.now();__f.push(n-l);l=n;requestAnimationFrame(go)};requestAnimationFrame(go)})()`;
module.exports = { ...E, GAME, K, SONGS, open, robot, check, done, main, FPS };
