import { describe, expect, it } from 'vitest';
import { pixelRatio, wantsMsaa } from '#game/render/stage';

describe('pixel ratio and antialiasing', () => {
  it('draws at the screen ratio up to 2× with a mouse and 1.5× on touch', () => {
    expect(pixelRatio(false, 1)).toBe(1);
    expect(pixelRatio(false, 3)).toBe(2);
    expect(pixelRatio(true, 3)).toBe(1.5);
    expect(pixelRatio(false, 0)).toBe(1);
  });

  it('keeps multisampling below 2× and drops it at 2×', () => {
    expect(wantsMsaa(pixelRatio(false, 1))).toBe(true);
    expect(wantsMsaa(pixelRatio(true, 3))).toBe(true);
    expect(wantsMsaa(pixelRatio(false, 1.25))).toBe(true);
    expect(wantsMsaa(pixelRatio(false, 1.99))).toBe(true);
    expect(wantsMsaa(pixelRatio(false, 2))).toBe(false);
    expect(wantsMsaa(pixelRatio(false, 3))).toBe(false);
  });
});
