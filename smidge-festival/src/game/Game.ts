// The boss: connects the music, the notes, your keys, the 3D stage and the screens.
import { Conductor } from '../music/conductor';
import { STYLES, type Section, type SectionKind, type SongEvent } from '../music/song';
import { Stage } from '../scene/Stage';
import type { View } from '../scene/view';
import { load, save, type Best, type Bests, type Settings } from '../settings';
import { ChartWriter } from './chart';
import { RULES, type Difficulty } from './difficulty';
import { Input } from './input';
import { Judge, POWER, type GameEvent, type Judgment } from './judge';
import { Store } from './store';

export type Screen = 'title' | 'main' | 'play' | 'customize' | 'settings' | 'help' | 'playing' | 'paused' | 'countdown' | 'results';
export interface Results extends Best { difficulty: Difficulty; counts: Record<Judgment, number>; offset: number; newBest: boolean; boosts: number; boostPoints: number }
export interface Ui { screen: Screen; back: Screen; settings: Settings; bests: Bests; results: Results | null; count: number }
export interface Hud {
  score: number; combo: number; multiplier: number; accuracy: number; difficulty: Difficulty;
  judgment: Judgment | null; timing: '' | 'EARLY' | 'LATE'; hitId: number; // hitId changes every time, to restart animations
  banner: string; note: string; bannerId: number;
  points: number; // what the latest press earned, 0 after a miss
  power: 'filling' | 'ready' | 'active'; charge: number; // Smidge Power meter. charge is 0 to 1, in steps of 0.01
}

const LEAD_IN = 3.2;
const MILESTONE = (combo: number) => combo === 25 || combo === 50 || (combo > 0 && combo % 100 === 0);
const MENUS: Screen[] = ['title', 'main', 'play', 'customize', 'settings', 'help', 'results'];
const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
// How lively Smidge dances in each part of a song
const LIVELY: Record<SectionKind, number> = { intro: 0.3, verse: 0.5, build: 0.65, chorus: 1, break: 0.1, breakdown: 0.15, climax: 1 };
const MOVES = { gentle: 0.5, normal: 1, big: 1.3 }; // the 'Smidge moves' setting
const GLOW = { off: 0, soft: 0.45, full: 1 }; // the 'Smidge Power glow' setting
const fade = (now: number, since: number, lasts: number) => Math.max(0, 1 - (now - since) / lasts);

export class Game {
  readonly ui: Store<Ui>;
  readonly hud = new Store<Hud>({ score: 0, combo: 0, multiplier: 1, accuracy: 1, difficulty: 'easy', judgment: null, timing: '', hitId: 0, banner: '', note: '', bannerId: 0, points: 0, power: 'filling', charge: 0 });
  readonly stage: Stage;
  conductor: Conductor | null = null; // browsers only allow sound after your first click or key
  judge = new Judge(RULES.normal);
  private chart = new ChartWriter('normal', 0);
  private charted = 0;
  private seed = 0;
  private difficulty: Difficulty = 'normal';
  private visible = true; // false while the tab is hidden
  private bestBefore = 0; // best score when this run began
  private live = false; // true in a real run, false in the menu's self-playing show
  private input: Input;
  private lastFrame = performance.now();
  private missAt = -99;
  private cheerAt = -99;
  private energy = 0;
  private bass = 0;
  private bins = new Uint8Array(128);
  private songShown = -1;
  private countTimer = 0;
  // The melody and drum hits of the section you hear now, for Smidge's mouth and dancing
  private heard: Record<'lead' | 'kick' | 'snare', SongEvent[]> & { index: number } = { index: -1, lead: [], kick: [], snare: [] };
  private hitAt = -99;
  private hitKind: Exclude<Judgment, 'miss'> = 'good';
  // These glide towards their target, so Smidge never jumps from one pose to another
  private lookBack = 1;
  private still = 1;
  private lively = 0.3;
  private confidence = 0;
  private boost = 0;
  private tricky = false; // decided just before a trick could start, so one never begins halfway

