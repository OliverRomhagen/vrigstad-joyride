<script lang="ts">
// Fire and Aim, at the front of the touch pad. Fire is held, through the game's input; Aim stays on
// until it's pressed again. Shown while you have a weapon or are on foot, where they shove and kick, and Fire alone
// while an RC toy you steer has guns.
// Styled with the pad's other buttons in the game's page.
import type { WeaponHud, WeaponHudDeps } from './weapon-hud.svelte';

const { hud, deps }: { hud: WeaponHud; deps: WeaponHudDeps } = $props();
</script>

{#if hud.isShown || hud.isMeleeShown || hud.isFireShown}
  <button type="button" id="p-fire" aria-keyshortcuts={deps.keys.fire} {@attach deps.holdTrigger}>Fire</button>
{/if}
{#if hud.isShown || hud.isMeleeShown}
  <button
    type="button"
    id="p-aim"
    aria-pressed={hud.isAimKept}
    aria-keyshortcuts={deps.keys.aim}
    onclick={deps.toggleAim}
  >
    Aim
  </button>
{/if}
