// Slättsjön's diving tower (#2603), on the head of the diving jetty: its levels, its ladder, what stands in the way, and
// the ladders you climb, the jetty's bathing ladders with it. Plain data in the jetty's frame (DIVING_JETTY: u across,
// +u left seen from land; v out over the lake), placed in the world once. Pure: no three.js.
//
// From a photo from the owner, looking out along the stem, judged by eye with the top as 3 m: the tower stands at the
// head's far left (+u) end, its boards reaching out past it; the ladder is on its right (-u), nearly upright, up to the
// top; a long top platform railed along both sides, a middle board right under it, and a small low platform by the
// ladder's foot. Exact metres are guesses, marked as such.
import { DECK_RISE_M } from './decks';
import { landmarkPoint } from './landmarks';
import { DIVING_JETTY, DIVING_JETTY_LADDERS } from './slattsjon';

/** A rectangle in the jetty's frame (m) */
interface Rect {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}
/** Which of a level's edges have a railing (u0 is its back towards the shore end of the head, v0 its side towards land) */
interface Rails {
  u0: boolean;
  u1: boolean;
  v0: boolean;
  v1: boolean;
}
interface TowerLevel extends Rect {
  /** its boards' top over the water (m) */
  aboveWaterM: number;
  /** whether you can stand on it: the middle board is drawn only, a metre under the top (a 1.83 m player's head would be through it) */
  standable: boolean;
  rails: Rails;
  /** how far its v0 and v1 railings run along u, and its u0 and u1 railings along v, where they're drawn short of its corners */
  railsU?: readonly [number, number];
  railsV?: readonly [number, number];
}

/** how high a railing stands over its level (m) */
export const RAIL_M = 1;

/**
 * The tower in the diving jetty's frame (m). The levels' heights are scaled from the photo; where each stands and its
 * size are guesses within what the photo shows. The ladder is 0.6 m wide, its foot on the head's planks, its top at the
 * top's back edge; it leans in by its run, about 77° as in the photo. The low platform is on the shore side of the
 * ladder (a guess: the photo can't show which side), 0.3 m out past the head's near edge, so you dive from it into the
 * water between the head and the arm.
 */
export const DIVING_TOWER = {
  levels: [
    {
      aboveWaterM: 3,
      u0: 4.2,
      u1: 6.7, // 1 m past the head's end (a guess: the photo shows a short overhang, and 1 m keeps an entry clear of the planks)
      v0: 37.7,
      v1: 39.5,
      standable: true,
      rails: { u0: true, u1: false, v0: true, v1: true }, // open at the diving end; the ladder comes up through its back
      railsU: [4.2, 6.2], // the sides' rails end half a metre short of the diving end, as in a photo from the owner
    },
    {
      aboveWaterM: 2,
      u0: 4.3,
      u1: 6.6,
      v0: 37.8,
      v1: 39.4,
      standable: false,
      rails: { u0: false, u1: false, v0: false, v1: true },
    },
    {
      aboveWaterM: 1.2,
      u0: 3,
      u1: 4.2,
      v0: 36.7,
      v1: 37.9,
      standable: true,
      rails: { u0: true, u1: true, v0: false, v1: false }, // a bent rail on each side; open at its front, over the water, and at its back by the ladder
      railsV: [36.85, 37.8],
    },
  ] satisfies TowerLevel[],
  /** its foot's and its top's u, its middle's v and half its width (m); it faces +u, towards the tower */
  ladder: { footU: 3.6, topU: 4.2, v: 38.3, halfW: 0.3 },
  /** the legs' rectangle: a post at each corner, from the beams on the planks to the top (guess) */
  legs: { u0: 4.3, u1: 5.5, v0: 37.8, v1: 39.4 },
  /** the low platform's posts, on the planks (its front reaches out over the water past them) */
  lowLegs: { u0: 3.05, u1: 4.15, v0: 37.05, v1: 37.85 },
};

/** What stops people at deck level: the frame, the ladder and the space under the low platform, each for feet below a height over the water (m) */
const SOLIDS: readonly (Rect & { belowM: number })[] = [
  { u0: 4.2, u1: 5.7, v0: 37.7, v1: 39.5, belowM: 2.5 }, // the frame, to the head's end
  { u0: 3.45, u1: 4.3, v0: 37.95, v1: 38.65, belowM: 2.5 }, // the ladder
  { u0: 3, u1: 4.2, v0: 37, v1: 37.9, belowM: 0.9 }, // under the low platform, over the planks
];
/** how far out from a railed edge the railing stops you (m): more than a run's step, so no step passes it */
const RAIL_REACH_M = 0.4;
/** a railing stops feet from this far under its level (m), so a hop beside it from below meets it too */
const RAIL_UNDER_M = 0.35;
/** how far round the tower its queries look at all (m) */
const NEAR_M = 3;

