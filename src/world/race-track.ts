import type { RaceTrack } from './data';

/** Half the track's width (m): a car is on the dirt within this of the racing line (#117: a 7 m track) */
export const TRACK_HALF_W_M = 3.5;
/** The earth either side of the dirt slopes down to the terrain over this much (m), so a jump grows out of the ground */
export const TRACK_APRON_M = 3;
/** The dirt's and the apron's colours (sRGB hex), one source for the mesh, the ground texture and the map; the apron is
 * darker than the dirt, so the edge of a jump reads */
export const TRACK_DIRT_COLOUR = '#8f6146';
export const TRACK_APRON_COLOUR = '#7a5238';
/** The dirt sits this far above the terrain (m): above the ground, below a road's lift, so nothing shows through */
export const TRACK_LIFT_M = 0.04;
// Berms: a corner tighter than this (m of radius) over at least BERM_MIN_ARC_M gets a berm on its outer half
const BERM_R_M = 18;
const BERM_MIN_ARC_M = 6;
const BERM_H_M = 1.0; // at the outer edge
const BERM_EASE_M = 8; // the berm rises over this much track at its ends
// Tables: a straight at least this long gets one, centred on it: a ramp up, a flat top, a ramp down (m, m, m, m)
const TABLE_MIN_RUN_M = 45;
const TABLE_RAMP_UP_M = 2.5; // a steep take-off, as a dirt-bike kicker is, rounded at the lip
const TABLE_TOP_M = 8;
const TABLE_RAMP_DOWN_M = 7;
export const TABLE_H_M = 1.6;
// Rollers: a straight from ROLLER_MIN_RUN_M up to a table's length gets ROLLER_N bumps, each a raised cosine ROLLER_WAVE_M wide
const ROLLER_MIN_RUN_M = 25;
const ROLLER_N = 3;
const ROLLER_H_M = 0.5;
const ROLLER_WAVE_M = 6;
// a straight is a stretch with a radius over this (m); the heading is measured over WINDOW samples either side (2 m apart)
const STRAIGHT_R_M = 200;
const WINDOW = 5;
const SAMPLE_M = 2; // process.py resamples the racing line this often (m)
// the racing line is sampled every 2 m, so a sample reaches the track's edge when it's this close
const REACH_M = Math.hypot(TRACK_HALF_W_M, 1);
// and its apron's foot. A stretch must reach its apron's foot before it drops out of a height lookup, or the height steps
// there, and "every 2 m" is up to 3.6 m at Hagabanan, so this allows samples up to 4 m apart
const APRON_REACH_M = Math.hypot(TRACK_HALF_W_M + TRACK_APRON_M, 2);
const CELL_M = 20;
const NO_SAMPLES: readonly number[] = []; // an empty cell, shared so a lookup allocates nothing

/** wraps an angle to (-π, π] */
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** wraps a distance along a loop of length `len` to (-len/2, len/2] */
const wrapDist = (d: number, len: number) => d - len * Math.round(d / len);
/** the distance forward along a loop of length `len`, in [0, len): a run's length, which can be more than half the loop */
const aheadDist = (d: number, len: number) => ((d % len) + len) % len;

