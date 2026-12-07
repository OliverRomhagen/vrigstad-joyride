<!--
  The Tone section's screen: it draws the wave the tone plays, and its foot is where you pick it, by name. The shape is
  in the screen, big enough to read, rather than drawn small on four buttons.
-->
<script>
import { WAVE } from '../kinds.js';
import { PICTURE, wavePath } from '../pictures.js';

let { choice, params, onpick } = $props();
const uid = $props.id();

/** each wave's name on the screen's foot, short enough for four in a row */
const NAMES = { [WAVE.SINE]: 'sine', [WAVE.TRIANGLE]: 'triangle', [WAVE.SAW]: 'saw', [WAVE.SQUARE]: 'square' };
let d = $derived(wavePath({ wave: params[choice.key] }));
</script>

<div class="sec-pic wave-pic">
  <svg viewBox="0 0 {PICTURE.W} {PICTURE.H}" preserveAspectRatio="none" aria-hidden="true">
    <path class="curve" {d} />
  </svg>
  <fieldset class="wave-pick" aria-labelledby="{uid}-label">
    <legend id="{uid}-label" class="sr">{choice.label}</legend>
    {#each choice.options as o (o)}
      <button type="button" aria-pressed={o === params[choice.key]} onclick={() => onpick(o)}>{NAMES[o] ?? o}</button>
    {/each}
  </fieldset>
</div>
