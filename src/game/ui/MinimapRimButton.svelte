<script lang="ts">
// A small round button on the minimap's ring (#mini-frame in the game's page), over the frame, in the ring's own colour,
// so it reads as part of the minimap: placed by its slot's angle (`place`, #game/minimap-rim, which also keeps the marks
// the HUD pins to the map's rim clear of it). The key that does the same sits on its edge as a small key cap, hidden on
// touch. `popup` is drawn beside it, anchored to it: a list it opens, or what it just did.
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import { RIM_OUT_PX, type RimSlot } from '#game/minimap-rim';

interface Props extends Omit<HTMLButtonAttributes, 'type' | 'aria-keyshortcuts' | 'class' | 'children'> {
  place: RimSlot;
  /** the key that does the same, shown on the key cap and announced as its shortcut */
  key?: string;
  children: Snippet;
  popup?: Snippet;
}

const { place, key, children, popup, ...rest }: Props = $props();

// a key as aria-keyshortcuts names it: there + joins keys, so the + key itself is Plus
const ARIA_PLUS = 'Plus';
const ariaKey = $derived(key === '+' ? ARIA_PLUS : key);
</script>

<div class="rim" style:--deg="{place.deg}deg" style:--out="{RIM_OUT_PX}px">
  <button {...rest} type="button" class="rim-button" aria-keyshortcuts={ariaKey}>
    {@render children()}
    {#if key}
      <kbd aria-hidden="true">{key}</kbd>
    {/if}
  </button>
  {@render popup?.()}
</div>

<style>
/* just past the middle of the ring's border (the frame is the ring's box, its border 3 px): over the frame, and more over
   the world than the map */
.rim {
  --ring: calc(50% - 1.5px + var(--out));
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
  width: 32px; /* RIM_BUTTON_PX (#game/minimap-rim), which the pinned marks keep clear of: keep the two in step */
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
.rim-button[aria-expanded="true"] {
  background: #121816;
}
/* nothing more to do this way (the zoom at the end of its range): greyed, though it keeps focus and still answers */
.rim-button[aria-disabled="true"] {
  color: rgba(244, 241, 230, 0.4);
  cursor: default;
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
