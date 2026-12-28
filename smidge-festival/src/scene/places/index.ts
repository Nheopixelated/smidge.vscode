// Which song is played where. Every style has a place, so every song feels at home.
import type { StyleId } from '../../music/song';
import { castle } from './castle';
import { forest } from './forest';
import { market } from './market';
import { neon } from './neon';
import type { Place, PlaceId } from './place';
import { sky } from './sky';
import { street } from './street';
import { toys } from './toys';

export const PLACES: Record<PlaceId, Place> = { market, forest, neon, toys, castle, sky, street };
export const PLACE_OF: Record<StyleId, PlaceId> = {
  cozy: 'market', disco: 'market', dance: 'market',
  fantasy: 'forest', dreampop: 'forest',
  synthwave: 'neon', electronic: 'neon', dnb: 'neon',
  blocks: 'toys', chiptune: 'toys', retro: 'toys',
  boss: 'castle', hardcore: 'castle', glitch: 'castle',
  futurebass: 'sky', eurodance: 'sky', edm: 'sky',
  rock: 'street', punk: 'street'
};
export type { Place, PlaceId, Show } from './place';
