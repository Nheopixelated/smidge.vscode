// The world answers the music: gently, without tearing anything apart, and without getting in the way of the notes.
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { REST, Swell } from '../src/scene/force';
import { PLACES, type PlaceId } from '../src/scene/places';
import { ARM, Builder, KINDS, MOVE } from '../src/scene/places/build';
import { bunting, PARTY } from '../src/scene/places/party';
import { KINDS as PEOPLE, person, type Job } from '../src/scene/places/people';
import type { FolkKind } from '../src/scene/places/place';

beforeAll(() => vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) }));
afterAll(() => vi.unstubAllGlobals());
const ids = Object.keys(PLACES) as PlaceId[], lifts: number[] = [MOVE.hop, MOVE.toss, MOVE.bob];
const moving = (b: Builder) => { const a = b.geometry().attributes.arm.array, all: { kind: number; arm: number[] }[] = []; for (let i = 0; i < a.length; i += 4) if (a[i + 3]) all.push({ kind: a[i + 3] % KINDS, arm: [a[i], a[i + 1], a[i + 2]] }); return all; };

test('lamps never flicker, however fast the drums are', () => {
  for (const force of [0.35, 0.7, 1]) for (const gap of [0.05, 0.11, 0.2, 0.5, 1]) {
    const swell = new Swell(); let last = 0, rises = 0, up = false, next = 0;
    for (let t = 0; t < 10; t += 1 / 60) {
      let hit = 0; if (t >= next) { hit = 1; next += gap; }
      const now = swell.step(hit, force, 1 / 60); expect(Math.abs(now - last)).toBeLessThan(0.32); expect(now).toBeLessThanOrEqual(1);
      if (now > last + 1e-4 && !up) { up = true; rises++; } else if (now < last) up = false;
      last = now;
    }
    expect(rises / 10).toBeLessThanOrEqual(3.1);
  }
  expect(1 / REST).toBeLessThan(3);
});

test.each(ids)('in %s every piece of roadside keeps time, and nothing is torn apart', (id) => {
  const place = PLACES[id], seen = new Set<number>();
  const check = (name: string, draw: (b: Builder) => void, seed: number) => {
    const b = new Builder().reseed(seed); draw(b); const all = moving(b);
    // A corner further than five units from the point it moves around doesn't fit into its number, and would come off
    for (const { kind, arm } of all) { seen.add(kind); if (arm.some((v) => Math.abs(v) >= 127)) throw new Error(`${name}: something moves around a point that is too far away (${Object.keys(MOVE)[kind - 1]}, ${arm.map((v) => (v / ARM).toFixed(1))})`); if (lifts.includes(kind)) expect(arm[1]).toBeLessThanOrEqual(2 * ARM); }
    return all.length;
  };
  place.stretches.forEach((draw, i) => expect(check(`stretch ${i}`, draw, i * 7 + 3), `stretch ${i}`).toBeGreaterThan(40));
  check('stage', (b) => place.stage(b), 9); check('skyline', (b) => place.skyline(b), 5);
  expect(seen.size).toBeGreaterThanOrEqual(5);
});

test('everybody who has a job stands on the ground', () => {
  const jobs: Job[] = ['cook', 'keeper', 'sweep', 'drum', 'sticks', 'guitar', 'horn', 'camera', 'read', 'juggle', 'carry', 'smith', 'fish', 'dance', 'wait'];
  for (const kind of Object.keys(PEOPLE) as FolkKind[]) for (const job of jobs) {
    const b = new Builder(); person(b, kind, '#a0a0a0', job, 0, 0); const p = b.geometry().attributes.position; let low = 9, high = 0;
    for (let i = 0; i < p.count; i++) { low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); }
    expect(low, `${kind} ${job}`).toBeLessThan(0.05); expect(high, `${kind} ${job}`).toBeLessThan(2.6);
  }
});

test('the bunting keeps clear of the road, is light, and is soon gone', () => {
  for (const id of ids) {
    const b = new Builder(); bunting(b, id); const g = b.geometry(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) < 2) throw new Error(`${id}: bunting over the path at ${p.getX(i)}`);
    expect(g.index!.count / 3).toBeLessThan(6000); expect(moving(b).length).toBe(p.count); // all of it folds away
  }
  expect(PARTY).toBeLessThanOrEqual(2.5);
});
