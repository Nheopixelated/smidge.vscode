// What stands around in the menus: a shelf at the end of a page, and the man behind the counter of the shop.
import { Pencil } from './covers';
import { Picture } from './Picture';
import { drawSmidge } from './scenes';

const W = 150, H = 38, TOP = 31; // the board of the shelf begins at TOP
const plank = (p: Pencil) => { p.r('#a0673f', 0, TOP, W, 1); p.r('#7b4a38', 0, TOP + 1, W, 3); p.r('#4d2c29', 0, TOP + 4, W, 1); [9, W - 14].forEach((x) => { p.r('#5d372f', x, TOP + 5, 5, 2); p.r('#4d2c29', x + 1, TOP + 7, 3, 1); }); [22, 58, 97, 121].forEach((x) => p.r('#68402f', x, TOP + 2, 7, 1)); };
// A pot of paint with a run down its side
const pot = (p: Pencil, x: number, color: string, h = 8) => { p.r('#8d86a3', x, TOP - h, 9, h); p.r('#b5aec9', x, TOP - h, 2, h); p.r('#5f5878', x + 7, TOP - h, 2, h); p.r(color, x, TOP - h, 9, 2); p.r(color, x + 5, TOP - h + 2, 1, 3); p.r(color, x + 2, TOP - h + 2, 1); };
// A drum pad as it lies on the road, seen from the front
const drum = (p: Pencil, x: number, y: number, color: string) => { p.r('#2a1a26', x, y, 15, 6); p.r(color, x + 1, y + 1, 13, 4); p.r('#fff0d2', x + 1, y + 1, 13, 1); p.r('#00000030', x + 1, y + 4, 13, 1); };
const lantern = (p: Pencil, x: number, y: number) => { p.r('#3b2320', x + 2, y, 4, 1); p.r('#ffb45c', x, y + 1, 8, 7); p.r('#ffe0a0', x + 2, y + 2, 4, 5); p.r('#d9803c', x, y + 4, 8, 1); p.r('#3b2320', x + 2, y + 8, 4, 1); };
const rosette = (p: Pencil, x: number, color: string, light: string) => { p.r(color, x + 2, 19, 3, 9); p.r(color, x + 6, 19, 3, 9); p.o(color, x + 5, 15, 5); p.o(light, x + 5, 15, 3); p.r('#fff0d2', x + 4, 14, 2); };

