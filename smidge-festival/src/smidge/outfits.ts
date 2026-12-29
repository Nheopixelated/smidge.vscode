// Everything Smidge can wear: colors, hats and accessories, and what they cost.
// Never change or reuse an id: what people bought is saved under it.
// All shapes are made of blocks: [x, y, z, width, height, depth, color]. x and z are the middle, y is the bottom.
// Smidge's body goes from x -13 to 13, y 2 to 19 and z -8 to 8. His face is at z = 8. Hats start at y = 0.
import { levelOf } from '../game/levels';
import { DIFFICULTIES } from '../game/difficulty';
import { gradeOf } from '../game/grade';
import type { Block } from '../scene/blocks';

export type Slot = 'color' | 'hat' | 'face' | 'body';
export type Outfit = Record<Slot, string> & { paint?: string }; // '' = nothing there. paint: a color of your own, below the pattern

export interface Skin { body: string; shade: string; light: string; cheek: string; marks?: Block[] }
export interface Hat {
  base: Block[];
  tip?: Block[]; // the loose part that flops about, measured from its own bottom
  bend?: number; // how high up the tip starts
  glow?: boolean; // the tip shines by itself
}
export interface Extra {
  blocks: Block[];
  flap?: Block[]; // hangs from the point `from` and waves about
  from?: [number, number, number];
  behind?: boolean; // worn on his back, so the shop turns him around
}
// What people have done so far, for the items that can't be bought
export interface Feats { songBests: Record<string, Partial<Record<string, { accuracy: number; full: boolean }>>>; streak: number }
export interface Goal { text: string; need: number; have: (r: Feats) => number }

export interface Item { id: string; name: string; about: string; slot: Slot; price: number; goal?: Goal; skin?: Skin; hat?: Hat; extra?: Extra }

// Results with five lanes are saved as <song>-5. It is still the same song
const baseSong = (id: string) => id.replace(/-5$/, '');
const songsWith = (r: Feats, good: (b: { accuracy: number; full: boolean }, id: string, d: (typeof DIFFICULTIES)[number]) => boolean) =>
  new Set(Object.entries(r.songBests).flatMap(([id, levels]) => {
    const song = baseSong(id);
    return song !== 'endless' && DIFFICULTIES.some((d) => levels[d] && good(levels[d], song, d)) ? [song] : [];
  })).size;
const sGrades = (r: Feats) => songsWith(r, (b) => gradeOf(b.accuracy) === 'S');
const fullCombos = (r: Feats) => songsWith(r, (b) => b.full);

const GOLD = '#ffd166', PALE = '#fff2ae', BRASS = '#c98a2b', WHITE = '#cdc7dc', DIM = '#a49cc0', INK = '#1a1026', PLUM = '#2a1c4a'; // the white is a soft one: pure white would glare in the stage light
// Hides inside the head, so no gap shows when the hat bounces
const inside = (color: string): Block => [0, -2.5, 0, 17, 2.6, 9, color];
const both = (make: (side: number) => Block[]): Block[] => [-1, 1].flatMap(make);
// A layer without sharp corners: two boxes crossed over each other. cut = how much of the corners is gone
const round = (y: number, w: number, h: number, d: number, color: string, cut = 1.5, x = 0, z = 0): Block[] => [[x, y, z, w, h, d - cut * 2, color], [x, y, z, w - cut * 2, h, d, color]];
// Little flat pixels on his front (z = 8), back (z = -8) or side (x = 13 or -13), each as [x or z, y, size, height]
const spots = (at: 'front' | 'back' | 'left' | 'right', color: string, list: number[][]): Block[] => list.map(([a, y, w, h = w]): Block =>
  at === 'front' || at === 'back' ? [a, y, at === 'front' ? 8 : -8, w, h, 0.5, color] : [at === 'right' ? 13 : -13, y, a, 0.5, h, w, color]);
const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
// Glasses rest on his sides, so they look worn and not glued on
const arms = (y: number, color: string): Block[] => both((s): Block[] => [[s * 11.6, y, 8.9, 4.2, 1.1, 0.9, color], [s * 13.4, y, 4.4, 0.8, 1.1, 9.8, color], [s * 13.4, y - 1.4, -0.8, 0.8, 2.4, 1.2, color]]);

