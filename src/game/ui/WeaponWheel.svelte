<script lang="ts">
// The weapon wheel (#526): a ring of slices round the middle while Q or the weapon button is held. The slice pointed at
// turns gold, the one you hold is outlined, and the disc in the middle names the one pointed at, or what you hold. Each
// slot shows its weapon's picture over its name.
// Held on a slice, its ammo fans out just beyond the ring. What it shows is in ./weapon-wheel.svelte.ts, which the
// weapons (../pickadoll.ts) drive.
import { FAN_ITEM_TURN } from '#game/sim/loadout';
import WeaponTile from './WeaponTile.svelte';
import type { WeaponWheel, WheelSlot } from './weapon-wheel.svelte';

const { wheel }: { wheel: WeaponWheel } = $props();

// the ring in the SVG's units, its outer radius 100: the disc in the middle takes this much of it, the slices are
// this share of a turn apart, and a slot's ammo fans out between these radii, just beyond the ring
const DISC_R = 36,
  GAP_TURN = 0.005,
  FAN_IN = 103,
  FAN_OUT = 124;

// a point on a circle of radius r, a share of a turn clockwise from the top, as pointedSlot counts
const at = (r: number, turn: number) => {
  const a = turn * 2 * Math.PI;
  return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
};

// a slice of a ring, from one share of a turn to another
function slicePath(from: number, to: number, inner = DISC_R, outer = 100) {
  const large = to - from > 0.5 ? 1 : 0;
  return `M${at(outer, from)}A${outer} ${outer} 0 ${large} 1 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 ${large} 0 ${at(inner, from)}Z`;
}

const n = $derived(wheel.slots.length);
// each slice's path, worked out once per opening rather than on every move of the pointer
const slices = $derived.by(() => {
  const half = n > 1 ? 0.5 / n - GAP_TURN / 2 : 0.4995; // a lone slot takes the whole ring, near enough
  return wheel.slots.map((_s, i) => slicePath(i / n - half, i / n + half));
});
// the turn each ammo of the open fan sits at, round its slot
const fanTurns = $derived(
  wheel.fan.map((_a, i) => wheel.fanSlot / n + (i - (wheel.fan.length - 1) / 2) * FAN_ITEM_TURN),
);
const fanHalf = FAN_ITEM_TURN / 2 - GAP_TURN / 2;

// what the middle names: the ammo pointed at in the fan, else the slot pointed at, else what you hold
const fanAmmo = $derived(wheel.fan[wheel.fanPointed]);
const centre = $derived.by((): WheelSlot | null => {
  if (wheel.fanOpen) {
    const slot = wheel.slots[wheel.fanSlot];
    return fanAmmo ? { ...slot, ammo: fanAmmo.name, icon: fanAmmo.icon } : slot;
  }
  return wheel.slots[wheel.pointed] ?? wheel.holding;
});
const hint = $derived(
  wheel.fanOpen ? (fanAmmo ? '' : 'Move out for ammo') : wheel.pointed < 0 && wheel.holding ? 'Let go to keep' : '',
);
</script>

