<!--
  The sound studio prototype (#581): the studio's window over a stand-in for the game, and a card beside it about the
  prototype. On a phone, or with "Show on a phone", the window is the drawer across the top.
-->
<script>
import Check from '@lucide/svelte/icons/check';
import ChevronLeft from '@lucide/svelte/icons/chevron-left';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
import Copy from '@lucide/svelte/icons/copy';
import Disc3 from '@lucide/svelte/icons/disc-3';
import Pin from '@lucide/svelte/icons/pin';
import Play from '@lucide/svelte/icons/play';
import Plus from '@lucide/svelte/icons/plus';
import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
import Square from '@lucide/svelte/icons/square';
import Undo2 from '@lucide/svelte/icons/undo-2';
import Volume2 from '@lucide/svelte/icons/volume-2';
import WandSparkles from '@lucide/svelte/icons/wand-sparkles';
import X from '@lucide/svelte/icons/x';
import { BOARDS } from '../boards.js';
import { GUIDE, GUIDE_PART } from '../guide.js';
import { RIG_KEYS } from '../rig.svelte.js';
import { SIMPLE_BOARDS } from '../simple.js';
import { CONTROL_STYLE, KEYS, MODE, PEDAL, SAVED, SIDE } from '../studio.svelte.js';
import Board from './Board.svelte';
import BoardTools from './BoardTools.svelte';
import Context from './Context.svelte';
import Help from './Help.svelte';
import Inputs from './Inputs.svelte';
import Mix from './Mix.svelte';
import Playback from './Playback.svelte';
import SavePopover from './SavePopover.svelte';
import Sequencer from './Sequencer.svelte';
import SequenceTools from './SequenceTools.svelte';
import Simple from './Simple.svelte';
import Strip from './Strip.svelte';
import Takes from './Takes.svelte';
import Transport from './Transport.svelte';

let { studio } = $props();

// every edit of a sound the car rig plays reaches it, the Game inputs strip open or folded: the snapshot reads the
// whole patch, so any change runs this again
$effect(() => {
  const id = studio.rigSoundId;
  if (id) studio.rig.follow(id, $state.snapshot(studio.patch));
});

/** each tab's main strip: its title, its help, and the line it shows when folded */
const MAIN = {
  [MODE.SIMPLE]: {
    title: 'Controls',
    help: 'controls',
    summary: s => `${s.isSynth && !s.simpleChanged ? 'the synth' : `${s.controls.length || 'its main'} controls`}`,
  },
  [MODE.BOARD]: {
    title: 'Modules',
    help: 'board',
    summary: s => `${Object.keys(s.patch.modules).length} modules · ${s.patch.wires.length} wires`,
  },
  [MODE.SEQUENCE]: {
    title: 'Lanes',
    help: 'sequence',
    summary: s => `${s.sequence.lanes.length} lanes · ${s.sequence.count} steps`,
  },
};
/** the phone's drawer: below this width a real phone gets it too */
const DRAWER_MAX_PX = 600;
const TABS = [
  { mode: MODE.SIMPLE, label: 'Simple', keys: KEYS.SIMPLE, what: 'tune the sound with sliders' },
  { mode: MODE.BOARD, label: 'Board', keys: KEYS.BOARD, what: 'build it from modules and cables' },
  { mode: MODE.SEQUENCE, label: 'Sequence', keys: KEYS.SEQUENCE, what: 'hear sounds together, in time' },
];
/** the Drive pedals on the keyboard */
const PEDAL_KEYS = { w: PEDAL.GAS, s: PEDAL.BRAKE, d: PEDAL.SLIDE };

let width = $state(1280);
let height = $state(800);
let phone = $state(false);
let closed = $state(false);
let drawer = $derived(phone || width <= DRAWER_MAX_PX);
/** the phone frame's screen and the bezel drawn around it (px), as studio.css's `.phone` has them */
const PHONE = { W: 390, H: 844, BEZEL: 10 };
/** the page's margin, and the room the full-height guide takes on a desktop (its 330 px and two margins), as in studio.css */
const MARGIN_PX = 12;
const DESKTOP_MIN_PX = 900;
const GUIDE_ROOM_PX = 330 + 2 * MARGIN_PX;
/** how much the phone frame shrinks to fit, bezel and all, with the page's margin round it: beside the guide on a desktop */
let fit = $derived.by(() => {
  const room = width - (width >= DESKTOP_MIN_PX ? GUIDE_ROOM_PX + MARGIN_PX : 2 * MARGIN_PX);
  const edge = 2 * PHONE.BEZEL;
  return Math.min(1, (height - 2 * MARGIN_PX - edge) / PHONE.H, (room - edge) / PHONE.W);
});

/** Drive's pedals, or the car rig's keys; true when the key was the rig's, so the studio's own keys leave it alone */
function pedalKey(e, down) {
  // on a Mac a key let go while Cmd is down sends no keyup: Cmd down lets every pedal go, so none sticks
  if (down && e.key === 'Meta') {
    studio.rig.letGo();
    for (const which of Object.values(PEDAL_KEYS)) studio.pedal(which, false);
    return false;
  }
  // a key let go always lets go, whatever is held or focused by then: W held, then Cmd pressed, mustn't drive on
  if (down && (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey)) return false;
  const key = e.key.toLowerCase();
  // Space on a focused menu opens it, as the studio's own keys leave it
  const rigKey = Object.hasOwn(RIG_KEYS, key) && !(down && key === ' ' && isPicking(e));
  if (studio.rig.running && rigKey) {
    // Space would otherwise play or stop, or click the focused button
    e.preventDefault();
    studio.rig.key(RIG_KEYS[key], down);
    return true;
  }
  const which = PEDAL_KEYS[key];
  if (which && !e.repeat) studio.pedal(which, down);
  return false;
}
/** the guide: the notes for the open tab, and the part pointed at or focused, whose note lights */
let guide = $derived(
  GUIDE.filter(
    part => part.modes.includes(studio.mode) && (!part.needsInputs || studio.usedInputs.length || studio.rig.running),
  ),
);
let guidePart = $state(null);
/** the lit note scrolls into the guide's view when the list is longer than the card */
const showLit = id => el => {
  if (guidePart === id) el.scrollIntoView({ block: 'nearest' });
};
function pointGuide(e) {
  guidePart = e.target.closest?.('[data-guide]')?.dataset.guide ?? null;
}
/** typing in a field (a name, a number of metres): the keys are the field's, not the studio's */
const isTyping = e =>
  !!e.target.matches?.(
    'textarea, input:not([type="range"], [type="checkbox"], [type="radio"]), [contenteditable="true"]',
  );
/** a focused menu: its letters jump through its options and Space opens it, so the studio leaves them alone */
const isPicking = e => !!e.target.matches?.('select');

/** the studio's keys (KEYS), from anywhere but a text field */
function studioKey(e) {
  if (isTyping(e) || e.altKey) return;
  const key = e.key.toLowerCase();
  if (isPicking(e) && !e.metaKey && !e.ctrlKey) return;
  if (e.metaKey || e.ctrlKey) {
    if (key === KEYS.UNDO.key) {
      e.preventDefault();
      if (e.shiftKey) studio.redo();
      else studio.undo();
    }
    return;
  }
  if (key === KEYS.PLAY.key) {
    // Space would otherwise click the focused button, or open a focused menu
    e.preventDefault();
    if (!e.repeat) studio.playStop();
  } else if (e.repeat) {
    return;
  } else if (key === KEYS.REPEAT.key) {
    if (!studio.patch.isLoop && studio.mode !== MODE.SEQUENCE) studio.toggleRepeat();
  } else if (key === KEYS.MUTATE.key) studio.mutate();
  else if (key === KEYS.LOOP.key && studio.mode !== MODE.SEQUENCE) studio.setLoop(!studio.patch.isLoop);
  else if (key === KEYS.TAKES.key) studio.playTakes();
  else if (key === KEYS.AB.key && studio.mode !== MODE.SEQUENCE) studio.toggleAB();
  else if (key === KEYS.SIMPLE.key) studio.switchMode(MODE.SIMPLE);
  else if (key === KEYS.BOARD.key) studio.switchMode(MODE.BOARD);
  else if (key === KEYS.SEQUENCE.key) studio.switchMode(MODE.SEQUENCE);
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
  onkeydown={e => {
    if (!pedalKey(e, true)) studioKey(e);
  }}
  onkeyup={e => pedalKey(e, false)}
  onblur={() => studio.rig.letGo()}
/>

<svelte:document onvisibilitychange={() => studio.rig.setHidden(document.hidden)} />

<div id="stage" class={{ phone }} style="--fit: {fit}">
  <div class="scene" aria-hidden="true"></div>
  <div class="pad" aria-hidden="true"></div>

  {#if !closed}
    <div
      class={[
        'win',
        {
          drawer,
          'board-mode': studio.mode === MODE.BOARD,
          'copy-blocked': studio.copyText,
          'controls-knob': studio.controlStyle === CONTROL_STYLE.KNOB,
        },
      ]}
      role="dialog"
      aria-labelledby="win-title"
      tabindex="-1"
      onpointerover={pointGuide}
      onfocusin={pointGuide}
      onpointerleave={() => (guidePart = null)}
    >
      <div class="title">
        <div class="tabs">
          <button type="button" aria-current="true">Sound studio</button><button type="button">Console</button>
        </div>
        <span class="name" id="win-title">Sound studio <span class="lab">lab</span></span>
        <label class="win-volume" title="Listening volume: how loud this page plays, not the sound’s own level">
          <Volume2 />
          <input
            type="range"
            min="0"
            max="100"
            aria-label="Listening volume"
            value={studio.volume}
            style="--p: {studio.volume / 100}"
            aria-valuetext="{studio.volume} %"
            oninput={e => studio.setVolume(Number(e.currentTarget.value))}
          >
        </label>
        <button
          class="icon"
          type="button"
          aria-label="Close"
          onclick={() => {
            studio.stop();
            closed = true;
          }}
        >
          <X />
        </button>
      </div>

      <div class="mode-tabs" role="tablist" aria-label="How to build the sound" data-guide={GUIDE_PART.TABS}>
        {#each TABS as tab (tab.mode)}
          <button
            type="button"
            role="tab"
            aria-selected={studio.mode === tab.mode}
            title="{tab.label}: {tab.what} ({tab.keys.label})"
            onclick={() => studio.switchMode(tab.mode)}
          >
            {tab.label}
            {#if tab.badge}
              <span class="lab">{tab.badge}</span>
            {/if}
          </button>
        {/each}
        <fieldset class="seg style-switch" aria-label="Controls as">
          <button
            type="button"
            aria-pressed={studio.controlStyle === CONTROL_STYLE.SLIDER}
            aria-label="Sliders"
            title="Show a sound’s knobs as sliders"
            onclick={() => studio.setControlStyle(CONTROL_STYLE.SLIDER)}
          >
            <SlidersHorizontal />
          </button>
          <button
            type="button"
            aria-pressed={studio.controlStyle === CONTROL_STYLE.KNOB}
            aria-label="Knobs"
            title="Show a sound’s knobs as knobs, as on a synth"
            onclick={() => studio.setControlStyle(CONTROL_STYLE.KNOB)}
          >
            <Disc3 />
          </button>
        </fieldset>
        <Help key="tabs" />
      </div>

      <div class="toolbar" data-guide={GUIDE_PART.SOUND}>
        <!-- the sound menu, with arrows to step through it as a synth's preset browser does: one outlined control, the
             arrows together on the right as a pager's, and the menu's own icon up and down so it doesn't echo them -->
        <div class="patch-pick">
          <span class="patch-menu">
            <select
              class="patch"
              aria-label={studio.isEdited ? 'Sound, edited' : 'Sound'}
              value={studio.boardId}
              onchange={e => studio.loadBoard(e.currentTarget.value)}
            >
              <optgroup label="Synth">
                {#each SIMPLE_BOARDS as board (board.id)}
                  <option value={board.id}>{board.name}</option>
                {/each}
              </optgroup>
              <optgroup label="In the game">
                {#each BOARDS.filter(b => b.isGame) as board (board.id)}
                  <option value={board.id}>{board.name}</option>
                {/each}
              </optgroup>
              <optgroup label="Rack drafts">
                {#each BOARDS.filter(b => !b.isGame) as board (board.id)}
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
            <!-- an editor's unsaved-changes dot: the sound changed since it was loaded or saved (the reset is by A | B) -->
            {#if studio.isEdited}
              <span class="edited-dot" title="Edited since it was loaded or saved"></span>
            {/if}
            <ChevronsUpDown class="patch-menu-icon" aria-hidden="true" />
          </span>
          <button
            class="btn step"
            type="button"
            aria-label="Previous sound"
            title="Previous sound"
            onclick={() => studio.stepSound(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            class="btn step"
            type="button"
            aria-label="Next sound"
            title="Next sound"
            onclick={() => studio.stepSound(1)}
          >
            <ChevronRight />
          </button>
        </div>
        <!-- there on every tab, off in Sequence (which plays several sounds), so the toolbar keeps its shape -->
        <fieldset class="seg ab wide" aria-label="Compare A and B" disabled={studio.mode === MODE.SEQUENCE}>
          <button
            type="button"
            aria-pressed={studio.abSide === SIDE.A}
            title="A: the reference, the sound as loaded until you keep another ({KEYS.AB.label} switches)"
            onclick={() => studio.abSide !== SIDE.A && studio.toggleAB()}
          >
            A
          </button>
          <button
            type="button"
            aria-pressed={studio.abSide === SIDE.B}
            title="B: your version ({KEYS.AB.label} switches)"
            onclick={() => studio.abSide !== SIDE.B && studio.toggleAB()}
          >
            B
          </button>
          <button
            type="button"
            class="ab-keep"
            aria-label="Keep this as A"
            title="Keep the sound you hear as A, the reference to compare with"
            onclick={() => studio.keepAsA()}
          >
            <Pin />
          </button>
          <!-- back to the sound as loaded or saved: beside A, which is that sound, and there whether or not it is
                 edited, so the row never shifts; the dot by the name says it is -->
          <button
            type="button"
            class="ab-revert"
            aria-label="Back to the sound as loaded"
            title={studio.isEdited
              ? 'Back to the sound as loaded or saved; Undo brings your edits back'
              : 'Nothing changed since it was loaded or saved'}
            disabled={!studio.isEdited}
            onclick={() => studio.revert()}
          >
            <RotateCcw />
          </button>
        </fieldset>
        <button
          class="btn wide"
          type="button"
          aria-label="New sound"
          title="New sound: a plain tone in Simple, an empty patch on the board"
          onclick={() => studio.newSound()}
        >
          <Plus />
        </button>
        <button
          class="btn wide copy"
          type="button"
          aria-label={studio.copied ? 'Copied' : 'Copy as code'}
          title="Copy the patch as code, to paste into a PR"
          onclick={() => studio.copy()}
        >
          {#if studio.copied}
            <Check />
          {:else}
            <Copy />
          {/if}
        </button>
        <SavePopover
          what="sound"
          items={studio.saved}
          currentName={studio.boardId.startsWith(SAVED)
            ? studio.boardId.slice(SAVED.length)
            : (studio.board?.name ?? '')}
          empty="Nothing saved yet. A sound is kept in this browser only: Copy it for a PR."
          onsave={name => studio.save(name)}
          onload={name => studio.loadSaved(name)}
          ondelete={name => studio.deleteSaved(name)}
        />
        <button
          class="btn primary phone-only"
          type="button"
          aria-label={studio.sounding ? 'Stop' : 'Play'}
          onclick={() => studio.playStop()}
        >
          {#if studio.sounding}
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
          disabled={!studio.canUndo}
          onclick={() => studio.undo()}
        >
          <Undo2 />
        </button>
      </div>

      <!-- how one sound plays and mixes: not the sequence's business, which plays several. The window's transport
           holds loop and the repeat pause; the phone's drawer has no transport, so it keeps them in a strip -->
      {#if studio.mode !== MODE.SEQUENCE}
        {#if drawer}
          <Playback {studio} />
        {/if}
        <Mix {studio} />
      {/if}
      <Context {studio} />
      {#if studio.usedInputs.length || studio.rig.running}
        <Inputs {studio} />
      {/if}
      <Strip
        title={MAIN[studio.mode].title}
        bind:open={studio.mainOpen}
        help={MAIN[studio.mode].help}
        class="main-strip"
      >
        {#snippet summary()}
          {MAIN[studio.mode].summary(studio)}
        {/snippet}
        {#snippet tools()}
          {#if studio.mode === MODE.BOARD}
            <BoardTools {studio} />
          {:else if studio.mode === MODE.SEQUENCE}
            <SequenceTools {studio} />
          {/if}
        {/snippet}
        <div
          class={['rack', { 'simple-rack': studio.mode === MODE.SIMPLE }]}
          data-guide={studio.mode === MODE.SIMPLE
            ? GUIDE_PART.SECTIONS
            : studio.mode === MODE.SEQUENCE
              ? GUIDE_PART.LANES
              : null}
        >
          {#if studio.mode === MODE.SIMPLE}
            <!-- the Controls strip's children: a stack of units, stepped in under its title -->
            <div class="rack-units"><Simple {studio} /></div>
          {:else if studio.mode === MODE.SEQUENCE}
            <Sequencer {studio} />
          {:else}
            <Board {studio} />
          {/if}
        </div>
      </Strip>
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

      {#if studio.takes}
        <Takes {studio} />
      {/if}
      <Transport {studio} />
      <!-- a confirmation floats over the window's foot and fades, so the footer keeps its line and nothing moves -->
      <p class={['toast', { shown: studio.toast }]} role="status">{studio.toast}</p>
      <p class="status" aria-live="polite" title={studio.status}>{studio.status}</p>
    </div>
  {/if}
</div>

<aside class="states" aria-label="Guide to the studio">
  <h1>Guide <span>· {TABS.find(t => t.mode === studio.mode)?.label}</span></h1>
  <p class="guide-lead">Point at a part of the studio to light its note here.</p>
  <dl class="guide">
    {#each guide as part (part.id)}
      <div class={{ now: guidePart === part.id }} {@attach showLit(part.id)}>
        <dt>{part.title}</dt>
        <dd>{part.text}</dd>
      </div>
    {/each}
  </dl>
  {#if closed}
    <button type="button" id="reopenBtn" onclick={() => (closed = false)}>Open the studio again</button>
  {/if}
  <button type="button" id="phoneBtn" aria-pressed={phone} onclick={() => (phone = !phone)}>
    Show on a phone (the drawer, 390 × 844)
  </button>
  <p class="note">
    A prototype of the studio from #581: every sound is built live in Web Audio, nothing recorded. Start quiet, as
    headphones are loud. README.md beside this file says what it leaves out.
  </p>
</aside>
