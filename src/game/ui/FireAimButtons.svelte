<script lang="ts">
// Fire and Aim, at the front of the touch pad. Fire is held, through the game's input; Aim stays on
// until it's pressed again. Shown while you have a weapon or are on foot, where they shove and kick, and Fire alone
// while an RC toy you steer has guns. With no weapon out they say what they do there: Shove (or Swing) and Kick, and
// Aim is then a press, not a switch that stays on.
// Styled with the pad's other buttons in the game's page.
import { PadLabel } from './pad-labels';
import type { WeaponHud, WeaponHudDeps } from './weapon-hud.svelte';

const { hud, deps }: { hud: WeaponHud; deps: WeaponHudDeps } = $props();
const handsLabel = $derived(hud.isFireShown ? null : hud.handsLabel); // an RC toy's guns take Fire, and Aim aims
const onHands = $derived(handsLabel !== null); // Aim kicks, a press rather than a switch
</script>

{#if hud.isShown || hud.isMeleeShown || hud.isFireShown}
  <button type="button" id="p-fire" aria-keyshortcuts={deps.keys.fire} {@attach deps.holdTrigger}>
    {handsLabel ?? PadLabel.FIRE}
  </button>
{/if}
{#if hud.isShown || hud.isMeleeShown}
  <button
    type="button"
    id="p-aim"
    aria-pressed={onHands ? undefined : hud.isAimKept}
    aria-keyshortcuts={deps.keys.aim}
    onclick={deps.toggleAim}
  >
    {onHands ? PadLabel.KICK : PadLabel.AIM}
  </button>
{/if}
