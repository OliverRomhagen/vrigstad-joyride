<script lang="ts">
// After Start, a quiet sign at the top right while an optional part still loads, such as the car models the first time
// their kind of car comes near (#542); and once, for a while, a part that failed and what the game does without it.
import LoaderCircle from '@lucide/svelte/icons/loader-circle';
import type { LoadingView } from './loading.svelte';

const { view }: { view: LoadingView } = $props();
</script>

<!-- a failure before Start waits for Start to show here (./loading.svelte.ts); the count changes with every model, so only a failure is announced, once -->
{#if view.signLine || (view.isStarted && view.failure)}
  <p class="plate loading-sign" aria-hidden={view.signLine ? 'true' : undefined}>
    {#if view.signLine}
      <span class="spin"><LoaderCircle size="1em" /></span>{view.signLine}
    {:else}
      {view.failure}
    {/if}
  </p>
{/if}
<p class="sr" role="status">{view.failure ?? ''}</p>

<style>
.loading-sign {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 4px 10px;
  font-size: 12px;
  color: rgba(244, 241, 230, 0.8); /* brighter than --dim: 4.5:1 on its see-through plate over a white sky */
  pointer-events: none;
}
.spin {
  display: inline-flex;
}
@media (prefers-reduced-motion: no-preference) {
  .spin {
    animation: spin 1s linear infinite;
  }
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  margin: 0;
}
@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}
</style>
