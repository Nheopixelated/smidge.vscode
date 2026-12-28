import * as THREE from 'three';
import { expect, test } from 'vitest';
import { BlockSmidge } from '../src/smidge/BlockSmidge';
import { cleanLooks, cleanOutfit, DEFAULT_OUTFIT, findItem, ITEMS, LOOKS, owns, reached, sameOutfit, skinOf, type Feats } from '../src/smidge/outfits';
import { SONGS } from '../src/music/songs';

const songs = (n: number, accuracy: number, full = false, level = 'easy') => Object.fromEntries(SONGS.slice(0, n).map((s) => [s.id, { [level]: { accuracy, full } }]));
const feats = (songBests: Feats['songBests'] = {}, streak = 0): Feats => ({ songBests, streak });
const got = (r: Feats) => ITEMS.filter((i) => i.goal && reached(i, r)).map((i) => i.id).sort();

test('every item has its own id, a shape for its place, and a price or a goal', () => {
  expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
  for (const i of ITEMS) {
    expect(i.id).toMatch(/^[a-z][a-z0-9-]{0,29}$/); // what coins.ts accepts
    expect(Boolean(i.skin) === (i.slot === 'color') && Boolean(i.hat) === (i.slot === 'hat') && Boolean(i.extra) === ['face', 'body'].includes(i.slot), i.id).toBe(true);
    expect(i.goal ? i.price === 0 : i.price > 0 || DEFAULT_OUTFIT[i.slot] === i.id, i.id).toBe(true);
    expect(Boolean(i.extra?.flap)).toBe(Boolean(i.extra?.from));
  }
  expect(cleanOutfit(DEFAULT_OUTFIT)).toEqual(DEFAULT_OUTFIT);
});

test('special items need the right feats, and can never be bought', () => {
  expect(got(feats())).toEqual([]);
  expect(got(feats(songs(4, 0.95)))).toEqual([]);
  expect(got(feats(songs(5, 0.95)))).toEqual(['crown']);
  expect(got(feats(songs(15, 0.95)))).toEqual(['crown', 'gold']);
  expect(got(feats(songs(1, 0.5, true)))).toEqual(['medal']);
  expect(got(feats(songs(5, 0.5, true)))).toEqual(['halo', 'medal']);
  expect(got(feats({}, 7))).toEqual(['flame']);
  expect(got(feats({ 'error-four-oh-fun': { expert: { accuracy: 0.96, full: false } } }))).toEqual(['galaxy']);
  expect(got(feats({ 'error-four-oh-fun': { hard: { accuracy: 0.96, full: false } } }))).toEqual([]);
  // The same song on two difficulties is still one song
  expect(got(feats(Object.fromEntries(SONGS.slice(0, 3).map((s) => [s.id, { easy: { accuracy: 1, full: false }, hard: { accuracy: 1, full: false } }]))))).toEqual([]);
  // With five lanes it is still the same song, and five-lane Endless is no song at all
  const five = (n: number) => Object.fromEntries(Object.entries(songs(n, 0.95, true)).map(([id, x]) => [`${id}-5`, x]));
  expect(got(feats({ ...songs(4, 0.95, true), ...five(4) }))).toEqual(['medal']);
  expect(got(feats({ ...songs(4, 0.95, true), ...five(5) }))).toEqual(['crown', 'halo', 'medal']);
  expect(got(feats({ 'endless-5': { expert: { accuracy: 1, full: true } } }))).toEqual([]);
  expect(got(feats({ 'error-four-oh-fun-5': { expert: { accuracy: 0.96, full: false } } }))).toEqual(['galaxy']);
  expect(owns(findItem('crown')!, { crown: 0 }, feats())).toBe(false);
  expect([owns(findItem('clay')!, {}, feats()), owns(findItem('mint')!, {}, feats()), owns(findItem('mint')!, { mint: 60 }, feats())]).toEqual([true, false, true]);
});

test('Smidge can wear everything, changes completely, and leaves nothing behind', () => {
  const smidge = new BlockSmidge();
  const look = () => { const list: string[] = []; smidge.object.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.computeBoundingBox(); list.push(`${o.geometry.attributes.position.count}:${o.geometry.boundingBox!.max.toArray().map((x: number) => x.toFixed(2))}`); } }); return list.sort(); };
  const plain = look();
  for (const item of ITEMS) {
    smidge.wear({ ...DEFAULT_OUTFIT, [item.slot]: item.id });
    if (DEFAULT_OUTFIT[item.slot] !== item.id && item.slot !== 'color') expect(look(), item.id).not.toEqual(plain);
  }
  smidge.wear({ color: 'clay', hat: '', face: '', body: '' });
  expect(look().length).toBe(plain.length - 2);
  smidge.wear(DEFAULT_OUTFIT);
  expect(look()).toEqual(plain);
  smidge.dispose();
});

test('paint changes the clay and what is made of it, but never the pattern', () => {
  const cow = findItem('cow')!.skin!, red = skinOf({ ...DEFAULT_OUTFIT, color: 'cow', paint: '#e8505b' });
  expect(skinOf({ ...DEFAULT_OUTFIT, color: 'cow' })).toBe(cow);
  expect(red.body).toBe('#e8505b');
  expect(red.marks!.length).toBe(cow.marks!.length);
  expect(red.marks!.map((m) => m[6])).toEqual(cow.marks!.map((m) => (m[6] === cow.body ? '#e8505b' : m[6])));
  // Whatever you pick, his dark eyes stay visible and he never glares
  const bright = (c: string) => [0.3, 0.59, 0.11].reduce((a, k, i) => a + (k * parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)) / 255, 0);
  for (const paint of ['#000000', '#0000ff', '#1a1026', '#ffffff', '#ffff00', '#00ff00']) { const b = bright(skinOf({ ...DEFAULT_OUTFIT, paint }).body); expect(b, paint).toBeGreaterThan(0.28); expect(b, paint).toBeLessThan(0.93); }
});

test('paint and kept looks: good ones are saved, broken ones are left out', () => {
  expect(cleanOutfit({ ...DEFAULT_OUTFIT, paint: '#ABCDEF' })).toEqual({ ...DEFAULT_OUTFIT, paint: '#abcdef' });
  for (const paint of ['', 'red', '#12345', 5, null, '#1234567']) expect('paint' in cleanOutfit({ ...DEFAULT_OUTFIT, paint })).toBe(false);
  const cow = { color: 'cow', hat: '', face: 'nose', body: 'cape' };
  expect(cleanLooks([cow, null, 5, { hat: 'nope' }, null])).toEqual([cow, null, null, DEFAULT_OUTFIT]);
  for (const bad of [undefined, null, 'x', {}, [null, 3]]) expect(cleanLooks(bad)).toEqual([]);
  expect(cleanLooks(Array(50).fill(cow))).toHaveLength(LOOKS);
  expect([sameOutfit(cow, { ...cow, paint: '' }), sameOutfit(cow, { ...cow, paint: '#abcdef' }), sameOutfit(cow, { ...cow, hat: 'cap' })]).toEqual([true, false, false]);
});
