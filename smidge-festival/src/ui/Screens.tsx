import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { DIFFICULTIES, RULES, type Difficulty } from '../game/difficulty';
import { balance, dailyBonus, dailySong, dayOf, finishDaily, streakNow } from '../game/coins';
import type { Game, Heard, Screen } from '../game/Game';
import { gradeOf, LINES, type Grade } from '../game/grade';
import { bestId, songOf } from '../game/lanes';
import { levelOf } from '../game/levels';
import { allPerfect, hardest, partName, type Part, type Timing } from '../game/review';
import { stampCard, stamped } from '../game/stamps';
import { useStore } from '../game/store';
import { COUNT_IN, GAP, measure, TapTest, TICKS } from '../game/taptest';
import { STYLES } from '../music/song';
import { SONGS } from '../music/songs';
import { bindControl, canBind, DEFAULTS, FIFTH_PRESETS, fullScreen, HIGHWAY_PRESETS, inVsCode, keyName, laneColors, laneKeys, NOTE_PRESETS, wantFocus, type Effects, type EndlessVibe, type Moves, type PowerGlow, type SmidgeMode } from '../settings';
import { StampIcon } from './Card';
import { Coins } from './Coins';
import { calm } from '../comfort';
import { useCount } from './count';
import { coverColor, drawCover } from './covers';
import { percent } from './Hud';
import { drawMedal, MEDAL } from './medal';
import { Picture } from './Picture';
import { Lines, PixelText } from './PixelText';
import { drawScene, SCENES } from './scenes';
import { Shelf } from './shelves';

type P = { game: Game };

// color: a small mark in front of the name, for the difficulties. box: a box with a picture, large, half or small.
// most: letters in one line, for a long name in a small box
function Item({ game, label, note, onClick, first, color, box, most, children }: P & { label: string; note?: string; onClick: () => void; first?: boolean; color?: string; box?: 'large' | 'half' | 'small' | 'small focus'; most?: number; children?: ReactNode }) {
  return (
    <button className={box ? `item box ${box}` : 'item'} data-first={first || undefined}
      style={color ? { '--own': color } as CSSProperties : undefined} onClick={() => { game.click(); onClick(); }} onMouseEnter={(e) => e.currentTarget.focus({ preventScroll: true })}>
      <span className="item-name">{color && <i className="mark" style={{ background: color }} />}{most ? <><span className="unseen">{label}</span><span aria-hidden="true"><Lines text={label} most={most} /></span></> : <PixelText text={label} />}</span>
      {note && <span className="item-note">{note}</span>}
      {children}
    </button>
  );
}
export const Head = ({ title }: { title: string }) => <h1 className="head"><PixelText text={title} /></h1>;
const Logo = () => <h1 className="logo"><i className="lanterns" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</i><PixelText text="Smidge" className="logo-a" /><PixelText text="Festival" className="logo-b" /></h1>;
const Scene = ({ id }: { id: string }) => <Picture id={id} draw={drawScene} className="scene" w={SCENES[id][0]} h={SCENES[id][1]} />;
const Icon = ({ d }: { d: string }) => <svg className="icon" viewBox="0 0 11 11" aria-hidden="true" shapeRendering="crispEdges"><path d={d} fill="currentColor" /></svg>;
const KNOBS = 'M0 2h11v1h-11zM2 0h3v5h-3zM0 8h11v1h-11zM6 6h3v5h-3z', ASK = 'M2 0h7v1h1v4h-1v1h-2v2h-3v-3h1v-1h2v-2h-3v1h-3v-2h1zM4 9h3v2h-3z', LOVE = 'M1 1h3v1h1v1h1v-1h1v-1h3v1h1v4h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-4h1z';

// Inside VS Code: more room for the game, and the way back in the same place
const GROW = 'M0 0h4v2h-2v2h-2zM7 0h4v4h-2v-2h-2zM0 7h2v2h2v2h-4zM9 7h2v4h-4v-2h2z', SHRINK = 'M2 0h2v4h-4v-2h2zM7 0h2v2h2v2h-4zM0 7h4v4h-2v-2h-2zM7 7h4v2h-2v2h-2z';
const focusName = (on: boolean) => (on ? 'Leave Focus Mode' : 'Focus Mode');
function FocusItem({ game }: P) {
  const { focused } = useStore(game.ui);
  return inVsCode && <Item game={game} box="small focus" most={10} label={focusName(focused)} onClick={() => wantFocus(!focused)}><Icon d={focused ? SHRINK : GROW} /></Item>;
}

export const Title = ({ game }: P) => {
  useEffect(() => {
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || /^F\d/.test(e.key))) return;
      e.preventDefault();
      game.go('main');
    };
    window.addEventListener('keydown', go);
    window.addEventListener('pointerup', go);
    return () => { window.removeEventListener('keydown', go); window.removeEventListener('pointerup', go); };
  }, [game]);
  return <div className="title"><Logo /><p className="press">Press any key or click</p></div>;
};

export const Main = ({ game }: P) => (
  <div className="sheet front">
    <Logo />
    <nav className={inVsCode ? 'boxes four' : 'boxes'} data-grid>
      <Item game={game} box="large" first label="Play" note={`${SONGS.length} songs and Endless`} onClick={() => game.go('mode')}><Scene id="play" /></Item>
      <Item game={game} box="half" label="Shop" onClick={() => game.go('shop')}><Scene id="shop" /><Coins n={balance(useStore(game.ui).purse)} /></Item>
      <Item game={game} box="half" label="Customize" onClick={() => game.go('dress')}><Scene id="customize" /></Item>
      <Item game={game} box="small" label="Settings" onClick={() => game.go('settings', 'main')}><Icon d={KNOBS} /></Item>
      <Item game={game} box="small" label="How to play" onClick={() => game.go('help')}><Icon d={ASK} /></Item>
      <Item game={game} box="small" label="Credits" onClick={() => game.go('credits')}><Icon d={LOVE} /></Item>
      <FocusItem game={game} />
    </nav>
  </div>
);

