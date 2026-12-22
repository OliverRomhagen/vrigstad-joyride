import { describe, expect, it } from 'vitest';
import { refocusAct } from '#game/workshop-screen';

describe('refocusAct', () => {
  it('focuses the same button again after a redraw on the same tab', () => {
    expect(refocusAct('shelf:2', false)).toBe('shelf:2');
    expect(refocusAct('pick:0', false)).toBe('pick:0');
  });

  it("doesn't focus a shelf again once the tab has changed, as its place there is another shelf", () => {
    expect(refocusAct('shelf:2', true)).toBeUndefined();
  });

  it('keeps the focus on a tab, a choice or a way out when the tab changes', () => {
    expect(refocusAct('tab:1', true)).toBe('tab:1');
    expect(refocusAct('pick:3', true)).toBe('pick:3');
    expect(refocusAct('out', true)).toBe('out');
  });

  it('focuses nothing when nothing on the screen had the focus', () => {
    expect(refocusAct(undefined, true)).toBeUndefined();
  });
});
