<!-- A sound parameter's control: a fader or a knob, as the viewer prefers (the switch in the tab row). -->
<script>
import { CONTROL_STYLE } from '../studio.svelte.js';
import Knob from './Knob.svelte';
import Slider from './Slider.svelte';

let { studio, label = '', ...control } = $props();
</script>

{#if studio.controlStyle === CONTROL_STYLE.KNOB}
  <Knob {label} {...control} />
{:else}
  <Slider {...control} />
{/if}