export const SHELVES: Record<string, (p: Pencil) => void> = {
  // The settings are a workbench: somebody is building the next drum
  bench: (p) => {
    plank(p);
    pot(p, 6, '#ff4fd8'); pot(p, 17, '#4fe3ff', 11); p.r('#c79c6b', 21, 9, 2, 11); p.r('#8d86a3', 20, 16, 4, 2); p.r('#e8c884', 20, 7, 4, 3); // a brush in the pot
    drum(p, 33, TOP - 6, '#ffc95c'); drum(p, 35, TOP - 12, '#9dff5c'); drum(p, 32, TOP - 18, '#ff4fd8');
    p.r('#c79c6b', 56, TOP - 3, 20, 2); p.r('#8a5a38', 56, TOP - 1, 20, 1); p.r('#5f5878', 73, TOP - 7, 5, 7); p.r('#8d86a3', 73, TOP - 7, 5, 2); p.r('#b5aec9', 78, TOP - 6, 2, 3); // a hammer
    p.v('#8a5a38', 92, 11, 20, 0.36); p.v('#a9724a', 92, 13, 16, 0.3); p.r('#3b2320', 86, TOP - 3, 13, 3); p.r('#fff0d2', 91, 15, 1, 12); p.l('#ffc95c', 92, 27, 97, 12); p.r('#ffc95c', 95, 16, 3, 2); // a metronome
    p.r('#e8485c', 106, TOP - 2, 9, 2); p.r('#fff0d2', 108, TOP - 4, 9, 2); p.r('#4a86c0', 105, TOP - 6, 10, 2); // folded cloth
    p.r('#5d372f', 126, 0, 1, 14); lantern(p, 122, 14); p.r('#ffb45c22', 118, 13, 16, 12); pot(p, 134, '#ffc95c', 7);
  },
  // The wardrobe: a rail with hooks, and a trunk
  wardrobe: (p) => {
    plank(p); p.r('#c79c6b', 4, 3, 142, 2); p.r('#7d5b3f', 4, 5, 142, 1); [4, 144].forEach((x) => p.r('#5d372f', x, 1, 2, 30));
    const hook = (x: number) => { p.r('#8d86a3', x, 5, 1, 3); };
    hook(18); p.v('#7a35c0', 18, 8, 9, 0.6); p.r('#ffc95c', 14, 15, 9, 2); p.r('#7a35c0', 9, 17, 19, 2); p.r('#5a2592', 9, 18, 19, 1); // the wizard hat
    hook(41); p.r('#c79c6b', 36, 8, 11, 1); p.r('#a92f33', 34, 9, 15, 15); p.r('#c74a48', 34, 9, 3, 15); p.r('#7c2028', 45, 9, 2, 15); p.r('#ffc95c', 34, 22, 15, 1); p.s('#ffc95c', 39, 13, '.#./###/.#.'); // a cape
    hook(63); p.r('#4a86c0', 57, 8, 12, 6); p.r('#6aa6dc', 57, 8, 12, 1); p.r('#2f5f92', 57, 13, 18, 2); // a cap
    hook(86); p.r('#c79c6b', 81, 8, 11, 1); p.r('#5cc8b0', 80, 9, 13, 11); p.r('#fff0d2', 80, 12, 13, 2); p.r('#fff0d2', 80, 16, 13, 2); p.r('#3a8f7e', 91, 9, 2, 11); // a striped shirt
    p.r('#4d2c29', 104, TOP - 13, 30, 13); p.r('#7b4a38', 105, TOP - 12, 28, 5); p.r('#8d5a43', 105, TOP - 12, 28, 1); p.r('#6d4133', 105, TOP - 6, 28, 5); p.r('#ffc95c', 117, TOP - 8, 4, 4); [108, 128].forEach((x) => p.r('#c79c6b', x, TOP - 12, 2, 11)); // the trunk
    p.r('#e8485c', 112, TOP - 15, 8, 2); p.r('#fff0d2', 120, TOP - 14, 6, 1);
    p.r('#3f8f5a', 57, TOP - 5, 6, 5); p.r('#3f8f5a', 61, TOP - 2, 4, 2); p.r('#3f8f5a', 67, TOP - 5, 6, 5); p.r('#3f8f5a', 71, TOP - 2, 4, 2); p.r('#fff0d2', 57, TOP - 5, 6, 1); p.r('#fff0d2', 67, TOP - 5, 6, 1); // boots
  },
  // The prizes of the festival
  prizes: (p) => {
    plank(p); for (let i = 0; i < 12; i++) { const x = i * 13; p.r('#7d5b3f', x, 1 + (i % 2), 13, 1); p.v(['#e8485c', '#ffc95c', '#5cc8b0', '#4a86c0'][i % 4], x + 6, 2, 1); [5, 4, 3, 2, 1].forEach((h, k) => p.r(['#a92f33', '#c9963c', '#3a8f7e', '#2f5f92'][i % 4], x + 6 - h + 1, 2 + k + (i % 2), h * 2 - 1, 1)); }
    rosette(p, 7, '#4a86c0', '#8fd0f0'); rosette(p, 22, '#a92f33', '#e8785a');
    p.r('#c9822c', 45, TOP - 3, 12, 3); p.r('#ffc95c', 48, TOP - 7, 6, 4); p.r('#ffc95c', 43, 12, 16, 9); p.r('#ffe9a0', 45, 12, 3, 9); p.r('#c9822c', 57, 12, 2, 9); p.r('#ffc95c', 45, 21, 12, 2); p.r('#ffc95c', 40, 13, 3, 2); p.r('#ffc95c', 39, 14, 2, 5); p.r('#ffc95c', 59, 13, 3, 2); p.r('#ffc95c', 61, 14, 2, 5); p.s('#8a5418', 48, 14, '..#../#####/.###./.#.#.'); // the cup
    drawSmidge(p, 78, TOP - 11, '#e8485c', '#5cc8b0'); drawSmidge(p, 99, TOP - 11, '#ffc95c', '#ff9ac8');
    p.o('#bfe6f544', 121, TOP - 8, 8); p.o('#4a9fd088', 121, TOP - 6, 7, 5); p.s('#ff8a4a', 118, TOP - 9, '#.##./.####/#.##.'); p.r('#dff4ff', 116, TOP - 13, 2, 3); p.r('#8fc4dc', 116, TOP - 16, 11, 1); // a goldfish
    lantern(p, 135, TOP - 9);
  }
};
const drawShelf = (c: CanvasRenderingContext2D, id: string) => SHELVES[id](new Pencil(c, W, H));
export const Shelf = ({ id }: { id: string }) => <div className="shelf" aria-hidden="true"><Picture id={id} draw={drawShelf} w={W} h={H} className="shelf-art" /></div>;

