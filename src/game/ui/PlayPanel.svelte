<script lang="ts">
// The menu's Play tab (#1471): where you are and how you stand, read afresh each time the menu opens; then what you can
// do from here, Resume first; then your counts, which used to be HUD plates. Hearts and money stay on the HUD, controls
// are Help's, and what you've found is the atlas's (#1480).
import Car from '@lucide/svelte/icons/car';
import Clock from '@lucide/svelte/icons/clock';
import Fish from '@lucide/svelte/icons/fish';
import House from '@lucide/svelte/icons/house';
import MapPin from '@lucide/svelte/icons/map-pin';
import PawPrint from '@lucide/svelte/icons/paw-print';
import Play from '@lucide/svelte/icons/play';
import Siren from '@lucide/svelte/icons/siren';
import Ticket from '@lucide/svelte/icons/ticket';
import { fmtKr } from '#game/economy';
import type { MenuTabs, PlayCounts } from '#game/menu-tabs.svelte';

/** The game as it is when the menu opens. */
export interface PlayStatus {
  where: string;
  time: string;
  stars: number;
  /** you have a pet to call: the Pets action shows, on touch, where its plate folds into the menu */
  hasPets: boolean;
}

const {
  tabs,
  counts,
  status,
  resume,
  backToTorget,
  openPets,
}: {
  tabs: Pick<MenuTabs, 'opens'>;
  counts: PlayCounts;
  /** called with how many times the menu has opened, so it runs again on each: the game doesn't move while it's open */
  status: (opens: number) => PlayStatus;
  resume: () => void;
  backToTorget: () => void;
  /** null where the Pets plate stays on the HUD, as on a keyboard */
  openPets: (() => void) | null;
} = $props();

const now = $derived(status(tabs.opens));
const stars = $derived('★'.repeat(now.stars));
</script>

<!-- only once the menu has opened: the game's state isn't all made when the tab mounts, at startup -->
{#if tabs.opens > 0}
  <p class="status">
    <span><MapPin size="1em" aria-hidden="true" />{now.where}</span>
    <span><Clock size="1em" aria-hidden="true" />{now.time}</span>
    {#if now.stars > 0}
      <span class="wanted">
        <Siren size="1em" aria-hidden="true" /><span aria-hidden="true">{stars}</span>
        wanted{now.stars > 1 ? `, ${now.stars} stars` : ''}
      </span>
    {/if}
  </p>

  <div class="actions">
    <button type="button" class="action primary" onclick={resume}>
      <Play size="1em" aria-hidden="true" />Resume<kbd aria-hidden="true">Esc</kbd>
    </button>
    <button type="button" class="action" onclick={backToTorget}>
      <House size="1em" aria-hidden="true" />Back to Torget<kbd aria-hidden="true">R</kbd>
    </button>
    {#if openPets && now.hasPets}
      <button type="button" class="action" onclick={openPets}><PawPrint size="1em" aria-hidden="true" />Pets</button>
    {/if}
  </div>

  <ul class="counts">
    <li>
      <Car size="1.2em" aria-hidden="true" />
      {#if counts.stolen > 0}
        <b>{counts.stolen}</b><span>{counts.stolen === 1 ? 'car stolen' : 'cars stolen'}</span>
      {:else}
        <span>No cars yet</span>
      {/if}
    </li>
    {#if counts.trisslott}
      <li>
        <Ticket size="1.2em" aria-hidden="true" />
        <b>{counts.trisslott.won} of {counts.trisslott.bought}</b
        ><span>trisslotter won, {fmtKr(counts.trisslott.wonKr)}</span>
      </li>
    {/if}
    {#if counts.treats !== null}
      <li><Fish size="1.2em" aria-hidden="true" /><b>{counts.treats}</b><span>cat treats</span></li>
    {/if}
  </ul>
{/if}

<style>
.status {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 0 0 12px;
  color: var(--dim);
  font: 500 13px var(--body);
}
.status > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.wanted {
  color: var(--ink);
}
.actions {
  display: grid;
  gap: 8px;
}
.action {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: rgba(244, 241, 230, 0.08);
  color: var(--ink);
  font: 600 17px var(--display);
  letter-spacing: 0.03em;
  text-align: left;
  cursor: pointer;
}
.action kbd {
  margin-left: auto;
  font: 700 12px var(--display);
  opacity: 0.6;
}
/* a touch screen has no keys to name */
@media (pointer: coarse) {
  .action kbd {
    display: none;
  }
}
/* Resume first, outlined in gold: the way back, without shouting over the rest */
.primary {
  border-color: rgba(242, 194, 48, 0.7);
}
.action:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
@media (hover: hover) {
  .action:hover {
    background: rgba(244, 241, 230, 0.16);
  }
}
.counts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 8px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}
.counts li {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-rows: auto auto;
  column-gap: 8px;
  align-items: center;
  padding: 8px 10px;
  border-radius: 4px;
  background: rgba(244, 241, 230, 0.05);
  font: 500 12px var(--body);
  color: var(--dim);
}
.counts li > :global(svg) {
  grid-row: span 2;
  color: var(--gold);
}
.counts b {
  color: var(--ink);
  font: 700 18px var(--display);
}
</style>