const colors: Item[] = [
  { id: 'clay', name: 'Classic clay', about: 'The Smidge you know and love.', slot: 'color', price: 0, skin: { body: '#2f56b8', shade: '#1f3b86', light: '#7ea2f4', cheek: '#ff8aa8' } },
  { id: 'mint', name: 'Mint', about: 'Smells fresh. Probably.', slot: 'color', price: 60, skin: { body: '#74d9a8', shade: '#459c74', light: '#bdfbdc', cheek: '#ff9ab5',
    // A sprig of mint on his back and a leaf by his cheek
    marks: [...spots('back', '#3c8a63', [[0, 6, 1.1, 7]]), ...([[-2.4, 7.4], [2.4, 9], [-2.4, 11], [2.2, 12.4]] as const).flatMap(([x, y]): Block[] => [[x, y, -8, 3.4, 1.8, 0.7, '#4fb483'], [x * 1.25, y + 0.5, -8.2, 1.8, 0.8, 0.7, '#bdfbdc']]), [10.6, 14, 8, 3, 1.6, 0.6, '#4fb483'], [11.2, 14.4, 8.2, 1.4, 0.7, 0.6, '#bdfbdc']] } },
  { id: 'sky', name: 'Sky', about: 'Blue all day, even when it rains.', slot: 'color', price: 60, skin: { body: '#68b2ee', shade: '#3c79b2', light: '#bce1ff', cheek: '#ff9ac4',
    // Clouds drift all the way around him
    marks: [...spots('back', '#d3e6f5', [[-5, 10, 8, 2], [-5.6, 12, 4, 1.6], [6.4, 6, 7, 1.8], [7, 7.8, 3.4, 1.4]]), ...spots('right', '#d3e6f5', [[-2.6, 13, 6, 1.7], [-3, 14.7, 2.6, 1.2]]), ...spots('left', '#d3e6f5', [[1, 12.6, 7, 1.7], [2, 14.3, 3, 1.2]]), ...spots('front', '#d3e6f5', [[-10.2, 13.6, 4.4, 1.4], [-10.6, 15, 2.2, 1]])] } },
  { id: 'bubblegum', name: 'Bubblegum', about: 'Please do not chew on Smidge.', slot: 'color', price: 100, skin: { body: '#f287bd', shade: '#b45588', light: '#ffc6e2', cheek: '#ff4f8f',
    // Shiny like a fresh bubble, and swirled on the back
    marks: [...spots('front', '#ffc6e2', [[-11, 12, 1.2, 3], [-9.6, 14.6, 2.6, 1.1]]), ...spots('back', '#ffc6e2', [[0, 13.4, 11, 1.3], [5.4, 7, 1.3, 6.4], [-0.6, 7, 10.8, 1.3], [-5.4, 8.3, 1.3, 3.4], [-1.4, 10.6, 6.8, 1.2]]), ...spots('right', '#ffc6e2', [[-4, 12.6, 4, 1.2]]), ...spots('left', '#d9649c', [[3, 6, 4, 1.4]])] } },
  { id: 'lavender', name: 'Lavender', about: 'Calm, soft and very purple.', slot: 'color', price: 100, skin: { body: '#a98be8', shade: '#7458b0', light: '#d8c6ff', cheek: '#ff8ac8',
    // Three stalks of lavender on his back
    marks: ([[-6, 0], [0, 1.6], [6, 0.4]] as const).flatMap(([x, up]): Block[] => [[x, 4.4, -8, 0.8, 5 + up, 0.5, '#6aa57c'], [x + 1, 6, -8, 1.6, 0.8, 0.6, '#6aa57c'], ...[0, 1, 2].map((i): Block => [x, 9.2 + up + i * 1.8, -8, 3 - i * 0.8, 1.3, 0.8, i % 2 ? '#c9a9ff' : '#6d45bd'])]).concat(spots('front', '#d8c6ff', [[10.8, 13.4, 1.2], [9.4, 14.8, 1]])) } },
  { id: 'slime', name: 'Slime', about: 'Leaves a mess on every stage.', slot: 'color', price: 150, skin: { body: '#9fd644', shade: '#6a9827', light: '#dcff95', cheek: '#ffb04f',
    // Drips of different length all around, and bubbles inside
    marks: [[-10.4, 1, 8, 3, 3.6, 0.9, '#8cc436'], [9, 0.2, 8, 3.4, 4.4, 0.9, '#8cc436'], [5.4, 2, 8, 2, 2.6, 0.9, '#8cc436'], [9, -0.1, 8.3, 1.6, 1.4, 0.9, '#c6f26e'], [-7, 0.4, -8, 3.4, 4.2, 0.9, '#8cc436'], [2, 1.6, -8, 2.2, 3, 0.9, '#8cc436'], [8.6, 0.8, -8, 3, 3.8, 0.9, '#8cc436'],
      ...both((s): Block[] => [[s * 13, 0.6, s * 3, 0.9, 4, 3, '#8cc436'], [s * 13, 1.8, s * -3.4, 0.9, 2.8, 2, '#8cc436']]),
      ...spots('front', '#c6f26e', [[10.2, 13.8, 2.2], [8, 15.4, 1], [-11, 11, 1.2]]), ...spots('back', '#c6f26e', [[-6, 11, 3], [-2.6, 9, 1.3], [5, 12.6, 1.8], [7.4, 8.4, 2.4]]), ...spots('right', '#c6f26e', [[-4, 12, 2]]), ...spots('left', '#c6f26e', [[4, 12.4, 1.6]])] } },
  { id: 'ghost', name: 'Ghost', about: 'Boo! Only a little bit scary.', slot: 'color', price: 250, skin: { body: '#bcc3e6', shade: '#8188b8', light: '#d6dbf5', cheek: '#ffb3cf',
    // The torn edge of an old bedsheet, with a patch where it was mended
    marks: [...[-10.6, -3.6, 3.4, 10.4].flatMap((x, i): Block[] => [[x, 0.6 + (i % 2), 8.1, 4.2, 4, 0.7, '#bcc3e6'], [-x, 0.8 + ((i + 1) % 2), -8.1, 4.2, 4, 0.7, '#bcc3e6']]), ...both((s): Block[] => [[s * 13.1, 0.8, 4, 0.7, 4, 4, '#bcc3e6'], [s * 13.1, 1.6, -3.6, 0.7, 3, 4, '#bcc3e6']]),
      [5, 9, -8, 5, 5, 0.5, '#a9a2d8'], ...([[2.6, 10], [2.6, 12.4], [7.4, 10], [7.4, 12.4]] as const).map(([x, y]): Block => [x, y, -8.2, 1.6, 0.6, 0.5, '#6f6aa8']), ...spots('back', '#a7aed6', [[-7, 7, 1, 6], [-3.6, 5.6, 1, 4]])] } },
  { id: 'cow', name: 'Cow', about: 'Moo. It is all about the spots.', slot: 'color', price: 350, skin: { body: '#d2c9c0', shade: '#3a3040', light: '#e6ddd3', cheek: '#ff9db8',
    marks: [...spots('front', '#3a3040', [[-10.1, 12.4, 5.6, 4.4], [-8, 14.4, 4, 2.5], [10.6, 13.8, 4.6, 3], [11.6, 12.2, 2.6, 2]]), ...spots('back', '#3a3040', [[-6, 7.6, 8, 6], [-3.4, 9.6, 7, 5], [-8.6, 9.2, 5, 3], [8, 11.6, 6, 4.4], [6.4, 13.4, 5, 3], [4.6, 4.4, 5.4, 2.6]]),
      ...spots('right', '#3a3040', [[-3, 11.6, 6, 4.6], [-0.6, 13, 5, 2.4]]), ...spots('left', '#3a3040', [[-4, 4.6, 5, 4.6], [-2.2, 6, 4, 2]]), [-6, 18.8, 2, 7, 0.5, 5, '#3a3040'],
      // His tail
      [0, 6.4, -8.8, 1.2, 1.2, 2, '#d2c9c0'], [0, 2.6, -9.6, 1.2, 4.6, 1.2, '#d2c9c0'], [0, 0.6, -9.6, 2.2, 2.4, 2.2, '#3a3040']] } },
  { id: 'tiger', name: 'Tiger', about: 'Big stripes and a tiny roar.', slot: 'color', price: 400, skin: { body: '#f39a3d', shade: '#b8631d', light: '#ffd08f', cheek: '#ff7f8f',
    marks: [...spots('front', '#3a2418', [[0, 13.2, 1.6, 3.4]]), ...both((s): Block[] => [...spots('front', '#3a2418', [[s * 3.6, 14.4, 1.6, 2.2], [s * 11.2, 11.8, 3, 1.3], [s * 11.6, 9, 2.2, 1.3]]), ...spots(s > 0 ? 'right' : 'left', '#3a2418', [[-3.6, 9, 1.5, 7.4], [-0.4, 12, 1.5, 4.4], [-6.4, 6, 1.5, 7]])]),
      ...[13.8, 10.6, 7.4].flatMap((y, i): Block[] => [...both((s) => spots('back', '#3a2418', [[s * (7 - (i % 2)), y, 8, 1.5], [s * (3.4 - (i % 2)), y - 0.9, 1.6, 1.5]]))]),
      // His tail, with rings
      [0, 5, -9.2, 1.8, 1.8, 2.8, '#f39a3d'], [0, 5, -10.9, 1.8, 4, 1.6, '#f39a3d'], [0, 6.9, -10.9, 1.9, 0.9, 1.7, '#3a2418'], [0, 9, -10.9, 2.2, 2, 2, '#3a2418']] } },
  { id: 'galaxy', name: 'Galaxy', about: 'A whole sky full of stars.', slot: 'color', price: 0, goal: { text: 'Get an S grade on a level 8 song or harder', need: 1, have: (r) => Math.min(1, songsWith(r, (b, id, d) => gradeOf(b.accuracy) === 'S' && levelOf(id, d) >= 8)) },
    skin: { body: '#6a4bc4', shade: '#3f2a88', light: '#b48bff', cheek: '#ff7fe2',
      // A nebula runs across his back, with a small planet
      marks: [...spots('back', '#8a5fdc', [[-7.6, 6, 7, 1.8], [-4, 7.8, 9, 1.8], [0.6, 9.6, 9, 1.8], [5, 11.4, 9, 1.8], [8, 13.2, 6, 1.6]]), ...([[-3, 8.3, 4], [1.6, 10.1, 5], [6, 11.9, 4]] as const).map(([x, y, w]): Block => [x, y, -8.15, w, 0.8, 0.5, '#d58be8']),
        [-7, 11.6, -8.1, 3.4, 3.4, 0.6, '#ffb36b'], [-7, 12.8, -8.3, 6.4, 0.9, 0.6, PALE], ...spots('right', '#8a5fdc', [[-2, 11, 9, 1.6], [1, 12.6, 6, 1.4]]), ...spots('left', '#8a5fdc', [[-1, 6.4, 9, 1.6], [2, 8, 6, 1.4]]),
        ...([[-10.6, 13.6], [-8, 15.6], [9.8, 14.6], [11.6, 12.6], [0.6, 14.8], [-11.8, 9.4], [11.8, 9]] as const).map(([x, y], i): Block => [x, y, 8, i % 3 ? 0.8 : 1.3, i % 3 ? 0.8 : 1.3, 0.5, [PALE, WHITE, '#9fdcf5'][i % 3]]),
        ...([[8, 6], [3, 5], [-10, 15], [2, 14.6], [10.6, 9]] as const).map(([x, y], i): Block => [x, y, -8, i % 2 ? 0.9 : 1.4, i % 2 ? 0.9 : 1.4, 0.6, [PALE, WHITE][i % 2]])] } },
  { id: 'gold', name: 'Solid gold', about: 'Shiny from head to toe.', slot: 'color', price: 0, goal: { text: 'Get an S grade on 15 songs', need: 15, have: sGrades },
    skin: { body: '#eeb033', shade: '#a06c10', light: '#ffe79a', cheek: '#ff9a6b',
      // A polished bar with a stamp on the back
      marks: [...spots('front', PALE, [[-11, 11.4, 1.1, 4.6], [-9.2, 13.8, 1.1, 2.4], [11, 13.6, 1.1, 2.4]]), ...spots('back', '#c98a1e', [[0, 13, 14, 1.1], [0, 6, 14, 1.1], [-6.5, 7.1, 1.1, 5.9], [6.5, 7.1, 1.1, 5.9]]), ...spots('back', PALE, [[-1.3, 7.6, 2.6, 2], [0.1, 7.7, 1, 4.6], [1.5, 10.8, 2.4, 1.3], [-9.6, 10, 1.2, 5], [10.4, 5.4, 1.2, 3]]),
        ...spots('right', PALE, [[-5, 11, 1.1, 4], [-3.4, 13.2, 1.1, 2]]), ...spots('left', PALE, [[5, 11, 1.1, 4], [3.4, 13.2, 1.1, 2]])] } }
];

