<!--
  A knob's slider, spread over its range by its taper (a pitch on a log scale, a time on a cube), so the whole range is
  usable and the small values get room.
-->
<script>
import { fromShare, SLIDER_STEPS, toShare } from '../logic.js';

let { id, value, scale, text, disabled = false, oninput, onchange } = $props();
</script>

<input
  {id}
  type="range"
  min="0"
  max={SLIDER_STEPS}
  step="1"
  value={Math.round(toShare(value, scale) * SLIDER_STEPS)}
  aria-valuetext={text}
  {disabled}
  oninput={e => oninput(fromShare(Number(e.currentTarget.value) / SLIDER_STEPS, scale))}
  {onchange}
>
