import { describe, expect, it } from 'vitest';
import { randomId } from '#game/net/random-id';

describe('randomId', () => {
  it('gives a new id of 32 hex digits each time, short enough for what a peer may send', () => {
    const a = randomId(),
      b = randomId();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(b).not.toBe(a);
  });
});