const hats: Item[] = [
  { id: 'wizard', name: 'Wizard hat', about: 'The hat it all began with.', slot: 'hat', price: 0, hat: {
    base: [inside('#542089'), [0, 0, 0, 22, 0.9, 18, '#8436c9'], [0, 0.9, 0, 21, 1.1, 17, '#a855f7'], [0, 2, 0, 15, 3, 13, '#7a35c4'], [0, 2.6, 0, 15.6, 1.4, 13.6, GOLD], [0, 2.2, 7, 3.6, 2.2, 0.6, PALE], [0, 2.8, 7.2, 1.6, 1, 0.5, BRASS], [0, 5, 0, 11, 3, 9, '#7a35c4'], [0, 5, 0, 11.5, 0.6, 9.5, '#5f279c'],
      [-3, 6, 4.6, 1.2, 1.2, 0.5, GOLD], [3, 5.8, -4.6, 2.8, 2, 0.5, '#a855f7'], [1.4, 6.5, -4.8, 1, 0.5, 0.5, PALE], [4.6, 6.5, -4.8, 1, 0.5, 0.5, PALE]],
    bend: 7, tip: [[1, 0, 0, 8, 4, 7, '#7a35c4'], [1.6, 1.4, 3.5, 1.9, 1.9, 0.6, GOLD], [1.6, 1.95, 3.5, 3.5, 0.8, 0.5, GOLD], [1.6, 0.6, 3.5, 0.8, 3.5, 0.55, GOLD], [3, 4, 0, 6, 2, 5, '#8a45d6'], [6, 4.5, 0, 4, 2, 4, '#5f279c'], [8.5, 3.5, 0, 2.4, 2.4, 2.4, GOLD], [8.5, 4.2, 0, 3.6, 1, 1, PALE], [8.5, 2.9, 0, 1, 3.6, 1.1, PALE]] } },
  { id: 'party', name: 'Party hat', about: 'Every song is a birthday song.', slot: 'hat', price: 80, hat: {
    base: [inside('#c94a8c'), ...round(0, 14, 1.6, 12, '#f3dcc0', 1.4), ...[-5.4, -1.8, 1.8, 5.4].flatMap((x): Block[] => [[x, -0.7, 6, 1.8, 1.8, 1, '#ffb0c8'], [-x, -0.7, -6, 1.8, 1.8, 1, '#ffb0c8']]),
      ...round(1.6, 12, 2, 10.4, '#e0639c', 1.2), ...round(3.6, 10, 1.6, 8.8, '#f3dcc0', 1.1), ...round(5.2, 8.6, 2, 7.4, '#5aa8b8', 1), ...round(7.2, 6.6, 1.4, 5.8, '#f3dcc0', 0.9),
      [-3, 2.2, 5.3, 1.2, 1.2, 0.5, GOLD], [2.6, 2, 5.3, 1.2, 1.2, 0.5, '#8fd6c0'], [0.4, 5.8, 3.8, 1.2, 1.2, 0.5, GOLD], [3, 2.2, -5.3, 1.2, 1.2, 0.5, GOLD], [-1.4, 5.8, -3.8, 1.2, 1.2, 0.5, PALE]],
    bend: 8.6, tip: [...round(0, 4.6, 2.2, 4, '#e0639c', 0.7), [0, 2.2, 0, 3, 1.6, 3, GOLD], [0, 3.8, 0, 5, 1.2, 5, '#ffe08a'], [-1.8, 5, 0, 1.6, 2.4, 1.6, GOLD], [1.8, 5, 1.2, 1.6, 1.8, 1.6, '#e0639c'], [0.4, 5, -1.6, 1.6, 2.6, 1.6, '#5aa8b8']] } },
  { id: 'beanie', name: 'Beanie', about: 'Warm ears, cool beats.', slot: 'hat', price: 120, hat: {
    base: [inside('#a83a4e'), ...round(-0.6, 24, 4, 16.6, '#e88a92', 1.6), ...[-9, -6, -3, 0, 3, 6, 9].flatMap((x): Block[] => [[x, -0.2, 8.3, 1.2, 3.2, 0.6, '#f7b3b2'], [x, -0.2, -8.3, 1.2, 3.2, 0.6, '#f7b3b2']]), ...both((s) => [-4.6, -1.5, 1.6, 4.7].map((z): Block => [s * 12, -0.2, z, 0.6, 3.2, 1.2, '#f7b3b2'])),
      ...round(3.4, 20.6, 1.8, 14, '#c94a5e', 1.8), ...round(5.2, 19.6, 1.2, 13, '#f3dcc0', 1.8), ...round(6.4, 16.6, 1.8, 11, '#c94a5e', 1.8), ...round(8.2, 11, 1.2, 7.4, '#b13d52', 1.6), ...[-7, -3.5, 0, 3.5, 7].flatMap((x): Block[] => [[x, 4.2, 7, 1.2, 1.2, 0.5, '#f3dcc0'], [x, 4.2, -7, 1.2, 1.2, 0.5, '#f3dcc0']]),
      [8.4, 0.4, 8.7, 3.4, 2, 0.5, PLUM], [8.4, 1, 8.9, 1.2, 0.8, 0.5, GOLD]],
    bend: 9.2, tip: [...round(0, 6.4, 4.4, 6.4, '#f3dcc0', 1.4), [0, -0.4, 0, 4.4, 5.8, 4.4, '#f3dcc0'], [-1.6, 2.6, 3.1, 1.4, 1.4, 0.6, WHITE], [1.4, 1, 3.1, 1.4, 1.4, 0.6, '#d9b99a'], [1.6, 2.8, -3.1, 1.4, 1.4, 0.6, '#d9b99a']] } },
  { id: 'cone', name: 'Traffic cone', about: 'Careful! Dancing ahead.', slot: 'hat', price: 150, hat: {
    base: [inside('#a8431a'), ...round(0, 20, 1.6, 16, '#b84a1c', 1.6), ...round(1.6, 14, 1.2, 12, '#d9602a', 1.4), ...round(2.8, 12.4, 2.2, 10.6, '#ef7a38', 1.4), ...round(5, 10.8, 2.4, 9.2, '#ded6e2', 1.3), ...round(7.4, 9, 2, 7.6, '#ef7a38', 1.2), ...round(9.4, 7.4, 2, 6.2, '#ded6e2', 1), ...round(11.4, 5.6, 1.8, 4.8, '#ef7a38', 0.9), ...round(13.2, 4, 1.4, 3.4, '#ffa05c', 0.7),
      // Somebody stuck a music note on it, and it has seen a few parties
      [-1, 5.5, 4.7, 1.3, 1.3, 0.5, PLUM], [-0.2, 5.5, 4.7, 0.6, 2.4, 0.55, PLUM], [0.6, 7, 4.7, 1.6, 0.8, 0.55, PLUM], [-7.6, 1.3, 6.6, 2.4, 0.5, 1.6, '#7d2f12'], [6, 1.3, -7, 3, 0.5, 1.4, '#7d2f12'], [3.4, 3.2, 5.4, 1.8, 0.9, 0.5, '#b84a1c'], [-3.6, 8, -3.9, 1.6, 0.8, 0.5, '#b84a1c']] } },
  { id: 'cap', name: 'Baseball cap', about: 'Home run, right on the beat.', slot: 'hat', price: 180, hat: {
    base: [inside('#2b4a86'), ...round(0.1, 21, 4.2, 15, '#3d6cb8', 1.8), ...round(4.3, 18.6, 2.4, 13, '#4a7fd0', 1.8), ...round(6.7, 12.8, 1.2, 8.6, '#5c92e0', 1.6), ...round(7.9, 2.8, 0.9, 2.8, GOLD, 0.6),
      // A cream front with a badge, seams, and a brim that bends at the sides
      [0, 0.9, 7.4, 13, 3.9, 0.7, '#f3dcc0'], [0, 4.7, 6.5, 10.4, 1.8, 0.7, '#f3dcc0'], [-1.2, 1.5, 7.8, 1.8, 1.7, 0.5, '#d9485c'], [0, 1.5, 7.8, 0.8, 3.1, 0.55, '#d9485c'], [1.2, 3.7, 7.8, 2.2, 1, 0.55, '#d9485c'],
      [0, 0, 10.6, 13, 1.2, 8, '#2f5798'], [0, 0, 14.6, 10, 1.2, 1.6, '#2f5798'], ...both((s): Block[] => [[s * 7.6, -0.6, 10, 2.4, 1.2, 6.4, '#2f5798'], [s * 10.5, 0.6, -1, 0.5, 3.2, 0.8, '#2b4a86']]), [0, 1, 14, 9, 0.4, 0.8, '#5c92e0'],
      [0, 0.3, -7.4, 7, 2.6, 0.7, INK], [0, 0.4, -7.6, 7.2, 0.9, 0.7, '#f3dcc0']] } },
  { id: 'bunny', name: 'Bunny ears', about: 'One ear up, one ear down.', slot: 'hat', price: 250, hat: {
    base: [inside('#b9a5cf'), [0, -0.2, 0, 21.6, 1.8, 3.6, '#e0639c'], ...both((s): Block[] => [[s * 11, -4.2, 0, 1, 4.6, 3.6, '#e0639c']]),
      // A little bow on the side
      [8.2, 1.2, 1.6, 1.8, 1.8, 1.8, '#ffb0c8'], [6.2, 0.9, 1.6, 2.4, 2.6, 1.4, '#f07fae'], [10.2, 0.9, 1.6, 2.4, 2.6, 1.4, '#f07fae']],
    bend: 1.6, tip: [[-5, 0, 0, 4.2, 1.4, 3, WHITE], [-5, 1.4, 0, 5.4, 9.6, 3.6, WHITE], [-5, 11, 0, 4, 2, 3, WHITE], [-5, 13, 0, 2.2, 1.2, 2.4, DIM], [-5, 2.2, 1.7, 2.6, 7.6, 0.7, '#f7a8c4'], [-5, 9.7, 1.7, 1.4, 1, 0.7, '#f7a8c4'],
      [5, 0, 0, 4.2, 1.4, 3, WHITE], [5, 1.4, 0, 5.4, 6.6, 3.6, WHITE], [6.6, 8, 0, 6.6, 3, 3.6, WHITE], [10, 5, 0.2, 4, 5.4, 3.2, WHITE], [10.2, 3.8, 0.2, 2.6, 1.2, 2.6, DIM], [5, 2.2, 1.7, 2.6, 5.4, 0.7, '#f7a8c4'], [10, 5.6, 1.7, 2, 3.4, 0.7, '#f7a8c4']] } },
  { id: 'cowboy', name: 'Cowboy hat', about: 'Yee haw! The stage is wide open.', slot: 'hat', price: 300, hat: {
    base: [inside('#5a341d'), ...round(0, 28, 1.4, 19, '#8a5632', 2.4), ...both((s): Block[] => [[s * 14.4, 0.7, 0, 2.6, 1.4, 14.4, '#9c6640'], [s * 15.8, 1.7, 0, 1.8, 2, 11.4, '#b37a4e']]),
      ...round(1.4, 16, 2.4, 12.4, '#4d2b16', 1.6), ...round(3.8, 15, 3, 11.4, '#a86c40', 1.6), ...round(6.8, 13.4, 1.4, 10, '#a86c40', 1.6), ...both((s): Block[] => [[s * 4.2, 8.2, 0.6, 4.6, 1.5, 7.6, '#b37a4e']]), [0, 8.2, -2.6, 4, 0.7, 3.4, '#8a5632'],
      // A star on the band and a feather behind it
      [0, 1.6, 6.4, 0.9, 3, 0.6, GOLD], [0, 2.1, 6.4, 1.9, 1.9, 0.7, GOLD], [0, 2.65, 6.4, 3.4, 0.8, 0.65, GOLD], [0, 2.5, 6.7, 1, 0.8, 0.5, PALE], [8.2, 2.4, 1.6, 0.8, 5, 1.6, '#e8d6b8'], [8.4, 7.4, 1, 0.8, 3.2, 1.6, '#c2503f'], [8.3, 10.6, 0.4, 0.8, 1.4, 1, '#8f3329'], ...[-9, -5, 5, 9].map((x): Block => [x, 0.9, 9.4, 2, 0.4, 0.6, '#d9a066'])] } },
  { id: 'headphones', name: 'Headphones', about: 'Louder! No, even louder!', slot: 'hat', price: 350, hat: {
    base: [[0, 2.6, 0, 22, 1.6, 4.4, '#2f6d78'], [0, 0.4, 0, 19, 2.2, 5.6, '#f3dcc0'], ...[-6, -2, 2, 6].map((x): Block => [x, 0.3, 0, 0.8, 2.3, 5.8, '#d9b99a']), [0, 4.2, 0, 13, 0.6, 2.6, '#4b97a1'],
      ...both((s): Block[] => [[s * 12, 1, 0, 3.4, 2.6, 4.2, '#2f6d78'], [s * 14.2, -3.4, 0, 1.8, 5.4, 3, DIM], [s * 14.1, -10, 0, 2.4, 8, 9, '#f3dcc0'], [s * 16.2, -10.4, 0, 2.6, 8.8, 7.4, '#2f6d78'], [s * 16.2, -9.2, 0, 2.6, 6.4, 9.8, '#2f6d78'], [s * 17.6, -8.6, 0, 0.8, 5.2, 6, '#4b97a1'],
        // Three sound bars on each side
        [s * 18, -7.6, -1.7, 0.5, 1.6, 0.9, GOLD], [s * 18, -7.6, 0, 0.5, 3.2, 0.9, GOLD], [s * 18, -7.6, 1.7, 0.5, 2.3, 0.9, GOLD]]),
      [-16, -12.6, 2.4, 0.9, 2.4, 0.9, INK]] } },
  { id: 'mushroom', name: 'Mushroom', about: 'Found in a very musical forest.', slot: 'hat', price: 400, hat: {
    base: [inside('#e6d2b0'), ...round(-0.4, 20, 1.2, 15, '#e6d2b0', 2), ...round(0.8, 28, 3, 21.4, '#b8323f', 2.6), ...round(3.8, 25.4, 2.4, 19, '#cf4048', 2.8), ...round(6.2, 19.6, 2, 14.6, '#dd5554', 2.6), ...round(8.2, 12, 1.4, 9, '#e66c62', 2),
      ...([[-7.4, 1.6, 5, 3.4], [6, 1.3, 3.4, 2.2]] as const).flatMap(([x, y, w, h]): Block[] => [[x, y, 10.7, w, h, 0.6, '#f6e7d2'], [-x, y, -10.7, w, h, 0.6, '#f6e7d2']]), [0.6, 4.2, 9.5, 4, 1.7, 0.6, '#f6e7d2'], [-4, 7, 7.3, 2.6, 1, 0.6, '#f6e7d2'], [3, 6.6, -7.3, 4, 1.3, 0.6, '#f6e7d2'], ...both((s): Block[] => [[s * 14, 1.4, s * 2, 0.6, 2.2, 5, '#f6e7d2'], [s * 12.7, 4.2, s * -3, 0.6, 1.6, 3, '#f6e7d2']]), [-2.6, 9.4, 0, 4, 0.5, 4, '#f6e7d2'],
      // A baby mushroom, and moss
      [4.4, 9.4, -0.6, 1.6, 2.2, 1.6, '#f6e7d2'], [4.4, 11.6, -0.6, 4, 1.6, 4, '#e0a03c'], [4.4, 13.2, -0.6, 2.4, 0.8, 2.4, '#f0bb5c'], [9.6, 6, 3.6, 3.6, 0.8, 3, '#6f9b52'], [10.4, 6.6, 3, 1.4, 0.9, 1.4, '#8fbd68']] } },
  { id: 'tophat', name: 'Top hat', about: 'For a truly fancy evening.', slot: 'hat', price: 500, hat: {
    base: [inside('#1d1430'), ...round(0, 25, 1.4, 19.4, '#37285c', 2), ...both((s): Block[] => [[s * 12.6, 0.8, 0, 1.6, 1.4, 13, '#453169']]), ...round(1.4, 15, 9.4, 12, '#2f2150', 1.6), ...round(1.4, 15.8, 2.6, 12.8, '#a8323f', 1.6), ...round(10.8, 16.2, 1.6, 13, '#37285c', 1.6), ...round(12.4, 14.6, 0.5, 11.4, '#453169', 1.6),
      // The shine of silk, a rose and a playing card tucked in the ribbon
      [-5, 4.6, 6, 1.2, 5.6, 0.5, '#5a4585'], [-3.4, 6.6, 6, 0.8, 3.6, 0.5, '#5a4585'], [4.6, 4.6, -6, 1.2, 5.6, 0.5, '#5a4585'], ...round(1.5, 3.6, 3, 1.4, '#e8606c', 0.7, 4.6, 6.8), [4.6, 2.3, 7.6, 1.4, 1.4, 0.5, '#ffb0a8'], [6.8, 1.8, 6.7, 1.6, 1, 0.8, '#5f9b62'],
      [-7.9, 3, 1.4, 0.5, 5.2, 3.6, '#f3e8d8'], [-8.1, 5, 1.4, 0.5, 1.4, 1.4, '#c23c4a']] } },
  { id: 'crown', name: 'Crown', about: 'For the ruler of the S grades.', slot: 'hat', price: 0, goal: { text: 'Get an S grade on 5 songs', need: 5, have: sGrades }, hat: {
    base: [inside('#7a2233'), [0, 0.4, 0, 18, 3, 11, '#a8323f'], [0, 3.4, 0, 14, 1.8, 8, '#bf4550'], [0, 5.2, 0, 8, 1, 5, '#cf5a60'],
      // Fur with dark spots at the bottom, and points with pearls
      ...both((s): Block[] => [[0, -0.4, s * 6.4, 21, 2, 2, '#e9dfd2'], [s * 10, -0.4, 0, 2, 2, 12, '#e9dfd2'], [0, 1.6, s * 6.2, 20, 3, 1.4, '#eeb033'], [s * 9.4, 1.6, 0, 1.4, 3, 12, '#eeb033'], [s * 8.8, 4.6, 6.2, 2.8, 2, 1.4, GOLD], [s * 8.8, 4.6, -6.2, 2.8, 2, 1.4, GOLD], [s * 8.8, 6.6, 6.2, 1.6, 1.6, 1.6, PALE], [s * 8.8, 6.6, -6.2, 1.6, 1.6, 1.6, PALE], [s * 4.6, 4.6, s * 6.2, 2.4, 1.2, 1.4, GOLD], [s * -4.6, 4.6, s * 6.2, 2.4, 1.2, 1.4, GOLD], [s * 9.4, 4.6, 0, 1.4, 2, 2.8, GOLD], [s * 9.4, 6.6, 0, 1.6, 1.6, 1.6, PALE],
        [0, 4.6, s * 6.2, 4.4, 1.8, 1.4, GOLD], [0, 6.4, s * 6.2, 2.4, 1.8, 1.4, GOLD], [0, 8.2, s * 6.2, 2, 2, 2, PALE], [s * 5.4, 2.2, 7, 1.8, 1.8, 0.6, '#5aa8b8'], [s * 5.8, 3.2, 7.2, 0.7, 0.7, 0.5, '#c4ecf0'], ...[-8, -4, 0, 4, 8].map((x): Block => [x + s, 0.2, s * 7.4, 0.9, 1.1, 0.4, PLUM]), [s * 11, 0.2, s * 2.6, 0.4, 1.1, 0.9, PLUM], [s * 11, 0.2, s * -2.6, 0.4, 1.1, 0.9, PLUM]]),
      [0, 1.9, 7.1, 3, 2.8, 0.7, '#c23c4a'], [-0.7, 3.4, 7.4, 0.9, 0.9, 0.5, '#ffb0a8'], [0, 2, -7.1, 2.6, 2.4, 0.6, '#5aa8b8']] } },
  { id: 'halo', name: 'Halo', about: 'Not a single note was hurt.', slot: 'hat', price: 0, goal: { text: 'Get a full combo on 5 songs', need: 5, have: fullCombos }, hat: {
    // Clearly home-made: it sits on a bent wire
    base: [inside('#b9a5cf'), [0, 0, 0, 20, 0.9, 1.6, '#c9b27a'], [0, 0.9, -1.4, 0.8, 3.2, 0.8, '#c9b27a'], [0, 3.4, -3.4, 0.8, 0.8, 4, '#c9b27a'], [0, 3.8, -5.4, 0.8, 5.4, 0.8, '#c9b27a']],
    // The back is higher than the front, so you look into the ring and see that it is one
    bend: 5, glow: true, tip: [[0, 0, 6, 10, 1.6, 2, '#f7cf7a'], [0, 4, -6, 10, 1.6, 2, '#f7cf7a'],
      ...both((s): Block[] => [[s * 6, 0.7, 4.6, 3, 1.7, 2.4, '#f7cf7a'], [s * 8, 1.4, 2, 2, 1.8, 3.4, '#f7cf7a'], [s * 8, 2.6, -1.6, 2, 1.8, 4, '#f7cf7a'], [s * 6, 3.4, -4.6, 3, 1.7, 2.4, '#f7cf7a']]), [-3, 1.6, 6, 3.4, 0.4, 1, PALE], [2, 5.6, -6, 4, 0.4, 1, PALE], [7.8, 3.2, 2, 1, 0.4, 2, PALE]] } },
  { id: 'flame', name: 'Hot streak', about: 'Seven days in a row. So hot!', slot: 'hat', price: 0, goal: { text: 'Play the daily song 7 days in a row', need: 7, have: (r) => r.streak }, hat: {
    base: [inside('#7a2a1a'), ...round(0, 19, 1, 12.6, '#5a2a20', 1.6), [-7, 0.6, 5.2, 3, 1, 2, '#c4482a'], [6, 0.6, -4.6, 3.4, 1, 2.2, '#c4482a']], bend: 1, glow: true,
    tip: [...round(0, 15.6, 3, 9.6, '#d9421f', 1.6), ...round(3, 12.6, 2.6, 8, '#e85a26', 1.4, -0.8), ...round(5.6, 9, 2.6, 6, '#f07a30', 1.2, 0.8), [2.4, 8.2, 0, 5.4, 2.6, 4, '#f6993a'], [3.4, 10.8, 0, 3, 2.4, 2.6, '#ffbe55'], [4, 13.2, 0, 1.4, 1.6, 1.4, '#ffdf8a'],
      [-7, 3, 0.6, 2.4, 3.4, 2.4, '#e85a26'], [-7.4, 6.4, 0.6, 1.2, 1.6, 1.2, '#f6993a'], [6.8, 3, -1, 2.2, 2.4, 2.2, '#e85a26'], [-4.6, 9.4, 0.4, 1.3, 1.3, 1.3, '#f6993a'], [0, 0.6, 4.7, 7, 3, 0.7, '#f6993a'], [0.6, 0.5, 4.95, 4, 1.9, 0.7, '#ffdf8a'], [1, 3.5, 4, 3.4, 1.7, 0.7, '#f6993a'], [0, 0.6, -4.7, 7, 3, 0.7, '#f6993a']] } }
];

