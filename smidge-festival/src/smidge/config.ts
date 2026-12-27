import { BlockSmidge } from './BlockSmidge';
import { ModelSmidge } from './ModelSmidge';
import { SpriteSmidge } from './SpriteSmidge';
import type { Performer } from './types';

// ---------------------------------------------------------------------------
// WANT YOUR OWN SMIDGE? Put your file in the public/smidge folder and write its
// name here. A 3D model ends in .glb, a picture ends in .png. Example:
//
//   const MY_SMIDGE: string = 'smidge.glb';
//
// Leave it empty ('') to use the built-in block Smidge. The outfits from the shop only fit him.
// ---------------------------------------------------------------------------
const MY_SMIDGE: string = '';

// If your file can't be loaded, onFail runs and the block Smidge steps in.
export function createSmidge(onFail: () => void): Performer {
  const url = `${window.__FESTIVAL_BASE__ ?? './'}smidge/${MY_SMIDGE}`;
  if (MY_SMIDGE.endsWith('.glb')) return new ModelSmidge(url, onFail);
  if (MY_SMIDGE.endsWith('.png')) return new SpriteSmidge(url, onFail);
  return new BlockSmidge();
}
export const createSpareSmidge = (): Performer => new BlockSmidge();
