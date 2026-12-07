<!--
  How the sound plays: a one-shot (once, and again with Repeat) or a loop (until Stop), its length, and the pause
  between repeats, which is what you set while listening and tweaking.
-->
<script>
import { fmt } from '../logic.js';
import { REPEAT_GAP_MAX_S } from '../studio.svelte.js';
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
    <label class="gap" for="{uid}-gap" title="How long Repeat waits after the sound ends before it plays again">
      pause
      <input
        id="{uid}-gap"
        type="range"
        min="0"
        max={REPEAT_GAP_MAX_S}
        step="0.05"
        bind:value={studio.repeatGap}
        style="--p: {studio.repeatGap / REPEAT_GAP_MAX_S}"
        aria-valuetext={fmt(studio.repeatGap, 's')}
      >
      <output for="{uid}-gap">{fmt(studio.repeatGap, 's')}</output>
    </label>
  {/if}
  <Help key="playback" />
</div>
