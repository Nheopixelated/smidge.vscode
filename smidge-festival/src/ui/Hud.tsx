import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Game, Hud } from '../game/Game';
import { RULES } from '../game/difficulty';
import { gradeOf } from '../game/grade';
import { POWER, type Judgment } from '../game/judge';
import { useStore } from '../game/store';
import { keyName } from '../settings';
import { calm } from './count';
import { drawCover } from './covers';
import { Picture } from './Picture';
import { PixelText } from './PixelText';
import type { Lesson } from '../game/coach';

export const percent = (x: number) => `${(Math.floor(x * 1000) / 10).toFixed(1)}%`;

// Every judgment moves in its own way, so you feel which one it was without reading it.
// Perfect snaps and holds, Great slides in, Good only appears, Miss sinks
const JUDGE: Record<Judgment, { frames: Keyframe[]; ms: number }> = {
  perfect: { ms: 640, frames: [{ transform: 'scale(1.22)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.13 }, { transform: 'scale(1)', opacity: 1, offset: 0.99 }, { opacity: 0 }] },
  great: { ms: 520, frames: [{ transform: 'translateX(-9px)', opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.16 }, { transform: 'none', opacity: 1, offset: 0.75 }, { opacity: 0 }] },
  good: { ms: 400, frames: [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }] },
  miss: { ms: 560, frames: [{ transform: 'translateY(-7px)', opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.2 }, { transform: 'none', opacity: 1, offset: 0.6 }, { transform: 'translateY(8px)', opacity: 0 }] }
};
const BUMP: Keyframe[] = [{ transform: 'translateY(-4px)' }, { transform: 'none' }];
const RECAP: Keyframe[] = [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none', offset: 0.05 }, { opacity: 1, transform: 'none', offset: 0.96 }, { opacity: 0, transform: 'translateX(12px)' }];
// The banner hangs from the top edge: it drops in, stays, and is pulled up again
const BANNER: Keyframe[] = [{ transform: 'translateY(-130%)', opacity: 1 }, { transform: 'translateY(6px)', opacity: 1, offset: 0.06 }, { transform: 'none', opacity: 1, offset: 0.09 }, { transform: 'none', opacity: 1, offset: 0.92 }, { transform: 'translateY(-130%)', opacity: 1 }];

// Replays an animation on the same element each time `id` changes, instead of creating a new
// element for every hit. With `hide`, it disappears completely when it is done.
function Replay({ id, frames, ms, hide, className, children }: { id: number; frames: Keyframe[]; ms: number; hide?: boolean; className: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!;
    el.style.visibility = 'visible';
    const steps = calm.matches ? frames.map(({ transform: _, ...rest }) => rest) : frames;
    const run = el.animate(steps, { duration: ms, easing: 'ease-out' });
    if (hide) run.onfinish = () => { el.style.visibility = 'hidden'; };
    return () => run.cancel();
  }, [id, frames, ms, hide]);
  return <div ref={box} className={className}>{children}</div>;
}

// Smidge explains the game during your first song
const SAYS: Record<Lesson, (keys: ReactNode[], power: ReactNode) => ReactNode> = {
  tap: ([key]) => <>Press {key} when the note lands on its pad!</>,
  hold: ([key]) => <>A long one! Keep {key} down until it ends.</>,
  double: ([a, b]) => <>A white line? Press {a} and {b} together.</>,
  power: (_, key) => <>My power is ready! Press {key} for double points.</>,
  wait: () => <>Wait for the notes. An extra press breaks your combo.</>
};

// The Smidge Power meter: filling, ready (press the key), active (double points, draining) or nearly over.
const PowerMeter = memo(function PowerMeter({ power, charge, boostKey }: Pick<Hud, 'power' | 'charge'> & { boostKey: string }) {
  const full = Math.round(charge * 100);
  const key = keyName(boostKey);
  return (
    <div className={`power power-${power} ${power === 'active' && charge <= 0.2 ? 'power-ending' : ''}`}>
      <div className="power-top"><span className="tag">Smidge Power</span>
        <span className="power-say" aria-hidden="true">{power === 'ready' ? <><PixelText text="Ready" /><kbd>{key}</kbd></> : power === 'active' ? <PixelText text={`×${POWER.times} points`} /> : `${full}%`}</span></div>
      {/* Screen readers get steps of 10, and only two spoken messages: ready and started */}
      <div className="power-bar" role="meter" aria-label="Smidge Power" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(full / 10) * 10}>
        <div className="power-empty" style={{ transform: `scaleX(${1 - charge})` }} />
        {power === 'filling' && <i className="power-mark" style={{ left: `${POWER.needs * 100}%` }} />}
      </div>
      <span className="unseen" role="status">{power === 'ready' ? `Smidge Power ready. Press ${key}` : power === 'active' ? 'Double points' : ''}</span>
    </div>
  );
});

// Hold R to start the song over. Holding, because a slip of the finger must not cost you a good run
const RETRY = 'KeyR', HOLD_MS = 450;
function Retry({ game }: { game: Game }) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    let timer = 0;
    const stop = () => { clearTimeout(timer); setHeld(false); };
    const down = (e: KeyboardEvent) => {
      if (e.code !== RETRY || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !game.canRetry) return;
      clearTimeout(timer);
      setHeld(true);
      timer = window.setTimeout(() => { setHeld(false); if (game.canRetry) game.restart(); }, HOLD_MS);
    };
    const up = (e: KeyboardEvent) => { if (e.code === RETRY) stop(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', stop);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', stop); };
  }, [game]);
  return <p className={held ? 'retry held' : 'retry'}><kbd>R</kbd> hold to restart</p>;
}

