// The stamp card, like the ones from a food stall: every song you finish gets its stamp. Gold means a full combo.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { DIFFICULTIES, RULES } from '../game/difficulty';
import type { Game } from '../game/Game';
import { stampCard, stamped } from '../game/stamps';
import { useStore } from '../game/store';
import { drawCover } from './covers';
import { Picture } from './Picture';
import { PixelText } from './PixelText';
import { Back, Head } from './Screens';
import './card.css';

const STAMP = 'M2 0h5v3h-1v2h3v2h-9v-2h3v-2h-1zM0 8h9v1h-9z';
export const StampIcon = () => <svg className="stamp-icon" viewBox="0 0 9 9" aria-hidden="true" shapeRendering="crispEdges"><path d={STAMP} fill="currentColor" /></svg>;

export const CardScreen = ({ game }: { game: Game }) => {
  const { songBests, settings: { songLevel, fifthLane, lastSong } } = useStore(game.ui);
  const [level, setLevel] = useState(songLevel); // looking at another card changes nothing in the song list until you pick a song
  const [at, setAt] = useState('');
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { sheet.current!.querySelector('[data-first]')?.scrollIntoView({ block: 'center' }); }, []); // in a small window the card scrolls
  const card = stampCard(songBests, level, fifthLane), { done, gold, all } = stamped(card), here = card.find((s) => s.song.id === at);
  const first = card.some((s) => s.song.id === lastSong) ? lastSong : card[0].song.id;
  return (
    <div className="sheet stamp-screen" data-grid style={{ '--level': RULES[level].color } as CSSProperties}>
      <div className="stamp-top"><Head title="Stamp card" />
        <div className="tabs" role="group" aria-label="Difficulty">{DIFFICULTIES.map((d) => (
          <button key={d} className="tab" aria-pressed={d === level} onClick={() => { game.click(); setLevel(d); }}><i className="mark" style={{ background: RULES[d].color }} /> {RULES[d].name}</button>))}</div></div>
      <div className="stamp-paper">
        <div className="stamp-count"><PixelText text={done === all ? 'Card full!' : `${done} of ${all}`} /><p>{done === all ? 'Every song finished. What a night!' : done ? 'songs finished' : 'Finish a song to get its stamp'}</p>
          {gold > 0 && <p className="stamp-gold"><i /> {gold} full combo{gold === 1 ? '' : 's'}</p>}</div>
        <div className="stamps" ref={sheet}>{card.map(({ song, grade, full }) => (
          <button key={song.id} className={`stamp ${grade ? 'has' : ''} ${full ? 'gold' : ''}`} data-first={song.id === first || undefined}
            aria-label={`${song.title}: ${grade ? `grade ${grade}${full ? ', full combo' : ''}` : 'no stamp yet'}`}
            onFocus={() => setAt(song.id)} onMouseEnter={(e) => e.currentTarget.focus({ preventScroll: true })}
            onClick={() => { game.click(); game.change({ lastSong: song.id, songLevel: level }); game.go('songs'); }}>
            <Picture id={song.id} draw={drawCover} className="cover" />{grade && <b><PixelText text={grade} /></b>}
          </button>))}</div>
      </div>
      <div className="stamp-foot"><Back game={game} to="mode" />
        {here && <p aria-hidden="true"><b>{here.song.title}</b><span>{here.grade ? `Best ${here.score.toLocaleString('en-US')}${here.full ? ' with a full combo' : ''}` : 'No stamp yet. Press to pick it'}</span></p>}</div>
    </div>
  );
};
