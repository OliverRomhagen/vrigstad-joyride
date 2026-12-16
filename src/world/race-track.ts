import type { RaceTrack } from './data';

/** Half the track's width (m): a car is on the dirt within this of the racing line (#117: a 7 m track) */
export const TRACK_HALF_W_M = 3.5;
/** The dirt sits this far above the terrain (m): above the ground, below a road's lift, so nothing shows through */
export const TRACK_LIFT_M = 0.04;
// the racing line is sampled every 2 m, so a sample reaches the track's edge when it's this close
const REACH_M = Math.hypot(TRACK_HALF_W_M, 1);
const CELL_M = 20;
const NO_SAMPLES: readonly number[] = []; // an empty cell, shared so a lookup allocates nothing

/**
 * The raceway as a surface (#117 part 2, MVP): flat dirt, `TRACK_HALF_W_M` either side of the smoothed racing line, on
 * the terrain. Berms, tables and rollers aren't built yet; the start straight is the same width all the way.
 */
export class RaceTrackIndex {
  private readonly cells = new Map<number, number[]>();
  private readonly xs: number[] = [];
  private readonly zs: number[] = [];
  // the samples' bounding box, grown by REACH_M: outside it nothing is on the track, so most lookups cost four compares
  private minX = Number.POSITIVE_INFINITY;
  private maxX = Number.NEGATIVE_INFINITY;
  private minZ = Number.POSITIVE_INFINITY;
  private maxZ = Number.NEGATIVE_INFINITY;

  constructor(
    tracks: readonly RaceTrack[],
    private readonly ground: { heightAt(x: number, z: number): number },
  ) {
    for (const t of tracks)
      for (const line of [t.loop, t.start ?? []])
        for (let k = 0; k < line.length; k += 2) {
          const x = line[k],
            z = line[k + 1],
            i = this.xs.length;
          this.xs.push(x);
          this.zs.push(z);
          this.minX = Math.min(this.minX, x - REACH_M);
          this.maxX = Math.max(this.maxX, x + REACH_M);
          this.minZ = Math.min(this.minZ, z - REACH_M);
          this.maxZ = Math.max(this.maxZ, z + REACH_M);
          const key = this.key(Math.floor(x / CELL_M), Math.floor(z / CELL_M));
          const cell = this.cells.get(key);
          if (cell) cell.push(i);
          else this.cells.set(key, [i]);
        }
  }

  private key(cx: number, cz: number) {
    return (cx + 1000) * 10000 + (cz + 1000); // a cell key, for the map of cells
  }

  /** True when (x, z) is on the dirt. */
  onTrack(x: number, z: number) {
    if (x < this.minX || x > this.maxX || z < this.minZ || z > this.maxZ) return false;
    const cx = Math.floor(x / CELL_M),
      cz = Math.floor(z / CELL_M);
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cz - 1; j <= cz + 1; j++)
        for (const p of this.cells.get(this.key(i, j)) ?? NO_SAMPLES)
          if (Math.hypot(this.xs[p] - x, this.zs[p] - z) <= REACH_M) return true;
    return false;
  }

  /** The dirt's height at (x, z) when it's on the track, else null. */
  surfaceAt(x: number, z: number) {
    return this.onTrack(x, z) ? this.ground.heightAt(x, z) + TRACK_LIFT_M : null;
  }
}
