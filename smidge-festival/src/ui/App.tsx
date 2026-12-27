import { useEffect, useRef, type ReactNode } from 'react';
import type { Game } from '../game/Game';
import { useStore } from '../game/store';
import { HudView } from './Hud';
import { Customize, Help, Main, Paused, Play, ResultsScreen, SettingsScreen, Title } from './Screens';

export function App({ game }: { game: Game }) {
  const { screen, count } = useStore(game.ui);
  const inRun = screen === 'playing' || screen === 'paused' || screen === 'countdown';
  return (
    <>
      {inRun && <HudView game={game} />}
      {screen === 'countdown' && <div className="count" key={count} role="status">{count}</div>}
      {screen !== 'playing' && screen !== 'countdown' && <Menu key={screen} game={game}>{{
        title: <Title game={game} />, main: <Main game={game} />, play: <Play game={game} />, customize: <Customize game={game} />,
        settings: <SettingsScreen game={game} />, help: <Help game={game} />, paused: <Paused game={game} />, results: <ResultsScreen game={game} />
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
        case 'play': case 'customize': case 'help': case 'results': return game.go('main');
        case 'settings': return game.go(game.ui.get().back);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [game]);
  return null;
}
