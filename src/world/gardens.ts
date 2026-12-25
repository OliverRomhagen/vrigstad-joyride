// What grows round the houses (#145): a few ornamental shrubs and flower beds on each house's own plot, beside the
// hedges plot-boundaries.ts puts on its edges. Pure: no three.js. OSM maps no gardens here, so all of it is made up:
// the house's street and how far it is from Torget give it a style, and the free ground on its plot decides what fits.
// A spot that isn't free is passed over for the item's next one, or the item is left out, never squeezed in. Every
// choice hashes the house's key, never data order or the game's rnd(), so nothing else in the world shifts.
import { STOOP_W_M } from './building-doors';
import type { BuildingIndex } from './buildings';
import { ROAD_WIDTH_M } from './data';
import { frontDoors } from './furniture/homes';
import { type FurnitureInput, PointGrid } from './furniture/placer';
import type { Plot } from './plots';
import { type Bounds, pointInPolygon, polygonBounds, segmentDistance, segmentParam, vertexCentre } from './polygon';
import { hash01 } from './random';
import { Profile } from './streetscape-rules';
import { GARDEN_ACCENTS, VegetationColour } from './vegetation-palette';

/** `?gardens=`: `off` leaves them out, for comparing. */
export const GardensSetting = { OFF: 'off' } as const;

const GardenStyle = {
  /** an older villa: beds under the windows, a flowering shrub by the stoop, a juniper at the corner */
  TRADITIONAL: 'traditional',
  /** a later house: an open lawn with low sage shrubs and an island bed */
  SUBURBAN: 'suburban',
  /** a farm: a big loose shrub or two, and now and then a painted tractor tyre */
  RURAL: 'rural',
  /** the centre: a bed by the door or nothing */
  MINIMAL: 'minimal',
} as const;
type GardenStyle = (typeof GardenStyle)[keyof typeof GardenStyle];

/** Under the front windows, a square beside the stoop, an oval on the lawn, or a tractor tyre painted white. */
export const BedKind = { WALL: 'wall', ENTRANCE: 'entrance', ISLAND: 'island', TYRE: 'tyre' } as const;
export type BedKind = (typeof BedKind)[keyof typeof BedKind];

/** A mound, a low spreading shrub, a juniper's spindle, one in bloom. */
export const GardenShrub = { ROUND: 'round', WIDE: 'wide', UPRIGHT: 'upright', FLOWERING: 'flowering' } as const;
export type GardenShrub = (typeof GardenShrub)[keyof typeof GardenShrub];

/** how far each reaches from its middle at scale 1 (m) */
const SHRUB_RADIUS_M: Record<GardenShrub, number> = {
  [GardenShrub.ROUND]: 0.5,
  [GardenShrub.WIDE]: 0.95,
  [GardenShrub.UPRIGHT]: 0.35,
  [GardenShrub.FLOWERING]: 0.65,
};
export const shrubRadiusM = (s: Pick<ShrubPlacement, 'kind' | 'scale'>) => SHRUB_RADIUS_M[s.kind] * s.scale;

export interface ShrubPlacement {
  /** stable: 'gen:garden:<house key>:<what>' */
  id: string;
  kind: GardenShrub;
  x: number;
  z: number;
  rotationY: number;
  scale: number;
  /** 0 to 1: a little lighter or darker */
  tone: number;
  /** the colour of its flowers, if it has any: an index into GARDEN_ACCENTS */
  accent: number;
}

export interface FlowerBed {
  /** stable: 'gen:garden:<house key>:<what>' */
  id: string;
  kind: BedKind;
  /** its middle */
  x: number;
  z: number;
  /** the unit vector along its length */
  tx: number;
  tz: number;
  /** along (tx, tz), and across it */
  lengthM: number;
  depthM: number;
  /** the colour of its flowers, an index into GARDEN_ACCENTS: the garden's */
  accent: number;
}

interface Circle {
  x: number;
  z: number;
  r: number;
}

