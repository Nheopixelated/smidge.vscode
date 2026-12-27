// The shop: spend Smidge Coins on hats, colors and accessories. Rest on something to see it on Smidge.
import { useEffect, useRef, useState } from 'react';
import { balance } from '../game/coins';
import type { Game } from '../game/Game';
import { useStore } from '../game/store';
import type { Block } from '../scene/blocks';
import { bodyBlocks, DEFAULT_OUTFIT, findItem, ITEMS, type Item, type Skin, type Slot } from '../smidge/outfits';
import { Coins } from './Coins';
import { PixelText } from './PixelText';
import { Back, Head } from './Screens';

type Tab = 'hats' | 'colors' | 'extras';
const TABS: [Tab, string, Slot[]][] = [['hats', 'Hats', ['hat']], ['colors', 'Colors', ['color']], ['extras', 'Accessories', ['face', 'body']]];
const CLAY = findItem(DEFAULT_OUTFIT.color)!.skin!;
const PLAIN: Skin = { body: '#5a4a86', shade: '#43366a', light: '#7463a3', cheek: '#6f5c9c' };
const FACE: Block[] = [[-5, 7, 8.2, 2.4, 4.4, 0.8, '#1a1026'], [5, 7, 8.2, 2.4, 4.4, 0.8, '#1a1026'], [-5.6, 10, 8.6, 1.1, 1.1, 0.6, '#fff'], [4.4, 10, 8.6, 1.1, 1.1, 0.6, '#fff'], [0, 4.8, 8.2, 3.4, 1.2, 0.8, '#1a1026']];
// Which part of Smidge the picture shows: left, top (up is minus), width, height
const VIEW: Record<Slot, string> = { hat: '-19 -36 38 26', color: '-17 -23 34 24', face: '-15 -20 30 20', body: '-27 -24 54 30' };
const lift = (list: Block[], by: number, forward = 0) => list.map(([x, y, z, w, h, d, c]): Block => [x, y + by, z + forward, w, h, d, c]);

// A flat picture made from the very same blocks he wears, so it always matches
function Picture({ item }: { item: Item }) {
  const { hat, extra, skin } = item;
  const behind = extra?.behind;
  const list = [...bodyBlocks(skin ?? (item.slot === 'color' ? CLAY : PLAIN)), ...(behind || hat ? [] : FACE), ...lift(hat?.base ?? [], 18.4), ...lift(hat?.tip ?? [], 18.4 + (hat?.bend ?? 0)),
    ...(extra?.blocks ?? []), ...lift(extra?.flap ?? [], extra?.from?.[1] ?? 0, extra?.from?.[2])];
  const side = behind ? -1 : 1;
  const near = ([, , z, , , d]: Block) => z * side + d / 2;
  return (
    <svg className="shop-picture" viewBox={VIEW[item.slot]} aria-hidden="true">
      {list.sort((a, b) => near(a) - near(b)).map(([x, y, , w, h, , color], i) => <rect key={i} x={x * side - w / 2} y={-y - h} width={w} height={h} fill={color} />)}
    </svg>
  );
}

