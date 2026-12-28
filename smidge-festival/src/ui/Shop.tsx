// The shop: other hats, colors and accessories every day. What you own hangs in the dressing room (Dress.tsx).
// Rest on something to see it on Smidge.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { balance } from '../game/coins';
import type { Game } from '../game/Game';
import { countdown, daysUntil, PRICES, rarityOf, shopOn } from '../game/shop';
import { useStore } from '../game/store';
import type { Block } from '../scene/blocks';
import { bodyBlocks, DEFAULT_OUTFIT, findItem, ITEMS, skinOf, type Item, type Outfit, type Skin, type Slot } from '../smidge/outfits';
import { Coins, smidgets } from './Coins';
import { useCount } from './count';
import { PixelText } from './PixelText';
import { Keeper, type Mood } from './shelves';
import { Back, Head } from './Screens';
import './shop.css';

type Tab = 'today' | 'all';
const TABS: [Tab, string][] = [['today', 'Today'], ['all', 'Everything']];
const KINDS: [Slot, string][] = [['hat', 'Hats'], ['color', 'Colors'], ['face', 'For his face'], ['body', 'For his body']];
const PAID = [0, 1, 2, 3]; // the coins that drop on what you buy
const GEM = 'M2 0h3v1h1v1h1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h1v-1h1z';
const CLAY = findItem(DEFAULT_OUTFIT.color)!.skin!;
const PLAIN: Skin = { body: '#8579a8', shade: '#64588a', light: '#a094c2', cheek: '#a08ab8' }; // the shop dummy that shows hats and glasses
const FACE: Block[] = [[-5, 7, 8.2, 2.4, 4.4, 0.8, '#1a1026'], [5, 7, 8.2, 2.4, 4.4, 0.8, '#1a1026'], [-5.6, 10, 8.6, 1.1, 1.1, 0.6, '#fff'], [4.4, 10, 8.6, 1.1, 1.1, 0.6, '#fff'], [0, 4.8, 8.2, 3.4, 1.2, 0.8, '#1a1026']];
const FROM: Record<Slot, number> = { hat: 12, color: -0.5, face: 1.5, body: -2 }; // how low the picture goes. It ends right above the item, so everything is as big as it can be
const lift = (list: Block[], by: number, forward = 0) => list.map(([x, y, z, w, h, d, c]): Block => [x, y + by, z + forward, w, h, d, c]);

// The wall behind an item, in big pixels. Every rarity has its own shape, so it is never only a color
const WALL_W = 40, WALL_H = 20;
const wall = (lit: (x: number, y: number) => boolean) => {
  let d = '';
  for (let y = 0; y < WALL_H; y++) for (let x = 0; x < WALL_W; x++) if (lit(x + 0.5 - WALL_W / 2, y + 0.5)) { let n = 1; while (x + n < WALL_W && lit(x + n + 0.5 - WALL_W / 2, y + 0.5)) n++; d += `M${x} ${y}h${n}v1h-${n}z`; x += n; }
  return d;
};
const STARS = [[-15, 4], [-10, 11], [12, 3], [16, 10], [-17, 14], [9, 13]];
const WALLS: Record<string, string> = {
  common: wall((x, y) => y > 8 && Math.abs(x) < 7 + Math.floor((y - 8) / 3) * 3),
  rare: wall((x, y) => Math.hypot(x, y - 11) < 9.6),
  epic: wall((x, y) => { const d = Math.abs(x) + Math.abs(y - 11); return d < 11 || (d > 13 && d < 15) || (d > 19 && d < 21); }),
  legendary: wall((x, y) => Math.floor((Math.atan2(19 - y, x) / Math.PI) * 13) % 2 === 0),
  special: wall((x, y) => Math.hypot(x, y - 11) < 8 || STARS.some(([sx, sy]) => Math.abs(x - sx - 0.5) + Math.abs(y - sy - 0.5) < 1.5))
};
export const Wall = ({ rarity }: { rarity: string }) => <svg className="shop-wall" viewBox={`0 0 ${WALL_W} ${WALL_H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" shapeRendering="crispEdges"><path d={WALLS[rarity]} fill="currentColor" /></svg>;
const Flag = () => <svg className="shop-flag" viewBox="0 0 11 15" aria-hidden="true" shapeRendering="crispEdges"><path d="M0 0h11v15h-2v-1h-2v-1h-3v1h-2v1h-2z" fill="var(--stamp)" /><path d="M5 3h1v2h3v1h-1v1h-1v1h1v2h-1v-1h-3v1h-1v-2h1v-1h-1v-1h-1v-1h3z" fill="var(--cream)" /></svg>; // the two big ones are the stars of the day
export const Check = () => <svg viewBox="0 0 8 7" aria-hidden="true" shapeRendering="crispEdges"><path d="M7 0h1v2h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-2h1v1h1v1h1v-1h1v-1h1v-1h1v-1h1z" fill="currentColor" /></svg>;
export const Gem = () => <svg viewBox="0 0 7 6" aria-hidden="true" shapeRendering="crispEdges"><path d={GEM} fill="currentColor" /></svg>;
const Bar = ({ have, need }: { have: number; need: number }) => <i className="shop-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (have / need) * 100)}%` }} /></i>;

