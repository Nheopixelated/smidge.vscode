// Song Select: the list of songs. Rest on one to hear it, click it or press Enter to play it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
import { PixelText } from './PixelText';
import { Back, Head } from './Screens';

const REST = 500; // milliseconds on one song before you hear it
type Speed = 'all' | Vibe | 'famous';
const SPEEDS: [Speed, string, string][] = [['all', 'All', 'Every speed'], ['chill', 'Chill', 'Under 115 BPM'], ['groovy', 'Groovy', '115 to 149 BPM'], ['fast', 'Fast', '150 BPM and up'], ['famous', 'Famous', 'Known tunes']];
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
  const mouse = useRef(false); // true while the mouse leads. Rows sliding under a resting mouse must not take over from the keys
  const [order, setOrder] = useState<Order>(lastOrder);
  const bestOf = (s: SongInfo) => songBests[bestId(s.id, lanesFor(fifthLane, s))]?.[level];
  const songs = songsAt(speed);
  if (order !== 'mixed') songs.sort((a, b) => (order === 'todo' ? Number(Boolean(bestOf(a))) - Number(Boolean(bestOf(b))) : 0) || levelOf(a.id, level) - levelOf(b.id, level));
  const daily = dailySong().id;

  const goTo = (id: string) => { setAt(id); setJump((n) => n + 1); };
  useLayoutEffect(() => {
    const row = list.current!.querySelector<HTMLElement>('[aria-current]');
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: jump ? 'nearest' : 'center' });
  }, [jump]);

  // Only a short rest starts a song, so passing over ten songs starts none of them
  useEffect(() => {
    if (!at || loading) return;
    const wait = window.setTimeout(() => void game.preview(at), REST);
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
      mouse.current = false;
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

  return (
    <div className="songs">
      <div className="songs-top"><Head title="Pick a song" /><div className="songs-tools"><button className="small-button" onClick={nextOrder} aria-label={`Order: ${ORDERS[order]}. Change`}>{ORDERS[order]}</button><button className="small-button" onClick={surprise} disabled={!songs.length}>Surprise me</button></div></div>
      <div className="speeds" role="group" aria-label="Which songs">{SPEEDS.filter(([id]) => id !== 'famous' || songsAt(id).length).map(([id, name, note]) => (
        <button key={id} className={`speed speed-${id}`} aria-pressed={speed === id} onClick={() => showSpeed(id)}><b>{name}</b><small>{note}</small></button>
      ))}</div>
      <div className="song-list" ref={list} role="group" aria-label="Songs" onMouseMove={() => { mouse.current = true; }} onWheel={() => { mouse.current = true; }}>
        {songs.map((s) => (
          <SongRow key={s.id} song={s} level={levelOf(s.id, level)} daily={s.id === daily} five={fifthLane} best={bestOf(s)} on={s.id === at} onRest={() => setAt(s.id)} follows={() => mouse.current}
            onPlay={() => { game.click(); void game.playSong(s.id, level); }} />
        ))}
        {!songs.length && <p className="tip">There are no {speed} songs yet. Choose another speed above.</p>}
      </div>
      <div className="levels" role="group" aria-label="Difficulty">
        <span className="tag" aria-hidden="true">DIFFICULTY</span>
        {DIFFICULTIES.map((d) => (
          <button key={d} className="level" style={{ ['--tint' as string]: RULES[d].color }} aria-pressed={d === level} onClick={() => { game.click(); setLevel(d); goTo(at); }}><PixelText text={RULES[d].name} /></button>
        ))}
        <p>{RULES[level].blurb}</p>
      </div>
      <div className="songs-foot"><Back game={game} to="mode" />
        <div role="status">{loading ? <p className="song-note">Loading {findSong(loading)?.title}... <button className="small-button" onClick={() => { game.go('songs'); goTo(at); }}>Stop</button></p>
          : problem ? <p className="song-note bad">{problem}</p> : null}</div>
        {!loading && !problem && <p className="hints" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> song</span><span><kbd>←</kbd> <kbd>→</kbd> difficulty</span><span><kbd>ENTER</kbd> play</span></p>}</div>
    </div>
  );
};

function SongRow({ song, level, daily, five, best, on, onRest, onPlay, follows }: { song: SongInfo; level: number; daily: boolean; five: boolean; best?: SongBest; on: boolean; onRest: () => void; onPlay: () => void; follows: () => boolean }) {
  const style = STYLES[song.style].name;
  // Famous songs show who made them. A recording also needs its license here, in its short form (Credits has the full one)
  const about = song.artist ? `${song.artist}${song.kind === 'recording' && song.credit ? `, ${song.credit.license.replace('Creative Commons: By Attribution 4.0 License', 'CC BY 4.0')}` : ''}` : style;
  const length = minutes(song.seconds);
  const score = best && best.score.toLocaleString('en-US');
  const grade = best && gradeOf(best.accuracy);
  // With the fifth lane on, a song may still have only four. And the best score you see is the one for these lanes
  const four = five && lanesFor(five, song) === 4;
  const none = five && !four ? 'Not played with 5 lanes yet' : 'Not played yet';
  const mark = (e: { currentTarget: HTMLElement }) => e.currentTarget.focus({ preventScroll: true });
  return (
    <button className={`song speed-${vibeOf(song.bpm)}`} aria-current={on || undefined} data-first={on || undefined} tabIndex={on ? 0 : -1}
      aria-label={`${song.title}, level ${level}, ${daily ? 'daily song, ' : ''}${song.kind ? 'famous, ' : ''}${about}, ${song.bpm} BPM, ${length}. ${best ? `Best ${score}, grade ${grade}${best.full ? (allPerfect(best) ? ', all perfect' : ', full combo') : ''}` : none}${four ? '. Only 4 lanes in this song' : ''}`}
      onClick={onPlay} onFocus={onRest} onMouseMove={mark} onMouseEnter={(e) => follows() && mark(e)}>
      <span className="song-bpm"><PixelText text={String(song.bpm)} /><small>BPM</small></span>
      <span className="song-main"><PixelText text={song.title} /><span className="song-about">{daily && <b className="famous daily">Daily song</b>}{song.kind && <b className="famous">Famous</b>}{about} · {length}</span>
        <span className="best">{best ? <>Best {five && !four && 'with 5 lanes '}{score}{best.full && <b> · {allPerfect(best) ? 'All Perfect' : 'Full combo'}</b>}</> : none}{four && ' · Only 4 lanes in this song'}</span></span>
      <span className={`song-level level-${level < 4 ? 'low' : level < 7 ? 'mid' : level < 9 ? 'high' : 'top'}`}><small>LEVEL</small><PixelText text={String(level)} /></span>
      {grade && <span className={`grade grade-${grade}`}><PixelText text={grade} /></span>}
    </button>
  );
}