  constructor(canvas: HTMLCanvasElement) {
    const { settings, bests } = load();
    const start: Screen = window.__FESTIVAL_START__ === 'settings' ? 'settings' : 'title';
    this.ui = new Store<Ui>({ screen: start, back: 'main', settings, bests, results: null, count: 3 });
    this.stage = new Stage(canvas);
    this.stage.apply(settings);
    this.input = new Input(() => this.settings.keys, (lane, at) => this.press(lane, at), (lane, at) => this.release(lane, at),
      () => ['playing', 'countdown'].includes(this.screen), () => this.settings.boostKey, (at) => this.usePower(at));

    // Holding Enter or Space must press a button once, not race through the menus
    window.addEventListener('keydown', (e) => {
      if (e.repeat && ['Enter', 'NumpadEnter', 'Space'].includes(e.code) && this.screen !== 'playing') { e.preventDefault(); e.stopImmediatePropagation(); }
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
    // The Cursed Arcade says when its tab is hidden, and can ask an open game to show the settings
    window.addEventListener('message', (e: MessageEvent) => {
      if (e.data?.type === 'festival-visible') seen(Boolean(e.data.visible));
      if (e.data?.type !== 'festival-open' || e.data.screen !== 'settings') return;
      if (this.screen === 'playing' || this.screen === 'countdown') this.pause();
      if (this.screen !== 'settings') this.go('settings', this.live ? 'paused' : 'main');
    });
    requestAnimationFrame(this.frame);
  }

  get screen() { return this.ui.get().screen; }
  get settings() { return this.ui.get().settings; }

  // ---------- Screens ----------
  go(screen: Screen, back?: Screen) { this.ui.set({ screen, back: back ?? this.ui.get().back }); this.mixVolumes(); }

  private wake() {
    if (this.conductor) {
      if (this.conductor.ctx.state === 'suspended' && !this.conductor.paused) void this.conductor.ctx.resume();
      return;
    }
    this.conductor = new Conductor();
    void this.conductor.ctx.resume();
    this.show();
  }

  // The menu's background: the game quietly playing itself
  private show() {
    this.live = false;
    this.begin('normal', Math.floor(Math.random() * 1e9), 0.6);
    if (!this.visible) this.conductor!.pause();
  }

  private begin(difficulty: Difficulty, seed: number, leadIn: number) {
    this.difficulty = difficulty;
    this.seed = seed;
    this.judge = new Judge(RULES[difficulty], (e) => this.react(e));
    this.chart = new ChartWriter(difficulty, seed);
    this.charted = 0;
    this.songShown = -1;
    this.missAt = this.cheerAt = this.hitAt = -99;
    this.heard.index = -1;
    this.input.letGo();
    this.conductor!.start(seed, leadIn);
    this.mixVolumes();
    this.updateHud({ judgment: null, timing: '', difficulty, banner: '', points: 0, power: 'filling', charge: 0 });
  }

  play(difficulty: Difficulty, seed = Math.floor(Math.random() * 1e9)) {
    this.wake();
    clearTimeout(this.countTimer);
    this.keepBest();
    this.live = true;
    this.ui.set({ screen: 'playing', results: null });
    this.bestBefore = this.ui.get().bests[difficulty]?.score ?? 0;
    this.begin(difficulty, seed, LEAD_IN);
  }
  restart() { this.play(this.difficulty, this.seed); } // same song again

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
    for (let lane = 0; lane < 4; lane++) if (!this.input.down[lane]) this.judge.release(lane, this.now());
  }

  // Saves a new best score. Runs on every pause and restart too, so a good run is never lost.
  private keepBest() {
    const j = this.judge;
    const { bests } = this.ui.get();
    if (!this.live || !j.judged || j.score <= (bests[this.difficulty]?.score ?? 0)) return;
    const next = { ...bests, [this.difficulty]: { score: Math.round(j.score), accuracy: j.accuracy, combo: j.bestCombo } };
    this.ui.set({ bests: next });
    save(this.settings, next);
  }

  // Leaving a run: show how it went, unless nothing was played
  finish() {
    if (!this.live) return;
    const j = this.judge;
    const difficulty = this.difficulty;
    this.keepBest();
    this.live = false;
    const score = Math.round(j.score);
    if (j.judged > 0) {
      this.ui.set({ screen: 'results', back: 'main', results: {
        score, accuracy: j.accuracy, combo: j.bestCombo, difficulty, counts: { ...j.counts },
        offset: Math.round(j.averageOffset * 1000), newBest: score > this.bestBefore, boosts: j.boosts, boostPoints: Math.round(j.boostPoints)
      } });
    } else this.go('main', 'main');
    this.show();
  }

  change(change: Partial<Settings>) {
    const settings = { ...this.settings, ...change };
    this.ui.set({ settings });
    this.stage.apply(settings);
    this.mixVolumes();
    save(settings, this.ui.get().bests);
  }

  private mixVolumes() {
    const c = this.conductor;
    if (!c) return;
    const quiet = this.live ? 1 : 0.5;
    c.band.out.gain.setTargetAtTime(this.settings.music ** 1.5 * quiet, c.ctx.currentTime, 0.05);
    c.band.sfx.gain.setTargetAtTime(this.settings.sfx ** 1.5 * 1.6, c.ctx.currentTime, 0.02);
  }
  click(up = true) { if (this.conductor && !this.conductor.paused) this.conductor.band.click(up); }

  // ---------- Playing ----------
  private now() { return this.conductor!.songTime() - this.settings.offset / 1000; }

  private press(lane: number, at: number) {
    if (this.screen === 'playing') this.judge.press(lane, this.conductor!.songTimeAt(at) - this.settings.offset / 1000);
  }
  private release(lane: number, at: number) {
    if (this.screen === 'playing') this.judge.release(lane, this.conductor!.songTimeAt(at) - this.settings.offset / 1000);
  }

  // Smidge Power: double points until the meter is empty
  private usePower(at: number) {
    if (this.screen === 'playing') this.judge.activate(this.conductor!.songTimeAt(at) - this.settings.offset / 1000);
  }

  private react(e: GameEvent) {
    const band = this.conductor!.band;
    const t = performance.now() / 1000;
    if (e.type === 'hit') {
      this.stage.hit(e.note.lane, e.judgment);
      this.hitAt = t;
      this.hitKind = e.judgment;
      const { combo } = this.judge;
      if (MILESTONE(combo)) {
        this.cheerAt = t;
        this.stage.celebrate(combo >= 100);
        if (this.live) {
          band.celebrate();
          this.banner(`${combo} COMBO!`, ['Smidge is impressed', 'On fire', 'Unstoppable', 'Cursed fingers'][Math.min(3, Math.floor(combo / 50))]);
        }
      }
      if (!this.live) return;
      band.hit(e.judgment);
      band.setMelody(true);
      this.updateHud({ judgment: e.judgment, timing: e.judgment === 'perfect' ? '' : e.early > 0 ? 'EARLY' : 'LATE', hitId: this.hud.get().hitId + 1, points: e.points });
    } else if (e.type === 'miss') {
      if (!this.live) return;
      if (t - this.missAt > 0.5) this.missAt = t; // a string of misses is one stumble, not a seizure
      this.stage.miss();
      band.miss();
      band.setMelody(false);
      this.updateHud({ judgment: 'miss', timing: '', hitId: this.hud.get().hitId + 1, points: 0 });
    } else if (this.live && e.type === 'ready') band.powerReady();
    else if (this.live && e.type === 'boostStart') {
      band.powerStart();
      this.stage.powerUp();
      this.banner('SMIDGE POWER!', 'Double points');
    } else if (this.live && e.type === 'boostEnd') band.powerEnd();
  }

  private updateHud(change: Partial<Hud> = {}) {
    const j = this.judge;
    this.hud.set({ score: Math.round(j.score), combo: j.combo, multiplier: j.multiplier, accuracy: j.accuracy, ...change });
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
      while (c.song.section(this.charted).start < t + 12) this.judge.add(this.chart.write(c.song.section(this.charted++)));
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
        if (score !== shown.score || charge !== shown.charge || power !== shown.power) this.updateHud({ charge, power });
        if (t >= 0 && section.song !== this.songShown) {
          this.songShown = section.song;
          this.banner(section.title, `${STYLES[section.style].name} · ${section.bpm} BPM`);
        }
      }
      c.band.analyser.getByteFrequencyData(this.bins);
    }

