import type { LiveNote } from '../game/judge';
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
  multiplier: number;
  boost: number; // 0 to 1, fades in and out while Smidge Power is on. Smaller if the player turned the glow down
  charge: number; // 0 to 1, how full the power meter is
  mode: SmidgeMode;
  effects: Effects;
  menu: boolean;
  shop: boolean; // the shop is open
  pose: Pose;
}

export const LANE = 1.15; // width of a lane
export const ROAD = LANE * 4;
export const laneX = (lane: number) => (lane - 1.5) * LANE;
export const REACH = { runner: 46, singer: 31 }; // how far away notes appear
