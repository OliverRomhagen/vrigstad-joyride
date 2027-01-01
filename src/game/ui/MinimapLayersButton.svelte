<script lang="ts">
// The Map layers button beside the minimap, and the list of switches it opens, one per layer (#game/minimap-layers): a
// layer switched off isn't drawn on the minimap. Draws what ./minimap-layers.svelte.ts says, and sends it what was pressed.
import Cake from '@lucide/svelte/icons/cake-slice';
import Car from '@lucide/svelte/icons/car';
import House from '@lucide/svelte/icons/house';
import Layers from '@lucide/svelte/icons/layers';
import Route from '@lucide/svelte/icons/route';
import Siren from '@lucide/svelte/icons/siren';
import Store from '@lucide/svelte/icons/store';
import Wrench from '@lucide/svelte/icons/wrench';
import type { Component } from 'svelte';
import { MinimapLayer, type MinimapLayerId } from '#game/minimap-layers';
import { RimSlot } from '#game/minimap-rim';
import MinimapRimButton from './MinimapRimButton.svelte';
import { LAYERS_KEY, type MinimapLayersMenu } from './minimap-layers.svelte';
import Switch from './Switch.svelte';

const { menu }: { menu: MinimapLayersMenu } = $props();

// each layer's icon in the list: a new layer in MinimapLayer fails the typecheck here until it has one
const LAYER_ICONS = {
  [MinimapLayer.POLICE.id]: Siren,
  [MinimapLayer.CARS.id]: Car,
  [MinimapLayer.SAFEHOUSES.id]: House,
  [MinimapLayer.KIOSK.id]: Store,
  [MinimapLayer.SKROTEN.id]: Wrench,
  [MinimapLayer.ROUTE.id]: Route,
  [MinimapLayer.OSTKAKA.id]: Cake,
} satisfies Record<MinimapLayerId, Component>;
const layers = Object.values(MinimapLayer);
const LIST_ID = 'minimap-layers-list';

// tells the store where the list and its button are, for presses outside and focus back, and keeps a press inside from
// taking focus (keepFocus and flipByLabel, below). Listeners here rather than on the <label>, which as a click target would
// need a role and a key handler of its own
function attachView(root: HTMLElement) {
  const button = root.querySelector<HTMLElement>('button');
  if (button) menu.attach({ root, button });
  root.addEventListener('mousedown', keepFocus);
  root.addEventListener('click', flipByLabel);
  return () => {
    root.removeEventListener('mousedown', keepFocus);
    root.removeEventListener('click', flipByLabel);
  };
}

// opened from the keyboard, the first switch takes focus, so the keyboard starts inside the list; opened by a click or
// a tap, focus stays put, and the keys go on driving
function focusFirst(el: HTMLElement) {
  if (menu.focusList) el.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
}

// a click or a tap on the button or a switch takes no focus (most browsers but Safari and Firefox on a Mac give it one),
// so Space and Enter after it go on braking and acting rather than pressing what was clicked; the click itself still
// flips the switch, and Tab still moves focus in
function keepFocus(e: MouseEvent) {
  e.preventDefault();
}

// a label's click focuses its switch as part of its default action, whatever the pointer, which keepFocus can't stop:
// cancel it and click the switch from code instead, which flips it without moving focus
function flipByLabel(e: MouseEvent) {
  const label = e.target instanceof Element ? e.target.closest('label') : null;
  if (!label?.control) return;
  e.preventDefault();
  label.control.click();
}
</script>

<svelte:document onpointerdowncapture={e => menu.pressed(e.target)} />

<div class="layers" {@attach attachView} onfocusout={e => menu.focusMoved(e.relatedTarget)}>
  <MinimapRimButton
    place={RimSlot.LAYERS}
    key={LAYERS_KEY.LABEL}
    aria-label="Map layers"
    title="Map layers ({LAYERS_KEY.LABEL})"
    aria-expanded={menu.isOpen}
    aria-controls={menu.isOpen ? LIST_ID : undefined}
    onclick={e => menu.toggle(e.detail === 0)}
  >
    <Layers size="1em" stroke-width={2.5} aria-hidden="true" />
    {#snippet popup()}
      {#if menu.isOpen}
        <fieldset class="list" id={LIST_ID} {@attach focusFirst}>
          <legend>Show on the minimap</legend>
          <ul>
            {#each layers as layer (layer.id)}
              {@const Icon = LAYER_ICONS[layer.id]}
              <li>
                <label for="minimap-layer-{layer.id}">
                  <Icon size="1em" aria-hidden="true" />
                  {layer.label}
                </label>
                <Switch id="minimap-layer-{layer.id}" checked={menu.shows(layer)} change={on => menu.show(layer, on)} />
              </li>
            {/each}
          </ul>
        </fieldset>
      {/if}
    {/snippet}
  </MinimapRimButton>
</div>

<style>
/* no box of its own: the rim button places itself on the ring */
.layers {
  display: contents;
}
.list {
  position: absolute;
  top: 0; /* its top edge level with the button's, beside it, off the ring */
  left: calc(100% + 8px);
  min-width: 180px;
  /* below the button's top (at most about 130 px down) and the screen's edge: scrolls on a phone held sideways */
  max-height: calc(100dvh - 146px);
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0;
  padding: 8px 10px 6px;
  border: 0;
  border-radius: 4px;
  background: #121816; /* opaque, as the pause menu is on a phone: the plates under it (money, Menu) never show through */
  color: var(--ink);
  font: 500 13px var(--body);
}
legend {
  float: left; /* keeps the legend inside the plate, as an ordinary first line */
  width: 100%;
  padding: 0 0 4px;
  color: var(--ink);
  opacity: 0.8;
  font-size: 12px;
}
ul {
  clear: both;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 32px;
}
label {
  display: flex;
  flex: 1; /* the whole row is the tap target */
  align-self: stretch;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
@media (pointer: coarse) {
  li {
    min-height: 44px;
  }
}
/* it comes in with a short fade and drop, and goes at once */
@media (prefers-reduced-motion: no-preference) {
  .list {
    transition:
      opacity 140ms ease-out,
      translate 140ms ease-out;
    @starting-style {
      opacity: 0;
      translate: 0 -4px;
    }
  }
}
</style>
