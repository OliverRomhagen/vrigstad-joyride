// Marked pitches (#2530): each mapped leisure=pitch (LandUse.PITCH) as an oriented rectangle from its outline, with the
// markings and anchors its sport needs — football's lines, goals and corner flags, tennis's court and net, boules's
// border. Shared by the game's render and the map so both draw the same; pure: no three.js, no DOM.
import { LandUse, PitchSport, PitchSurface, type WorldData } from './data';

/** the standard pitch the football markings are scaled from (m): the laws of the game's 105 x 68 */
const FIFA_LENGTH_M = 105,
  FIFA_WIDTH_M = 68;
/** the markings sit this far inside the mapped outline (m) */
const EDGE_INSET_M = 1;
/** the painted line width (m) at full scale, and the thinnest it gets on a small pitch */
const LINE_WIDTH_M = 0.12,
  MIN_LINE_M = 0.08;
/** football's markings at full scale (m): centre circle and penalty-arc radius, penalty area depth and half-width,
 * goal area depth and half-width, penalty spot from the goal line, goal width, height and depth */
const CENTRE_CIRCLE_R_M = 9.15,
  PENALTY_DEPTH_M = 16.5,
  PENALTY_HALF_WIDTH_M = 20.16,
  GOAL_AREA_DEPTH_M = 5.5,
  GOAL_AREA_HALF_WIDTH_M = 9.16,
  PENALTY_SPOT_M = 11,
  GOAL_WIDTH_M = 7.32,
  GOAL_HEIGHT_M = 2.44,
  GOAL_DEPTH_M = 1.8,
  GOAL_MIN_HEIGHT_M = 1.6,
  GOAL_MIN_DEPTH_M = 1;
/** a spot's dot radius at full scale (m), never smaller than this */
const SPOT_R_M = 0.25,
  SPOT_MIN_R_M = 0.12;
/** steps round a full circle and round a penalty arc */
const CIRCLE_STEPS = 32,
  ARC_STEPS = 8,
  SPOT_STEPS = 10;
/** tennis: the doubles court and its lines at full scale (m); the net's overhang past the doubles sidelines, its post
 * height, the run-off inside the outline and the fence's inset and height */
const TENNIS_LENGTH_M = 23.77,
  TENNIS_WIDTH_M = 10.97,
  TENNIS_SINGLES_M = 8.23,
  TENNIS_SERVICE_M = 6.4,
  TENNIS_LINE_M = 0.08,
  TENNIS_RUNOFF_M = 1.5,
  TENNIS_NET_OVER_M = 0.914,
  TENNIS_NET_HEIGHT_M = 1.07,
  TENNIS_FENCE_INSET_M = 0.6,
  TENNIS_FENCE_M = 3.5;
/** boules: the timber border's inset and height (m) */
const BOULE_BORDER_INSET_M = 0.5,
  BOULE_BORDER_HEIGHT_M = 0.15;

interface Vec2 {
  x: number;
  z: number;
}

/** An oriented rectangle in world metres: its middle, unit vectors along the long side and across it, and their full
 * lengths. */
interface Rect {
  centre: Vec2;
  along: Vec2;
  across: Vec2;
  length: number;
  width: number;
}

/** A painted line: a flat [x, z, ...] polyline in world metres (closed shapes repeat their first point) and its width. */
interface PitchLine {
  p: number[];
  w: number;
}

interface GoalAnchor {
  x: number;
  z: number;
  /** facing into the pitch: 0 north, π/2 east (rad) */
  h: number;
}

interface CornerAnchor {
  x: number;
  z: number;
}

interface FootballMarkings {
  lines: PitchLine[];
  /** the two goals at the ends of the long axis, facing in */
  goals: GoalAnchor[];
  /** the four corners of the playing rectangle */
  corners: CornerAnchor[];
  /** the goals' size (m) */
  goal: { width: number; height: number; depth: number };
}

interface TennisMarkings {
  lines: PitchLine[];
  /** the net across the middle; `h` faces along the long axis, `width` spans the doubles court plus the net's posts */
  net: { x: number; z: number; h: number; width: number; height: number };
  /** the fence round the court: a closed rectangle inside the outline, and its height (m) */
  fence: { p: number[]; height: number };
}

interface BoulesMarkings {
  /** the low timber border round the court: a closed rectangle inside the outline, and its height (m) */
  border: { p: number[]; height: number };
}

/** One mapped pitch, with what its sport needs drawn. */
export interface Pitch {
  /** the land area's index in data.l */
  index: number;
  sport: PitchSport;
  surface: PitchSurface;
  centre: Vec2;
  /** unit vector along the long axis of the oriented rectangle */
  along: Vec2;
  /** unit vector across it */
  across: Vec2;
  /** the oriented rectangle's full length along `along` and width along `across` (m) */
  length: number;
  width: number;
  football: FootballMarkings | null;
  tennis: TennisMarkings | null;
  boules: BoulesMarkings | null;
}

const at = (r: Pick<Rect, 'centre' | 'along' | 'across'>, u: number, v: number): Vec2 => ({
  x: r.centre.x + u * r.along.x + v * r.across.x,
  z: r.centre.z + u * r.along.z + v * r.across.z,
});

