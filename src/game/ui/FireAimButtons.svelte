<script lang="ts">
// Fire and Aim, at the front of the touch pad. Fire is held, through the game's input; Aim stays on
// until it's pressed again. Shown while you have a weapon or are on foot, where they shove and kick, and Fire alone
// while an RC toy you steer has guns. With no weapon out they say what they do there: Shove (or Swing) and Kick, and
// Aim is then a press, not a switch that stays on.
// Styled with the pad's other buttons in the game's page.
import type { WeaponHud, WeaponHudDeps } from './weapon-hud.svelte';

const { hud, deps }: { hud: WeaponHud; deps: WeaponHudDeps } = $props();
const swingWord = $derived(hud.isFireShown ? null : hud.swingWord); // an RC toy's guns take Fire
</script>

{#if hud.isShown || hud.isMeleeShown || hud.isFireShown}
  <button type="button" id="p-fire" aria-keyshortcuts={deps.keys.fire} {@attach deps.holdTrigger}>
    {swingWord ?? 'Fire'}
  </button>
{/if}
{#if hud.isShown || hud.isMeleeShown}
  <button
    type="button"
    id="p-aim"
    aria-pressed={hud.swingWord === null ? hud.isAimKept : undefined}
    aria-keyshortcuts={deps.keys.aim}
    onclick={deps.toggleAim}
  >
    {hud.swingWord === null ? 'Aim' : 'Kick'}
  </button>
{/if}