    let low = 0, all = 0;
    for (let i = 0; i < 4; i++) low += this.bins[i];
    for (let i = 0; i < 60; i++) all += this.bins[i];
    this.bass += (Math.max(0, low / 4 / 255 - 0.55) / 0.45 - this.bass) * Math.min(1, dt * 20);
    this.energy += (Math.min(1, all / 60 / 140) - this.energy) * Math.min(1, dt * 5);

    const down = this.live ? this.input.down : [0, 1, 2, 3].map((l) => this.judge.isHolding(l));
    for (let l = 0; l < 4; l++) if (this.judge.isHolding(l) && !c?.paused) this.stage.holding(l);

    const beatLen = section ? section.step * 4 : 0.5;
    const sinceStart = section ? t - section.start : t;
    const next = c && section ? c.song.section(section.index + 1) : null;
    const beats = sinceStart / beatLen;
    const view: View = {
      time: t, dt, beat: beats, sinceStart, beatLen,
      untilEnd: section ? section.end - t : 1e6,
      nextBeatLen: next ? next.step * 4 : beatLen,
      speed: 34 / (3.1 - settings.noteSpeed * 0.23), // seconds a note stays in view: 2.9 at speed 1, 0.8 at speed 10
      notes: this.judge.notes, down, bins: this.bins, bass: this.bass, energy: this.energy,
      multiplier: this.live ? this.judge.multiplier : 1,
      boost: this.boost * GLOW[settings.powerGlow], charge: this.live ? this.judge.chargeAt(t - settings.offset / 1000) : 0,
      mode: settings.smidge, effects: settings.effects,
      menu: MENUS.includes(screen) && !(screen === 'settings' && this.live) && !(screen === 'customize'),
      pose: this.pose(wall / 1000, t, beats, section, dt)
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
    if (within < 6) this.tricky = this.live && (soon >= 9 || ((section?.kind === 'chorus' || section?.kind === 'climax') && soon >= 6));
    const trick = this.tricky && within >= 6 && within < 7.5 ? (within - 6) / 1.5 : 0;
    const stumble = this.live ? fade(wall, this.missAt, 0.7) : 0;
    const cheer = stumble ? 0 : fade(wall, this.cheerAt, 1.5);
    const facing = !this.live || stumble > 0 || cheer > 0 || ((beats % 16) + 16) % 16 > 13 ? 1 : 0;
    const glide = (from: number, to: number, speed: number) => from + (to - from) * Math.min(1, dt * speed);
    this.lookBack = glide(this.lookBack, facing, 9);
    this.still = glide(this.still, !this.conductor || this.conductor.paused ? 1 : 0, 5);
    this.lively = glide(this.lively, section ? LIVELY[section.kind] : 0.3, 3);
    this.confidence = glide(this.confidence, this.live ? Math.min(1, this.judge.combo / 100) : 0.3, 4);
    this.boost = glide(this.boost, this.live && this.judge.boosting ? 1 : 0, 5);
    return {
      mode: this.settings.smidge, beat: beats, energy: this.energy, mouth, tone, stumble, cheer, trick: stumble || cheer ? 0 : trick,
      combo: this.judge.combo, lookBack: this.lookBack, calm: calmQuery.matches,
      idle: wall, still: this.still, lively: this.lively, kick, snare,
      phrase: (section?.index ?? 0) * 5 + Math.max(0, Math.floor(beats / 8)),
      hit: stumble ? 0 : fade(wall, this.hitAt, 0.4), hitKind: this.hitKind, confidence: this.confidence, boost: this.boost,
      size: MOVES[this.settings.moves]
    };
  }
}
