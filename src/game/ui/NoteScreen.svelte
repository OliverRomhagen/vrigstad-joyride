<script lang="ts">
// A handwritten note open to read (../note-screen.svelte.ts): the paper, written in the hand of whoever pinned it up, or
// in print when the Handwriting setting is off, and under it the game's own buttons: what the note leads to, if
// anything, and putting it back. The note's words are Swedish, as people in the village write them; the buttons are the
// game's, in its interface type. The first is Gunnar's notice at Torget (sim/notes.ts).
import { NOTE_ACTION_KEY, NOTE_CLOSE_KEY, type NoteScreen } from '#game/note-screen.svelte';
import { HAND_FONT } from '#game/sim/notes';

const { screen }: { screen: NoteScreen } = $props();

const HEADING_ID = 'note-heading',
  TEXT_ID = 'note-text';

// the keyboard on the note itself as it opens, not on a button: Enter, one of the game's E keys, may have opened it,
// and the same key's press would click a button focused under it. Enter on the note takes its action; Tab reaches the buttons
const focusNote = (el: HTMLElement) => {
  el.focus();
};
</script>

{#if screen.note}
  {@const note = screen.note}
  <div
    class="backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby={HEADING_ID}
    aria-describedby={TEXT_ID}
    tabindex="-1"
    style:--hand="{HAND_FONT.WEIGHT} 1em '{HAND_FONT.FAMILY}', cursive"
    {@attach focusNote}
  >
    <article
      id={TEXT_ID}
      class="paper"
      class:print={!screen.handwritten}
      lang="sv"
      style:--paper={note.paper}
      style:--note-ink={note.ink}
    >
      <h2 id={HEADING_ID}>{note.heading}</h2>
      {#each note.lines as line, i (i)}
        <p>{line}</p>
      {/each}
      <p class="signed">{note.signed}</p>
    </article>
    <div class="buttons">
      {#if screen.action}
        <button type="button" class="act" aria-keyshortcuts="Enter" onclick={screen.act}>
          <kbd aria-hidden="true">{NOTE_ACTION_KEY.LABEL}</kbd>{screen.action.label}
        </button>
      {/if}
      <button type="button" aria-keyshortcuts="Escape" onclick={screen.close}>
        <kbd aria-hidden="true">{NOTE_CLOSE_KEY.LABEL}</kbd>Put it back
      </button>
    </div>
  </div>
{/if}

<style>
.backdrop {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: safe center; /* taller than the window, it scrolls from its top rather than cutting it off */
  gap: 18px;
  padding: 20px 16px calc(20px + env(safe-area-inset-bottom));
  background: rgba(12, 18, 16, 0.45);
  overflow-y: auto;
  outline: none; /* focused itself as it opens, for the keys: the buttons show the ring */
}
.paper {
  box-sizing: border-box;
  width: min(440px, 100%);
  padding: 22px 26px 18px;
  background: var(--paper);
  color: var(--note-ink);
  /* the writer's hand: Caveat's x-height is small, so it reads at 22 px about as Barlow does at 16 */
  font: var(--hand);
  font-size: 24px;
  line-height: 1.3;
  transform: rotate(-1deg);
  box-shadow:
    0 2px 6px rgba(0, 0, 0, 0.35),
    0 12px 28px rgba(0, 0, 0, 0.25);
}
.paper h2 {
  margin: 0 0 12px;
  font: inherit;
  font-size: 34px;
  line-height: 1.1;
  text-align: center;
  text-decoration: underline 2px;
  text-underline-offset: 6px;
}
.paper p {
  margin: 0;
}
.paper .signed {
  margin-top: 12px;
  text-align: right;
}
/* the Handwriting setting off: the same paper, in print */
.paper.print {
  font: 500 17px / 1.45 var(--body);
  transform: none; /* tilted letters are harder to read: print is for reading */
}
.paper.print h2 {
  font: 600 22px / 1.2 var(--display);
}
/* bigger on a big screen, not on a phone held sideways, which is wide but short */
@media (min-width: 760px) and (min-height: 520px) {
  .paper:not(.print) {
    font-size: 28px;
  }
  .paper:not(.print) h2 {
    font-size: 40px;
  }
}
.buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}
.buttons button {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid rgba(244, 241, 230, 0.35);
  border-radius: 4px;
  background: rgba(16, 22, 20, 0.92);
  color: var(--ink);
  font: 600 16px var(--display);
  cursor: pointer;
}
.buttons button:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
.buttons .act {
  border-color: var(--gold);
}
.buttons kbd {
  display: inline-block;
  margin-right: 8px;
  padding: 0 5px;
  border-radius: 3px;
  background: var(--ink);
  color: #161c1a;
  font: 700 13px var(--display);
}
@media (pointer: coarse) {
  .buttons kbd {
    display: none;
  }
}
@media (hover: hover) {
  .buttons button:hover {
    background: rgba(32, 42, 38, 0.95);
  }
}
@media (forced-colors: active) {
  .paper {
    background: Canvas;
    color: CanvasText;
    border: 1px solid CanvasText;
  }
}
/* the paper settles onto the screen; putting it back is quicker and goes nowhere */
@media (prefers-reduced-motion: no-preference) {
  .paper {
    transition:
      opacity 200ms ease-out,
      transform 200ms ease-out;
    @starting-style {
      opacity: 0;
      transform: translateY(10px) rotate(-2.5deg);
    }
  }
  .buttons {
    transition: opacity 200ms ease-out 100ms;
    @starting-style {
      opacity: 0;
    }
  }
}
</style>
