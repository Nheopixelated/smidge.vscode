// The boss: connects the music, the notes, your keys, the 3D stage and the screens.
import { Conductor } from '../music/conductor';
import { DEFAULT_OUTFIT, findItem, ITEMS, owns, reached, type Feats, type Item, type Outfit, type Slot } from '../smidge/outfits';
import { loadRecording } from '../music/recordings';
import { ACT_TIME } from '../smidge/motion';
import type { Act } from '../smidge/types';
import { STYLES, type Plan, type Section, type SectionKind, type SongEvent } from '../music/song';
import { findSong, type SongInfo } from '../music/songs';
import { openSong } from '../music/source';
import { Stage } from '../scene/Stage';
import { calm } from '../comfort';
import { FORCE } from '../scene/force';
import type { View } from '../scene/view';
import { cleanSaved, laneKeys, load, pickFile, save, saveFile, sendSize, type Best, type FileAnswer, type Saved, type Settings, type SongBest } from '../settings';
import { ChartWriter, type Note } from './chart';
import { FILE_NEWS } from './backup';
import { DAILY_NEEDS, dailySong, dayNumber, dayOf, endlessPay, finishDaily, payFor, refusal, type Gain, type Pay, type Refusal } from './coins';
import { DAY, resetsAt, shopDay } from './shop';
import { Till, type Answer } from './till';
import { Coach, type Lesson } from './coach';
import { bestId, lanesFor, type Lanes } from './lanes';
import { levelOf } from './levels';
import { RULES, type Difficulty } from './difficulty';
import { Input } from './input';
import { gradeOf, type Grade } from './grade';
import { paceOf } from './pace';
import { Review, soClose, type Part, type Timing } from './review';
import { accuracyOf, Judge, POINTS, POWER, type GameEvent, type Judgment } from './judge';
import { Store } from './store';

// mode: Song Select or Endless. card: the stamp card. play: Endless difficulties. songs: the song list
export type Screen = 'title' | 'main' | 'mode' | 'card' | 'play' | 'songs' | 'shop' | 'dress' | 'customize' | 'settings' | 'help' | 'credits' | 'playing' | 'paused' | 'countdown' | 'results';
// One song of an Endless run. over: false for the song you stopped in
export interface Heard { nr: number; title: string; style: string; bpm: number; accuracy: number; clean: boolean; over: boolean }
export interface Results extends Best { difficulty: Difficulty; counts: Record<Judgment, number>; offset: number; newBest: boolean; boosts: number; boostPoints: number;
  song: SongInfo | null; // the picked song, or null for Endless
  lanes: Lanes; // the results of four and five lanes are kept apart
  finished: boolean; // false when a picked song was stopped early
  grade: Grade; full: boolean; // full = full combo
  strays: number; // presses with no note near
  parts: Part[]; timing: Timing; // how each part of the song went
  close: string; // something you nearly reached
  ahead: number; // points more than your best score before this run, 0 when there was none
  dailyMissed: boolean; // it was the daily song, but not accurate enough to count
  songs: number; topBpm: number; setlist: Heard[]; // Endless: songs completed, the fastest speed reached, and how each song went
  pay: Pay | null; // Smidge Coins earned, or null when there were none
  unlocked: Item[]; // special shop items this run has just unlocked
}
export interface Ui extends Saved { intro: boolean; screen: Screen; back: Screen; results: Results | null; count: number;
  loading: string | null; // id of the picked song whose recording is being loaded
  problem: string; // shown when that failed, otherwise empty
  fileNews: string; // how it went with your save file
  focused: boolean; // Focus Mode: the game has the whole window of VS Code. Never saved
}
export interface Hud {
  score: number; combo: number; multiplier: number; accuracy: number; difficulty: Difficulty;
  judgment: Judgment | null; timing: '' | 'EARLY' | 'LATE'; hitId: number; // hitId changes every time, to restart animations
  fresh: boolean; // another judgment than the one before: only then the word is said out loud
  banner: string; note: string; bannerId: number;
  cheer: string; cheerId: number; // a few words beside the combo when it reaches a milestone
  finale: '' | 'full' | 'perfect'; // the last note is hit and none was missed
  points: number; // what the latest press earned, 0 after a miss
  power: 'filling' | 'ready' | 'active'; charge: number; // Smidge Power meter. charge is 0 to 1, in steps of 0.01
  progress: number | null; // 0 to 1 through a picked song, null in Endless
  recap: string; recapId: number; // Endless: a short message after each song
  call: '' | 'ready' | 'go'; // on the road, just before the first note
  clean: '' | 'full' | 'perfect'; // a picked song without a slip so far
  // Your best score, 0 when there is none yet. race: how far ahead of it you are, below 0 when behind.
  // In a picked song it is compared with where your best run would be after the same notes. Once your best
  // is beaten, and always in Endless, with the whole score
  best: number; race: number; beaten: boolean;
  tip: { lesson: Lesson; keys: string[] } | null; // your first song: what Smidge says right now
  song: string; title: string; about: string; seconds: number; // what is playing. Endless songs have no id and no length
}
export interface ShopState {
  day: number; // the shop you see. It never goes back while the game is open
  buying: string; // id of the item that is being bought
  sold: string; soldId: number; // the latest item you bought. soldId changes every time, to restart the sparkles
  news: string; // what went wrong with a purchase
}
const NOT_SOLD: Record<Refusal, string> = {
  day: 'The shop has new items now, so this was not sold. No Smidgets were spent.',
  coins: 'Not sold: there are not enough Smidgets. Maybe you spent some in another window.',
  owned: 'This is yours already. No Smidgets were spent.',
  clock: "Not sold: your computer's clock has changed. Close the game and open it again to buy things.",
  storage: 'This could not be saved, so it was not sold. Try it again.',
  unknown: "This can't be bought."
};