{#snippet describe(v: WheelSlot)}
  <b>{v.name}</b>
  <span class="ammo"><v.icon aria-hidden="true" />{v.ammo ?? ''}</span>
{/snippet}

<div id="lab-wheel" class={{ open: wheel.open, fanned: wheel.fanOpen }}>
  <svg class="ring" viewBox="-100 -100 200 200" aria-hidden="true">
    {#each slices as d, i (i)}
      <path class={['slice', { held: i === wheel.held, pointed: i === wheel.pointed }]} {d} />
    {/each}
    {#each wheel.fan as _ammo, i (i)}
      <path
        class={['fan', { held: i === wheel.fanHeld, pointed: i === wheel.fanPointed }]}
        d={slicePath(fanTurns[i] - fanHalf, fanTurns[i] + fanHalf, FAN_IN, FAN_OUT)}
      />
    {/each}
    <circle class="disc" r={DISC_R - 1.5} />
  </svg>
  <!-- read out through the disc's live label instead -->
  <div class="labels" aria-hidden="true">
    {#each wheel.slots as slot, i (i)}
      <div class={['slot', { held: i === wheel.held, pointed: i === wheel.pointed }]} style:--turn="{i / n}turn">
        <WeaponTile look={slot.look} />
        {@render describe(slot)}
      </div>
    {/each}
    {#each wheel.slots as slot, i (i)}
      {#if slot.key}
        <!-- in the slice's corner, clear of its name -->
        <kbd style:--turn="{(i - 0.3) / n}turn">{slot.key}</kbd>
      {/if}
    {/each}
    {#each wheel.fan as ammo, i (i)}
      <!-- the middle names the one pointed at -->
      <span
        class={['fan-item', { held: i === wheel.fanHeld, pointed: i === wheel.fanPointed }]}
        style:--turn="{fanTurns[i]}turn"
      >
        <ammo.icon aria-hidden="true" />
      </span>
    {/each}
  </div>
  <i
    class={['dot', { dead: wheel.pointed < 0 }]}
    style:--x={wheel.pointer.x.toFixed(3)}
    style:--y={wheel.pointer.y.toFixed(3)}
  ></i>
  <!-- always in the page, empty while the wheel is shut, so a screen reader reads it as it fills; its lines change
       together: read them as one -->
  <p class="centre" aria-live="polite" aria-atomic="true">
    {#if wheel.open && centre}
      {@render describe(centre)}
      {#if hint}
        <small>{hint}</small>
      {/if}
    {/if}
  </p>
</div>

<style>
/* it comes in a little slower than it goes; only the ring is hidden while shut, as the live label stays in the page */
#lab-wheel {
  --size: min(80vmin, 360px);
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--size);
  aspect-ratio: 1;
  translate: -50% -50%;
  pointer-events: none;
  opacity: 0;
}
#lab-wheel.open {
  opacity: 1;
}
/* clear of the HUD's buttons down the right, and still above the joystick */
@media (orientation: portrait) {
  #lab-wheel {
    top: 55%;
  }
}
.ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
path {
  fill: rgba(16, 20, 15, 0.52);
}
path.held {
  stroke: var(--ink);
  stroke-width: 2px;
  stroke-opacity: 0.85;
  vector-effect: non-scaling-stroke;
  paint-order: stroke;
}
path.pointed {
  fill: var(--gold);
}
.disc {
  fill: rgba(16, 20, 15, 0.78);
}
/* each slot's words sit in the middle of its slice, halfway across the ring */
.slot {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 84px;
  translate: -50% -50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: var(--ink);
  text-align: center;
  transform: rotate(var(--turn)) translateY(calc(var(--size) * -0.34)) rotate(calc(-1 * var(--turn)));
}
b {
  font: 600 16px / 1 var(--display);
  font-stretch: 75%; /* Saira narrowed, so the longest name (Guldärtpuffran) fits its slot */
}
.ammo {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font: 500 12px / 1 var(--body);
  opacity: 0.8;
}
/* the icons are Lucide's own components, outside this one's scope */
.ammo :global(svg) {
  width: 13px;
  height: 13px;
  flex: none;
}
.slot.pointed {
  color: #1a1a14;
}
/* each slice's number key, near the rim; a finger has no keys */
kbd {
  position: absolute;
  left: 50%;
  top: 50%;
  translate: -50% -50%;
  min-width: 14px;
  padding: 1px 3px;
  border-radius: 3px;
  font: 600 10px / 1.2 var(--body);
  text-align: center;
  color: var(--ink);
  background: rgba(244, 241, 230, 0.14);
  transform: rotate(var(--turn)) translateY(calc(var(--size) * -0.455)) rotate(calc(-1 * var(--turn)));
}
@media (pointer: coarse) {
  kbd {
    display: none;
  }
}
.centre {
  position: absolute;
  left: 50%;
  top: 50%;
  translate: -50% -50%;
  width: calc(var(--size) * 0.33);
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-align: center;
  color: var(--ink);
}
.centre b {
  font-size: 20px;
}
.centre .ammo {
  font-size: 13px;
}
.slot.pointed .ammo {
  opacity: 1;
}
.centre small {
  font: 500 11px / 1 var(--body);
  opacity: 0.6;
}
/* where the mouse or the drag points, from the middle to the disc's edge; faint while it is too near the middle to pick */
.dot {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 6px;
  height: 6px;
  margin: -3px 0 0 -3px;
  border-radius: 50%;
  background: var(--gold);
  translate: calc(var(--x, 0) * var(--size) * 0.15) calc(var(--y, 0) * var(--size) * 0.15);
}
.dot.dead {
  opacity: 0.35;
}
/* held on a slot, its ammo fans out in small slices just beyond the ring, and the rest of the ring steps back */
path.fan {
  fill: rgba(16, 20, 15, 0.7);
}
path.fan.pointed {
  fill: var(--gold);
}
.fanned path.slice:not(.pointed),
.fanned .slot:not(.pointed) {
  opacity: 0.45;
}
.fan-item {
  position: absolute;
  left: 50%;
  top: 50%;
  translate: -50% -50%;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  font: 600 12px / 1 var(--body);
  color: var(--ink);
  transform: rotate(var(--turn)) translateY(calc(var(--size) * -0.5675)) rotate(calc(-1 * var(--turn)));
}
.fan-item :global(svg) {
  width: 15px;
  height: 15px;
  flex: none;
}
.fan-item.pointed {
  color: #1a1a14;
}
/* only the ring is hidden while shut: the live label stays in the page */
.ring,
.labels,
.dot {
  visibility: hidden;
}
.open .ring,
.open .labels,
.open .dot {
  visibility: visible;
}
@keyframes fan-in {
  from {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: no-preference) {
  #lab-wheel {
    transition: opacity 0.08s ease-in;
  }
  #lab-wheel.open {
    transition: opacity 0.14s ease-out;
  }
  .ring,
  .labels,
  .dot {
    transition: visibility 0s 0.08s;
  }
  .open .ring,
  .open .labels,
  .open .dot {
    transition: none;
  }
  path,
  .slot {
    transition:
      fill 0.08s,
      color 0.08s,
      opacity 0.08s;
  }
  path.fan,
  .fan-item {
    animation: fan-in 0.12s ease-out both;
  }
}
</style>
