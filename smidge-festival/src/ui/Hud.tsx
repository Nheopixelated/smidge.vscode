import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { Game } from '../game/Game';
import { RULES } from '../game/difficulty';
import { useStore } from '../game/store';
import { PixelText } from './PixelText';

export const percent = (x: number) => `${(Math.floor(x * 1000) / 10).toFixed(1)}%`;

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const POP: Keyframe[] = [{ transform: 'scale(1.35)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.22 }, { opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 0 }];
const BUMP: Keyframe[] = [{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }];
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

export function HudView({ game }: { game: Game }) {
  const h = useStore(game.hud);
  const fill = h.multiplier === 4 ? 10 : h.combo % 10;
  return (
    <div className="hud">
      <div className="hud-score">
        <span className="tag">SCORE</span>
        <PixelText text={h.score.toLocaleString('en-US')} />
        <div className={`multi multi-${h.multiplier}`}>
          <PixelText text={`×${h.multiplier}`} />
          <div className="ticks" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < fill ? 'on' : ''} />)}</div>
        </div>
      </div>
      <div className="hud-right">
        <div><span className="tag">ACCURACY</span><PixelText text={percent(h.accuracy)} /></div>
        <div><span className="tag">DIFFICULTY</span><span className="hud-level" style={{ color: RULES[h.difficulty].color }}><PixelText text={RULES[h.difficulty].name} /></span></div>
      </div>
      <div className="hud-combo">
        <div className="judge-slot">{h.judgment && (
          <Replay id={h.hitId} frames={POP} ms={650} hide className={`judge judge-${h.judgment}`}>
            <PixelText text={h.judgment === 'miss' ? 'Miss' : `${h.judgment}!`} />
            <small>{h.timing}</small>
          </Replay>
        )}</div>
        <div className={`combo ${h.combo >= 100 ? 'hot' : h.combo >= 50 ? 'warm' : ''}`}>
          <Replay id={h.combo} frames={BUMP} ms={140} className="combo-number"><PixelText text={String(h.combo)} /></Replay>
          <span className="tag">COMBO</span>
        </div>
      </div>
      {h.banner && <div className="banner-place"><Replay id={h.bannerId} frames={BANNER} ms={2600} hide className="banner"><PixelText text={h.banner} /><p>{h.note}</p></Replay></div>}
      <div className="hud-hint"><kbd>ESC</kbd> pause</div>
    </div>
  );
}