const flat = (p: readonly Vec2[]) => p.flatMap(q => [q.x, q.z]);

/** The closed rectangle `halfL` by `halfW` in the pitch's own frame, repeating its first corner. */
const rectLine = (r: Rect, halfL: number, halfW: number, w: number): PitchLine => ({
  p: flat([
    at(r, -halfL, -halfW),
    at(r, halfL, -halfW),
    at(r, halfL, halfW),
    at(r, -halfL, halfW),
    at(r, -halfL, -halfW),
  ]),
  w,
});

/** A closed circle round local (cu, cv) in the pitch's frame. */
const circleLine = (r: Rect, cu: number, cv: number, radius: number, steps: number, w: number): PitchLine => {
  const pts: Vec2[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push(at(r, cu + Math.cos(a) * radius, cv + Math.sin(a) * radius));
  }
  pts.push(pts[0]);
  return { p: flat(pts), w };
};

/** A heading facing unit direction (dx, dz): 0 north, π/2 east (rad). */
const heading = (dx: number, dz: number) => Math.atan2(dx, -dz);

/** The outline's oriented rectangle, taking its longest edge as the long axis (as process.py's gable does for roofs). */
function orientedRect(outline: readonly number[]): Rect | null {
  const count = outline.length / 2;
  if (count < 3) return null;
  // ignore a repeated closing vertex
  const n =
    outline[0] === outline[outline.length - 2] && outline[1] === outline[outline.length - 1] ? count - 1 : count;
  if (n < 3) return null;
  let best = -1;
  let ux = 0;
  let uz = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + n - 1) % n;
    const dx = outline[2 * i] - outline[2 * j];
    const dz = outline[2 * i + 1] - outline[2 * j + 1];
    const d = Math.hypot(dx, dz);
    if (d > best) {
      best = d;
      ux = dx / d;
      uz = dz / d;
    }
  }
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = outline[2 * i];
    const z = outline[2 * i + 1];
    const u = x * ux + z * uz;
    const v = z * ux - x * uz;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  let cu = (minU + maxU) / 2;
  let cv = (minV + maxV) / 2;
  let halfL = (maxU - minU) / 2;
  let halfW = (maxV - minV) / 2;
  if (halfW > halfL) {
    // the longest edge frame was across the long side: turn onto it
    const oldUx = ux;
    ux = -uz;
    uz = oldUx;
    const oldCu = cu;
    cu = cv;
    cv = -oldCu;
    [halfL, halfW] = [halfW, halfL];
  }
  const centre = { x: cu * ux - cv * uz, z: cu * uz + cv * ux };
  const along = { x: ux, z: uz };
  // orthonormal: across is along turned a quarter in the (x, z) plane; then point = centre + u along + v across
  const across = { x: -uz, z: ux };
  return { centre, along, across, length: 2 * halfL, width: 2 * halfW };
}

function footballMarkings(r: Rect): FootballMarkings | null {
  const playL = r.length - 2 * EDGE_INSET_M;
  const playW = r.width - 2 * EDGE_INSET_M;
  if (playL <= 0 || playW <= 0) return null;
  // scale the full-size markings down to fit a smaller pitch; never up past full size
  const s = Math.min(1, playL / FIFA_LENGTH_M, playW / FIFA_WIDTH_M);
  if (s <= 0) return null;
  const halfL = playL / 2;
  const halfW = playW / 2;
  const w = Math.max(MIN_LINE_M, LINE_WIDTH_M * s);
  const lines: PitchLine[] = [
    rectLine(r, halfL, halfW, w),
    { p: flat([at(r, 0, -halfW), at(r, 0, halfW)]), w },
    circleLine(r, 0, 0, CENTRE_CIRCLE_R_M * s, CIRCLE_STEPS, w),
    circleLine(r, 0, 0, Math.max(SPOT_MIN_R_M, SPOT_R_M * s), SPOT_STEPS, w),
  ];
  const arcMax = Math.acos((PENALTY_DEPTH_M - PENALTY_SPOT_M) / CENTRE_CIRCLE_R_M);
  for (const end of [-1, 1]) {
    const depth = PENALTY_DEPTH_M * s;
    const halfPen = PENALTY_HALF_WIDTH_M * s;
    lines.push({
      p: flat([
        at(r, end * halfL, -halfPen),
        at(r, end * (halfL - depth), -halfPen),
        at(r, end * (halfL - depth), halfPen),
        at(r, end * halfL, halfPen),
      ]),
      w,
    });
    const halfGoal = GOAL_AREA_HALF_WIDTH_M * s;
    const goalDepth = GOAL_AREA_DEPTH_M * s;
    lines.push({
      p: flat([
        at(r, end * halfL, -halfGoal),
        at(r, end * (halfL - goalDepth), -halfGoal),
        at(r, end * (halfL - goalDepth), halfGoal),
        at(r, end * halfL, halfGoal),
      ]),
      w,
    });
    const spotU = end * (halfL - PENALTY_SPOT_M * s);
    lines.push(circleLine(r, spotU, 0, Math.max(SPOT_MIN_R_M, SPOT_R_M * s), SPOT_STEPS, w));
    // the arc of the penalty circle outside the penalty area: the part facing the middle of the pitch
    const arcR = CENTRE_CIRCLE_R_M * s;
    const arc: Vec2[] = [];
    for (let i = 0; i <= ARC_STEPS; i++) {
      const phi = -arcMax + (2 * arcMax * i) / ARC_STEPS;
      arc.push(at(r, spotU - end * arcR * Math.cos(phi), arcR * Math.sin(phi)));
    }
    lines.push({ p: flat(arc), w });
  }
  const goals: GoalAnchor[] = [-1, 1].map(end => {
    const p = at(r, end * halfL, 0);
    return { x: p.x, z: p.z, h: heading(-end * r.along.x, -end * r.along.z) };
  });
  const corners: CornerAnchor[] = [
    at(r, -halfL, -halfW),
    at(r, halfL, -halfW),
    at(r, halfL, halfW),
    at(r, -halfL, halfW),
  ];
  return {
    lines,
    goals,
    corners,
    goal: {
      width: GOAL_WIDTH_M * s,
      height: Math.min(GOAL_HEIGHT_M, Math.max(GOAL_MIN_HEIGHT_M, GOAL_HEIGHT_M * s)),
      depth: Math.min(GOAL_DEPTH_M, Math.max(GOAL_MIN_DEPTH_M, GOAL_DEPTH_M * s)),
    },
  };
}

