import * as THREE from 'three';
import type { BoundaryRun } from '#world/plot-boundaries';
import { arcLengths, pointAtArc } from '#world/polyline';
import { hashInts } from '#world/random';
import { col } from '#world/three-legacy';

// The models of what stands along the fields (#305): a dry stone wall and a roundpole fence (gärdsgård), built facet by
// facet into the boundaries' chunk meshes (plot-boundaries.ts). One flat colour a facet, so each reads as a stone or a
// pole, and no textures.

/** What the facets go into: a chunk's triangles under construction. */
interface Facets {
  /** the quad 0 1 2 3 (x y z each, in order round it), facing (nx, ny, nz), in linear colour c */
  quad(q: readonly number[], nx: number, ny: number, nz: number, c: THREE.Color): void;
}
type FacetsAt = (x: number, z: number) => Facets;
type GroundAt = (x: number, z: number) => number;

// ---------- the stone wall ----------
/** weathered grey stone, from dark to light; the lower course is the darker, and moss grows on some of the top (sRGB) */
const LOWER_STONES = [0x77736b, 0x6a665e, 0x837a6c, 0x77736b].map(col);
const UPPER_STONES = [0x8c877c, 0x9d988b, 0x837a6c, 0x8c877c, 0x77736b].map(col);
/** the colours of the shell seen from afar, half way to their mean: a piece of it stands for several stones, which even out */
const FAR_MEAN = col(0x7b756a);
const FAR_SIDES = [...LOWER_STONES, ...UPPER_STONES].map(c => c.clone().lerp(FAR_MEAN, 0.5));
const FAR_TOPS = UPPER_STONES.map(c => c.clone().lerp(FAR_MEAN, 0.5));
const MOSS = col(0x6f7a48);
const MOSS_SHARE = 0.15;
/** the shadow between the stones: the wall's core, which its stones stand out from */
const JOINT = col(0x5f5b54);
/** the core is laid in pieces about this long (m), straight between them */
const CORE_M = 1.5;
/** how wide the wall is at its foot and its top (m), how far the foot is sunk, and how much of the height the top stones add (m) */
const FOOT_W_M = 0.9;
const TOP_W_M = 0.55;
const WALL_SINK_M = 0.2;
const TOP_STONES_M = 0.18;
/** the two courses of stones on each side: from and to, as shares of the core's height */
const COURSES = [
  [-0.1, 0.5],
  [0.5, 1],
] as const;
/** a stone is this long, and up to this much more (m), with this much shadow round it (m) */
const STONE_MIN_M = 0.45;
const STONE_SPREAD_M = 0.6;
const JOINT_M = 0.035;
/**
 * a stone's lower corners stand out from the core by about this (m), each moved by up to this (m); it leans in to the core at
 * its top, or it would show its open back from above
 */
const STONE_OUT_M = 0.05;
const STONE_LEAN_OUT_M = 0.008;
const STONE_JITTER_M = 0.03;
/** now and then a top stone has fallen: this share of them, lying this far into the field from the wall's middle (m) */
const FALLEN_SHARE = 0.02;
const FALLEN_OUT_M = 0.95;
/** a top stone is this much smaller at its top than at its foot */
const TOP_TAPER = 0.78;

// ---------- the roundpole fence ----------
/** weathered wood: the posts darker, the rails paler, and one rail in FRESH_ONE_IN a fresh replacement (sRGB) */
const POST = col(0x6f6252);
const RAIL = col(0x8f8676);
const FRESH_RAIL = col(0xc9ad78);
const FRESH_ONE_IN = 15;
const RAIL_SHADE = 0.12;
/** a pair of posts this often (m), one each side of the rails, this far apart (m), standing this far over the fence (m) */
const PAIR_M = 1.55;
const PAIR_GAP_M = 0.2;
const POST_OVER_M = 0.2;
const POST_R_M = 0.04;
/** a post leans by up to this at its top (m) */
const LEAN_M = 0.1;
const POST_SINK_M = 0.2;
/** a rail starts on the ground this often along the fence (m) and rises to the fence's top over this length along it (m) */
const RAIL_STEP_M = 0.38;
const RAIL_ALONG_M = 2.6;
const RAIL_R_M = 0.042;
/** the two-rail fence's posts: their gap, how far they stand over the top rail, and their radius (m) */
const TWO_RAIL_POST_M = 2.4,
  TWO_RAIL_POST_OVER_M = 0.08,
  TWO_RAIL_POST_R_M = 0.06;
