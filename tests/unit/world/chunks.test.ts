import { describe, expect, it } from 'vitest';
import { ChunkMap, chunkCorner, chunkKeyAt, WORLD_CHUNK_M } from '../../../src/world/chunks';

describe('chunkKeyAt', () => {
  it('counts chunks from the origin, east and south, and on past it west and north', () => {
    expect(chunkKeyAt(0, 0)).toBe('0,0');
    expect(chunkKeyAt(WORLD_CHUNK_M - 0.01, 0)).toBe('0,0');
    expect(chunkKeyAt(WORLD_CHUNK_M, 0)).toBe('1,0');
    expect(chunkKeyAt(-0.01, 0)).toBe('-1,0');
    expect(chunkKeyAt(-WORLD_CHUNK_M, 2.5 * WORLD_CHUNK_M)).toBe('-1,2');
    expect(chunkKeyAt(-WORLD_CHUNK_M - 0.01, -0.01)).toBe('-2,-1');
  });

  it('counts in chunks of another size, and puts every point in one chunk when the size is infinite', () => {
    expect(chunkKeyAt(99, -1, 100)).toBe('0,-1');
    expect(chunkKeyAt(100, 250, 100)).toBe('1,2');
    expect(chunkKeyAt(900, 900, Infinity)).toBe('0,0');
    expect(chunkKeyAt(-900, -0.01, Infinity)).toBe('0,0');
    expect(chunkKeyAt(Number.NaN, 5, Infinity)).toBe('0,0'); // whatever the point
  });
});

describe('chunkCorner', () => {
  it("gives a chunk's north-west corner from its key, and the origin for the one chunk of an infinite size", () => {
    expect(chunkCorner(chunkKeyAt(10, 10))).toEqual([0, 0]);
    expect(chunkCorner(chunkKeyAt(-0.01, 2.5 * WORLD_CHUNK_M))).toEqual([-WORLD_CHUNK_M, 2 * WORLD_CHUNK_M]);
    expect(chunkCorner(chunkKeyAt(150, -1, 100), 100)).toEqual([100, -100]);
    expect(chunkCorner(chunkKeyAt(900, -900, Infinity), Infinity)).toEqual([0, 0]);
  });
});

describe('ChunkMap', () => {
  it('keeps one value per chunk, made when first asked for, in the order the chunks were first asked for', () => {
    let made = 0;
    const lettersByChunk = new ChunkMap(() => {
      made++;
      return [] as string[];
    });
    lettersByChunk.at(10, 10).push('a');
    lettersByChunk.at(-10, 10).push('b');
    lettersByChunk.at(WORLD_CHUNK_M - 10, 20).push('c'); // the first chunk again
    expect(lettersByChunk.at(10, 10)).toBe(lettersByChunk.at(50, 50));
    expect(lettersByChunk.all).toEqual([['a', 'c'], ['b']]);
    expect(made).toBe(2);
  });
});