export interface GardenInput extends Pick<FurnitureInput, 'data' | 'roads' | 'heightfield' | 'outbuildingDoorsAt'> {
  plots: readonly Plot[];
  /** a street's profile (StreetSides.profile) */
  profileOf(ri: number): Profile;
  /** collide is only ever given copies */
  buildings: Pick<BuildingIndex, 'collide'>;
  /** trees already standing, flat [x, z, scale, ...] */
  trees: readonly number[];
  /** wild shrubs already standing, such as the riverside's, which spread from the ground: clear out to their edge, r (m) */
  wildShrubs?: readonly Circle[];
  /** the mailboxes, bins and lamps, which plants keep clear of */
  furniture: readonly { x: number; z: number }[];
  /** the shops' outlines, whose fronts are glass: no garden */
  shops: ReadonlySet<readonly number[]>;
  /** places whose doors and ground stay clear, such as the safehouses */
  exclusions?: readonly { x: number; z: number; r: number }[];
  inWater?(x: number, z: number): boolean;
  street?: { surfaceAt(x: number, z: number): number | null };
}

export interface GardenLayout {
  shrubs: ShrubPlacement[];
  beds: FlowerBed[];
  /** gardens by style, those with something in them */
  gardens: Record<GardenStyle, number>;
}

// Artistic values, not a survey.
/** a house's chance of having no garden at all, by style */
const BARE_SHARE: Record<GardenStyle, number> = {
  [GardenStyle.TRADITIONAL]: 0.05,
  [GardenStyle.SUBURBAN]: 0.1,
  [GardenStyle.RURAL]: 0.2,
  [GardenStyle.MINIMAL]: 0.5,
};
/** the share of older villas falls with the distance from Torget, from here, by 1 per this many metres, within limits */
const OLD_SHARE_AT_TORGET = 0.8,
  OLD_SHARE_FALL_M = 1000,
  OLD_SHARE_MIN = 0.15,
  OLD_SHARE_MAX = 0.8;
/** houses in one square this big (m) lean the same way, by up to half this */
const NEIGHBOURHOOD_M = 200,
  NEIGHBOURHOOD_SPREAD = 0.5;

/** a wall bed's depth, how far off the wall it starts, and its length (m) */
const WALL_BED_DEPTH_M = 0.7,
  WALL_GAP_M = 0.1,
  WALL_BED_MIN_M = 1.6,
  WALL_BED_MAX_M = 4;
const ENTRANCE_BED_M = 0.8;
const ISLAND_LENGTH_M = 2.4,
  ISLAND_DEPTH_M = 1.6;
const TYRE_M = 1.2;
/** a farm's island is a painted tractor tyre with this chance */
const TYRE_SHARE = 0.12;

/** a plant's edge keeps this far from: a wall, the plot's line (its hedge is 0.7 m thick), a driveway's edge, the path to the door (and the ground this far straight out from the door), furniture's middle, a trunk, another plant (m) */
const WALL_CLEAR_M = 0.35,
  LINE_CLEAR_M = 0.95,
  DRIVEWAY_CLEAR_M = 0.3,
  PATH_HALF_M = 0.75,
  DOOR_CLEAR_M = 1.6,
  FURNITURE_CLEAR_M = 0.45,
  TREE_CLEAR_M = 0.8,
  PLANT_CLEAR_M = 0.25,
  ROAD_CLEAR_M = 0.8;
/** nothing grows on ground steeper than this */
const MIN_NORMAL_Y = Math.cos((18 * Math.PI) / 180);
/** a wall is tested this often along it for where a bed can stand (m) */
const WALL_STEP_M = 0.4;

/** The house's wall that its door is on: its start, the unit vectors along it and out from it, its length, and where the door is along it (m). */
interface DoorWall {
  ax: number;
  az: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  len: number;
  door: number;
}

