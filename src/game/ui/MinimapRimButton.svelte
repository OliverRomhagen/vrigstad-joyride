<script lang="ts">
// A small round button on the minimap's ring, half over the frame, in the ring's own colour, so it reads as part of the
// minimap: at its slot's spot on the ring (`place`, ./MinimapRimSpot.svelte). The key that does the same sits on its
// edge as a small key cap, hidden on touch. `popup` is drawn beside it, anchored to it: a list it opens.
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import type { RimSlot } from '#game/minimap-rim';
import MinimapRimSpot from './MinimapRimSpot.svelte';

interface Props extends Omit<HTMLButtonAttributes, 'type' | 'aria-keyshortcuts' | 'class' | 'children'> {
  place: RimSlot;
  /** the key that does the same, shown on the key cap and announced as its shortcut */
  key?: string;
  children: Snippet;
  popup?: Snippet;
}

const { place, key, children, popup, ...rest }: Props = $props();
</script>

<MinimapRimSpot {place}>
  <button {...rest} type="button" class="rim-button" aria-keyshortcuts={key}>
    {@render children()}
    {#if key}
      <kbd aria-hidden="true">{key}</kbd>
    {/if}
  </button>
  {@render popup?.()}
</MinimapRimSpot>

<style>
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
.rim-button:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px #1a1a14; /* a dark halo, so the cream ring shows over a bright sky too */
}
@media (hover: hover) {
  .rim-button:hover {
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
