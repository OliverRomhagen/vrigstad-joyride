// Slättsjön's beach (#2602): where its parts stand, on the point of land by the mapped volleyball court, with the lake
// to its north and east. Pure: no three.js. Frames are as a landmark's (landmarkPoint): u along x turned by the angle, v
// along z. A jetty's frame has its origin at the shore end and v running out over the lake.
//
// Map data: what OSM maps (the court, the building by the road, Slättsjövägen, the meadow as a recreation ground, way
// 57934796, which the data already has as grass). Seen: measured off Lantmäteriet's orthophoto in Min karta (summer, the
// year unknown), tied to the map by the court (within 0.2 m) and the road (1.2 m median). Guessed: what the photo can't
// show, from the issue's description; the owner left these to our best guess. OSM's lake outline lies 1–3 m inside the
// real shore along the beach, where things meet the game's water, and about 6 m inside it at the diving jetty, where
// withSlattsjon moves it out.
import { LabelKind, type WorldData } from './data';
import type { Deck } from './decks';
import { BoundaryKind, type BoundaryRun } from './plot-boundaries';
import { inFrame, pointInPolygon, segmentDistance } from './polygon';
import { TreeArchetype } from './vegetation';

/** OSM's two points of Slättsjön's outline that cut off the point's north-east tip, where the diving jetty starts. */
const SHORE_CUT = [-546.8, -917.2, -552.4, -921.2];
/** The tip as the orthophoto shows it, in the outline's order: round the rock and the jetty's start, back along the north side. */
const SHORE_TIP = [
  -545.3, -913.8, -543.7, -916.7, -542, -919.2, -541.2, -920.9, -542.5, -923, -545.4, -923.4, -549.5, -925,
];

/**
 * The bathing place's name, invented from the lake's (OSM has none for it), as a label on the meadow: the street sign
 * reads it from the sand and both jetties' starts. Quiet, so the crowd doesn't fill the dead end before bathers come.
 */
export const BEACH_LABEL = { t: 'Slättsjöbadet', x: -585, z: -922, k: LabelKind.QUIET };

/** Where `go slattsjobadet` puts you: on the sand by the water, facing the lake (h as the player's heading: 0 north, clockwise). */
export const BEACH_SPOT = { x: -579.4, z: -926.5, h: 0.553 };

/**
 * The data with Slättsjön's bathing place named (BEACH_LABEL), and its shore at the diving jetty moved out to where the
 * orthophoto shows it: OSM's outline lies about 6 m inside it there. Only that stretch changes, and everything reads the
 * lake from the data, so the ground, the water, the maps and the physics follow. The shore stays as mapped if OSM's
 * points have moved: map it in OSM and drop the move then.
 */
export function withSlattsjon(data: WorldData): WorldData {
  const named = { ...data, labels: [...data.labels, BEACH_LABEL] };
  const near = (r: readonly number[], i: number, x: number, z: number) => Math.hypot(r[i] - x, r[i + 1] - z) < 0.5;
  const lake = data.w.findIndex(([r]) =>
    r.some(
      (_, i) => i % 2 === 0 && near(r, i, SHORE_CUT[0], SHORE_CUT[1]) && near(r, i + 2, SHORE_CUT[2], SHORE_CUT[3]),
    ),
  );
  if (lake < 0) return named;
  const [r, ...holes] = data.w[lake];
  const i = r.findIndex((_, k) => k % 2 === 0 && near(r, k, SHORE_CUT[0], SHORE_CUT[1]));
  const w = data.w.slice();
  w[lake] = [[...r.slice(0, i), ...SHORE_TIP, ...r.slice(i + 4)], ...holes];
  return { ...named, w };
}

/** The beach volleyball court, OSM way 99413016 (map data; the photo's sand is within 0.2 m and 4° of it): its middle, its long side's turn, and half its length and width (m). */
export const COURT = { x: -577.73, z: -896.55, angle: -0.655, halfU: 8.45, halfV: 4.42 };

/**
 * The bathing jetty, an L of pale planks on floats (seen): a narrow gangway off the wide west end of the sand, a
 * stem out north-north-east (36.5°), then an arm along the beach to the east-south-east (-u), closing off a pool in
 * front of the sand. The photo's corner is 93°, split between stem and arm here. The gangway starts 1.2 m further
 * out than in the photo, where the game's beach is low enough for the deck to float over it. The gangway first,
 * then the stem, then the arm; u across, v out, in metres.
 */
export const BATHING_JETTY = {
  x: -592.51,
  z: -937.57,
  angle: -2.504,
  planks: [
    { u0: -0.45, u1: 0.85, v0: 0, v1: 1.7 },
    { u0: -0.95, u1: 1.3, v0: 1.7, v1: 12.2 },
    { u0: -19.75, u1: 1.3, v0: 9.9, v1: 12.15 },
  ],
} satisfies Deck;

/**
 * The bathing jetty's dark mooring poles, along its outer side (the issue's; too thin for the photo): lines [u0, v0, u1,
 * v1] in its frame, a hand's breadth off the planks, round the arm's lake side and up the stem's side away from the pool.
 */
