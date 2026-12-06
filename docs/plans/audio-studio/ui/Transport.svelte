<!-- Play, Repeat, Mutate with its amount, and Undo. -->
<script>
import Play from '@lucide/svelte/icons/play';
import Repeat from '@lucide/svelte/icons/repeat';
import Square from '@lucide/svelte/icons/square';
import Undo2 from '@lucide/svelte/icons/undo-2';
import WandSparkles from '@lucide/svelte/icons/wand-sparkles';
import Help from './Help.svelte';

let { studio } = $props();
</script>

<div class="transport">
  <button class="btn primary" type="button" onclick={() => studio.togglePlay()}>
    {#if studio.playing}
      <Square />Stop
    {:else}
      <Play />Play
    {/if}
  </button>
  {#if !studio.patch.isLoop}
    <button class="btn" type="button" id="repeatBtn" aria-pressed={studio.repeat} onclick={() => studio.toggleRepeat()}>
      <Repeat />Repeat
    </button>
  {/if}
  <button class="btn" type="button" onclick={() => studio.mutate()}><WandSparkles />Mutate</button>
  <label class="amount" title="How much Mutate changes: low nudges, 100 % is anything">
    <span class="sr">Mutate amount</span>
    <input type="range" min="1" max="100" step="1" bind:value={studio.amount} aria-valuetext="{studio.amount} %">
    <output>{studio.amount} %</output>
  </label>
  <Help key="transport" />
  <span class="spacer"></span>
  <button class="btn" type="button" disabled={!studio.undoStep} onclick={() => studio.undo()}><Undo2 />Undo</button>
</div>
