<!--
  The small picture over a Simple section, drawn from the synth's settings as they are: the volume's envelope, the
  pitch bend, the tone's wave, the filter's curve (with where the sweep starts it), the wobble, or the echo's repeats. Decoration for
  the eye only: the numbers stay in the sliders.
-->
<script>
import {
  bendPath,
  echoTaps,
  envelopePath,
  filterPath,
  filterX,
  PICTURE,
  PICTURE_KIND,
  wavePath,
  wobblePath,
} from '../pictures.js';

let { kind, params, isLoop = false } = $props();

let d = $derived.by(() => {
  if (kind === PICTURE_KIND.ENVELOPE) return envelopePath(params, isLoop);
  if (kind === PICTURE_KIND.BEND) return bendPath(params);
  if (kind === PICTURE_KIND.FILTER) return filterPath(params);
  if (kind === PICTURE_KIND.WOBBLE) return wobblePath(params);
  if (kind === PICTURE_KIND.WAVE) return wavePath(params);
  return '';
});
let taps = $derived(kind === PICTURE_KIND.ECHO ? echoTaps(params) : []);
/** the filter's sweep: where the cutoff starts before it settles, when there is a sweep */
let sweepX = $derived(kind === PICTURE_KIND.FILTER && params.sweep ? filterX(params.cutoff + params.sweep) : null);
let cutoffX = $derived(kind === PICTURE_KIND.FILTER ? filterX(params.cutoff) : null);
</script>

<svg class="sec-pic" viewBox="0 0 {PICTURE.W} {PICTURE.H}" preserveAspectRatio="none" aria-hidden="true">
  {#if kind === PICTURE_KIND.ECHO}
    {#each taps as tap, i (i)}
      <line class="tap" x1={tap.x + 1} x2={tap.x + 1} y1={PICTURE.H - 2} y2={tap.y} />
    {/each}
  {:else}
    {#if sweepX !== null}
      <line class="mark" x1={sweepX} x2={sweepX} y1="0" y2={PICTURE.H} />
      <line class="mark" x1={cutoffX} x2={sweepX} y1={PICTURE.H - 3} y2={PICTURE.H - 3} />
    {/if}
    {#if kind === PICTURE_KIND.ENVELOPE || kind === PICTURE_KIND.FILTER}
      <path class="fill" d="{d}L{PICTURE.W} {PICTURE.H}L0 {PICTURE.H}Z" />
    {/if}
    <path class="curve" {d} />
  {/if}
</svg>