/** the rails' heights, as shares of the fence's height */
const TWO_RAIL_HEIGHTS = [0.45, 1];
/** the two rails' radius (m): thicker than a board fence's */
const TWO_RAIL_R_M = RAIL_R_M * 1.3;

/** scratch: a quad's corners, its colour */
const _q = new Array<number>(12);
const _c = new THREE.Color();

type P3 = [number, number, number];

/** Adds the quad a b c d facing away from the point (ox, oy, oz) inside the thing it is a side of. */
function facet(to: Facets, a: P3, b: P3, c: P3, d: P3, [ox, oy, oz]: P3, colour: THREE.Color) {
  const corners = [a, b, c, d];
  for (let k = 0; k < 12; k++) _q[k] = corners[Math.floor(k / 3)][k % 3];
  // the normal of the two diagonals, which a quad bent by the jitter still has
  const [ux, uy, uz, vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2], d[0] - b[0], d[1] - b[1], d[2] - b[2]];
  let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const length = Math.hypot(nx, ny, nz) || 1,
    out = nx * (a[0] + c[0] - 2 * ox) + ny * (a[1] + c[1] - 2 * oy) + nz * (a[2] + c[2] - 2 * oz) < 0 ? -1 : 1;
  nx *= out / length;
  ny *= out / length;
  nz *= out / length;
  to.quad(_q, nx, ny, nz, colour);
}

/** Adds a three-sided pole from a to b, r thick from its middle; its ends are left open, too small to see into. */
function pole(to: Facets, a: P3, b: P3, r: number, colour: THREE.Color) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1,
    [dx, dy, dz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length, (b[2] - a[2]) / length];
  // two directions square to it and to each other: across the ground, and the one left
  const flat = Math.hypot(dx, dz),
    [sx, sz] = flat > 1e-6 ? [-dz / flat, dx / flat] : [1, 0],
    [tx, ty, tz] = [dy * sz, dz * sx - dx * sz, -dy * sx];
  const at = (p: P3, k: number): P3 => {
    const turn = (k * 2 * Math.PI) / 3 + Math.PI / 6,
      [s, t] = [Math.cos(turn) * r, Math.sin(turn) * r];
    return [p[0] + sx * s + tx * t, p[1] + ty * t, p[2] + sz * s + tz * t];
  };
  const middle: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  for (let k = 0; k < 3; k++) facet(to, at(a, k), at(b, k), at(b, k + 1), at(a, k + 1), middle, colour);
}

/** A run's rolls (0 to 1): the i-th stone or pole's, one for each `salt`, from where the run starts. */
const rollsOf = (run: BoundaryRun) => (i: number, salt: number) =>
  hashInts(Math.round(run.p[0] * 10) + i * 31, Math.round(run.p[1] * 10) + salt * 101);

/** Where a run's line is at each distance along it, on its own side of the edge: `outM` from the line, and the way along and in. */
function alongRun(run: BoundaryRun) {
  const line: [number, number][] = [];
  for (let i = 0; i < run.p.length; i += 2) line.push([run.p[i], run.p[i + 1]]);
  const arcs = arcLengths(line),
    totalM = arcs[arcs.length - 1];
  const at = (alongM: number) => {
    const m = Math.min(totalM, Math.max(0, alongM)),
      p = pointAtArc(line, arcs, m),
      // the direction over half a metre either side, so the wall's sides meet round a bend
      [b, a] = [pointAtArc(line, arcs, Math.min(totalM, m + 0.5)), pointAtArc(line, arcs, Math.max(0, m - 0.5))],
      length = Math.hypot(b.x - a.x, b.z - a.z) || 1,
      [tx, tz] = [(b.x - a.x) / length, (b.z - a.z) / length];
    return { x: p.x, z: p.z, tx, tz, inX: -tz * run.inward, inZ: tx * run.inward };
  };
  return { totalM, at };
}

/**
 * A dry stone wall along the run: a dark core, two courses of stones on each side, stones along its top, and now and then
 * one fallen off. From afar a stone is a pixel or less, so `farAt` gets a plain shell as big as the stones make the wall.
 */
