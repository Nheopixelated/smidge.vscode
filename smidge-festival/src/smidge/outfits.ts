// Everything Smidge can wear: colors, hats and accessories, and what they cost.
// Never change or reuse an id: what people bought is saved under it.
// All shapes are made of blocks: [x, y, z, width, height, depth, color]. x and z are the middle, y is the bottom.
// Smidge's body goes from x -13 to 13, y 2 to 19 and z -8 to 8. His face is at z = 8. Hats start at y = 0.
import { levelOf } from '../game/levels';
import { DIFFICULTIES } from '../game/difficulty';
import { gradeOf } from '../game/grade';
import type { Block } from '../scene/blocks';

export type Slot = 'color' | 'hat' | 'face' | 'body';
export type Outfit = Record<Slot, string>; // '' = nothing there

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

const GOLD = '#ffd166', WHITE = '#cdc7dc', INK = '#1a1026'; // the white is a soft one: pure white would glare in the stage light
// Hides inside the head, so no gap shows when the hat bounces
const inside = (color: string): Block => [0, -2.5, 0, 17, 2.6, 9, color];
const both = (make: (side: number) => Block[]): Block[] => [-1, 1].flatMap(make);

const colors: Item[] = [
  { id: 'clay', name: 'Classic clay', about: 'The Smidge you know and love.', slot: 'color', price: 0, skin: { body: '#e88a5c', shade: '#bd6240', light: '#ffb990', cheek: '#ff8aa8' } },
  { id: 'mint', name: 'Mint', about: 'Smells fresh. Probably.', slot: 'color', price: 60, skin: { body: '#74d9a8', shade: '#459c74', light: '#bdfbdc', cheek: '#ff9ab5' } },
  { id: 'sky', name: 'Sky', about: 'Blue all day, even when it rains.', slot: 'color', price: 60, skin: { body: '#68b2ee', shade: '#3c79b2', light: '#bce1ff', cheek: '#ff9ac4' } },
  { id: 'bubblegum', name: 'Bubblegum', about: 'Please do not chew on Smidge.', slot: 'color', price: 100, skin: { body: '#f287bd', shade: '#b45588', light: '#ffc6e2', cheek: '#ff4f8f' } },
  { id: 'lavender', name: 'Lavender', about: 'Calm, soft and very purple.', slot: 'color', price: 100, skin: { body: '#a98be8', shade: '#7458b0', light: '#d8c6ff', cheek: '#ff8ac8' } },
  { id: 'slime', name: 'Slime', about: 'Leaves a mess on every stage.', slot: 'color', price: 150, skin: { body: '#9fd644', shade: '#6a9827', light: '#dcff95', cheek: '#ffb04f',
    marks: [[-10, 1, 8, 3, 3.4, 0.6, '#c6f26e'], [9, 0.4, 8, 3.6, 4, 0.6, '#c6f26e'], [9.8, 14, 8, 2, 2, 0.5, '#c6f26e']] } },
  { id: 'ghost', name: 'Ghost', about: 'Boo! Only a little bit scary.', slot: 'color', price: 250, skin: { body: '#bcc3e6', shade: '#8188b8', light: '#d6dbf5', cheek: '#ffb3cf' } },
  { id: 'cow', name: 'Cow', about: 'Moo. It is all about the spots.', slot: 'color', price: 350, skin: { body: '#cbc3bd', shade: '#3a3040', light: '#ddd6d0', cheek: '#ff9db8',
    marks: [[-10, 12.8, 8, 5.6, 4, 0.5, '#3a3040'], [9.4, 13.6, 8, 4, 3.2, 0.5, '#3a3040'], [-5, 8, -8, 8, 6, 0.5, '#3a3040'], [7, 12, -8, 6, 4, 0.5, '#3a3040'],
      [4, 4.6, -8, 5, 3, 0.5, '#3a3040'], [13, 12.4, -3, 0.5, 4, 6, '#3a3040'], [-13, 5, -4, 0.5, 4, 5, '#3a3040'], [-6, 18.9, 3, 6, 0.4, 5, '#3a3040']] } },
  { id: 'tiger', name: 'Tiger', about: 'Big stripes and a tiny roar.', slot: 'color', price: 400, skin: { body: '#f39a3d', shade: '#b8631d', light: '#ffd08f', cheek: '#ff7f8f',
    marks: [[0, 13.4, 8, 1.6, 3.6, 0.5, '#3a2418'], ...both((s): Block[] => [[s * 3.8, 14.4, 8, 1.6, 2.6, 0.5, '#3a2418'], [s * 11.4, 11.6, 8, 3.2, 1.3, 0.5, '#3a2418'], [s * 11.8, 8.8, 8, 2.4, 1.3, 0.5, '#3a2418']]),
      ...[14, 10.5, 7].map((y, i): Block => [0, y, -8, 20 - (i % 2) * 6, 1.6, 0.5, '#3a2418'])] } },
  { id: 'galaxy', name: 'Galaxy', about: 'A whole sky full of stars.', slot: 'color', price: 0, goal: { text: 'Get an S grade on a level 8 song or harder', need: 1, have: (r) => Math.min(1, songsWith(r, (b, id, d) => gradeOf(b.accuracy) === 'S' && levelOf(id, d) >= 8)) },
    skin: { body: '#7553cf', shade: '#4b3199', light: '#b48bff', cheek: '#ff7fe2',
      marks: ([[-10, 14.4], [-7, 15.6], [9.6, 14], [2, 15], [11.4, 5], [-11.6, 9.4], [11.6, 10.6], [-3, 13.6]] as const).map(([x, y], i): Block => [x, y, 8, 1.1, 1.1, 0.5, [WHITE, GOLD, '#55efff'][i % 3]])
        .concat(([[-8, 13], [-3, 7], [4, 11], [9, 6], [7, 14], [-9, 5]] as const).map(([x, y], i): Block => [x, y, -8, 1.3, 1.3, 0.5, [GOLD, '#55efff', WHITE][i % 3]])) } },
  { id: 'gold', name: 'Solid gold', about: 'Shiny from head to toe.', slot: 'color', price: 0, goal: { text: 'Get an S grade on 15 songs', need: 15, have: sGrades },
    skin: { body: '#f7bd38', shade: '#ad7710', light: '#fff2ae', cheek: '#ff9a6b', marks: [[-10.4, 11.6, 8, 1.2, 4.6, 0.5, '#fff2ae'], [-8.4, 14, 8, 1.2, 2.4, 0.5, '#fff2ae'], [10.8, 13.6, 8, 1.2, 2.2, 0.5, '#fff2ae'], [-7, 9, -8, 1.4, 5, 0.5, '#fff2ae']] } }
];