export const ShopScreen = ({ game }: { game: Game }) => {
  const { purse, settings: { outfit } } = useStore(game.ui);
  const [tab, setTab] = useState<Tab>('hats');
  const [at, setAt] = useState<Item | null>(null); // the item Smidge shows now
  const [sure, setSure] = useState(''); // id of the item you pressed once. The second press buys it
  const box = useRef<HTMLDivElement>(null);
  const coins = balance(purse);
  const slots = TABS.find(([id]) => id === tab)![2];
  const feats = game.feats;

  const look = (item: Item | null) => { if (item === at) return; setAt(item); setSure(''); game.tryOn(item); };
  useEffect(() => () => game.tryOn(null), [game]); // leaving puts his own clothes back on

  const press = (item: Item) => {
    look(item);
    if (game.owns(item)) { game.click(outfit[item.slot] !== item.id); game.wear(item); return; }
    if (item.goal || coins < item.price) return game.click(false);
    if (sure !== item.id) { game.click(); return setSure(item.id); }
    game.buy(item);
    setSure('');
  };

  // Arrow keys go to the nearest button in that direction. Runs before the arrow keys of the other menus (see App.tsx)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!step || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      const all = [...box.current!.querySelectorAll<HTMLElement>('button')];
      const middle = (x: HTMLElement) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const here = document.activeElement as HTMLElement;
      if (!all.includes(here)) return all.find((x) => x.dataset.first)?.focus();
      const [x, y] = middle(here);
      let best: HTMLElement | null = null, least = Infinity;
      for (const other of all) {
        const [ox, oy] = middle(other);
        const ahead = (ox - x) * step[0] + (oy - y) * step[1], aside = Math.abs((ox - x) * step[1]) + Math.abs((oy - y) * step[0]);
        if (ahead < 8 || (step[0] && aside > 30)) continue;
        if (ahead * 2 + aside < least) { least = ahead * 2 + aside; best = other; }
      }
      if (!best && step[0]) best = all[all.indexOf(here) + step[0]] ?? null; // at the end of a row, on to the next one
      if (!best) return;
      best.focus({ preventScroll: true });
      best.scrollIntoView({ block: 'nearest' });
      game.click();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [game]);

  const state = (item: Item) => {
    if (outfit[item.slot] === item.id && game.owns(item)) return <span className="shop-on">Wearing</span>;
    if (game.owns(item)) return <span className="shop-yours">Yours</span>;
    if (item.goal) return <span className="shop-goal">{item.goal.have(feats)} of {item.goal.need}</span>;
    return <Coins n={item.price} />;
  };
  const help = () => {
    if (!at) return 'Rest on something to see it on Smidge.';
    if (outfit[at.slot] === at.id && game.owns(at)) return at.id === DEFAULT_OUTFIT.color ? 'Smidge wears this now.' : 'Press again to take it off.';
    if (game.owns(at)) return 'This is yours. Press to wear it.';
    if (at.goal) return `Can't be bought. ${at.goal.text} to get it (${Math.min(at.goal.need, at.goal.have(feats))} of ${at.goal.need}).`;
    if (coins < at.price) return `You need ${(at.price - coins).toLocaleString('en-US')} more coins. Finish songs to earn them.`;
    return sure === at.id ? `Press once more to buy it for ${at.price} coins.` : `Press to buy it for ${at.price} coins.`;
  };

  return (
    <div className="songs shop" ref={box}>
      <div className="songs-top"><Head title="Shop" /><div className="shop-purse"><Coins n={coins} /><small>Smidge Coins</small></div></div>
      <div className="speeds" role="group" aria-label="What to look at">{TABS.map(([id, name]) => (
        <button key={id} className="speed shop-tab" aria-pressed={tab === id} onClick={() => { game.click(); setTab(id); look(null); }}><b>{name}</b></button>
      ))}</div>
      <div className="shop-items" role="group" aria-label="Items">{ITEMS.filter((i) => slots.includes(i.slot)).map((item, i) => (
        <button key={item.id} className={`shop-item ${sure === item.id ? 'sure' : ''}`} data-first={i === 0 || undefined} data-item={item.id} aria-current={at === item || undefined}
          onFocus={() => look(item)} onMouseMove={(e) => e.currentTarget.focus({ preventScroll: true })} onClick={() => press(item)}>
          <Picture item={item} /><b>{item.name}</b>{sure === item.id ? <span className="shop-sure">Buy it?</span> : state(item)}</button>
      ))}</div>
      <div className="shop-foot"><Back game={game} />
        <div role="status">{at && <PixelText text={at.name} />}<p>{game.stage.canDress ? help() : 'Your own Smidge can\'t wear these. They only fit the block Smidge.'}</p></div></div>
    </div>
  );
};