export const BATHING_JETTY_POLES = [
  [-19.6, 12.4, 1.45, 12.4],
  [1.55, 3, 1.55, 12.15],
] as const;

/**
 * The diving jetty, grey planks on low floats (seen): a gangway off the rock at the point's north-east tip, then
 * a stem straight out north-east (49.9°), with a short arm to the left seen from land (+u) near the shore and a wide
 * head at the far end that reaches out to the left, where the diving tower will stand (#2603): an F, as the photo has
 * it. The gangway starts at the rock, 5 m behind the photo's, where the game's ground (sampled every 4 m) is no lower
 * than the water. The real gangway is about 1.2 m wide; ours is as wide as the stem, 2.1 m, so a car can drive out:
 * a car's wheels stand about 1.5 m apart, and on planks with true edges (PhysicsWorldOptions.jetties) one on a 1.2 m
 * gangway has a side's wheels in the air and tips off into the lake. The gangway first, then the stem, then the arm
 * and the head; u across, v out, in metres.
 */
export const DIVING_JETTY = {
  x: -544.64,
  z: -921.32,
  angle: -2.2704,
  planks: [
    { u0: -1.05, u1: 1.05, v0: 0, v1: 8.75 },
    { u0: -1.05, u1: 1.05, v0: 8.75, v1: 42.1 },
    { u0: 1.05, u1: 5.2, v0: 12.75, v1: 15 },
    { u0: -1.05, u1: 5.7, v0: 37, v1: 42.1 },
  ],
} satisfies Deck;

/**
 * The diving jetty's steel bathing ladders and its lifebuoy on a white pole on its right edge seen from land (-u): the
 * issue's. A ladder off the head's far end (a guess), and one off the stem's left edge shortly before the head, as a
 * photo from the owner shows it (how far out is a guess); the lifebuoy halfway out (a guess). Ladders as (u, v) on an
 * edge and (du, dv) the way out over the water.
 */
export const DIVING_JETTY_LADDERS = [
  { u: 3.5, v: 42.1, du: 0, dv: 1 },
  { u: 1.05, v: 34.5, du: 1, dv: 0 },
];
export const DIVING_JETTY_LIFEBUOY = { u: -0.9, v: 22 };

/**
 * The flat rock the diving jetty starts from (a guess: the pale patch at the jetty's foot in the photo): its middle, about
 * how far it reaches (m), how far it reaches each way (`a` from +x towards +z, rad), and its top over the ground at its
 * middle `f` of the way out to its edge that way (m): low and a little uneven, rounding down to its rim.
 */
export const ROCK = {
  x: -542.4,
  z: -921.1,
  r: 1.5,
  edge: (a: number) => 1.5 * (1 + 0.2 * Math.sin(2 * a + 0.7) + 0.1 * Math.sin(3 * a + 2.1)),
  rise: (f: number, a: number) => (0.3 + 0.06 * f * Math.sin(3 * a + 1)) * (1 - f ** 4), // one height at its middle
};

/** The rock's top at (x, z) with the ground as `groundAt` has it, where it stands above that ground; else null. */
export function rockTopAt(x: number, z: number, groundAt: (x: number, z: number) => number) {
  if (Math.abs(x - ROCK.x) > 2 || Math.abs(z - ROCK.z) > 2) return null; // the edge never reaches past 1.95 m
  const dx = x - ROCK.x,
    dz = z - ROCK.z,
    a = Math.atan2(dz, dx),
    f = Math.hypot(dx, dz) / ROCK.edge(a);
  if (f >= 1) return null;
  const top = groundAt(ROCK.x, ROCK.z) + ROCK.rise(f, a);
  return top > groundAt(x, z) ? top : null;
}

/** The big oak close by the rock: the one big broad-leaved tree there in the photo, a crown about 8 m across (seen; that it is the issue's oak is a guess). */
export const OAK = { x: -553.2, z: -913.9 };

/**
 * The sand (seen), flat [x, z, …]: along the point's north shore from the birches at its wide west end, where the
 * bathing jetty starts, thinning out to nothing to the east-south-east. Its first points run along the water, the
 * rest come back along the grass; the water side meets the game's shore, which lies 1–3 m out from the photo's (6 m
 * at the west end).
 */
export const SAND = [
  -600.4, -943.8, -597.9, -941.9, -594.7, -939.2, -591.1, -937.4, -587.8, -934.9, -584.3, -932.8, -580.9, -930.6,
  -577.5, -928.3, -573.9, -926.6, -570, -925.6, -566.7, -925.1, -570.7, -923.7, -575, -923.6, -578.8, -925, -582.7,
  -926, -586.4, -927.5, -590, -929.1, -593.9, -930.3, -597.8, -931.3, -600.7, -934.7, -603.2, -936.7,
];

/**
 * The building between Slättsjövägen and the grass, OSM way 57935194 (map data; 18 × 4.7 m, a guessed 5.5 m high): the
 * red shed. The photo shows two buildings end to end under grey roofs, red walls on the meadow side, 17.4 × 6 m with
 * the eaves, 2.4 m from OSM's outline and turned 12° from it. Its middle, as OSM has it.
 */
