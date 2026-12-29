// Song Select: a wheel of songs on the right, and on the left the marked one with its cover, difficulties and Play.
// Mark a song to hear it. Click it again, press Enter or press Play to play it.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { DIFFICULTIES, RULES, type Difficulty } from '../game/difficulty';
import { dailySong } from '../game/coins';
import type { Game } from '../game/Game';
import { gradeOf } from '../game/grade';
import { bestId, lanesFor } from '../game/lanes';
import { levelOf } from '../game/levels';
import { allPerfect } from '../game/review';
import { useStore } from '../game/store';
import { STYLES } from '../music/song';
import { findSong, SONGS, vibeOf, type SongInfo, type Vibe } from '../music/songs';
import type { SongBest } from '../settings';
import { calm } from '../comfort';
import { coverColor, drawCover, drawDisc } from './covers';
import { Picture } from './Picture';
import { Lines, PixelText } from './PixelText';
import { Back, Head } from './Screens';
import './songs.css';

const REST = 500; // milliseconds on one song before you hear it
type Speed = 'all' | Vibe | 'famous';
const SPEEDS: [Speed, string, string][] = [['all', 'All', 'Every speed'], ['groovy', 'Groovy', 'Under 135 BPM'], ['fast', 'Fast', '135 to 159 BPM'], ['wild', 'Wild', '160 BPM and up'], ['famous', 'Famous', 'Known tunes']];
const songsAt = (speed: Speed) => SONGS.filter((s) => speed === 'all' || (speed === 'famous' ? s.kind : vibeOf(s.bpm) === speed));
// The order of the list. The game remembers it until you close it
type Order = 'mixed' | 'level' | 'todo';
const ORDERS: Record<Order, string> = { mixed: 'Usual order', level: 'Easiest first', todo: 'Not finished first' };
let lastOrder: Order = 'mixed';
const JUMPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: 6, PageUp: -6, Home: -999, End: 999 };
const minutes = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`;

export const SongsScreen = ({ game }: { game: Game }) => {
  const { settings: { songLevel: level, lastSong, fifthLane }, songBests, loading, problem } = useStore(game.ui);
  const [speed, setSpeed] = useState<Speed>('all');
  const [at, setAt] = useState(() => (findSong(lastSong) ?? SONGS[0])?.id ?? ''); // the marked song
  const [jump, setJump] = useState(0); // goes up when the list must scroll to the marked song
  const list = useRef<HTMLDivElement>(null);
  const [heard, setHeard] = useState(''); // the song you hear now: its record turns
  const [order, setOrder] = useState<Order>(lastOrder);
  const bestOf = (s: SongInfo, d = level) => songBests[bestId(s.id, lanesFor(fifthLane, s))]?.[d];
  const songs = songsAt(speed);
  if (order !== 'mixed') songs.sort((a, b) => (order === 'todo' ? Number(Boolean(bestOf(a))) - Number(Boolean(bestOf(b))) : 0) || levelOf(a.id, level) - levelOf(b.id, level));
  const daily = dailySong().id;
  const marked = findSong(at);

  const goTo = (id: string) => { setAt(id); setJump((n) => n + 1); };
  useLayoutEffect(() => {
    const box = list.current!, card = box.querySelector<HTMLElement>('[aria-current]');
    if (!card) return;
    card.focus({ preventScroll: true });
    const to = card.offsetTop + card.offsetHeight / 2 - box.clientHeight / 2, round = lap(box);
    // On the endless wheel the same song is there three times. Roll to the nearest one
    const places = [to, to - round, to + round].filter((x) => x === to || (x >= 0 && x <= box.scrollHeight - box.clientHeight));
    return glide(box, places.sort((a, b) => Math.abs(a - box.scrollTop) - Math.abs(b - box.scrollTop))[0], jump === 0);
  }, [jump]);
  useLayoutEffect(() => {
    const box = list.current!;
    // Which card is in the middle, also between two. When the window gets another size, the same one has to be there again
    let middle = 0;
    const turn = () => { if (!rolling) stay(box); bend(box); middle = middleCard(box); };
    const size = new ResizeObserver(() => { const { first, step } = cardsOf(box); if (step) box.scrollTop = first + middle * step - box.clientHeight / 2; turn(); });
    size.observe(box);
    box.addEventListener('scroll', turn, { passive: true });
    turn();
    return () => { size.disconnect(); box.removeEventListener('scroll', turn); };
  }, [speed, order]);

  // Only a short rest starts a song, so passing over ten songs starts none of them
  useEffect(() => {
    if (!at || loading) return;
    const wait = window.setTimeout(() => { void game.preview(at); setHeard(at); }, REST);
    return () => clearTimeout(wait);
  }, [at, loading, game]);
  useEffect(() => () => { void game.preview(null); }, [game]); // does nothing when a song was just started

  const setLevel = (songLevel: Difficulty) => { if (songLevel === level) return; game.change({ songLevel }); if (order !== 'mixed') setJump((n) => n + 1); };
  const nextOrder = () => {
    game.click();
    const all = Object.keys(ORDERS) as Order[];
    setOrder(lastOrder = all[(all.indexOf(order) + 1) % all.length]);
    setJump((n) => n + 1);
  };
  const showSpeed = (next: Speed) => {
    game.click();
    setSpeed(next);
    const there = songsAt(next);
    goTo(there.some((s) => s.id === at) ? at : there[0]?.id ?? '');
  };
  const surprise = () => {
    game.click();
    const others = songs.filter((s) => s.id !== at);
    const from = others.length ? others : songs;
    if (from.length) goTo(from[Math.floor(Math.random() * from.length)].id);
  };

  // Runs before the arrow keys of the other menus (see App.tsx)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const song = JUMPS[e.key] ?? 0;
      const harder = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!song && !harder) return;
      e.preventDefault();
      if (harder) {
        const next = DIFFICULTIES[DIFFICULTIES.indexOf(level) + harder];
        if (!next || e.repeat) return;
        setLevel(next);
      } else {
        if (!songs.length) return;
        const last = songs.length - 1;
        let i = songs.findIndex((s) => s.id === at) + song;
        // A new arrow press goes round. Holding the key, or a big jump, stops at the end
        if (!e.repeat && Math.abs(song) === 1) i = (i + songs.length) % songs.length;
        goTo(songs[Math.min(last, Math.max(0, i))].id);
      }
      game.click();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });

  const play = () => { if (!marked) return; game.click(); void game.playSong(marked.id, level); };
  return (
    <div className="songs" style={{ '--song': coverColor(at), '--level': RULES[level].color } as CSSProperties}>
      <div className="songs-bar">
        <Head title="Pick a song" />
        <div className="tabs" role="group" aria-label="Which songs">{SPEEDS.filter(([id]) => id !== 'famous' || songsAt(id).length).map(([id, name, note]) => (
          <button key={id} className="tab" aria-pressed={speed === id} title={note} onClick={() => showSpeed(id)}>{name}</button>
        ))}</div>
        <div className="songs-tools"><button className="small-button" onClick={nextOrder} aria-label={`Order: ${ORDERS[order]}. Change`}>{ORDERS[order]}</button><button className="small-button" onClick={surprise} disabled={!songs.length}>Surprise me</button></div>
      </div>
      {marked && <div className="pick">
        <Marked key={marked.id} song={marked} level={levelOf(marked.id, level)} daily={marked.id === daily} five={fifthLane} best={bestOf(marked)} turning={heard === marked.id && !loading} />
        <div className="levels" role="group" aria-label="Difficulty">
          {DIFFICULTIES.map((d) => ({ d, best: bestOf(marked, d) })).map(({ d, best }) => (
            <button key={d} className="level" aria-pressed={d === level} aria-label={`${RULES[d].name}, level ${levelOf(marked.id, d)}${best ? `, best grade ${gradeOf(best.accuracy)}${best.full ? ', full combo' : ''}` : ''}`} title={RULES[d].blurb} style={{ '--own': RULES[d].color } as CSSProperties} onClick={() => { game.click(); setLevel(d); goTo(at); }}>
              <PixelText text={RULES[d].name} /><PixelText text={String(levelOf(marked.id, d))} className="level-number" />
              {best && <i className={`won ${best.full ? 'all' : ''}`} aria-hidden="true"><PixelText text={gradeOf(best.accuracy)} /></i>}</button>
          ))}
        </div>
        <p className="level-about">{RULES[level].blurb}</p>
        <button className="play-song" onClick={play} aria-label={`Play ${marked.title} on ${RULES[level].name}`}><svg viewBox="0 0 5 7" aria-hidden="true" shapeRendering="crispEdges"><path d="M0 0h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1z" fill="currentColor" /></svg><PixelText text="Play" /></button>
      </div>}
      <div className="wheel">
        <div className={songs.length < ENDLESS ? 'song-list' : 'song-list endless-wheel'} ref={list} role="group" aria-label="Songs">
          {(songs.length < ENDLESS ? [1] : [0, 1, 2]).flatMap((copy) => songs.map((s) => (
            <SongCard key={`${copy} ${s.id}`} copy={copy !== 1} song={s} level={levelOf(s.id, level)} daily={s.id === daily} five={fifthLane} best={bestOf(s)} on={s.id === at}
              onPick={(again) => { if (again || s.id === at) return play(); game.click(); goTo(s.id); }} />
          )))}
          {!songs.length && <p className="tip">There are no {speed} songs yet. Choose another speed above.</p>}
        </div>
      </div>
      <div className="songs-foot"><Back game={game} to="mode" />
        <div role="status">{loading ? <p className="song-note">Loading {findSong(loading)?.title}... <button className="small-button" onClick={() => { game.go('songs'); goTo(at); }}>Stop</button></p>
          : problem ? <p className="song-note bad">{problem}</p> : null}</div>
        {!loading && !problem && <p className="hints" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> song</span><span><kbd>←</kbd> <kbd>→</kbd> difficulty</span><span><kbd>Enter</kbd> play</span></p>}</div>
    </div>
  );
};

// With this many songs or more the wheel goes round without an end: the list is there three times, and you are always in the middle one
const ENDLESS = 11;
let rolling = false;
const lap = (box: HTMLElement) => { const n = box.children.length; return n >= ENDLESS * 3 ? (box.children[n / 3] as HTMLElement).offsetTop - (box.children[0] as HTMLElement).offsetTop : 0; };
function stay(box: HTMLElement) {
  const round = lap(box), middle = box.scrollTop + box.clientHeight / 2;
  if (round && middle < round) box.scrollTop += round; else if (round && middle >= round * 2) box.scrollTop -= round;
}

// The middle of the first card, and how far it is to the next one
const cardsOf = (box: HTMLElement) => { const [a, b] = [...box.children] as HTMLElement[]; return a && b ? { first: a.offsetTop + a.offsetHeight / 2, step: b.offsetTop - a.offsetTop } : { first: 0, step: 0 }; };
const middleCard = (box: HTMLElement) => { const { first, step } = cardsOf(box); return step ? (box.scrollTop + box.clientHeight / 2 - first) / step : 0; };

// Rolls the list until a place is in the middle. Answers how to stop it
function glide(box: HTMLElement, to: number, atOnce: boolean) {
  const from = box.scrollTop, start = performance.now();
  if (atOnce || calm.matches) { box.scrollTop = to; return; }
  let frame = 0;
  rolling = true;
  const step = () => {
    const part = Math.min(1, (performance.now() - start) / 190);
    box.scrollTop = from + (to - from) * (1 - (1 - part) ** 3);
    if (part < 1) frame = requestAnimationFrame(step); else stop();
  };
  const stop = () => { cancelAnimationFrame(frame); if (rolling) { rolling = false; stay(box); } };
  frame = requestAnimationFrame(step);
  box.addEventListener('wheel', stop, { once: true, passive: true }); // your hand is stronger
  return () => { stop(); box.removeEventListener('wheel', stop); };
}

// The bend of the wheel: the further a card is from the middle, the more it steps back
function bend(box: HTMLElement) {
  const half = box.clientHeight / 2, middle = box.scrollTop + half, most = Math.min(21, Math.round(box.clientWidth / 32)); // a narrow wheel bends less, so the names keep their room
  const cards = [...box.children] as HTMLElement[], places = cards.map((c) => c.offsetTop + c.offsetHeight / 2);
  cards.forEach((c, i) => {
    const far = Math.min(1, Math.abs(places[i] - middle) / half), x = `${Math.round(far * far * most) * 4}px`;
    if (c.style.marginLeft !== x) c.style.marginLeft = x;
  });
}

// Who made it. A recording also needs its license here, in its short form (Credits has the full one)
const madeBy = (song: SongInfo) => (song.artist ? `${song.artist}${song.kind === 'recording' && song.credit ? `, ${song.credit.license.replace('Creative Commons: By Attribution 4.0 License', 'CC BY 4.0')}` : ''}` : STYLES[song.style].name);
interface Shown { song: SongInfo; level: number; daily: boolean; five: boolean; best?: SongBest }

// The marked song. Everything here is also in the name of its card, so screen readers skip it
function Marked({ song, level, daily, five, best, turning }: Shown & { turning: boolean }) {
  const four = five && lanesFor(five, song) === 4;
  const grade = best && gradeOf(best.accuracy);
  return (
    <div className="marked" aria-hidden="true">
      <div className="sleeve"><Picture id={song.id} draw={drawDisc} className={turning ? 'disc turning' : 'disc'} /><Picture id={song.id} draw={drawCover} className="cover" />
        {daily && <b className="daily">Daily song</b>}</div>
      <div className="best-song">{best ? <><span className={`grade grade-${grade}`}><PixelText text={grade!} /></span><small>Best {five && !four && 'with 5 lanes'}</small><b>{best.score.toLocaleString('en-US')}</b>{best.full && <em>{allPerfect(best) ? 'All Perfect' : 'Full combo'}</em>}</>
        : <><span className="grade no"><PixelText text="?" /></span><small>{five && !four ? 'Not played with 5 lanes yet' : 'Not played yet'}</small></>}</div>
      <div className="about-song"><Lines text={song.title} most={18} /><p>{madeBy(song)}</p>
        <p className="facts-song"><span>{song.bpm} BPM</span><span>{minutes(song.seconds)}</span>{song.kind && <span>Famous</span>}{four && <span>4 lanes only</span>}</p></div>
      <div className="pips">{Array.from({ length: 12 }, (_, i) => <i key={i} className={i < level ? 'on' : ''} />)}</div>
    </div>
  );
}

// copy: only there to fill the endless wheel, so keys and screen readers skip it
function SongCard({ song, level, daily, five, best, on, copy, onPick }: Shown & { on: boolean; copy: boolean; onPick: (again: boolean) => void }) {
  const length = minutes(song.seconds);
  const score = best && best.score.toLocaleString('en-US');
  const grade = best && gradeOf(best.accuracy);
  // With the fifth lane on, a song may still have only four. And the best score you see is the one for these lanes
  const four = five && lanesFor(five, song) === 4;
  const none = five && !four ? 'Not played with 5 lanes yet' : 'Not played yet';
  return (
    <button className={on ? 'song on' : 'song'} aria-hidden={copy || undefined} aria-current={(on && !copy) || undefined} data-first={(on && !copy) || undefined} tabIndex={on && !copy ? 0 : -1} style={{ '--song': coverColor(song.id) } as CSSProperties}
      aria-label={`${song.title}, level ${level}, ${daily ? 'daily song, ' : ''}${song.kind ? 'famous, ' : ''}${madeBy(song)}, ${song.bpm} BPM, ${length}. ${best ? `Best ${score}, grade ${grade}${best.full ? (allPerfect(best) ? ', all perfect' : ', full combo') : ''}` : none}${four ? '. Only 4 lanes in this song' : ''}`}
      onClick={(e) => onPick(e.detail > 1)}>
      <span className="song-face">
        <Picture id={song.id} draw={drawCover} className="cover" />
        <span className="song-title"><Lines text={song.title} most={19} /><small>{daily && <b className="daily">Daily</b>}{song.artist ?? STYLES[song.style].name}</small></span>
        {grade && <span className={`grade grade-${grade}`}><PixelText text={grade} /></span>}
        <span className="song-level"><small>Level</small><PixelText text={String(level)} /></span>
      </span>
    </button>
  );
}