/** The outline's edge the door stands on; the door's own wall can be half of it, cut at the roof's ridge. */
function doorWall(house: readonly number[], door: { x: number; z: number; nx: number; nz: number }): DoorWall {
  let best = Infinity;
  let wall: DoorWall = { ax: door.x, az: door.z, tx: -door.nz, tz: door.nx, nx: door.nx, nz: door.nz, len: 0, door: 0 };
  for (let i = 0, j = house.length - 2; i < house.length; j = i, i += 2) {
    const [ax, az, bx, bz] = [house[j], house[j + 1], house[i], house[i + 1]];
    const d = segmentDistance(door.x, door.z, ax, az, bx, bz);
    if (d >= best) continue;
    best = d;
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const [tx, tz] = [(bx - ax) / len, (bz - az) / len];
    wall = { ax, az, tx, tz, nx: door.nx, nz: door.nz, len, door: (door.x - ax) * tx + (door.z - az) * tz };
  }
  return wall;
}

/** The point on a line, flat [x, z, ...], nearest (x, z). */
function nearestOnLine(p: readonly number[], x: number, z: number): [number, number] {
  let best = Infinity;
  let at: [number, number] = [p[0], p[1]];
  for (let i = 2; i < p.length; i += 2) {
    const t = segmentParam(x, z, p[i - 2], p[i - 1], p[i], p[i + 1]);
    const [px, pz] = [p[i - 2] + (p[i] - p[i - 2]) * t, p[i - 1] + (p[i + 1] - p[i - 1]) * t];
    const d = Math.hypot(px - x, pz - z);
    if (d < best) {
      best = d;
      at = [px, pz];
    }
  }
  return at;
}

