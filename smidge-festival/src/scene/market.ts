// The little night market beside the road. Every group is designed by hand as one small scene, and passes by as a whole.
// Colors are dusty on purpose: only lanterns are warm, and only notes, pads and Smidge are bright.
import type { Block } from './blocks';

// A group: things that catch the light, things that shine, and how wide its pool of light on the ground is
export interface Group { solid: Block[]; glow: Block[]; pool: number }

const WOOD = '#4b3553', DARK = '#33243f', BEAM = '#604763', CREAM = '#b7a58f', ROSE = '#874659', MOSS = '#3f5a52', PLUM = '#54407a', STONE = '#574b6e';
const AMBER = '#ffb14d', PEACH = '#f5813f', HONEY = '#ffcf7a';

// A paper lantern hanging from height y
const lantern = (x: number, y: number, z: number, size = 0.42, color = AMBER): Group => ({
  solid: [[x, y, z, 0.05, 0.3, 0.05, DARK], [x, y - 0.1, z, size * 0.7, 0.1, size * 0.7, DARK], [x, y - size - 0.18, z, size * 0.7, 0.08, size * 0.7, DARK]],
  // Brightest in the middle, where the candle is
  glow: [[x, y - size - 0.1, z, size * 0.86, size * 0.24, size * 0.86, PEACH], [x, y - size * 0.76 - 0.1, z, size, size * 0.5, size, color], [x, y - size * 0.26 - 0.1, z, size * 0.86, size * 0.26, size * 0.86, PEACH]], pool: 0
});
// A striped roof that hangs down a little at the front
const awning = (x: number, y: number, z: number, wide: number, deep: number, one: string, two: string): Block[] => {
  const n = Math.round(wide / 0.5);
  return Array.from({ length: n }, (_, i): Block[] => {
    const at = x + (i - (n - 1) / 2) * 0.5, color = i % 2 ? one : two;
    return [[at, y, z, 0.5, 0.14, deep, color], [at, y - 0.28, z + deep / 2, 0.5, i % 2 ? 0.34 : 0.42, 0.12, color]];
  }).flat();
};
const tree = (x: number, z: number, s: number): Block[] => ([[0, 0, 0.45, 1.5, '#2c2036'], [1.2, 0, 2.3, 0.8, '#24343a'], [2, 0, 1.75, 0.8, '#2b3f42'], [2.8, 0, 1.15, 0.8, '#334b4a'], [3.6, 0, 0.55, 0.55, '#3d5a54']] as const)
  .map(([y, , w, h, color]) => [x, y * s, z, w * s, h * s, w * s, color]);
const crate = (x: number, y: number, z: number, s = 0.7): Block[] => [[x, y, z, s, s, s, WOOD], [x, y + s * 0.4, z, s * 1.06, s * 0.16, s * 1.06, BEAM]];
const mushroom = (x: number, z: number, s: number, cap: string): Block[] => [[x, 0, z, 0.36 * s, 0.95 * s, 0.36 * s, CREAM], [x, 0.85 * s, z, 1.4 * s, 0.3 * s, 1.4 * s, cap], [x, 1.15 * s, z, 1 * s, 0.24 * s, 1 * s, cap],
  [x + 0.28 * s, 1.36 * s, z + 0.2 * s, 0.24 * s, 0.07 * s, 0.24 * s, CREAM], [x - 0.4 * s, 1.1 * s, z + 0.5 * s, 0.22 * s, 0.09 * s, 0.24 * s, CREAM]];
const cabinet = (x: number, z: number, body: string, screen: string): Group => ({
  solid: [[x, 0, z, 1.2, 2.5, 1, body], [x, 0, z + 0.1, 1.3, 0.22, 1.1, DARK], [x, 1.02, z + 0.6, 1.1, 0.16, 0.45, BEAM], [x, 2.45, z + 0.1, 1.3, 0.16, 1.1, DARK], [x - 0.28, 1.18, z + 0.65, 0.1, 0.16, 0.1, ROSE], [x + 0.2, 1.18, z + 0.65, 0.22, 0.05, 0.1, CREAM]],
  glow: [[x, 1.38, z + 0.48, 0.9, 0.62, 0.06, screen], [x, 2.12, z + 0.5, 1, 0.24, 0.05, '#a8623c']], pool: 0
});
const join = (pool: number, ...parts: (Group | Block[])[]): Group => ({
  solid: parts.flatMap((p) => (Array.isArray(p) ? p : p.solid)), glow: parts.flatMap((p) => (Array.isArray(p) ? [] : p.glow)), pool
});