// Three covers for the box of Song Select: the song you had last, and others from all over the list
const fan = (last: string) => [...new Set([last, ...[12, 3, 19].map((i) => SONGS[i % SONGS.length].id)])].slice(0, 3);

// The song of the day. Opens the song list with it marked, so you can choose a difficulty
function DailyCard({ game }: P) {
  const { purse: { daily } } = useStore(game.ui);
  const day = dayOf(), song = dailySong(day), streak = streakNow(daily, day);
  const done = daily.day === day;
  const days = `${streak} day${streak === 1 ? '' : 's'}`;
  return (
    <Item game={game} box="large" label="Daily song" note={done ? `Done for today! Your streak is ${days}. A new song comes tomorrow` : `Today: ${song.title}`} onClick={() => { game.change({ lastSong: song.id }); game.go('songs'); }}>
      <span className="scene daily-scene" style={{ '--song': coverColor(song.id) } as CSSProperties}><Picture id={song.id} draw={drawCover} className="cover" /></span>
      {!done && <span className="card-more"><Coins plus n={dailyBonus(finishDaily(daily, day).streak)} />{streak > 0 && <b> · {days}</b>}</span>}
    </Item>
  );
}

export const ModeScreen = ({ game }: P) => {
  const { songBests, settings: { songLevel, fifthLane, lastSong } } = useStore(game.ui), { done, all } = stamped(stampCard(songBests, songLevel, fifthLane));
  return (
  <div className="sheet front">
    <Head title="Play" />
    <nav className="boxes" data-grid>
      <Item game={game} box="large" first label="Song Select" note="Play one to the end" onClick={() => game.go('songs')}>
        <span className="scene fan">{fan(lastSong || SONGS[0].id).map((id) => <Picture key={id} id={id} draw={drawCover} className="cover" />)}</span></Item>
      <DailyCard game={game} />
      <Item game={game} box="large" label="Endless" note="Songs that never stop" onClick={() => game.go('play')}><Scene id="endless" /></Item>
    </nav>
    <div className="foot"><Back game={game} /><button className="small-button" onClick={() => { game.click(); game.go('card'); }}><StampIcon />Stamp card: {done} of {all}</button></div>
  </div>
  );
};

const VIBES: Record<EndlessVibe, [string, string]> = { groovy: ['Groovy', 'Made for dancing, up to 135 BPM'], mixed: ['Mixed', 'Songs of every speed'], wild: ['Wild', 'Only the fastest, 160 BPM and up'] };

// Endless
export const Play = ({ game }: P) => {
  const { bests: usual, songBests, settings: { vibe, climb, fifthLane } } = useStore(game.ui);
  const bests = fifthLane ? songBests[bestId(null, 5)] ?? {} : usual;
  const [at, setAt] = useState<Difficulty>('easy'), best = bests[at]; // the box you are at
  return (
    <div className="sheet front endless">
      <header><Scene id="endless" /><Head title="Endless" /><p>Songs that never stop</p></header>
      <div className="options">
        <div className="option"><div className="row-label"><span>Vibe</span><small>{VIBES[vibe][1]}</small></div>
          <div className="choice" role="group" aria-label="Vibe">{(Object.keys(VIBES) as EndlessVibe[]).map((id) => (
            <button key={id} aria-pressed={vibe === id} onClick={() => { game.click(); game.change({ vibe: id }); }}>{VIBES[id][0]}</button>))}</div></div>
        <div className="option"><div className="row-label"><span id="climb">Speed climb</span><small>Every song is faster than the last, up to 200 BPM</small></div>
          <button className="switch" role="switch" aria-checked={climb} aria-labelledby="climb" onClick={() => { game.click(!climb); game.change({ climb: !climb }); }}><i />{climb ? 'On' : 'Off'}</button></div>
      </div>
      <nav className="boxes" data-grid>
        {DIFFICULTIES.map((d, i) => (
          <span key={d} onFocus={() => setAt(d)}><Item game={game} box="half" first={i === 0} label={RULES[d].name} color={RULES[d].color} onClick={() => game.play(d)}><Scene id={d} /></Item></span>
        ))}
      </nav>
      <div className="foot"><Back game={game} to="mode" /><p className="about">{RULES[at].blurb}<br />{best ? <b>Best {fifthLane ? 'with 5 lanes ' : ''}{best.score.toLocaleString('en-US')} · {percent(best.accuracy)}</b> : 'No score yet'}</p></div>
    </div>
  );
};

export const Back = ({ game, to = 'main', first }: P & { to?: Screen | 'back'; first?: boolean }) => (
  <button className="small-button back" data-first={first || undefined} onClick={() => { game.click(false); game.go(to === 'back' ? game.ui.get().back : to); }}>Back</button>
);

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const PLAY = 'M2 0h2v1h2v1h1v1h2v1h1v3h-1v1h-2v1h-1v1h-2v1h-2z', AGAIN = 'M3 1h4v1h1v1h1v-2h1v5h-5v-1h2v-1h-1v-1h-3v1h-1v4h1v1h4v-1h2v1h-1v1h-1v1h-5v-1h-1v-1h-1v-6h1v-1h1z', TUNE = 'M4 0h6v8h-1v1h-3v-1h-1v-1h1v-1h2v-3h-3v6h-1v1h-3v-1h-1v-1h1v-1h2z', HOME = 'M5 0h1v1h1v1h1v1h1v1h1v1h1v1h-1v5h-3v-3h-3v3h-3v-5h-1v-1h1v-1h1v-1h1v-1h1v-1h1z';