/** A world point (m) */
interface At {
  x: number;
  z: number;
}

/**
 * Where you get on and off a ladder: `t` m up from its foot, the spot (x, z) you step to, and (wx, wz) the unit way
 * from the ladder to it, which you push to step off there and against to step on.
 */
export interface Landing extends At {
  t: number;
  wx: number;
  wz: number;
}

/**
 * A ladder in the world: its foot's middle (x, y, z; y where your feet are at its bottom), how high it rises and how far
 * it leans in over that (m), the way it faces (unit fx, fz: from the climber into the ladder), half its width, and its
 * landings, lowest first.
 */
export interface Ladder extends At {
  y: number;
  rise: number;
  run: number;
  fx: number;
  fz: number;
  halfW: number;
  landings: readonly Landing[];
}

/** how far from a ladder's line its foot's and top's landings are (m) */
const LANDING_M = 0.45;
/**
 * a bathing ladder (deck-mesh.ts draws them): its foot 0.15 m out from the edge on the bed, its top 0.15 m in over the
 * planks, so a climber's middle, behind its rungs, stays over the water until the top
 */
const BATHING_OUT_M = 0.15,
  BATHING_IN_M = 0.15,
  BATHING_HALF_M = 0.25;

/**
 * The tower, placed: where you can stand on it, what keeps people out of it, and its ladders. Every query but the
 * ladders' looks at its box first and returns at once outside it, as Decks does: people and cars ask after every move.
 */
export class DivingTower {
  /** the tower's ladder first, then the jetty's bathing ladders */
  readonly ladders: readonly Ladder[];
  /** the lake's level at the jetty's head (m): the levels' heights count from it */
  readonly level: number;
  private readonly cos = Math.cos(DIVING_JETTY.angle);
  private readonly sin = Math.sin(DIVING_JETTY.angle);
  private readonly x0: number;
  private readonly x1: number;
  private readonly z0: number;
  private readonly z1: number;

  /**
   * `levelAt` is the lake's level (WaterBodies.levelAt), read once at the head; `groundAt` the ground (the planks, or
   * the bed off them), read once for each ladder's foot and top.
   */
  constructor(levelAt: (x: number, z: number) => number, groundAt: (x: number, z: number) => number) {
    const head = DIVING_JETTY.planks[3],
      far = landmarkPoint(DIVING_JETTY, (head.u0 + head.u1) / 2, head.v1);
    this.level = levelAt(far.x, far.z);
    const corners = DIVING_TOWER.levels.flatMap(l => [
      landmarkPoint(DIVING_JETTY, l.u0 - RAIL_REACH_M, l.v0 - RAIL_REACH_M),
      landmarkPoint(DIVING_JETTY, l.u1 + RAIL_REACH_M, l.v1 + RAIL_REACH_M),
      landmarkPoint(DIVING_JETTY, l.u0 - RAIL_REACH_M, l.v1 + RAIL_REACH_M),
      landmarkPoint(DIVING_JETTY, l.u1 + RAIL_REACH_M, l.v0 - RAIL_REACH_M),
    ]);
    this.x0 = Math.min(...corners.map(c => c.x));
    this.x1 = Math.max(...corners.map(c => c.x));
    this.z0 = Math.min(...corners.map(c => c.z));
    this.z1 = Math.max(...corners.map(c => c.z));
    this.ladders = [this.towerLadder(), ...DIVING_JETTY_LADDERS.map(b => this.bathingLadder(b, groundAt))];
  }

  /** Within the tower's box and NEAR_M round it: where its floors and its keep-out can matter. */
  near(x: number, z: number) {
    return x > this.x0 - NEAR_M && x < this.x1 + NEAR_M && z > this.z0 - NEAR_M && z < this.z1 + NEAR_M;
  }

  /** The world height of the level you can stand on over (x, z), or -Infinity. */
  topAt(x: number, z: number) {
    const l = this.standableAt(x, z);
    return l ? this.level + l.aboveWaterM : -Infinity;
  }

