// Torget's ground (#678): setts wall to wall, the car park laid in them, two paler walks, the yard to the west and the trees by the river, traced from
// Lantmäteriet's orthophoto (2026-12). OSM maps the square as one pedestrian area, which tools/process.py writes as roads
// along its outline, and its car park about ten metres too far south. Those roads and the ones across the square stay for
// whoever walks or drives there, but as `laid` ones: no ribbon is drawn along them. Pure: no three.js. Map metres.
import { FurnitureCode, type FurniturePoint, ParkingKind, type Road, SideState, Surface, type WorldData } from './data';

/** the OSM ways the square is made of */
const SQUARE_WAY = 48174897,
  CAR_PARK_WAY = 100345742,
  DRIVE_WAY = 1067895463, // from the street, through the car park
  LANE_WAY = 1067896706, // on from the car park, past Torggrillen, and out of the square in the west
  STREET_WAY = 107908079; // north past the square, whose ground is the pavement on that side

/** where the lane leaves the yard, on its line */
const YARD_END = [-64.5, 97];

/** Outlines, flat [x, z, ...]. */
export const TORGET_GROUND = {
  // out under the street's edge in the north and east, in under the houses in the south, along the quay in the south-west,
  // and up along the grass and trees that reach from the square to the river, all the way to the bridge
  // biome-ignore format: a point a pair
  setts: [-16.2, -2.6, -12, -2.6, 0, 2.6, 3.5, 4.2, 9.9, 13.8, 13.2, 20.7, 14.3, 27.7, 14.6, 32.6, 13.3, 66, 12.6, 77, -39, 70.7, -39.4, 62, -40, 53.5, -23.8, 41, -13.2, 42.6, -10.8, 36, -10.6, 25, -8, 14.6, -12.4, 7.2],
  // its way in is from the street, in the north-east, and ends just inside the setts' edge, as a hole in them has to
  // biome-ignore format: a point a pair
  carPark: [-7.3, 28.1, 5, 28.1, 9, 28.1, 14.1, 27.6, 14.3, 34, 9.1, 34.6, 5.2, 54.7, -11.9, 51.2],
  walks: [
    // from the crossing down to the car park
    [-15.4, -1, -12.4, -1, -8, 6.3, -3.6, 12.6, 0.6, 18.7, 6.6, 28.1, 2.9, 28.1, -2.1, 20.6, -6.2, 14.4, -10.6, 8],
    // from the car park's south end, past Torggrillen, to the lane
    // biome-ignore format: a point a pair
    [-7.5, 52.1, -2.6, 53.1, -3.4, 55.6, -6.5, 58.2, -11, 60.8, -17, 62.4, -26, 63.4, -39.3, 64.5, -39.6, 60.6, -26, 60, -18.6, 59.2, -13.5, 57.6, -10, 55.2],
  ],
  // west of the square: one asphalt yard from the quay's wall to the houses, down to where the lane goes on between them.
  // It runs in under the houses, whose own ground lies on it
  // biome-ignore format: a point a pair
  yard: [-40, 53.5, -39.4, 62, -39, 70.7, -41, 72, -42.5, 81.5, -45.3, 84, -50, 91, -55, 98, -58, 100.8, -64.5, 97, -70, 93.8, -63.5, 84.5, -61.5, 79.5, -56, 73, -50, 66, -44, 59.5],
  // x and z in turn: the row along the river, big old ones, where the photo has their crowns
  // biome-ignore format: a point a pair
  trees: [-16.8, 6, -14.6, 15.2, -15.4, 25, -17.6, 34],
} as const satisfies Record<string, readonly number[] | readonly (readonly number[])[]>;

/** The car park's stalls: a row along each side, the way through between them. None are painted in the photo: these are what makes it read as a car park. */
const STALLS = [0.6, 11.8].flatMap(near =>
  Array.from({ length: 7 }, (_, k) => {
    // along the car park's west side from its north-west corner, and in from that side (m)
    const at = (along: number, inM: number) => [-7.3 - 0.195 * along + 0.981 * inM, 28.1 + 0.981 * along + 0.195 * inM],
      a = 5.5 + 2.5 * k;
    return { i: 0, p: [...at(a, near), ...at(a, near + 5), ...at(a + 2.5, near + 5), ...at(a + 2.5, near)] };
  }),
);

/** The square's benches and bins: a pair by the trees and a pair on the quay, each with its bin, all facing the water. The ids are ours: OSM has none here. */
const SEATS: FurniturePoint[] = [
  { i: -1, k: FurnitureCode.BENCH, x: -7.8, z: 17.2, d: 284 },
  { i: -2, k: FurnitureCode.BENCH, x: -9.2, z: 22.5, d: 284 },
  { i: -3, k: FurnitureCode.BENCH, x: -29.9, z: 47, d: 322 },
  { i: -4, k: FurnitureCode.BENCH, x: -34.6, z: 50.6, d: 322 },
  { i: -5, k: FurnitureCode.WASTE_BASKET, x: -8.5, z: 19.85 },
  { i: -6, k: FurnitureCode.WASTE_BASKET, x: -32.25, z: 48.8 },
];

/** The data with Torget's ground laid, for the streetscape to draw. It goes in before the landmarks' own grounds, which lie on it. */
export function withTorgetGround(data: WorldData): WorldData {
  const { setts, carPark, walks, yard, trees } = TORGET_GROUND,
    lane = data.r.findIndex(r => r.i === LANE_WAY),
    drive = data.r.findIndex(r => r.i === DRIVE_WAY);
  if (lane < 0 || drive < 0) return data;
  const r = data.r.map((o): Road => {
    if (o.i === SQUARE_WAY) return { ...o, laid: true };
    if (o.i === STREET_WAY) return { ...o, sw: [SideState.ABSENT, o.sw?.[1] ?? SideState.UNKNOWN] };
    return o;
  });
  // the drive comes in where the way in is. The lane is laid to the yard's far end; the rest is a road as before
  const { p } = r[lane],
    out = p.findIndex((x, i) => i % 2 === 0 && x < YARD_END[0]);
  r[drive] = {
    ...r[drive],
    p: [...r[drive].p.slice(0, 2), 12, 31, 5, 32, 1.5, 37, -1, 50, ...r[drive].p.slice(-2)],
    laid: true,
  };
  r.push({ ...r[lane], p: [...YARD_END, ...p.slice(out)], j: 1 });
  r[lane] = { ...r[lane], p: [...p.slice(0, out), ...YARD_END], laid: true };
  const lots = (data.pa ?? []).map(a => (a.i === CAR_PARK_WAY ? { ...a, p: [...carPark], sf: Surface.ASPHALT } : a)),
    ground = (sf: Surface, outline: readonly number[], h: number[][] = []) => ({
      i: 0,
      p: [...outline],
      h,
      sf,
      k: ParkingKind.SURFACE,
      forecourt: true as const,
    });
  // the walks lie on the setts, which are cut to them, and the car park is a hole in them
  lots.push(ground(Surface.SETTS, setts, [[...carPark]]));
  lots.push(ground(Surface.ASPHALT, yard));
  lots.push(...walks.map(w => ground(Surface.PAVING, w)));
  return {
    ...data,
    r,
    pa: lots,
    ps: [...(data.ps ?? []), ...STALLS],
    fu: [...(data.fu ?? []), ...SEATS],
    bt: [...(data.bt ?? []), ...trees],
  };
}
