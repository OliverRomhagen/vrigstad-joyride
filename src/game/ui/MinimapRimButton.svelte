<script lang="ts">
// A small round button on the minimap's ring (#mini-frame in the game's page), over the frame, in the ring's own colour,
// so it reads as part of the minimap: placed by its slot (`place`, #game/minimap-rim, which also keeps the marks the HUD
// pins to the map's rim clear of it), at the angle the ring's measured size and the pointer give it. The key that does the same is in its tooltip and announced as its
// shortcut, not drawn: a key cap on each button crowds the ring. `popup` is drawn beside it, anchored to it: a list it opens, or what it just did.
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import { COARSE_POINTER, RIM_OUT_PX, RING_BORDER_PX, type RimSlot, ringPxOfBox, slotDeg } from '#game/minimap-rim';

interface Props extends Omit<HTMLButtonAttributes, 'type' | 'aria-keyshortcuts' | 'class' | 'children'> {
  place: RimSlot;
  /** the key that does the same, announced as its shortcut */
  key?: string;
  children: Snippet;
  popup?: Snippet;
}

const { place, key, children, popup, ...rest }: Props = $props();

// a key as aria-keyshortcuts names it: there + joins keys, so the + key itself is Plus
const ARIA_PLUS = 'Plus';
const ariaKey = $derived(key === '+' ? ARIA_PLUS : key);

// the ring's size and the pointer, as the HUD measures them for the marks: a pair's angle depends on both
const DESKTOP_RING_PX = 75.5; // until measured: the desktop minimap's
const RING_BOX = '#minimap-rim'; // the ring's box in the game's page, which the buttons are mounted in
let ringPx = $state(DESKTOP_RING_PX);
let forFinger = $state(false);
const deg = $derived(slotDeg(place, ringPx, forFinger));

// the ring's box is the one this is placed in (the minimap's rim, or the zoom's group the same size)
function measure(el: HTMLElement) {
  const win = el.ownerDocument.defaultView;
  const ring = el.offsetParent ?? el.closest(RING_BOX); // none while hidden: the rim itself, the same box
  const pointer = win?.matchMedia(COARSE_POINTER);
  const read = () => {
    forFinger = !!pointer?.matches;
    if (ring?.clientWidth) ringPx = ringPxOfBox(ring.clientWidth);
  };
  read();
  const sized = win?.ResizeObserver && ring ? new win.ResizeObserver(read) : null;
  if (ring) sized?.observe(ring);
  pointer?.addEventListener('change', read);
  return () => {
    sized?.disconnect();
    pointer?.removeEventListener('change', read);
  };
}
</script>

<div
  class="rim"
  style:--deg="{deg}deg"
  style:--out="{RIM_OUT_PX}px"
  style:--half-border="{RING_BORDER_PX / 2}px"
  {@attach measure}
>
  <button {...rest} type="button" class="rim-button" aria-keyshortcuts={ariaKey}>
    {@render children()}
  </button>
  {@render popup?.()}
</div>

<style>
/* on the ring's border (the frame is the ring's box, its border 3 px), so the ring runs through it */
.rim {
  --ring: calc(50% - var(--half-border) + var(--out)); /* ringPxOfBox (#game/minimap-rim) */
  position: absolute;
  left: calc(50% + sin(var(--deg)) * var(--ring));
  top: calc(50% - cos(var(--deg)) * var(--ring));
  translate: -50% -50%;
  pointer-events: auto; /* the HUD lets clicks through to the game; this is for us */
}
/* an open button's list over its neighbours on the ring: each .rim is a stacking context of its own (translate), so the
   one mounted later would paint over the list and take its taps */
.rim:has(> .rim-button[aria-expanded="true"]) {
  z-index: 1;
}
.rim-button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px; /* RIM_BUTTON_PX (#game/minimap-rim), which the pinned marks keep clear of: keep the two in step */
  height: 24px;
  padding: 0;
  border: 1px solid transparent; /* unseen, but drawn in forced colours (high contrast), where the shadows below are dropped */
  border-radius: 50%;
  /* solid, in the ring's colour where it crosses the map, with a faint light edge: a knob set into the frame, as a
     game's minimap buttons share its metal, not a see-through disc laid over it */
  background: radial-gradient(circle at 50% 35%, #2a3430, #161d1a 70%);
  box-shadow:
    inset 0 0 0 1px rgba(244, 241, 230, 0.22),
    0 1px 2px rgba(0, 0, 0, 0.4);
  color: var(--ink);
  font-size: 14px;
  cursor: pointer;
}
.rim-button[aria-expanded="true"] {
  background: #0e1311;
  box-shadow: inset 0 0 0 1px rgba(244, 241, 230, 0.5);
}
/* nothing more to do this way (the zoom at the end of its range): greyed, though it keeps focus and still answers */
.rim-button[aria-disabled="true"] {
  color: rgba(244, 241, 230, 0.4);
  cursor: default;
}
.rim-button:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
  box-shadow:
    inset 0 0 0 1px rgba(244, 241, 230, 0.5),
    0 0 0 4px #1a1a14; /* a dark halo, so the cream ring shows over a bright sky too */
}
/* a little more to hit than the 24 px knob shows, 30 px, up to the next button's (ZOOM_PAIR_PX.MOUSE) */
.rim-button::after {
  content: "";
  position: absolute;
  inset: -3px;
  border-radius: 50%;
}
@media (hover: hover) {
  .rim-button:hover:not([aria-disabled="true"], :focus-visible) {
    box-shadow:
      inset 0 0 0 1px rgba(244, 241, 230, 0.5),
      0 1px 2px rgba(0, 0, 0, 0.4);
  }
}
@media (pointer: coarse) {
  .rim-button {
    font-size: 15px; /* the same 24 px button, over less of a phone's smaller map; the target round it is 44 px */
  }
  .rim-button::after {
    inset: -10px; /* a finger-sized target, 44 px */
  }
}
</style>