const hats: Item[] = [
  { id: 'wizard', name: 'Wizard hat', about: 'The hat it all began with.', slot: 'hat', price: 0, hat: {
    base: [[0, -2.5, 0, 17, 2.6, 9, '#542089'], [0, 0, 0, 22, 2, 18, '#a855f7'], [0, 2, 0, 15, 3, 13, '#7a35c4'], [0, 2.8, 0, 15.6, 1.2, 13.6, GOLD], [0, 5, 0, 11, 3, 9, '#7a35c4']],
    bend: 7, tip: [[1, 0, 0, 8, 4, 7, '#7a35c4'], [3, 4, 0, 6, 2, 5, '#7a35c4'], [6, 4.5, 0, 4, 2, 4, '#542089'], [8.5, 3.5, 0, 2.4, 2.4, 2.4, GOLD]] } },
  { id: 'party', name: 'Party hat', about: 'Every song is a birthday song.', slot: 'hat', price: 80, hat: {
    base: [inside('#ff4fd8'), [0, 0, 0, 13, 3, 11, '#ff4fd8'], [0, 3, 0, 10, 3, 8.6, '#55efff'], [0, 6, 0, 7, 3, 6, '#ff4fd8']],
    bend: 8.5, tip: [[0, 0, 0, 4.2, 3, 3.6, '#55efff'], [0, 2.6, 0, 4.6, 4, 4.6, GOLD]] } },
  { id: 'beanie', name: 'Beanie', about: 'Warm ears, cool beats.', slot: 'hat', price: 120, hat: {
    base: [inside('#c94a5e'), [0, -0.4, 0, 23, 4, 15, '#ff8a9b'], [0, 3.4, 0, 19.5, 3.6, 12.6, '#e4576c'], [0, 6.8, 0, 13, 2.4, 9, '#e4576c']], bend: 8.8, tip: [[0, 0, 0, 5.4, 4.8, 5.4, WHITE]] } },
  { id: 'cone', name: 'Traffic cone', about: 'Careful! Dancing ahead.', slot: 'hat', price: 150, hat: {
    base: [inside('#d85a1c'), [0, 0, 0, 20, 1.8, 16, '#d85a1c'], [0, 1.8, 0, 12.6, 3, 10.6, '#ff7a2f'], [0, 4.8, 0, 10, 3, 8.4, WHITE], [0, 7.8, 0, 7.6, 3, 6.4, '#ff7a2f'], [0, 10.8, 0, 5.2, 2.4, 4.4, WHITE], [0, 13.2, 0, 3, 1.8, 2.6, '#ff7a2f']] } },
  { id: 'cap', name: 'Baseball cap', about: 'Home run, right on the beat.', slot: 'hat', price: 180, hat: {
    base: [inside('#2f6fd6'), [0, 0, 0, 20, 4.4, 14, '#3f8cff'], [0, 4.4, 0, 14.6, 2, 10, '#3f8cff'], [0, 6.4, 0, 2.4, 0.9, 2.4, GOLD], [0, 0, 11, 16, 1.4, 9, '#2f6fd6'], [0, 1.6, 7, 4.6, 3, 0.6, WHITE]] } },
  { id: 'bunny', name: 'Bunny ears', about: 'One ear up, one ear down.', slot: 'hat', price: 250, hat: {
    base: [inside('#d9cfe8'), [0, -0.2, 0, 21, 2, 4.4, '#d9cfe8']],
    bend: 1.6, tip: [[-5, 0, 0, 4.6, 13, 3.4, WHITE], [-5, 1, 1.6, 2, 10, 0.8, '#ff9ac4'], [5, 0, 0, 4.6, 9, 3.4, WHITE], [5, 1, 1.6, 2, 8, 0.8, '#ff9ac4'], [7, 9, 0, 6, 4, 3.4, WHITE]] } },
  { id: 'cowboy', name: 'Cowboy hat', about: 'Yee haw! The stage is wide open.', slot: 'hat', price: 300, hat: {
    base: [inside('#6b3f22'), [0, 0, 0, 31, 1.7, 18, '#8f5a33'], ...both((s): Block[] => [[s * 15, 1.4, 0, 3, 2.2, 14, '#a86c40']]), [0, 1.7, 0, 15, 6, 11, '#a86c40'], [0, 1.7, 0, 15.8, 1.9, 11.8, '#4d2b16'], ...both((s): Block[] => [[s * 4.4, 7.7, 0, 6, 2, 9, '#a86c40']]), [0, 1.9, 6, 2.2, 1.6, 0.5, GOLD]] } },
  { id: 'headphones', name: 'Headphones', about: 'Louder! No, even louder!', slot: 'hat', price: 350, hat: {
    base: [[0, 0.4, 0, 28, 2, 4.4, '#2a1c4a'], [0, 0.8, 0, 20, 2.2, 4.8, '#ff4fd8'], ...both((s): Block[] => [[s * 13.9, -4, 0, 2, 5, 4.4, '#2a1c4a'], [s * 14.6, -7.2, 0, 3.6, 7.4, 9, '#2a1c4a'], [s * 16.6, -5.8, 0, 0.8, 4.6, 6, '#55efff']])] } },
  { id: 'mushroom', name: 'Mushroom', about: 'Found in a very musical forest.', slot: 'hat', price: 400, hat: {
    base: [inside('#f6e7d2'), [0, 0, 0, 27, 5, 21, '#e8404f'], [0, 5, 0, 20, 3.4, 15, '#e8404f'], [0, 8.4, 0, 12, 1.4, 9, '#e8404f'],
      [-7, 1.2, 10.4, 5, 3, 0.6, WHITE], [5.6, 1.8, 10.4, 3.6, 2.6, 0.6, WHITE], [1, 5.8, 7.4, 4.6, 2, 0.6, WHITE], [-3, 9.7, 0, 4, 0.5, 4, WHITE], [0, 1.4, -10.4, 5, 3, 0.6, WHITE], ...both((s): Block[] => [[s * 13.4, 1.4, 1, 0.6, 3, 5, WHITE]])] } },
  { id: 'tophat', name: 'Top hat', about: 'For a truly fancy evening.', slot: 'hat', price: 500, hat: {
    base: [inside('#1d1430'), [0, 0, 0, 24, 1.7, 19, '#2f2150'], [0, 1.7, 0, 15, 11.5, 12, '#2f2150'], [0, 1.7, 0, 15.7, 2.4, 12.7, '#e8404f'], [0, 12.4, 0, 15.8, 1.2, 12.8, '#453169']] } },
  { id: 'crown', name: 'Crown', about: 'For the ruler of the S grades.', slot: 'hat', price: 0, goal: { text: 'Get an S grade on 5 songs', need: 5, have: sGrades }, hat: {
    base: [inside('#b8431f'), [0, 0, 0, 17, 0.6, 9, '#d9324a'], ...both((s): Block[] => [[0, 0, s * 6, 20, 4.4, 1.6, GOLD], [s * 9.4, 0, 0, 1.6, 4.4, 13, GOLD], [s * 8.4, 4.4, 6, 3.4, 3.4, 1.6, GOLD], [s * 8.4, 4.4, -6, 3.4, 3.4, 1.6, GOLD], [0, 4.4, s * 6, 3.8, 4.6, 1.6, GOLD], [s * 5, 1.4, 7, 2, 2, 0.6, '#55efff']]), [0, 1.2, 7, 2.6, 2.6, 0.6, '#ff4fd8']] } },
  { id: 'halo', name: 'Halo', about: 'Not a single note was hurt.', slot: 'hat', price: 0, goal: { text: 'Get a full combo on 5 songs', need: 5, have: fullCombos }, hat: {
    base: [], bend: 6, glow: true, tip: both((s): Block[] => [[0, 0, s * 5.4, 13, 1.6, 2.2, '#ffe08a'], [s * 7.2, 0, 0, 2.2, 1.6, 9, '#ffe08a']]) } },
  { id: 'flame', name: 'Hot streak', about: 'Seven days in a row. So hot!', slot: 'hat', price: 0, goal: { text: 'Play the daily song 7 days in a row', need: 7, have: (r) => r.streak }, hat: {
    base: [inside('#c93a1c')], bend: 0, glow: true, tip: [[0, 0, 0, 15, 3.6, 9, '#ff5426'], [-1, 3.6, 0, 11, 3.6, 7, '#ff8330'], [1.4, 7.2, 0, 6.4, 3.4, 4.6, '#ffc247'], [2.4, 10.6, 0, 3, 3, 2.6, '#fff07a'], [-7, 3.6, 0, 2.6, 2.6, 3, '#ff5426']] } }
];

