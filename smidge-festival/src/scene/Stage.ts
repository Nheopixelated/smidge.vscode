// Puts the whole 3D world together: camera, glow, Smidge, and reactions to your playing.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { Judgment } from '../game/judge';
import { laneColors, type Settings } from '../settings';
import { createSmidge, createSpareSmidge } from '../smidge/config';
import type { Outfit } from '../smidge/outfits';
import type { Performer } from '../smidge/types';
import { Aura } from './aura';
import { Backdrop, STAGE, STRIP_X } from './backdrop';
import { Sparks } from './effects';
import { Highway } from './highway';
import { extraSide, type View } from './view';
import { pace } from '../smidge/motion';

interface Shot { from: [number, number, number]; to: [number, number, number]; fov: number }
const SHOTS: Record<string, Shot> = {
  play: { from: [0, 3.9, 4.7], to: [0, 0.35, -6.2], fov: 56 },
  runnerMenu: { from: [1.1, 1.75, 2.9], to: [1.55, 0.95, -3.5], fov: 50 },
  singerMenu: { from: [-1.6, 2.6, -14], to: [-6.6, 5, -36], fov: 50 },
  // The shop in a narrow window has its list at the bottom, so Smidge stands in the middle above it
  runnerShop: { from: [STRIP_X, 1.4, 5.8], to: [STRIP_X, -0.4, -2.2], fov: 50 },
  singerShop: { from: [0, 6.5, -9], to: [0, 1, STAGE.z + 1.6], fov: 50 }
};

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(56, 1, 0.1, 260);
  private highway = new Highway();
  private sparks = new Sparks();
  private backdrop = new Backdrop();
  private aura = new Aura(); // the glow of Smidge Power
  private smidge: Performer;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private settings!: Settings;
  private colors: string[] = [];
  private wide = 1; // width of the road, compared to four lanes
  private extra = 0; // how much wider it is on each side
  private from = new THREE.Vector3(...SHOTS.play.from);
  private to = new THREE.Vector3(...SHOTS.play.to);
  private fov = SHOTS.play.fov;
  private shake = 0;
  private soften = 1; // picture sharpness; drops by itself if the computer struggles
  private slow = 0;
  private smooth = 0;
  private patience = 10; // smooth seconds in the menu before trying a sharper picture again
  private jumped = false;
  private outfit: Outfit | null = null;
  private turned = 0; // the shop turns him around to show a cape or a backpack. 0 = facing you, 1 = his back
  turnAround = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene.background = new THREE.Color('#0b0818');
    this.scene.fog = new THREE.Fog('#160e2c', 30, 95);
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.25, 0.7);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.smidge = createSmidge(() => {
      this.scene.remove(this.smidge.object);
      this.smidge = createSpareSmidge();
      if (this.outfit) this.smidge.wear?.(this.outfit);
      this.scene.add(this.smidge.object);
    });
    this.scene.add(this.backdrop.object, this.highway.object, this.sparks.object, this.aura.object, this.smidge.object);
    window.addEventListener('resize', () => this.resize());
  }

  // Building blocks takes a moment, so only when something really changed
  dress(outfit: Outfit) {
    if (JSON.stringify(outfit) === JSON.stringify(this.outfit)) return;
    this.outfit = outfit;
    this.smidge.wear?.(outfit);
  }
  get canDress() { return Boolean(this.smidge.wear); }

  apply(s: Settings) {
    this.dress(s.outfit);
    const first = !this.settings;
    const sharper = first || this.settings.effects !== s.effects;
    this.settings = s;
    this.highway.apply(s);
    this.colors = laneColors(s, 5);
    this.backdrop.apply(s.noteColors, s.lines);
    this.sparks.amount = { low: 0.35, medium: 0.75, high: 1 }[s.effects];
    this.aura.apply(s.noteColors, this.sparks.amount * { off: 0, soft: 0.45, full: 1 }[s.powerGlow]);
    this.bloom.strength = s.effects === 'high' ? 0.42 : 0.28;
    if (!sharper) return; // rebuilding the picture is slow, so only do it when needed
    this.soften = 1;
    this.patience = 10;
    this.resize();
  }

  // Read fresh each time, because it changes when the window moves to another screen
  private get ratio() {
    return Math.min(window.devicePixelRatio || 1, { low: 1, medium: 1.25, high: 1.75 }[this.settings.effects]) * this.soften;
  }

  private resize() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.ratio);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
  }

  // Four or five lanes. Only when a song begins, never in the middle of one
  setLanes(lanes: number) {
    if (this.wide === lanes / 4) return;
    this.wide = lanes / 4;
    this.extra = this.aura.extra.value = extraSide(lanes);
    this.sparks.lanes = lanes;
    this.highway.setLanes(lanes);
    this.backdrop.setExtra(this.extra);
  }

  hit(lane: number, judgment: Exclude<Judgment, 'miss'>) {
    const power = { perfect: 1.15, great: 0.8, good: 0.5 }[judgment];
    this.highway.heat(lane, power);
    this.sparks.hit(lane, this.colors[lane], power);
  }
  miss() {
    this.shake = 1;
    const p = this.smidge.object.position;
    if (this.settings.smidge === 'runner') this.sparks.dust(p.x, p.y, p.z);
  }
  holding(lane: number) {
    this.highway.heat(lane, 0.5);
    this.sparks.hold(lane, this.colors[lane]);
  }
  celebrate(big: boolean) { this.sparks.celebrate(this.settings.noteColors, big); }

  powerUp() { if (this.settings.powerGlow !== 'off') this.aura.burst(); }

  frame(v: View) {
    this.highway.update(v);
    this.backdrop.update(v);

    const body = this.smidge.object;
    if (v.mode === 'runner') {
      body.position.set(STRIP_X + this.extra, 0, v.menu ? -2.2 : -3.6);
      body.scale.setScalar(v.menu ? 1 : 1.15);
    } else {
      body.position.set(0, STAGE.y, STAGE.z + 1.6);
      body.scale.setScalar(3.1);
    }
    this.smidge.update(v.pose);
    const turn = this.turnAround ? 1 : 0;
    this.turned = v.pose.calm ? turn : this.turned + (turn - this.turned) * Math.min(1, v.dt * 7);
    body.rotation.y = this.turned * 2.75;
    this.aura.object.position.copy(body.position);
    this.aura.object.scale.copy(body.scale);
    this.aura.object.position.x += (body.children[0]?.position.x ?? 0) * body.scale.x; // follow the dance steps
    this.aura.update({ boost: v.boost, charge: v.charge, beat: v.beat, energy: v.energy, calm: v.pose.calm, dt: v.dt });

    this.moveCamera(v);
    this.sparks.update(v.dt, (this.canvas.height / 2) / Math.tan((this.camera.fov * Math.PI) / 360));
    if (v.effects === 'low') this.renderer.render(this.scene, this.camera);
    else this.composer.render(v.dt);
    this.watchSpeed(v.dt, v.menu);
  }

  private moveCamera(v: View) {
    const shot = SHOTS[v.shop && window.innerWidth <= 860 ? `${v.mode}Shop` : v.menu ? `${v.mode}Menu` : 'play'];
    const ease = this.jumped ? 1 - Math.exp(-v.dt * 4.5) : 1;
    this.jumped = true;
    // On narrow windows, step back so all lanes stay visible
    const back = v.menu ? 0 : Math.max(0, 1.25 * this.wide - this.camera.aspect) * 4 * this.wide;
    const side = v.menu && v.mode === 'runner' ? this.extra : 0; // he runs further to the right beside a wider road
    this.from.lerp(new THREE.Vector3(shot.from[0] + side, shot.from[1] + back * 0.7, shot.from[2] + back), ease);
    this.to.lerp(new THREE.Vector3(shot.to[0] + side, shot.to[1], shot.to[2]), ease);
    this.fov += (shot.fov - this.fov) * ease;
    this.shake = Math.max(0, this.shake - v.dt * 4);
    const size = v.pose.calm ? 0 : 1;
    const beat = v.beat * pace(v.pose);
    const kick = Math.exp(-(beat - Math.floor(beat)) * 5) * v.energy * size;
    this.camera.position.copy(this.from);
    this.camera.position.x += Math.sin(v.beat * Math.PI / 8) * 0.1 * size + Math.sin(this.shake * 28) * this.shake * 0.05 * size;
    this.camera.position.y -= kick * 0.035;
    this.camera.lookAt(this.to);
    this.camera.rotation.z += Math.sin(v.beat * Math.PI / 16) * 0.008 * size;
    this.camera.fov = this.fov - kick * 0.45 - v.pose.cheer * 1.5 * size;
    this.camera.updateProjectionMatrix();
  }

  // If pictures keep arriving late for two seconds, draw a slightly softer picture instead.
  // Once the menu has run smoothly for a while, sharpen it again. Never during a song,
  // and with a longer wait each time, so it can't flip back and forth.
  private watchSpeed(dt: number, menu: boolean) {
    if (dt > 0.2) return;
    const late = dt > 1 / 45;
    this.slow = late ? this.slow + dt : Math.max(0, this.slow - dt * 2);
    this.smooth = menu && this.slow === 0 ? this.smooth + dt : 0;
    if (this.slow > 2 && this.ratio > 0.7) {
      this.soften *= 0.8;
      this.slow = 0;
      this.resize();
    } else if (this.soften < 1 && this.smooth > this.patience) {
      this.soften = Math.min(1, this.soften / 0.8);
      this.smooth = 0;
      this.patience *= 2;
      this.resize();
    }
  }
}
