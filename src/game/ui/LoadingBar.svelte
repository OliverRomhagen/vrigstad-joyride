<script lang="ts">
// The start screen's loading (#542): a bar for what Start waits for, the line of what loads now and a joke under it.
// Once Start is ready the bar stays full, the line says so or names an optional part still loading, and the joke stops.
import type { LoadingView } from './loading.svelte';

const { view }: { view: LoadingView } = $props();
const percent = $derived(Math.round(view.progress * 100));
const READY_LINE = 'Ready to go'; // shown and said the same
</script>

<div class="loading">
  <!-- the same rows whether loading or ready, so Start never moves under a finger about to press it -->
  <div
    class="bar"
    role="progressbar"
    aria-label="Loading Vrigstad"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={percent}
    aria-hidden={view.isStartReady ? 'true' : undefined}
  >
    <span style:transform="scaleX({view.progress})"></span>
  </div>
  <!-- divs, not p: the card's own p rule would set their spacing -->
  <div class="row line">{view.line || READY_LINE}</div>
  {#if view.failure}
    <div class="row line">{view.failure}</div>
  {:else}
    <div class="row joke" aria-hidden="true">{view.joke}</div>
  {/if}
  <div class="sr" aria-live="polite">{view.isStartReady ? READY_LINE : ''}</div>
</div>

<style>
.loading {
  margin-top: 16px;
}
.bar {
  height: 4px;
  border-radius: 2px;
  background: rgba(244, 241, 230, 0.14);
  overflow: hidden;
}
.bar span {
  display: block;
  height: 100%;
  background: var(--gold);
  transform-origin: left;
}
@media (prefers-reduced-motion: no-preference) {
  .bar span {
    transition: transform 0.3s ease-out;
  }
}
.row {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 1.4;
  min-height: 1.4em;
  white-space: nowrap; /* one row each, so a long joke on a narrow phone can't push Start down */
  overflow: hidden;
  text-overflow: ellipsis;
}
.line {
  color: var(--ink);
}
.joke {
  color: var(--dim);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
