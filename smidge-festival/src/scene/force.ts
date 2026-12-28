// How hard each style of music pushes the picture, 0 to 1. Lights, camera and sparks all use this one number,
// so a floating song looks different from one that hammers.
import type { StyleId } from '../music/song';

export const FORCE: Record<StyleId, number> = {
  piano: 0.35, disco: 0.4, futurebass: 0.45, trance: 0.45, synthwave: 0.5, dance: 0.5, retro: 0.5, tavern: 0.55, blocks: 0.55, skyline: 0.55, chiptune: 0.55,
  electronic: 0.6, edm: 0.7, rock: 0.7, eurodance: 0.7, drift: 0.75, dnb: 0.8, punk: 0.85, boss: 0.95, hardcore: 0.95, glitch: 1
};
