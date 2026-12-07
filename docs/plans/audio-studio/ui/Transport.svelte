<!--
  The transport: a player's deck of icon buttons (Play, Stop, Repeat) as on Winamp or VLC, Mutate with its amount,
  Play ×5 for the variation, the scope and Undo. Space plays and stops from anywhere; each button's tooltip names its key.
-->
<script>
import Dices from '@lucide/svelte/icons/dices';
import Play from '@lucide/svelte/icons/play';
import Repeat from '@lucide/svelte/icons/repeat';
import Square from '@lucide/svelte/icons/square';
import Undo2 from '@lucide/svelte/icons/undo-2';
import { KEYS, MODE } from '../studio.svelte.js';
import Help from './Help.svelte';
import MutateControl from './MutateControl.svelte';
import Scope from './Scope.svelte';

let { studio } = $props();
</script>

<div class="transport">
  <fieldset class="deck" aria-label="Playback">
    <button
      class={['deck-btn', 'deck-play', { lit: studio.playing }]}
      type="button"
      aria-label={studio.playing ? 'Play again from the top' : 'Play'}
      aria-keyshortcuts="Space"
      title="{studio.playing ? 'Play again from the top' : 'Play'} ({KEYS.PLAY.label} plays and stops)"
      onclick={() => studio.playButton()}
    >
      <Play />
    </button>
    <button
      class="deck-btn"
      type="button"
      aria-label="Stop"
      aria-keyshortcuts="Space"
      title="Stop ({KEYS.PLAY.label} plays and stops)"
      disabled={!studio.playing && !studio.repeat}
      onclick={() => studio.stop()}
    >
      <Square />
    </button>
    <!-- always there, so the deck doesn't change between a loop and a one-shot -->
    <button
      class="deck-btn"
      type="button"
      id="repeatBtn"
      aria-label="Repeat"
      aria-pressed={studio.repeat}
      aria-keyshortcuts="R"
      disabled={studio.patch.isLoop || studio.mode === MODE.SEQUENCE}
      title={studio.mode === MODE.SEQUENCE
        ? 'The sequence plays again and again until Stop'
        : studio.patch.isLoop
          ? 'A loop plays until Stop'
          : `Repeat: play it again and again while you tune it (${KEYS.REPEAT.label})`}
      onclick={() => studio.toggleRepeat()}
    >
      <Repeat />
    </button>
  </fieldset>
  <button
    class="btn takes-btn"
    type="button"
    aria-keyshortcuts="V"
    disabled={studio.mode === MODE.SEQUENCE}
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