export const Paused = ({ game }: P) => {
  const h = game.hud.get(), picked = h.progress !== null;
  return (
  // The torn-off half of the song's ticket, and five ways to go on
  <div className="pause" style={{ '--song': coverColor(h.song) } as CSSProperties}>
    <header>
      <Picture id={h.song} draw={drawCover} className="cover" />
      <div><Head title="Paused" /><b>{h.title}</b><p>{h.about}{h.about && ' · '}{RULES[h.difficulty].name}</p>
        {h.progress === null ? <p>{h.score.toLocaleString('en-US')} points</p> : <div className="pause-road"><i style={{ transform: `scaleX(${h.progress})` }} /><span>{clock(h.progress * h.seconds)} of {clock(h.seconds)}</span></div>}</div>
    </header>
    <nav className={picked ? 'boxes four' : 'boxes'} data-grid>
      <Item game={game} box="large" first label="Resume" onClick={() => game.resume()}><Icon d={PLAY} /></Item>
      <FocusItem game={game} />
      <Item game={game} box="small" label="Restart" onClick={() => game.restart()}><Icon d={AGAIN} /></Item>
      <Item game={game} box="small" label="Settings" onClick={() => game.go('settings', 'paused')}><Icon d={KNOBS} /></Item>
      {/* Only a picked song has progress. Leaving early never saves a score, so go straight to the list */}
      {picked && <Item game={game} box="small" label="Songs" onClick={() => { game.finish(); game.go('songs'); }}><Icon d={TUNE} /></Item>}
      <Item game={game} box="small" label="Main menu" onClick={() => game.finish()}><Icon d={HOME} /></Item>
    </nav>
  </div>
  );
};

export const ResultsScreen = ({ game }: P) => {
  const { results: r, settings, songBests } = useStore(game.ui);
  const [fixed, setFixed] = useState(false);
  // One thing after another, for less than two seconds. Any key or click shows the rest at once, and still does what it always does
  const [all, setAll] = useState(calm.matches);
  useEffect(() => {
    if (all) return;
    const show = () => setAll(true);
    const timer = window.setTimeout(show, 1900);
    window.addEventListener('keydown', show, true);
    window.addEventListener('pointerdown', show, true);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', show, true); window.removeEventListener('pointerdown', show, true); };
  }, [all]);
  const score = useCount(r?.score ?? 0, 600, { from: 0, wait: 120, now: all });
  const coins = useCount(r?.pay?.total ?? 0, 300, { from: 0, wait: 1080, now: all });
  if (!r) return null;
  const hits = r.counts.perfect + r.counts.great + r.counts.good;
  const wanted = Math.max(-250, Math.min(250, settings.offset + r.offset));
  const paid = r.pay && r.pay.total > 0 ? r.pay : null;
  const graded = !!r.song && r.finished;
  const card = r.song && r.newBest && !r.ahead ? stamped(stampCard(songBests, r.difficulty, r.lanes === 5 || settings.fifthLane)) : null; // the first time you finish this song
  return (
    <div className={`sheet results ${all ? '' : 'reveal'}`}>
      {/* The picture of the song fills the whole header. The grade hangs from it as a ribbon */}
      <header className={graded ? 'graded' : undefined}>
        {r.song ? <Picture id={r.song.id} draw={drawCover} className="backdrop" /> : <Picture id="endless" draw={drawScene} w={128} h={32} className="backdrop" />}
        {r.song && <Picture id={r.song.id} draw={drawCover} className="cover" />}
        <div className="played">
          <Head title={!r.finished ? 'Not finished' : r.song ? 'Song complete!' : 'Nice run!'} />
          {r.song && <Lines text={r.song.title} most={18} />}
          <p>{r.song ? <>{r.song.artist ?? STYLES[r.song.style].name} · {r.song.bpm} BPM · Level {levelOf(r.song.id, r.difficulty)}{r.lanes === 5 && ' · 5 lanes'}</> : <>Endless · {r.songs} {r.songs === 1 ? 'song' : 'songs'} cleared</>}</p>
        </div>
        {graded && <div className={`medal medal-${r.grade}`}><span className="unseen">Grade {r.grade}</span><Picture id={r.grade} draw={drawMedal} w={MEDAL.w} h={MEDAL.h} className="ribbon" /></div>}
      </header>
      <div className="body">
        <div className={graded ? 'final beside' : 'final'}>
          <p><span className="final-level"><i className="mark" style={{ background: RULES[r.difficulty].color }} />{RULES[r.difficulty].name}</span>
            {r.song && r.finished && r.full && <strong className="full">{allPerfect(r) ? 'All Perfect!' : 'Full combo!'}</strong>}
            {r.newBest && <strong className="new-best">{card ? `New stamp: ${card.done} of ${card.all}` : <>New best!{r.ahead > 0 && ` +${r.ahead.toLocaleString('en-US')}`}</>}</strong>}</p>
          <span className="unseen">Score {r.score.toLocaleString('en-US')}</span>
          <span className="final-number" aria-hidden="true"><PixelText text={score.toLocaleString('en-US')} /></span>
        </div>
        {!r.finished && <p>You stopped early, so this score was not saved. Play to the end to get a grade and Smidgets.</p>}
        {graded && <GradeRoad accuracy={r.accuracy} close={r.close} />}
        {r.dailyMissed && <p>Get at least 40% accuracy to finish the daily song. You can try again as often as you like.</p>}
        {(paid || r.unlocked.length > 0) && <div className="ticket">
          <div>
            {paid && <div className="pay"><span className="unseen">Earned {paid.total} Smidgets</span><strong aria-hidden="true"><Coins plus n={coins} /></strong><p>{paid.parts.map(([what, n]) => <span key={what}>{what} <b>{n}</b></span>)}</p></div>}
            {r.unlocked.length > 0 && <p><b>New for Smidge:</b> {r.unlocked.map((i) => i.name).join(', ')}!</p>}
          </div>
          <button className="stub" onClick={() => { game.click(); game.go('shop'); }}>Shop</button>
        </div>}
        <div className="breakdown">
          <div className="tally">
            <div className="shares" aria-hidden="true">{JUDGED.map((j) => <i key={j} className={`j-${j}`} style={{ flexGrow: r.counts[j] }} />)}</div>
            <dl className="counts">{JUDGED.map((j) => <div key={j} className={`j-${j}`}><dt>{j[0].toUpperCase() + j.slice(1)}</dt><dd><PixelText text={String(r.counts[j])} /></dd></div>)}</dl>
            <dl className="facts">
              {!graded && <div><dt>Accuracy</dt><dd>{percent(r.accuracy)}</dd></div>}
              <div><dt>Best combo</dt><dd>{r.combo}</dd></div>
              {!r.song && r.topBpm > 0 && <div><dt>Top speed</dt><dd>{r.topBpm} BPM</dd></div>}
              {r.strays > 0 && <div><dt>Extra presses</dt><dd>{r.strays}</dd></div>}
              {r.boosts > 0 && <div><dt>Smidge Power</dt><dd>+{r.boostPoints.toLocaleString('en-US')}</dd></div>}
            </dl>
          </div>
          {r.setlist.length > 0 && <Setlist songs={r.setlist} />}
          {r.parts.length > 1 && hits + r.counts.miss >= 25 && <Journey parts={r.parts} accuracy={r.accuracy} timing={r.timing} steady={r.strays < hits / 2} />}
        </div>
        {hits >= 25 && r.strays < hits / 2 && Math.abs(r.offset) >= 12 && (fixed ? <p className="tip">Timing fixed. The next run will feel closer to the music.</p> : (
          <p className="tip">You press about {Math.abs(r.offset)} ms {r.offset > 0 ? 'late' : 'early'} on average.{' '}
            <button className="small-button" onClick={() => { game.change({ offset: wanted }); setFixed(true); }}>Fix my timing</button></p>
        ))}
        <Shelf id="prizes" />
      </div>
      <nav className="items foot">
        <Item game={game} first label="Play again" onClick={() => (r.song ? game.restart() : game.play(r.difficulty))} />
        {r.song && <Item game={game} label="Other song" onClick={() => game.go('songs')} />}
        <Item game={game} label="Main menu" onClick={() => game.go('main')} />
      </nav>
    </div>
  );
};

