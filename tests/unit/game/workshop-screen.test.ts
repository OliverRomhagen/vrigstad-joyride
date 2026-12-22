import { describe, expect, it } from 'vitest';
import { enterPays, PICKED, refocusAct } from '#game/workshop-screen';

describe('refocusAct', () => {
  it('focuses the same shelf, tab or way out again after a redraw on the same tab', () => {
    expect(refocusAct('shelf:2', false)).toBe('shelf:2');
    expect(refocusAct('tab:1', false)).toBe('tab:1');
    expect(refocusAct('out', false)).toBe('out');
  });

  it('moves the focus from a shelf to the picked choice once the tab has changed, as its place there is another shelf', () => {
    expect(refocusAct('shelf:2', true)).toBe(PICKED);
  });

  it('moves the focus from a choice to the picked one, so Enter then pays for what is picked', () => {
    expect(refocusAct('pick:3', false)).toBe(PICKED);
    expect(refocusAct('pick:3', true)).toBe(PICKED);
  });

  it('keeps the focus on a tab or a way out when the tab changes', () => {
    expect(refocusAct('tab:1', true)).toBe('tab:1');
    expect(refocusAct('out', true)).toBe('out');
  });

  it('focuses nothing when nothing on the screen had the focus', () => {
    expect(refocusAct(undefined, true)).toBeUndefined();
  });
});

describe('enterPays', () => {
  it('pays or tries the build away from the buttons, and on the picked choice', () => {
    expect(enterPays(false, false)).toBe(true);
    expect(enterPays(true, true)).toBe(true);
  });

  it('leaves Enter to any other button, which it presses', () => {
    expect(enterPays(true, false)).toBe(false);
  });
});
