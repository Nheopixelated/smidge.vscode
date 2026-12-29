// Puts the whole 3D world together: camera, glow, Smidge, and reactions to your playing.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { Screen } from '../game/Game';
import type { Judgment } from '../game/judge';
import { laneColors, type Settings } from '../settings';
import { createSmidge, createSpareSmidge } from '../smidge/config';
import type { Outfit } from '../smidge/outfits';
import { pace } from '../smidge/motion';
import type { Performer } from '../smidge/types';
import { Aura } from './aura';
import { Backdrop, STAGE, STRIP_X } from './backdrop';
import { Sparks } from './effects';
import { Highway } from './highway';
import { extraSide, type View } from './view';

interface Shot { from: [number, number, number]; to: [number, number, number]; fov: number }
const PLAY: Shot = { from: [0, 3.9, 4.7], to: [0, 0.35, -6.2], fov: 56 };
// Beside a menu the camera looks straight at Smidge, and the picture is slid to the right with `slide`
// (0 = middle, 1 = the right edge), so he stands in the middle of what the menu leaves free.
// around: how far the camera walks round him, up: how far it looks down on him, away: distance, aim: the height it looks at,
// all in his own size. yaw: how far he is turned away from the camera, towards the menu
interface Portrait { around: number; up: number; away: number; aim: number; slide: number; yaw: number }
const PORTRAITS: Partial<Record<Screen, Portrait>> & { other: Portrait } = {
  title: { around: 0.16, up: 0.13, away: 8.4, aim: 1.25, slide: 0.46, yaw: 0.3 }, // far enough to see where he lives
  main: { around: 0.3, up: 0.07, away: 6.5, aim: 0.95, slide: 0.45, yaw: 0.25 },
  songs: { around: 0.12, up: 0.14, away: 9.6, aim: 0.95, slide: -0.11, yaw: 0.05 }, // between the marked song and the wheel, with room to dance
  shop: { around: 0.2, up: 0.1, away: 7.7, aim: 0.95, slide: 0.6, yaw: 0.1 }, // like a mirror
  dress: { around: 0.12, up: 0.08, away: 6.9, aim: 1, slide: 0.58, yaw: 0.1 },
  results: { around: 0.24, up: 0.05, away: 7.6, aim: 1.08, slide: 0.6, yaw: 0.2 }, // low, so he is the star, but the kerb must not hide his feet
  mode: { around: 0.22, up: 0.12, away: 6.5, aim: 1, slide: 0.45, yaw: 0.3 },
  play: { around: 0.1, up: 0.15, away: 6.9, aim: 1, slide: 0.45, yaw: 0.35 },
  other: { around: 0.26, up: 0.2, away: 7.6, aim: 1.05, slide: 0.57, yaw: 0.35 }
};
const PORTRAIT_FOV = 36;
const HOME = { runner: 0.55, singer: 0 }; // which way he looks by himself in a menu, from motion.ts
// The road from further away, for Customize: its menu covers the left half
const DEMO: Shot = { from: [0.95, 5.4, 9.5], to: [0.85, 0.4, -5], fov: 50 };
// While the last chord rings, the camera slowly comes to Smidge for his bow
const ENDING: Record<string, Shot> = {
  runner: { from: [1.9, 2.5, 3.4], to: [2.5, 0.95, -3.6], fov: 44 }, singer: { from: [0, 4.4, -11], to: [0, 5.6, STAGE.z], fov: 44 }
};
const NARROW: Record<string, Shot> = { // windows where the menu covers everything
  runnerMenu: { from: [1.1, 1.75, 2.9], to: [1.55, 0.95, -3.5], fov: 50 },
  singerMenu: { from: [-1.6, 2.6, -14], to: [-6.6, 5, -36], fov: 50 },
  // The shop in a narrow window has its list at the bottom, so Smidge stands in the middle above it
  runnerShop: { from: [STRIP_X, 1.4, 5.8], to: [STRIP_X, -0.4, -2.2], fov: 50 },
  singerShop: { from: [0, 6.5, -9], to: [0, 1, STAGE.z + 1.6], fov: 50 }
};

