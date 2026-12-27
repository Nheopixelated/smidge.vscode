import { useEffect, useState, type ReactNode } from 'react';
import { DIFFICULTIES, RULES } from '../game/difficulty';
import type { Game } from '../game/Game';
import { useStore } from '../game/store';
import { bindControl, canBind, DEFAULTS, HIGHWAY_PRESETS, keyName, NOTE_PRESETS, type Effects, type Moves, type PowerGlow, type SmidgeMode } from '../settings';
import { percent } from './Hud';
import { PixelText } from './PixelText';

type P = { game: Game };

function Item({ game, label, note, onClick, first, color, children }: P & { label: string; note?: string; onClick: () => void; first?: boolean; color?: string; children?: ReactNode }) {
  return (
    <button className="item" data-first={first || undefined} style={color ? { ['--tint' as string]: color } : undefined}
      onClick={() => { game.click(); onClick(); }} onMouseEnter={(e) => e.currentTarget.focus({ preventScroll: true })}>
      <PixelText text={label} />
      {note && <span className="item-note">{note}</span>}
      {children}
    </button>
  );
}
const Head = ({ title }: { title: string }) => <h1 className="head"><PixelText text={title} /></h1>;
const Logo = () => <h1 className="logo"><PixelText text="Smidge" className="logo-a" /><PixelText text="Festival" className="logo-b" /></h1>;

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
  <div className="column">
    <Logo />
    <nav className="items">
      <Item game={game} first label="Play" onClick={() => game.go('play')} />
      <Item game={game} label="Customize" onClick={() => game.go('customize')} />
      <Item game={game} label="Settings" onClick={() => game.go('settings', 'main')} />
      <Item game={game} label="How to play" onClick={() => game.go('help')} />
    </nav>
  </div>
);

export const Play = ({ game }: P) => {
  const { bests } = useStore(game.ui);
  return (
    <div className="column">
      <Head title="Play" />
      <nav className="items">
        {DIFFICULTIES.map((d, i) => (
          <Item key={d} game={game} first={i === 0} label={RULES[d].name} note={RULES[d].blurb} color={RULES[d].color} onClick={() => game.play(d)}>
            <span className="best">{bests[d] ? `Best ${bests[d].score.toLocaleString('en-US')} · ${percent(bests[d].accuracy)}` : 'Not played yet'}</span>
          </Item>
        ))}
      </nav>
      <Back game={game} />
    </div>
  );
};

const Back = ({ game, to = 'main', first }: P & { to?: 'main' | 'back'; first?: boolean }) => (
  <button className="small-button back" data-first={first || undefined} onClick={() => { game.click(false); game.go(to === 'back' ? game.ui.get().back : 'main'); }}>Back</button>
);

export const Paused = ({ game }: P) => (
  <div className="column center">
    <Head title="Paused" />
    <nav className="items">
      <Item game={game} first label="Resume" onClick={() => game.resume()} />
      <Item game={game} label="Restart" onClick={() => game.restart()} />
      <Item game={game} label="Settings" onClick={() => game.go('settings', 'paused')} />
      <Item game={game} label="Main menu" onClick={() => game.finish()} />
    </nav>
  </div>
);

