<!--
  The transport, for the listen-tweak-listen loop: Play/Stop is its one big control (Space, from anywhere), then
  Repeat, Mutate with its amount, the scope and Undo, each with its key in its tooltip.
-->
<script>
import Play from '@lucide/svelte/icons/play';
import Repeat from '@lucide/svelte/icons/repeat';
import Square from '@lucide/svelte/icons/square';
import Undo2 from '@lucide/svelte/icons/undo-2';
import WandSparkles from '@lucide/svelte/icons/wand-sparkles';
import { KEYS } from '../studio.svelte.js';
import Help from './Help.svelte';
import Scope from './Scope.svelte';

let { studio } = $props();
</script>

<div class="transport">
  <button
    class="play-big"
    type="button"
    aria-label={studio.playing ? 'Stop' : 'Play'}
    aria-keyshortcuts="Space"
    title="{studio.playing ? 'Stop' : 'Play'} ({KEYS.PLAY.label})"
    onclick={() => studio.togglePlay()}
  >
    {#if studio.playing}
      <Square />
    {:else}
      <Play />
    {/if}
    <kbd>{KEYS.PLAY.label}</kbd>
  </button>
  <!-- always there, so the row doesn't jump between a loop and a one-shot -->
  <button
    class="btn"
    type="button"
    id="repeatBtn"
    aria-pressed={studio.repeat}
    aria-keyshortcuts="R"
    disabled={studio.patch.isLoop}
    title={studio.patch.isLoop
      ? 'A loop plays until Stop'
      : `Play a one-shot again and again while you tune it (${KEYS.REPEAT.label})`}
    onclick={() => studio.toggleRepeat()}
  >
    <Repeat />Repeat
  </button>
  <button
    class="btn"
    type="button"
    aria-keyshortcuts="M"
    title="Move every unlocked knob a little, up to the amount beside it ({KEYS.MUTATE.label})"
    onclick={() => studio.mutate()}
  >
    <WandSparkles />Mutate
  </button>
  <label class="amount" title="How much Mutate changes: low nudges, 100 % is anything">
    <span class="sr">Mutate amount</span>
    <input type="range" min="1" max="100" step="1" bind:value={studio.amount} aria-valuetext="{studio.amount} %">
    <output>{studio.amount} %</output>
  </label>
  <Help key="transport" />
  <span class="spacer"></span>
  <Scope {studio} />
  <button
    class="btn"
    type="button"
    aria-label="Undo"
    aria-keyshortcuts="Control+Z Meta+Z"
    title="Undo: back one step ({KEYS.UNDO.label})"
    disabled={!studio.undoStep}
    onclick={() => studio.undo()}
  >
    <Undo2 />
  </button>
</div>
