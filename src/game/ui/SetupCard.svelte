<script lang="ts">
// A card for what a setup's hero field has picked (sim/mode-setup.ts SetupCard), under it: its name, what it is in a
// tag or two, and what it does as the garage's rows against what it is compared with. Lillebror's toy, with its
// build, against its own (rc-play.ts).
import type { SetupCard } from '#game/sim/mode-setup';
import StatRows from './StatRows.svelte';
import Traits from './Traits.svelte';

const { card }: { card: SetupCard } = $props();
</script>

<div class="card">
  <div class="head">
    {#key card.label}
      <h4 class="name" lang={card.lang}>{card.label}</h4>
    {/key}
    {#if card.traits?.length}
      <Traits traits={card.traits} />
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
  margin: 0;
  font: 700 24px / 1.1 var(--display);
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
