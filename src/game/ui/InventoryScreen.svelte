<script lang="ts">
// The inventory screen (#713): what you own, with Hold or Stow on what can be in your hands. Draws what
// ../inventory-screen.svelte.ts says, and sends it what was pressed; the look follows the pause menu's.
import { INVENTORY_KEY, type InventoryScreen } from '../inventory-screen.svelte';

const { screen }: { screen: InventoryScreen } = $props();

// the first button takes focus as the screen opens, so the keyboard starts inside it
// (an attachment runs again when what it reads changes: here, isOpen)
function focusFirst(el: HTMLElement) {
  if (screen.isOpen) el.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
}
</script>

<div class="backdrop" role="dialog" aria-modal="true" aria-labelledby="inventory-t">
  <div class="plate card" {@attach focusFirst}>
    <h2 id="inventory-t">Bag</h2>
    {#if screen.rows.length}
      <ul>
        {#each screen.rows as row (row.id)}
          <li class={{ held: row.isHeld }}>
            <span class="name">{row.name}</span>
            {#if row.count !== null}
              <span class="count">{row.count}</span>
            {/if}
            {#if row.canHold}
              <!-- one button that changes its word, not two: a keyed row keeps it, so focus stays on it after a press -->
              <button type="button" class="act" onclick={() => (row.isHeld ? screen.stow() : screen.hold(row.id))}>
                {row.isHeld ? 'Stow' : 'Hold'}
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    {:else}
      <p class="empty">Nothing yet.</p>
    {/if}
    <p class="note" aria-live="polite">{screen.note}</p>
    <button type="button" class="close" onclick={() => screen.close()}>
      <kbd aria-hidden="true">{INVENTORY_KEY.LABEL}</kbd>Close
    </button>
  </div>
</div>

<style>
.backdrop {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(12, 18, 16, 0.55);
}
.card {
  box-sizing: border-box;
  width: min(100%, 340px);
  max-height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 16px 20px 20px;
  border-top: 6px solid var(--gold);
}
h2 {
  margin: 0 0 10px;
  font: 700 34px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
li {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 4px 0;
  border-bottom: 1px solid rgba(244, 241, 230, 0.12);
  font: 600 18px var(--display);
  letter-spacing: 0.03em;
}
.name {
  flex: 1;
}
li.held .name {
  color: var(--gold);
}
.count {
  font: 500 15px var(--body);
  font-variant-numeric: tabular-nums;
  color: var(--dim);
}
.act {
  padding: 4px 12px;
  border: 0;
  border-radius: 3px;
  background: rgba(244, 241, 230, 0.08);
  color: var(--ink);
  font: 600 15px var(--display);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
}
.empty {
  margin: 0;
  color: var(--dim);
}
.note {
  min-height: 1.4em;
  margin: 8px 0 0;
  font: 500 14px var(--body);
  color: var(--dim);
}
.close {
  margin-top: 10px;
  width: 100%;
  padding: 10px;
  border: 0;
  border-radius: 4px;
  background: var(--gold);
  color: #1a1a14;
  cursor: pointer;
  font: 700 20px var(--display);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.close kbd {
  display: inline-block;
  min-width: 16px;
  margin-right: 8px;
  padding: 0 4px;
  border-radius: 3px;
  background: #1a1a14;
  color: var(--gold);
  font: 700 15px var(--display);
}
.act:focus-visible,
.close:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 2px;
}
@media (hover: hover) {
  .act:hover {
    background: rgba(244, 241, 230, 0.16);
  }
}
@media (pointer: coarse) {
  .close kbd {
    display: none;
  }
  .act {
    min-height: 44px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .card {
    animation: rise 160ms ease-out;
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}
</style>
