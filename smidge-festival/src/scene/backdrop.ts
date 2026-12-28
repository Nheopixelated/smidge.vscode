// The world around the road. Every style of music has its own place; this file builds the place, lets it roll past,
// and wakes it up while you play: lights go on, people come out, and in a chorus everybody dances.
import * as THREE from 'three';
import type { SectionKind } from '../music/song';
import { pace } from '../smidge/motion';
import { Air } from './air';
import { Folk } from './folk';
import { Swell } from './force';
import { groundMaterial, groundPiece, PATH_W, pathMaterial, pictures, plainMaterial, skyMaterial, solidMaterial, worldLight } from './paint';
import { PLACES, PLACE_OF, type Place, type PlaceId, type Show } from './places';
import { Builder, finishGround, GH, GW, LONG, paintGround, rgb } from './places/build';
import { bunting, PARTY } from './places/party';
import { Sky } from './places/place';
import { SPOT, square } from './places/square';
import { ROAD, type View } from './view';

export const STRIP_X = ROAD / 2 + 1.25; // where the runner runs
export const STAGE = { z: -35, y: 2.3 }; // where the singer stands
const EDGE = { left: ROAD / 2 + 0.12, right: STRIP_X + 0.95 }; // where the roadside begins, on each side
const PLAZA = 11.2; // half the width of the square in front of the stage
const SEEN = 5; // stretches you can see on each side
// What comes after what. The left side is half a round ahead, so with ten stretches you never see the same one twice at a time
export const ORDER = [0, 6, 3, 8, 1, 9, 4, 7, 2, 5];
export const which = (nth: number, side: number) => ORDER[mod(nth + (side > 0 ? 0 : ORDER.length / 2), ORDER.length)];
const CROWD = 6 * LONG; // after this many units the same people come by again
const KEEP = 3; // places that stay in memory
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// How lively the lights are in each part of a song. A build climbs from the first number to the second
const LIGHT: Record<SectionKind, [number, number]> = { intro: [0.2, 0.3], verse: [0.36, 0.36], build: [0.4, 0.85], chorus: [1, 1], break: [0.1, 0.1], breakdown: [0.15, 0.25], climax: [1, 1], outro: [0.6, 0.45] };

// Everything of one place, ready to be shown
interface Built { place: Place; stretches: THREE.BufferGeometry[]; color: THREE.Texture; lit: THREE.Texture; path: THREE.Texture; sky: THREE.Texture; clouds: THREE.Texture | null; far: THREE.BufferGeometry; stage: THREE.BufferGeometry; square: THREE.BufferGeometry; flags: THREE.BufferGeometry; actors: THREE.BufferGeometry[]; folk: THREE.Mesh[] }

const flat = (data: Uint8Array, w: number, h: number) => { const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, w, h); t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
const painted = (canvas: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(canvas); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; return t; };

// The stage has the same size everywhere. Only its colors, and what is built around it, belong to the place
function stageBase(b: Builder, [front, floor, lamp]: Place['boards']) {
  const y = STAGE.y;
  for (const s of [-1, 1]) { b.box(s * 8.7, -y, 0, 10, y, 9, front); for (let i = 0; i < 9; i++) b.box(s * (4.3 + i * 1.1), -y + 0.1, 4.52, 0.95, y - 0.45, 0.08, front, i % 2 ? 0.86 : 1.12); }
  b.box(0, -0.8, 0, 27.6, 0.8, 9, floor); for (let i = 0; i < 9; i++) b.box(0, 0, 4 - i, 27.4, 0.012, 0.94, floor, i % 2 ? 0.92 : 1.06); // notes come out through the gap below
  for (let i = 0; i < 24; i++) b.glow((i - 11.5) * 1.15, -0.5, 4.55, 0.22, 0.22, 0.1, lamp, (i % 6) * 0.08);
  for (const s of [-1, 1]) { b.light(s * 8, 3, 2, 12, lamp, 0.5); b.light(s * 4, 9, 0, 12, lamp, 0.4); }
}