const accessories: Item[] = [
  { id: 'nose', name: 'Clown nose', about: 'Honk honk! Always funny.', slot: 'face', price: 70, extra: { blocks: [[0, 7.2, 9.4, 3.4, 3.4, 2.6, '#ff3b4e'], [-0.7, 9.2, 10.6, 1, 1, 0.5, '#ffb3bb']] } },
  { id: 'glasses', name: 'Round glasses', about: 'Reads notes from far away.', slot: 'face', price: 140, extra: { blocks: [[0, 9.6, 9.5, 3.8, 1, 0.8, '#2a1c4a'],
    ...both((s): Block[] => [[s * 5, 13, 9.5, 5.6, 1, 0.8, '#2a1c4a'], [s * 5, 5.2, 9.5, 5.6, 1, 0.8, '#2a1c4a'], [s * 5 - 3.3, 6, 9.5, 1, 7.2, 0.8, '#2a1c4a'], [s * 5 + 3.3, 6, 9.5, 1, 7.2, 0.8, '#2a1c4a'], [s * 10.8, 9.6, 8.9, 4.4, 1, 0.8, '#2a1c4a']])] } },
  { id: 'moustache', name: 'Fancy moustache', about: 'Twirl it before every solo.', slot: 'face', price: 160, extra: { blocks: both((s): Block[] => [[s * 1.9, 6.6, 9.4, 3.8, 1.7, 1, '#4d2b16'], [s * 4.4, 5.8, 9.4, 1.9, 1.6, 1, '#4d2b16'], [s * 6, 6.5, 9.4, 1.6, 1.5, 1, '#4d2b16']]) } },
  { id: 'sunglasses', name: 'Sunglasses', about: 'Too cool to look at the notes.', slot: 'face', price: 260, extra: { blocks: [[0, 11.6, 9.5, 19, 1.4, 1, INK],
    ...both((s): Block[] => [[s * 5, 6.8, 9.5, 7.6, 5, 0.9, INK], [s * 5 - 2, 9.4, 10, 1.4, 1.4, 0.3, '#8d7bff'], [s * 5 - 0.6, 8, 10, 1.4, 1.4, 0.3, '#5b4bb8'], [s * 11, 11.6, 8.9, 4, 1.4, 1, INK]])] } },
  { id: 'hearts', name: 'Heart shades', about: 'Love at first beat.', slot: 'face', price: 380, extra: { blocks: [[0, 9.8, 9.5, 3, 1, 0.8, '#ff4f8f'],
    ...both((s): Block[] => [[s * 5 - 1.9, 10.6, 9.5, 3, 1.6, 0.9, '#ff4f8f'], [s * 5 + 1.9, 10.6, 9.5, 3, 1.6, 0.9, '#ff4f8f'], [s * 5, 8.4, 9.5, 7.6, 2.4, 0.9, '#ff4f8f'], [s * 5, 6.9, 9.5, 5, 1.6, 0.9, '#ff4f8f'], [s * 5, 5.5, 9.5, 2.2, 1.5, 0.9, '#ff4f8f'], [s * 5 - 2, 9.6, 10, 1.4, 1.4, 0.3, WHITE]])] } },
  { id: 'bowtie', name: 'Bow tie', about: 'Dressed up for the big show.', slot: 'body', price: 90, extra: { blocks: [[0, 1.4, 8.9, 2.2, 2.2, 1.6, '#c02a3c'], ...both((s): Block[] => [[s * 2.8, 1, 8.8, 3.4, 3, 1, '#ff4d62'], [s * 4.9, 0.4, 8.8, 1.4, 4.2, 1, '#ff4d62']])] } },
  { id: 'scarf', name: 'Scarf', about: 'Cozy, even in a cold break.', slot: 'body', price: 170, extra: { blocks: [[0, 1, 0, 27.6, 3, 17.6, '#3fae9a'], [-8, 1, 0, 3, 3.1, 17.8, '#ffd166'], [8, 1, 0, 3, 3.1, 17.8, '#ffd166'], [-9, -3.6, 9.2, 4.6, 5.4, 1.2, '#3fae9a'], [-9, -2.4, 9.3, 4.7, 1.4, 1.3, '#ffd166']] } },
  { id: 'backpack', name: 'Backpack', about: 'Full of snacks and spare notes.', slot: 'body', price: 320, extra: { behind: true, blocks: [[0, 3, -11, 17, 13, 6, '#3f8cff'], [0, 15.4, -11, 17.6, 1.6, 6.8, '#2f6fd6'], [0, 4.4, -14.5, 11.6, 5.6, 1.6, '#2f6fd6'], [0, 9, -14.6, 2.4, 1.6, 1.8, GOLD],
    ...both((s): Block[] => [[s * 9.8, 4, 8.2, 2, 13, 0.7, '#2f6fd6'], [s * 8.8, 18.4, 0, 2, 1, 13, '#2f6fd6']])] } },
  { id: 'cape', name: 'Hero cape', about: 'Saves the show, every night.', slot: 'body', price: 450, extra: { behind: true, blocks: [[0, 14.6, -8.6, 25, 2.4, 1.6, GOLD]], from: [0, 15, -9.2], flap: [[0, -8, 0, 25, 8, 1, '#e8404f'], [0, -15, -0.2, 28, 7.2, 1, '#e8404f'], [0, -9.6, -0.8, 6, 6, 0.6, GOLD]] } },
  { id: 'wings', name: 'Angel wings', about: 'Soft, white and ready to fly.', slot: 'body', price: 700, extra: { behind: true, blocks: [], from: [0, 9, -8.8], flap: both((s): Block[] => [[s * 5, -2, 0, 9, 6, 1.6, WHITE], [s * 12.4, 0, -0.4, 8, 8, 1.6, WHITE], [s * 18.6, 3, -0.8, 7, 8, 1.6, WHITE], [s * 23, 7, -1, 4, 6, 1.6, WHITE], [s * 12, -3, -0.6, 5, 3.4, 1.4, '#a9a6c9'], [s * 17.6, 0, -1, 5, 3.4, 1.4, '#a9a6c9'], [s * 22.4, 4, -1.2, 4, 3.4, 1.4, '#a9a6c9']]) } },
  { id: 'medal', name: 'Combo medal', about: 'You did not miss a thing.', slot: 'body', price: 0, goal: { text: 'Get a full combo on any song', need: 1, have: (r) => Math.min(1, fullCombos(r)) }, extra: { blocks: [[-9.6, 3.2, 8.8, 3.4, 3.4, 0.8, '#ff4fd8'], [-9.6, 3.2, 9, 1.2, 3.4, 0.8, WHITE], [-9.6, -1.4, 9.2, 5.6, 4.8, 1.2, GOLD], [-9.6, 0, 9.9, 2.2, 2.2, 0.6, '#fff2ae']] } }
];

export const bodyBlocks = (skin: Skin): Block[] => [
  [0, 2, 0, 22, 17, 12, skin.body], [0, 3, 0, 24, 15, 14, skin.body], [0, 4, 0, 26, 13, 16, skin.body],
  [0, 2.6, 0, 24.6, 2, 14.6, skin.shade], [-6, 15.4, 5, 6, 1.4, 5, skin.light],
  [-8.5, 5.4, 8, 2.6, 1.4, 0.8, skin.cheek], [8.5, 5.4, 8, 2.6, 1.4, 0.8, skin.cheek], ...(skin.marks ?? [])
];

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
  return { color: pick('color'), hat: pick('hat'), face: pick('face'), body: pick('body') };
}

export const reached = (item: Item, r: Feats) => !item.goal || item.goal.have(r) >= item.goal.need;
// Yours: free, bought, or earned
export const owns = (item: Item, bought: Record<string, number>, r: Feats) => (item.goal ? reached(item, r) : item.price === 0 || Object.hasOwn(bought, item.id));