const accessories: Item[] = [
  { id: 'nose', name: 'Clown nose', about: 'Honk honk! Always funny.', slot: 'face', price: 70, extra: { blocks: [[0, 7.6, 9.4, 4.6, 2.8, 2.6, '#e8404f'], [0, 6.9, 9.4, 3, 4.2, 2.6, '#e8404f'], [0, 7.8, 10.6, 2.8, 2.4, 0.9, '#f5555f'], [-0.8, 9.1, 11, 1, 0.9, 0.5, '#ffc4c4'], ...both((s): Block[] => [[s * 8.5, 5.1, 8.3, 3.4, 2, 0.6, '#ff7d86']])] } },
  { id: 'glasses', name: 'Round glasses', about: 'Reads notes from far away.', slot: 'face', price: 140, extra: { blocks: [[0, 10, 9.55, 2.8, 1, 0.8, BRASS],
    ...both((s): Block[] => [[s * 5, 12.8, 9.5, 4.8, 1, 0.8, GOLD], [s * 5, 5.4, 9.5, 4.8, 1, 0.8, BRASS], [s * 5 - 3.6, 7.2, 9.5, 1, 4.8, 0.8, GOLD], [s * 5 + 3.6, 7.2, 9.5, 1, 4.8, 0.8, BRASS], ...([[-2.8, 11.8], [2.8, 11.8], [-2.8, 6.4], [2.8, 6.4]] as const).map(([x, y]): Block => [s * 5 + x, y, 9.4, 1.2, 1.2, 0.8, y > 9 ? GOLD : BRASS]), [s * 5 + 1.4, 10.6, 9.4, 1.2, 0.8, 0.5, '#e4f2f5'], [s * 5 + 2.2, 9.6, 9.4, 0.8, 0.9, 0.5, '#e4f2f5']]), ...arms(10, BRASS)] } },
  { id: 'moustache', name: 'Fancy moustache', about: 'Twirl it before every solo.', slot: 'face', price: 160, extra: { blocks: both((s): Block[] => [[s * 1.7, 5.9, 9.4, 3.4, 2.2, 1.2, '#5a341d'], [s * 4.2, 5.2, 9.4, 2, 2, 1.1, '#5a341d'], [s * 6.1, 5.4, 9.4, 2, 1.4, 1, '#5a341d'], [s * 7.5, 6, 9.4, 1.2, 2.2, 1, '#5a341d'], [s * 6.9, 7.8, 9.4, 1.4, 0.9, 1, '#5a341d'], [s * 2, 7.3, 9.9, 2.2, 0.5, 0.6, '#8a5632'], [s * 4.2, 6.5, 9.8, 1.4, 0.5, 0.6, '#8a5632'], [s * 6.1, 6.1, 9.7, 1.2, 0.5, 0.6, '#8a5632']]) } },
  { id: 'sunglasses', name: 'Sunglasses', about: 'Too cool to look at the notes.', slot: 'face', price: 260, extra: { blocks: [[0, 11.8, 9.5, 20, 1.3, 1, INK], [0, 10.6, 9.4, 3, 1.3, 0.8, INK],
    ...both((s): Block[] => [[s * 5.2, 8, 9.5, 8, 4, 0.9, INK], [s * 5.2, 6.8, 9.5, 6, 1.4, 0.9, INK], [s * 5.2, 8.8, 9.7, 6.4, 2.6, 0.7, '#453169'], [s * 5.2, 7.6, 9.7, 4.6, 1.4, 0.7, '#c2604f'], [s * 5.2 - 2, 9.8, 9.9, 1.6, 1.2, 0.6, '#b9a5e8'], [s * 5.2 - 0.6, 8.8, 9.85, 1.4, 1, 0.6, '#7a68b8'], [s * 9.6, 12, 9.9, 0.9, 0.9, 0.6, GOLD]]), ...arms(11.6, INK)] } },
  { id: 'hearts', name: 'Heart shades', about: 'Love at first beat.', slot: 'face', price: 380, extra: { blocks: [[0, 9.8, 9.5, 2.6, 1, 0.8, GOLD],
    ...both((s): Block[] => [[s * 5.2 - 2, 11.6, 9.5, 3, 1.4, 0.9, '#e0527f'], [s * 5.2 + 2, 11.6, 9.5, 3, 1.4, 0.9, '#e0527f'], [s * 5.2, 8.6, 9.5, 8.2, 3, 0.9, '#e0527f'], [s * 5.2, 7.2, 9.5, 6, 1.4, 0.9, '#c93d6c'], [s * 5.2, 5.9, 9.5, 3.8, 1.3, 0.9, '#c93d6c'], [s * 5.2, 4.8, 9.5, 1.6, 1.1, 0.9, '#a32d56'],
      [s * 5.2 - 2, 10.9, 9.9, 1.8, 1.2, 0.5, '#ffd0de'], [s * 5.2 - 2.8, 9.6, 9.9, 1, 1.3, 0.5, '#ffd0de'], [s * 5.2 + 2, 10.9, 9.9, 1.8, 1, 0.5, '#f58aac']]), ...arms(10.2, GOLD)] } },
  { id: 'bowtie', name: 'Bow tie', about: 'Dressed up for the big show.', slot: 'body', price: 90, extra: { blocks: [[0, 1.4, 9, 2.4, 2.6, 1.8, '#a8323f'], [-0.4, 3, 9.7, 0.9, 0.6, 0.6, '#ffb0a8'],
    ...both((s): Block[] => [[s * 2.4, 1.2, 8.8, 2.4, 3, 1, '#c93d4c'], [s * 4.6, 0.6, 8.8, 2.6, 4.2, 1.2, '#dd5554'], [s * 6.3, 0.2, 8.8, 1.2, 5, 1.2, '#dd5554'], [s * 3, 2.4, 9.2, 2.4, 0.6, 0.6, '#a8323f'], [s * 5, 3.2, 9.3, 1, 1, 0.5, '#f3dcc0'], [s * 5.8, 1.2, 9.3, 1, 1, 0.5, '#f3dcc0']])] } },
  { id: 'scarf', name: 'Scarf', about: 'Cozy, even in a cold break.', slot: 'body', price: 170, extra: { blocks: [[0, 0.8, 0, 27.8, 3.2, 17.8, '#3f8f82'], [0, 1.8, 0, 28.2, 1.1, 18.2, '#56ab9b'], ...[-9, -3, 3, 9].flatMap((x): Block[] => [[x, 0.6, 9, 2, 3.6, 0.6, '#f3dcc0'], [x, 0.6, -9, 2, 3.6, 0.6, '#f3dcc0']]), ...both((s) => [-4, 3].map((z): Block => [s * 14, 0.6, z, 0.6, 3.6, 2, '#f3dcc0'])),
    // The knot, and two ends with fringes
    [-6, 0.4, 9.7, 5, 4, 1.8, '#347a6f'], [-7.4, -3.4, 9.6, 4, 4.4, 1.2, '#3f8f82'], [-7.4, -2.2, 9.8, 4.1, 1.3, 1.2, '#f3dcc0'], ...[-8.8, -7.4, -6].map((x): Block => [x, -4.4, 9.6, 0.8, 1.2, 0.9, '#f3dcc0']), [-3.6, -1.4, 9.5, 3.4, 2.6, 1.1, '#56ab9b'], ...[-4.6, -3.6, -2.6].map((x): Block => [x, -2.2, 9.5, 0.7, 1, 0.8, '#f3dcc0'])] } },
  { id: 'backpack', name: 'Backpack', about: 'Full of snacks and spare notes.', slot: 'body', price: 320, extra: { behind: true, blocks: [...round(2.6, 17, 11.4, 6, '#4a79bd', 1.2, 0, -11), [0, 10, -11.4, 17.6, 4.6, 6.6, '#3a639f'], [0, 9.2, -14.6, 7, 1.2, 0.8, '#3a639f'],
    // A front pocket, a buckle, side pockets, a rolled up blanket and a badge
    [0, 3.4, -14.4, 11, 5, 1.6, '#5c8dd2'], [0, 7.4, -15.1, 11.4, 1.2, 0.8, '#3a639f'], [0, 7.9, -15.1, 2, 2.4, 1, GOLD], [0, 8.5, -15.4, 0.9, 1, 0.7, BRASS], ...both((s): Block[] => [[s * 9.2, 3, -11, 1.6, 5, 4, '#3a639f'], [s * 9.4, 7.6, -11, 1, s > 0 ? 3.4 : 1, 2.4, s > 0 ? '#d9e4e8' : '#3a639f']]),
    ...round(14.6, 18, 4, 4.4, '#c2604f', 0.8, 0, -11), ...both((s): Block[] => [[s * 5, 14.4, -11, 1.4, 4.5, 4.8, '#f3dcc0'], [s * 9, 15.6, -11, 0.6, 2, 2, '#8f3f34'], [s * 9.8, 4, 8.2, 2, 13, 0.8, '#3a639f'], [s * 9.8, 8, 8.5, 2.3, 1.2, 0.8, GOLD], [s * 8.8, 18.4, 0, 2, 1, 13, '#3a639f']]), [-3, 5, -15.4, 2, 2, 0.5, '#e0639c'], [3.4, 4.6, -15.4, 1.6, 1.6, 0.5, '#8fd6c0']] } },
  { id: 'cape', name: 'Hero cape', about: 'Saves the show, every night.', slot: 'body', price: 450, extra: { behind: true, blocks: [[0, 15.2, -8.7, 25, 2, 1.8, '#e9dfd2'], ...[-9, -4.5, 0, 4.5, 9].map((x): Block => [x, 15.7, -9.7, 1, 1, 0.5, PLUM]), ...both((s): Block[] => [[s * 12.4, 14.8, -7.4, 2.2, 2.8, 2.2, GOLD], [s * 13.1, 15.4, 0, 0.6, 1.2, 14, '#e9dfd2']])], from: [0, 15, -9.2],
    // Folds, a gold hem with uneven points, and a star
    flap: [[0, -8, 0, 25, 8.2, 1, '#bf3a48'], [0, -13, -0.2, 27.6, 5, 1, '#bf3a48'], ...[-10, -4.6, 5.4, 11].map((x, i): Block => [x, -13.1, -0.4, 1.8, 12.4 - (i % 2) * 3, 1, '#97293a']), ...[-7.4, 8.2].map((x): Block => [x, -12.4, -0.35, 1.2, 9, 1, '#d9606a']),
      ...[-11.7, -7, -2.4, 2.4, 7, 11.7].map((x, i): Block => [x, -14.4 - (i % 2) * 0.8, -0.2, 4.4, 1.6 + (i % 2) * 0.8, 1.1, '#eeb033']), [1.8, -9.6, -0.9, 3.8, 3, 0.8, GOLD], [0.3, -9.6, -0.85, 1.4, 8.6, 0.75, GOLD], [-1.6, -2.6, -0.85, 3.8, 1.6, 0.75, GOLD], [-2.9, -4.6, -0.85, 1.3, 2.4, 0.75, GOLD], [2.6, -7.9, -1.2, 1, 0.9, 0.5, PALE]] } },
  { id: 'wings', name: 'Angel wings', about: 'Soft, white and ready to fly.', slot: 'body', price: 700, extra: { behind: true, blocks: both((s): Block[] => [[s * 2.4, 8, -8.6, 2.4, 4, 1.4, DIM]]), from: [0, 9, -8.8],
    // Long feathers below, short ones above, each a bit further out
    flap: both((s): Block[] => [[s * 5, 1, -0.2, 7, 4.4, 2, WHITE], [s * 10.6, 3, -0.5, 6, 5, 2, WHITE], [s * 15.8, 5.6, -0.8, 5.6, 5, 2, WHITE], [s * 20.2, 8.4, -1.1, 4.4, 4.6, 1.8, WHITE], [s * 22.8, 11.4, -1.4, 2.4, 3, 1.4, '#e4dfee'],
      ...([[4, -3.4, 4.6], [7.4, -3.8, 6], [10.8, -2.8, 6.4], [14.2, -1, 7], [17.4, 1.4, 7], [20.4, 4.4, 6.4], [22.9, 7.6, 5]] as const).map(([x, y, h], i): Block => [s * x, y, -0.4 - i * 0.12, 2.6, h, 1.2, i % 2 ? DIM : '#b8b1cf']),
      ...([[6, 0], [9.4, 1], [12.8, 2.6], [16, 5], [19, 7.6]] as const).map(([x, y], i): Block => [s * x, y, -1.1 - i * 0.12, 2.2, 2.8, 1.2, '#e4dfee'])]) } },
  { id: 'medal', name: 'Combo medal', about: 'You did not miss a thing.', slot: 'body', price: 0, goal: { text: 'Get a full combo on any song', need: 1, have: (r) => Math.min(1, fullCombos(r)) }, extra: { blocks: [[-9.4, 5.6, 8.9, 5, 1.2, 1.2, BRASS], ...both((s): Block[] => [[-9.4 + s * 1.5, 3, 8.8, 1.8, 2.8, 0.9, '#c93d6c'], [-9.4 + s * 0.9, 1.8, 8.8, 1.8, 1.6, 0.85, '#c93d6c']]), [-9.4, 2.4, 9, 1.2, 3.2, 0.9, '#f3dcc0'],
    [-9.4, -2.6, 9.4, 6.6, 3.6, 1.4, '#eeb033'], [-9.4, -3.8, 9.4, 4.4, 6, 1.4, '#eeb033'], [-9.4, -1.8, 10.2, 2.2, 2, 0.7, PALE], [-9.4, -1.2, 10.2, 4, 0.9, 0.6, PALE], [-9.4, -2.7, 10.2, 0.9, 3.9, 0.65, PALE], [-11.6, 0.4, 10, 0.9, 0.9, 0.5, PALE]] } }
];

