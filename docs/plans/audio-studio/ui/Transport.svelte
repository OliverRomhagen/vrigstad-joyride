<!--
  The transport: a player's deck of icon buttons as on Winamp or VLC (Play/Stop, Repeat with its pause, Loop), Play ×5
  for the variation, Mutate with its amount, the sound's length beside the scope, and Undo. Space plays and stops from
  anywhere; each button's tooltip names its key.
-->
<script>
import ChevronDown from '@lucide/svelte/icons/chevron-down';
import Dices from '@lucide/svelte/icons/dices';
import InfinityIcon from '@lucide/svelte/icons/infinity';
import Play from '@lucide/svelte/icons/play';
import Repeat from '@lucide/svelte/icons/repeat';
import Square from '@lucide/svelte/icons/square';
import Undo2 from '@lucide/svelte/icons/undo-2';
import { GUIDE_PART } from '../guide.js';
import { fmt } from '../logic.js';
import { KEYS, MODE, REPEAT_GAP_MAX_S, REPEAT_GAP_MIN_S, REPEAT_GAP_SCALE } from '../studio.svelte.js';
import Control from './Control.svelte';
import Help from './Help.svelte';
import MutateControl from './MutateControl.svelte';
import Scope from './Scope.svelte';

let { studio } = $props();
const uid = $props.id();

/** named pauses, as Mutate's amounts are */
const GAP_STEPS = [
  { label: 'Minigun', s: 0.02 },
  { label: 'Rapid', s: 0.1 },
  { label: 'Steady', s: 0.35 },
  { label: 'Slow', s: 1 },
  { label: 'Long', s: 3 },
];
const MS_PER_S = 1000;
/** a typed pause, in ms, kept inside the slider's range; anything that isn't a number leaves it as it was */
function typeGap(field) {
  const ms = Number(field.value);
  if (field.value !== '' && Number.isFinite(ms)) {
    studio.repeatGap = Math.min(REPEAT_GAP_MAX_S, Math.max(REPEAT_GAP_MIN_S, ms / MS_PER_S));
  }
  // show what it became: a clamped value, or the old one for text that wasn't a number
  field.value = String(Math.round(studio.repeatGap * MS_PER_S));
}
let inSequence = $derived(studio.mode === MODE.SEQUENCE);
let isLoop = $derived(studio.patch.isLoop);
</script>

