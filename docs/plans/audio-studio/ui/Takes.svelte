<!--
  Play ×5's takes: one button per roll of the variation, lit while it plays. Clicking one plays it again and picks it;
  Keep makes the picked take the sound.
-->
<script>
import Check from '@lucide/svelte/icons/check';
import X from '@lucide/svelte/icons/x';

let { studio } = $props();
</script>

<div class="takes">
  <span class="takes-label">Takes</span>
  <fieldset class="takes-list" aria-label="Takes of the variation">
    {#each studio.takes as _take, i (i)}
      <button
        type="button"
        class={['take', { now: studio.takeNow === i }]}
        aria-pressed={studio.takePicked === i}
        aria-label="Take {i + 1}"
        title="Hear take {i + 1} again"
        onclick={() => studio.playTake(i)}
      >
        {i + 1}
      </button>
    {/each}
  </fieldset>
  <button
    class="btn"
    type="button"
    disabled={studio.takePicked < 0}
    title={studio.takePicked < 0 ? 'Pick a take first' : `Make take ${studio.takePicked + 1} the sound`}
    onclick={() => studio.keepTake()}
  >
    <Check />Keep
  </button>
  <span class="spacer"></span>
  <button class="icon" type="button" aria-label="Close the takes" title="Close" onclick={() => studio.closeTakes()}>
    <X />
  </button>
</div>
