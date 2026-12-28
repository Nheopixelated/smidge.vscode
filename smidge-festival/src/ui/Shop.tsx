// The shop: other hats, colors and accessories every day, and the closet with everything you own.
// Rest on something to see it on Smidge.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { balance } from '../game/coins';
import type { Game } from '../game/Game';
import { countdown, daysUntil, PRICES, rarityOf, shopOn } from '../game/shop';
import { useStore } from '../game/store';
import type { Block } from '../scene/blocks';
import { bodyBlocks, DEFAULT_OUTFIT, findItem, ITEMS, type Item, type Skin, type Slot } from '../smidge/outfits';
import { Coins } from './Coins';
import { PixelText } from './PixelText';
import { Back, Head } from './Screens';

type Tab = 'today' | 'mine' | 'all';
const TABS: [Tab, string][] = [['today', 'Today'], ['mine', 'My closet'], ['all', 'Everything']];
const KINDS: [Slot, string][] = [['hat', 'Hats'], ['color', 'Colors'], ['face', 'For his face'], ['body', 'For his body']];
const SPARKS = [0, 1, 2, 3, 4, 5, 6, 7];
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

// Only this part is drawn again each second. Always worked out from the clock, so sleep can't make it wrong
function Sign({ game }: { game: Game }) {
  const [left, setLeft] = useState(() => countdown(game.shopResets - Date.now()));
  useEffect(() => {
    const timer = setInterval(() => setLeft(countdown(game.shopResets - Date.now())), 200);
    return () => clearInterval(timer);
  }, [game]);
  return (
    <div className="shop-sign">
      <p>New items in <b role="timer" aria-live="off">{left}</b></p>
      <small>Every day at {new Date(game.shopResets).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} your time</small>
    </div>
  );
}