export function placeGardens(input: GardenInput): GardenLayout {
  const { data, roads, plots } = input;
  const doors = frontDoors(input);
  const torget = data.labels.find(l => l.t === 'Torget') ?? { x: 0, z: 0 };
  // trees and wild shrubs, each with how far from its middle a plant keeps clear, and the farthest of them
  const standing = new PointGrid<Circle>();
  for (let i = 0; i < input.trees.length; i += 3)
    standing.add({ x: input.trees[i], z: input.trees[i + 1], r: TREE_CLEAR_M });
  let standingMaxM = TREE_CLEAR_M;
  for (const s of input.wildShrubs ?? []) {
    standing.add(s);
    standingMaxM = Math.max(standingMaxM, s.r);
  }
  const furniture = new PointGrid<{ x: number; z: number }>();
  for (const f of input.furniture) furniture.add(f);
  const driveways = plots.flatMap(({ driveway: d }) => (d ? [{ ...d, box: polygonBounds(d.p) }] : []));

  const layout: GardenLayout = {
    shrubs: [],
    beds: [],
    gardens: {
      [GardenStyle.TRADITIONAL]: 0,
      [GardenStyle.SUBURBAN]: 0,
      [GardenStyle.RURAL]: 0,
      [GardenStyle.MINIMAL]: 0,
    },
  };
  const normal = { x: 0, y: 0, z: 0 };
  const probe = { x: 0, z: 0 };
  const within = (grid: PointGrid<{ x: number; z: number }>, x: number, z: number, r: number) => {
    for (const o of grid.near(x, z, r)) if (Math.hypot(o.x - x, o.z - z) < r) return true;
    return false;
  };

  for (const plot of plots) {
    const door = doors.get(plot.house);
    // no door: a shop, or a house whose front has no room for one, so no way to tell where its path runs
    if (!door || input.shops.has(plot.house)) continue;
    const roll = (what: string) => hash01(plot.key, 'garden', what);
    const { x: hx, z: hz } = vertexCentre(plot.house);
    const profile = input.profileOf(plot.ri);
    const oldShare = Math.min(
      Math.max(
        OLD_SHARE_AT_TORGET -
          Math.hypot(hx - torget.x, hz - torget.z) / OLD_SHARE_FALL_M +
          (hash01('garden', Math.floor(hx / NEIGHBOURHOOD_M), Math.floor(hz / NEIGHBOURHOOD_M)) - 0.5) *
            NEIGHBOURHOOD_SPREAD,
        OLD_SHARE_MIN,
      ),
      OLD_SHARE_MAX,
    );
    const style =
      profile === Profile.CENTRE
        ? GardenStyle.MINIMAL
        : profile === Profile.OUTSKIRTS
          ? GardenStyle.RURAL
          : roll('era') < oldShare
            ? GardenStyle.TRADITIONAL
            : GardenStyle.SUBURBAN;
    if (roll('bare') < BARE_SHARE[style]) continue;

    const wall = doorWall(plot.house, door);
    const box = polygonBounds(plot.outline);
    const drivewaysNear = driveways.filter(d => boxesMeet(d.box, box, 2));
    const o = plot.outline;
    const frontLine = o.slice(0, o.length / 2);
    // the garden gate is opposite the house's middle (plot-boundaries.ts), and the path runs from it to the door
    const [gateX, gateZ] = nearestOnLine(frontLine, hx, hz);
    const placed: { x: number; z: number; r: number }[] = [];

    /** Whether a plant of radius r can stand at (x, z), `wallM` from any wall. */
    const isFree = (x: number, z: number, r: number, wallM = r + WALL_CLEAR_M) => {
      if (!pointInPolygon(o, x, z)) return false;
      for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2)
        if (segmentDistance(x, z, o[j], o[j + 1], o[i], o[i + 1]) < r + LINE_CLEAR_M) return false;
      const fromDoor = (x - door.x) * wall.nx + (z - door.z) * wall.nz;
      const besideDoor = Math.abs((x - door.x) * wall.tx + (z - door.z) * wall.tz);
      if (fromDoor > -r && fromDoor < DOOR_CLEAR_M + r && besideDoor < STOOP_W_M / 2 + r + 0.05) return false;
      if (segmentDistance(x, z, door.x, door.z, gateX, gateZ) < r + PATH_HALF_M) return false;
      for (const p of placed) if (Math.hypot(p.x - x, p.z - z) < p.r + r + PLANT_CLEAR_M) return false;
      for (const d of drivewaysNear)
        for (let i = 2; i < d.p.length; i += 2)
          if (segmentDistance(x, z, d.p[i - 2], d.p[i - 1], d.p[i], d.p[i + 1]) < d.widthM / 2 + r + DRIVEWAY_CLEAR_M)
            return false;
      if (within(furniture, x, z, r + FURNITURE_CLEAR_M)) return false;
      for (const s of standing.near(x, z, r + standingMaxM)) if (Math.hypot(s.x - x, s.z - z) < s.r + r) return false;
      if (input.exclusions?.some(e => Math.hypot(e.x - x, e.z - z) < e.r + r)) return false;
      probe.x = x;
      probe.z = z;
      if (input.buildings.collide(probe, wallM)) return false;
      if (input.inWater?.(x, z) || (input.street && input.street.surfaceAt(x, z) !== null)) return false;
      let onRoad = false;
      roads.forEachSegmentNear(x, z, ROAD_WIDTH_M[0] / 2 + r + ROAD_CLEAR_M, (ax, az, bx, bz, ri) => {
        if (segmentDistance(x, z, ax, az, bx, bz) < ROAD_WIDTH_M[roads.lines[ri].c] / 2 + r + ROAD_CLEAR_M)
          onRoad = true;
      });
      if (onRoad) return false;
      input.heightfield.normalAt(x, z, normal);
      return normal.y >= MIN_NORMAL_Y;
    };

    const accent = Math.floor(roll('accent') * GARDEN_ACCENTS.length);
    const before = layout.shrubs.length + layout.beds.length;
    type Spot = readonly [number, number];
    /** `u` along the door's wall, `out` from it (m) */
    const at = (u: number, out: number): Spot => [
      wall.ax + wall.tx * u + wall.nx * out,
      wall.az + wall.tz * u + wall.nz * out,
    ];
    /** which side of the door is tried first */
    const first = roll('side') < 0.5 ? -1 : 1;
    const eachSide = (spot: (side: number) => Spot): Spot[] => [spot(first), spot(-first)];

    /** Plants a shrub on the first of the spots that is free. */
    const shrub = (what: string, kind: GardenShrub, spots: (r: number) => readonly Spot[], size = 1) => {
      const id = `gen:garden:${plot.key}:${what}`;
      const scale = size * (1 + hash01(id, 'scale') * 0.35);
      const r = shrubRadiusM({ kind, scale });
      const spot = spots(r).find(([x, z]) => isFree(x, z, r));
      if (!spot) return;
      placed.push({ x: spot[0], z: spot[1], r });
      layout.shrubs.push({
        id,
        kind,
        x: spot[0],
        z: spot[1],
        rotationY: hash01(id, 'turn') * Math.PI * 2,
        scale,
        tone: hash01(id, 'tone'),
        accent,
      });
    };
    const bed = (what: string, kind: BedKind, [x, z]: Spot, lengthM: number, depthM: number, flowers = accent) => {
      // as circles along it, for what comes after to keep off
      const n = Math.max(1, Math.round(lengthM / depthM));
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n - 0.5) * lengthM;
        placed.push({ x: x + wall.tx * u, z: z + wall.tz * u, r: depthM / 2 });
      }
      const id = `gen:garden:${plot.key}:${what}`;
      layout.beds.push({ id, kind, x, z, tx: wall.tx, tz: wall.tz, lengthM, depthM, accent: flowers });
    };

    /** Up to `count` beds under the front windows, the longest free stretches of the wall first. */
    const wallBeds = (count: number) => {
      const half = WALL_BED_DEPTH_M / 2;
      const runs: [number, number][] = [];
      let from = -1;
      const n = Math.floor(wall.len / WALL_STEP_M);
      for (let k = 0; k <= n + 1; k++) {
        const u = k * WALL_STEP_M;
        // its middle line, held off the walls by a little less than it stands out: off the wing of an L-shaped house, not off its own wall
        const free =
          k <= n &&
          u >= half &&
          u <= wall.len - half &&
          isFree(...at(u, WALL_GAP_M + half), half, WALL_GAP_M + half - 0.02);
        if (free && from < 0) from = u;
        if (!free && from >= 0) {
          runs.push([from - half, u - WALL_STEP_M + half]);
          from = -1;
        }
      }
      runs.sort((a, b) => b[1] - b[0] - (a[1] - a[0]) || a[0] - b[0]);
      for (const [k, [a, b]] of runs.slice(0, count).entries()) {
        const lengthM = Math.min(b - a, WALL_BED_MAX_M);
        if (lengthM >= WALL_BED_MIN_M)
          bed(`wall${k}`, BedKind.WALL, at((a + b) / 2, WALL_GAP_M + half), lengthM, WALL_BED_DEPTH_M);
      }
    };
    const entranceBed = (side: number) => {
      const spot = at(wall.door + side * (STOOP_W_M / 2 + 0.1 + ENTRANCE_BED_M / 2), WALL_GAP_M + ENTRANCE_BED_M / 2);
      if (isFree(...spot, ENTRANCE_BED_M / 2, WALL_GAP_M + ENTRANCE_BED_M / 2 - 0.02))
        bed(`entrance${side}`, BedKind.ENTRANCE, spot, ENTRANCE_BED_M, ENTRANCE_BED_M);
    };
    /** Spots on the lawn between the house and the street, from one side of the path to the other. */
    const lawn = (what: string): Spot[] =>
      [0, 1, 2, 3, 4, 5].map(k => {
        const side = k % 2 ? -first : first;
        return at(
          wall.door + side * (2.4 + hash01(plot.key, what, k) * 4),
          2.6 + hash01(plot.key, what, k, 'out') * 3.5,
        );
      });
    /** An oval on the lawn, or on a farm a painted tyre. */
    const island = (kind: typeof BedKind.ISLAND | typeof BedKind.TYRE) => {
      const [lengthM, depthM] = kind === BedKind.TYRE ? [TYRE_M, TYRE_M] : [ISLAND_LENGTH_M, ISLAND_DEPTH_M];
      const spot = lawn('island').find(([x, z]) => isFree(x, z, lengthM / 2));
      const flowers = kind === BedKind.TYRE ? GARDEN_ACCENTS.indexOf(VegetationColour.FLOWER_OCHRE) : accent;
      if (spot) bed('island', kind, spot, lengthM, depthM, flowers);
    };
    /** beside the stoop, against the wall */
    const byStoop = (r: number) =>
      eachSide(s => at(wall.door + s * (STOOP_W_M / 2 + 0.15 + r), r + WALL_CLEAR_M + 0.05));
    /** in front of the door wall's ends */
    const byCorner = (r: number) => eachSide(s => at(s < 0 ? r * 0.6 : wall.len - r * 0.6, r + WALL_CLEAR_M + 0.05));
    /** inside the plot's corners, the street's (0) or the back's (1), towards the house */
    const inCorner = (back: 0 | 1) => (r: number) => {
      const ends = back ? [o.length / 2, o.length - 2] : [0, o.length / 2 - 2];
      if (first > 0) ends.reverse();
      return ends.flatMap(i =>
        [1.5, 2.2].map((k): Spot => {
          const [dx, dz] = [hx - o[i], hz - o[i + 1]];
          const d = Math.hypot(dx, dz) || 1;
          return [o[i] + (dx / d) * k * (r + LINE_CLEAR_M), o[i + 1] + (dz / d) * k * (r + LINE_CLEAR_M)];
        }),
      );
    };

    if (style === GardenStyle.TRADITIONAL) {
      if (roll('stoop') < 0.75) shrub('stoop', GardenShrub.FLOWERING, byStoop);
      else entranceBed(first);
      if (roll('juniper') < 0.65) shrub('juniper', GardenShrub.UPRIGHT, byCorner);
      wallBeds(roll('beds') < 0.55 ? 2 : 1);
      if (roll('front') < 0.55) shrub('front', GardenShrub.FLOWERING, inCorner(0), 1.15);
      if (roll('back') < 0.5) shrub('back', GardenShrub.ROUND, inCorner(1), 1.4);
      if (roll('island') < 0.2) island(BedKind.ISLAND);
    } else if (style === GardenStyle.SUBURBAN) {
      if (roll('island') < 0.55) island(BedKind.ISLAND);
      shrub('corner', GardenShrub.WIDE, byCorner);
      if (roll('front') < 0.6) shrub('front', GardenShrub.WIDE, inCorner(0), 1.1);
      if (roll('juniper') < 0.5) shrub('juniper', GardenShrub.UPRIGHT, r => [...byCorner(r), ...byStoop(r)]);
      if (roll('lawn') < 0.4) shrub('lawn', GardenShrub.ROUND, () => lawn('lawn'));
      if (roll('beds') < 0.35) wallBeds(1);
      else if (roll('entrance') < 0.5) entranceBed(first);
    } else if (style === GardenStyle.RURAL) {
      if (roll('tyre') < TYRE_SHARE) island(BedKind.TYRE);
      shrub('corner', GardenShrub.ROUND, r => [...byCorner(r), ...inCorner(0)(r)], 1.6);
      if (roll('second') < 0.6) shrub('second', GardenShrub.ROUND, inCorner(1), 1.8);
      if (roll('bloom') < 0.35) shrub('bloom', GardenShrub.FLOWERING, inCorner(0), 1.3);
    } else {
      entranceBed(first);
      if (roll('both') < 0.35) entranceBed(-first);
    }
    if (layout.shrubs.length + layout.beds.length > before) layout.gardens[style]++;
  }
  return layout;
}

const boxesMeet = (a: Bounds, b: Bounds, byM: number) =>
  a.x0 < b.x1 + byM && a.x1 > b.x0 - byM && a.z0 < b.z1 + byM && a.z1 > b.z0 - byM;