<div class="transport">
  <fieldset class="deck" aria-label="Playback" data-guide={GUIDE_PART.DECK}>
    <!-- one button, as a media player's: Play when nothing goes on, Stop while something does. Its name says what a
         press does, so it takes no aria-pressed, which would read as a second, contradicting state -->
    <button
      class={['deck-btn', 'deck-play', { lit: studio.sounding }]}
      type="button"
      aria-label={studio.sounding ? 'Stop' : 'Play'}
      aria-keyshortcuts="Space"
      title="{studio.sounding ? 'Stop' : 'Play'} ({KEYS.PLAY.label})"
      onclick={() => studio.playStop()}
    >
      {#if studio.sounding}
        <Square />
      {:else}
        <Play />
      {/if}
    </button>
    <!-- always there, so the deck doesn't change between a loop and a one-shot -->
    <button
      class="deck-btn deck-with-more"
      type="button"
      id="repeatBtn"
      aria-label="Repeat"
      aria-pressed={studio.repeat}
      aria-keyshortcuts="R"
      disabled={isLoop || inSequence}
      title={inSequence
        ? 'The sequence plays again and again until Stop'
        : isLoop
          ? 'A loop plays until Stop'
          : `Repeat: play it again and again while you tune it, ${fmt(studio.repeatGap, 's')} apart (${KEYS.REPEAT.label})`}
      onclick={() => studio.toggleRepeat()}
    >
      <Repeat />
    </button>
    <button
      class="deck-btn deck-more"
      type="button"
      popovertarget="{uid}-gap"
      aria-label="Pause between repeats: {fmt(studio.repeatGap, 's')}"
      title="Pause between repeats"
      disabled={isLoop || inSequence}
      style="anchor-name: --{uid}-gap"
    >
      <ChevronDown />
    </button>
    <button
      class="deck-btn"
      type="button"
      aria-label="Loop"
      aria-pressed={isLoop}
      aria-keyshortcuts="L"
      disabled={inSequence}
      title={isLoop
        ? `A loop: it plays until Stop. Click for a one-shot (${KEYS.LOOP.label})`
        : `A one-shot: it plays once. Click to make it a loop (${KEYS.LOOP.label})`}
      onclick={() => studio.setLoop(!isLoop)}
    >
      <InfinityIcon />
    </button>
  </fieldset>
  <div id="{uid}-gap" popover="auto" class="help-pop mutate-pop gap-pop" style="position-anchor: --{uid}-gap">
    <p class="mutate-head">How long Repeat waits after the sound ends before it plays again</p>
    <div class="mutate-steps">
      {#each GAP_STEPS as step (step.label)}
        <button
          type="button"
          aria-pressed={Math.abs(studio.repeatGap - step.s) < 1e-6}
          onclick={() => (studio.repeatGap = step.s)}
        >
          {step.label}<span>{fmt(step.s, 's')}</span>
        </button>
      {/each}
    </div>
    <div class="knob gap-fine">
      <label for="{uid}-gap-c">exactly</label>
      <Control
        {studio}
        id="{uid}-gap-c"
        label="Pause between repeats"
        value={studio.repeatGap}
        scale={REPEAT_GAP_SCALE}
        text={fmt(studio.repeatGap, 's')}
        oninput={v => (studio.repeatGap = v)}
      />
      <span class="gap-type">
        <input
          type="number"
          inputmode="numeric"
          aria-label="Pause between repeats, in milliseconds"
          min={REPEAT_GAP_MIN_S * MS_PER_S}
          max={REPEAT_GAP_MAX_S * MS_PER_S}
          step="1"
          value={Math.round(studio.repeatGap * MS_PER_S)}
          onchange={e => typeGap(e.currentTarget)}
        >ms
      </span>
    </div>
  </div>
  <!-- varying the sound, not playing it: Play ×5 and Mutate joined in one quieter group, below the deck in weight -->
  <fieldset class="vary-group" aria-label="Vary the sound">
    <button
      class="btn takes-btn"
      data-guide={GUIDE_PART.TAKES}
      type="button"
      aria-keyshortcuts="V"
      disabled={inSequence}
      title={studio.varies
        ? `Play ×5: five plays in a row, each varied, to hear how much it changes (${KEYS.TAKES.label})`
        : 'Play ×5: nothing varies yet; turn up Variation, or a knob’s dice on the board'}
      onclick={() => studio.playTakes()}
    >
      <Dices />×5
    </button>
    <MutateControl {studio} />
  </fieldset>
  <span class="spacer"></span>
  <!-- the sound's length sits over the scope's corner, so the row keeps room for the deck and Mutate -->
  <span class="scope-wrap" data-guide={GUIDE_PART.METER}>
    <Scope {studio} />
    {#if !inSequence}
      <span class="length" title={isLoop ? 'A loop plays until Stop' : 'How long the sound lasts'}>
        {isLoop ? 'loop' : fmt(studio.length, 's')}
      </span>
    {/if}
  </span>
  <button
    class="btn"
    type="button"
    data-guide={GUIDE_PART.MUTATE}
    aria-label="Undo"
    aria-keyshortcuts="Control+Z Meta+Z"
    title="Undo: back one step ({KEYS.UNDO.label}; {KEYS.REDO.label} redoes)"
    disabled={!studio.canUndo}
    onclick={() => studio.undo()}
  >
    <Undo2 />
  </button>
  <!-- its help last, as every strip's is -->
  <Help key="transport" />
</div>
