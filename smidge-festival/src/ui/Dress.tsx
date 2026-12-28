// Customize: the dressing room. Everything you own, to mix and match, and paint in any color you like.
// Below it hangs what you don't own yet: he tries it on while you rest on it. The last tab is the road he runs beside.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Game } from '../game/Game';
import { daysUntil, rarityOf } from '../game/shop';
import { useStore } from '../game/store';
import { findItem, ITEMS, LOOKS, sameOutfit, type Item, type Outfit, type Slot } from '../smidge/outfits';
import { Coins, smidgets } from './Coins';
import { PixelText } from './PixelText';
import { Shelf } from './shelves';
import { Back, Head, Looks } from './Screens';
import { Check, Gem, wait, Wall, Wearing } from './Shop';
import './dress.css';

type Tab = Slot | 'looks' | 'road';
const TABS: [Tab, string][] = [['color', 'Color'], ['hat', 'Hat'], ['face', 'Face'], ['body', 'Body'], ['looks', 'My looks'], ['road', 'Road']];
const NOTHING: Record<Slot, string> = { color: '', hat: 'No hat', face: 'Just his face', body: 'Nothing on' };
const PAINTS: [string, string][] = [['#e8505b', 'Red'], ['#f0913a', 'Orange'], ['#f2cf4a', 'Yellow'], ['#8ccf4d', 'Lime'], ['#3fa873', 'Green'], ['#45c4c0', 'Teal'], ['#58a6f0', 'Blue'], ['#4a5cc0', 'Navy'], ['#9a62e0', 'Purple'], ['#f27fc0', 'Pink'], ['#ece4d8', 'Cream'], ['#8d6a50', 'Brown'], ['#6a6478', 'Grey']];

const Tabs = ({ game, tab, pick }: { game: Game; tab: Tab; pick: (tab: Tab) => void }) => (
  <div className="tabs" role="group" aria-label="What to change">{TABS.map(([id, name]) => <button key={id} className="tab" aria-pressed={tab === id} onClick={() => { game.click(); pick(id); }}>{name}</button>)}</div>
);

