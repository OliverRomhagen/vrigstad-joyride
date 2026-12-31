<script lang="ts">
// The minimap's zoom: a + and a − button on its ring, above the Map layers button, each a step of the `minimap-zoom`
// setting, which the menu's Minimap settings also show as a slider. The HUD reads the setting every frame and eases
// the view to it (#game/hud). A button at the end of the range is greyed and does nothing, but keeps focus, which a
// disabled button would drop to the page.
import Minus from '@lucide/svelte/icons/minus';
import Plus from '@lucide/svelte/icons/plus';
import { RimSlot } from '#game/minimap-rim';
import { SETTINGS, type Settings } from '#game/settings.svelte';
import MinimapRimButton from './MinimapRimButton.svelte';

const { settings }: { settings: Pick<Settings, 'get' | 'set'> } = $props();

const ZOOM = SETTINGS.MINIMAP_ZOOM;
const zoom = $derived(settings.get(ZOOM));

function step(by: number) {
  if (by > 0 ? zoom >= ZOOM.max : zoom <= ZOOM.min) return;
  settings.set(ZOOM, Math.min(ZOOM.max, Math.max(ZOOM.min, zoom + by * ZOOM.step)));
}

// a click or a tap takes no focus, so Space and Enter after it go on braking and acting rather than pressing the
// button again, as on the Map layers button; Tab still moves focus to it
function keepFocus(root: HTMLElement) {
  const hold = (e: MouseEvent) => e.preventDefault();
  root.addEventListener('mousedown', hold);
  return () => root.removeEventListener('mousedown', hold);
}
</script>

<div class="zoom" {@attach keepFocus}>
  <MinimapRimButton
    place={RimSlot.ZOOM_IN}
    aria-label="Zoom the minimap in"
    title="Zoom in"
    aria-disabled={zoom >= ZOOM.max}
    onclick={() => step(1)}
  >
    <Plus size="1em" aria-hidden="true" />
  </MinimapRimButton>
  <MinimapRimButton
    place={RimSlot.ZOOM_OUT}
    aria-label="Zoom the minimap out"
    title="Zoom out"
    aria-disabled={zoom <= ZOOM.min}
    onclick={() => step(-1)}
  >
    <Minus size="1em" aria-hidden="true" />
  </MinimapRimButton>
</div>

<style>
/* no box of its own: each rim button places itself on the ring */
.zoom {
  display: contents;
}
</style>
