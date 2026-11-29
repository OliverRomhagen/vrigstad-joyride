import { describe, expect, it } from 'vitest';
import { ChunkLists, chunkKeyAt, WORLD_CHUNK_M } from '../../../src/world/chunks';

describe('chunkKeyAt', () => {
  it('counts chunks from the origin, east and south, and on past it west and north', () => {
    expect(chunkKeyAt(0, 0)).toBe('0,0');
    expect(chunkKeyAt(WORLD_CHUNK_M - 0.01, 0)).toBe('0,0');
    expect(chunkKeyAt(WORLD_CHUNK_M, 0)).toBe('1,0');
    expect(chunkKeyAt(-0.01, 0)).toBe('-1,0');
    expect(chunkKeyAt(-WORLD_CHUNK_M, 2.5 * WORLD_CHUNK_M)).toBe('-1,2');
    expect(chunkKeyAt(-WORLD_CHUNK_M - 0.01, -0.01)).toBe('-2,-1');
  });
});

describe('ChunkLists', () => {
  it('keeps one list per chunk, in the order the chunks were first asked for', () => {
    const lists = new ChunkLists<string>();
    lists.at(10, 10).push('a');
    lists.at(-10, 10).push('b');
    lists.at(WORLD_CHUNK_M - 10, 20).push('c'); // the first chunk again
    expect(lists.at(10, 10)).toBe(lists.at(50, 50));
    expect(lists.all).toEqual([['a', 'c'], ['b']]);
  });
});
