import type { LiveNote } from '../game/judge';
import type { Screen } from '../game/Game';
import type { SectionKind, StyleId } from '../music/song';
import type { Effects, SmidgeMode } from '../settings';
import type { Pose } from '../smidge/types';

// One frame of the show, all worked out from the same moment of the shared clock.
export interface View {
  time: number; // seconds of music heard so far
  dt: number; // seconds since the last picture, only for fading things out
  beat: number; // beats since the section began, with decimals
  sinceStart: number; // seconds since the section began
  untilEnd: number; // seconds until the next section
  beatLen: number;
  nextBeatLen: number;
  speed: number; // how fast notes travel, in world units per second
  notes: LiveNote[];
  down: readonly boolean[];
  bins: Uint8Array; // loudness from low to high sounds
  bass: number; // 0 to 1
  energy: number; // 0 to 1
  kick: number; // 1 the moment you hear a kick drum, then fading to 0. From the song's own notes, so it is exact
  snare: number; // the same for snares and claps
  force: number; // how hard this style of music pushes, 0 to 1 (force.ts)
  multiplier: number;
  boost: number; // 0 to 1, fades in and out while Smidge Power is on. Smaller if the player turned the glow down
  charge: number; // 0 to 1, how full the power meter is
  mode: SmidgeMode;
  effects: Effects;
  menu: boolean; // a menu with Smidge beside it. The road is quiet then
  ending: boolean; // the song has been played to its last note, and the final chord rings
  screen: Screen; // which one, so each gets its own camera
  section: SectionKind | null; // the part of the song you hear: verses are quiet, choruses light up
  style: StyleId | null; // decides in which place we are. null: stay where we are
  nextStyle: StyleId | null; // Endless: the song after this one, so its place can be built in time
  shop: boolean; // the shop is open
  pose: Pose;
}

export const LANE = 1.15; // width of a lane
export const ROAD = LANE * 4; // width of the road, without the optional fifth lane
export const laneX = (lane: number, lanes = 4) => (lane - (lanes - 1) / 2) * LANE;
export const extraSide = (lanes: number) => ((lanes - 4) * LANE) / 2; // how much wider the road is on each side
export const REACH = { runner: 46, singer: 31 }; // how far away notes appear