// All of them face forwards (+z). x is along the road, so nothing is wider than about 5
export const GROUPS = {
  // Noodles! Steam pots on the counter, two stools, and the sign everyone looks for
  noodles: join(1, awning(0, 2.75, 0.25, 4, 2.1, ROSE, CREAM),
    [[0, 0, 0.5, 3.7, 1.05, 0.7, WOOD], [0, 1.05, 0.55, 4, 0.12, 0.95, BEAM], [0, 0, -0.75, 3.8, 2.7, 0.15, DARK], [-1.85, 0, -0.6, 0.16, 2.8, 0.16, BEAM], [1.85, 0, -0.6, 0.16, 2.8, 0.16, BEAM], [-1.85, 0, 1.05, 0.12, 2.8, 0.12, BEAM], [1.85, 0, 1.05, 0.12, 2.8, 0.12, BEAM],
      [-1, 1.17, 0.45, 0.62, 0.42, 0.5, STONE], [-0.1, 1.17, 0.5, 0.42, 0.2, 0.42, CREAM], [0.6, 1.17, 0.5, 0.42, 0.2, 0.42, ROSE], [-0.8, 0, 1.7, 0.5, 0.62, 0.5, PLUM], [0.75, 0, 1.8, 0.5, 0.62, 0.5, PLUM]],
    { solid: [], glow: [[0, 1.75, -0.65, 1.5, 0.12, 0.05, '#8a4f36'], [0.9, 1.5, -0.65, 0.5, 0.7, 0.05, '#8a4f36']], pool: 0 }, lantern(-1.4, 2.5, 1.35, 0.46), lantern(1.4, 2.5, 1.35, 0.46, PEACH)),
  // Two old machines under one roof, and the crate they are fixed with
  arcade: join(0.8, awning(0, 3.1, 0.1, 3.5, 1.7, PLUM, '#7d6a9c'), cabinet(-0.8, 0, '#3f2d5c', '#c78a5e'), cabinet(0.75, -0.1, '#4a3048', '#7c93a6'),
    [[-1.65, 0, -0.6, 0.14, 3.1, 0.14, BEAM], [1.65, 0, -0.6, 0.14, 3.1, 0.14, BEAM]], crate(2.1, 0, 0.35), crate(2, 0.7, 0.3, 0.45), lantern(1.55, 2.85, 1.05, 0.36, HONEY)),
  // A quiet corner where the mushrooms grow
  garden: join(0.55, mushroom(-0.8, 0, 1.5, '#7a4560'), mushroom(0.7, 0.6, 0.95, '#8b5a4c'), mushroom(1.6, -0.3, 0.6, '#7a4560'), tree(-2.2, -1.2, 0.8),
    [[0.2, 0, 1.5, 3.4, 0.1, 0.1, BEAM], ...[-1.4, -0.4, 0.6, 1.7].map((x): Block => [x, 0, 1.5, 0.14, 0.5, 0.14, BEAM])], { solid: [[1.9, 0, 1.1, 0.12, 1.2, 0.12, BEAM], [1.7, 1.2, 1.1, 0.55, 0.08, 0.1, BEAM]], glow: [], pool: 0 }, lantern(1.5, 1.2, 1.1, 0.3, HONEY)),
  // The tree where people hang their wishes
  wishes: join(0.9, [[0, 0, 0, 0.6, 2.4, 0.6, '#38283f'], [-0.6, 1.7, 0, 0.9, 0.22, 0.25, '#38283f'], [0.75, 2, 0.1, 1.1, 0.22, 0.25, '#38283f'], [0, 2.3, 0, 3.4, 1, 2.6, '#2e3d44'], [-0.3, 3.2, 0, 2.5, 0.9, 2, '#364a4c'], [0.2, 4, 0, 1.4, 0.6, 1.2, '#415a56']],
    lantern(-1.3, 2.2, 0.9, 0.34, HONEY), lantern(-0.35, 2.2, 1.35, 0.42), lantern(0.75, 2.2, 1.2, 0.34, PEACH), lantern(1.45, 2.2, 0.5, 0.3, HONEY), [[-1.3, 0, 1.2, 1.5, 0.12, 0.45, BEAM], [-1.8, 0, 1.2, 0.12, 0.42, 0.4, WOOD], [-0.8, 0, 1.2, 0.12, 0.42, 0.4, WOOD]]),
  // The fortune teller's tent, with light behind the curtain
  tent: join(0.7, [0, 1, 2, 3, 4, 5].map((i): Block => [0, i * 0.52, 0, 3.6 - i * 0.6, 0.54, 3 - i * 0.48, i % 2 ? '#6b5290' : '#4c3a6e']),
    [[0, 3.1, 0, 0.12, 0.9, 0.12, BEAM], [0.35, 3.6, 0, 0.6, 0.36, 0.06, ROSE], [-0.62, 0, 1.52, 0.3, 1.5, 0.12, ROSE], [0.62, 0, 1.52, 0.3, 1.5, 0.12, ROSE]], { solid: [], glow: [[0, 0, 1.5, 0.95, 1.4, 0.06, '#b8683c'], [0, 0.35, 1.55, 0.34, 0.34, 0.06, HONEY]], pool: 0 }, crate(-2.2, 0, 0.8, 0.6), lantern(-1.35, 1.9, 1.5, 0.34)),
  // Win a ghost! Shelves full of them
  prizes: join(1, awning(0, 3, 0, 3.5, 1.9, MOSS, CREAM), [[0, 0, -0.7, 3.4, 3, 0.15, DARK], [-1.65, 0, 0, 0.16, 3, 1.5, WOOD], [1.65, 0, 0, 0.16, 3, 1.5, WOOD], [0, 0, 0.55, 3.4, 0.95, 0.4, WOOD], [0, 0.95, 0.55, 3.6, 0.1, 0.6, BEAM], [0, 1.6, -0.4, 3.2, 0.08, 0.5, BEAM]],
    [-1.1, -0.35, 0.4, 1.15].flatMap((x, i): Block[] => { const c = ['#9a8fb8', '#a8707e', '#b7a58f', '#6f8f86'][i]; return [[x, 1.68, -0.35, 0.46, 0.46, 0.4, c], [x - 0.1, 1.88, -0.14, 0.07, 0.1, 0.03, DARK], [x + 0.1, 1.88, -0.14, 0.07, 0.1, 0.03, DARK]]; }), lantern(0, 2.75, 0.8, 0.5)),
  // A bench under a lamp. Not everything has to be a shop
  bench: join(0.75, [[-1.2, 0, 0, 0.16, 3.2, 0.16, STONE], [-1.2, 0, 0, 0.5, 0.2, 0.5, STONE], [-1, 3.2, 0, 0.7, 0.1, 0.12, STONE], [0.5, 0.42, 0.2, 2, 0.1, 0.6, BEAM], [0.5, 0.62, -0.1, 2, 0.5, 0.1, BEAM], [-0.35, 0, 0.2, 0.12, 0.42, 0.5, STONE], [1.35, 0, 0.2, 0.12, 0.42, 0.5, STONE]],
    crate(2.2, 0, -0.2, 0.75), lantern(-0.75, 3.2, 0, 0.48, HONEY), tree(2.6, -1.8, 0.7)),
  // The dark between the lights
  pines: join(0, tree(-1.2, -0.3, 1.15), tree(1.1, 0.4, 0.8), tree(0.5, -1.9, 1.35), [[-0.2, 0, 1.3, 0.7, 0.4, 0.5, STONE], [0.3, 0, 1.5, 0.4, 0.25, 0.4, STONE]])
} satisfies Record<string, Group>;

// In which order they pass. Shops and quiet places take turns, and the two sides never show the same thing next to each other
export const LEFT = ['noodles', 'pines', 'garden', 'arcade', 'bench', 'wishes'] as const;
export const RIGHT = ['wishes', 'bench', 'prizes', 'pines', 'tent', 'garden'] as const;
