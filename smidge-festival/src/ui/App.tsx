import { useEffect, useRef, type ReactNode } from 'react';
import type { Game } from '../game/Game';
import { useStore } from '../game/store';
import { HudView } from './Hud';
import { Credits, Customize, Help, Main, ModeScreen, Paused, Play, ResultsScreen, SettingsScreen, Title } from './Screens';
import { ShopScreen } from './Shop';
import { SongsScreen } from './Songs';

export function App({ game }: { game: Game }) {
  const { screen, count } = useStore(game.ui);
  const inRun = screen === 'playing' || screen === 'paused' || screen === 'countdown';
  return (
    <>
      {inRun && <HudView game={game} />}
      {screen === 'countdown' && <div className="count" key={count} role="status">{count}</div>}
      {screen !== 'playing' && screen !== 'countdown' && <Menu key={screen} game={game}>{{
        title: <Title game={game} />, main: <Main game={game} />, mode: <ModeScreen game={game} />, songs: <SongsScreen game={game} />, shop: <ShopScreen game={game} />, play: <Play game={game} />, customize: <Customize game={game} />,
        settings: <SettingsScreen game={game} />, help: <Help game={game} />, credits: <Credits game={game} />, paused: <Paused game={game} />, results: <ResultsScreen game={game} />
      }[screen]}</Menu>}
      <EscapeKey game={game} />
    </>
  );
}

// Arrow keys move between buttons, so you never need the mouse.
function Menu({ game, children }: { game: Game; children: ReactNode }) {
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
      const all = items();
      if (all.length < 2) return box.current!.scrollBy(0, by * 90); // nothing but a Back button here, so scroll instead
      const i = all.indexOf(here);
      all[(i + by + all.length) % all.length]?.focus();
      game.click();
    };
    window.addEventListener('keydown', move);
    return () => window.removeEventListener('keydown', move);
  }, [game]);
  return <div ref={box} className={`menu menu-${screen}`}>{children}</div>;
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
        case 'play': return game.go('mode');
        case 'results': return game.go(game.ui.get().results?.song ? 'songs' : 'main');
        case 'mode': case 'shop': case 'customize': case 'help': case 'credits': return game.go('main');
        case 'settings': return game.go(game.ui.get().back);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [game]);
  return null;
}