export const ResultsScreen = ({ game }: P) => {
  const { results: r, settings } = useStore(game.ui);
  const [fixed, setFixed] = useState(false);
  if (!r) return null;
  const hits = r.counts.perfect + r.counts.great + r.counts.good;
  const wanted = Math.max(-250, Math.min(250, settings.offset + r.offset));
  return (
    <div className="column results">
      <Head title={r.newBest ? 'New best!' : 'Nice run!'} />
      <div className="final"><PixelText text={r.score.toLocaleString('en-US')} /><span style={{ color: RULES[r.difficulty].color }}>{RULES[r.difficulty].name}</span></div>
      <dl className="facts">
        <div><dt>Accuracy</dt><dd>{percent(r.accuracy)}</dd></div>
        <div><dt>Best combo</dt><dd>{r.combo}</dd></div>
        <div className="j-perfect"><dt>Perfect</dt><dd>{r.counts.perfect}</dd></div>
        <div className="j-great"><dt>Great</dt><dd>{r.counts.great}</dd></div>
        <div className="j-good"><dt>Good</dt><dd>{r.counts.good}</dd></div>
        <div className="j-miss"><dt>Miss</dt><dd>{r.counts.miss}</dd></div>
        {r.boosts > 0 && <div className="j-power"><dt>Smidge Power</dt><dd>+{r.boostPoints.toLocaleString('en-US')} points, used {r.boosts === 1 ? 'once' : `${r.boosts} times`}</dd></div>}
      </dl>
      {hits >= 25 && Math.abs(r.offset) >= 12 && (fixed ? <p className="tip">Timing fixed. The next run will feel closer to the music.</p> : (
        <p className="tip">You press about {Math.abs(r.offset)} ms {r.offset > 0 ? 'late' : 'early'} on average.{' '}
          <button className="small-button" onClick={() => { game.change({ offset: wanted }); setFixed(true); }}>Fix my timing</button></p>
      ))}
      <nav className="items">
        <Item game={game} first label="Play again" onClick={() => game.play(r.difficulty)} />
        <Item game={game} label="Main menu" onClick={() => game.go('main')} />
      </nav>
    </div>
  );
};

