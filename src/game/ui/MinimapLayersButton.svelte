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

// tells the store where the list and its button are, for presses outside and focus back
function attachView(root: HTMLElement) {
  const button = root.querySelector<HTMLElement>('.open');
  if (button) menu.attach({ root, button });
}

// opened from the keyboard, the first switch takes focus, so the keyboard starts inside the list; opened by a click or
// a tap, focus stays put, and the keys go on driving
function focusFirst(el: HTMLElement) {
  if (menu.focusList) el.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
}
</script>

<svelte:document onpointerdowncapture={e => menu.pressed(e.target)} />

<div class="layers" {@attach attachView} onfocusout={e => menu.focusMoved(e.relatedTarget)}>
  <button
    type="button"
    class="open"
    aria-label="Map layers"
    title="Map layers ({LAYERS_KEY.LABEL})"
    aria-keyshortcuts={LAYERS_KEY.LABEL}
    aria-expanded={menu.isOpen}
    aria-controls={menu.isOpen ? LIST_ID : undefined}
    onclick={e => menu.toggle(e.detail === 0)}
  >
    <kbd aria-hidden="true">{LAYERS_KEY.LABEL}</kbd><Layers size="1em" aria-hidden="true" />
  </button>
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
</div>

<style>
.layers {
  position: relative;
  pointer-events: auto; /* the HUD lets clicks through to the game; these are for us */
}
.open {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 30px;
  padding: 0 9px 0 6px;
  border: 0;
  border-radius: 15px;
  background: var(--hud);
  color: var(--ink); /* full cream: the plate is see-through, and the icon sits over a bright sky too */
  font-size: 16px;
  cursor: pointer;
}
.open[aria-expanded="true"] {
  background: rgba(16, 22, 20, 0.92);
}
.open:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px #1a1a14; /* a dark halo, so the cream ring shows over a bright sky too */
}
/* the key, as the other plates show theirs */
kbd {
  min-width: 16px;
  padding: 0 4px;
  border-radius: 3px;
  background: var(--ink);
  color: #161c1a;
  font: 700 12px var(--display);
  text-align: center;
}
@media (hover: hover) {
  .open:hover {
    background: rgba(16, 22, 20, 0.92);
  }
}
/* a finger-sized target */
@media (pointer: coarse) {
  .open {
    width: 44px;
    height: 44px;
    padding: 0;
    border-radius: 50%;
    font-size: 20px;
  }
  kbd {
    display: none;
  }
}
.list {
  position: absolute;
  top: 0;
  left: calc(100% + 6px);
  z-index: 1;
  min-width: 180px;
  /* below the button's top (at most about 132 px down) and the screen's edge: scrolls on a phone held sideways */
  max-height: calc(100dvh - 146px);
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0;
  padding: 8px 10px 6px;
  border: 0;
  border-radius: 4px;
  background: rgba(
    16,
    22,
    20,
    0.94
  ); /* nearly solid: the plates under it (money, Menu) mustn't show through its text */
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
