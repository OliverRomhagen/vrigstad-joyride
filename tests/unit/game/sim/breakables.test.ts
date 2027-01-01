import { describe, expect, it } from 'vitest';
import { Breakables, paneId } from '#game/sim/breakables';

const always = () => true;

describe('breakables', () => {
  it("names a pane by its placement's id and its number", () => {
    expect(paneId('osm:node/123', 2)).toBe('osm:node/123:2');
  });

  it('breaks a part once, until it comes back', () => {
    const b = new Breakables();
    expect(b.break('a:0', 10)).toBe(true);
    expect(b.isBroken('a:0')).toBe(true);
    expect(b.break('a:0', 20)).toBe(false); // broken already: its time stays
    expect(b.brokeAtById.get('a:0')).toBe(10);
    expect(b.isBroken('a:1')).toBe(false);
  });

  it('puts back only the parts whose time has come and that may go, and says which', () => {
    const b = new Breakables();
    b.break('a:0', 0);
    b.break('a:1', 50);
    b.break('b:0', 0);
    const out = ['left over'];
    expect(b.step(89, 90, always, out)).toEqual([]);
    expect(b.step(90, 90, id => id !== 'b:0', out)).toEqual(['a:0']); // b:0 is due but held
    expect(b.isBroken('b:0')).toBe(true);
    expect(b.step(91, 90, always, out)).toEqual(['b:0']);
    expect(b.isBroken('a:1')).toBe(true);
    expect(b.step(70, 20, always)).toEqual(['a:1']); // the time is the caller's, at each call
    expect(b.brokeAtById.size).toBe(0);
  });

  it('mends a part at once', () => {
    const b = new Breakables();
    b.break('a:0', 0);
    expect(b.mend('a:0')).toBe(true);
    expect(b.mend('a:0')).toBe(false);
    expect(b.step(1000, 90, always)).toEqual([]);
  });
});