function tennisMarkings(r: Rect): TennisMarkings | null {
  if (r.length <= 0 || r.width <= 0) return null;
  const fit = Math.min(
    (r.length - 2 * TENNIS_RUNOFF_M) / TENNIS_LENGTH_M,
    (r.width - 2 * TENNIS_RUNOFF_M) / TENNIS_WIDTH_M,
  );
  const s = fit > 0 ? Math.min(1, fit) : 0.5 * Math.min(r.length / TENNIS_LENGTH_M, r.width / TENNIS_WIDTH_M);
  if (s <= 0) return null;
  const halfL = (TENNIS_LENGTH_M * s) / 2;
  const halfW = (TENNIS_WIDTH_M * s) / 2;
  const halfSingles = (TENNIS_SINGLES_M * s) / 2;
  const service = TENNIS_SERVICE_M * s;
  const w = Math.max(MIN_LINE_M, TENNIS_LINE_M * s);
  const lines: PitchLine[] = [
    rectLine(r, halfL, halfW, w),
    { p: flat([at(r, -halfL, -halfSingles), at(r, halfL, -halfSingles)]), w },
    { p: flat([at(r, -halfL, halfSingles), at(r, halfL, halfSingles)]), w },
    { p: flat([at(r, -service, -halfSingles), at(r, -service, halfSingles)]), w },
    { p: flat([at(r, service, -halfSingles), at(r, service, halfSingles)]), w },
    { p: flat([at(r, -service, 0), at(r, service, 0)]), w },
  ];
  const net: TennisMarkings['net'] = {
    ...r.centre,
    h: heading(r.along.x, r.along.z),
    width: TENNIS_WIDTH_M * s + 2 * TENNIS_NET_OVER_M * s,
    height: Math.max(0.8, TENNIS_NET_HEIGHT_M * Math.max(s, 0.85)),
  };
  const inset = Math.min(TENNIS_FENCE_INSET_M, 0.1 * Math.min(r.length, r.width));
  const fenceL = r.length / 2 - inset;
  const fenceW = r.width / 2 - inset;
  if (fenceL <= 0 || fenceW <= 0) return null;
  return { lines, net, fence: { p: rectLine(r, fenceL, fenceW, w).p, height: TENNIS_FENCE_M } };
}

function boulesMarkings(r: Rect): BoulesMarkings | null {
  const inset = Math.min(BOULE_BORDER_INSET_M, 0.1 * Math.min(r.length, r.width));
  const halfL = r.length / 2 - inset;
  const halfW = r.width / 2 - inset;
  if (halfL <= 0 || halfW <= 0) return null;
  return { border: { p: rectLine(r, halfL, halfW, 0).p, height: BOULE_BORDER_HEIGHT_M } };
}

/** Every mapped pitch in the world, in data.l order, with its oriented rectangle and its sport's markings. */
export function pitches(data: Pick<WorldData, 'l'>): Pitch[] {
  const out: Pitch[] = [];
  data.l.forEach((land, index) => {
    if (land.k !== LandUse.PITCH) return;
    const rect = orientedRect(land.p);
    if (!rect) return;
    const sport = land.sp ?? PitchSport.OTHER;
    out.push({
      index,
      sport,
      surface: land.sf ?? PitchSurface.OTHER,
      ...rect,
      football: sport === PitchSport.SOCCER ? footballMarkings(rect) : null,
      tennis: sport === PitchSport.TENNIS ? tennisMarkings(rect) : null,
      boules: sport === PitchSport.BOULES ? boulesMarkings(rect) : null,
    });
  });
  return out;
}
