<script lang="ts">
// The minimap's zoom: + and − on its ring, round buttons as the Map layers button above them is, each half a step of the
// zoom (./minimap-zoom.svelte.ts), which its keys step too while you play. After each step the zoom shows beside −, off
// the ring, for a moment, and a screen reader hears it. A button at the end of the range is greyed and only shows the
// zoom, which says so; it keeps focus, which a disabled button would drop to the page.
import Minus from '@lucide/svelte/icons/minus';
import Plus from '@lucide/svelte/icons/plus';
import { RimSlot } from '#game/minimap-rim';
import { MINIMAP_ZOOM_KEYS } from '#game/minimap-zoom';
import MinimapRimButton from './MinimapRimButton.svelte';
import type { MinimapZoom } from './minimap-zoom.svelte';

const { zoom }: { zoom: MinimapZoom } = $props();

// what each key types on this keyboard, where the browser says (Chromium); otherwise a Swedish keyboard's + and -
let inLabel = $state<string>(MINIMAP_ZOOM_KEYS.IN.LABEL);
let outLabel = $state<string>(MINIMAP_ZOOM_KEYS.OUT.LABEL);
type LayoutMap = { get(code: string): string | undefined };
const layout = (navigator as Navigator & { keyboard?: { getLayoutMap?(): Promise<LayoutMap> } }).keyboard;
layout
  ?.getLayoutMap?.()
  .then(map => {
    inLabel = map.get(MINIMAP_ZOOM_KEYS.IN.CODES[0]) ?? inLabel;
    outLabel = map.get(MINIMAP_ZOOM_KEYS.OUT.CODES[0]) ?? outLabel;
  })
  .catch(() => {}); // refused in a frame: the labels above stand

// a click or a tap takes no focus, so Space and Enter after it go on braking and acting rather than pressing the
// button again, as on the Map layers button; Tab still moves focus to it
function keepFocus(root: HTMLElement) {
  const hold = (e: MouseEvent) => e.preventDefault();
  root.addEventListener('mousedown', hold);
  return () => root.removeEventListener('mousedown', hold);
}
</script>

<fieldset class="zoom" aria-label="Minimap zoom" {@attach keepFocus}>
  <MinimapRimButton
    place={RimSlot.ZOOM_IN}
    key={inLabel}
    aria-label="Zoom the minimap in"
    title="Zoom in ({inLabel})"
    aria-disabled={zoom.atMax}
    onclick={() => zoom.step(1)}
  >
    <Plus size="1em" stroke-width={2.5} aria-hidden="true" />
  </MinimapRimButton>
  <MinimapRimButton
    place={RimSlot.ZOOM_OUT}
    key={outLabel}
    aria-label="Zoom the minimap out"
    title="Zoom out ({outLabel})"
    aria-disabled={zoom.atMin}
    onclick={() => zoom.step(-1)}
  >
    <Minus size="1em" stroke-width={2.5} aria-hidden="true" />
    {#snippet popup()}
      <!-- written again at each step, so a screen reader hears each one, at the end of the range too, and none as the page loads -->
      <output class={['readout', { shown: zoom.readoutShown }]} aria-live="polite">
        {#key zoom.steps}
          <span class="visually-hidden">Minimap</span>
          {zoom.zoom}×{zoom.atMax ? ', closest' : zoom.atMin ? ', farthest' : ''}
        {/key}
      </output>
    {/snippet}
  </MinimapRimButton>
</fieldset>

<style>
/* a group the size of the ring's box (#minimap-rim), so each rim button places itself on the ring as before; a box of
   its own, not display: contents, which older Safari drops from the accessibility tree with the group's name */
.zoom {
  position: absolute;
  inset: 0;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  pointer-events: none; /* the buttons take their own (.rim) */
}
/* the zoom after a change, beside − off the ring, over the world */
.readout {
  position: absolute;
  top: 50%;
  left: calc(100% + 6px);
  translate: 0 -50%;
  padding: 2px 6px 3px;
  border-radius: 4px;
  background: var(--hud);
  color: var(--ink);
  font: 600 12px / 1.3 var(--body);
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
}
.readout.shown {
  opacity: 1;
}
@media (prefers-reduced-motion: no-preference) {
  .readout {
    transition: opacity 100ms ease-out; /* it goes quicker than it comes */
  }
  .readout.shown {
    transition-duration: 160ms;
  }
}
</style>