// A flat picture made from the very same blocks he wears, so it always matches
function Picture({ item }: { item: Item }) {
  const { hat, extra, skin } = item;
  const behind = extra?.behind;
  const list = [...bodyBlocks(skin ?? (item.slot === 'color' ? CLAY : PLAIN)), ...(behind || hat ? [] : FACE), ...lift(hat?.base ?? [], 18.4), ...lift(hat?.tip ?? [], 18.4 + (hat?.bend ?? 0)),
    ...(extra?.blocks ?? []), ...lift(extra?.flap ?? [], extra?.from?.[1] ?? 0, extra?.from?.[2])];
  const side = behind ? -1 : 1;
  const near = ([, , z, , , d]: Block) => z * side + d / 2;
  const top = Math.max(...list.map(([, y, , , h]) => y + h)) + 1, wide = Math.max(...list.map(([x, , , w]) => Math.abs(x) + w / 2)) + 1, high = Math.max(17, top - FROM[item.slot]);
  return (
    <svg className="shop-picture" viewBox={`${-wide} ${-FROM[item.slot] - high} ${wide * 2} ${high}`} preserveAspectRatio="xMidYMax" aria-hidden="true">
      {list.sort((a, b) => near(a) - near(b)).map(([x, y, , w, h, , color], i) => <rect key={i} x={x * side - w / 2} y={-y - h} width={w} height={h} fill={color} />)}
    </svg>
  );
}

// Smidge in a whole outfit, out of the same blocks. `close`: the part that matters, so it can be big
export function Wearing({ outfit, close }: { outfit: Outfit; close?: Slot }) {
  const hat = findItem(outfit.hat)?.hat, body = findItem(outfit.body)?.extra, face = findItem(outfit.face)?.extra, side = close === 'body' && body?.behind ? -1 : 1;
  const list = [...bodyBlocks(skinOf(outfit)), ...FACE, ...lift(hat?.base ?? [], 18.4), ...lift(hat?.tip ?? [], 18.4 + (hat?.bend ?? 0)), ...[face, body].flatMap((e) => [...(e?.blocks ?? []), ...lift(e?.flap ?? [], e?.from?.[1] ?? 0, e?.from?.[2])])];
  const near = ([, , z, , , d]: Block) => z * side + d / 2, low = close === 'hat' ? 9 : close === 'face' ? 1.5 : -3, top = close === 'color' || close === 'face' || close === 'body' ? 23 : 37;
  const wide = Math.max(17, ...(close === 'body' ? list.map(([x, , , w]) => Math.abs(x) + w / 2 + 1) : []));
  return (
    <svg className="shop-picture" viewBox={`${-wide} ${-top} ${wide * 2} ${top - low}`} preserveAspectRatio="xMidYMax" aria-hidden="true">
      {list.sort((a, b) => near(a) - near(b)).map(([x, y, , w, h, , color], i) => <rect key={i} x={x * side - w / 2} y={-y - h} width={w} height={h} fill={color} />)}
    </svg>
  );
}

