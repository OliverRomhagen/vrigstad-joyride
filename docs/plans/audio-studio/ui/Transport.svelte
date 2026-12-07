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
import { fmt, TAPER } from '../logic.js';
import { KEYS, MODE, REPEAT_GAP_MAX_S } from '../studio.svelte.js';
import Control from './Control.svelte';
import Help from './Help.svelte';
import MutateControl from './MutateControl.svelte';
import Scope from './Scope.svelte';

let { studio } = $props();
const uid = $props.id();

const GAP = { min: 0, max: REPEAT_GAP_MAX_S, taper: TAPER.LINEAR, unit: 's' };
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
  <div id="{uid}-gap" popover="auto" class="help-pop gap-pop" style="position-anchor: --{uid}-gap">
    <p class="mutate-head">How long Repeat waits after the sound ends before it plays again</p>
    <div class="knob">
      <label for="{uid}-gap-c">pause</label>
      <Control
        {studio}
        id="{uid}-gap-c"
        label="Pause between repeats"
        value={studio.repeatGap}
        scale={GAP}
        text={fmt(studio.repeatGap, 's')}
        oninput={v => (studio.repeatGap = v)}
      />
      <output for="{uid}-gap-c">{fmt(studio.repeatGap, 's')}</output>
    </div>
  </div>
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
  <Help key="transport" />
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
</div>
