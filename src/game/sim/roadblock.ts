// A police roadblock (#2764): two police cars parked across the road ahead of you at three stars, nose to nose, with
// the verges left open so you can go round through a garden or a field. This file says where the two cars stand and
// whether a spot leaves a way round; police.ts decides when and where one is set. Plain data, metres and radians.
import type { RoadSpot } from './road-ahead';

/** How far each of the two cars stands from the middle of the road (m): the xc70-police is 4.9 m long, so the two span about 10 m, a main road's 9 m and a bit. */
const CAR_OFF_M = 2.6;
/** How far each car's nose is turned from straight across, towards the way you come from (rad): a V, as cars that swung in. */
const V_RAD = 0.35;
// a way round is looked for this far out from the middle of the road (m), past the widest road's half (ROAD_WIDTH_M's 9 m)
// and the cars' ends, and this far either side along it (m)
const BESIDE_M = [8.5, 11, 13.5] as const,
  ALONG_M = [-15, 0, 15] as const;

/** Where one of a roadblock's cars stands, and the way its nose points (rad, 0 north). */
export interface BlockCarPose {
  x: number;
  z: number;
  h: number;
}

/** The two cars of a roadblock at `spot`, written into `out`: one each side of the middle, both facing in. */
export function blockCarPoses(spot: Pick<RoadSpot, 'x' | 'z' | 'h'>, out: [BlockCarPose, BlockCarPose]): void {
  // along the road, the way you're going, and to its right (as wheelOver in spikes.ts)
  const fx = Math.sin(spot.h),
    fz = -Math.cos(spot.h),
    rx = Math.cos(spot.h),
    rz = Math.sin(spot.h),
    c = Math.cos(V_RAD),
    s = Math.sin(V_RAD);
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? 1 : -1,
      p = out[i],
      // in across the road, turned back towards you
      dx = -rx * side * c - fx * s,
      dz = -rz * side * c - fz * s;
    p.x = spot.x + rx * side * CAR_OFF_M;
    p.z = spot.z + rz * side * CAR_OFF_M;
    p.h = Math.atan2(dx, -dz);
  }
}

/**
 * Whether a car can go round a roadblock at `spot`: on one side of the road at least, every point a little way out from
 * it, before, beside and after the block, is open ground (`isOpen`: no house, wall, fence or water there).
 */
export function wayRound(spot: Pick<RoadSpot, 'x' | 'z' | 'h'>, isOpen: (x: number, z: number) => boolean): boolean {
  const fx = Math.sin(spot.h),
    fz = -Math.cos(spot.h),
    rx = Math.cos(spot.h),
    rz = Math.sin(spot.h);
  for (const side of [1, -1]) {
    let open = true;
    for (const out of BESIDE_M)
      for (const along of ALONG_M)
        if (open && !isOpen(spot.x + rx * side * out + fx * along, spot.z + rz * side * out + fz * along)) open = false;
    if (open) return true;
  }
  return false;
}
