import { memo, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Game, Hud } from '../game/Game';
import { RULES } from '../game/difficulty';
import { POWER } from '../game/judge';
import { useStore } from '../game/store';
import { keyName } from '../settings';
import { PixelText } from './PixelText';

export const percent = (x: number) => `${(Math.floor(x * 1000) / 10).toFixed(1)}%`;

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const POP: Keyframe[] = [{ transform: 'scale(1.35)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.22 }, { opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 0 }];
const BUMP: Keyframe[] = [{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }];
const RECAP: Keyframe[] = [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none', offset: 0.07 }, { opacity: 1, transform: 'none', offset: 0.88 }, { opacity: 0, transform: 'none' }];
const BANNER: Keyframe[] = [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none', offset: 0.1 }, { opacity: 1, transform: 'none', offset: 0.72 }, { opacity: 0, transform: 'none' }];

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

// The Smidge Power meter: filling, ready (press the key) or active (double points, draining).
const PowerMeter = memo(function PowerMeter({ power, charge, boostKey }: Pick<Hud, 'power' | 'charge'> & { boostKey: string }) {
  const full = Math.round(charge * 100);
  const key = keyName(boostKey);
  return (
    <div className={`power power-${power}`}>
      <div className="power-top"><span className="tag">SMIDGE POWER</span><PixelText text={`${full}%`} /></div>
      {/* Screen readers get steps of 10, and only two spoken messages: ready and started */}
      <div className="power-bar" role="meter" aria-label="Smidge Power" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(full / 10) * 10}>
        <div className="power-empty" style={{ transform: `scaleX(${1 - charge})` }} />
        <i className="power-mark" style={{ left: `${POWER.needs * 100}%` }} />
      </div>
      <div className="power-say" aria-hidden="true">
        {power === 'ready' ? <><PixelText text="Ready" /><kbd>{key}</kbd></> : power === 'active' ? <PixelText text={`×${POWER.times} points`} /> : `Ready at ${POWER.needs * 100}%`}
      </div>
      <span className="unseen" role="status">{power === 'ready' ? `Smidge Power ready. Press ${key}` : power === 'active' ? 'Double points' : ''}</span>
    </div>
  );
});

export function HudView({ game }: { game: Game }) {
  const h = useStore(game.hud);
  const { boostKey, powerGlow } = useStore(game.ui).settings;
  const [old] = useState(h); // coming back from the settings must not repeat old messages
  const fill = h.multiplier === 4 ? 10 : h.combo % 10;
  return (
    <div className={`hud glow-${powerGlow}`}>
      {h.progress !== null && <div className="song-progress" role="progressbar" aria-label="Song progress" aria-valuenow={Math.floor(h.progress * 10) * 10}><i style={{ transform: `scaleX(${h.progress})` }} /></div>}
      <div className="hud-left">
        <div className="hud-score">
          <span className="tag">SCORE</span>
          <PixelText text={h.score.toLocaleString('en-US')} />
          <div className={`multi multi-${h.multiplier}`}>
            <PixelText text={`×${h.multiplier}`} />
            <div className="ticks" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < fill ? 'on' : ''} />)}</div>
            {h.power === 'active' && <span className="extra"><PixelText text={`×${POWER.times}`} /></span>}
          </div>
        </div>
        <PowerMeter power={h.power} charge={h.charge} boostKey={boostKey} />
      </div>
      <div className="hud-side"><div className="hud-right">
        <div><span className="tag">ACCURACY</span><PixelText text={percent(h.accuracy)} /></div>
        <div><span className="tag">DIFFICULTY</span><span className="hud-level" style={{ color: RULES[h.difficulty].color }}><PixelText text={RULES[h.difficulty].name} /></span></div>
        {h.progress !== null && <div className={`hud-clean ${h.clean}`} aria-hidden={!h.clean}><span className="tag">SO FAR</span><b>{h.clean === 'perfect' ? 'All Perfect' : 'Full combo'}</b></div>}
      </div>
        {h.recap && h.recapId !== old.recapId && <Replay id={h.recapId} frames={RECAP} ms={5000} hide className="recap"><p role="status">{h.recap}</p></Replay>}</div>
      <div className="hud-combo">
        <div className="judge-slot">{h.judgment && h.hitId !== old.hitId && (
          <Replay id={h.hitId} frames={POP} ms={650} hide className={`judge judge-${h.judgment}`}>
            <PixelText text={h.judgment === 'miss' ? 'Miss' : `${h.judgment}!`} />
            <small>{h.points > 0 && <span className={h.power === 'active' ? 'earned double' : 'earned'}><PixelText text={`+${h.points}`} /></span>}{h.timing}</small>
          </Replay>
        )}</div>
        <div className={`combo ${h.combo >= 100 ? 'hot' : h.combo >= 50 ? 'warm' : ''}`}>
          <Replay id={h.combo} frames={BUMP} ms={140} className="combo-number"><PixelText text={String(h.combo)} /></Replay>
          <span className="tag">COMBO</span>
        </div>
      </div>
      {h.banner && h.bannerId !== old.bannerId && <div className="banner-place"><Replay id={h.bannerId} frames={BANNER} ms={2600} hide className="banner"><PixelText text={h.banner} /><p>{h.note}</p></Replay></div>}
      <div className="hud-hint"><kbd>ESC</kbd> pause</div>
    </div>
  );
}