export const bodyBlocks = (skin: Skin): Block[] => {
  const soft = mix(skin.body, skin.shade, 0.28);
  return [
    // Lighter towards the top, like clay under a lamp
    [0, 2, 0, 22, 17, 12, mix(skin.body, skin.light, 0.4)], [0, 3, 0, 24, 15, 14, mix(skin.body, skin.light, 0.18)], [0, 4, 0, 26, 13, 16, skin.body],
    [0, 2.6, 0, 24.6, 2, 14.6, skin.shade], [0, 4, 0, 26.1, 1.1, 16.1, soft], [-6, 18.6, 4, 5, 0.6, 3, skin.light],
    [-8.5, 5.4, 8, 2.6, 1.4, 0.8, skin.cheek], [8.5, 5.4, 8, 2.6, 1.4, 0.8, skin.cheek], ...(skin.marks ?? []),
    // A few fingerprints in the clay, only where nothing else is drawn
    ...(skin.marks ? [] : [...spots('back', soft, [[-8, 12.6, 2.4, 1.2], [-5.6, 11.4, 1.2], [7, 7, 3, 1.2], [9.4, 8.2, 1.2]]), ...spots('right', soft, [[-4.4, 13.4, 2.2, 1.1], [-2.6, 14.5, 1.1]]), ...spots('left', soft, [[4, 6.4, 2.2, 1.1], [-5, 13, 1.1]])])
  ];
};

