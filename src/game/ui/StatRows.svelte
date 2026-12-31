<script lang="ts">
// What a pick does, as the garage's rows side by side: each a label, its value (with what it changes to, better or
// worse) and a bar under them. Drawn by a loadout's plate (SetupLoadout) and a setup's card (SetupCard).
import ArrowRight from '@lucide/svelte/icons/arrow-right';
import type { WorkshopStat } from '#game/workshop';

const { rows }: { rows: readonly WorkshopStat[] } = $props();
// a row that changes says two values with an arrow between, so it takes a wider column: one a row on a phone
const changing = $derived(rows.some(r => r.from !== r.to));
</script>

<div class={['stats', { changing }]}>
  {#each rows as r (r.label)}
    {@const changed = r.from !== r.to}
    <div class="g-stat">
      <span>{r.label}</span>
      <div class="g-bar">
        <i class={r.better ? 'up' : 'down'} style:width="{Math.max(r.fromShare, r.toShare) * 100}%"></i>
        <i style:width="{Math.min(r.fromShare, r.toShare) * 100}%"></i>
      </div>
      <span class="g-val">
        {r.from}
        {#if changed}
          <em class={r.better ? 'up' : 'down'}>
            <ArrowRight size="1em" aria-hidden="true" /> {r.to}<span class="visually-hidden">
              ({r.better ? 'better' : 'worse'})</span
            >
          </em>
        {/if}
      </span>
    </div>
  {/each}
</div>

<style>
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px 16px;
}
.stats.changing {
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
}
/* the garage's rows, side by side: the label and value on a line, the bar under them */
.stats :global(.g-stat) {
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 3px 8px;
}
.stats :global(.g-bar) {
  grid-column: 1 / -1;
  grid-row: 2;
  height: 6px;
}
.stats :global(.g-stat > span:first-child) {
  font-size: 13px;
}
.stats :global(.g-val) {
  font-size: 12px;
  white-space: nowrap;
}
/* the arrow is an icon: a flex row keeps its middle level with the numbers */
.stats :global(.g-val),
.stats :global(.g-val em) {
  display: inline-flex;
  align-items: center;
  gap: 0.25em;
}
</style>
