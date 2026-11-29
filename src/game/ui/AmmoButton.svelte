<script lang="ts">
// The ammo plate, at the top right, beside the weapon's: the loaded ammo's icon and name, and a tap loads the next.
// Styled with the HUD's other plates in index.html.
import type { WeaponHud, WeaponHudDeps } from './weapon-hud.svelte';

const { hud, deps }: { hud: WeaponHud; deps: WeaponHudDeps } = $props();

function nextAmmo() {
  deps.nextAmmo();
  deps.refocus();
}
</script>

<button
  type="button"
  class="plate lab-weapon"
  aria-keyshortcuts={deps.keys.ammo}
  aria-label="Ammo: {hud.ammo.name}"
  onclick={nextAmmo}
>
  <kbd aria-hidden="true">{deps.keys.ammo}</kbd><hud.ammo.icon aria-hidden="true" />{hud.ammo.name}
</button>
