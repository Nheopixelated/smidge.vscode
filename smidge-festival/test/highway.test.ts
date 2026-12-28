// The road and everything that is played on it: it stays in its own lane, it is easy to see everywhere, and it is where the music says.
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { LiveNote } from '../src/game/judge';
import { DEFAULTS, FIFTH_PRESETS, HIGHWAY_PRESETS, NOTE_PRESETS } from '../src/settings';
import { capShape, deadShape, drumShape, frameShape, lightOf, MARKS, matte, RIBBON, SIGNS, skinShape } from '../src/scene/drums';
import { Sparks } from '../src/scene/effects';
import { Highway, MAX, roadColor, ROADS, ROAD_SPREAD } from '../src/scene/highway';
import { extraSide, LANE, laneX, ROAD, type View } from '../src/scene/view';

beforeAll(() => vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ width: 10 }), set: () => true }) }) }));
afterAll(() => vi.unstubAllGlobals());

const note = (time: number, lane: number, dur = 0, more: Partial<LiveNote> = {}) => ({ id: time * 100 + lane, time, lane, dur, state: 'waiting', paid: 0, ...more }) as LiveNote;
const view = (notes: LiveNote[], more: Partial<View> = {}) => ({
  time: 0, dt: 1 / 60, beat: 0, sinceStart: 0, untilEnd: 99, beatLen: 0.5, nextBeatLen: 0.5, speed: 10, notes, down: [], multiplier: 1, boost: 0,
  mode: 'runner', menu: false, pose: { calm: false, beatLen: 0.5 }, ...more
}) as unknown as View;
type Inside = Record<'dead' | 'caps' | 'ribbons' | 'ropes' | 'knots' | 'frames', THREE.InstancedMesh> & { drums: THREE.InstancedMesh[]; moving: THREE.InstancedMesh[]; spans: THREE.BufferAttribute };
const road = (lanes = 4) => { const h = new Highway(); h.apply(DEFAULTS); h.setLanes(lanes); h.surface(0, 0); return Object.assign(h, { in: h as unknown as Inside }); };
const at = (mesh: THREE.InstancedMesh, i = 0) => { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); return new THREE.Vector3().setFromMatrixPosition(m); };
const half = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return Math.max(-g.boundingBox!.min.x, g.boundingBox!.max.x); };

test('drums, their ends, pads and marks stay inside their own lane', () => {
  const shapes: Record<string, THREE.BufferGeometry> = { dead: deadShape(), cap: capShape(), frame: frameShape(), ...Object.fromEntries(Object.entries(MARKS).map(([k, make]) => [k, make()])), ...Object.fromEntries(SIGNS.flatMap((_, i) => [[`drum ${i}`, drumShape(i)], [`skin ${i}`, skinShape(i)]])) };
  for (const [name, g] of Object.entries(shapes)) expect(half(g), name).toBeLessThan(LANE / 2);
  expect(RIBBON).toBeLessThan(2 * half(shapes['drum 0']));
  expect(half(shapes.cap)).toBeGreaterThan(RIBBON / 2); // so the end sticks out on both sides
});