export const wait = (n: number) => (n === 1 ? 'Back tomorrow' : `Back in ${n} days`);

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
  const [way, setWay] = useState(''); // walking along the shop: which side the next tab comes from
  const [at, setAt] = useState<Item | null>(null); // the item Smidge shows now
  const [asked, setAsked] = useState({ id: '', day: 0 }); // the item you pressed once. The second press buys it
  const [first] = useState(day); // how it was when you came in
  const [seen, setSeen] = useState(soldId); // so the stamp doesn't come down again on another tab
  const box = useRef<HTMLDivElement>(null);
  const bought = useRef(-Infinity); // when you last bought something
  const coins = balance(purse);
  const shown = useCount(coins, 450);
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
    if (day === first || tab !== 'today') return;
    if (at && back[at.id] !== 0) look(null);
    if (!document.activeElement || document.activeElement === document.body) box.current!.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
  }, [day]);

  const press = (item: Item) => {
    look(item);
    if (game.owns(item)) { if (sold === item.id && performance.now() - bought.current < 700) return; /* one click too many while buying: keep it on */ game.click(outfit[item.slot] !== item.id); game.wear(item); return; }
    if (back[item.id] !== 0 || coins < item.price || buying) return game.click(false);
    if (sure !== item.id) { game.click(); return setAsked({ id: item.id, day }); }
    setAsked({ id: '', day });
    if (game.buy(item)) bought.current = performance.now();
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
  // What the card says about getting it, and the look that goes with it
  const state = (item: Item): [string, ReactNode] => {
    if (buying === item.id) return ['sure', <span className="shop-sure">Buying...</span>];
    if (worn(item)) return ['worn', <span className="shop-on">Wearing</span>];
    if (game.owns(item)) return ['yours', <span className="shop-yours"><Check />Owned</span>];
    if (sure === item.id) return ['sure', <span className="shop-sure">Buy it?</span>];
    if (item.goal) { const have = Math.min(item.goal.need, item.goal.have(feats)); return ['goal', <span className="shop-goal">{have} of {item.goal.need}<Bar have={have} need={item.goal.need} /></span>]; }
    if (back[item.id] !== 0) return ['away', <span className="shop-later">{wait(back[item.id]!)}</span>];
    const poor = coins < item.price;
    return [poor ? 'poor' : 'sale', <><span className="shop-price"><Coins n={item.price} />{poor && <Bar have={coins} need={item.price} />}</span>{tab === 'all' && <span className="shop-here">Now</span>}</>];
  };
  const help = () => {
    if (news) return news;
    if (!at) return tab === 'today' ? 'Rest on something to see it on Smidge.' : 'Everything there is, and when you can get it.';
    if (worn(at)) return at.id === DEFAULT_OUTFIT.color ? 'Smidge wears this now.' : 'Press again to take it off.';
    if (game.owns(at)) return 'This is yours. Press to wear it.';
    if (at.goal) return `Can't be bought. ${at.goal.text} to get it (${Math.min(at.goal.need, at.goal.have(feats))} of ${at.goal.need}).`;
    if (back[at.id] !== 0) return `Not in the shop today. ${wait(back[at.id]!)} for ${smidgets(at.price)}.`;
    if (buying === at.id) return 'One moment...';
    if (coins < at.price) return `You need ${smidgets(at.price - coins, ' more')}. Finish songs to earn them.`;
    return sure === at.id ? `Press once more to buy it for ${smidgets(at.price)}.` : `Press to buy it for ${smidgets(at.price)}.`;
  };

  const mood = (): Mood => news ? 'sorry' : !at ? 'hello' : sold === at.id && soldId > seen ? 'happy' : game.owns(at) ? 'proud' : at.goal || back[at.id] !== 0 ? 'hello' : coins < at.price ? 'sorry' : sure === at.id || buying === at.id ? 'ask' : 'hello';

  // Every item is its own box. kind: a big one, one of today, or a small one in a list
  const card = (item: Item, kind: 'big' | 'day' | 'small', isFirst: boolean) => {
    const rarity = PRICES[item.id] ? rarityOf(item.price) : 'Special', color = rarity.toLowerCase();
    const [how, says] = state(item);
    return (
      <button key={item.id} className={`shop-item shop-${kind} r-${color} is-${how} ${sure === item.id ? 'sure' : ''}`} data-first={isFirst || undefined} data-item={item.id} aria-current={at === item || undefined}
        onFocus={() => look(item)} onMouseMove={(e) => e.currentTarget.focus({ preventScroll: true })} onClick={() => press(item)}>
        <span className="shop-stage"><Wall rarity={color} /><Picture item={item} />{kind === 'big' && <Flag />}</span>
        <span className="shop-plate">
          {kind === 'big' ? <PixelText text={item.name} className="shop-name" /> : <b className="shop-name">{item.name}</b>}
          <small className="shop-rarity"><Gem />{rarity}</small>
          <span className="shop-state">{says}</span>
        </span>
        {sold === item.id && soldId > seen && <i className="shop-pop" key={soldId} aria-hidden="true">{PAID.map((n) => <i key={n} />)}<b><PixelText text="Sold" /></b></i>}
      </button>
    );
  };
  const lists = KINDS.map(([slot, name]) => { const all = ITEMS.filter((i) => i.slot === slot), yours = all.filter((i) => game.owns(i)); return { name, items: all, count: `${yours.length} of ${all.length} yours` }; });
  const top = lists[0].items[0];

  return (
    <div className="shop" ref={box}>
      <div className="shop-top"><Head title="Shop" /><div className="shop-purse"><span className="unseen">You have {coins}</span><span aria-hidden="true"><Coins n={shown} /></span><small>{coins === 1 ? 'Smidget' : 'Smidgets'}</small></div></div>
      <div className="shop-bar-row">
        <div className="tabs" role="group" aria-label="What to look at">{TABS.map(([id, name]) => (
          <button key={id} className="tab shop-tab" aria-pressed={tab === id} onClick={() => { game.click(); setWay(TABS.findIndex(([t]) => t === id) < TABS.findIndex(([t]) => t === tab) ? 'walk-left' : 'walk-right'); setTab(id); setSeen(soldId); look(null); }}>{name}</button>
        ))}<button className="tab shop-tab" onClick={() => { game.click(); game.go('dress'); }}>My closet</button></div>
        {tab === 'today' && <Sign game={game} />}
      </div>
      {tab === 'today' ? (
        <div className={`shop-items shop-today ${way}`} key={tab}>
          <div className="shop-shelf" key={day} role="group" aria-label="In the shop today">
            {today.featured.map((item, i) => card(item, 'big', i === 0))}
            {today.regular.map((item, i) => card(item, 'day', i === 0 && !today.featured.length))}
          </div>
        </div>
      ) : (
        <div className={`shop-items ${way}`} key={tab}>{lists.map(({ name, items, count }) => (
          <section key={name}><div className="shop-kind"><h2>{name}</h2><small>{count}</small></div>
            <div className="shop-list" role="group" aria-label={name}>{items.map((item) => card(item, 'small', item === top))}</div>
          </section>
        ))}</div>
      )}
      <div className="shop-foot"><Back game={game} /><Keeper mood={mood()} />
        <div className={`shop-note ${at ? 'at' : ''}`} role="status">{at && <PixelText text={at.name} />}
          {game.stage.canDress ? <p className={news ? 'shop-news' : ''}>{at && !news && <>{at.about} </>}{help()}</p> : <p>Your own Smidge can't wear these. They only fit the block Smidge.{news && ` ${news}`}</p>}</div></div>
      <p className="unseen" role="status">{day !== first && 'The shop has new items.'}</p>
    </div>
  );
};