const JUDGED = ['perfect', 'great', 'good', 'miss'] as const;

// The road from D to S. Every grade is equally long here, so the last steps can be seen well
const GradeRoad = ({ accuracy, close }: { accuracy: number; close: string }) => {
  const stops: [Grade, number][] = [['D', 0], ...[...LINES].reverse()];
  const at = stops.findLastIndex(([, from]) => accuracy >= from);
  const next = stops[at + 1]?.[1] ?? 1;
  const reached = ((at + Math.min(1, (accuracy - stops[at][1]) / (next - stops[at][1]))) / stops.length) * 100;
  return (
    <div className="grade-road">
      <p><span>Accuracy <b>{percent(accuracy)}</b></span>{close && <span className="close">{close}</span>}</p>
      <div className="road-bar" aria-hidden="true"><i style={{ width: `${reached}%` }} /></div>
      <div className="road-stops" aria-hidden="true">{stops.map(([g, from], i) => <span key={g} className={i === at ? 'here' : i < at ? 'passed' : undefined}><b>{g}</b>{from > 0 && ` ${from * 100}%`}</span>)}</div>
    </div>
  );
};

// The songs of an Endless run, the newest on top, like the list a band leaves on the stage
const Setlist = ({ songs }: { songs: Heard[] }) => (
  <div className="setlist"><h2>Setlist</h2><ol>{[...songs].reverse().slice(0, 40).map((s) => { const grade = gradeOf(s.accuracy); return (
    <li key={s.nr}><i>{s.nr}</i><div><b>{s.title}</b><small>{s.style} · {!s.over ? 'you stopped here' : s.clean ? 'full combo!' : `${s.bpm} BPM`}</small></div><span className={`set-${s.over ? grade : 'open'}`}><span className="unseen">{percent(s.accuracy)}</span><PixelText text={s.over ? grade : '...'} /></span></li>); })}</ol>
    {songs.length > 40 && <p>And the {songs.length - 40} songs before.</p>}</div>
);

