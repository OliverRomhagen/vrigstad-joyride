// The minimap's zoom: a step in or out of the `minimap-zoom` setting, from its + and − on the ring
// (./ui/MinimapZoomButtons.svelte) or its keys. Plain data and maths.

/**
 * The zoom's keys, by their place on the keyboard: on a Swedish one the + and − keys beside 0 and right Shift, which an
 * English one has as - and /, and the number pad's + and − on every layout. `LABEL` is what the buttons' tooltips name where the
 * browser can't say what the key types.
 */
export const MINIMAP_ZOOM_KEYS = {
  IN: { CODES: ['Minus', 'NumpadAdd'], LABEL: '+' },
  OUT: { CODES: ['Slash', 'NumpadSubtract'], LABEL: '-' },
} as const;

/** The range a zoom steps through, as the setting gives it. */
interface ZoomRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** The zoom a step `by` (+1 in, −1 out) from `zoom` gives, kept within the range. */
export function stepZoom(zoom: number, by: number, range: ZoomRange): number {
  return Math.min(range.max, Math.max(range.min, zoom + by * range.step));
}
