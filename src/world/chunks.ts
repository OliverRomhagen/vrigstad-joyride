// The world's static meshes are built in square chunks, each with bounds of its own, so the camera's and the sun's
// shadow's culling skip the ones out of view (#121): the houses and the streetscape so far. The grid starts at the
// world's origin and has no edge, so it holds whatever the world's extent is.

/**
 * A chunk's side (m). Smaller culls more and costs more draw calls: measured for the houses, the triangles drawn down a
 * street stop falling below 250 m, and only the calls go on growing (the numbers are in #666).
 */
export const WORLD_CHUNK_M = 250;

// how many chunks from the origin a coordinate (m) is; with an infinite side there is one chunk, whatever the coordinate
const chunkIndex = (v: number, chunkM: number) => (Number.isFinite(chunkM) ? Math.floor(v / chunkM) : 0);

/**
 * The chunk a point (m) is in, as a key for a Map. `chunkM` is the chunks' side, for a grid of another size; with an
 * infinite side, every point is in the one chunk.
 */
export const chunkKeyAt = (x: number, z: number, chunkM = WORLD_CHUNK_M) =>
  `${chunkIndex(x, chunkM)},${chunkIndex(z, chunkM)}`;

/** The north-west corner (m), as [x, z], of the chunk with this key; the origin for the one chunk of an infinite side. */
export function chunkCorner(key: string, chunkM = WORLD_CHUNK_M): [number, number] {
  const [cx, cz] = key.split(',').map(Number);
  const side = Number.isFinite(chunkM) ? chunkM : 0;
  return [cx * side, cz * side];
}

/** One value per chunk, made by `make` when first asked for; in the order the chunks were first asked for. */
export class ChunkMap<T> {
  private readonly values = new Map<string, T>();

  constructor(private readonly make: () => T) {}

  /** the value of the chunk that (x, z) is in */
  at(x: number, z: number): T {
    const key = chunkKeyAt(x, z);
    let value = this.values.get(key);
    if (value === undefined) {
      value = this.make();
      this.values.set(key, value);
    }
    return value;
  }

  /** every value that was asked for */
  get all(): T[] {
    return [...this.values.values()];
  }
}
