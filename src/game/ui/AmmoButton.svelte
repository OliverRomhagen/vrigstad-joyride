<script lang="ts">
// The ammo plate, at the top right, beside the weapon's: the loaded ammo's icon and name, and a tap loads the next.
import HudPlate from './HudPlate.svelte';
import type { WeaponHud, WeaponHudDeps } from './weapon-hud.svelte';

const { hud, deps }: { hud: WeaponHud; deps: WeaponHudDeps } = $props();

function nextAmmo() {
  deps.nextAmmo();
  deps.refocus();
}
</script>

{#if hud.isShown}
  <HudPlate key={deps.keys.ammo} class="lab-weapon" aria-label="Ammo: {hud.ammo.name}" onclick={nextAmmo}>
    <hud.ammo.icon aria-hidden="true" />{hud.ammo.name}
  </HudPlate>
{/if}