export const ShopScreen = ({ game }: { game: Game }) => {
  const { purse, settings: { outfit } } = useStore(game.ui);
  const { day, buying, sold, soldId, news } = useStore(game.shop);
  const [tab, setTab] = useState<Tab>('today');
  const [at, setAt] = useState<Item | null>(null); // the item Smidge shows now
  const [asked, setAsked] = useState({ id: '', day: 0 }); // the item you pressed once. The second press buys it
  const [first] = useState({ day, soldId }); // how it was when you came in
  const box = useRef<HTMLDivElement>(null);
  const coins = balance(purse);
  const feats = game.feats;
  const today = useMemo(() => { const { featured, regular } = shopOn(day); return { featured: featured.map((id) => findItem(id)!), regular: regular.map((id) => findItem(id)!) }; }, [day]);
  const back = useMemo(() => Object.fromEntries(ITEMS.map((i) => [i.id, daysUntil(i.id, day)])), [day]);
  const sure = asked.day === day ? asked.id : ''; // new items: the question is off the table

  const look = (item: Item | null) => {
    if (item === at) return;
    setAt(item); setAsked({ id: '', day }); game.tryOn(item);
    if (news) game.shop.set({ news: '' });
  };
  useEffect(() => () => { game.tryOn(null); game.shop.set({ news: '' }); }, [game]); // leaving puts his own clothes back on

  // The clock is checked all the time, and at once when you come back to the tab
  useEffect(() => {
    const tick = () => game.tickShop();
    tick();
    const timer = setInterval(tick, 200);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); window.removeEventListener('focus', tick); };
  }, [game]);
  // New items: the old cards are gone, so go to the first new one if you were on a card
  useLayoutEffect(() => {
    if (day === first.day || tab !== 'today') return;
    if (at && back[at.id] !== 0) look(null);
    if (!document.activeElement || document.activeElement === document.body) box.current!.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
  }, [day]);

  const press = (item: Item) => {
    look(item);
    if (game.owns(item)) { game.click(outfit[item.slot] !== item.id); game.wear(item); return; }
    if (back[item.id] !== 0 || coins < item.price || buying) return game.click(false);
    if (sure !== item.id) { game.click(); return setAsked({ id: item.id, day }); }
    setAsked({ id: '', day });
    game.buy(item);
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

  const worn = (item: Item) => outfit[item.slot] === item.id && game.owns(item);
  const wait = (n: number) => (n === 1 ? 'Back tomorrow' : `Back in ${n} days`);
  const state = (item: Item) => {
    if (buying === item.id) return <span className="shop-sure">Buying...</span>;
    if (worn(item)) return <span className="shop-on">Wearing</span>;
    if (game.owns(item)) return <span className="shop-yours">Owned</span>;
    if (sure === item.id) return <span className="shop-sure">Buy it?</span>;
    if (item.goal) return <span className="shop-goal">{Math.min(item.goal.need, item.goal.have(feats))} of {item.goal.need}</span>;
    if (back[item.id] !== 0) return <span className="shop-later">{wait(back[item.id]!)}</span>;
    return <><Coins n={item.price} />{tab === 'all' && <span className="shop-here">In the shop today</span>}</>;
  };
  const help = () => {
    if (news) return news;
    if (!at) return tab === 'today' ? 'Rest on something to see it on Smidge.' : tab === 'mine' ? 'Everything here is yours. Press something to wear it.' : 'Everything there is, and when you can get it.';
    if (worn(at)) return at.id === DEFAULT_OUTFIT.color ? 'Smidge wears this now.' : 'Press again to take it off.';
    if (game.owns(at)) return 'This is yours. Press to wear it.';
    if (at.goal) return `Can't be bought. ${at.goal.text} to get it (${Math.min(at.goal.need, at.goal.have(feats))} of ${at.goal.need}).`;
    if (back[at.id] !== 0) return `Not in the shop today. ${wait(back[at.id]!)} for ${at.price} coins.`;
    if (buying === at.id) return 'One moment...';
    if (coins < at.price) return `You need ${(at.price - coins).toLocaleString('en-US')} more coins. Finish songs to earn them.`;
    return sure === at.id ? `Press once more to buy it for ${at.price} coins.` : `Press to buy it for ${at.price} coins.`;
  };

  // kind: a big card, a card of today, or a small one in a list
  const card = (item: Item, kind: 'big' | 'day' | 'small', isFirst: boolean) => {
    const rarity = PRICES[item.id] ? rarityOf(item.price) : 'Special';
    return (
      <button key={item.id} className={`shop-item shop-${kind} r-${rarity.toLowerCase()} ${sure === item.id ? 'sure' : ''}`} data-first={isFirst || undefined} data-item={item.id} aria-current={at === item || undefined}
        onFocus={() => look(item)} onMouseMove={(e) => e.currentTarget.focus({ preventScroll: true })} onClick={() => press(item)}>
        <Picture item={item} />
        <span className="shop-text">{kind === 'big' ? <PixelText text={item.name} /> : <b>{item.name}</b>}<small className="shop-rarity">{rarity}</small></span>
        {kind !== 'small' && <span className="shop-about">{item.about}</span>}
        <span className="shop-state">{state(item)}</span>
        {sold === item.id && soldId > first.soldId && <i className="shop-pop" key={soldId} aria-hidden="true">{SPARKS.map((n) => <i key={n} />)}</i>}
      </button>
    );
  };
  const lists = KINDS.map(([slot, name]) => ({ name, items: ITEMS.filter((i) => i.slot === slot && (tab === 'all' || game.owns(i))) }));
  const top = lists.find((l) => l.items.length)?.items[0];

  return (
    <div className="songs shop" ref={box}>
      <div className="songs-top"><Head title="Shop" /><div className="shop-purse"><Coins n={coins} /><small>Smidge Coins</small></div></div>
      <div className="speeds" role="group" aria-label="What to look at">{TABS.map(([id, name]) => (
        <button key={id} className="speed shop-tab" aria-pressed={tab === id} onClick={() => { game.click(); setTab(id); look(null); }}><b>{name}</b></button>
      ))}</div>
      {tab === 'today' ? (
        <div className="shop-items shop-today">
          <Sign game={game} />
          <div className="shop-shelf" key={day} role="group" aria-label="In the shop today">
            {today.featured.map((item, i) => card(item, 'big', i === 0))}
            {today.regular.map((item, i) => card(item, 'day', i === 0 && !today.featured.length))}
          </div>
        </div>
      ) : (
        <div className="shop-items" key={tab}>{lists.map(({ name, items }) => (
          <section key={name}><h2>{name}</h2>
            {items.length ? <div className="shop-list" role="group" aria-label={name}>{items.map((item) => card(item, 'small', item === top))}</div> : <p className="shop-none">Nothing here yet.</p>}
          </section>
        ))}</div>
      )}
      <div className="shop-foot"><Back game={game} />
        <div role="status">{at && <PixelText text={at.name} />}
          {game.stage.canDress ? <p className={news ? 'shop-news' : ''}>{at && tab !== 'today' && !news && <>{at.about} </>}{help()}</p> : <p>Your own Smidge can't wear these. They only fit the block Smidge.{news && ` ${news}`}</p>}</div></div>
      <p className="unseen" role="status">{day !== first.day && 'The shop has new items.'}</p>
    </div>
  );
};