// Builds a place in small steps, so it can happen while you play
export function* build(id: PlaceId): Generator<void, Built> {
  const place = PLACES[id], n = place.stretches.length, size = GW * GH * 4, stretches: THREE.BufferGeometry[] = [];
  const paper = new Sky(); place.sky(paper); yield;
  let clouds: THREE.Texture | null = null;
  if (place.clouds) { const c = new Sky(); for (let i = 0; i < 22; i++) c.cloud(place.clouds[i % 2], (i * 47) % 300, 62 + ((i * 29) % 40), 14 + (i % 5) * 6, 0.8 + (i % 3) * 0.4); clouds = painted(c.canvas); }
  yield;
  const soil = yield* paintGround(place.ground, place.wet); yield;
  const color = new Uint8Array(size * n), lit = new Uint8Array(size * n);
  for (let i = 0; i < n; i++) {
    const b = new Builder().reseed(i * 7 + 3);
    place.curb(b); place.stretches[i](b); yield;
    const own = color.subarray(size * i, size * (i + 1)); own.set(soil);
    finishGround(b, own, lit.subarray(size * i, size * (i + 1))); yield;
    stretches.push(b.geometry()); yield;
  }
  const way = new Uint8Array(PATH_W * GH * 4);
  for (let y = 0; y < GH; y++) for (let x = 0; x < PATH_W; x++) { const c = rgb(place.path((x + 0.5) * 0.16, (y + 0.5) * 0.16)), o = (y * PATH_W + x) * 4; way[o] = c >> 16; way[o + 1] = (c >> 8) & 255; way[o + 2] = c & 255; way[o + 3] = 255; }
  yield;
  const far = new Builder(true).reseed(5); place.skyline(far); yield;
  const horizon = far.geometry(); yield;
  const stage = new Builder(true).reseed(9); stageBase(stage, place.boards); place.stage(stage); yield;
  const theatre = stage.geometry(); yield;
  const front = new Builder(true).reseed(11); square(front, id); const court = front.geometry(); yield;
  const party = new Builder(); bunting(party, id); const flags = party.geometry(); yield;
  const actors = place.actors.map((a, i) => { const b = new Builder(true, true).reseed(20 + i); a.build(b); return b.geometry(); }); yield;
  return { place, stretches, color: pictures(color, GW, GH, n), lit: pictures(lit, GW, GH, n), path: flat(way, PATH_W, GH), sky: painted(paper.canvas), clouds, far: horizon, stage: theatre, square: court, flags, actors, folk: [] };
}
export function discard(b: Built) {
  for (const g of [...b.stretches, b.far, b.stage, b.square, b.flags, ...b.actors, ...b.folk.map((m) => m.geometry)]) g.dispose();
  for (const t of [b.color, b.lit, b.path, b.sky, b.clouds]) t?.dispose();
}