export const SHED = { x: -617.55, z: -900.28 };

/**
 * The grey two-rail fence along Slättsjövägen, runs of flat [x, z, …] on the meadow's edge by the road. The first is
 * seen, south of the shed, up to the worn track into the meadow at the shed's south end: the way in from the car park
 * across the road. The second, north of the shed, is a guess from the issue: trees hide that edge in the photo.
 */
export const FENCE = [
  [-605.25, -867.25, -615.05, -886.25],
  [-630.5, -912, -657.5, -960],
];

/** The worn track from Slättsjövägen into the meadow at the shed's south end (seen): the fence leaves it open. */
export const WAY_IN = { x: -614.78, z: -889.67 };

/** The fence as the village's boundaries: a roundpole run drawn with two level rails, which cars push through as through the fields' fences. */
export const FENCE_RUNS: BoundaryRun[] = FENCE.map((p, i) => ({
  kind: BoundaryKind.ROUNDPOLE,
  p,
  heightM: 1,
  variant: 0,
  key: `slattsjon-fence:${i}`,
  inward: 1, // the meadow is to the right of each run's way
  twoRail: true,
}));

/** The picnic tables (seen, two in the photo): their middles. Their long sides follow the shed's frame, which draws them. */
export const PICNIC_TABLES = [
  { x: -581.8, z: -910.15 },
  { x: -590.75, z: -892 },
];

/** The litter bin (a guess: the photo can't show one): at the end of the table nearer the water, on the way to the sand. */
export const BIN = { x: -580.91, z: -908.36 };

/** The open lawn between the road, the sand and the trees along the shore (seen), flat [x, z, …]: no tree stands on it. */
const LAWN = [
  -627.3, -916.8, -619.6, -925.7, -601.7, -930.1, -584.5, -924, -564.2, -922.6, -560.7, -917.3, -562.5, -911.3, -568.7,
  -898.8, -573.3, -890.9, -579.5, -883.1, -586.5, -879.1, -593.4, -871.2, -602.8, -870.4, -609.9, -878.9, -615.4,
  -887.5, -620.1, -892.1, -624.9, -906.2,
];

/** how far past the sand, out into the water and onto the grass, nothing grows by itself (m) */
const SAND_CLEAR_M = 5;
/** ... and past the jetties' planks, the court's lines and the rock */
const CLEAR_M = 2;

/**
 * Where nothing grows by itself at the bathing place: the open lawn, the sand and the water off it, the volleyball
 * court, the jetties and the rock. The reeds and the bank's trees keep off; the hand-set trees below stand where they are set.
 */
export function keptClear(x: number, z: number) {
  if (pointInPolygon(LAWN, x, z) || pointInPolygon(SAND, x, z) || polygonDistance(SAND, x, z) < SAND_CLEAR_M)
    return true;
  const court = inFrame(COURT, x, z);
  if (Math.abs(court.u) < COURT.halfU + CLEAR_M && Math.abs(court.v) < COURT.halfV + CLEAR_M) return true;
  for (const j of [BATHING_JETTY, DIVING_JETTY]) {
    const { u, v } = inFrame(j, x, z);
    if (j.planks.some(p => u > p.u0 - CLEAR_M && u < p.u1 + CLEAR_M && v > p.v0 - CLEAR_M && v < p.v1 + CLEAR_M))
      return true;
  }
  return Math.hypot(x - ROCK.x, z - ROCK.z) < ROCK.r + CLEAR_M;
}

/** how far off the sand the lake bed eases into shallows: fully within the first distance, not at all past the second (m) */
const SHALLOWS_FULL_M = 12;
const SHALLOWS_END_M = 20;

/**
 * How far the lake bed off the sand eases into shallows, from 1 to 0 (WaterBodies' `shallows`): fully out past the
 * bathing jetty's end, and not at all at the diving jetty off the point, which keeps the lake's own shelf.
 */
export function shallows(x: number, z: number) {
  const d = pointInPolygon(SAND, x, z) ? 0 : polygonDistance(SAND, x, z);
  return Math.min(1, Math.max(0, (SHALLOWS_END_M - d) / (SHALLOWS_END_M - SHALLOWS_FULL_M)));
}

function polygonDistance(p: readonly number[], x: number, z: number) {
  let d = Infinity;
  for (let j = 0, k = p.length - 2; j < p.length; k = j, j += 2)
    d = Math.min(d, segmentDistance(x, z, p[k], p[k + 1], p[j], p[j + 1]));
  return d;
}

/**
 * The trees set by hand: the big oak by the rock (seen), and birches (the issue's; where is a guess) at the sand's wide
 * west end behind the bathing jetty, and among the trees at the shed's north end.
 */
export const PLANTED: readonly { x: number; z: number; archetype: TreeArchetype }[] = [
  { ...OAK, archetype: TreeArchetype.BROAD },
  ...[
    [-606.5, -942.5],
    [-607.5, -937.5],
    [-604.5, -933.5],
    [-624.5, -911.5],
    [-627.3, -914.7],
  ].map(([x, z]) => ({ x, z, archetype: TreeArchetype.LIGHT })),
];
