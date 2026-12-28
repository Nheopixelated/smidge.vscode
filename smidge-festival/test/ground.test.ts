// Nothing in the world may hang in the air: everything touches the ground, or something that stands on it.
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { ORDER, which } from '../src/scene/backdrop';
import { PLACES, type PlaceId } from '../src/scene/places';
import { Builder } from '../src/scene/places/build';
import { bunting } from '../src/scene/places/party';
import { square } from '../src/scene/places/square';

beforeAll(() => vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) }));
afterAll(() => vi.unstubAllGlobals());

const NEAR = 0.13; // so close counts as touching
const loose = (b: Builder) => {
  const q = (b as unknown as { boxes: number[] }).boxes, all: number[][] = [];
  for (let o = 0; o < q.length; o += 15) { const c = Math.abs(q[o + 7]), s = Math.abs(q[o + 8]), w = (q[o + 3] * c + q[o + 5] * s) / 2, d = (q[o + 3] * s + q[o + 5] * c) / 2; all.push([q[o] - w, q[o] + w, q[o + 1], q[o + 1] + q[o + 4], q[o + 2] - d, q[o + 2] + d]); }
  const touch = (a: number[], c: number[]) => a[0] < c[1] + NEAR && c[0] < a[1] + NEAR && a[2] < c[3] + NEAR && c[2] < a[3] + NEAR && a[4] < c[5] + NEAR && c[4] < a[5] + NEAR;
  const next = all.filter((a) => a[2] <= 0.3); let left = all.filter((a) => a[2] > 0.3);
  while (next.length && left.length) { const a = next.pop()!; left = left.filter((c) => { if (!touch(a, c)) return true; next.push(c); return false; }); }
  return left.map((a) => a.map((x) => x.toFixed(1)).join(' '));
};

test.each(Object.keys(PLACES) as PlaceId[])('nothing floats in %s', (id) => {
  const place = PLACES[id];
  place.stretches.forEach((draw, i) => { const b = new Builder().reseed(i * 7 + 3); place.curb(b); draw(b); expect(loose(b), `stretch ${i}`).toEqual([]); });
  for (const [name, seed, draw] of [['skyline', 5, (b: Builder) => place.skyline(b)], ['stage', 9, (b: Builder) => place.stage(b)], ['square', 11, (b: Builder) => square(b, id)], ['bunting', 1, (b: Builder) => bunting(b, id)]] as const) { const b = new Builder(true).reseed(seed); draw(b); expect(loose(b), name).toEqual([]); }
});

test('left and right never show the same thing at once', () => {
  expect([...ORDER].sort((a, b) => a - b)).toEqual(ORDER.map((_, i) => i));
  for (const id of Object.keys(PLACES) as PlaceId[]) expect(PLACES[id].stretches, id).toHaveLength(ORDER.length);
  for (let first = -7; first < 30; first++) { const seen = [0, 1, 2, 3, 4].flatMap((n) => [which(first + n, 1), which(first + n, -1)]); expect(new Set(seen).size).toBe(10); }
});