export function addFieldWall(facetsAt: FacetsAt, farAt: FacetsAt, run: BoundaryRun, groundAt: GroundAt) {
  const { totalM, at } = alongRun(run),
    n = Math.max(1, Math.round(totalM / CORE_M)),
    coreM = run.heightM - TOP_STONES_M;
  const roll = rollsOf(run);
  const sections = Array.from({ length: n + 1 }, (_, i) => {
    const o = at((totalM * i) / n),
      [x, z] = [o.x + (o.inX * FOOT_W_M) / 2, o.z + (o.inZ * FOOT_W_M) / 2];
    return { ...o, x, z, ground: groundAt(x, z) };
  });
  /** the point `outM` into the field from the wall's middle and `y` over the ground, straight between two sections, as the core is */
  const point = (alongM: number, outM: number, y: number): P3 => {
    const s = (Math.min(totalM, Math.max(0, alongM)) / totalM) * n,
      i = Math.min(n - 1, Math.floor(s)),
      t = s - i,
      [a, b] = [sections[i], sections[i + 1]];
    return [
      a.x + a.inX * outM + (b.x + b.inX * outM - a.x - a.inX * outM) * t,
      a.ground + (b.ground - a.ground) * t + y,
      a.z + a.inZ * outM + (b.z + b.inZ * outM - a.z - a.inZ * outM) * t,
    ];
  };
  const halfAt = (share: number) => (FOOT_W_M + (TOP_W_M - FOOT_W_M) * share) / 2,
    middleAt = (alongM: number) => point(alongM, 0, coreM / 2);

  for (let i = 0; i < n; i++) {
    const [a, b] = [(totalM * i) / n, (totalM * (i + 1)) / n],
      [ox, oy, oz] = middleAt((a + b) / 2),
      to = facetsAt(ox, oz);
    for (const side of [-1, 1])
      facet(
        to,
        point(a, side * halfAt(0), -WALL_SINK_M),
        point(b, side * halfAt(0), -WALL_SINK_M),
        point(b, side * halfAt(1), coreM),
        point(a, side * halfAt(1), coreM),
        [ox, oy, oz],
        JOINT,
      );
    // its top, which shows where a top stone has fallen
    facet(
      to,
      point(a, -halfAt(1), coreM),
      point(b, -halfAt(1), coreM),
      point(b, halfAt(1), coreM),
      point(a, halfAt(1), coreM),
      [ox, oy, oz],
      JOINT,
    );
    const shell = (alongM: number, side: number, share: number) =>
        point(alongM, side * (halfAt(share) + STONE_OUT_M), share ? run.heightM : -WALL_SINK_M),
      far = farAt(ox, oz);
    [-1, 1].forEach((side, k) => {
      const stone = FAR_SIDES[Math.floor(roll(i, 70 + k) * FAR_SIDES.length)];
      facet(far, shell(a, side, 0), shell(b, side, 0), shell(b, side, 1), shell(a, side, 1), [ox, oy, oz], stone);
    });
    const top = FAR_TOPS[Math.floor(roll(i, 72) * FAR_TOPS.length)];
    facet(far, shell(a, -1, 1), shell(b, -1, 1), shell(b, 1, 1), shell(a, 1, 1), [ox, oy, oz], top);
    for (const [end, m] of [
      [i === 0, a],
      [i === n - 1, b],
    ] as const)
      if (end) facet(far, shell(m, 1, 0), shell(m, 1, 1), shell(m, -1, 1), shell(m, -1, 0), [ox, oy, oz], top);
  }
  // its two ends, each one big stone
  for (const [end, inside] of [
    [0, 0.5],
    [totalM, totalM - 0.5],
  ])
    facet(
      facetsAt(point(end, 0, 0)[0], point(end, 0, 0)[2]),
      point(end, halfAt(0), -WALL_SINK_M),
      point(end, halfAt(1), coreM),
      point(end, -halfAt(1), coreM),
      point(end, -halfAt(0), -WALL_SINK_M),
      middleAt(inside),
      LOWER_STONES[0],
    );

  for (const side of [-1, 1])
    COURSES.forEach(([from, to], course) => {
      const salt = 10 * (2 * course + (side > 0 ? 1 : 0) + 1),
        stones = course ? UPPER_STONES : LOWER_STONES;
      // the first stone of the upper course is cut short, so the courses' joints don't line up
      let m = course ? -STONE_MIN_M / 2 : 0;
      // a joint fills the gap from stone to stone, and from the core to the first and last, so no stone's face stands open
      const onCore = (alongM: number) => [from, to].map(share => point(alongM, side * halfAt(share), share * coreM));
      let edge = onCore(0);
      const jointTo = (next: P3[]) => {
        const middle = middleAt(m);
        facet(facetsAt(middle[0], middle[2]), edge[0], next[0], next[1], edge[1], middle, JOINT);
      };
      for (let k = 0; m < totalM; k++) {
        const end = Math.min(totalM, m + STONE_MIN_M + roll(k, salt) * STONE_SPREAD_M),
          start = Math.max(0, m) + JOINT_M,
          corner = (alongM: number, share: number, c: number) => {
            const jitter = (roll(k, salt + c) * 2 - 1) * STONE_JITTER_M;
            return point(
              alongM,
              side * (halfAt(share) + (c % 2 ? STONE_OUT_M + jitter : STONE_LEAN_OUT_M)),
              share * coreM + (c % 2 ? JOINT_M / 2 : -JOINT_M / 2) + jitter / 2,
            );
          },
          middle = middleAt((start + end) / 2);
        if (end - JOINT_M > start) {
          const near = [corner(start, from, 1), corner(start, to, 2)],
            far = [corner(end - JOINT_M, from, 3), corner(end - JOINT_M, to, 4)];
          jointTo(near);
          facet(
            facetsAt(middle[0], middle[2]),
            near[0],
            far[0],
            far[1],
            near[1],
            middle,
            stones[Math.floor(roll(k, salt + 5) * stones.length)],
          );
          edge = far;
        }
        m = end;
      }
      jointTo(onCore(totalM));
    });

  // the top: a stone across it at a time, each its own height
  for (let m = 0, k = 0; m < totalM; k++) {
    const length = Math.min(totalM - m, STONE_MIN_M + roll(k, 60) * STONE_SPREAD_M),
      middleM = m + length / 2;
    m += length;
    const fallen = roll(k, 61) < FALLEN_SHARE,
      foot = point(middleM, fallen ? FALLEN_OUT_M : (roll(k, 62) - 0.5) * 0.08, fallen ? 0 : coreM - 0.03),
      [a, b] = [point(middleM - 0.1, 0, 0), point(middleM + 0.1, 0, 0)],
      turn = Math.atan2(b[2] - a[2], b[0] - a[0]) + (roll(k, 63) - 0.5) * (fallen ? 2 : 0.2);
    if (fallen) foot[1] = groundAt(foot[0], foot[2]) - 0.04;
    stoneBlock(
      facetsAt(foot[0], foot[2]),
      foot,
      turn,
      length / 2 - JOINT_M / 2,
      TOP_W_M / 2 + 0.03 + roll(k, 64) * 0.05,
      TOP_STONES_M * (0.6 + roll(k, 65) * 0.9),
      roll(k, 66) < MOSS_SHARE ? MOSS : null,
      UPPER_STONES[Math.floor(roll(k, 67) * UPPER_STONES.length)],
    );
  }
}