export class Backdrop {
  readonly object = new THREE.Group();
  readonly light = worldLight();
  surface = 0; // what the road is made of
  private solid = solidMaterial(this.light);
  private ground = groundMaterial(this.light);
  private way = { uShift: { value: 0 }, uPath: { value: null as THREE.Texture | null }, uPosts: { value: new THREE.Vector2() } };
  private strip = pathMaterial(this.light, this.way, true);
  private paving = pathMaterial(this.light, this.way);
  private floor = plainMaterial(this.light);
  private heaven = skyMaterial(this.light);
  private drifting = skyMaterial(this.light, true);
  private clouds: THREE.Mesh;
  private folk = new Folk(this.light);
  private air = new Air(this.light);
  private pieces: { group: THREE.Group; solid: THREE.Mesh; ground: THREE.Mesh; side: number; slot: number; is: number }[] = [];
  private floors: THREE.BufferGeometry[] = [];
  private far = new THREE.Mesh(undefined, this.solid);
  private stage = new THREE.Mesh(undefined, this.solid);
  private flags = [-1, 1].map((side) => { const m = new THREE.Mesh(undefined, this.solid); m.scale.x = side; m.frustumCulled = false; m.visible = false; return m; }); // the bunting for a combo of 50
  private actors: THREE.Mesh[] = [];
  private runnerThings = new THREE.Group();
  private square: THREE.Mesh;
  private court = new THREE.Mesh(undefined, this.solid); // what stands on it
  private road: THREE.Mesh;
  private track: THREE.Mesh;
  private sky = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.55); // these are only for Smidge
  private sun = new THREE.DirectionalLight('#ffffff', 1.75);
  private lamps: THREE.PointLight[] = [];
  private shine = new THREE.PointLight('#ffc070', 0, 9, 1.5); // stays with Smidge

  private places = new Map<PlaceId, Built>(); // the last ones used, newest at the end
  private now!: Built;
  private wanted: PlaceId = 'market';
  private making: { id: PlaceId; work: Generator<void, Built> } | null = null;
  private fresh: (() => void)[] = []; // things to hand to the graphics card, one per picture
  private warm = new THREE.Mesh(undefined, this.solid);
  private veil = 0; // 1 while everything is hidden in the mist

  private extra = 0;
  private wake = 0.4;
  private lights = 0.4;
  private party = 0;
  private quiet = 1;
  private cheer = 0;
  private gasp = 0;
  private combo = 0;
  private wave = 99; // seconds since Smidge Power began
  private run = 99; // seconds since the light began to run along the road
  private runs = 0; // how many more times it will
  private hung = 0; // where the world was when the bunting fell
  private kick = new Swell();
  private snare = new Swell();
  private flow = 0; // beats since the game began. It never jumps back, so slow movements stay smooth between two parts of a song
  private spin = 0;
  private travel = 0; // how far the world has moved past
  private from = 0; // where it was when this run began
  private stop = 0; // in a menu: where it comes to rest
  private show: Show = { time: 0, beat: 0, wake: 0, party: 0, power: 0, cheer: 0, flow: 0, swell: 0, snap: 0, force: 0.5, section: null, calm: false, stage: false };

  constructor() {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(320, 150), this.heaven); sky.position.set(0, 40, -120); sky.renderOrder = -10;
    this.clouds = new THREE.Mesh(new THREE.PlaneGeometry(320, 150), this.drifting); this.clouds.position.set(0, 40, -118); this.clouds.renderOrder = -9;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(320, 150).rotateX(-Math.PI / 2), this.floor); floor.position.set(0, -0.16, -60);
    this.road = new THREE.Mesh(new THREE.PlaneGeometry(1, 122).rotateX(-Math.PI / 2).translate(0, 0, -53), this.paving); this.road.position.y = -0.13;
    this.square = new THREE.Mesh(new THREE.PlaneGeometry(1, 122).rotateX(-Math.PI / 2).translate(0, 0, -53), this.paving); this.square.position.y = -0.12;
    this.track = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 90).rotateX(-Math.PI / 2).translate(STRIP_X - 0.12, -0.02, -37), this.strip);
    this.runnerThings.add(this.track);
    this.object.add(sky, this.clouds, floor, this.road, this.square, this.runnerThings, this.far, this.stage, this.court, ...this.flags, this.folk.object, this.air.object, this.sky, this.sun, this.shine, this.warm);
    this.court.position.y = -0.1;
    this.far.frustumCulled = this.court.frustumCulled = this.stage.frustumCulled = this.warm.frustumCulled = false;
    this.warm.visible = false; this.warm.scale.setScalar(0);
    this.stage.position.set(0, STAGE.y, STAGE.z);
    for (const x of [-6, 7]) { const lamp = new THREE.PointLight('#ffa050', 8, 20, 1.6); lamp.position.set(x, 3, -5); this.lamps.push(lamp); this.object.add(lamp); }
    for (let i = 0; i < ORDER.length; i++) this.floors.push(groundPiece(i));
    for (const side of [-1, 1]) for (let slot = 0; slot < SEEN; slot++) {
      const group = new THREE.Group(), solid = new THREE.Mesh(undefined, this.solid), ground = new THREE.Mesh(this.floors[0], this.ground);
      group.scale.x = side; group.position.y = -0.1; group.add(solid, ground);
      this.pieces.push({ group, solid, ground, side, slot, is: -1 }); this.object.add(group);
    }
    for (let i = 0; i < 6; i++) { const mesh = new THREE.Mesh(undefined, this.solid); mesh.frustumCulled = false; this.actors.push(mesh); this.object.add(mesh); }
    const work = build('market'); let step = work.next(); while (!step.done) step = work.next();
    this.places.set('market', step.value); step.value.folk = this.folk.gather(step.value.place);
    this.enter(step.value);
  }

  // Puts a finished place on the scene
  private enter(b: Built) {
    const { place } = b, { light } = this;
    this.now = b;
    this.places.delete(place.id); this.places.set(place.id, b);
    const calm = CALMER[place.id] ?? 1; // the pale places are a little darker, so the notes stay the brightest thing
    light.uAbove.value.set(place.above).multiplyScalar(calm); light.uBelow.value.set(place.below); light.uSun.value.set(place.sun).multiplyScalar(0.62 * calm); light.uFrom.value.set(...place.from).normalize(); light.uHaze.value.set(place.haze);
    light.uPool.value.set(place.pool ?? place.lamp); light.uLamp.value.set(place.lamp); light.uThick.value = place.thick ?? 1; this.way.uPosts.value.set(...(place.posts ?? [0, 0])); for (const m of this.flags) m.geometry = b.flags;
    light.uWet.value = place.wet ? 1 : 0;
    this.ground.uniforms.uColor.value = b.color; this.ground.uniforms.uLit.value = b.lit;
    this.way.uPath.value = b.path; this.heaven.uniforms.uMap.value = b.sky; this.drifting.uniforms.uMap.value = b.clouds; this.clouds.visible = Boolean(b.clouds);
    (this.floor.uniforms.uColor.value as THREE.Color).set(place.floor);
    this.far.geometry = b.far; this.stage.geometry = b.stage; this.court.geometry = b.square;
    (this.paving.uniforms.uColor.value as THREE.Color).set(SPOT(place.id));
    this.actors.forEach((mesh, i) => { mesh.visible = i < b.actors.length; if (mesh.visible) { mesh.geometry = b.actors[i]; mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1); } });
    for (const p of this.pieces) p.is = -1;
    this.folk.show(b.folk); this.air.dress(place.air, place.flyers); this.surface = place.surface;
    this.sky.color.set(place.above).lerp(WHITE, 0.35); this.sky.groundColor.set(place.below); this.sun.color.set(place.sun).lerp(WHITE, 0.2); this.sun.position.set(-3, 6, 8);
    for (const lamp of this.lamps) lamp.color.set(place.lamp);
    this.tidy();
  }

  // Throws away the places that were not used for the longest time
  private tidy() {
    for (const [id, old] of this.places) { if (this.places.size <= KEEP) break; if (id !== this.now.place.id && id !== this.wanted) { discard(old); this.places.delete(id); } }
  }

  // Works on the next place for a few thousandths of a second per picture, then hands it to the graphics card bit by bit
  private prepare(next: PlaceId, renderer: THREE.WebGLRenderer) {
    this.warm.visible = false;
    if (this.fresh.length) { this.fresh.shift()!(); return; }
    if (this.making && this.making.id !== next) this.making = null;
    if (this.places.has(next)) return;
    this.making ??= { id: next, work: build(next) };
    const until = performance.now() + 2.5;
    while (performance.now() < until) {
      const step = this.making.work.next();
      if (!step.done) continue;
      const b = step.value; b.folk = this.folk.gather(b.place);
      const last = this.making.id; this.making = null;
      for (const t of [b.color, b.lit, b.path, b.sky, b.clouds]) if (t) this.fresh.push(() => renderer.initTexture(t));
      for (const g of [...b.stretches, b.far, b.stage, b.square, b.flags, ...b.actors, ...b.folk.map((m) => m.geometry)]) this.fresh.push(() => { this.warm.geometry = g; this.warm.visible = true; });
      this.fresh.push(() => { this.tidy(); this.places.set(last, b); });
      return;
    }
  }

  // Everything beside the road moves over for a wider one
  setExtra(extra: number) { this.extra = extra; this.track.position.x = extra; }
  apply(line: string) { this.strip.uniforms.uColor.value.set(line); }
  power() { this.wave = 0; }
  // What the world gives you for a combo. 25: the lamps light up one after the other along the road. 50: bunting falls open
  // between its posts, over the people at the sides. Every 100: fireworks, and everybody jumps
  celebrate(size: number) {
    this.run = 0; this.runs = 0;
    if (size > 0) { this.cheer = 1; this.hang(); }
    if (size >= 1) this.air.fireworks(4);
  }
  // Full combo: everything at once, and the fireworks are stars. Every note Perfect: golden stars, the light runs twice,
  // the ring of Smidge Power goes through the whole place, and people let go of their paper lanterns
  finale(perfect: boolean) {
    this.cheer = 1.4; this.run = 0; this.runs = perfect ? 1 : 0; this.hang(); this.air.fireworks(perfect ? 6 : 4, perfect ? 2 : 1);
    if (perfect) { this.wave = 0; this.air.release(); }
  }
  private hang() { this.light.uDrop.value = 0; this.hung = this.travel; }
  get place() { return this.now.place.id; }
  get ready() { return this.now.place.id === this.wanted && this.veil < 0.01; }

  update(v: View, smidge: THREE.Vector3, camera: THREE.Vector3, renderer: THREE.WebGLRenderer, width: number, height: number) {
    const singer = v.mode === 'singer', calm = v.pose.calm, { light } = this;
    const slow = (now: number, to: number, speed: number) => now + (to - now) * (1 - Math.exp(-v.dt * speed));

    // Which place? Without a style everything stays where it is
    if (v.style) this.wanted = PLACE_OF[v.style];
    this.prepare(this.places.has(this.wanted) && v.nextStyle && !v.menu ? PLACE_OF[v.nextStyle] : this.wanted, renderer);
    const leave = this.now.place.id !== this.wanted && this.places.has(this.wanted) && !this.fresh.length;
    this.veil = Math.min(1, Math.max(0, this.veil + (leave ? v.dt : -v.dt) / (v.menu || v.time < 1 ? 0.28 : 0.8)));
    if (leave && this.veil >= 1) this.enter(this.places.get(this.wanted)!);

    // The lights follow the song. They take about a second to come up and longer to go down
    const live = !v.menu && v.screen !== 'customize', combo = v.pose.combo;
    const [first, last] = v.section ? LIGHT[v.section] : LIGHT.verse;
    const wanted = v.menu ? 0.6 : first + (last - first) * ease(v.sinceStart / Math.max(1, v.sinceStart + v.untilEnd));
    this.lights = slow(this.lights, wanted, wanted > this.lights ? 2 : 1.1);
    this.party = slow(this.party, live && (v.section === 'chorus' || v.section === 'climax') ? 1 : 0, 1.8);
    this.quiet = slow(this.quiet, v.menu ? 1 : 0, 2);
    // And the world wakes up with your combo: at the start of a song it is still sleepy
    const awake = live ? Math.min(1, 0.02 + 0.52 * Math.sqrt(Math.min(1, combo / 100)) + 0.38 * this.lights + 0.15 * v.boost) : 0.66;
    this.wake = slow(this.wake, awake, awake > this.wake ? 1.3 : 0.45);
    if (live && combo < 2 && this.combo >= 25) this.gasp = 1; // oh no! Only for a moment
    this.combo = combo;
    this.gasp = Math.max(0, this.gasp - v.dt / 1.1); this.cheer = Math.max(0, this.cheer - v.dt / 1.8);
    this.wave += v.dt; this.run += v.dt; if (this.run > 1 && this.runs) { this.runs--; this.run = 0; }

    // The answer to the music. Calm songs (small force) get slow, soft movements over two beats; wild ones quick and strong ones.
    // The lights only ever swell a little, never faster than Swell allows
    const { force } = v, tempo = pace(v.pose) * (force < 0.42 ? 0.5 : 1), alive = live ? 0.35 + 0.65 * this.wake : 0.3, ease1 = calm ? 0.5 : 1;
    this.flow = (this.flow + (v.dt / Math.max(0.2, v.beatLen)) * tempo) % 800; this.spin = (this.spin + (calm ? 0 : v.dt * (0.35 + force * 0.9 + this.party * 0.5))) % (Math.PI * 50);
    const swell = this.kick.step(v.kick, force, v.dt) * (0.1 + 0.18 * force) * alive * ease1, snap = this.snare.step(v.snare, force, v.dt) * (0.12 + 0.24 * force) * alive * ease1;
    light.uSwell.value = swell; light.uSnap.value = snap; light.uHit.value = v.snare; light.uBeat.value = v.beat * tempo; light.uFlow.value = calm ? 0 : this.flow; light.uTurn.value = this.spin;
    light.uSway.value = calm ? 0 : (0.05 + 0.13 * force) * (0.4 + 0.6 * alive + 0.3 * this.party); light.uHop.value = calm ? 0 : this.party * (0.5 + 0.5 * force) + 0.25 * alive * (1 - this.party) * (live ? 1 : 0); light.uToss.value = calm || !live ? 0 : 0.5 + 0.5 * alive;
    // The light that runs along the road: about a second and a half from Smidge to the horizon
    light.uLift.value = this.run < 1.7 ? ease(this.run / 0.12) * (1 - ease((this.run - 1.1) / 0.6)) : 0; light.uRun.value = calm ? -99 : this.run * 52 - 4;
    light.uDrop.value = Math.min(9, light.uDrop.value + v.dt); const up = light.uDrop.value < PARTY;
    this.flags.forEach((m, i) => { m.visible = up; if (up) m.position.set((i ? 1 : -1) * ((singer ? PLAZA + 0.8 : i ? EDGE.right : EDGE.left) + this.extra), -0.1, singer ? 0 : this.travel - this.hung); });

    const back = 1 - v.boost * 0.14, { show } = this;
    light.uWake.value = this.wake; light.uGlow.value = (0.26 + this.wake * 0.9) * back * (1 + swell * 0.7) * (this.now.place.glow ?? 1); light.uCalm.value = calm ? 1 : 0; light.uTime.value = v.pose.idle % 3600;
    light.uPower.value = slow(light.uPower.value, v.boost, 4); light.uWave.value = this.wave < 4 && !calm ? this.wave * 30 - 2 : -99;
    light.uMist.value = ease(this.veil); light.uDim.value = (this.quiet + (1 - this.quiet) * (0.7 + this.wake * 0.26)) * back; light.uHud.value = 1 - this.quiet; light.uScreen.value.set(width, height);
    for (const lamp of this.lamps) lamp.intensity = (5 + this.lights * 8) * (1 + swell);
    this.shine.intensity = v.boost * 11 + this.lights * 2;
    this.shine.position.set(smidge.x - 1.6, smidge.y + (singer ? 6 : 2.2), smidge.z + (singer ? 6 : 1.8)); this.shine.distance = singer ? 24 : 9;

    this.roll(v, singer);
    show.time = v.pose.idle; show.beat = v.beat * pace(v.pose); show.wake = this.wake; show.party = this.party * (1 - this.quiet); show.power = v.boost; show.cheer = this.cheer; show.calm = calm; show.stage = singer; show.flow = this.flow; show.swell = swell; show.snap = snap; show.force = force; show.section = v.section;
    this.now.place.actors.forEach((a, i) => a.move?.(this.actors[i], show));
    this.drifting.uniforms.uGo.value = calm ? 0 : (v.pose.idle * 0.0012 + this.flow * 0.0004) % 1;
    const few = { low: 0.5, medium: 0.8, high: 1 }[v.effects];
    this.folk.clear(camera, smidge, singer ? 2.6 : 1.15, v.menu || v.ending ? (singer ? 9 : 5.5) : singer ? 3.4 : 6.2);
    light.uLens.value = v.menu ? 3.4 : 0;
    this.folk.update(singer, few, { travel: this.travel, loop: CROWD, extra: this.extra, beat: show.beat, party: show.party, cheer: Math.max(ease(this.cheer * 2), v.pose.cheer * 0.6), gasp: ease(this.gasp * 1.6), idle: v.pose.idle });
    this.air.update(v.dt, { low: 0.35, medium: 0.7, high: 1 }[v.effects], singer ? 0 : this.travel, this.extra, Math.max(v.boost, v.ending || (this.party > 0.5 && combo >= 200) ? 0.6 : 0), calm);

    const s = this.strip.uniforms, beatLen = v.beatLen / pace(v.pose);
    s.uSince.value = v.sinceStart % beatLen; s.uBeat.value = beatLen; s.uSpeed.value = v.speed; s.uAwake.value = 1 - this.quiet;
  }

  // Rides past at the speed of the road. In a menu it slows down and stops with a quiet spot beside Smidge
  private roll(v: View, singer: boolean) {
    if (v.menu) {
      if (this.stop <= this.travel - LONG || this.quiet < 0.1) this.stop = Math.ceil((this.travel + 9 - REST) / LONG) * LONG + REST;
      const rate = Math.max(1, v.speed / Math.max(4, this.stop - this.travel));
      if (this.quiet > 0.1 || this.stop > this.travel) this.travel += (this.stop - this.travel) * (v.pose.calm ? 1 : 1 - Math.exp(-v.dt * rate));
    } else {
      const now = v.time * v.speed;
      if (Math.abs(now + this.from - this.travel) > 6) this.from = this.travel - now; // another song, or another speed: go on from here
      this.travel = now + this.from;
    }
    const gone = singer ? 0 : this.travel, first = Math.floor((gone - 12) / LONG), { extra } = this;
    for (const p of this.pieces) {
      const nth = first + p.slot, is = which(nth, p.side), z = gone - nth * LONG;
      if (p.is !== is) { p.is = is; p.solid.geometry = this.now.stretches[is]; p.ground.geometry = this.floors[is]; }
      const x = singer ? (z < -30 ? 16.5 : PLAZA) : p.side > 0 ? EDGE.right : EDGE.left;
      p.group.position.set(p.side * (x + extra), -0.1, z);
      p.group.visible = z - LONG < 9 && z > -96;
    }
    this.runnerThings.visible = !singer; this.stage.visible = this.court.visible = singer;
    // The lights over the square swing slowly from side to side
    this.paving.uniforms.uSwing.value = v.pose.calm ? 0.6 : (v.pose.idle * 0.45) % (Math.PI * 200); this.paving.uniforms.uSpots.value = singer ? 0.1 + this.party * 0.2 + v.boost * 0.08 : 0; this.court.scale.x = 1 + this.extra / 5;
    this.square.visible = singer; this.square.scale.x = (PLAZA + extra) * 2 + 0.2;
    this.road.scale.x = ROAD + extra * 2 + 0.5;
    this.way.uShift.value = mod(gone, LONG);
  }
}
const REST = 1.5; // where in a stretch the world stops in a menu: the lamp posts and big things are not behind his hat then
const CALMER: Partial<Record<PlaceId, number>> = { sky: 0.8, toys: 0.88 };
const WHITE = new THREE.Color('#ffffff');
