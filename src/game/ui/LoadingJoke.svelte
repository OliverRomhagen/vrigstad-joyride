<script lang="ts">
// The one row under Start while the game loads (#542): a joke, or a part that failed and what the game does without it.
// Start itself shows how far the load is (./StartFill.svelte). Once Start is ready the jokes stop, and the row names an
// optional part still loading, or stays empty, so Start never moves under a finger about to press it.
import type { LoadingView } from './loading.svelte';

const { view }: { view: LoadingView } = $props();
const READY_LINE = 'Ready to go'; // said, not shown: the button says Start
</script>

<div class="loading">
  <!-- a div, not p: the card's own p rule would set its spacing -->
  {#if view.failure}
    <div class="row line">{view.failure}</div>
  {:else if view.isStartReady}
    <div class="row joke" aria-hidden="true">{view.line}</div>
  {:else}
    <div class="row joke" aria-hidden="true">{view.joke}</div>
  {/if}
  <div class="sr" aria-live="polite">{view.isStartReady ? READY_LINE : ''}</div>
</div>

<style>
.loading {
  margin-top: 8px;
}
.row {
  font-size: 12px;
  line-height: 1.4;
  min-height: 1.4em;
  text-align: center;
  white-space: nowrap; /* one row, so a long joke on a narrow phone can't push the credits about */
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
