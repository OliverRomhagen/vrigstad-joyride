<!--
  A choice from a fixed set. Waves and filter types are a row of buttons, each drawing its shape, as synth plugins
  show them; any other set is a menu.
-->
<script module>
import { FILTER, WAVE } from '../kinds.js';

/** each shape as two periods in a 24 × 12 box, stroked in the text's colour */
const SHAPES = {
  [WAVE.SINE]: 'M0 6Q3 -2 6 6T12 6T18 6T24 6',
  [WAVE.TRIANGLE]: 'M0 6L3 1L9 11L15 1L21 11L24 6',
  [WAVE.SAW]: 'M0 11L8 1V11L16 1V11L24 1',
  [WAVE.SQUARE]: 'M0 11V1H6V11H12V1H18V11H24V1',
  [FILTER.LOWPASS]: 'M0 3H11Q16 3 19 11',
  [FILTER.HIGHPASS]: 'M5 11Q8 3 13 3H24',
  [FILTER.BANDPASS]: 'M2 11Q9 11 12 2Q15 11 22 11',
};
</script>

<script>
let { label, options, value, help = '', onpick } = $props();
const uid = $props.id();
let drawn = $derived(options.every(o => SHAPES[o]));
</script>

<div class="knob" title={help}>
  {#if drawn}
    <span class="label" id={uid}>{label}</span>
    <fieldset class="shapes" aria-labelledby={uid}>
      {#each options as o (o)}
        <button type="button" aria-pressed={o === value} aria-label={o} title={o} onclick={() => onpick(o)}>
          <svg viewBox="-1 -1 26 14" aria-hidden="true"><path d={SHAPES[o]} /></svg>
        </button>
      {/each}
    </fieldset>
  {:else}
    <label for={uid}>{label}</label>
    <select class="choice" id={uid} {value} onchange={e => onpick(e.currentTarget.value)}>
      {#each options as o (o)}
        <option value={o}>{o}</option>
      {/each}
    </select>
  {/if}
</div>
