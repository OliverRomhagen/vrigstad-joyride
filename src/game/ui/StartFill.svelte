<script lang="ts">
// Start is the loader (#542): while the game loads, a gold fill sweeps across the button with the step it's on, drawn
// twice, cream over the empty part and dark over the filled part, so the words read wherever the edge crosses them.
// Once Start is ready it closes up with Start's own word at the button's own size, and then leaves the button itself,
// which looks the same. On a step that runs long, it shows the jokes in place of the step's line. The fill moves on the compositor (a transform), so it
// keeps creeping through a step that holds the page's thread, as the setup's last steps do.
import type { LoadingView } from './loading.svelte';

const { view }: { view: LoadingView } = $props();
const percent = $derived(Math.round(view.progress * 100));
const shift = $derived(`${(view.aim - 1) * 100}%`);
const back = $derived(`${(1 - view.aim) * 100}%`);
const READY_LINE = 'Ready to go'; // said, not shown: the button says Start
</script>

{#if view.isFillShown}
  <!-- a progressbar's children are presentational, so a screen reader hears the button's own text and this value, not the step -->
  <div
    class="start-fill"
    class:ready={view.isStartReady}
    aria-hidden={view.isStartReady ? 'true' : undefined}
    role="progressbar"
    aria-label="Loading Vrigstad"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={percent}
    aria-valuetext="{percent}%, {view.isStartReady || view.isStarting ? view.startLabel : view.stepLine}"
    style:--creep-ms="{view.aimMs}ms"
  >
    <span class="label"><span class="words">{view.startLabel}</span></span>
    <span class="fill" style:transform="translateX({shift})">
      <span class="label dark" style:transform="translateX({back})"><span class="words">{view.startLabel}</span></span>
    </span>
  </div>
{/if}
<div class="sr" aria-live="polite">{view.isStartReady ? READY_LINE : ''}</div>

<style>
.start-fill {
  position: absolute;
  inset: 0;
  border-radius: 4px;
  overflow: hidden;
  pointer-events: none; /* a press goes to Start under it, which keeps it (#870) */
  font: 700 16px var(--display);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.ready {
  font-size: 22px; /* Start's own, so the hand-off to the button underneath shows nothing */
}
.fill {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--gold);
  will-change: transform;
}
.label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 14px;
  color: var(--ink);
}
.words {
  /* the words themselves, not the flex box round them, so a line too long for a phone's button ends in an ellipsis */
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.dark {
  color: #1a1a14;
  will-change: transform;
}
/* a touch smaller on a phone, so the longest jokes fit a 390 px screen whole; narrower ones end in the ellipsis */
@media (max-width: 400px) {
  .start-fill:not(.ready) {
    font-size: 15px;
  }
  .start-fill:not(.ready) .label {
    padding: 0 10px;
  }
}
.ready > .label {
  visibility: hidden; /* the button under it is gold with its own Start already: only the closing fill shows */
}
@media (prefers-reduced-motion: no-preference) {
  /* both move with one timing, so the dark words stay under the light ones. A fast ease-out that is mostly there by a
     third of the way: a step that runs long on a slow phone still sees the fill move at first, and then creep */
  .fill,
  .dark {
    transition: transform var(--creep-ms) cubic-bezier(0.15, 0.7, 0.3, 1);
  }
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
/* High Contrast replaces every colour, which would show Start's own text under the label and lose the fill's edge:
   the system's own pair instead, the fill in Highlight */
@media (forced-colors: active) {
  .start-fill,
  .fill,
  .label {
    forced-color-adjust: none;
  }
  .label {
    color: ButtonText;
  }
  .fill {
    background: Highlight;
  }
  .dark {
    color: HighlightText;
  }
}
</style>
