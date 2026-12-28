// The optional fifth lane: which songs use it, and where their results are kept.
import type { SongInfo } from '../music/songs';

export type Lanes = 4 | 5;
// Every song gets five lanes when the setting is on, unless the song itself says it has no notes for them
export const lanesFor = (fifthLane: boolean, song?: Pick<SongInfo, 'fourLanes'> | null): Lanes => (fifthLane && !song?.fourLanes ? 5 : 4);

// Five lanes are a different game, so their results are kept apart from the others in songBests.
// Endless with four lanes is not in there: it has always had its own place, bests
export const ENDLESS_5 = 'endless-5';
export const bestId = (songId: string | null, lanes: number) => (lanes === 5 ? `${songId ?? 'endless'}-5` : songId ?? 'endless');
// The song a result belongs to
export const songOf = (id: string) => id.replace(/-5$/, '');
