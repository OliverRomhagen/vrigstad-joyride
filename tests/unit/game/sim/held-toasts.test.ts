import { describe, expect, it } from 'vitest';
import { dropHeldToast, type HeldToast, holdToast, MAX_HELD_TOASTS, nextHeldToast } from '#game/sim/held-toasts';

const joined: HeldToast = { msg: 'A friend joined.', secs: 4 },
  left: HeldToast = { msg: 'A friend left.', secs: 4 };

describe('held toasts', () => {
  it('keeps every toast raised while paused, in order, and none shows until the game runs', () => {
    const held: HeldToast[] = [];
    holdToast(held, joined);
    holdToast(held, left);
    expect(nextHeldToast(held, true, false)).toBeUndefined();
    expect(nextHeldToast(held, false, false)).toEqual(joined);
    expect(nextHeldToast(held, false, false)).toEqual(left);
    expect(nextHeldToast(held, false, false)).toBeUndefined();
  });

  it('waits for the toast on screen to end before showing the next', () => {
    const held: HeldToast[] = [];
    holdToast(held, joined);
    expect(nextHeldToast(held, false, true)).toBeUndefined();
    expect(nextHeldToast(held, false, false)).toEqual(joined);
  });

  it('drops a held toast by its line, and leaves the rest', () => {
    const held: HeldToast[] = [joined, left];
    expect(dropHeldToast(held, joined.msg)).toBe(true);
    expect(dropHeldToast(held, joined.msg)).toBe(false);
    expect(held).toEqual([left]);
  });

  it('keeps only the newest few, dropping the oldest', () => {
    const held: HeldToast[] = [];
    for (let i = 0; i < MAX_HELD_TOASTS + 2; i++) holdToast(held, { msg: `t${i}` });
    expect(held.map(t => t.msg)).toEqual(['t2', 't3', 't4']);
    expect(MAX_HELD_TOASTS).toBe(3);
  });
});
