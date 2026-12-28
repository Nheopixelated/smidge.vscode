import * as THREE from 'three';
import { expect, test } from 'vitest';
import { BlockSmidge } from '../src/smidge/BlockSmidge';
import { cleanOutfit, DEFAULT_OUTFIT, findItem, ITEMS, owns, reached, type Feats } from '../src/smidge/outfits';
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