// How each part of the song went: one bar for each part, as wide as the part is long
const Journey = ({ parts, accuracy, timing, steady }: { parts: Part[]; accuracy: number; timing: Timing; steady: boolean }) => {
  const worst = hardest(parts, accuracy);
  const off = timing.early + timing.late;
  return (
    <div className="journey">
      <div className="journey-bars" aria-hidden="true">{parts.map((p, i) => (
        <i key={i} className={p.accuracy === null ? 'quiet' : i === worst ? 'worst' : undefined} style={{ flexGrow: p.end - p.start }} title={`${partName(parts, i)}: ${p.accuracy === null ? 'no notes' : percent(p.accuracy)}`}>
          <b style={{ height: `${p.accuracy === null ? 0 : Math.max(8, (p.accuracy - 0.4) / 0.6 * 100)}%` }} /></i>))}</div>
      <p>{worst >= 0 ? <>Hardest for you: the <b>{partName(parts, worst)}</b> ({percent(parts[worst].accuracy!)}{parts[worst].missed > 0 && `, ${parts[worst].missed} missed`}).</> : 'You played every part about equally well.'}
        {steady && off >= 5 && <span className="journey-time"> Not perfect: {timing.early} early, {timing.late} late.</span>}</p>
    </div>
  );
};

export const Help = ({ game }: P) => {
  const { settings } = useStore(game.ui);
  const lanes = settings.fifthLane ? 5 : 4;
  const colors = laneColors(settings, lanes);
  return (
    <div className="sheet help">
      <Head title="How to play" />
      <div className="body">
      <div className="keys-row">{laneKeys(settings, lanes).map((k, i) => <kbd key={k} className="lane-key" style={{ ['--tint' as string]: colors[i] }}>{keyName(k)}</kbd>)}
        <span className="power-key"><kbd className="lane-key">{keyName(settings.boostKey)}</kbd>Smidge Power</span></div>
      <div className="lessons">{([
        ['tap', 'Tap', 'Press a key when its drum reaches the pad.'], ['hold', 'Hold', 'A long ribbon? Keep the key down until it ends.'], ['double', 'Double', 'Tied by a rope: press both together.'],
        ['combo', 'Combo', '10 hits in a row raise your points, up to ×4. A miss sets it back.'], ['power', 'Power', <>Five lanterns lit? Press <kbd>{keyName(settings.boostKey)}</kbd> for double points.</>], ['calm', 'No spamming', 'A press without a note breaks your combo.']
      ] as [string, string, ReactNode][]).map(([id, name, what]) => <section key={id} className="lesson"><Picture id={id} draw={drawScene} w={56} h={30} className="scene" /><h2><PixelText text={name} /></h2><p>{what}</p></section>)}</div>
      <h2 className="more"><PixelText text="Good to know" /></h2>
      <div className="tips">{([
        ['heart', 'No game over', <>You can't fail. For a fresh start, hold <kbd>R</kbd> during a song.</>],
        ['grades', 'Grades', <>Accuracy decides: <b>S</b> 95%, <b>A</b> 90%, <b>B</b> 80%, <b>C</b> 70%.</>],
        ['race', 'Your best', 'While you play, the top right shows how far ahead of it you are.'],
        ['stamps', 'Stamp card', 'Every finished song gets a stamp. A full combo makes it gold.'],
        ['levels', 'Levels', 'From 1 to 10, on Expert up to 12. Higher is busier.'],
        ['smidget', 'Smidgets', 'Finish songs to earn them. Hard songs and good grades pay more.'],
        ['hat', 'Shop', 'New things every day. What you missed comes back within a week.'],
        ['daily', 'Daily song', 'Finish it with 40% or more for a bonus that grows every day.'],
        ['forever', 'Endless', 'Songs never stop. Press Esc, then Main menu, for your results.'],
        ['fifth', 'Fifth lane', settings.fifthLane ? <>It is on. Its key is <kbd>{keyName(settings.fifthKey)}</kbd>, on the far right.</> : 'Want more? Turn it on in the settings.']
      ] as [string, string, ReactNode][]).map(([id, name, what]) => <section key={id} className="tip-card"><Picture id={id} draw={drawScene} w={16} h={16} className="tip-icon" /><div><h3>{name}</h3><p>{what}</p></div></section>)}</div></div>
      <div className="foot"><Back game={game} first /></div>
    </div>
  );
};

// Who made the famous songs, and the tools inside the game. All song text comes from the song list.
const LIBRARIES = [['React, React DOM and Scheduler', 'Meta Platforms and contributors', 'https://react.dev'], ['Three.js', 'Three.js authors', 'https://threejs.org']];

export const Credits = ({ game }: P) => {
  const recordings = SONGS.filter((s) => s.kind === 'recording');
  const classics = SONGS.filter((s) => s.kind === 'classic');
  return (
    <div className="sheet help credits">
      <Head title="Credits" />
      <div className="body">
      {recordings.length > 0 && <section><h2>Recordings</h2>{recordings.map(({ id, title, artist, credit }) => (
        <div key={id} className="credit"><Picture id={id} draw={drawCover} className="cover" /><div><b>{title}</b><p>by {artist}</p>
          {credit && <><p>{credit.text}</p><p>License: {credit.license}</p><p className="address">{credit.url}</p>{credit.changes && <p>Changes: {credit.changes}</p>}</>}</div></div>
      ))}</section>}
      {classics.length > 0 && <section><h2>Classics</h2><p>Old tunes that everybody may use, played by the game's own instruments.</p><div className="credit-grid">{classics.map(({ id, title, artist, credit }) => (
        <div key={id} className="credit"><Picture id={id} draw={drawCover} className="cover" /><div><b>{title}</b><p>{artist}</p>{credit && <p>{credit.text}</p>}</div></div>
      ))}</div></section>}
      <section><h2>{recordings.length + classics.length ? 'All other songs' : 'Songs'}</h2><p>Written by the game itself.</p></section>
      <section><h2>Open source libraries</h2><div className="credit-grid">{LIBRARIES.map(([name, by, url]) => (
        <div key={name} className="credit"><div><b>{name}</b><p>{by}, MIT License</p><p className="address">{url}</p></div></div>
      ))}</div></section></div>
      <div className="foot"><Back game={game} first /></div>
    </div>
  );
};

