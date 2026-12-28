// The places the songs play in: every style has one, they stay within what a slow computer can draw, and nothing is left behind.
import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { STYLES, type StyleId } from '../src/music/song';
import { build, discard } from '../src/scene/backdrop';
import { borders } from '../src/scene/highway';
import { Builder } from '../src/scene/places/build';
import { square } from '../src/scene/places/square';
import { ROAD } from '../src/scene/view';
import { Folk, RUN, SEATS } from '../src/scene/folk';
import { worldLight } from '../src/scene/paint';
import { PLACES, PLACE_OF, type PlaceId } from '../src/scene/places';

const ids = Object.keys(PLACES) as PlaceId[];
// Drawing on a canvas needs a browser. Here only the shapes matter
beforeAll(() => vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) }));
afterAll(() => vi.unstubAllGlobals());
const whole = (id: PlaceId) => { const work = build(id); let steps = 0, step = work.next(); while (!step.done) { steps++; step = work.next(); } return { built: step.value, steps }; };

test('every style of music has a place, and every place has music', () => {
  for (const style of Object.keys(STYLES) as StyleId[]) expect(PLACES[PLACE_OF[style]], style).toBeTruthy();
  for (const id of ids) expect(Object.values(PLACE_OF), id).toContain(id);
});

test.each(ids)('%s is full, but not too heavy, and is built in small steps', (id) => {
  const { built, steps } = whole(id), triangles = (g: THREE.BufferGeometry) => (g.index?.count ?? 0) / 3;
  expect(built.stretches).toHaveLength(10);
  for (const g of built.stretches) { expect(triangles(g)).toBeGreaterThan(800); expect(triangles(g)).toBeLessThan(40000); }
  expect(triangles(built.far)).toBeLessThan(60000);
  expect(built.place.folk).toHaveLength(3);
  expect(steps).toBeGreaterThan(20); // so it never stops the game for long
  for (const g of [...built.stretches, built.far, built.stage, ...built.actors]) for (const x of g.attributes.position.array) if (!Number.isFinite(x)) throw new Error('a corner is nowhere');
  // Nothing of the roadside may stand on the road or on the runner's path
  for (const g of built.stretches) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < -0.9 && p.getY(i) < 2.6) throw new Error(`something stands on the road at ${p.getX(i)}, ${p.getY(i)}, ${p.getZ(i)}`); }
});

test('the square and the borders keep the road free', () => {
  for (const id of ids) { const b = new Builder(true); square(b, id); const p = b.geometry().attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 2.9) throw new Error(`${id}: something of the square stands on the road`); }
  for (const b of borders) { const p = b.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < ROAD / 2 - 1e-4 || p.getY(i) > 0.4) throw new Error('a border covers the notes'); }
  expect(borders).toHaveLength(7);
});

test('leaving a place gives everything back to the graphics card', () => {
  const { built } = whole('forest'), folk = new Folk(worldLight());
  built.folk = folk.gather(built.place);
  const left = new Set<object>(), keep = (x: THREE.BufferGeometry | THREE.Texture | null) => { if (!x) return; left.add(x); (x as THREE.Texture).addEventListener('dispose', () => left.delete(x)); };
  [...built.stretches, built.far, built.stage, built.square, built.flags, ...built.actors, ...built.folk.map((m) => m.geometry), built.color, built.lit, built.path, built.sky, built.clouds].forEach(keep);
  expect(left.size).toBeGreaterThan(15);
  discard(built);
  expect(left.size).toBe(0);
});

test('the people move between the road and the stage and back without getting lost', () => {
  const folk = new Folk(worldLight()), { built } = whole('market'), people = folk.gather(built.place);
  folk.show(people);
  const go = (stage: boolean, few = 1) => { folk.update(stage, few, { travel: 0, loop: 144, extra: 0, beat: 0, party: 0, cheer: 0, gasp: 0, idle: 0 }); return people.reduce((n, m) => n + (m.geometry as THREE.InstancedBufferGeometry).instanceCount, 0); };
  const spots = () => Array.from(people[0].geometry.getAttribute('spot').array.slice(0, 40));
  const road = go(false), before = spots(), seats = go(true);
  expect(spots()).not.toEqual(before);
  expect(road + seats).toBeGreaterThanOrEqual(RUN + SEATS);
  expect(go(false)).toBe(road); expect(spots()).toEqual(before);
  expect(go(false, 0.5)).toBeLessThan(road);
});