// The shopkeeper: an old block with a cap and a grand moustache. He looks at what you do
export type Mood = 'hello' | 'happy' | 'proud' | 'sorry' | 'ask';
const drawKeeper = (c: CanvasRenderingContext2D, mood: string) => {
  const p = new Pencil(c, 30, 28), up = mood === 'happy' ? 0 : 2;
  c.clearRect(0, 0, 30, 28);
  p.r('#4f8f74', 5, 8 + up, 20, 20); p.r('#6cb092', 5, 8 + up, 20, 1); p.r('#3a6e5a', 23, 8 + up, 2, 20); // body
  p.r('#a92f33', 4, 4 + up, 20, 5); p.r('#c74a48', 5, 3 + up, 16, 1); p.r('#c74a48', 4, 4 + up, 20, 1); p.r('#7c2028', 18, 9 + up, 11, 2); p.r('#ffc95c', 11, 5 + up, 4, 3); // cap
  p.r('#fff0d2', 5, 24 + up, 20, 6); p.r('#d8c39a', 5, 24 + up, 20, 1); p.r('#fff0d2', 7, 21 + up, 2, 3); p.r('#fff0d2', 21, 21 + up, 2, 3); // apron
  const eye = '#1d1330';
  if (mood === 'happy' || mood === 'proud') { [9, 18].forEach((x) => { p.r(eye, x, 13 + up, 1, 2); p.r(eye, x + 1, 12 + up, 2, 1); p.r(eye, x + 3, 13 + up, 1, 2); }); }
  else [10, 19].forEach((x) => p.r(eye, x, 12 + up, 2, 3));
  if (mood === 'sorry') { p.l('#d9e8dc', 8, 11 + up, 12, 9 + up); p.l('#d9e8dc', 18, 9 + up, 22, 11 + up); } else if (mood === 'ask') { p.r('#d9e8dc', 8, 10 + up, 5, 1); p.r('#d9e8dc', 18, 8 + up, 5, 1); } else { p.r('#d9e8dc', 8, 10 + up, 5, 1); p.r('#d9e8dc', 18, 10 + up, 5, 1); }
  if (mood === 'happy') { p.r('#7c2028', 13, 20 + up, 5, 3); p.r('#ff8f8f', 14, 22 + up, 3, 1); }
  p.r('#e9f2ea', 8, 17 + up, 7, 3); p.r('#e9f2ea', 16, 17 + up, 7, 3); p.r('#e9f2ea', 6, 16 + up, 3, 2); p.r('#e9f2ea', 22, 16 + up, 3, 2); p.r('#b9cdbd', 8, 19 + up, 15, 1); p.r('#3a6e5a', 14, 15 + up, 3, 2); // moustache and nose
  if (mood === 'happy') { p.r('#4f8f74', 1, 10, 4, 3); p.r('#4f8f74', 25, 10, 4, 3); p.r('#4f8f74', 1, 8, 2, 3); p.r('#4f8f74', 27, 8, 2, 3); } // arms up
  else if (mood === 'proud') { p.r('#4f8f74', 25, 19, 4, 3); p.r('#4f8f74', 27, 15, 2, 5); } else { p.r('#4f8f74', 2, 20, 3, 3); p.r('#4f8f74', 25, 20, 3, 3); }
};
export const Keeper = ({ mood }: { mood: Mood }) => <span className="keeper" key={mood}><Picture id={mood} draw={drawKeeper} w={30} h={28} className="keeper-art" /></span>;

// The town behind the festival, as a dark edge at the foot of the board
const drawTown = (c: CanvasRenderingContext2D) => {
  const p = new Pencil(c, 240, 44);
  for (const [color, base, wide, seed] of [['#23173a', 26, 11, 37], ['#2a1c45', 15, 17, 53]] as const) for (let i = 0; i * wide < 240; i++) {
    const h = base - 6 + ((i * seed) % 13), x = i * wide, y = 44 - h; p.r(color, x, y, wide - 1, h); // a house, with a roof, a tent or a chimney
    if (i % 3 === 0) p.v(color, x + (wide >> 1), y - (wide >> 1), wide >> 1, 1); else if (i % 3 === 1) p.r(color, x + 2, y - 4, 3, 4); else p.r(color, x + 1, y - 2, wide - 3, 2);
    if ((i * 7) % 5 < 2) p.r('#6b4a3e', x + 3, y + 4, 2, 3);
  }
};
export const Town = () => <Picture id="town" draw={drawTown} w={240} h={44} className="town" />;