/** smooth 0 → 1 over t in [0, 1] */
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * The raceway as a surface (#117 part 2): flat dirt, `TRACK_HALF_W_M` either side of the smoothed racing line, on the terrain,
 * with berms on the outside of the tight corners, tables on the long straights and rollers on the shorter ones. The start
 * straight is flat. Heights are read from the nearest samples of the racing line, so the ground and the mesh agree.
 */
export class RaceTrackIndex {
  private readonly cells = new Map<number, number[]>();
  private readonly xs: number[] = [];
  private readonly zs: number[] = [];
  private readonly nxs: number[] = []; // the normal to the line at each sample: lateral offsets are measured along it
  private readonly nzs: number[] = [];
  private readonly lifts: number[] = []; // the height of a table or roller at each sample (m)
  private readonly bermSide: number[] = []; // -1 or 1 where a berm rises on this sample's outer side, else 0
  private readonly nextAt: number[] = []; // the next and previous samples along the line: a height is interpolated between them
  private readonly prevAt: number[] = [];
  private readonly bermAmp: number[] = []; // 0 to 1: how far a berm has risen at this sample, easing in and out
  private readonly launches: boolean[] = []; // true on a table's take-off ramp: the lip a car can leave the ground from
  // the samples' bounding box, grown by APRON_REACH_M: outside it nothing is on the track, so most lookups cost four compares
  private minX = Number.POSITIVE_INFINITY;
  private maxX = Number.NEGATIVE_INFINITY;
  private minZ = Number.POSITIVE_INFINITY;
  private maxZ = Number.NEGATIVE_INFINITY;

  constructor(
    tracks: readonly RaceTrack[],
    private readonly ground: { heightAt(x: number, z: number): number },
  ) {
    for (const t of tracks) {
      this.addLine(t.loop, true);
      if (t.start) this.addLine(t.start, false);
    }
  }

  private key(cx: number, cz: number) {
    return (cx + 1000) * 10000 + (cz + 1000); // a cell key, for the map of cells
  }

  /** Adds one line's samples, and on the loop its features. */
  private addLine(flat: number[], closed: boolean) {
    const n = flat.length / 2;
    if (n < 2) return;
    const base = this.xs.length;
    const tgx: number[] = [],
      tgz: number[] = [],
      arc: number[] = [];
    for (let i = 0; i < n; i++) {
      this.xs.push(flat[2 * i]);
      this.zs.push(flat[2 * i + 1]);
      this.minX = Math.min(this.minX, flat[2 * i] - APRON_REACH_M);
      this.maxX = Math.max(this.maxX, flat[2 * i] + APRON_REACH_M);
      this.minZ = Math.min(this.minZ, flat[2 * i + 1] - APRON_REACH_M);
      this.maxZ = Math.max(this.maxZ, flat[2 * i + 1] + APRON_REACH_M);
      this.lifts.push(0);
      this.bermSide.push(0);
      this.launches.push(false);
      this.bermAmp.push(0);
      this.nextAt.push(base + (closed ? (i + 1) % n : Math.min(n - 1, i + 1)));
      this.prevAt.push(base + (closed ? (i - 1 + n) % n : Math.max(0, i - 1)));
    }
    for (let i = 0; i < n; i++) {
      const a = closed ? (i - 1 + n) % n : Math.max(0, i - 1);
      const b = closed ? (i + 1) % n : Math.min(n - 1, i + 1);
      let dx = flat[2 * b] - flat[2 * a],
        dz = flat[2 * b + 1] - flat[2 * a + 1];
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      tgx.push(dx);
      tgz.push(dz);
      this.nxs.push(-dz);
      this.nzs.push(dx);
    }
    const s = lineArc(flat, closed, arc);
    if (closed) this.addFeatures(base, n, tgx, tgz, arc, s);
    for (let i = 0; i < n; i++) {
      const x = flat[2 * i],
        z = flat[2 * i + 1];
      const k = this.key(Math.floor(x / CELL_M), Math.floor(z / CELL_M));
      const cell = this.cells.get(k);
      if (cell) cell.push(base + i);
      else this.cells.set(k, [base + i]);
    }
  }

  /** Berms on the tight corners, a table or rollers on the straights. `base` is the loop's first sample in the index. */
  private addFeatures(base: number, n: number, tgx: number[], tgz: number[], arc: number[], total: number) {
    // the heading change from each sample to the next, each wrapped on its own, so a window's sum never wraps at a hairpin
    const step: number[] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      step.push(wrapAngle(Math.atan2(tgz[j], tgx[j]) - Math.atan2(tgz[i], tgx[i])));
    }
    const kappa: number[] = []; // turn per metre: positive turns towards the normal
    for (let i = 0; i < n; i++) {
      const a = (i - WINDOW + n) % n,
        b = (i + WINDOW) % n;
      let turn = 0;
      for (let k = 0; k < 2 * WINDOW; k++) turn += step[(a + k) % n];
      const span = aheadDist(arc[b] - arc[a], total) || 1;
      kappa.push(turn / span);
    }
    // the stretches where keep holds, walked from a sample where it doesn't, so a run across the loop's start is one run
    const runs = (keep: (i: number) => boolean) => {
      const out: { start: number; count: number }[] = [];
      let gap = 0;
      while (gap < n && keep(gap)) gap++;
      if (gap === n) return [{ start: 0, count: n }];
      for (let k = 1; k < n; ) {
        let count = 0;
        while (k + count < n && keep((gap + k + count) % n)) count++;
        if (count > 0) out.push({ start: (gap + k) % n, count });
        k += count + 1;
      }
      return out;
    };
    const at = (i: number) => (base + i) as number;
    const runLength = (start: number, count: number) =>
      count === n ? total : aheadDist(arc[(start + count - 1) % n] - arc[start], total);
    const sign = (i: number) => (kappa[i] > 0 ? 1 : -1);

    for (const run of runs(i => Math.abs(kappa[i]) > 1 / BERM_R_M)) {
      if (runLength(run.start, run.count) < BERM_MIN_ARC_M) continue;
      for (let k = 0; k < run.count; k++) {
        const i = (run.start + k) % n;
        const fromStart = aheadDist(arc[i] - arc[run.start], total);
        const toEnd = aheadDist(arc[(run.start + run.count - 1) % n] - arc[i], total);
        const e = run.count === n ? 1 : Math.min(1, Math.min(fromStart, toEnd) / BERM_EASE_M); // a loop that is all bend has no ends
        this.bermSide[at(i)] = -sign(i); // the outer side: away from the turn
        this.bermAmp[at(i)] = smooth(e);
      }
    }
    for (const run of runs(i => Math.abs(kappa[i]) < 1 / STRAIGHT_R_M)) {
      const len = runLength(run.start, run.count);
      const mid = arc[run.start] + len / 2;
      if (len >= TABLE_MIN_RUN_M) {
        const span = TABLE_RAMP_UP_M + TABLE_TOP_M + TABLE_RAMP_DOWN_M;
        for (let k = 0; k < run.count; k++) {
          const i = (run.start + k) % n;
          const u = wrapDist(arc[i] - mid, total) + span / 2; // 0 at the table's start
          if (u < 0 || u > span) continue;
          const h =
            u < TABLE_RAMP_UP_M
              ? TABLE_H_M * smooth(u / TABLE_RAMP_UP_M)
              : u < TABLE_RAMP_UP_M + TABLE_TOP_M
                ? TABLE_H_M
                : TABLE_H_M * smooth((span - u) / TABLE_RAMP_DOWN_M);
          this.lifts[at(i)] += h;
          // the ramp and the first sample past the lip: a car about to leave the lip is often nearer that one
          if (u < TABLE_RAMP_UP_M + SAMPLE_M) this.launches[at(i)] = true;
        }
      } else if (len >= ROLLER_MIN_RUN_M) {
        for (let k = 0; k < run.count; k++) {
          const i = (run.start + k) % n;
          for (let r = 1; r <= ROLLER_N; r++) {
            const d = wrapDist(arc[i] - (arc[run.start] + (r * len) / (ROLLER_N + 1)), total);
            if (Math.abs(d) < ROLLER_WAVE_M / 2)
              this.lifts[at(i)] += (ROLLER_H_M * (1 + Math.cos((Math.PI * d) / (ROLLER_WAVE_M / 2)))) / 2;
          }
        }
      }
    }
  }

  /** The nearest sample of the racing line to (x, z) within `reach` (m), or null when there's none. */
  private nearest(x: number, z: number, reach = REACH_M) {
    const cx = Math.floor(x / CELL_M),
      cz = Math.floor(z / CELL_M);
    let best = -1,
      bestD = reach;
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cz - 1; j <= cz + 1; j++)
        for (const p of this.cells.get(this.key(i, j)) ?? NO_SAMPLES) {
          const d = Math.hypot(this.xs[p] - x, this.zs[p] - z);
          if (d <= bestD) {
            bestD = d;
            best = p;
          }
        }
    return best < 0 ? null : best;
  }

  /** True when (x, z) is on the dirt (not its apron), or within `marginM` of its edge. */
  onTrack(x: number, z: number, marginM = 0) {
    if (x < this.minX - marginM || x > this.maxX + marginM || z < this.minZ - marginM || z > this.maxZ + marginM)
      return false;
    return this.nearest(x, z, REACH_M + marginM) !== null;
  }

  /** How far (x, z) is out from sample `p`, along its normal (m). */
  private outFrom(p: number, x: number, z: number) {
    return (x - this.xs[p]) * this.nxs[p] + (z - this.zs[p]) * this.nzs[p];
  }

  /** A berm's rise at sample `p` under (x, z) (m), full from the dirt's edge out. */
  private bermAt(p: number, x: number, z: number) {
    const side = this.bermSide[p],
      l = this.outFrom(p, x, z);
    return side !== 0 && l * side > 0 ? BERM_H_M * this.bermAmp[p] * Math.min(1, Math.abs(l) / TRACK_HALF_W_M) : 0;
  }

  /** The squared distance from sample `p` to (x, z) (m²). */
  private dist2(p: number, x: number, z: number) {
    const dx = this.xs[p] - x,
      dz = this.zs[p] - z;
    return dx * dx + dz * dz;
  }

  /** How far along the chord from sample `p` to `q` (x, z) lies, 0 to 1: 0 beside p or behind it, and when q is p. */
  private alongChord(p: number, q: number, x: number, z: number) {
    const cx = this.xs[q] - this.xs[p],
      cz = this.zs[q] - this.zs[p];
    return Math.min(1, Math.max(0, ((x - this.xs[p]) * cx + (z - this.zs[p]) * cz) / (cx * cx + cz * cz || 1)));
  }

  /** How far (x, z) is from the point `f` along the chord from sample `p` to `q` (m). */
  private fromChord(p: number, q: number, f: number, x: number, z: number) {
    return Math.hypot(x - this.xs[p] - (this.xs[q] - this.xs[p]) * f, z - this.zs[p] - (this.zs[q] - this.zs[p]) * f);
  }

  /**
   * The rise above the dirt's base at (x, z) that the stretch of line round sample `p` makes (m): its table, roller or
   * berm, interpolated along the chords to `p`'s neighbours, sloping to 0 across the apron.
   */
  private riseFrom(p: number, x: number, z: number) {
    // the lift and the berm are interpolated along the chord to the next sample and the one to the previous, so the
    // height is continuous: a car crossing a 2 m sample would otherwise see a step and be thrown off a table. Off the
    // inside of a bend (x, z) lies along both chords, and the two are weighted by how far along each it is, so neither
    // takes over at once; past the outside it lies along neither, and p alone counts
    const next = this.nextAt[p],
      prev = this.prevAt[p];
    const fn = this.alongChord(p, next, x, z),
      fp = this.alongChord(p, prev, x, z);
    const rp = this.lifts[p] + this.bermAt(p, x, z);
    let rise = rp,
      // the distance out from the chords, not along p's normal: the same from either end of a chord, and at the apron's
      // foot before p is out of reach, even past a corner's outside, so a stretch's rise is 0 by the time it stops counting
      out = Math.hypot(x - this.xs[p], z - this.zs[p]);
    if (fn + fp > 0) {
      const rn = fn > 0 ? rp + (this.lifts[next] + this.bermAt(next, x, z) - rp) * fn : rp,
        rb = fp > 0 ? rp + (this.lifts[prev] + this.bermAt(prev, x, z) - rp) * fp : rp;
      rise = (rn * fn + rb * fp) / (fn + fp);
      out = (this.fromChord(p, next, fn, x, z) * fn + this.fromChord(p, prev, fp, x, z) * fp) / (fn + fp);
    }
    const apron = Math.min(1, Math.max(0, (out - TRACK_HALF_W_M) / TRACK_APRON_M)); // 0 on the dirt, 1 at the apron's foot
    return rise * (1 - apron);
  }

  /**
   * The dirt's height at (x, z) (m): the terrain, the dirt above it, and any table, roller or berm there. On the apron
   * either side the features slope down to the terrain, as the mesh draws them, so a car leaving a table sideways rolls
   * down the earth instead of floating beside it.
   *
   * Where two stretches of line are within reach (the start straight beside the loop, the legs of a hairpin), each
   * stretch's rise is taken from its own nearest sample, a sample nearer than both its neighbours, and the highest wins:
   * one stretch's rise falls to 0 at its apron's foot, so the height never steps when (x, z) moves from one to the other,
   * as it did when only the single nearest sample counted.
   */
  heightAt(x: number, z: number) {
    if (x < this.minX || x > this.maxX || z < this.minZ || z > this.maxZ)
      return this.ground.heightAt(x, z) + TRACK_LIFT_M;
    const base = this.ground.heightAt(x, z) + TRACK_LIFT_M;
    const cx = Math.floor(x / CELL_M),
      cz = Math.floor(z / CELL_M);
    const reach2 = APRON_REACH_M * APRON_REACH_M;
    let rise = 0;
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cz - 1; j <= cz + 1; j++)
        for (const p of this.cells.get(this.key(i, j)) ?? NO_SAMPLES) {
          const d = this.dist2(p, x, z);
          if (d > reach2 || d > this.dist2(this.nextAt[p], x, z) || d > this.dist2(this.prevAt[p], x, z)) continue;
          const r = this.riseFrom(p, x, z);
          if (r > rise) rise = r;
        }
    return base + rise;
  }

  /** True on a take-off lip, where a car can leave the ground (#117 part 3). */
  launchAt(x: number, z: number) {
    if (x < this.minX || x > this.maxX || z < this.minZ || z > this.maxZ) return false;
    const p = this.nearest(x, z);
    return p !== null && this.launches[p];
  }

  /** The height of the dirt or its apron at (x, z), or null away from the track. */
  surfaceAt(x: number, z: number) {
    if (x < this.minX || x > this.maxX || z < this.minZ || z > this.maxZ) return null;
    return this.nearest(x, z, APRON_REACH_M) === null ? null : this.heightAt(x, z);
  }
}

