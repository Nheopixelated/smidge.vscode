import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Game, Screen } from '../game/Game';
import { useStore } from '../game/store';
import { CardScreen } from './Card';
import { Customize, DressScreen } from './Dress';
import { HudView } from './Hud';
import { Intro } from './Intro';
import { MadeBy } from './MadeBy';
import { PixelText } from './PixelText';
import { Credits, Help, Main, ModeScreen, Paused, Play, ResultsScreen, SettingsScreen, Title } from './Screens';
import { ShopScreen } from './Shop';
import { SongsScreen } from './Songs';
import { Town } from './shelves';
import './boards.css';

// How deep a screen lies. Going deeper comes in from the right, going back from the left
const DEPTH: Partial<Record<Screen, number>> = { title: 0, main: 1, card: 3, songs: 3, play: 3 };
const depth = (screen: Screen) => DEPTH[screen] ?? 2;
const wayTo = (from: Screen, to: Screen) => (to === 'paused' && from !== 'settings' ? 'drop' : to === 'results' ? 'end' : from === 'paused' || depth(to) >= depth(from) ? 'deeper' : 'back');

export function App({ game }: { game: Game }) {
  const { intro, screen, count } = useStore(game.ui);
  const [trail, setTrail] = useState({ screen, way: 'still' });
  if (trail.screen !== screen) setTrail({ screen, way: wayTo(trail.screen, screen) });
  const inRun = screen === 'playing' || screen === 'paused' || screen === 'countdown';
  if (intro) return <Intro game={game} />;
  return (
    <>
      {inRun && <HudView game={game} />}
      {screen === 'countdown' && <div className="count" key={count} role="status"><span className="unseen">{count}</span><i aria-hidden="true"><PixelText text={String(count)} /></i></div>}
      {/* The board stays while the screens change, so only what is written on it moves */}
      {screen !== 'playing' && screen !== 'countdown' && <div className={`place at-${screen}`}><i className="board"><Town /></i><Menu key={screen} game={game} way={trail.way}>{{
        title: <Title game={game} />, main: <Main game={game} />, mode: <ModeScreen game={game} />, card: <CardScreen game={game} />, songs: <SongsScreen game={game} />, shop: <ShopScreen game={game} />, play: <Play game={game} />, dress: <DressScreen game={game} />, customize: <Customize game={game} />,
        settings: <SettingsScreen game={game} />, help: <Help game={game} />, credits: <Credits game={game} />, paused: <Paused game={game} />, results: <ResultsScreen game={game} />
      }[screen]}</Menu></div>}
      {!inRun && <MadeBy on={screen} />}
      <EscapeKey game={game} />
    </>
  );
}

// Boxes lie beside and below each other, so there an arrow goes to the nearest one on that side. If there is none, it goes round
function near(all: HTMLElement[], here: HTMLElement, key: string) {
  const mid = (x: HTMLElement) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const [x, y] = mid(here), flat = key === 'ArrowLeft' || key === 'ArrowRight', way = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  const far = (el: HTMLElement) => { const [a, b] = mid(el), on = (flat ? a - x : b - y) * way, off = Math.abs(flat ? b - y : a - x); return on < 8 || (flat && off > 30) ? Infinity : on + off * 0.6; };
  const there = all.filter((el) => el !== here && far(el) < Infinity).sort((a, b) => far(a) - far(b))[0];
  return there ?? all[(all.indexOf(here) + way + all.length) % all.length];
}

// Arrow keys move between buttons, so you never need the mouse.
function Menu({ game, way, children }: { game: Game; way: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const screen = game.screen;
  useEffect(() => {
    const items = () => [...box.current!.querySelectorAll<HTMLElement>('button, input')].filter((x) => x.offsetParent);
    box.current!.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
    const move = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const here = document.activeElement as HTMLElement;
      const slider = here instanceof HTMLInputElement;
      const by = e.key === 'ArrowDown' || (!slider && e.key === 'ArrowRight') ? 1 : e.key === 'ArrowUp' || (!slider && e.key === 'ArrowLeft') ? -1 : 0;
      if (!by) return;
      e.preventDefault();
      if (box.current!.querySelector('[data-grid]')) return near(items(), here, e.key)?.focus(), game.click();
      const all = items();
      if (all.length < 2) return (box.current!.querySelector('.body') ?? box.current!).scrollBy(0, by * 90); // nothing but a Back button here, so scroll instead
      const i = all.indexOf(here);
      all[(i + by + all.length) % all.length]?.focus();
      game.click();
    };
    window.addEventListener('keydown', move);
    return () => window.removeEventListener('keydown', move);
  }, [game]);
  return <div ref={box} className={`menu menu-${screen} way-${way}`}>{children}</div>;
}

function EscapeKey({ game }: { game: Game }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.repeat || e.defaultPrevented) return;
      e.preventDefault();
      switch (game.screen) {
        case 'playing': case 'countdown': return game.pause();
        case 'paused': return game.resume();
        case 'songs': return game.go(game.ui.get().loading ? 'songs' : 'mode'); // the first Esc only stops loading
        case 'play': case 'card': return game.go('mode');
        case 'results': return game.go(game.ui.get().results?.song ? 'songs' : 'main');
        case 'mode': case 'shop': case 'dress': case 'customize': case 'help': case 'credits': return game.go('main');
        case 'settings': return game.go(game.ui.get().back);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [game]);
  return null;
}
