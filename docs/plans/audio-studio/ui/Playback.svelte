<!--
  How the sound plays: a one-shot (once, and again with Repeat) or a loop (until Stop), its length, and the pause
  between repeats, which is what you set while listening and tweaking.
-->
<script>
import { fmt } from '../logic.js';
import { REPEAT_GAP_SCALE } from '../studio.svelte.js';
import Control from './Control.svelte';
import Help from './Help.svelte';

let { studio } = $props();
const uid = $props.id();
</script>

<div class="playback-bar">
  <fieldset class="seg" aria-label="How it plays">
    <button
      type="button"
      aria-pressed={!studio.patch.isLoop}
      title="Plays once (L switches)"
      onclick={() => studio.setLoop(false)}
    >
      One-shot
    </button>
    <button
      type="button"
      aria-pressed={studio.patch.isLoop}
      title="Plays until Stop (L switches)"
      onclick={() => studio.setLoop(true)}
    >
      Loop
    </button>
  </fieldset>
  {#if studio.patch.isLoop}
    <span class="playback-note">plays until Stop, its envelopes held</span>
  {:else}
    <span class="playback-note">{fmt(studio.length, 's')} long</span>
    <!-- the same log scale as the deck's pause, so both agree on a minigun's few milliseconds -->
    <span class="gap" title="How long Repeat waits after the sound ends before it plays again">
      <label for="{uid}-gap">pause</label>
      <Control
        {studio}
        id="{uid}-gap"
        label="Pause between repeats"
        value={studio.repeatGap}
        scale={REPEAT_GAP_SCALE}
        text={fmt(studio.repeatGap, 's')}
        oninput={v => (studio.repeatGap = v)}
      />
      <output for="{uid}-gap">{fmt(studio.repeatGap, 's')}</output>
    </span>
  {/if}
  <Help key="playback" />
</div>