export const Help = ({ game }: P) => {
  const { settings } = useStore(game.ui);
  return (
    <div className="column wide">
      <Head title="How to play" />
      <div className="keys-row">{settings.keys.map((k, i) => <kbd key={k} className="lane-key" style={{ ['--tint' as string]: settings.noteColors[i] }}>{keyName(k)}</kbd>)}
        <span className="power-key"><kbd className="lane-key">{keyName(settings.boostKey)}</kbd>Smidge Power</span></div>
      <dl className="rules">
        <div><dt>Tap</dt><dd>Notes ride down the highway. Press a lane's key when its note reaches the glowing pad.</dd></div>
        <div><dt>Hold</dt><dd>Notes with a long tail earn extra points for as long as you hold the key.</dd></div>
        <div><dt>Double</dt><dd>Two notes joined by a white line are pressed together.</dd></div>
        <div><dt>Combo</dt><dd>Every 10 notes in a row raises your multiplier, up to ×4. A miss sets it back to ×1.</dd></div>
        <div><dt>Smidge Power</dt><dd>Good hits fill the Smidge Power bar. When it is half full or more, press <kbd>{keyName(settings.boostKey)}</kbd> for double points until it runs out.</dd></div>
        <div><dt>No game over</dt><dd>The music never ends and you can't fail. Press Esc when you want to stop, and choose Main Menu to see your results.</dd></div>
        <div><dt>Hard and Expert</dt><dd>Pressing a key when no note is near also breaks your combo.</dd></div>
      </dl>
      <Back game={game} first />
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
  <Choice<PowerGlow> label="Smidge Power glow" hint="Only the light. The meter always shows" value={useStore(game.ui).settings.powerGlow} options={[['off', 'Off'], ['soft', 'Soft'], ['full', 'Full']]} onChange={(powerGlow) => game.change({ powerGlow })} />
);

function KeyRow({ game }: P) {
  const { settings } = useStore(game.ui);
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
      <div className="stack"><div className="keys-row">{settings.keys.map((k, i) => (
        <button key={i} data-first={i === 0 || undefined} className={`lane-key ${waiting === i ? 'waiting' : ''}`} style={{ ['--tint' as string]: settings.noteColors[i] }}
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

function NoteColors({ game }: P) {
  const { settings } = useStore(game.ui);
  return (
    <Row label="Note colors" hint="One for each lane">
      <div className="stack">
        <div className="presets">{Object.entries(NOTE_PRESETS).map(([name, colors]) => (
          <button key={name} className="preset" aria-pressed={colors.join() === settings.noteColors.join()} onClick={() => game.change({ noteColors: [...colors] })}>
            <span className="dots">{colors.map((c) => <i key={c} style={{ background: c }} />)}</span>{name}</button>
        ))}</div>
        <div className="swatches">{settings.noteColors.map((c, i) => <input key={i} type="color" aria-label={`Lane ${i + 1} color`} value={c}
          onChange={(e) => game.change({ noteColors: game.settings.noteColors.map((old, l) => (l === i ? e.target.value : old)) })} />)}</div>
      </div>
    </Row>
  );
}

function HighwayColors({ game }: P) {
  const { settings: s } = useStore(game.ui);
  return (
    <Row label="Highway colors" hint="Road and lines">
      <div className="stack">
        <div className="presets">{Object.entries(HIGHWAY_PRESETS).map(([name, [road, lines]]) => (
          <button key={name} className="preset" aria-pressed={road === s.highway && lines === s.lines} onClick={() => game.change({ highway: road, lines })}>
            <span className="dots"><i style={{ background: road }} /><i style={{ background: lines }} /></span>{name}</button>
        ))}</div>
        <div className="swatches">
          <input type="color" aria-label="Road color" value={s.highway} onChange={(e) => game.change({ highway: e.target.value })} />
          <input type="color" aria-label="Line color" value={s.lines} onChange={(e) => game.change({ lines: e.target.value })} />
        </div>
      </div>
    </Row>
  );
}

export const SettingsScreen = ({ game }: P) => {
  const { settings: s } = useStore(game.ui);
  return (
    <div className="column wide">
      <Head title="Settings" />
      <div className="panel">
        <KeyRow game={game} />
        <Slider label="Note speed" hint="Faster notes are more spread out" min={1} max={10} step={0.5} value={s.noteSpeed} show={String(s.noteSpeed)} onChange={(noteSpeed) => game.change({ noteSpeed })} />
        <Slider label="Music volume" min={0} max={1} step={0.05} value={s.music} show={`${Math.round(s.music * 100)}%`} onChange={(music) => game.change({ music })} />
        <Slider label="Sound effects volume" min={0} max={1} step={0.05} value={s.sfx} show={`${Math.round(s.sfx * 100)}%`} onChange={(sfx) => { game.change({ sfx }); game.click(); }} />
        <Slider label="Hit timing offset" hint="Raise it if you keep getting LATE" min={-250} max={250} step={1} value={s.offset} show={`${s.offset > 0 ? '+' : ''}${s.offset} ms`} onChange={(offset) => game.change({ offset })} />
        <Choice<SmidgeMode> label="Smidge" value={s.smidge} options={MODES} onChange={(smidge) => game.change({ smidge })} />
        <MovesRow game={game} />
        <Choice<Effects> label="Visual effects" hint="Choose Low if the game stutters" value={s.effects} options={[['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]} onChange={(effects) => game.change({ effects })} />
        <GlowRow game={game} />
        <NoteColors game={game} />
        <HighwayColors game={game} />
      </div>
      <div className="foot"><Back game={game} to="back" /><button className="small-button" onClick={() => game.change({ ...DEFAULTS, keys: [...DEFAULTS.keys], noteColors: [...DEFAULTS.noteColors] })}>Reset everything</button></div>
    </div>
  );
};

export const Customize = ({ game }: P) => {
  const { settings: s } = useStore(game.ui);
  return (
    <div className="column wide">
      <Head title="Customize" />
      <div className="panel">
        <Row label="Smidge" hint="Where Smidge performs">
          <div className="modes">{MODES.map(([id, name], i) => (
            <button key={id} data-first={i === 0 || undefined} className="mode" aria-pressed={s.smidge === id} onClick={() => { game.click(); game.change({ smidge: id }); }}>
              <strong>{name} mode</strong><span>{id === 'runner' ? 'Runs beside the notes, jumps on combos, trips on misses' : 'Sings the melody on a stage with lights and a crowd'}</span></button>
          ))}</div>
        </Row>
        <MovesRow game={game} />
        <GlowRow game={game} />
        <HighwayColors game={game} />
        <NoteColors game={game} />
      </div>
      <Back game={game} />
    </div>
  );
};
