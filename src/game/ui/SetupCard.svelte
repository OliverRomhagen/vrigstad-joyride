<script lang="ts">
// A card for what a setup's hero field has picked (sim/mode-setup.ts SetupCard), under it: its name, what it is in a
// tag or two, and what it does as the garage's rows against what it is compared with. Lillebror's toy, with its
// build, against its own (rc-play.ts).
import type { SetupCard } from '#game/sim/mode-setup';
import StatRows from './StatRows.svelte';

const { card }: { card: SetupCard } = $props();
</script>

<div class="card">
  <div class="head">
    {#key card.label}
      <span class="name" lang={card.lang}>{card.label}</span>
    {/key}
    {#if card.traits?.length}
      <ul class="traits" aria-label="What it is">
        {#each card.traits as t (t)}
          <li>{t}</li>
        {/each}
      </ul>
    {/if}
  </div>
  {#if card.rows.length}
    {#if card.against}
      <p class="against">{card.against}</p>
    {/if}
    <StatRows rows={card.rows} />
  {/if}
</div>

<style>
.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 20px;
  padding: 16px 18px;
  border-radius: 3px;
  background: rgba(16, 22, 20, 0.6);
}
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 12px;
}
.name {
  font: 700 24px / 1.1 var(--display);
}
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
.against {
  margin: 0;
  font-size: 13px;
  color: var(--dim);
}
@media (prefers-reduced-motion: no-preference) {
  .name {
    animation: card-in 160ms ease-out;
  }
}
@keyframes card-in {
  from {
    opacity: 0;
    transform: translateY(3px);
  }
}
</style>
