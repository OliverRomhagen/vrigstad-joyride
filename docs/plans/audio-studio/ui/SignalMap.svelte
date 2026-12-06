<!--
  The patch at a glance: each chain of sound on one line, sources first, and under each module what moves its knobs,
  dashed. A name opens its module in the rack below.
-->
<script>
import ArrowRight from '@lucide/svelte/icons/arrow-right';
import { tick } from 'svelte';
import { OUT } from '../kinds.js';
import { looseControls, movers, signalLines } from '../logic.js';
import Help from './Help.svelte';

let { studio } = $props();
let lines = $derived(signalLines(studio.patch));
let loose = $derived(looseControls(studio.patch));

/** what moves a group of sources, each mover once */
const moversOf = names =>
  names
    .flatMap(n => movers(studio.patch, n))
    .filter((m, i, all) => all.findIndex(o => o.from === m.from && o.knob === m.knob) === i);

async function goto(name) {
  studio.open.add(name);
  await tick();
  const mod = document.querySelector(`.mod[data-mod="${CSS.escape(name)}"]`);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  mod?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  mod?.classList.add('target');
  setTimeout(() => mod?.classList.remove('target'), 1200);
}
</script>

{#snippet moverList(list)}
  {#each list as mover (`${mover.from}.${mover.knob}`)}
    <span class="map-mod">
      <button type="button" onclick={() => goto(mover.from)}>{mover.from}</button><span>{mover.knob}</span>
      {#if mover.by.length}
        <span>by {mover.by.join(', ')}</span>
      {/if}
    </span>
  {/each}
{/snippet}

{#if lines.length}
  <details class="map" open={studio.mapOpen} ontoggle={e => (studio.mapOpen = e.currentTarget.open)}>
    <summary>Signal map</summary>
    {#each lines as line, i (i)}
      <div class="map-line">
        {#if line.alts}
          <span class="map-node">
            {#each line.alts as name (name)}
              <button type="button" onclick={() => goto(name)}>{name}</button>
            {/each}
            {@render moverList(moversOf(line.alts))}
          </span>
        {:else}
          {#each line.nodes as name, j (name)}
            {#if j}
              <ArrowRight class="map-arrow" />
            {/if}
            <span class="map-node">
              <button type="button" onclick={() => goto(name)}>{name}</button>
              {@render moverList(movers(studio.patch, name))}
            </span>
          {/each}
        {/if}
        {#if line.end === OUT}
          <ArrowRight class="map-arrow" /><span class="ref out">out</span>
        {:else if line.end}
          <ArrowRight class="map-arrow" /><span class="ref">{line.end}</span>
        {:else}
          <span class="loose">goes nowhere</span>
        {/if}
        {#if line.also.length}
          <span class="ref">also into {line.also.join(', ')}</span>
        {/if}
      </div>
    {/each}
    {#if loose.length}
      <div class="map-line">
        <span class="loose">not wired:</span>
        {#each loose as name (name)}
          <button type="button" onclick={() => goto(name)}>{name}</button>
        {/each}
      </div>
    {/if}
    <p class="map-key">Sound flows left to right. Under a module: what moves its knobs. <Help key="map" /></p>
  </details>
{/if}
