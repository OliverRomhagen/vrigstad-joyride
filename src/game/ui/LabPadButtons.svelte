<script lang="ts">
// The pickadoll lab's Fire and Aim, at the front of the touch pad. Fire is held, through the game's input; Aim stays on
// until it's pressed again. Styled with the pad's other buttons in index.html.
import type { LabHud, LabHudDeps } from './lab-hud.svelte';

const { hud, deps }: { hud: LabHud; deps: LabHudDeps } = $props();
</script>

<button type="button" id="p-fire" aria-keyshortcuts={deps.keys.fire} {@attach deps.holdTrigger}>Fire</button>
<button
  type="button"
  id="p-aim"
  aria-pressed={hud.isAimKept}
  aria-keyshortcuts={deps.keys.aim}
  onclick={deps.toggleAim}
>
  Aim
</button>
