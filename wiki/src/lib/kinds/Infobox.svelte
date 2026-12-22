<!-- An entry's infobox, by its kind: what the lore index's `hasInfobox` says it has to show. A new kind in lore-index.ts gets
     its branch here, or this file fails to compile. -->
<script lang="ts">
import type { GameFact } from '../game-tables';
import type { Entry } from '../lore-index';
import Character from './Character.svelte';
import Facts from './Facts.svelte';
import Place from './Place.svelte';

// `facts`: the page's facts from the game (its frontmatter's `facts`), listed first
let { entry, facts = [] }: { entry: Entry; facts?: readonly GameFact[] } = $props();

// a note's infobox holds only its facts. It takes only 'note': a kind added to lore-index.ts with no branch below fails to compile here.
const noInfobox = (_kind: 'note') => '';
</script>

<aside aria-label="{entry.title} at a glance">
  {#if entry.kind === 'place' && entry.position}
    <Place title={entry.title} position={entry.position} start={entry.start} {facts} />
  {:else}
    <Facts {facts} />
    {#if entry.kind === 'character' || entry.kind === 'animal'}
      {#if entry.model}
        <Character title={entry.title} model={entry.model} />
      {/if}
    {:else if entry.kind !== 'place'}
      {noInfobox(entry.kind)}
    {/if}
  {/if}
</aside>

<style>
aside {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 10px 10px 14px;
  background: var(--panel);
  border: 1.5px solid var(--ink);
  /* concentric with the map's and the model's frames inside it: their 8px, the 10px between, and this border */
  border-radius: calc(8px + 10px + 1.5px);
  box-shadow: var(--ink-lift);
}
</style>
