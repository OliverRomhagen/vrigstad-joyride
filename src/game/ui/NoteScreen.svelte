<script lang="ts">
// A handwritten note open to read (../note-screen.svelte.ts): the paper, written in the hand of whoever pinned it up, or
// in print when the Handwriting setting is off, and under it the game's own buttons: what the note leads to, if
// anything, and putting it back. The note's words are Swedish, as people in the village write them; the buttons are the
// game's, in its interface type. The first is Gunnar's notice at Torget (sim/notes.ts).
import { NOTE_ACTION_KEY, NOTE_CLOSE_KEY, type NoteScreen } from '#game/note-screen.svelte';
import { HAND_FONT, type OnPaper, PAPER_HEIGHT_PER_WIDTH, TARGET_LOOK } from '#game/sim/notes';

const { screen }: { screen: NoteScreen } = $props();

const HEADING_ID = 'note-heading',
  TEXT_ID = 'note-text';

// A shot target's holes in their strip: across as on the paper, and about the strip's middle as far apart as on the paper,
// in shares of the paper's width (cqi). The strip is tall enough for the group and its grey rings, and a little more.
const L = TARGET_LOOK,
  SHOTS_ROOM_CQI = 4;
const across = (p: OnPaper) => `${p.x * 100}%`;
const middleOf = (holes: readonly OnPaper[]) => holes.reduce((sum, h) => sum + h.y, 0) / holes.length;
const fromMiddle = (p: OnPaper, middle: number) => `calc(50% + ${(p.y - middle) * PAPER_HEIGHT_PER_WIDTH * 100}cqi)`;
const shotsHeight = (holes: readonly OnPaper[]) => {
  const ys = holes.map(h => h.y);
  return `${((Math.max(...ys) - Math.min(...ys)) * PAPER_HEIGHT_PER_WIDTH + 2 * L.WIPE_R) * 100 + SHOTS_ROOM_CQI}cqi`;
};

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
      class={['paper', { print: !screen.handwritten }]}
      lang="sv"
      style:--paper={note.paper}
      style:--note-ink={note.ink}
      style:--height-per-width={PAPER_HEIGHT_PER_WIDTH}
      style:--ring-step="{L.RING_STEP * 100}cqi"
      style:--rings={L.RINGS}
      style:--bull-rings={L.BULL_RINGS}
      style:--ring-line={L.LINE / L.RING_STEP}
      style:--hole-r="{L.HOLE_R * 100}cqi"
      style:--wipe="{(L.WIPE_R - L.HOLE_R) * 100}cqi"
    >
      <h2 id={HEADING_ID}>{note.heading}</h2>
      {#each note.lines as line, i (i)}
        <p>{line}</p>
      {/each}
      {#if note.onTarget}
        {@const target = note.onTarget}
        {@const middle = middleOf(target.holes)}
        <!-- the target it is written on the back of: its rings under the writing, its shots in a strip of their own, so
             none lands on a word. Nothing to a screen reader -->
        <div class="shots" aria-hidden="true" style:min-height={shotsHeight(target.holes)}>
          <span class="rings" style:left={across(target.bull)} style:top={fromMiddle(target.bull, middle)}></span>
          {#each target.holes as hole, i (i)}
            <span class="hole" style:left={across(hole)} style:top={fromMiddle(hole, middle)}></span>
          {/each}
        </div>
      {/if}
      <p class="signed">{note.signature}</p>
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
  container-type: inline-size; /* the target's rings and holes are measured in the paper's width */
  isolation: isolate; /* its rings go under its writing, not under the paper */
  overflow: hidden; /* the rings reach past its edges */
  flex-shrink: 0; /* a short window scrolls it, rather than squeezing it */
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: min(440px, 100%);
  /* at least A5 at its width, as on the board: taller with more to read. Not aspect-ratio, which a clipped box keeps to,
     cutting off what doesn't fit. Its width less the backdrop's padding, as below */
  min-height: calc(min(440px, 100vw - 32px) * var(--height-per-width));
  padding: 22px 26px 18px;
  background: var(--paper);
  color: var(--note-ink);
  /* the writer's hand: Caveat's x-height is small, so it reads at 24 px about as Barlow does at 16 */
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
  margin-top: auto; /* at the bottom, as written, with the paper's room above it */
  padding-top: 12px;
}
.paper .shots + .signed {
  margin-top: 0; /* the shots' strip takes the room */
  text-align: right;
}
/* the strip the shots went through, across the paper to its edges, taking the room above the signature */
.shots {
  position: relative;
  flex: 1;
  margin: 0 -26px;
}
/* the target's rings and black bull, faint through the paper from behind, under the writing */
.rings {
  position: absolute;
  z-index: -1;
  width: calc(2 * var(--rings) * var(--ring-step));
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background:
    radial-gradient(
      circle closest-side,
      rgba(0, 0, 0, 0.05) calc(100% * var(--bull-rings) / var(--rings)),
      transparent 0
    ),
    repeating-radial-gradient(
      circle closest-side,
      transparent 0 calc(100% / var(--rings) * (1 - var(--ring-line))) /* --ring-line: its share of a step */,
      rgba(0, 0, 0, 0.07) 0 calc(100% / var(--rings))
    );
}
.hole {
  position: absolute;
  width: calc(2 * var(--hole-r));
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: #2b1d10;
  box-shadow: 0 0 0 var(--wipe) rgba(70, 66, 60, 0.45); /* the grey a bullet wipes off round its hole */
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
  .rings {
    display: none;
  }
  .hole {
    background: CanvasText;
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
