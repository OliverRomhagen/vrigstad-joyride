<script lang="ts">
// The inventory screen (#713): what you own, one item to a slot in a grid. A press on an item you can hold puts it in
// your hands, a second press stows it; a press on an ostkaka eats one (#2819). Draws what ../inventory-screen.svelte.ts says, and sends it what was pressed; the
// look follows the pause menu's.
import CakeSlice from '@lucide/svelte/icons/cake-slice';
import Fish from '@lucide/svelte/icons/fish';
import Package from '@lucide/svelte/icons/package';
import Recycle from '@lucide/svelte/icons/recycle';
import { type Component, tick } from 'svelte';
import { CAT_TREAT } from '#game/cats';
import {
  CLOSE_KEY,
  EAT_KEY,
  INVENTORY_KEY,
  type InventoryRow,
  type InventoryScreen,
} from '#game/inventory-screen.svelte';
import { TOMBURK } from '#game/sim/cans';
import { OSTKAKA } from '#game/sim/drops';
import ScreenCard from './ScreenCard.svelte';

const { screen }: { screen: InventoryScreen } = $props();

/** Each item's picture, by its id, until icons are rendered from the items' models (#445); a box for the rest. */
const ICONS: Record<string, Component> = { [CAT_TREAT.id]: Fish, [OSTKAKA.id]: CakeSlice, [TOMBURK.id]: Recycle }; // the empty cans: what they're for
/** Slots in a row, and the fewest rows: a few empty slots show it's a bag. It has no limit: past these, it grows a row at a time. */
const COLUMNS = 5,
  MIN_ROWS = 3;

let hovered = $state<string | null>(null); // the item under the pointer
let focused = $state<string | null>(null); // the item the keyboard is on

const emptySlots = $derived(
  Array.from(
    { length: Math.max(COLUMNS * MIN_ROWS, Math.ceil(screen.rows.length / COLUMNS) * COLUMNS) - screen.rows.length },
    (_, i) => i,
  ),
);
// under the grid: the item under the pointer, else the one with focus; a screen reader has it from the slot already
const shownRow = $derived(screen.rows.find(r => r.id === (hovered ?? focused)));
const hint = $derived(shownRow ? describe(shownRow) : screen.rows.length ? '' : 'Nothing yet.');

/** A slot's name: the item, and how many for a counted one. Whether it's held is the button's pressed state. */
function nameOf(row: InventoryRow) {
  return row.count === null ? row.name : `${row.name} × ${row.count}`;
}

function describe(row: InventoryRow) {
  if (row.canEat) return `${nameOf(row)}: press to eat, or ${EAT_KEY.LABEL} in the game`;
  return row.isHeld ? `${nameOf(row)}: in your hands` : nameOf(row);
}

function focus(id: string) {
  focused = id;
  screen.clearNote(); // a refusal stays until the keyboard moves on, or the next press
}

// holding something that can't be held is refused by the command, whose answer shows under the grid
function press(row: InventoryRow, slot: HTMLElement) {
  if (row.canEat) eat(slot);
  else if (row.isHeld) screen.stow();
  else screen.hold(row.id);
}

// the last slice takes its slot with it: focus moves to the first one left, or the close button, not out of the screen
async function eat(slot: HTMLElement) {
  const card = slot.closest<HTMLElement>('[role="dialog"]');
  screen.eat();
  await tick();
  if (slot.isConnected || !card) return;
  const said = screen.note;
  hovered = null; // a slot that is gone gets no pointerleave
  focusFirst(card);
  screen.note = said; // moving focus clears it, as a move of your own does
}

// the first item, or the close button, takes focus as the screen opens, so the keyboard starts inside it
// (an attachment runs again when what it reads changes: here, isOpen)
function focusFirst(el: HTMLElement) {
  // closing hides the slot under a resting pointer without a pointerleave, so the hover is forgotten then
  if (!screen.isOpen) hovered = null;
  else
    (el.querySelector<HTMLElement>('.slot') ?? el.querySelector<HTMLElement>('.close'))?.focus({ preventScroll: true });
}
</script>

<ScreenCard
  title="Bag"
  titleId="inventory-t"
  closeLabel="Close"
  closeTitle="Close ({INVENTORY_KEY.LABEL} or {CLOSE_KEY.LABEL})"
  onclose={() => screen.close()}
  width={340}
  {focusFirst}
>
  <ul class="grid" style:--columns={COLUMNS}>
    {#each screen.rows as row (row.id)}
      {@const Icon = ICONS[row.id] ?? Package}
      <!-- one button per item, keyed, so focus stays on it after a press -->
      <li>
        <button
          type="button"
          class={{ slot: true, held: row.isHeld }}
          aria-label={row.canEat ? `Eat ${nameOf(row)}` : nameOf(row)}
          aria-pressed={row.canHold ? row.isHeld : undefined}
          onclick={e => press(row, e.currentTarget)}
          onpointerenter={() => (hovered = row.id)}
          onpointerleave={() => (hovered = null)}
          onfocus={() => focus(row.id)}
          onblur={() => (focused = null)}
        >
          <Icon size="28" aria-hidden="true" />
          {#if row.count !== null}
            <span class="count" aria-hidden="true">{row.count}</span>
          {/if}
        </button>
      </li>
    {/each}
    {#each emptySlots as slot (slot)}
      <li class="empty" aria-hidden="true"></li>
    {/each}
  </ul>
  <p class="caption">
    <span aria-live="polite">{screen.note}</span>
    {#if !screen.note}
      <span aria-hidden="true">{hint}</span>
    {/if}
  </p>
</ScreenCard>

<style>
.grid {
  display: grid;
  grid-template-columns: repeat(var(--columns), 1fr);
  gap: 4px;
  margin: 0 4px 0 0;
  padding: 0;
  list-style: none;
}
.grid li {
  aspect-ratio: 1;
}
.empty,
.slot {
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.28);
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
}
.slot {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  color: var(--ink);
  cursor: pointer;
}
.slot.held {
  color: var(--gold);
  box-shadow:
    inset 0 0 0 2px var(--gold),
    inset 0 2px 3px rgba(0, 0, 0, 0.35);
}
.count {
  position: absolute;
  right: 4px;
  bottom: 2px;
  font: 700 14px var(--display);
  font-variant-numeric: tabular-nums;
  text-shadow: 0 1px 0 rgba(0, 0, 0, 0.8);
}
.caption {
  min-height: 1.4em;
  margin: 8px 0 0;
  font: 500 14px var(--body);
  color: var(--dim);
}
.slot:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
@media (hover: hover) {
  .slot:hover {
    background: rgba(244, 241, 230, 0.1);
  }
}
@media (prefers-reduced-motion: no-preference) {
  .slot:active {
    transform: scale(0.95);
    transition: transform 80ms ease-out;
  }
}
</style>
