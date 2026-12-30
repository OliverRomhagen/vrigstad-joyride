<script lang="ts">
// A weapon's picture on its maker's tile (render/weapon-icons.ts draws it), on the weapon plate and in the wheel; until
// it is drawn, and for Hands, the same tile with the icon on it, the same size, so nothing moves as the picture comes
// in. Only a picture: the plate and the slot name the weapon beside it.
import { tileBackground, WEAPON_TILE_PX } from '#game/sim/weapon-tile';
import type { WeaponLook } from './weapon-hud.svelte';

const { look }: { look: WeaponLook } = $props();
</script>

<!-- drawn at WEAPON_TILE_PX; a plate can show it smaller with --weapon-tile-size -->
{#if look.picture}
  <img
    class="tile"
    style:--tile-px="{WEAPON_TILE_PX}px"
    src={look.picture}
    alt=""
    width={WEAPON_TILE_PX}
    height={WEAPON_TILE_PX}
    draggable="false"
  >
{:else}
  <span
    class="tile"
    style:--tile-px="{WEAPON_TILE_PX}px"
    style:background={tileBackground(look.tile)}
    style:color={look.tile.mark}
    aria-hidden="true"
  >
    <look.icon aria-hidden="true" />
  </span>
{/if}

<style>
/* the HUD plates' corners; the button under it takes every touch and click, so a press on the picture can't start
   dragging the image or open its menu, which would cancel the wheel's hold */
.tile {
  width: var(--weapon-tile-size, var(--tile-px));
  height: var(--weapon-tile-size, var(--tile-px));
  pointer-events: none;
  -webkit-user-drag: none;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}
/* the icon is Lucide's own component, outside this one's scope; the plate's own rule for its icons is weaker */
.tile :global(svg) {
  width: 55%;
  height: 55%;
  margin: 0;
  opacity: 0.85;
}
</style>
