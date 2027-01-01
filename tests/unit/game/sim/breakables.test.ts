import { describe, expect, it } from 'vitest';
import { Breakables, PANE_BACK_S, paneId } from '#game/sim/breakables';

describe('breakables', () => {
  it("names a pane by its placement's id and its number", () => {
    expect(paneId('osm:node/123', 2)).toBe('osm:node/123:2');
  });

  it('breaks a part once, until it comes back', () => {
    const b = new Breakables();
    expect(b.break('a:0', 10)).toBe(true);
    expect(b.isBroken('a:0')).toBe(true);
    expect(b.break('a:0', 20)).toBe(false); // broken already: its time stays
    expect(b.backAtById.get('a:0')).toBe(10 + PANE_BACK_S);
    expect(b.isBroken('a:1')).toBe(false);
  });

  it('puts back only the parts whose time has come, and says which', () => {
    const b = new Breakables();
    b.break('a:0', 0);
    b.break('a:1', 50);
    b.break('b:0', 0, 5);
    const out = ['left over'];
    expect(b.step(4, out)).toEqual([]);
    expect(b.step(5, out)).toEqual(['b:0']);
    expect(b.step(PANE_BACK_S, out)).toEqual(['a:0']);
    expect(b.isBroken('a:1')).toBe(true);
    expect(b.step(50 + PANE_BACK_S)).toEqual(['a:1']);
    expect(b.backAtById.size).toBe(0);
  });

  it('mends a part at once', () => {
    const b = new Breakables();
    b.break('a:0', 0);
    expect(b.mend('a:0')).toBe(true);
    expect(b.mend('a:0')).toBe(false);
    expect(b.step(PANE_BACK_S)).toEqual([]);
  });
});