/** Adds a stone standing on `foot`, turned `turn` (radians) and tapered to its top, which can be mossy; it shows no underside. */
function stoneBlock(
  to: Facets,
  foot: P3,
  turn: number,
  halfLengthM: number,
  halfWidthM: number,
  heightM: number,
  moss: THREE.Color | null,
  colour: THREE.Color,
) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const corner = (k: number, taper: number, h: number): P3 => {
    const u = (k === 0 || k === 3 ? -halfLengthM : halfLengthM) * taper,
      v = (k < 2 ? -halfWidthM : halfWidthM) * taper;
    return [foot[0] + u * c - v * s, foot[1] + h, foot[2] + u * s + v * c];
  };
  const [bottom, top] = [0, 1].map(up => [0, 1, 2, 3].map(k => corner(k, up ? TOP_TAPER : 1, up * heightM)));
  for (let k = 0; k < 4; k++) facet(to, bottom[k], bottom[(k + 1) % 4], top[(k + 1) % 4], top[k], foot, colour);
  facet(to, top[0], top[1], top[2], top[3], foot, moss ?? colour);
}

/**
 * A roundpole fence along the run: pairs of posts, and between them slanted rails, each with its low end on the ground.
 * The posts go to `postsAt` and the rails to `railsAt`, so the rails can be left out of the shadow pass.
 */
