<!--
  The sound studio prototype (#581): the studio's window over a stand-in for the game, and a card beside it about the
  prototype. On a phone, or with "Show on a phone", the window is the drawer across the top.
-->
<script>
import Check from '@lucide/svelte/icons/check';
import Copy from '@lucide/svelte/icons/copy';
import Play from '@lucide/svelte/icons/play';
import Plus from '@lucide/svelte/icons/plus';
import Square from '@lucide/svelte/icons/square';
import Undo2 from '@lucide/svelte/icons/undo-2';
import WandSparkles from '@lucide/svelte/icons/wand-sparkles';
import X from '@lucide/svelte/icons/x';
import { BOARDS } from '../boards.js';
import { fmt } from '../logic.js';
import { SIMPLE_BOARDS } from '../simple.js';
import { MODE, SAVED } from '../studio.svelte.js';
import Board from './Board.svelte';
import Help from './Help.svelte';
import Inputs from './Inputs.svelte';
import Mix from './Mix.svelte';
import Rack from './Rack.svelte';
import SaveSound from './SaveSound.svelte';
import Simple from './Simple.svelte';
import Transport from './Transport.svelte';

let { studio } = $props();

/** the phone's drawer: below this width a real phone gets it too */
const DRAWER_MAX_PX = 600;
const TABS = [
  { mode: MODE.SIMPLE, label: 'Simple' },
  { mode: MODE.FULL, label: 'Full' },
  { mode: MODE.BOARD, label: 'Board', badge: 'early' },
];
/** the Drive pedals on the keyboard */
const PEDAL_KEYS = { w: 'gas', s: 'brake' };

let width = $state(1280);
let height = $state(800);
let phone = $state(false);
let closed = $state(false);
let drawer = $derived(phone || width <= DRAWER_MAX_PX);
let fit = $derived(Math.min(1, (height - 24) / 844, (width - 24) / 390));

function pedalKey(e, down) {
  const which = PEDAL_KEYS[e.key.toLowerCase()];
  if (!which || e.repeat || e.target.matches?.('textarea, input[type="text"]')) return;
  studio.pedal(which, down);
}
/** the code to copy by hand, when the browser refused the clipboard: focused and selected */
const selectAll = el => {
  el.focus();
  el.select();
};
</script>

<svelte:window
  bind:innerWidth={width}
  bind:innerHeight={height}
  onkeydown={e => pedalKey(e, true)}
  onkeyup={e => pedalKey(e, false)}
/>

<div id="stage" class={{ phone }} style="--fit: {fit}">
  <div class="scene" aria-hidden="true"></div>
  <div class="pad" aria-hidden="true"></div>

  {#if !closed}
    <div
      class={['win', { drawer, 'board-mode': studio.mode === MODE.BOARD, 'copy-blocked': studio.copyText }]}
      role="dialog"
      aria-labelledby="win-title"
    >
      <div class="title">
        <div class="tabs">
          <button type="button" aria-current="true">Sound studio</button><button type="button">Console</button>
        </div>
        <span class="name" id="win-title">Sound studio <span class="lab">lab</span></span>
        <button
          class="icon"
          type="button"
          aria-label="Close"
          onclick={() => {
            studio.stopAll();
            closed = true;
          }}
        >
          <X />
        </button>
      </div>

      <div class="mode-tabs" role="tablist" aria-label="How to build the sound">
        {#each TABS as tab (tab.mode)}
          <button
            type="button"
            role="tab"
            aria-selected={studio.mode === tab.mode}
            disabled={tab.mode === MODE.BOARD && drawer}
            title={tab.mode === MODE.BOARD && drawer ? 'The board needs a bigger screen than a phone' : ''}
            onclick={() => studio.switchMode(tab.mode)}
          >
            {tab.label}
            {#if tab.badge}
              <span class="lab">{tab.badge}</span>
            {/if}
          </button>
        {/each}
        <Help key="tabs" />
      </div>

      <div class="toolbar">
        <select
          class="patch"
          aria-label="Sound"
          value={studio.boardId}
          onchange={e => studio.loadBoard(e.currentTarget.value)}
        >
          <optgroup label="Synth">
            {#each SIMPLE_BOARDS as board (board.id)}
              <option value={board.id}>{board.name}</option>
            {/each}
          </optgroup>
          <optgroup label="Rack">
            {#each BOARDS as board (board.id)}
              <option value={board.id}>{board.name}</option>
            {/each}
          </optgroup>
          {#if studio.saved.length}
            <optgroup label="My sounds">
              {#each studio.saved as sound (sound.name)}
                <option value="{SAVED}{sound.name}">{sound.name}</option>
              {/each}
            </optgroup>
          {/if}
        </select>
        <button
          class="tag"
          type="button"
          aria-label="{studio.patch.isLoop ? 'Loop' : 'One-shot'}: switch to {studio.patch.isLoop
            ? 'one-shot'
            : 'loop'}"
          onclick={() => studio.toggleLoop()}
        >
          {studio.patch.isLoop ? 'Loop' : `One-shot · ${fmt(studio.length, 's')}`}
        </button>
        <button
          class="btn wide"
          type="button"
          aria-label="New sound"
          title="New sound: a plain tone in Simple, an empty patch in Full and on the board"
          onclick={() => studio.newSound()}
        >
          <Plus />
        </button>
        <button class="btn wide copy" type="button" onclick={() => studio.copy()}>
          {#if studio.copied}
            <Check />Copied
          {:else}
            <Copy />Copy
          {/if}
        </button>
        <SaveSound {studio} />
        <button
          class="btn primary phone-only"
          type="button"
          aria-label={studio.playing ? 'Stop' : 'Play'}
          onclick={() => studio.togglePlay()}
        >
          {#if studio.playing}
            <Square />
          {:else}
            <Play />
          {/if}
        </button>
        <button class="btn phone-only" type="button" aria-label="Mutate" onclick={() => studio.mutate()}>
          <WandSparkles />
        </button>
        <button
          class="btn phone-only"
          type="button"
          aria-label="Undo"
          disabled={!studio.undoStep}
          onclick={() => studio.undo()}
        >
          <Undo2 />
        </button>
      </div>

      <Mix {studio} />
      {#if studio.usedInputs.length}
        <Inputs {studio} />
      {/if}
      <div class="rack">
        {#if studio.mode === MODE.SIMPLE}
          <Simple {studio} />
        {:else if studio.mode === MODE.FULL}
          <Rack {studio} />
        {:else}
          <Board {studio} />
        {/if}
      </div>
      {#if studio.copyText}
        <div class="copybox">
          <textarea
            readonly
            aria-label="The patch as code: copy it by hand"
            value={studio.copyText}
            {@attach selectAll}
          ></textarea>
        </div>
      {/if}

      <Transport {studio} />
      <p class="status" aria-live="polite" title={studio.status}>{studio.status}</p>
      <div class="grip" aria-hidden="true"></div>
    </div>
  {/if}
</div>

<aside class="states" aria-label="About this prototype">
  <h1>Sound studio: prototype</h1>
  <p>
    The rack from #581, working: pick a board, press Play, turn the knobs. Every sound is built live in Web Audio from a
    patch, nothing recorded. Copy gives the patch as code for the game.
  </p>
  <label class="volume" for="volume">
    Volume
    <input
      id="volume"
      type="range"
      min="0"
      max="100"
      value={studio.volume}
      oninput={e => studio.setVolume(Number(e.currentTarget.value))}
    >
    <output for="volume">{studio.volume} %</output>
  </label>
  {#if closed}
    <button type="button" id="reopenBtn" onclick={() => (closed = false)}>Open the studio again</button>
  {/if}
  <button type="button" id="phoneBtn" aria-pressed={phone} onclick={() => (phone = !phone)}>
    Show on a phone (the drawer, 390 × 844)
  </button>
  <p class="note">
    Start quiet: a limiter catches what runs away, but headphones are loud. README.md beside this file says what the
    prototype leaves out.
  </p>
</aside>