export function HudView({ game }: { game: Game }) {
  const h = useStore(game.hud);
  const { keys, fifthLane, fifthKey, boostKey, powerGlow, smidge } = useStore(game.ui).settings;
  const taken = [...keys, boostKey, ...(fifthLane ? [fifthKey] : [])].includes(RETRY); // R is one of your own keys
  const [old] = useState(h); // coming back from the settings must not repeat old messages
  const fill = h.multiplier === 4 ? 10 : h.combo % 10;
  return (
    <div className={`hud glow-${powerGlow} with-${smidge}`}>
      {h.progress !== null && <div className="song-progress" role="progressbar" aria-label="Song progress" aria-valuenow={Math.floor(h.progress * 10) * 10}><i style={{ transform: `scaleX(${h.progress})` }} /></div>}
      <div className="hud-left">
        <div className="hud-score">
          <span className="unseen">Score</span>
          <PixelText text={h.score.toLocaleString('en-US')} />
          <div className={`multi multi-${h.multiplier}`}>
            <PixelText text={`×${h.multiplier}`} />
            <div className="ticks" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < fill ? 'on' : ''} />)}</div>
          </div>
          <PowerMeter power={h.power} charge={h.charge} boostKey={boostKey} />
        </div>
        {/* In one column with the score, so it can never end up under it or outside the window */}
        <div className="hud-combo">
          <div className="judge-slot">{h.judgment && h.hitId !== old.hitId && (
            <Replay id={h.hitId} frames={JUDGE[h.judgment].frames} ms={JUDGE[h.judgment].ms} hide className={`judge judge-${h.judgment}`}>
              <PixelText text={h.judgment === 'perfect' ? 'Perfect!' : h.judgment} />
              {(h.points > 0 || h.timing) && <small>{h.points > 0 && <span className={h.power === 'active' ? 'earned double' : 'earned'}>+{h.points}</span>}{h.timing}</small>}
            </Replay>
          )}</div>
          <div className={`combo ${h.combo >= 100 ? 'hot' : h.combo >= 50 ? 'warm' : h.combo < 3 ? 'none' : ''}`}>
            <Replay id={h.combo} frames={BUMP} ms={90} className="combo-number"><PixelText text={String(h.combo)} /></Replay>
            <span className="tag">combo</span>
          </div>
        </div>
      </div>
      <div className="hud-side">
        {/* A ticket for this song: what it is, and what you would get if it ended now */}
        <div className="hud-song">
          <div className="hud-title"><Picture key={h.song} id={h.song} draw={drawCover} className="cover" />
            <div><b>{h.title}</b><p className="hud-level"><i style={{ background: RULES[h.difficulty].color }} />{RULES[h.difficulty].name}</p></div></div>
          <div className={`hud-grade ${h.score ? `grade-${gradeOf(h.accuracy)}` : 'waiting'}`}><span><PixelText text={h.score ? gradeOf(h.accuracy) : '-'} /></span>
            <div><p><span className="unseen">Accuracy</span><b>{percent(h.accuracy)}</b></p>
              <p className={`hud-clean ${h.clean}`}>{h.clean === 'perfect' ? 'All Perfect' : h.clean ? 'Full combo' : 'accuracy'}</p></div></div>
          {h.best > 0 && <p className={`hud-race ${h.beaten || (h.song && h.race >= 0) ? 'ahead' : ''}`}><span>{h.beaten ? 'New best!' : h.song ? 'Your best' : 'To your best'}</span><b>{h.song || h.beaten ? `${h.race < 0 ? '-' : '+'}${Math.abs(h.race).toLocaleString('en-US')}` : Math.abs(h.race).toLocaleString('en-US')}</b></p>}
        </div>
        {h.tip && <p className="says" key={h.tip.lesson} role="status">{SAYS[h.tip.lesson](h.tip.keys.map((k) => <kbd key={k}>{keyName(k)}</kbd>), <kbd>{keyName(boostKey)}</kbd>)}</p>}
        {h.recap && h.recapId !== old.recapId && <Replay id={h.recapId} frames={RECAP} ms={5000} hide className="recap"><p role="status">{h.recap}</p></Replay>}
      </div>
      {h.call && <div className={`count call-${h.call}`} key={h.call}><PixelText text={h.call === 'go' ? 'Go!' : 'Ready'} /></div>}
      {h.banner && h.bannerId !== old.bannerId && <div className="banner-place"><Replay id={h.bannerId} frames={BANNER} ms={2600} hide className="banner"><PixelText text={h.banner} /><p>{h.note}</p></Replay></div>}
      <div className="hud-hint">{h.song && !taken && <Retry game={game} />}<p><kbd>Esc</kbd> pause</p></div>
    </div>
  );
}