// A round shadow made of big pixels
function shadow() {
  const rows = [3, 5, 6, 6, 6, 5, 3], unit = 0.15, shape = new THREE.Shape(), side: [number, number][] = [];
  rows.forEach((w, i) => side.push([w * unit, (i - 3.5) * unit], [w * unit, (i - 2.5) * unit]));
  shape.setFromPoints([...side, ...side.map(([x, y]): [number, number] => [-x, y]).reverse()].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#08050f', transparent: true, depthWrite: false }));
}
// Slow at both ends, for a camera that somebody pushes
const glide = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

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
  // The camera travels from the place where the last trip ended to the shot of this screen
  private goal = { from: new THREE.Vector3(), to: new THREE.Vector3(), fov: PLAY.fov, slide: 0, yaw: 0, near: 0 };
  private start = { from: new THREE.Vector3(), to: new THREE.Vector3(), fov: PLAY.fov, slide: 0, yaw: 0, near: 0 };
  private now = { from: new THREE.Vector3(), to: new THREE.Vector3(), fov: PLAY.fov, slide: 0, yaw: 0, near: 0 };
  private shot = '';
  private trip = 1; // how far the camera is, 0 to 1
  private takes = 1; // seconds
  private shake = 0;
  private push = 9; // seconds since Smidge Power began, and since it ended
  private letGo = 9;
  private shadow = shadow();
  private soften = 1; // picture sharpness; drops by itself if the computer struggles
  private slow = 0;
  private smooth = 0;
  private strong = 0; // 1 in a chorus
  private lift = 0; // a high combo raises the camera a little, slowly in both directions
  private patience = 10; // smooth seconds in the menu before trying a sharper picture again
  private outfit: Outfit | null = null;
  private turned = 0; // the shop turns him around to show a cape or a backpack. 0 = facing you, 1 = his back
  turnAround = false;
  twist = 0; // how far you turned him yourself, in the dressing room

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene.background = new THREE.Color('#0d0a1c');
    this.scene.fog = new THREE.Fog('#241a38', 22, 100);
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.3, 0.8);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.smidge = createSmidge(() => {
      this.scene.remove(this.smidge.object);
      this.smidge = createSpareSmidge();
      if (this.outfit) this.smidge.wear?.(this.outfit);
      this.scene.add(this.smidge.object);
    });
    this.scene.add(this.backdrop.object, this.highway.object, this.sparks.object, this.aura.object, this.shadow, this.smidge.object);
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
    this.backdrop.apply(s.lines);
    this.sparks.amount = { low: 0.35, medium: 0.75, high: 1 }[s.effects];
    this.aura.apply(['#ffd166', '#fff0c4', '#ff9e6b', '#ffb84f'], this.sparks.amount * { off: 0, soft: 0.45, full: 1 }[s.powerGlow]);
    this.bloom.strength = s.effects === 'high' ? 0.24 : 0.16;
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
    this.highway.hit(lane, judgment);
    this.sparks.hit(lane, this.colors[lane], judgment);
  }
  miss(lane: number) {
    this.highway.miss(lane);
    this.shake = 1;
    const p = this.smidge.object.position;
    if (this.settings.smidge === 'runner') this.sparks.dust(p.x, p.y, p.z);
  }
  holding(lane: number) {
    this.highway.holding(lane);
    this.sparks.hold(lane, this.colors[lane]);
  }
  holdEnd(lane: number, full: boolean) { this.highway.holdEnd(lane, full); if (full) this.sparks.knot(lane, this.colors[lane]); }
  // The last note is hit and none was missed. perfect: every single one was Perfect
  finale(perfect: boolean) { this.sparks.finale(this.laneColors, perfect); this.backdrop.finale(perfect); }
  private get laneColors() { return this.colors.slice(0, this.sparks.lanes); }
  celebrate(size: number) { this.sparks.celebrate(this.laneColors, size); this.backdrop.celebrate(size); }

  powerUp() { this.push = 0; this.backdrop.power(); if (this.settings.powerGlow !== 'off') this.aura.burst(); }
  powerDown() {
    this.letGo = 0;
    const { x, y, z } = this.smidge.object.position;
    if (this.settings.powerGlow !== 'off') this.sparks.release(x, y, z, this.settings.smidge === 'singer' ? 2.6 : 1);
  }

  frame(v: View) {
    this.travel(v);
    this.highway.update(v);

    const body = this.smidge.object;
    if (v.mode === 'runner') {
      body.position.set(STRIP_X + this.extra, 0, -3.6 + this.now.near * 1.4);
      body.scale.setScalar(1.15 - this.now.near * 0.15);
    } else {
      body.position.set(0, STAGE.y, STAGE.z + 1.6);
      body.scale.setScalar(3.1);
    }
    this.backdrop.update(v, body.position, this.now.from, this.renderer, this.canvas.width, this.canvas.height);
    this.highway.surface(this.backdrop.surface, v.time * v.speed);
    this.smidge.update(v.pose);
    const turn = this.turnAround ? 1 : 0;
    this.turned = v.pose.calm ? turn : this.turned + (turn - this.turned) * Math.min(1, v.dt * 7);
    if (v.screen !== 'dress' && this.twist) { this.twist = Math.atan2(Math.sin(this.twist), Math.cos(this.twist)) * Math.max(0, 1 - v.dt * 8); if (Math.abs(this.twist) < 0.01 || v.pose.calm) this.twist = 0; }
    body.rotation.y = this.turned * 2.75 + this.now.yaw + this.twist;
    // The shadow stays on the floor and gets smaller as he jumps
    const inside = body.children[0]?.position, high = inside?.y ?? 0;
    this.shadow.position.set(body.position.x + (inside?.x ?? 0) * body.scale.x, body.position.y + 0.012, body.position.z);
    this.shadow.scale.setScalar(body.scale.x * Math.max(0.45, 1 - high * 0.65));
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = 0.42 * Math.max(0.35, 1 - high * 0.8);
    this.aura.object.position.copy(body.position);
    this.aura.object.scale.copy(body.scale);
    this.aura.object.position.x += (body.children[0]?.position.x ?? 0) * body.scale.x; // follow the dance steps
    this.aura.update({ boost: v.boost, charge: v.charge, beat: v.beat, energy: v.energy, calm: v.pose.calm, dt: v.dt });

    this.moveCamera(v);
    this.sparks.beat = v.beatLen; this.sparks.calm = v.pose.calm; this.sparks.starry = v.mode === 'runner';
    this.sparks.update(v.dt, (this.canvas.height / 2) / Math.tan((this.camera.fov * Math.PI) / 360));
    if (v.effects === 'low') this.renderer.render(this.scene, this.camera);
    else this.composer.render(v.dt);
    this.watchSpeed(v.dt, v.menu);
  }

  // Chooses the shot for this screen and moves everything towards it: camera, lens, and how Smidge stands
  private travel(v: View) {
    const { goal, start, now } = this;
    // The shop puts its list at the bottom a little earlier than the other menus (see festival.css)
    const narrow = window.innerWidth < 700 || (v.shop && window.innerWidth <= 860), above = v.shop || v.screen === 'title', aspect = this.camera.aspect;
    const portrait = v.menu && !narrow, demo = v.screen === 'customize' && !narrow;
    const name = `${v.mode} ${v.menu || demo ? (narrow ? `menu ${above}` : PORTRAITS[v.screen] || demo ? v.screen : 'other') : v.ending ? 'ending' : 'play'}`;
    if (name !== this.shot) {
      const cut = !this.shot || v.pose.calm || this.shot.split(' ')[0] !== name.split(' ')[0]; // he is somewhere else entirely, or no moves are wanted
      const before = this.shot;
      this.shot = name;
      start.from.copy(now.from); start.to.copy(now.to); start.fov = now.fov; start.slide = now.slide; start.yaw = now.yaw; start.near = now.near;
      this.trip = cut ? 1 : 0;
      // Between menus it is quick, into a song a little slower, and after a song it takes its time
      this.takes = v.ending ? 4 : v.screen === 'results' ? 2 : !v.menu || before.endsWith('play') ? 1.5 : 0.95;
    }
    if (portrait) {
      const p = PORTRAITS[v.screen] ?? PORTRAITS.other;
      const size = v.mode === 'runner' ? 1 : 3.1;
      // Far enough that he fits beside the menu, whatever the shape of the window
      const away = p.away * Math.max(1, 1.72 / aspect) * size, flat = Math.cos(p.up) * away;
      if (v.mode === 'runner') goal.to.set(STRIP_X + this.extra, p.aim, -2.2); else goal.to.set(0, STAGE.y + p.aim * size, STAGE.z + 1.6);
      goal.from.set(goal.to.x + Math.sin(p.around) * flat, goal.to.y + Math.sin(p.up) * away, goal.to.z + Math.cos(p.around) * flat);
      goal.fov = PORTRAIT_FOV; goal.slide = p.slide; goal.yaw = p.around - p.yaw + HOME[v.mode];
    } else {
      const shot = demo ? DEMO : v.menu ? NARROW[`${v.mode}${above ? 'Shop' : 'Menu'}`] : v.ending ? ENDING[v.mode] : PLAY;
      // On narrow windows, step back so all lanes stay visible
      const back = demo ? Math.max(0, 1.72 - aspect) * 6 + this.extra : v.menu ? 0 : Math.max(0, 1.25 * this.wide - aspect) * (v.ending ? 0.5 : 1) * 4 * this.wide + (v.ending ? 0 : Math.max(0, 0.7 - aspect) * 9);
      const side = (v.menu || v.ending) && v.mode === 'runner' ? this.extra : 0; // he runs further to the right beside a wider road
      goal.from.set(shot.from[0] + side, shot.from[1] + back * 0.7, shot.from[2] + back);
      goal.to.set(shot.to[0] + side, shot.to[1], shot.to[2]);
      goal.fov = shot.fov; goal.slide = demo ? 0.57 : v.menu || v.mode === 'singer' ? 0 : Math.max(0, 1 - aspect) * -0.45; // in a tall window the picture moves over a little, so the whole runner is in it
      goal.yaw = 0;
    }
    goal.near = v.menu ? 1 : 0;
    this.trip = Math.min(1, this.trip + v.dt / this.takes);
    const t = glide(this.trip);
    now.from.lerpVectors(start.from, goal.from, t); now.to.lerpVectors(start.to, goal.to, t);
    now.fov = start.fov + (goal.fov - start.fov) * t; now.slide = start.slide + (goal.slide - start.slide) * t;
    now.yaw = start.yaw + (goal.yaw - start.yaw) * t; now.near = start.near + (goal.near - start.near) * t;
  }

  private moveCamera(v: View) {
    this.shake = Math.max(0, this.shake - v.dt * 4);
    const size = v.pose.calm ? 0 : 1;
    this.camera.position.copy(this.now.from);
    this.camera.position.x += Math.sin(this.shake * 28) * this.shake * 0.05 * size;
    const playing = !v.menu && !v.ending && v.screen !== 'customize' && v.effects !== 'low' ? size : 0;
    // READY: the camera stands low at the edge of the road and rises to its place before GO is over, when nothing has to be read yet
    const low = v.time < 0 ? 1 - glide(Math.min(1, Math.max(0, (v.time + 3) / 2.5))) : 0;
    this.lift += ((v.pose.combo >= 50 ? Math.min(1, v.pose.combo / 200) : 0) - this.lift) * Math.min(1, v.dt * 0.7);
    this.camera.position.y += (this.lift * 0.22 - low * 2.1) * playing;
    this.camera.position.z += low * 0.9 * playing;
    this.camera.lookAt(this.now.to);
    // Smidge Power: a short push towards it, then the camera breathes out. When it ends, the other way round but smaller
    this.push += v.dt; this.letGo += v.dt;
    const zoom = glide(Math.min(1, this.push / 0.3)) * (1 - glide(Math.min(1, Math.max(0, this.push - 0.4) / 1.1))) * 2.2
      - glide(Math.min(1, this.letGo / 0.35)) * (1 - glide(Math.min(1, Math.max(0, this.letGo - 0.35) / 0.9))) * 0.9;
    // In a chorus the first beat of every bar has a little weight. The rest of the time the camera stands still
    const bar = (v.beat * pace(v.pose)) / 4;
    this.strong += ((!v.menu && (v.section === 'chorus' || v.section === 'climax') ? 1 : 0) - this.strong) * Math.min(1, v.dt * 2);
    const accent = Math.exp(-(bar - Math.floor(bar)) * 14) * this.strong * (0.15 + v.force * 0.4);
    this.camera.fov = this.now.fov - (zoom + accent) * size;
    this.camera.updateProjectionMatrix();
    // Slides the picture sideways, like the lens of an old camera, so nothing gets bent
    this.camera.projectionMatrix.elements[8] = -this.now.slide;
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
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
