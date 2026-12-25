import { getMoonIllumination, getMoonPosition } from "suncalc";

/*
 * The real moon for the wedding's evening, seen from Colombo. suncalc reports altitude and angles in degrees, and the
 * drawing works in radians, so the lit side and tilt are converted the same way the card does.
 */
const LAT = 6.93;
const LNG = 79.86;
const RAD = Math.PI / 180;

export type Moon = {
  /** How much of the moon is lit, 0 to 1. */
  f: number;
  /** Which way the lit side faces, in radians. */
  limb: number;
  /** How the moon is tilted in the sky, in radians. */
  q: number;
  /** True when the moon only rises well after the evening starts. */
  late: boolean;
};

/**
 * The moon as it is when it first climbs above 14 degrees on the evening of `day` (after 18:30 in Colombo), or at
 * that evening's start when it never does. Half an hour per step, the same as the card.
 */
export function moonOn(day: string): Moon {
  const t0 = Date.parse(`${day}T13:00:00Z`);
  let at: Date | null = null;
  for (let k = 0; k <= 22; k++) {
    const d = new Date(t0 + k * 18e5);
    if (getMoonPosition(d, LAT, LNG).altitude > 14) {
      at = d;
      break;
    }
  }
  const d = at ?? new Date(t0);
  const illum = getMoonIllumination(d);
  return {
    f: illum.fraction,
    limb: illum.angle * RAD,
    q: getMoonPosition(d, LAT, LNG).parallacticAngle * RAD,
    late: at !== null && at.getTime() - t0 > 12.6e6,
  };
}
