// What falls open at the sides for a combo of 50: posts come out of the ground, and between them bunting and long paper
// ribbons unroll, one after the other away from you. Two seconds later everything folds up again.
import type { Builder } from './build';
import type { PlaceId } from './place';
import { FLAGS } from './square';

export const PARTY = 2.5; // seconds from the first post until the last flag is gone
const NEAR = 2.55, WIDE = 6.6, GAP = 9, POSTS = 6; // where the two rows of posts stand, and how far apart

export function bunting(b: Builder, id: PlaceId) {
  const { post, cap, flags, lamp } = FLAGS(id), top = 4.8;
  // The nearest ones first: `own` in the shader is the time they wait
  const late = (i: number) => Math.min(0.9, i * 0.15);
  const pole = (x: number, z: number, h: number, i: number) => b.move('drop', x, 0, z, () => { b.box(x, 0, z, 0.16, h, 0.16, post); b.box(x, 0, z, 0.42, 0.24, 0.42, post); b.box(x, h, z, 0.34, 0.18, 0.34, cap); b.glow(x, h + 0.18, z, 0.24, 0.24, 0.24, lamp, 0); }, late(i));
  const string = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number, i: number) => {
    const hang = (t: number) => y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 0.6;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, y = hang(t), z = z0 + (z1 - z0) * t, turn = Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2;
      b.move('drop', x, y + 0.05, z, () => b.at(x, 0, z, () => {
        b.box(0, y, 0, Math.hypot(x1 - x0, z1 - z0) / n + 0.06, 0.07, 0.05, post); const c = flags[(k + i) % 3];
        b.box(0, y - 0.3, 0, 0.5, 0.32, 0.05, c); b.box(0, y - 0.52, 0, 0.32, 0.24, 0.05, c); b.box(0, y - 0.68, 0, 0.14, 0.18, 0.05, c); // a pennant in three steps
      }, turn), Math.min(0.9, late(i) + 0.1 + (k / n) * 0.1));
    }
  };
  for (let i = 0; i < POSTS; i++) {
    const z = -7 - i * GAP; pole(NEAR, z, top, i); pole(NEAR + WIDE, z - GAP / 2, top + 1.6, i);
    b.light(NEAR, top, z, 5.4, lamp, 0.8); b.light(NEAR + WIDE, top + 1.4, z - GAP / 2, 5.4, lamp, 0.8); // the lamps on the posts light the cloth, so it is a festive color at night too
    string(NEAR, top, z, NEAR + WIDE, top + 1.6, z - GAP / 2, 10, i); if (i < POSTS - 1) string(NEAR + WIDE, top + 1.6, z - GAP / 2, NEAR, top, z - GAP, 10, i + 1);
    for (const [s, c] of [[-1, flags[i % 3]], [1, flags[(i + 1) % 3]]] as const) b.move('drop', NEAR + s * 0.24, top, z, () => b.soft(() => { for (let k = 0; k < 6; k++) b.box(NEAR + s * (0.24 + (k % 2) * 0.05), top - 0.52 * (k + 1), z, 0.26, 0.54, 0.05, c, k % 2 ? 0.82 : 1.08); }, 0.6), late(i) + 0.05); // ribbons on both sides of the post
  }
}
