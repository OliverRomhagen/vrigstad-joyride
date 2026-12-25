<script lang="ts">
// A plate in the HUD: a button that shows the key doing the same thing, then what it's for (an icon, a name). For every
// HUD plate as the HUD moves to Svelte (#51); the weapon and ammo plates are the first. The look, `.plate` and its
// `kbd`, is in the game's page, which the plates still in plain DOM (the menu, the pets) share. Every other attribute and
// event passes through to the button, and `class` adds to `plate`.
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';

interface Props extends Omit<HTMLButtonAttributes, 'type' | 'aria-keyshortcuts'> {
  key: string; // the key that does the same, shown on the plate and announced as its shortcut
  children: Snippet;
}

const { key, class: className, children, ...rest }: Props = $props();
</script>

<button {...rest} type="button" class={['plate', className]} aria-keyshortcuts={key}>
  <kbd aria-hidden="true">{key}</kbd>{@render children()}
</button>