/**
 * A racing line's length (m), from its points as x, z pairs: a loop's closes back to its first point. With `arc`, also
 * pushes each point's distance along the line from the first. The wiki's lap length reads it too, so the two can't drift.
 */
export function lineArc(flat: readonly number[], closed: boolean, arc?: number[]): number {
  const n = flat.length / 2;
  let s = 0;
  for (let i = 0; i < n; i++) {
    arc?.push(s);
    const j = (i + 1) % n;
    if (closed || i < n - 1) s += Math.hypot(flat[2 * j] - flat[2 * i], flat[2 * j + 1] - flat[2 * i + 1]);
  }
  return s;
}

/** How far past the gate a start spot stands (m), so a bike put there is on the dirt, clear of the gate's edge */
const START_SPOT_M = 6;

/**
 * Where a rider waits to start: on the start straight, `START_SPOT_M` past the gate (or at its end, if shorter), heading
 * down it as the game's headings run (a car with heading h points at (sin h, -cos h)). Null without a start straight.
 */
export function startSpot(track: RaceTrack): { x: number; z: number; h: number } | null {
  const s = track.start;
  if (!s || s.length < 4) return null;
  let i = 1, // the samples are 1 to 2 m apart, so walk the straight to the spot rather than count samples
    run = Math.hypot(s[2] - s[0], s[3] - s[1]);
  while (run < START_SPOT_M && 2 * i + 3 < s.length) {
    run += Math.hypot(s[2 * i + 2] - s[2 * i], s[2 * i + 3] - s[2 * i + 1]);
    i++;
  }
  return { x: s[2 * i], z: s[2 * i + 1], h: Math.atan2(s[2 * i] - s[2 * i - 2], -(s[2 * i + 1] - s[2 * i - 1])) };
}
