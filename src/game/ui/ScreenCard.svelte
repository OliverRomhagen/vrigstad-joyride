<script lang="ts">
// The frame a screen over the paused game shares (the bag, a mode's setup): the backdrop, the card with its gold edge,
// the title with a close button, a middle that scrolls and an optional foot that stays, so the title and the foot's
// buttons are in reach on a short screen. What goes in the middle and the foot is the screen's own. With a stage, the
// card docks to the right (to the bottom on a phone) and leaves the rest of the window clear, undimmed, for the game's
// own view of what is picked, with the stage's own controls over it.
import X from '@lucide/svelte/icons/x';
import type { Snippet } from 'svelte';

const {
  title,
  titleId,
  closeLabel,
  closeTitle,
  onclose,
  width,
  wideWidth = width,
  focusFirst,
  children,
  foot,
  stage,
}: {
  title: string;
  /** the title's id, which the dialog is labelled by */
  titleId: string;
  /** what the close button is called, and its tooltip with its key */
  closeLabel: string;
  closeTitle: string;
  onclose: () => void;
  /** the card's width (px), and from 760 px of window on (px) */
  width: number;
  wideWidth?: number;
  /** runs on the card as it opens, and again when what it reads changes: puts the keyboard inside */
  focusFirst: (el: HTMLElement) => void;
  children: Snippet;
  foot?: Snippet;
  /** drawn in the part of the window the docked card leaves clear, before the card in the page, so Tab meets it first */
  stage?: Snippet;
} = $props();
</script>

<div
  class={['backdrop', { docked: !!stage }]}
  role="dialog"
  aria-modal="true"
  aria-labelledby={titleId}
  style:--card-w="{width}px"
  style:--card-wide-w="{wideWidth}px"
>
  {#if stage}
    <div class="stage">{@render stage()}</div>
  {/if}
  <div class="plate card" {@attach focusFirst}>
    <div class="head">
      <h2 id={titleId}>{title}</h2>
      <button type="button" class="close" aria-label={closeLabel} title={closeTitle} onclick={onclose}>
        <X size="22" aria-hidden="true" />
      </button>
    </div>
    <div class="middle">{@render children()}</div>
    {#if foot}
      <div class="foot">{@render foot()}</div>
    {/if}
  </div>
</div>

<style>
.backdrop {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr); /* one cell the window's size, so the card's max-height is the window's */
  place-items: center;
  padding: 20px;
  background: rgba(12, 18, 16, 0.55);
}
.card {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: min(100%, var(--card-w));
  max-height: 100%;
  padding: 12px 16px 14px 20px;
  border-top: 6px solid var(--gold);
  /* as solid as the workshops' plates: a toast or the HUD under it would read through the HUD's own */
  background: rgba(16, 22, 20, 0.94);
  /* the card's colour, solid: what a drawing on it outlines its words with */
  --card-ink-bg: rgb(16, 22, 20);
}
@media (min-width: 760px) {
  .card {
    width: min(100%, var(--card-wide-w));
  }
}
/* docked: the stage takes what the card leaves, undimmed, with a shadow only along the card's edge. On a phone the
   card is the bottom of the window, as tall as it needs up to a little over half of it, and the stage what is over it */
.docked {
  grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
  place-items: stretch;
  padding: 0;
  background: none;
}
.docked .stage {
  position: relative;
  grid-area: 1 / 1;
  min-width: 0;
  min-height: 0;
}
.docked .card {
  grid-area: 2 / 1;
  width: 100%;
  max-height: 58dvh;
  border-radius: 0;
  box-shadow: 0 -12px 32px rgba(0, 0, 0, 0.35);
}
@media (min-width: 760px) {
  .docked {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr) min(var(--card-wide-w), 46%);
  }
  .docked .stage {
    grid-area: 1 / 1;
  }
  .docked .card {
    grid-area: 1 / 2;
    align-self: stretch;
    width: auto;
    max-height: none;
    border-top: 0;
    border-left: 6px solid var(--gold);
    box-shadow: -12px 0 32px rgba(0, 0, 0, 0.35);
  }
}
.head {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
h2 {
  margin: 0;
  font: 700 34px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: -0.02em;
}
/* the only part that scrolls; its padding keeps the focus outlines inside it */
.middle {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0 -8px 0 -4px;
  padding: 0 8px 4px 4px;
}
.foot {
  display: flex;
  flex: none;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 10px;
  box-shadow: 0 -8px 12px -10px rgba(0, 0, 0, 0.5);
}
.close {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: none;
  color: var(--dim);
  cursor: pointer;
}
.close:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
@media (hover: hover) {
  .close:hover {
    color: var(--ink);
  }
}
@media (pointer: coarse) {
  .close {
    width: 44px;
    height: 44px;
  }
}
/* a phone held upright: the card to the window's sides, as the pause menu does, as tall as what it holds */
@media (max-width: 560px) {
  .backdrop {
    padding: 0;
  }
  .card {
    width: 100%;
    border-radius: 0;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .card {
    animation: rise 160ms ease-out;
  }
  .docked .card {
    animation: dock 200ms ease-out;
  }
}
@keyframes dock {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}
</style>
