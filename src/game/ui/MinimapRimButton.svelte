<script lang="ts" module>
/**
 * The places on the minimap's ring a button can sit, as the hour on a clock face it points to (0 at the top, clockwise,
 * in degrees): each button gets its own, so two never overlap. Zoom in and out sit above the layers list; the rest of the ring is
 * kept for the buttons the minimap will want (north up), clear of the street sign and the clock under the ring.
 */
export const RimSlot = {
  ZOOM_IN: { id: 'zoom-in', deg: 42 }, // about half past one; 46° or so apart, so a phone's 44 px targets don't overlap
  ZOOM_OUT: { id: 'zoom-out', deg: 88 }, // three
  LAYERS: { id: 'layers', deg: 135 }, // half past four
} as const;
export type RimSlot = (typeof RimSlot)[keyof typeof RimSlot];
</script>

<script lang="ts">
// A small round button on the minimap's ring (#mini-frame in the game's page), half over the frame, in the ring's own
// colour, so it reads as part of the minimap: placed by its slot's angle (`place`). The key that does the same sits on its edge
// as a small key cap, hidden on touch. `popup` is drawn beside it, anchored to it: a list it opens.
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';

interface Props extends Omit<HTMLButtonAttributes, 'type' | 'aria-keyshortcuts' | 'class' | 'children'> {
  place: RimSlot;
  /** the key that does the same, shown on the key cap and announced as its shortcut */
  key?: string;
  children: Snippet;
  popup?: Snippet;
}

const { place, key, children, popup, ...rest }: Props = $props();
</script>

<div class="rim" style:--deg="{place.deg}deg">
  <button {...rest} type="button" class="rim-button" aria-keyshortcuts={key}>
    {@render children()}
    {#if key}
      <kbd aria-hidden="true">{key}</kbd>
    {/if}
  </button>
  {@render popup?.()}
</div>

<style>
/* centred on the ring's border (the frame is the ring's box, its border 3 px): half over the map, half over the world */
.rim {
  --ring: calc(50% - 1.5px);
  position: absolute;
  left: calc(50% + sin(var(--deg)) * var(--ring));
  top: calc(50% - cos(var(--deg)) * var(--ring));
  translate: -50% -50%;
  pointer-events: auto; /* the HUD lets clicks through to the game; this is for us */
}
.rim-button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 3px solid var(--hud); /* the ring's own border, over its own fill: a darker edge, as the ring has */
  border-radius: 50%;
  background: var(--hud);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.45); /* a subtle inner shade: pressed into the frame */
  color: var(--ink);
  font-size: 16px;
  cursor: pointer;
}
.rim-button[aria-disabled="true"] {
  color: rgba(244, 241, 230, 0.4); /* at the end of its range, as the zoom's + and − are; still focusable */
  cursor: default;
}
.rim-button[aria-expanded="true"] {
  background: #121816;
}
.rim-button:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px #1a1a14; /* a dark halo, so the cream ring shows over a bright sky too */
}
@media (hover: hover) {
  .rim-button:hover:not([aria-disabled="true"]) {
    background: #121816;
  }
}
/* the key cap on its lower right edge, as small as the other plates' keys (12 px, the least ACCESSIBILITY.md allows) */
kbd {
  position: absolute;
  right: -7px;
  bottom: -6px;
  min-width: 10px;
  padding: 0 3px;
  border-radius: 3px;
  background: var(--ink);
  color: #161c1a;
  box-shadow: 0 0 0 1.5px #1a1a14;
  font: 700 12px / 14px var(--display);
  text-align: center;
}
@media (pointer: coarse) {
  .rim-button {
    font-size: 17px; /* the same 32 px button, over less of a phone's smaller map; the target round it is 44 px */
  }
  /* a finger-sized target round the smaller button */
  .rim-button::after {
    content: "";
    position: absolute;
    inset: -6px;
    border-radius: 50%;
  }
  kbd {
    display: none;
  }
}
</style>