export function addRoundpoleFence(postsAt: FacetsAt, railsAt: FacetsAt, run: BoundaryRun, groundAt: GroundAt) {
  const { totalM, at } = alongRun(run);
  const roll = rollsOf(run);
  if (run.twoRail) return addTwoRailFence(postsAt, railsAt, run, groundAt);
  // the rails' line, inside the run's by a post and the gap
  const inM = PAIR_GAP_M / 2 + POST_R_M;
  const railAt = (alongM: number, heightM: number): P3 => {
    const o = at(alongM),
      [x, z] = [o.x + o.inX * inM, o.z + o.inZ * inM];
    return [x, groundAt(x, z) + heightM, z];
  };
  const pairs = Math.max(1, Math.round(totalM / PAIR_M));
  for (let i = 0; i <= pairs; i++) {
    const o = at((totalM * i) / pairs);
    for (const side of [0, 1]) {
      const [x, z] = [o.x + o.inX * (inM + (side - 0.5) * PAIR_GAP_M), o.z + o.inZ * (inM + (side - 0.5) * PAIR_GAP_M)],
        ground = groundAt(x, z),
        lean = (salt: number) => (roll(i, salt + side) * 2 - 1) * LEAN_M;
      pole(
        postsAt(x, z),
        [x, ground - POST_SINK_M, z],
        [x + o.tx * lean(1), ground + run.heightM + POST_OVER_M + lean(3) / 2, z + o.tz * lean(1)],
        POST_R_M,
        POST,
      );
    }
  }
  // the first rails start before the run and the last end past it: both are cut at its ends, as short rails fill them
  for (let i = Math.ceil(-RAIL_ALONG_M / RAIL_STEP_M) + 1; i * RAIL_STEP_M < totalM - RAIL_STEP_M; i++) {
    const fromM = i * RAIL_STEP_M + (roll(i, 5) - 0.5) * 0.1,
      heightAt = (alongM: number) => ((alongM - fromM) / RAIL_ALONG_M) * run.heightM + RAIL_R_M,
      [a, b] = [Math.max(0, fromM), Math.min(totalM, fromM + RAIL_ALONG_M)];
    if (b - a < RAIL_STEP_M) continue;
    const low = railAt(a, heightAt(a));
    if (Math.floor(roll(i, 6) * FRESH_ONE_IN) === 0) _c.copy(FRESH_RAIL);
    else _c.copy(RAIL).multiplyScalar(1 + (roll(i, 7) * 2 - 1) * RAIL_SHADE);
    pole(railsAt(low[0], low[2]), low, railAt(b, heightAt(b)), RAIL_R_M, _c);
  }
}

/** A grey fence of single posts and two level rails along the run, as along Slättsjön's bathing place (#2602). */
function addTwoRailFence(postsAt: FacetsAt, railsAt: FacetsAt, run: BoundaryRun, groundAt: GroundAt) {
  const { totalM, at } = alongRun(run),
    posts = Math.max(1, Math.round(totalM / TWO_RAIL_POST_M)),
    point = (alongM: number, heightM: number): P3 => {
      const { x, z } = at(alongM);
      return [x, groundAt(x, z) + heightM, z];
    };
  for (let i = 0; i <= posts; i++) {
    const [x, y, z] = point((totalM * i) / posts, 0);
    pole(
      postsAt(x, z),
      [x, y - POST_SINK_M, z],
      [x, y + run.heightM + TWO_RAIL_POST_OVER_M, z],
      TWO_RAIL_POST_R_M,
      RAIL,
    );
  }
  for (let i = 0; i < posts; i++)
    for (const h of TWO_RAIL_HEIGHTS) {
      const [a, b] = [(totalM * i) / posts, (totalM * (i + 1)) / posts],
        low = point(a, h * run.heightM);
      pole(railsAt(low[0], low[2]), low, point(b, h * run.heightM), TWO_RAIL_R_M, RAIL);
    }
}