// ---------- Settings ----------
const Row = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <div className="row"><div className="row-label"><span>{label}</span>{hint && <small>{hint}</small>}</div><div className="row-control">{children}</div></div>
);

function Slider({ label, hint, value, min, max, step, show, onChange }: { label: string; hint?: string; value: number; min: number; max: number; step: number; show: string; onChange: (x: number) => void }) {
  return (
    <Row label={label} hint={hint}>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} style={{ ['--fill' as string]: `${((value - min) / (max - min)) * 100}%` }} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{show}</output>
    </Row>
  );
}

function Choice<T extends string>({ label, hint, value, options, onChange }: { label: string; hint?: string; value: T; options: [T, string][]; onChange: (x: T) => void }) {
  return <Row label={label} hint={hint}><div className="choice" role="group" aria-label={label}>{options.map(([id, name]) => <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>{name}</button>)}</div></Row>;
}

const MODES: [SmidgeMode, string][] = [['runner', 'Runner'], ['singer', 'Singer']];

const MovesRow = ({ game }: P) => (
  <Choice<Moves> label="Smidge moves" hint="How big the dancing is" value={useStore(game.ui).settings.moves} options={[['gentle', 'Gentle'], ['normal', 'Normal'], ['big', 'Big']]} onChange={(moves) => game.change({ moves })} />
);
const GlowRow = ({ game }: P) => (
  <Choice<PowerGlow> label="Smidge Power glow" hint="How bright the light is" value={useStore(game.ui).settings.powerGlow} options={[['off', 'Off'], ['soft', 'Soft'], ['full', 'Full']]} onChange={(powerGlow) => game.change({ powerGlow })} />
);

const WindowRows = ({ game }: P) => {
  const { focused } = useStore(game.ui);
  return inVsCode && <>
    <Row label="Focus Mode" hint="Puts the bars of VS Code away"><button className="small-button" onClick={() => { game.click(!focused); wantFocus(!focused); }}>{focusName(focused)}</button></Row>
    <Row label="Full screen" hint="The same as the F11 key"><button className="small-button" onClick={() => { game.click(); fullScreen(); }}>Full screen on or off</button></Row>
  </>;
};

// Off is the normal game. In a paused song the lanes can't change any more
const FifthRow = ({ game }: P) => {
  const { settings: { fifthLane, fifthKey }, back } = useStore(game.ui);
  const what = fifthLane ? `On: a lane on the far right, played with ${keyName(fifthKey)}` : 'Off: four lanes. On adds a lane and a key on the right';
  return <Choice<'off' | 'on'> label="Fifth lane" hint={`${what}. ${back === 'paused' ? 'A change starts with your next song or a restart' : 'Best scores are kept apart'}`} value={fifthLane ? 'on' : 'off'}
    options={[['off', 'Off'], ['on', 'On']]} onChange={(x) => { game.click(x === 'on'); game.change({ fifthLane: x === 'on' }); }} />;
};

function KeyRow({ game }: P) {
  const { settings } = useStore(game.ui);
  const lanes = settings.fifthLane ? 5 : 4;
  const colors = laneColors(settings, lanes);
  const [waiting, setWaiting] = useState<number | 'boost' | null>(null);
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    setRefused(false);
    if (waiting === null) return;
    const take = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') return setWaiting(null);
      if (!canBind(e.code)) return setRefused(true);
      game.change(bindControl(game.settings, waiting, e.code));
      game.click();
      setWaiting(null);
    };
    const cancel = () => setWaiting(null);
    window.addEventListener('keydown', take, true);
    window.addEventListener('blur', cancel);
    return () => { window.removeEventListener('keydown', take, true); window.removeEventListener('blur', cancel); };
  }, [waiting, game]);
  return (
    <Row label="Your keys" hint={waiting === null ? 'Click a key, then press the new one' : refused ? "That key can't be used. Try a letter, number, arrow or Space" : 'Press the new key, or Esc to cancel'}>
      <div className="stack"><div className="keys-row">{laneKeys(settings, lanes).map((k, i) => (
        <button key={i} data-first={i === 0 || undefined} className={`lane-key ${waiting === i ? 'waiting' : ''}`} style={{ ['--tint' as string]: colors[i] }}
          aria-label={`Lane ${i + 1}: ${keyName(k)}. Change key`} onClick={() => setWaiting(waiting === i ? null : i)}>{waiting === i ? '?' : keyName(k)}</button>
      ))}</div>
        <div className="power-key">
          <button className={`lane-key ${waiting === 'boost' ? 'waiting' : ''}`} aria-label={`Smidge Power: ${keyName(settings.boostKey)}. Change key`}
            onClick={() => setWaiting(waiting === 'boost' ? null : 'boost')}>{waiting === 'boost' ? '?' : keyName(settings.boostKey)}</button>
          <span>Smidge Power<small>Starts double points</small></span>
        </div></div>
    </Row>
  );
}

// A small piece of road in the colors you would get
const Road = ({ road, lines, notes }: { road: string; lines: string; notes: string[] }) => {
  const n = notes.length, left = (y: number) => 14 - (4 + y * 0.6), wide = (y: number) => 2 * (4 + y * 0.6);
  return <svg className="mini-road" viewBox="0 0 28 16" shapeRendering="crispEdges" aria-hidden="true">
    {Array.from({ length: 16 }, (_, y) => <g key={y}><rect x={left(y)} y={y} width={wide(y)} height={1} fill={road} />{[0, n].map((k) => <rect key={k} x={left(y) + (wide(y) * k) / n - 0.5} y={y} width={1} height={1} fill={lines} />)}</g>)}
    {notes.map((c, i) => { const y = [11, 7, 9, 5, 12][i]; return <rect key={i} x={left(y) + (wide(y) * i) / n + 0.8} y={y} width={wide(y) / n - 1.2} height={2} fill={c} />; })}
  </svg>;
};