const LEAD_IN = 3.2;
export const MILESTONE = (combo: number) => combo === 25 || combo === 50 || (combo > 0 && combo % 100 === 0);
const NOTHING = [false, false, false, false, false]; // no key is down
const CHEERS: Record<Grade, Act> = { S: 'hooray', A: 'wave', B: 'wave', C: 'shrug', D: 'encourage' }; // how Smidge takes your results
const MENUS: Screen[] = ['title', 'main', 'mode', 'card', 'play', 'songs', 'shop', 'dress', 'customize', 'settings', 'help', 'credits', 'results'];
// How lively Smidge dances in each part of a song
const LIVELY: Record<SectionKind, number> = { intro: 0.3, verse: 0.5, build: 0.65, chorus: 1, break: 0.1, breakdown: 0.15, climax: 1, outro: 0.2 };
const MOVES = { gentle: 0.5, normal: 1, big: 1.3 }; // the 'Smidge moves' setting
const GLOW = { off: 0, soft: 0.45, full: 1 }; // the 'Smidge Power glow' setting
const fade = (now: number, since: number, lasts: number) => Math.max(0, 1 - (now - since) / lasts);

export class Game {
  readonly ui: Store<Ui>;
  readonly hud = new Store<Hud>({ score: 0, combo: 0, multiplier: 1, accuracy: 1, difficulty: 'easy', judgment: null, timing: '', hitId: 0, fresh: true, banner: '', note: '', bannerId: 0, cheer: '', cheerId: 0, finale: '', points: 0, power: 'filling', charge: 0, progress: null, recap: '', recapId: 0, call: '', clean: '', best: 0, race: 0, beaten: false, tip: null, song: '', title: '', about: '', seconds: 0 });
  readonly shop = new Store<ShopState>({ day: shopDay(Date.now()), buying: '', sold: '', soldId: 0, news: '' });
  private till: Till;
  readonly stage: Stage;
  conductor: Conductor | null = null; // browsers only allow sound after your first click or key
  judge = new Judge(RULES.normal);
  private chart = new ChartWriter('normal', 0);
  private charted = 0;
  private difficulty: Difficulty = 'normal';
  private lanes: Lanes = 4; // stays the same until the next song begins, also when the setting changes
  private robot = [false, false, false, false, false]; // lanes held by the menu's self-playing show
  private visible = true; // false while the tab is hidden
  private plan: Plan = {}; // what is being played
  private coach: Coach | null = null; // only until your first finished song
  private last: [Difficulty, number, Plan, AudioBuffer | null] | null = null; // the latest real run, for Restart
  private request = 0; // counts songs asked for, so a slow one can't start after you changed your mind
  // Endless: the songs written so far that are not over yet, and how you did in them
  private setlist: Heard[] = [];
  private songs: { song: number; from: Section; start: number; judged: number; good: number; strays: number; clean: boolean }[] = [];
  private songsDone = 0;
  private review = new Review();
  private topBpm = 0;
  private bestBefore = 0; // best score when this run began
  private pace: (judged: number) => number = () => 0; // where that run would be after so many notes
  private beaten = false; // the old best score is behind you
  private live = false; // true in a real run, false in the menu's self-playing show
  private pay: Pay | null = null; // what this run has earned so far
  private unlocked: Item[] = [];
  private dailyMissed = false;
  private home: Section['style'] | null = dailySong().style; // until the first song, the menus stand in the place of today's daily song
  private day = ''; // the date this run began, so a daily song that ends after midnight still counts
  private input: Input;
  private lastFrame = performance.now();
  private missAt = -99;
  private cheerAt = -99;
  private cheerSize = 1; // 0 a fist pump, 0.5 a hop, 1 with a spin
  private act: Act | null = null; // a big moment Smidge is in the middle of
  private actAt = -99;
  private energy = 0;
  private bass = 0;
  private bins = new Uint8Array(128);
  private songShown = -1;
  private countTimer = 0;
  // The melody and drum hits of the section you hear now, for Smidge's mouth and dancing
  private heard: Record<'lead' | 'kick' | 'snare', SongEvent[]> & { index: number } = { index: -1, lead: [], kick: [], snare: [] };
  private hitAt = -99;
  private bowed = false; // Smidge cheers once when the last chord rings
  private quietUntil = 0; // the results ignore keys for a moment, so a late key press can't close them
  private hitKind: Exclude<Judgment, 'miss'> = 'good';
  // These glide towards their target, so Smidge never jumps from one pose to another
  private lookBack = 1;
  private stand = 1; // no running in the menus
  private dense = 0; // 0 to 1, how close together the notes are
  private hard = 0; // seconds of a hard passage without a miss. When it is over, he looks back at you
  private phewAt = -99;
  private rest = 1; // in the menus he mostly stands about
  private still = 1;
  private lively = 0.3;
  private confidence = 0;
  private boost = 0;
  private tricky = false; // decided just before a trick could start, so one never begins halfway