export function DressScreen({ game }: { game: Game }) {
  const { settings: { outfit, looks } } = useStore(game.ui);
  const [tab, setTab] = useState<Tab>(game.closet);
  const [at, setAt] = useState<Item | null>(null); // the item the note is about
  const { day } = useStore(game.shop);
  const [said, setSaid] = useState('');
  const [tried, setTried] = useState<Item | null>(null); // not yours: only to see how it looks
  const open = (next: Tab) => { if (next === 'road') return game.go('customize'); game.closet = next; setTab(next); about(); };
  const all = ITEMS.filter((i) => i.slot === tab), mine = all.filter((i) => game.owns(i)), others = all.filter((i) => !game.owns(i));
  const paint = outfit.paint ?? '';

  // Drag Smidge to turn him around. A cape shows him from behind first
  const back = tab === 'body' && Boolean((tried ?? findItem(outfit.body))?.extra?.behind);
  useEffect(() => { game.tryOn(tried); }, [game, tried]);
  useEffect(() => () => game.tryOn(null), [game]);
  useEffect(() => { game.stage.turnAround = back; return () => { game.stage.turnAround = false; }; }, [game, back, tried]);
  const drag = useRef<number | null>(null);
  useEffect(() => {
    const down = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('.menu')) drag.current = e.clientX; };
    const move = (e: PointerEvent) => { if (drag.current === null) return; if (!e.buttons) { drag.current = null; return; } game.stage.twist += (e.clientX - drag.current) * 0.012; drag.current = e.clientX; };
    const up = () => { drag.current = null; };
    window.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [game]);

  const about = (item?: Item) => { setAt(item ?? null); setSaid(''); setTried(null); };
  const attempt = (item: Item) => { setAt(item); setSaid(''); setTried(item); };
  const put = (change: Partial<Outfit>, say = '') => { game.click(); setTried(null); setSaid(say); game.dressUp(change); };
  const surprise = () => {
    const from = (slot: Slot) => { const own = ITEMS.filter((i) => i.slot === slot && game.owns(i)).map((i) => i.id); if (slot !== 'color') own.push(''); return own[Math.floor(Math.random() * own.length)]; };
    let next = outfit;
    for (let i = 0; i < 8 && sameOutfit(next, outfit); i++) next = { color: from('color'), hat: from('hat'), face: from('face'), body: from('body'), paint: Math.random() < 0.7 ? PAINTS[Math.floor(Math.random() * PAINTS.length)][0] : '' };
    put(next, 'Ta-da! Press again for another one.'); game.twirl();
  };

  const card = (key: string, name: string, on: boolean, picture: Outfit, press: () => void, o: { item?: Item; first?: boolean; more?: ReactNode; close?: Slot } = {}) => {
    const rarity = o.item ? (o.item.price ? rarityOf(o.item.price) : 'Special') : '', color = rarity.toLowerCase() || 'common';
    return (
      <button key={key} className={`shop-item shop-small r-${color} ${on ? 'is-worn' : ''}`} data-first={o.first || undefined} data-item={o.item?.id} aria-pressed={on}
        onFocus={() => about(o.item)} onMouseEnter={() => about(o.item)} onClick={press}>
        <span className="shop-stage"><Wall rarity={color} /><Wearing outfit={picture} close={o.close} /></span>
        <span className="shop-plate"><b className="shop-name">{name}</b>{rarity && <small className="shop-rarity"><Gem />{rarity}</small>}{o.more}
          {on && <span className="shop-state"><span className="shop-on"><Check />On</span></span>}</span>
      </button>
    );
  };
  // Something you don't own: how to get it, in short on the tile and in a sentence in the note
  const feats = game.feats, away = (item: Item) => daysUntil(item.id, day);
  const got = (item: Item) => Math.min(item.goal!.need, item.goal!.have(feats));
  const how = (item: Item) => item.goal ? `${item.goal.text} to get it (${got(item)} of ${item.goal.need}).` : away(item) === 0 ? `In the shop today for ${smidgets(item.price)}. Press to go there.` : `${smidgets(item.price)}. ${wait(away(item)!)}.`;
  const tile = (item: Item, slot: Slot) => {
    const now = !item.goal && away(item) === 0;
    return (
      <button key={item.id} className={`dress-tile ${tried === item ? 'is-tried' : ''}`} data-other={item.id} aria-label={`${item.name}, not yours yet. ${how(item)}`}
        onFocus={() => attempt(item)} onMouseEnter={() => attempt(item)} onClick={() => { game.click(now); if (now) game.go('shop'); else attempt(item); }}>
        <Wearing outfit={{ color: slot === 'color' ? item.id : outfit.color, hat: '', face: '', body: '', ...(slot === 'color' ? {} : { paint, [slot]: item.id }) }} close={slot} />
        <b>{item.name}</b>
        {item.goal ? <small>{got(item)} of {item.goal.need}</small> : now ? <small className="now"><Coins n={item.price} /></small> : <small>{away(item) === 1 ? 'Tomorrow' : `In ${away(item)} days`}</small>}
      </button>
    );
  };

  const page = () => {
    if (tab === 'looks') return (
      <section><div className="shop-kind"><h2>My looks</h2><small>Keep what he wears now, and put it on again later</small></div>
        <div className="shop-list">{Array.from({ length: LOOKS }, (_, i) => {
          const look = looks[i];
          if (!look) return <button key={i} className="dress-more" data-first={i === 0 || undefined} onClick={() => { game.click(); game.keepLook(i); setSaid(`Saved as look ${i + 1}.`); }}><b>Empty</b><span>Save this look</span></button>;
          return <div className="dress-look" key={i}>{card(`look-${i}`, `Look ${i + 1}`, sameOutfit(look, outfit), look, () => { put(look); game.twirl(); }, { first: i === 0 })}
            <button className="dress-keep" aria-label={`Replace look ${i + 1}`} disabled={sameOutfit(look, outfit)} onClick={() => { game.click(); game.keepLook(i); setSaid(`Look ${i + 1} is now what he wears.`); }}>Replace</button></div>;
        })}</div></section>
    );
    const slot = tab as Slot, bare = { ...outfit, hat: '', face: '', body: '' }; // every card shows one thing only, on his own color
    return <>
      {slot === 'color' && <section><div className="shop-kind"><h2>Paint</h2><small>Free, in any color</small></div>
        <div className="dress-paints" role="group" aria-label="Paint">
          <button className="dress-pot none" aria-pressed={!paint} aria-label="No paint" title="No paint" onClick={() => put({ paint: '' }, 'No paint: the color of the clay itself.')} />
          {PAINTS.map(([c, name]) => <button key={c} className="dress-pot" style={{ ['--pot' as string]: c }} aria-pressed={paint === c} aria-label={name} title={name} onClick={() => put({ paint: c }, `${name} paint. The pattern stays on top.`)} />)}
          <label className={`dress-own ${paint && !PAINTS.some(([c]) => c === paint) ? 'on' : ''}`}><input type="color" aria-label="Your own color" value={paint || findItem(outfit.color)!.skin!.body} onChange={(e) => { setSaid('Your very own color.'); game.dressUp({ paint: e.target.value }); }} /><span>Your own</span></label>
        </div></section>}
      <section><div className="shop-kind"><h2>{slot === 'color' ? 'Clay and patterns' : TABS.find(([t]) => t === slot)![1]}</h2><small>{mine.length} of {all.length} yours</small></div>
        <div className="shop-list">
          {slot !== 'color' && card('nothing', NOTHING[slot], !outfit[slot], bare, () => put({ [slot]: '' }), { first: !outfit[slot], close: slot })}
          {mine.map((item) => card(item.id, item.name, outfit[slot] === item.id, { ...bare, [slot]: item.id }, () => put({ [slot]: item.id }), { item, first: outfit[slot] === item.id, close: slot }))}
        </div></section>
      {others.length > 0 && <section><div className="shop-kind"><h2>Not yours yet</h2><small>Rest on one to try it on</small></div>
        <div className="dress-tiles" role="group" aria-label="Not yours yet">{others.map((item) => tile(item, slot))}</div></section>}
    </>;
  };
  return (
    <div className="shop dress" data-grid="">
      <div className="shop-top"><Head title="Customize" /><button className="small-button" onClick={surprise}>Surprise me</button></div>
      <div className="shop-bar-row"><Tabs game={game} tab={tab} pick={open} /></div>
      <div className="shop-items" key={tab}>{page()}<Shelf id="wardrobe" /></div>
      <div className="shop-foot"><Back game={game} />
        <div className={`shop-note ${at || said ? 'at' : ''}`} role="status">{at && <PixelText text={at.name} />}
          <p>{!game.stage.canDress ? "Your own Smidge can't wear these. They only fit the block Smidge." : said || (tried ? `Only trying it on. ${how(tried)}` : at?.about) || 'Drag Smidge to turn him around.'}</p></div></div>
    </div>
  );
}

// The road tab
export const Customize = ({ game }: { game: Game }) => (
  <div className="sheet looks">
    <div className="settings-top"><Head title="Customize" /><Tabs game={game} tab="road" pick={(tab) => { if (tab === 'road') return; game.closet = tab; game.go('dress'); }} /></div>
    <div className="body" data-grid=""><Looks game={game} /></div>
    <div className="foot"><Back game={game} /></div>
  </div>
);
