import { describe, expect, it } from 'vitest';
import { DebugView, showsDebugView } from '#game/debug-view';

describe('showsDebugView', () => {
  it('finds a view alone or among several, and none without the parameter', () => {
    expect(showsDebugView('fps', DebugView.FPS)).toBe(true);
    expect(showsDebugView('fps,coords', DebugView.COORDS)).toBe(true);
    expect(showsDebugView('fps,coords', DebugView.PLOTS)).toBe(false);
    expect(showsDebugView(null, DebugView.FPS)).toBe(false);
  });
});
