<script lang="ts">
// The minimap's zoom: a pill of − and + on its ring, above the Map layers button, each half a step of the zoom
// (./minimap-zoom.svelte.ts), which its keys step too while you play. After each step the zoom shows beside the pill
// for a moment, and a screen reader hears it. A half at the end of the range is greyed and only shows the zoom, which
// says so; it keeps focus, which a disabled button would drop to the page.
import Minus from '@lucide/svelte/icons/minus';
import Plus from '@lucide/svelte/icons/plus';
import { RimSlot } from '#game/minimap-rim';
import { MINIMAP_ZOOM_KEYS } from '#game/minimap-zoom';
import MinimapRimSpot from './MinimapRimSpot.svelte';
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
// a key as aria-keyshortcuts names it: there + joins keys, so the + key itself is Plus
const ARIA_PLUS = 'Plus';
const ariaKey = (label: string) => (label === '+' ? ARIA_PLUS : label);

// a click or a tap takes no focus, so Space and Enter after it go on braking and acting rather than pressing the
// button again, as on the Map layers button; Tab still moves focus to it
function keepFocus(root: HTMLElement) {
  const hold = (e: MouseEvent) => e.preventDefault();
  root.addEventListener('mousedown', hold);
  return () => root.removeEventListener('mousedown', hold);
}
</script>

<MinimapRimSpot place={RimSlot.ZOOM}>
  <fieldset class="pill" aria-label="Minimap zoom" {@attach keepFocus}>
    <button
      type="button"
      class="half"
      aria-label="Zoom the minimap out"
      title="Zoom out ({outLabel})"
      aria-keyshortcuts={ariaKey(outLabel)}
      aria-disabled={zoom.atMin}
      onclick={() => zoom.step(-1)}
    >
      <Minus size="1em" aria-hidden="true" />
      <kbd aria-hidden="true">{outLabel}</kbd>
    </button>
    <button
      type="button"
      class="half"
      aria-label="Zoom the minimap in"
      title="Zoom in ({inLabel})"
      aria-keyshortcuts={ariaKey(inLabel)}
      aria-disabled={zoom.atMax}
      onclick={() => zoom.step(1)}
    >
      <Plus size="1em" aria-hidden="true" />
      <kbd aria-hidden="true">{inLabel}</kbd>
    </button>
  </fieldset>
  <!-- written again at each step, so a screen reader hears each one, at the end of the range too, and none as the page loads -->
  <output class={['readout', { shown: zoom.readoutShown }]} aria-live="polite">
    {#key zoom.steps}
      <span class="visually-hidden">Minimap</span>
      {zoom.zoom}×{zoom.atMax ? ', closest' : zoom.atMin ? ', farthest' : ''}
    {/key}
  </output>
</MinimapRimSpot>

<style>
/* two halves of one plate, in the ring's own colour as the round buttons are, pressed into the frame */
.pill {
  display: flex;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  height: 32px; /* RIM_BUTTON_PX, and 64 px long, RimSlot.ZOOM's lengthPx (#game/minimap-rim): keep them in step */
  border-radius: 16px;
}
.half {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 3px solid var(--hud); /* the ring's own border, a darker edge, as the round buttons have */
  border-radius: 16px 0 0 16px;
  background: var(--hud); /* under its border too, as on the round buttons: as dark as the ring */
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.45); /* a subtle inner shade: pressed into the frame */
  color: var(--ink);
  font-size: 16px;
  cursor: pointer;
}
.half + .half {
  border-radius: 0 16px 16px 0;
  border-left: 1px solid rgba(244, 241, 230, 0.25); /* the seam between − and + */
}
.half[aria-disabled="true"] {
  color: rgba(244, 241, 230, 0.4); /* at the end of the range; the readout says so in words too */
  cursor: default;
}
.half:focus-visible {
  z-index: 1;
  outline: 2px solid var(--ink);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px #1a1a14; /* a dark halo, so the cream ring shows over a bright sky too */
}
@media (hover: hover) {
  .half:hover:not([aria-disabled="true"]) {
    background: #121816;
  }
}
/* the key cap under each half, as small as the other plates' keys (12 px, the least ACCESSIBILITY.md allows) */
kbd {
  position: absolute;
  bottom: -9px;
  left: 50%;
  translate: -50% 0;
  min-width: 10px;
  padding: 0 3px;
  border-radius: 3px;
  background: var(--ink);
  color: #161c1a;
  box-shadow: 0 0 0 1.5px #1a1a14;
  font: 700 12px / 14px var(--display);
  text-align: center;
}
/* the zoom after a change, beside the pill off the ring, over the world */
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
    transition: opacity 160ms ease-out;
  }
  .readout.shown {
    transition-duration: 100ms;
  }
}
@media (pointer: coarse) {
  .half {
    font-size: 17px;
  }
  /* a finger-sized target round each half, 44 px each way, reaching past the pill's own end */
  .half::after {
    content: "";
    position: absolute;
    inset: -6px 0 -6px -12px;
  }
  .half + .half::after {
    inset: -6px -12px -6px 0;
  }
  kbd {
    display: none;
  }
}
</style>
