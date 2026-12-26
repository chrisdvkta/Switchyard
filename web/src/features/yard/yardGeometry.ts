import { statuses } from "@/api/types";

/*
 * The yard seen from above, in metres. Every wagon enters on the lead track in
 * the west, passes the points and rolls east until it meets the wagon in front.
 */
export const LEAD_START = -34;
const POINTS_START = -17;
const POINTS_END = -5;
export const SIDING_END = 29;
const LANE_GAP = 4.6;
export const WAGON_LENGTH = 2.1;
const WAGON_SPACING = 2.45;

/** Wagons drawn per track. More would not fit between points and buffer stop. */
export const TRACK_CAPACITY = Math.floor(
  (SIDING_END - POINTS_END) / WAGON_SPACING,
);

/** Distance at which all tracks have merged into the lead track. */
export const MERGE_X = POINTS_START - 1;

export const laneZ = (track: number) =>
  (track - (statuses.length - 1) / 2) * LANE_GAP;

export const slotX = (slot: number) => SIDING_END - 1.6 - slot * WAGON_SPACING;

/** Position across the yard, and heading, of a track at distance x. */
export function trackAt(track: number, x: number) {
  const span = POINTS_END - POINTS_START;
  const t = Math.min(1, Math.max(0, (x - POINTS_START) / span));
  const z = laneZ(track);
  return {
    z: z * t * t * (3 - 2 * t),
    heading: -Math.atan((z * 6 * t * (1 - t)) / span),
  };
}
