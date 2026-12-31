<script lang="ts">
// A spot on the minimap's ring (#mini-frame in the game's page) where a control sits, centred on the ring's border at its
// slot's angle (`place`, #game/minimap-rim, which also keeps the marks the HUD pins to the map's rim clear of it): a round
// button (./MinimapRimButton.svelte) or the zoom's pill (./MinimapZoomButtons.svelte).
import type { Snippet } from 'svelte';
import type { RimSlot } from '#game/minimap-rim';

const { place, children }: { place: RimSlot; children: Snippet } = $props();
</script>

<div class="rim" style:--deg="{place.deg}deg">
  {@render children()}
</div>

<style>
/* centred on the ring's border (the frame is the ring's box, its border 3 px): half over the map, half over the world */
.rim {
  --ring: calc(50% - 1.5px);
  position: absolute;
  left: calc(50% + sin(var(--deg)) * var(--ring));
  top: calc(50% - cos(var(--deg)) * var(--ring));
  translate: -50% -50%;
  pointer-events: auto; /* the HUD lets clicks through to the game; this is for us */
}
</style>
