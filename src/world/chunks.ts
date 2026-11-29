// The world's static meshes are built in square chunks, each with bounds of its own, so the camera's and the sun's
// shadow's culling skip the ones out of view (#121): the houses and the streetscape so far. The grid starts at the
// world's origin and has no edge, so it holds whatever the world's extent is.

/**
 * A chunk's side (m). Smaller culls more and costs more draw calls. Measured for the houses (#121): down a street at
 * Torget, 150 to 250 m all drew about 190,000 triangles fewer than one village-wide mesh and 400 m 145,000 fewer, for
 * 125, 80, 45 and 15 more draw calls at 150, 200, 250 and 400 m. Looking at the whole village the calls are what grow:
 * 320, 180, 110 and 5 more, for the same triangles at every size.
 */
export const WORLD_CHUNK_M = 250;

/** The chunk a point (m) is in, as a key for a Map. */
export const chunkKeyAt = (x: number, z: number) => `${Math.floor(x / WORLD_CHUNK_M)},${Math.floor(z / WORLD_CHUNK_M)}`;

/** One list per chunk, made when first asked for; in the order the chunks were first asked for. */
export class ChunkLists<T> {
  private readonly lists = new Map<string, T[]>();

  /** the list of the chunk that (x, z) is in */
  at(x: number, z: number): T[] {
    const key = chunkKeyAt(x, z);
    let list = this.lists.get(key);
    if (!list) {
      list = [];
      this.lists.set(key, list);
    }
    return list;
  }

  /** every list that was asked for, empty ones too */
  get all(): T[][] {
    return [...this.lists.values()];
  }
}