  constructor(canvas: HTMLCanvasElement) {
    const saved = load();
    const { settings } = saved;
    const start: Screen = window.__FESTIVAL_START__ === 'settings' ? 'settings' : 'title';
    const intro = start === 'title' && (!location.search.includes('debug') || location.search.includes('intro')); // tests go straight to the title
    this.ui = new Store<Ui>({ ...saved, intro, screen: start, back: 'main', results: null, count: 3, loading: null, problem: '', fileNews: '', focused: false });
    this.till = new Till(saved.purse, (n, gain) => save(this.ui.get(), gain, n), (purse) => this.ui.set({ purse }), (id, refused) => this.bought(id, refused));
    this.stage = new Stage(canvas);
    this.stage.apply(settings);
    this.input = new Input(() => laneKeys(this.settings, this.lanes), (lane, at) => this.press(lane, at), (lane, at) => this.release(lane, at),
      () => ['playing', 'countdown'].includes(this.screen), () => this.settings.boostKey, (at) => this.usePower(at));

    // Holding Enter or Space must press a button once, not race through the menus
    window.addEventListener('keydown', (e) => {
      const early = this.screen === 'results' && performance.now() < this.quietUntil;
      if (((e.repeat || early) && ['Enter', 'NumpadEnter', 'Space'].includes(e.code) && this.screen !== 'playing') || (early && e.code === 'Escape')) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    window.focus(); // so your first key press reaches the game, also inside VS Code
    const wake = () => this.wake();
    window.addEventListener('pointerdown', wake, true);
    window.addEventListener('keydown', wake, true);
    const away = () => { this.input.letGo(); if (this.screen === 'playing' || this.screen === 'countdown') this.pause(); };
    window.addEventListener('blur', away);
    const seen = (visible: boolean) => {
      this.visible = visible;
      if (!visible) { away(); if (!this.live) this.conductor?.pause(); }
      else if (!this.live && this.conductor?.paused) void this.conductor.resume();
    };
    document.addEventListener('visibilitychange', () => seen(!document.hidden));
    // smidge.vscode says when its tab is hidden, and can ask an open game to show the settings
    window.addEventListener('message', (e: MessageEvent) => {
      if (e.data?.type === 'festival-visible') seen(Boolean(e.data.visible));
      if (e.data?.type === 'festival-purse') this.till.answer(e.data as Answer);
      if (e.data?.type === 'festival-file') this.filed(e.data as FileAnswer);
      // Focus Mode only changes the size of the window. A song goes on, or waits when you had to click somewhere else for it
      if (e.data?.type === 'festival-measure') sendSize(e.data.n);
      if (e.data?.type === 'festival-focus') this.ui.set({ focused: e.data.on === true });
      if (e.data?.type !== 'festival-open' || e.data.screen !== 'settings') return;
      if (this.screen === 'playing' || this.screen === 'countdown') this.pause();
      if (this.screen !== 'settings') this.go('settings', this.live ? 'paused' : 'main');
    });
    requestAnimationFrame(this.frame);
  }

  get screen() { return this.ui.get().screen; }
  get settings() { return this.ui.get().settings; }

  // ---------- Screens ----------
  go(screen: Screen, back?: Screen) {
    if (this.ui.get().loading) this.request++; // leaving while a song loads means you don't want it any more
    this.ui.set({ intro: false, screen, back: back ?? this.ui.get().back, loading: null, problem: '', fileNews: '' });
    this.mixVolumes();
  }

  // The intro has its own sound. If you pressed a key there, that was the "press any key" of the title too
  endIntro(touched: boolean) {
    this.ui.set({ intro: false });
    if (touched) { this.wake(); this.go('main'); }
  }

  private wake() {
    if (this.ui.get().intro) return;
    if (this.conductor) {
      if (this.conductor.ctx.state === 'suspended' && !this.conductor.paused) void this.conductor.ctx.resume();
      return;
    }
    this.conductor = new Conductor();
    void this.conductor.ctx.resume();
    this.show();
  }

  // The menu's background: the game quietly playing itself
  private show(song?: SongInfo, track: AudioBuffer | null = null) {
    this.live = false;
    // Previews and the menu both start at the best part: the first chorus
    const seed = song?.seed ?? Math.floor(Math.random() * 1e9), plan: Plan = { song };
    const look = openSong(seed, plan);
    let i = 0;
    while (look.section(i).kind !== 'chorus' && look.section(i).end < look.endsAt) i++;
    this.begin('normal', seed, song ? 0.15 : 0.4, plan, look.section(i).start, track);
    if (!this.visible) this.conductor!.pause();
  }

  // Song Select: hear a song from its chorus, with Smidge dancing to it. null returns to the menu music
  async preview(id: string | null) {
    const song = id ? findSong(id) : undefined;
    if (this.live || !this.conductor || this.ui.get().loading) return;
    const mine = ++this.request;
    if (this.plan.song === song) return;
    let track: AudioBuffer | null = null;
    if (song?.kind === 'recording') {
      try { track = await loadRecording(this.conductor.ctx, song.id); } catch { return; } // Play will say what is wrong
      if (mine !== this.request || this.live) return;
    }
    this.show(song, track);
  }

  private begin(difficulty: Difficulty, seed: number, leadIn: number, plan: Plan = {}, from = 0, track: AudioBuffer | null = null) {
    this.difficulty = difficulty;
    this.lanes = lanesFor(this.settings.fifthLane, plan.song);
    this.stage.setLanes(this.lanes);
    this.judge = new Judge(RULES[difficulty], (e) => this.react(e), this.lanes);
    this.chart = new ChartWriter(difficulty, seed, this.lanes);
    this.charted = 0;
    this.songShown = -1;
    this.missAt = this.cheerAt = this.hitAt = -99;
    if (this.live) this.act = null;
    this.heard.index = -1;
    this.input.letGo();
    this.plan = plan;
    if (this.live || plan.song) this.home = null;
    this.songs = [];
    this.setlist = [];
    this.review = new Review();
    this.bowed = false;
    this.songsDone = this.topBpm = 0;
    this.conductor!.start(seed, leadIn, plan, from, track, this.live || this.conductor!.paused ? 0.02 : 0.12);
    // Written right away, because the music forgets parts that are already over
    this.writeNotes(from + 12, from);
    this.mixVolumes();
    this.updateHud({ judgment: null, timing: '', difficulty, banner: '', cheer: '', finale: '', points: 0, power: 'filling', charge: 0, progress: plan.song && this.live ? 0 : null, recap: '', call: '', tip: null,
      song: plan.song?.id ?? '', title: plan.song?.title ?? 'Endless', about: plan.song ? plan.song.artist ?? STYLES[plan.song.style].name : '', seconds: plan.song?.seconds ?? 0 });
  }

  private writeNotes(until: number, from = 0) {
    const { song } = this.conductor!;
    for (let s = song.section(this.charted); s.start < until; s = song.section(++this.charted)) {
      if (this.songs.at(-1)?.song !== s.song) this.songs.push({ song: s.song, from: s, start: s.start, judged: 0, good: 0, strays: 0, clean: true });
      this.review.add(s);
      this.judge.add(this.chart.write(s).filter((n) => n.time >= from));
    }
  }

  // Endless
  play(difficulty: Difficulty, seed = Math.floor(Math.random() * 1e9)) {
    const { vibe, climb } = this.settings;
    this.run(difficulty, seed, { vibe: vibe === 'mixed' ? undefined : vibe, climb });
  }
  // Song Select
  async playSong(id: string, difficulty: Difficulty) {
    const song = findSong(id);
    if (!song || this.ui.get().loading) return;
    this.change({ lastSong: id, songLevel: difficulty });
    if (song.kind !== 'recording') return this.run(difficulty, song.seed, { song });
    this.wake();
    const mine = ++this.request;
    this.ui.set({ loading: id, problem: '' });
    let track: AudioBuffer;
    try { track = await loadRecording(this.conductor!.ctx, id); } catch {
      if (mine === this.request) this.ui.set({ loading: null, problem: `"${song.title}" could not be loaded. Try again, or pick another song.` });
      return;
    }
    if (mine !== this.request) return;
    this.run(difficulty, song.seed, { song }, track);
    if (!this.visible || !document.hasFocus()) this.pause(); // you went somewhere else while it was loading
  }

  private run(difficulty: Difficulty, seed: number, plan: Plan, track: AudioBuffer | null = null) {
    this.wake();
    clearTimeout(this.countTimer);
    this.keepBest();
    this.request++;
    this.live = true;
    this.pay = null;
    this.unlocked = [];
    this.dailyMissed = false;
    this.day = dayOf();
    this.last = [difficulty, seed, plan, track];
    this.ui.set({ screen: 'playing', results: null, loading: null, problem: '' });
    this.bestBefore = this.savedBest(difficulty, plan)?.score ?? 0;
    this.pace = this.bestBefore && plan.song ? paceOf(this.wholeSong(difficulty, seed, plan), this.bestBefore) : () => this.bestBefore;
    const { bests, songBests } = this.ui.get();
    this.coach = Object.keys(bests).length + Object.keys(songBests).length ? null : new Coach();
    this.begin(difficulty, seed, LEAD_IN, plan, 0, track);
    if (this.coach) this.perform('wave', 0.6);
    if (!track) this.conductor!.countIn(); // a recording has a beginning of its own
  }
  // Every note of a picked song
  private wholeSong(difficulty: Difficulty, seed: number, plan: Plan) {
    const source = openSong(seed, plan), chart = new ChartWriter(difficulty, seed, lanesFor(this.settings.fifthLane, plan.song));
    const notes: Note[] = [];
    for (let i = 0; source.section(i).start < source.endsAt - 1e-6; i++) notes.push(...chart.write(source.section(i)));
    return notes;
  }
  private savedBest(difficulty: Difficulty, plan: Plan): Best | undefined {
    const { bests, songBests } = this.ui.get();
    const lanes = lanesFor(this.settings.fifthLane, plan.song);
    return plan.song || lanes === 5 ? songBests[bestId(plan.song?.id ?? null, lanes)]?.[difficulty] : bests[difficulty];
  }
  restart() { if (this.last) this.run(...this.last); } // same song again
  // The key for starting over while you play. Not in Endless and not once the song is as good as finished, because that would throw away what you earned
  get canRetry() { return (this.screen === 'playing' || this.screen === 'countdown') && Boolean(this.plan.song) && !this.complete; }

  // The last chord of a picked song is ringing and there is nothing left to hit (you may still hold the last note), so it counts as finished
  private get complete() {
    if (!this.live || !this.plan.song || this.judge.notes.some((n) => n.state === 'waiting')) return false;
    return this.conductor!.sectionAt(Math.max(0, this.conductor!.songTime())).kind === 'outro';
  }

  pause() {
    clearTimeout(this.countTimer);
    this.keepBest();
    this.input.letGo();
    this.conductor!.pause();
    this.go('paused');
  }

  // 3, 2, 1, and the frozen clock starts again exactly where it stopped
  resume() {
    this.go('countdown');
    const tick = (count: number) => {
      if (count === 0) { void this.unfreeze(); return; }
      this.ui.set({ count });
      this.countTimer = window.setTimeout(() => tick(count - 1), 550);
    };
    tick(3);
  }
  private async unfreeze() {
    if (!(await this.conductor!.resume())) return; // paused again in the meantime
    this.go('playing');
    // Long notes keep going only if you are holding the key again
    for (let lane = 0; lane < this.lanes; lane++) if (!this.input.down[lane]) this.judge.release(lane, this.now());
  }

  // Saves a new best score. Runs on every pause and restart too, so a good run is never lost.
  // Picked songs only count when they are played to the end.
  private keepBest(finished = this.complete) {
    const j = this.judge;
    const { bests, songBests, purse } = this.ui.get();
    if (!this.live || !j.judged) return;
    const { song } = this.plan;
    if (song && !finished) return;
    // Endless with five lanes is kept here too
    if (song || this.lanes === 5) {
      const id = bestId(song?.id ?? null, this.lanes);
      const old: SongBest | undefined = songBests[id]?.[this.difficulty];
      if (!song && j.score <= (old?.score ?? 0)) return;
      const best: SongBest = {
        score: Math.max(old?.score ?? 0, Math.round(j.score)), accuracy: Math.max(old?.accuracy ?? 0, j.accuracy),
        combo: Math.max(old?.combo ?? 0, j.bestCombo), full: Boolean(old?.full) || j.bestCombo === j.judged
      };
      const next = { ...songBests, [id]: { ...songBests[id], [this.difficulty]: best } };
      const before = this.feats;
      this.ui.set({ songBests: next });
      if (!song) return this.store();
      if (this.pay) return this.store(); // paid already, when you paused during the last chord
      // The day is only passed on when it is new, so the same daily song pays its bonus once
      const open = song.id === dailySong(this.day).id && !(dayNumber(purse.daily.day) >= dayNumber(this.day));
      const daily = open && j.accuracy >= DAILY_NEEDS;
      this.dailyMissed = open && !daily;
      const streak = daily ? finishDaily(purse.daily, this.day).streak : 0;
      this.pay = payFor(levelOf(song.id, this.difficulty), this.difficulty, j.accuracy, j.bestCombo === j.judged, streak);
      this.earn({ coins: this.pay.total, day: daily ? this.day : undefined });
      this.unlocked = ITEMS.filter((i) => i.goal && !reached(i, before) && reached(i, this.feats));
      return;
    }
    if (j.score <= (bests[this.difficulty]?.score ?? 0)) return;
    const next = { ...bests, [this.difficulty]: { score: Math.round(j.score), accuracy: j.accuracy, combo: j.bestCombo } };
    this.ui.set({ bests: next });
    this.store();
  }

  // ---------- Coins and clothes ----------
  private store(gain?: Gain) { this.till.save(gain); }
  private earn(gain: Gain) { this.store(gain); }
  get feats(): Feats { const { songBests, purse } = this.ui.get(); return { songBests, streak: purse.daily.best }; }
  owns(item: Item) { return owns(item, this.ui.get().purse.bought, this.feats); }

  // Puts an item on, or takes it off when he wears it already
  wear(item: Item) {
    if (!this.owns(item)) return;
    const { outfit } = this.settings;
    const off = outfit[item.slot] === item.id;
    this.change({ outfit: { ...outfit, [item.slot]: off ? (item.slot === 'color' ? DEFAULT_OUTFIT.color : '') : item.id, ...(item.slot === 'color' ? { paint: '' } : {}) } });
  }
  // The dressing room: only things you own, and any paint
  closet: Slot | 'looks' = 'color'; // the tab you were at
  dressUp(change: Partial<Outfit>) {
    const next = { ...this.settings.outfit, ...change };
    for (const slot of ['color', 'hat', 'face', 'body'] as const) { const item = findItem(next[slot]); if (next[slot] && !(item && this.owns(item))) next[slot] = slot === 'color' ? DEFAULT_OUTFIT.color : ''; }
    this.change({ outfit: next });
  }
  keepLook(i: number) { const looks = [...this.settings.looks]; while (looks.length < i) looks.push(null); looks[i] = { ...this.settings.outfit }; this.change({ looks }); }
  twirl() { this.perform('twirl'); }
  // Looks at the clock. The shop screen does this a few times a second
  tickShop(now = Date.now()) {
    this.till.tick(now);
    const day = Math.max(this.shop.get().day, shopDay(now));
    if (day !== this.shop.get().day) this.shop.set({ day, news: '' });
  }
  // When the next items come. Later than usual if the clock was turned back
  get shopResets() { return resetsAt(Math.max(Date.now(), this.shop.get().day * DAY)); }

  // Asks for one item of today's shop. False when it can't be bought. bought() hears how it went
  buy(item: Item) {
    this.tickShop();
    const { day, buying } = this.shop.get();
    if (buying) return false;
    const buy = { id: item.id, day };
    const why = refusal(this.ui.get().purse, buy);
    this.shop.set(why ? { news: NOT_SOLD[why] } : { buying: item.id, news: '' });
    if (why) return false;
    this.store({ buy });
    return true;
  }
  private bought(id: string, refused: Refusal | null) {
    const { outfit } = this.settings;
    const item = findItem(id)!;
    if (refused) {
      this.shop.set({ buying: '', news: NOT_SOLD[refused] });
      const bad = (['color', 'hat', 'face', 'body'] as const).filter((slot) => outfit[slot] && !this.owns(findItem(outfit[slot])!));
      if (bad.length) this.change({ outfit: { ...outfit, ...Object.fromEntries(bad.map((slot) => [slot, slot === 'color' ? DEFAULT_OUTFIT.color : ''])) } });
      return;
    }
    this.shop.set({ buying: '', news: '', sold: id, soldId: this.shop.get().soldId + 1 });
    if (outfit[item.slot] !== id) this.wear(item);
    this.conductor?.band.celebrate();
    this.perform('twirl');
  }
  // The shop shows an item on Smidge before you buy it. null puts his own clothes back on
  tryOn(item: Item | null) {
    const { outfit } = this.settings;
    this.stage.dress(item ? { ...outfit, [item.slot]: item.id, ...(item.slot === 'color' ? { paint: '' } : {}) } : outfit);
    this.stage.turnAround = Boolean(item && findItem(item.id)?.extra?.behind);
  }

  // Leaving a run: show how it went, unless nothing was played
  finish(finished = !this.plan.song || this.complete) {
    if (!this.live) return;
    const j = this.judge;
    const difficulty = this.difficulty;
    this.keepBest(finished);
    this.live = false;
    if (!this.plan.song && this.songs[0]?.judged) this.note(this.songs[0], false);
    const { plan, songsDone, topBpm, lanes } = this;
    const score = Math.round(j.score);
    this.quietUntil = performance.now() + 600;
    if (j.judged > 0) {
      this.ui.set({ screen: 'results', back: 'main', results: {
        score, accuracy: j.accuracy, combo: j.bestCombo, difficulty, counts: { ...j.counts },
        offset: Math.round(j.averageOffset * 1000), newBest: finished && score > this.bestBefore,
        song: plan.song ?? null, lanes, finished, grade: gradeOf(j.accuracy), full: j.bestCombo === j.judged, pay: this.pay, unlocked: this.unlocked, strays: j.strays, parts: plan.song ? this.review.list : [], timing: this.review.timing,
        close: plan.song && finished ? soClose({ accuracy: j.accuracy, full: j.bestCombo === j.judged, counts: j.counts, strays: j.strays, score, difficulty }, this.bestBefore) : '', ahead: finished && this.bestBefore ? Math.max(0, score - this.bestBefore) : 0, dailyMissed: this.dailyMissed, songs: songsDone, topBpm, setlist: this.setlist, boosts: j.boosts, boostPoints: Math.round(j.boostPoints)
      } });
      // Smidge has seen it too. He waits until the camera is with him
      this.perform(!finished ? 'encourage' : j.bestCombo === j.judged ? 'hooray' : CHEERS[gradeOf(j.accuracy)], 0.7);
    } else this.go('main', 'main');
    this.show();
  }

  change(change: Partial<Settings>) {
    const settings = { ...this.settings, ...change };
    const other = settings.fifthLane !== this.settings.fifthLane;
    this.ui.set({ settings });
    this.stage.apply(settings);
    if (other && !this.live && this.conductor) this.show(); // the menu shows the new road right away
    this.mixVolumes();
    this.store();
  }

  // ---------- Your save file, for another computer ----------
  saveFile() {
    this.store(); // so the file has everything up to now
    const answer = saveFile(this.ui.get());
    if (answer) this.filed(answer);
  }
  pickFile() { if (!this.live) pickFile((answer) => this.filed(answer)); }
  private filed({ result, data }: FileAnswer) {
    if (result === 'loaded') {
      const { settings, bests, songBests, purse } = cleanSaved(data);
      this.till.restock(purse);
      this.ui.set({ bests, songBests });
      this.change(settings);
    }
    this.ui.set({ fileNews: FILE_NEWS[result] ?? '' });
  }

  // The music behind the menu rests during the tap test
  hush(quiet: boolean) {
    if (this.live || !this.conductor) return;
    if (quiet) this.conductor.pause(); else if (this.visible) void this.conductor.resume();
  }

  private mixVolumes() {
    const c = this.conductor;
    if (!c) return;
    const quiet = this.live ? 1 : 0.5;
    c.band.out.gain.setTargetAtTime(this.settings.music ** 1.5 * quiet, c.ctx.currentTime, 0.05);
    c.band.sfx.gain.setTargetAtTime(this.settings.sfx ** 1.5 * 1.6, c.ctx.currentTime, 0.02);
  }
  private perform(act: Act, wait = 0) { this.act = act; this.actAt = performance.now() / 1000 + wait; }
  click(up = true) {
    if (!this.live && !this.act) this.perform('poke'); // he notices, but never drops something bigger for it
    if (this.conductor && !this.conductor.paused) this.conductor.band.click(up);
  }

  // ---------- Playing ----------
  private now() { return this.conductor!.songTime() - this.settings.offset / 1000; }

  private press(lane: number, at: number) {
    if (this.screen === 'playing' && !this.complete) this.judge.press(lane, this.conductor!.songTimeAt(at) - this.settings.offset / 1000);
  }
  private release(lane: number, at: number) {
    if (this.screen === 'playing') this.judge.release(lane, this.conductor!.songTimeAt(at) - this.settings.offset / 1000);
  }

  // Smidge Power: double points until the meter is empty
  private usePower(at: number) {
    if (this.screen === 'playing') this.judge.activate(this.conductor!.songTimeAt(at) - this.settings.offset / 1000);
  }

  private react(e: GameEvent) {
    if (this.live && (e.type === 'hit' || e.type === 'miss')) {
      // A note belongs to the song it is in, even when it is pressed a moment after the next one began
      const time = e.note?.time ?? this.now();
      const song = this.songs.findLast((s) => s.start <= time + 1e-6) ?? this.songs[0];
      if (e.note) this.review.note(e.note.time, e.type === 'hit' ? e.judgment : 'miss', e.type === 'hit' ? e.early : 0);
      if (song && e.note) { song.judged++; song.good += e.type === 'hit' ? POINTS[e.judgment] / 100 : 0; }
      if (song && e.type === 'miss') { song.clean = false; if (!e.note) song.strays++; }
    }
    const band = this.conductor!.band;
    const t = performance.now() / 1000;
    if (!this.live) return; // nothing flashes or cheers behind the menus
    if (e.type === 'hit') {
      this.stage.hit(e.note.lane, e.judgment);
      this.hitAt = t;
      this.hitKind = e.judgment;
      const { combo } = this.judge;
      if (MILESTONE(combo)) {
        if (!this.act) { this.cheerAt = t; this.cheerSize = combo >= 100 ? 1 : combo >= 50 ? 0.5 : 0; }
        this.stage.celebrate(combo >= 100 ? 1 : combo >= 50 ? 0.5 : 0);
        band.celebrate();
        this.hud.set({ cheer: ['Smidge is impressed', 'On fire', 'Unstoppable', 'Cursed fingers'][Math.min(3, Math.floor(combo / 50))], cheerId: this.hud.get().cheerId + 1 });
      }
      band.hit(e.judgment);
      band.setMelody(true);
      this.updateHud({ judgment: e.judgment, fresh: this.hud.get().judgment !== e.judgment, timing: e.judgment === 'perfect' ? '' : e.early > 0 ? 'EARLY' : 'LATE', hitId: this.hud.get().hitId + 1, points: e.points });
    } else if (e.type === 'miss') {
      if (t - this.missAt > 0.5) this.missAt = t; // a string of misses is one stumble, not a seizure
      this.stage.miss(e.lane);
      band.miss();
      band.setMelody(false);
      this.updateHud({ judgment: 'miss', fresh: true, cheer: '', timing: '', hitId: this.hud.get().hitId + 1, points: 0 });
    } else if (e.type === 'holdEnd') this.stage.holdEnd(e.note.lane, e.full);
    else if (e.type === 'ready') band.powerReady();
    else if (e.type === 'boostStart') {
      band.powerStart();
      this.stage.powerUp();
      this.perform('power');
      this.banner('SMIDGE POWER!', 'Double points');
    } else if (e.type === 'boostEnd') { band.powerEnd(); this.stage.powerDown(); this.perform('exhale'); }
  }

  // Endless: how the song that just ended went
  private recap() {
    const song = this.songs.shift()!, { clean } = song;
    this.songsDone++;
    if (!song.judged) return;
    const accuracy = this.note(song, true);
    const coins = endlessPay(this.difficulty, accuracy);
    if (coins) {
      const total = (this.pay?.total ?? 0) + coins;
      this.pay = { parts: [[`${this.songsDone} song${this.songsDone === 1 ? '' : 's'} cleared`, total]], total };
      this.earn({ coins });
    }
    this.hud.set({ recap: `Song ${this.songsDone} cleared: ${Math.floor(accuracy * 100 + 1e-6)}%${clean ? ', full combo!' : ''}${coins ? ` +${coins} Smidget${coins === 1 ? '' : 's'}` : ''}`, recapId: this.hud.get().recapId + 1 });
  }

  // Writes an Endless song on the setlist. Answers how accurate it was
  private note({ from, judged, good, strays, clean }: (typeof this.songs)[number], over: boolean) {
    const accuracy = accuracyOf(good, judged, strays, RULES[this.difficulty].strayCost);
    this.setlist.push({ nr: this.songsDone + (over ? 0 : 1), title: from.title, style: STYLES[from.style].name, bpm: from.bpm, accuracy, clean, over });
    return accuracy;
  }

  private updateHud(change: Partial<Hud> = {}) {
    const j = this.judge, best = this.live ? this.bestBefore : 0;
    const beaten = best > 0 && j.score > best;
    this.hud.set({ best, race: best ? Math.round(j.score - (beaten ? best : this.pace(j.judged))) : 0, beaten, score: Math.round(j.score), combo: j.combo, multiplier: j.multiplier, accuracy: j.accuracy, clean: this.plan.song && j.judged >= 10 && j.bestCombo === j.judged && j.combo ? (j.counts.perfect === j.judged ? 'perfect' : 'full') : '', ...change });
    if (beaten && !this.beaten) this.banner('NEW BEST!', `Your old best was ${best.toLocaleString('en-US')}`);
    this.beaten = beaten;
  }
  private banner(banner: string, note: string) { this.hud.set({ banner, note, bannerId: this.hud.get().bannerId + 1 }); }

  // ---------- Every picture ----------
  private frame = () => {
    requestAnimationFrame(this.frame);
    const wall = performance.now();
    const dt = Math.min(0.25, (wall - this.lastFrame) / 1000);
    this.lastFrame = wall;
    const c = this.conductor;
    const { settings, screen } = this.ui.get();
    const t = c ? c.songTime() : wall / 1000;
    const beat = c ? c.beatAt(t) : null;
    const section = beat?.section ?? null;

    if (c && section) {
      this.writeNotes(t + 12);
      if (!c.paused) {
        if (this.live) this.judge.update(t - settings.offset / 1000);
        else this.playItself(t);
      }
      if (this.live) {
        const score = Math.round(this.judge.score);
        const shown = this.hud.get();
        const full = this.judge.chargeAt(t - settings.offset / 1000);
        const charge = Math.floor(full * 100 + 1e-6) / 100;
        const power = this.judge.boosting ? 'active' : full >= POWER.needs ? 'ready' : 'filling';
        const progress = this.plan.song ? Math.min(1, Math.max(0, Math.floor((t / c.song.endsAt) * 200) / 200)) : null;
        if (score !== shown.score || charge !== shown.charge || power !== shown.power || progress !== shown.progress) this.updateHud({ charge, power, progress });
        if (this.coach && !c.paused) {
          const tip = this.coach.look(t - settings.offset / 1000, this.judge, power === 'ready'), keys = tip ? tip.lanes.map((l) => laneKeys(settings, this.lanes)[l]) : [];
          if (tip?.lesson !== shown.tip?.lesson || keys.join() !== (shown.tip?.keys ?? []).join()) this.hud.set({ tip: tip && { lesson: tip.lesson, keys } });
        }
        // Only once the last note of the old song can't be hit any more
        if (this.songs.length > 1 && t - settings.offset / 1000 > this.songs[1].start + RULES[this.difficulty].windows.good) this.recap();
        if (section.kind === 'outro' && !this.bowed) {
          this.bowed = true;
          const clean = this.judge.judged > 0 && this.judge.bestCombo === this.judge.judged;
          this.perform(clean ? 'party' : 'bow');
          if (clean) { const perfect = this.judge.counts.perfect === this.judge.judged; this.stage.finale(perfect); this.hud.set({ finale: perfect ? 'perfect' : 'full' }); }
        }
        const call = t >= 0 || screen !== 'playing' ? '' : t >= -2 * c.firstBeat ? 'go' : t >= -2.9 ? 'ready' : '';
        if (call !== this.hud.get().call) this.hud.set({ call });
        if (t >= (this.songShown < 0 ? -3 : 0) && section.song !== this.songShown) { // the first title comes before the first note
          this.topBpm = Math.max(this.topBpm, section.bpm);
          this.songShown = section.song;
          if (!this.plan.song) this.hud.set({ title: section.title, about: STYLES[section.style].name });
          this.banner(section.title, `${this.plan.song?.artist ?? STYLES[section.style].name} · ${section.bpm} BPM`);
        }
      }
      c.band.analyser.getByteFrequencyData(this.bins);
    }

    if (c && t >= c.song.endsAt) {
      if (!this.live) this.show(); // a preview ran out
      else if (screen === 'playing') this.finish(true);
    }

    let low = 0, all = 0;
    for (let i = 0; i < 4; i++) low += this.bins[i];
    for (let i = 0; i < 60; i++) all += this.bins[i];
    this.bass += (Math.max(0, low / 4 / 255 - 0.55) / 0.45 - this.bass) * Math.min(1, dt * 20);
    this.energy += (Math.min(1, all / 60 / 140) - this.energy) * Math.min(1, dt * 5);

    for (let l = 0; l < this.lanes; l++) {
      this.robot[l] = this.judge.isHolding(l);
      if (this.live && this.robot[l] && !c?.paused) this.stage.holding(l);
    }
    const menu = MENUS.includes(screen) && !(screen === 'settings' && this.live) && screen !== 'customize';
    const down = this.live ? this.input.down : menu ? NOTHING : this.robot; // Customize shows the road at work, to judge its colors

    const beatLen = section ? section.step * 4 : 0.5;
    const sinceStart = section ? t - section.start : t;
    const next = c && section ? c.song.section(section.index + 1) : null;
    const beats = sinceStart / beatLen;
    const pose = this.pose(wall / 1000, t, beats, section, dt);
    const view: View = {
      time: t, dt, beat: beats, sinceStart, beatLen,
      untilEnd: section ? section.end - t : 1e6,
      nextBeatLen: next ? next.step * 4 : beatLen,
      speed: 34 / (3.1 - settings.noteSpeed * 0.23), // seconds a note stays in view: 2.9 at speed 1, 0.8 at speed 10
      notes: this.judge.notes, down, bins: this.bins, bass: this.bass, energy: this.energy, kick: pose.kick, snare: pose.snare, force: section ? FORCE[section.style] : 0.4,
      multiplier: this.live ? this.judge.multiplier : 1,
      boost: this.boost * GLOW[settings.powerGlow], charge: this.live ? this.judge.chargeAt(t - settings.offset / 1000) : 0,
      mode: settings.smidge, effects: settings.effects,
      shop: screen === 'shop' || screen === 'dress', screen, section: section?.kind ?? null,
      // The world only changes for a song you play or listen to, not for the music behind a menu. Each day opens in another place
      style: section && (this.live || (screen === 'songs' && this.plan.song)) ? section.style : this.home, nextStyle: this.live ? next?.style ?? null : null,
      menu, ending: section?.kind === 'outro' && this.complete,
      pose
    };
    this.stage.frame(view);
  };

  // In the menu, a perfect robot plays along
  private playItself(t: number) {
    for (const n of this.judge.notes) {
      if (n.time > t) break;
      if (n.state === 'waiting') this.judge.press(n.lane, n.time);
    }
    this.judge.update(t);
  }

  private pose(wall: number, t: number, beats: number, section: Section | null, dt: number): View['pose'] {
    let mouth = 0, tone = 0.5, kick = 0, snare = 0;
    if (section) {
      if (this.heard.index !== section.index) {
        const only = (...parts: string[]) => section.events.filter((e) => parts.includes(e.part));
        const lead = only('lead');
        this.heard = { index: section.index, lead: lead.length ? lead : only('bell'), // bells carry the tune in some calm parts
          kick: only('kick'), snare: only('snare', 'clap') };
      }
      const latest = (list: SongEvent[]) => { let note: SongEvent | null = null; for (const e of list) { if (e.time > t) break; note = e; } return note; };
      const thump = (e: SongEvent | null) => (e ? Math.min(1, e.vel) * Math.exp(-(t - e.time) * 9) : 0);
      kick = thump(latest(this.heard.kick));
      snare = thump(latest(this.heard.snare));
      // The mouth follows the actual melody notes
      const note = latest(this.heard.lead);
      if (note) {
        const age = t - note.time;
        const hold = note.dur * 0.85;
        mouth = age < hold ? Math.min(1, age / 0.03) * (0.72 + 0.28 * Math.cos(age * 18)) : Math.max(0, 1 - (age - hold) / 0.07) * 0.6;
        tone = Math.min(1, Math.max(0, (note.pitch - 58) / 26));
      }
    }
    // Hard moments: count how many notes are about to arrive
    let soon = 0;
    for (const n of this.judge.notes) { if (n.time > t + 2) break; if (n.time > t) soon++; }
    const within = ((beats % 8) + 8) % 8;
    // In very fast songs the spin gets more beats, so it lasts about as long as always
    const first = section && section.step * 4 * 153 < 60 ? 4.5 : 6;
    if (within < first) this.tricky = this.live && (soon >= 9 || ((section?.kind === 'chorus' || section?.kind === 'climax') && soon >= 6));
    const trick = this.tricky && within >= first && within < 7.5 ? (within - first) / (7.5 - first) : 0;
    const stumble = this.live ? fade(wall, this.missAt, 0.85) : 0;
    const cheer = stumble ? 0 : fade(wall, this.cheerAt, 1 + this.cheerSize * 0.6);
    if (this.act && wall - this.actAt > ACT_TIME[this.act]) this.act = null;
    const acting = this.act ? Math.max(0, (wall - this.actAt) / ACT_TIME[this.act]) : 0;
    // The runner turns round for everything that is meant for you. His dance moves look back by themselves
    const facing = !this.live || stumble > 0 || (cheer > 0 && this.cheerSize > 0) || (this.act && this.act !== 'exhale') || ((beats % 32) + 32) % 32 > 29 ? 1 : 0;
    const glide = (from: number, to: number, speed: number) => from + (to - from) * Math.min(1, dt * speed);
    // At an even speed, because motion() already makes it start and stop softly
    const turn = dt * (stumble ? 5 : 2.6);
    this.lookBack = Math.min(1, Math.max(0, this.lookBack + Math.min(turn, Math.max(-turn, facing - this.lookBack))));
    this.stand = glide(this.stand, this.live ? 0 : 1, 6);
    this.dense = glide(this.dense, Math.min(1, Math.max(0, (soon - 5) / 8)), 4);
    if (!this.live || stumble) this.hard = 0; else if (this.dense > 0.6) this.hard += dt;
    if (this.hard > 3 && this.dense < 0.3) { this.hard = 0; if (!this.act && !cheer && !this.judge.boosting && wall - this.phewAt > 20) { this.phewAt = wall; this.perform('phew'); } }
    // Behind a song preview he dances, behind the other menus he mostly waits for you
    this.rest = glide(this.rest, this.live ? 0 : this.plan.song ? 0.1 : 0.8, 4);
    this.still = glide(this.still, !this.conductor || this.conductor.paused ? 1 : 0, 5);
    this.lively = glide(this.lively, section ? LIVELY[section.kind] : 0.3, 3);
    this.confidence = glide(this.confidence, this.live ? Math.min(1, this.judge.combo / 100) : 0.3, 4);
    this.boost = glide(this.boost, this.live && this.judge.boosting ? 1 : 0, 5);
    return {
      mode: this.settings.smidge, beat: beats, beatLen: section ? section.step * 4 : 0.5, energy: this.energy, mouth, tone, stumble, cheer, trick: stumble || cheer ? 0 : trick,
      combo: this.judge.combo, lookBack: this.lookBack, calm: calm.matches,
      idle: wall, still: this.still, lively: this.lively, kick, snare,
      phrase: (section?.index ?? 0) * 5 + Math.max(0, Math.floor(beats / 8)),
      hit: stumble ? 0 : fade(wall, this.hitAt, 0.4), hitKind: this.hitKind, confidence: this.confidence, boost: this.boost,
      size: MOVES[this.settings.moves],
      cheerSize: this.cheerSize, dense: this.dense, rest: this.rest, stand: this.stand, act: this.act, acting
    };
  }
}
