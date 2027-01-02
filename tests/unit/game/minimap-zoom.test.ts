import { describe, expect, it } from 'vitest';
import { stepZoom } from '#game/minimap-zoom';
import { SETTINGS } from '#game/settings.svelte';

const ZOOM = SETTINGS.MINIMAP_ZOOM;

describe('stepZoom', () => {
  it('steps the minimap zoom by the setting’s step, within its range', () => {
    expect(stepZoom(1, 1, ZOOM)).toBe(1.25);
    expect(stepZoom(1, -1, ZOOM)).toBe(0.75);
    expect(stepZoom(ZOOM.max, 1, ZOOM)).toBe(ZOOM.max);
    expect(stepZoom(ZOOM.min, -1, ZOOM)).toBe(ZOOM.min);
  });
});