// Very dark paint would hide his eyes, and white would glare in the stage light
const brightness = (c: string) => (parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5, 7), 16) * 0.11) / 255;
const tame = (c: string) => { const l = brightness(c); return l < 0.3 ? mix(c, '#9a90b0', (0.3 - l) / (brightness('#9a90b0') - l)) : l > 0.86 ? mix(c, '#cdc7dc', Math.min(1, (l - 0.86) * 7)) : c; };
// The colors he has now. Paint changes the clay and everything made of it, like a tail, but not the pattern
export function skinOf(o: Outfit): Skin {
  const own = (findItem(o.color) ?? findItem(DEFAULT_OUTFIT.color)!).skin!;
  if (!o.paint) return own;
  const body = tame(o.paint), skin = { body, shade: mix(body, '#23123a', 0.32), light: mix(body, '#fff6ea', 0.45), cheek: mix(body, '#ff6a94', 0.6) };
  return { ...skin, marks: own.marks?.map(([x, y, z, w, h, d, c]): Block => [x, y, z, w, h, d, c === own.body ? skin.body : c]) };
}

export const ITEMS: Item[] = [...hats, ...colors, ...accessories];
export const findItem = (id: string) => ITEMS.find((i) => i.id === id);
export const DEFAULT_OUTFIT: Outfit = { color: 'clay', hat: 'wizard', face: '', body: '' };

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
export function cleanOutfit(raw: unknown): Outfit {
  const r = isObject(raw) ? raw : {};
  const pick = (slot: Slot) => {
    const id = r[slot];
    if (id === '' && slot !== 'color') return ''; // he always has a color, but a hat can come off
    return typeof id === 'string' && findItem(id)?.slot === slot ? id : DEFAULT_OUTFIT[slot];
  };
  const paint = typeof r.paint === 'string' && /^#[0-9a-f]{6}$/i.test(r.paint) ? { paint: r.paint.toLowerCase() } : {};
  return { color: pick('color'), hat: pick('hat'), face: pick('face'), body: pick('body'), ...paint };
}
export const LOOKS = 6; // how many outfits you can keep
export type Kept = (Outfit | null)[];
export const cleanLooks = (raw: unknown): Kept => { const all = Array.isArray(raw) ? raw.slice(0, LOOKS).map((x) => (isObject(x) ? cleanOutfit(x) : null)) : []; while (all.length && !all[all.length - 1]) all.pop(); return all; };
export const sameOutfit = (a: Outfit, b: Outfit) => (['color', 'hat', 'face', 'body', 'paint'] as const).every((k) => (a[k] ?? '') === (b[k] ?? ''));

export const reached = (item: Item, r: Feats) => !item.goal || item.goal.have(r) >= item.goal.need;
// Yours: free, bought, or earned
export const owns = (item: Item, bought: Record<string, number>, r: Feats) => (item.goal ? reached(item, r) : item.price === 0 || Object.hasOwn(bought, item.id));
