<!-- The facts at the top of an infobox: a label and its value a line each, such as when a place is open. The list never
     changes in the page, and two facts can share a label, so its each block has no key. -->
<script lang="ts">
import type { GameFact } from '../game-tables';

let { facts }: { facts: readonly GameFact[] } = $props();
</script>

{#if facts.length}
  <dl>
    {#each facts as { label, value }}
      <div>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    {/each}
  </dl>
{/if}

<style>
dl {
  margin: 0;
  padding: 0 4px;
  font-size: 0.9375rem;
}
dl div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
  border-bottom: 1px solid var(--line);
}
dt {
  font: 600 0.875rem var(--font);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}
dd {
  margin: 0;
  text-align: right;
  text-wrap: pretty; /* a long value, such as where a place is, breaks without a lone last word */
  font-variant-numeric: tabular-nums; /* opening hours one under the other, digit for digit */
}
</style>