  /**
   * What stops people at deck level as boxes, from the water up, in Decks.boxes' shape: fixed in Rapier's world, so
   * its cars meet the tower's legs instead of driving through them.
   */
  boxes() {
    return SOLIDS.map(k => {
      const { x, z } = landmarkPoint(DIVING_JETTY, (k.u0 + k.u1) / 2, (k.v0 + k.v1) / 2);
      return {
        x,
        y: this.level + k.belowM / 2,
        z,
        hx: (k.u1 - k.u0) / 2,
        hy: k.belowM / 2,
        hz: (k.v1 - k.v0) / 2,
        rotationY: -DIVING_JETTY.angle,
      };
    });
  }

  /**
   * Keeps `o`, just moved from (x0, z0) with its feet at `feetY` (world m), out of what stands in the way: at deck
   * level the frame, the ladder and the space under the low platform; up on a level, its railings, until the feet are
   * RAIL_M over it. It slides along the side it meets, else goes back to (x0, z0). Someone already inside, as after
   * letting go of the ladder, is let out, so nothing traps anyone. True when it was stopped.
   */
  keepOff(o: { x: number; z: number }, x0: number, z0: number, feetY: number) {
    if (o.x < this.x0 || o.x > this.x1 || o.z < this.z0 || o.z > this.z1) return false;
    const y = feetY - this.level,
      u = this.u(o.x, o.z),
      v = this.v(o.x, o.z);
    if (!this.blocks(u, v, y)) return false;
    const u0 = this.u(x0, z0),
      v0 = this.v(x0, z0);
    if (this.blocks(u0, v0, y)) return false;
    // slide along the frame's axes, which every edge of the tower follows
    if (!this.blocks(u, v0, y)) this.place(o, u, v0);
    else if (!this.blocks(u0, v, y)) this.place(o, u0, v);
    else {
      o.x = x0;
      o.z = z0;
    }
    return true;
  }

  /**
   * Whether the tower stands between a camera at (ax, ay, az) and a point on you at (bx, by, bz) (world m), so the
   * picture should see through it (#2775): the top or the low platform, or what stands under either, from the bed up to
   * its boards. The railings over them are thin enough to see you through. Returns at once away from the tower.
   */
  hides(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    if (Math.max(ax, bx) < this.x0 || Math.min(ax, bx) > this.x1) return false;
    if (Math.max(az, bz) < this.z0 || Math.min(az, bz) > this.z1) return false;
    const u = this.u(ax, az),
      v = this.v(ax, az),
      y = ay - this.level;
    const du = this.u(bx, bz) - u,
      dv = this.v(bx, bz) - v,
      dy = by - this.level - y;
    for (const l of DIVING_TOWER.levels) if (l.standable && meets(u, v, y, du, dv, dy, l, l.aboveWaterM)) return true;
    return false;
  }

  private u(x: number, z: number) {
    return (x - DIVING_JETTY.x) * this.cos + (z - DIVING_JETTY.z) * this.sin;
  }

  private v(x: number, z: number) {
    return (z - DIVING_JETTY.z) * this.cos - (x - DIVING_JETTY.x) * this.sin;
  }

  // writes (u, v) into `o` as landmarkPoint would, without making a point: it runs each step you slide along a rail
  private place(o: { x: number; z: number }, u: number, v: number) {
    o.x = DIVING_JETTY.x + u * this.cos - v * this.sin;
    o.z = DIVING_JETTY.z + u * this.sin + v * this.cos;
  }

  private standableAt(x: number, z: number) {
    if (x < this.x0 || x > this.x1 || z < this.z0 || z > this.z1) return null;
    const u = this.u(x, z),
      v = this.v(x, z);
    for (const l of DIVING_TOWER.levels) if (l.standable && inside(l, u, v)) return l;
    return null;
  }