function NoteColors({ game }: P) {
  const { settings: s } = useStore(game.ui);
  return (
    <Wide label="Note colors" hint="One for each lane" own={<>
      {s.noteColors.map((c, i) => <input key={i} type="color" aria-label={`Lane ${i + 1} color`} value={c} onChange={(e) => game.change({ noteColors: game.settings.noteColors.map((old, l) => (l === i ? e.target.value : old)) })} />)}
      {s.fifthLane && <input type="color" aria-label="Lane 5 color" value={s.fifthColor} onChange={(e) => game.change({ fifthColor: e.target.value })} />}</>}>
      {Object.entries(NOTE_PRESETS).map(([name, colors]) => (
        <button key={name} className="paint" aria-pressed={colors.join() === s.noteColors.join()} onClick={() => { game.click(); game.change({ noteColors: [...colors], fifthColor: FIFTH_PRESETS[name] }); }}>
          <Road road={s.highway} lines={s.lines} notes={s.fifthLane ? [...colors, FIFTH_PRESETS[name]] : colors} /><span>{name}</span></button>))}
    </Wide>
  );
}

function HighwayColors({ game }: P) {
  const { settings: s } = useStore(game.ui);
  return (
    <Wide label="Highway colors" hint="Road and lines" own={<>
      <input type="color" aria-label="Road color" value={s.highway} onChange={(e) => game.change({ highway: e.target.value })} />
      <input type="color" aria-label="Line color" value={s.lines} onChange={(e) => game.change({ lines: e.target.value })} /></>}>
      {Object.entries(HIGHWAY_PRESETS).map(([name, [road, lines]]) => (
        <button key={name} className="paint" aria-pressed={road === s.highway && lines === s.lines} onClick={() => { game.click(); game.change({ highway: road, lines }); }}>
          <Road road={road} lines={lines} notes={laneColors(s, s.fifthLane ? 5 : 4)} /><span>{name}</span></button>))}
    </Wide>
  );
}

// Label and own colors on one line, the pictures to choose from below it
const Wide = ({ label, hint, own, children }: { label: string; hint: string; own?: ReactNode; children: ReactNode }) => (
  <section className="wide"><div className="row-label"><span>{label}</span><small>{hint}</small></div>{own && <div className="swatches"><small>Your own</small>{own}</div>}<div className="paints">{children}</div></section>
);

const ModePick = ({ game }: P) => {
  const { settings: s } = useStore(game.ui);
  return <div className="modes" role="group" aria-label="Where Smidge performs">{MODES.map(([id, name], i) => (
    <button key={id} data-first={i === 0 || undefined} className="mode" aria-pressed={s.smidge === id} onClick={() => { game.click(); game.change({ smidge: id }); }}>
      <Picture id={id} draw={drawScene} w={64} h={30} className="scene" /><strong><PixelText text={name} /></strong><span>{id === 'runner' ? 'Runs beside the notes' : 'Sings on a stage'}</span></button>
  ))}</div>;
};

// The road, and how he moves. A tab of Customize is this, and so is a page of the settings
export const Looks = ({ game }: P) => <><ModePick game={game} /><div className="two"><MovesRow game={game} /><GlowRow game={game} /></div><HighwayColors game={game} /><NoteColors game={game} /></>;

// Press along with a steady tick. Every press leaves a mark, and the middle one is your timing
function TapPage({ game, close }: P & { close: () => void }) {
  const { settings: s } = useStore(game.ui);
  const [run, setRun] = useState(0), [presses, setPresses] = useState<number[]>([]), [beat, setBeat] = useState(-1), [over, setOver] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const test = new TapTest(game.settings.music);
    let frame = 0, ended = 0;
    game.hush(true); setPresses([]); setBeat(-1); setOver(false);
    const press = (at: number) => { if (ended) return; test.press(at); setPresses([...test.presses]); };
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return close(); }
      if (e.ctrlKey || e.metaKey || e.altKey || (ended && performance.now() - ended > 900)) return;
      e.preventDefault(); e.stopImmediatePropagation(); // also just after the end, so a last press can't push a button
      if (!e.repeat) press(e.timeStamp);
    };
    const point = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('button')) press(e.timeStamp); };
    const look = () => {
      frame = requestAnimationFrame(look);
      setBeat(Math.floor(test.time() / GAP));
      if (!test.over || ended) return;
      ended = performance.now(); setOver(true);
      setTimeout(() => box.current?.querySelector<HTMLElement>('button')?.focus(), 900);
    };
    look();
    window.addEventListener('keydown', key, true); window.addEventListener('pointerdown', point); window.addEventListener('blur', close);
    return () => { cancelAnimationFrame(frame); test.stop(); game.hush(false); window.removeEventListener('keydown', key, true); window.removeEventListener('pointerdown', point); window.removeEventListener('blur', close); };
  }, [run, game]);
  const answer = over ? measure(presses) : null, off = answer ? answer.ms - s.offset : 0, say = (ms: number) => `${ms > 0 ? '+' : ''}${ms} ms`;
  const again = <button className="small-button" onClick={() => setRun(run + 1)}>Try again</button>;
  return (
    <div className="tap-test" ref={box}>
      <p>{over ? 'Done!' : beat < 0 ? 'Get ready...' : beat < COUNT_IN ? 'Listen to the tick' : 'Press any key on every tick. Listen, don\'t look'}</p>
      <div className="tap-count" aria-hidden="true">{Array.from({ length: COUNT_IN }, (_, i) => <i key={i} className={!over && (beat < COUNT_IN ? beat >= i : true) ? 'lit' : ''} />)}<b>{over || beat >= COUNT_IN ? `${presses.length} of ${TICKS}` : ''}</b></div>
      <div className="tap-road" aria-hidden="true">{presses.map((x, i) => <i key={i} style={{ left: `${50 + Math.max(-0.2, Math.min(0.2, x)) * 240}%` }} />)}{answer && <b style={{ left: `${50 + Math.max(-200, Math.min(200, answer.ms)) * 0.24}%` }} />}<span>Early</span><span>Late</span></div>
      <p role="status" className="tap-answer">{!over ? '' : !answer ? 'Those were too few presses to tell. Try it again?' : !answer.steady ? 'Your presses were too far apart to be sure. Try it again?'
        : Math.abs(off) < 10 ? `Your timing is right: ${say(s.offset)}.` : `You press about ${Math.abs(answer.ms)} ms ${answer.ms > 0 ? 'late' : 'early'}. The game can move the notes for that.`}</p>
      <div className="foot">{answer?.steady && Math.abs(off) >= 10 && <button className="small-button go" onClick={() => { game.change({ offset: answer.ms }); close(); }}>Use {say(answer.ms)}</button>}{over && again}<button className="small-button" onClick={close}>{over ? 'Leave it' : 'Stop'}</button></div>
    </div>
  );
}