test('every lane has a sign of its own', () => {
  expect(new Set(SIGNS.map((s) => s.join())).size).toBe(5);
  for (const s of SIGNS) for (const row of s) expect(row).toMatch(/^[#.]{5}$/);
});

describe('what a hit throws around', () => {
  const thrown = (s: Sparks) => {
    const g = (s.object.children[0] as THREE.Points).geometry, get = (n: string) => g.attributes[n], out: { x: number; far: number; z: number; size: number }[] = [];
    // The air stops everything after push / 3.4
    for (let i = 0; i < get('life').count; i++) if (get('life').getX(i) > -9) out.push({ x: get('position').getX(i), far: get('position').getX(i) + get('push').getX(i) / 3.4, z: get('position').getZ(i), size: get('life').getZ(i) });
    return out;
  };
  test.each([4, 5])('with %i lanes a hit never reaches the lane beside it', (lanes) => {
    for (let lane = 0; lane < lanes; lane++) for (const how of ['perfect', 'great', 'good', 'hold', 'knot'] as const) {
      const s = new Sparks(); s.lanes = lanes; s.update(1, 900);
      for (let i = 0; i < 20; i++) { if (how === 'hold') { s.update(0.2, 900); s.hold(lane, '#ff4fd8'); } else if (how === 'knot') s.knot(lane, '#ff4fd8'); else s.hit(lane, '#ff4fd8', how); }
      const all = thrown(s); expect(all.length).toBeGreaterThan(10);
      for (const p of all) for (const x of [p.x, p.far]) expect(Math.abs(x - laneX(lane, lanes)) + p.size / 2, how).toBeLessThan(LANE / 2);
    }
  });
  test.each([4, 5])('with %i lanes confetti stays off the road, and a hundred is bigger than twenty five', (lanes) => {
    const count = [0, 0.5, 1].map((size) => {
      const s = new Sparks(); s.lanes = lanes; s.update(1, 900); s.celebrate(DEFAULTS.noteColors, size);
      const all = thrown(s); for (const p of all) for (const x of [p.x, p.far]) expect(Math.abs(x) - p.size / 2).toBeGreaterThan(ROAD / 2 + extraSide(lanes));
      expect(all.some((p) => p.x < 0) && all.some((p) => p.x > 0)).toBe(true);
      return all.length;
    });
    expect(count[1]).toBeGreaterThan(count[0] * 1.5); expect(count[2]).toBeGreaterThan(count[1] * 1.5);
  });
  test('low effects draw much less, and the end of a perfect song is the biggest of all', () => {
    const run = (amount: number, f: (s: Sparks) => void) => { const s = new Sparks(); s.amount = amount; s.update(1, 900); f(s); return thrown(s).length; };
    const [clean, perfect, big] = [run(1, (s) => s.finale(DEFAULTS.noteColors, false)), run(1, (s) => s.finale(DEFAULTS.noteColors, true)), run(1, (s) => s.celebrate(DEFAULTS.noteColors, 1))];
    expect(clean).toBeGreaterThan(big); expect(perfect).toBeGreaterThan(clean * 1.3); expect(perfect).toBeLessThan(1400);
    expect(run(0.35, (s) => s.finale(DEFAULTS.noteColors, true))).toBeLessThan(perfect * 0.45);
  });
});

test('a long note ends exactly when you should let go, with a cap at that spot', () => {
  const h = road(), long = note(1, 2, 1.5);
  h.update(view([long]));
  const { caps, drums, ribbons, spans } = h.in;
  expect([caps.count, drums[2].count, ribbons.count]).toEqual([1, 1, 1]);
  expect(at(drums[2]).z).toBeCloseTo(-10); expect(at(caps).z).toBeCloseTo(-25); expect(at(caps).x).toBeCloseTo(laneX(2));
  expect([spans.getX(0), spans.getY(0)].map((x) => +x.toFixed(3))).toEqual([-10, -25]);
  h.update(view([long], { time: 2.5 })); expect(at(caps).z).toBeCloseTo(0);
  // While you hold it, its drum stays on the pad however long it is
  long.state = 'holding'; h.update(view([long], { time: 2 })); expect(at(drums[2]).z).toBe(0); expect(at(caps).z).toBeCloseTo(-5);
  // Let go too early: no drum any more, and the ribbon is torn where you let go
  Object.assign(long, { state: 'dropped', paid: 0.5 }); h.update(view([long], { time: 1.6 }));
  expect(drums[2].count).toBe(0); expect(spans.getX(0)).toBeCloseTo(1); expect(spans.getZ(0)).toBe(2);
});

test('missed notes lose their color, and only two notes at once are tied together', () => {
  const h = road(); h.update(view([note(0.5, 0, 0, { state: 'missed' }), note(1, 1), note(1, 3), note(1.5, 2)]));
  expect([h.in.dead.count, h.in.ropes.count, h.in.knots.count, ...h.in.drums.map((d) => d.count)]).toEqual([1, 1, 1, 0, 1, 1, 1, 0]);
  expect(at(h.in.knots).x).toBeCloseTo((laneX(1) + laneX(3)) / 2);
});

test('there is never more on the road than fits, and nothing behind a menu', () => {
  const h = road(5), many = Array.from({ length: 600 }, (_, i) => note(i * 0.001, i % 5, i % 2 ? 0.5 : 0));
  h.update(view(many)); let most = 0;
  for (const m of h.in.moving) { expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count); most = Math.max(most, m.count); }
  expect(h.in.drums.reduce((n, d) => n + d.count, 0)).toBeLessThanOrEqual(MAX); expect(most).toBeGreaterThan(30); expect(h.in.frames.count).toBe(5);
  h.update(view(many, { menu: true })); for (const m of h.in.moving) expect(m.count).toBe(0);
});

// WCAG contrast: 3 to 1 is enough for big shapes
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
test.each(ROADS.map((_, i) => i))('in place %i every lane color stands out from the road', (kind) => {
  for (const [name, [highway]] of Object.entries(HIGHWAY_PRESETS)) for (const second of [0, 1]) {
    const ground = lightOf(roadColor(kind, highway, second)) * (1 + ROAD_SPREAD); // against its brightest stone
    for (const [set, colors] of Object.entries(NOTE_PRESETS)) for (const c of [...colors, FIFTH_PRESETS[set]]) expect(contrast(lightOf(matte(new THREE.Color(c))), ground), `${c} of ${set} on ${name}`).toBeGreaterThan(3);
  }
});

test('nothing glows by itself, whatever color you choose', () => {
  for (const c of ['#ffffff', '#ffff00', '#00ffff', ...Object.values(NOTE_PRESETS).flat()]) expect(lightOf(matte(new THREE.Color(c)))).toBeLessThan(0.8); // the glow in Stage.ts starts at 0.8
});
