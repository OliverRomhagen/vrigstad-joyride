<script lang="ts">
// The weapon wheel (#526): a ring of slots round the middle while Q or the weapon button is held; the
// slot pointed at lights up, and the middle names it. What it shows is in ./weapon-wheel.svelte.ts, which the weapons
// (../pickadoll.ts) drive.
import type { WeaponWheel } from './weapon-wheel.svelte';

const { wheel }: { wheel: WeaponWheel } = $props();

const pointed = $derived(wheel.slots[wheel.pointed]);
const label = $derived(pointed ? pointed.name + (pointed.ammo ? ' · ' + pointed.ammo : '') : '');
</script>

<!-- read out through the middle's live label instead -->
<div id="lab-wheel" class={{ open: wheel.open }} aria-hidden="true">
  <div class="ring">
    {#each wheel.slots as slot, i (i)}
      <div
        class={['slot', { held: i === wheel.held, pointed: i === wheel.pointed }]}
        style:--turn="{i / wheel.slots.length}turn"
      >
        <slot.icon aria-hidden="true" />
        <b>{slot.name}</b>
        <small>{slot.ammo ?? ''}</small>
      </div>
    {/each}
  </div>
</div>
<p id="lab-wheel-label" class={{ open: wheel.open }} aria-live="polite">{label}</p>

<style>
/* it comes in a little slower than it goes */
#lab-wheel {
  --size: min(78vmin, 340px);
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--size);
  aspect-ratio: 1;
  translate: -50% -50%;
  border-radius: 50%;
  background: radial-gradient(circle, transparent 0 24%, rgba(16, 20, 15, 0.38) 25% 100%);
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
}
#lab-wheel.open {
  opacity: 1;
  visibility: visible;
}
.slot {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 70px;
  margin: -29px 0 0 -35px;
  padding: 5px 2px;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  color: var(--ink);
  text-align: center;
  transform: rotate(var(--turn)) translateY(calc(var(--size) * -0.39)) rotate(calc(-1 * var(--turn)));
}
/* the icon is Lucide's own component, outside this one's scope */
.slot :global(svg) {
  width: 20px;
  height: 20px;
  opacity: 0.85;
}
.slot b {
  font: 600 12px / 1.1 var(--body);
}
.slot small {
  font: 500 11px / 1.1 var(--body);
  opacity: 0.75;
}
.slot.held {
  box-shadow: inset 0 0 0 1.5px rgba(244, 241, 230, 0.3);
}
.slot.pointed {
  background: var(--hud);
  color: var(--gold);
}
#lab-wheel-label {
  position: absolute;
  left: 50%;
  top: 50%;
  translate: -50% -50%;
  margin: 0;
  max-width: 30vmin;
  text-align: center;
  font: 600 13px / 1.2 var(--body);
  color: var(--ink);
  text-shadow: 0 1px 2px rgba(16, 20, 15, 0.7);
  pointer-events: none;
  opacity: 0;
}
#lab-wheel-label.open {
  opacity: 1;
}
@media (prefers-reduced-motion: no-preference) {
  #lab-wheel,
  #lab-wheel-label {
    transition:
      opacity 0.08s ease-in,
      visibility 0s 0.08s;
  }
  #lab-wheel.open,
  #lab-wheel-label.open {
    transition: opacity 0.14s ease-out;
  }
}
</style>