  // whether feet `y` m over the water at (u, v) meet the frame, the ladder, under the low platform or a railing
  private blocks(u: number, v: number, y: number) {
    for (const s of SOLIDS) if (y < s.belowM && inside(s, u, v)) return true;
    for (const l of DIVING_TOWER.levels) {
      if (!l.standable || y < l.aboveWaterM - RAIL_UNDER_M || y >= l.aboveWaterM + RAIL_M) continue;
      const r = l.rails,
        // read one by one: a fallback pair would be a new array each step
        uFrom = l.railsU ? l.railsU[0] : l.u0,
        uTo = l.railsU ? l.railsU[1] : l.u1,
        vFrom = l.railsV ? l.railsV[0] : l.v0,
        vTo = l.railsV ? l.railsV[1] : l.v1,
        // a rail reaches round a corner where it meets another, and ends where it's drawn to elsewhere
        alongV =
          v >= vFrom - (vFrom === l.v0 && r.v0 ? RAIL_REACH_M : 0) &&
          v <= vTo + (vTo === l.v1 && r.v1 ? RAIL_REACH_M : 0),
        alongU =
          u >= uFrom - (uFrom === l.u0 && r.u0 ? RAIL_REACH_M : 0) &&
          u <= uTo + (uTo === l.u1 && r.u1 ? RAIL_REACH_M : 0);
      if (alongV && ((r.u0 && u < l.u0 && u >= l.u0 - RAIL_REACH_M) || (r.u1 && u > l.u1 && u <= l.u1 + RAIL_REACH_M)))
        return true;
      if (alongU && ((r.v0 && v < l.v0 && v >= l.v0 - RAIL_REACH_M) || (r.v1 && v > l.v1 && v <= l.v1 + RAIL_REACH_M)))
        return true;
    }
    return false;
  }

  private towerLadder(): Ladder {
    const { footU, topU, v, halfW } = DIVING_TOWER.ladder,
      [top, , low] = DIVING_TOWER.levels,
      foot = landmarkPoint(DIVING_JETTY, footU, v),
      y = this.level + DECK_RISE_M,
      rise = top.aboveWaterM - DECK_RISE_M,
      fx = this.cos,
      fz = this.sin;
    const lowT = low.aboveWaterM - DECK_RISE_M,
      lowU = footU + ((topU - footU) * lowT) / rise;
    const landing = (t: number, lu: number, lv: number, wu: number, wv: number): Landing => ({
      ...landmarkPoint(DIVING_JETTY, lu, lv),
      t,
      wx: wu * this.cos - wv * this.sin,
      wz: wu * this.sin + wv * this.cos,
    });
    return {
      ...foot,
      y,
      rise,
      run: topU - footU,
      fx,
      fz,
      halfW,
      landings: [
        landing(0, footU - LANDING_M, v, -1, 0),
        landing(lowT, lowU, low.v1 - 0.3, 0, -1), // onto the low platform, beside the ladder
        landing(rise, topU + LANDING_M, v, 1, 0),
      ],
    };
  }

  // a bathing ladder over the edge at (u, v), (du, dv) the way out over the water: you climb it facing the deck
  private bathingLadder(
    { u, v, du, dv }: { u: number; v: number; du: number; dv: number },
    groundAt: (x: number, z: number) => number,
  ): Ladder {
    const at = (out: number) => landmarkPoint(DIVING_JETTY, u + du * out, v + dv * out),
      foot = at(BATHING_OUT_M),
      top = at(-BATHING_IN_M),
      y = groundAt(foot.x, foot.z),
      rise = groundAt(top.x, top.z) - y,
      ox = du * this.cos - dv * this.sin,
      oz = du * this.sin + dv * this.cos;
    return {
      ...foot,
      y,
      rise,
      run: BATHING_OUT_M + BATHING_IN_M,
      fx: -ox,
      fz: -oz,
      halfW: BATHING_HALF_M,
      landings: [
        { ...at(BATHING_OUT_M + LANDING_M), t: 0, wx: ox, wz: oz },
        { ...at(-BATHING_IN_M - LANDING_M), t: rise, wx: -ox, wz: -oz },
      ],
    };
  }
}

const inside = (r: Rect, u: number, v: number) => u >= r.u0 && u <= r.u1 && v >= r.v0 && v <= r.v1;

// whether the segment from (u, v, y) to (u + du, v + dv, y + dy) meets the column over `r` from below up to `top`: it is
// cut down to each axis's span in turn, and misses once nothing of it is left
function meets(u: number, v: number, y: number, du: number, dv: number, dy: number, r: Rect, top: number) {
  let t0 = 0,
    t1 = 1;
  for (let axis = 0; axis < 3; axis++) {
    const p = axis === 0 ? u : axis === 1 ? v : y,
      d = axis === 0 ? du : axis === 1 ? dv : dy,
      lo = axis === 0 ? r.u0 : axis === 1 ? r.v0 : -Infinity,
      hi = axis === 0 ? r.u1 : axis === 1 ? r.v1 : top;
    if (d === 0) {
      if (p < lo || p > hi) return false;
      continue;
    }
    const a = (lo - p) / d,
      b = (hi - p) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return false;
  }
  return true;
}
