<script lang="ts">
// The menu's Play tab (#1471): this run's counts, which used to be HUD plates, then where you can go from here. Where
// you are and how you stand is its line in the menu's header, and Resume sits at the foot of the tabs. Hearts and money
// stay on the HUD, the controls are Help's, and what you've found is the atlas's (#1480).
import Car from '@lucide/svelte/icons/car';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import Fish from '@lucide/svelte/icons/fish';
import House from '@lucide/svelte/icons/house';
import PawPrint from '@lucide/svelte/icons/paw-print';
import Ticket from '@lucide/svelte/icons/ticket';
import { fmtKr } from '#game/economy';
import type { MenuTabs, PlayCounts } from '#game/menu-tabs.svelte';

const {
  tabs,
  counts,
  hasPets,
  backToTorget,
  openPets,
}: {
  tabs: Pick<MenuTabs, 'opens'>;
  counts: PlayCounts;
  /** called with how many times the menu has opened, so it's asked again on each: whether you have a pet to call */
  hasPets: (opens: number) => boolean;
  backToTorget: () => void;
  /** null where the Pets plate stays on the HUD, as on a keyboard */
  openPets: (() => void) | null;
} = $props();
</script>

<!-- only once the menu has opened: the game's state isn't all made when the tab mounts, at startup -->
{#if tabs.opens > 0}
  <section aria-labelledby="play-run">
    <h3 id="play-run">This run</h3>
    <ul class="counts">
      <li>
        <Car aria-hidden="true" />
        {#if counts.stolen > 0}
          <b>{counts.stolen}</b><span>{counts.stolen === 1 ? 'car stolen' : 'cars stolen'}</span>
        {:else}
          <span>No cars stolen yet</span>
        {/if}
      </li>
      {#if counts.trisslott}
        <li>
          <Ticket aria-hidden="true" />
          <b>{counts.trisslott.won}/{counts.trisslott.bought}</b>
          <span>trisslotter won, {fmtKr(counts.trisslott.wonKr)}</span>
        </li>
      {/if}
      {#if counts.treats !== null}
        <li><Fish aria-hidden="true" /><b>{counts.treats}</b><span>cat treats</span></li>
      {/if}
    </ul>
  </section>

  <section aria-labelledby="play-go">
    <h3 id="play-go">Go</h3>
    <div class="rows">
      <button type="button" onclick={backToTorget}>
        <House aria-hidden="true" /><span>Back to Torget</span><kbd aria-hidden="true">R</kbd>
        <ChevronRight class="go" aria-hidden="true" />
      </button>
      {#if openPets && hasPets(tabs.opens)}
        <button type="button" onclick={openPets}>
          <PawPrint aria-hidden="true" /><span>Call your pets</span><ChevronRight class="go" aria-hidden="true" />
        </button>
      {/if}
    </div>
  </section>
{/if}

<style>
section + section {
  margin-top: 24px; /* twice the room between groups as within them */
}
h3 {
  margin: 0 0 10px;
  color: var(--dim);
  font: 600 12px var(--display);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.counts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.counts li {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 10px;
  padding: 12px;
  border-radius: 10px;
  background: rgba(244, 241, 230, 0.05);
  color: var(--dim);
  font: 500 12px / 1.3 var(--body);
}
.counts li :global(svg) {
  grid-row: span 2;
  width: 22px;
  height: 22px;
  stroke-width: 1.75;
  color: var(--gold);
}
.counts b {
  color: var(--ink);
  font: 700 22px / 1 var(--display);
  font-variant-numeric: tabular-nums;
}
.rows {
  display: grid;
  gap: 4px;
}
.rows button {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 0 10px 0 12px;
  border: 0;
  border-radius: 10px;
  background: rgba(244, 241, 230, 0.05);
  color: var(--ink);
  font: 600 16px var(--display);
  letter-spacing: 0.03em;
  text-align: left;
  cursor: pointer;
}
.rows button :global(svg) {
  flex: none;
  width: 18px;
  height: 18px;
  stroke-width: 1.75;
}
.rows span {
  flex: 1;
}
.rows kbd {
  font: 700 11px var(--display);
  color: var(--dim);
}
.rows :global(.go) {
  color: var(--dim);
}
.rows button:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: no-preference) {
  .rows button {
    transition:
      scale 0.15s ease-out,
      background-color 0.15s ease-out;
  }
  .rows button:active {
    scale: 0.97;
  }
}
@media (hover: hover) {
  .rows button:hover {
    background: rgba(244, 241, 230, 0.09);
  }
}
/* a touch screen has no keys to name */
@media (pointer: coarse) {
  .rows kbd {
    display: none;
  }
}
</style>
