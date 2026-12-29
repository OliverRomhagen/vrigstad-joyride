<script lang="ts">
// What a pick is, in a word or two each ('Auto', 'Flies', '2 guns'): tags in a row, as a loadout's item (SetupLoadout)
// and a setup's card (SetupCard) show them.
const { traits }: { traits: readonly string[] } = $props();
</script>

<ul class="traits" aria-label="What it is">
  {#each traits as t (t)}
    <li>{t}</li>
  {/each}
</ul>

<style>
.traits {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.traits li {
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(244, 241, 230, 0.1);
  font: 700 11px / 1.4 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
</style>