// Your progress in one file. Not in a paused song, because the song is not in your scores yet
const SaveFile = ({ game }: P) => {
  const { fileNews, songBests, purse } = useStore(game.ui);
  const has: [number, string][] = [[new Set(Object.keys(songBests).map(songOf).filter((id) => id !== 'endless')).size, 'songs played'], [balance(purse), 'Smidgets'], [Object.keys(purse.bought).length, 'things bought']];
  return <>
    <dl className="holds">{has.map(([n, what]) => <div key={what}><dt>{what}</dt><dd><PixelText text={String(n)} /></dd></div>)}</dl>
    <Row label="Save to a file" hint="Your scores, Smidgets, clothes, daily streak and settings"><button className="small-button" onClick={() => { game.click(); game.saveFile(); }}>Save my game</button></Row>
    <Row label="Load a file" hint="On your new computer. Better scores stay, nothing gets lost"><button className="small-button" onClick={() => { game.click(); game.pickFile(); }}>Choose a file</button></Row>
    <p className="file-news" role="status">{fileNews}</p>
  </>;
};

const PAGES = [['play', 'Playing'], ['sound', 'Sound'], ['looks', 'Looks'], ['file', 'Save file']] as const;
export const SettingsScreen = ({ game }: P) => {
  const { settings: s, back } = useStore(game.ui);
  const [page, setPage] = useState<(typeof PAGES)[number][0]>('play');
  const [tapping, setTapping] = useState(false);
  if (tapping) return <div className="sheet settings"><Head title="Tap test" /><TapPage game={game} close={() => { setTapping(false); game.click(false); }} /></div>;
  return (
    <div className="sheet settings">
      <div className="settings-top"><Head title="Settings" />
        <div className="tabs" role="group" aria-label="Settings pages">{PAGES.filter(([id]) => id !== 'file' || back !== 'paused').map(([id, name]) => <button key={id} className="tab" aria-pressed={page === id} onClick={() => { game.click(); setPage(id); }}>{name}</button>)}</div></div>
      <div className="body" key={page}>
        {page === 'play' && <>
          <KeyRow game={game} />
          <FifthRow game={game} />
          <Slider label="Note speed" hint="Faster notes are more spread out" min={1} max={10} step={0.5} value={s.noteSpeed} show={String(s.noteSpeed)} onChange={(noteSpeed) => game.change({ noteSpeed })} />
          <Slider label="Hit timing offset" hint="Raise it if you keep getting LATE" min={-250} max={250} step={1} value={s.offset} show={`${s.offset > 0 ? '+' : ''}${s.offset} ms`} onChange={(offset) => game.change({ offset })} />
          <Row label="Tap test" hint="Finds the right offset for you in 13 seconds"><button className="small-button" onClick={() => setTapping(true)}>Start the test</button></Row></>}
        {page === 'sound' && <>
          <Slider label="Music" hint="How loud the songs are" min={0} max={1} step={0.05} value={s.music} show={`${Math.round(s.music * 100)}%`} onChange={(music) => game.change({ music })} />
          <Slider label="Sound effects" hint="Hits, menus and Smidge" min={0} max={1} step={0.05} value={s.sfx} show={`${Math.round(s.sfx * 100)}%`} onChange={(sfx) => { game.change({ sfx }); game.click(); }} />
        </>}
        {page === 'looks' && <><WindowRows game={game} /><Choice<Effects> label="Visual effects" hint="Choose Low if the game stutters" value={s.effects} options={[['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]} onChange={(effects) => game.change({ effects })} /><Looks game={game} /></>}
        {page === 'file' && <SaveFile game={game} />}
        {page !== 'looks' && <Shelf id="bench" />}
      </div>
      <div className="foot"><Back game={game} to="back" />{page !== 'file' && <button className="small-button" onClick={() => game.change({ ...DEFAULTS, keys: [...DEFAULTS.keys], noteColors: [...DEFAULTS.noteColors], outfit: s.outfit, looks: s.looks })}>Reset settings</button>}</div>
    </div>
  );
};

