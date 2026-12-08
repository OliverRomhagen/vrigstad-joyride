<!--
  The values the game would send the sound each frame, as sliders, or driven by a pretend car: hold the button or W
  to accelerate through the gears, S to brake, D to slide the tyres on the ground picked. What Drive doesn't move
  (damage, the ground, a slide's character) stays a slider.
-->
<script>
import Gauge from '@lucide/svelte/icons/gauge';
import OctagonMinus from '@lucide/svelte/icons/octagon-minus';
import Waves from '@lucide/svelte/icons/waves';
import { GUIDE_PART } from '../guide.js';
import { GAME_INPUT } from '../kinds.js';
import { DRIVE, DRIVEN_INPUTS, GROUND_INPUT } from '../studio.svelte.js';
import Strip from './Strip.svelte';

let { studio } = $props();
const uid = $props.id();

function text(name) {
  const v = studio.inputs[name];
  if (name === GAME_INPUT.SPEED) return `${Math.round(v * 100)} % · ${Math.round(v * DRIVE.TOP_KMH)} km/h`;
  if (name === GAME_INPUT.REVS && studio.driving) return `${Math.round(v * 100)} % · gear ${studio.gear}`;
  return `${Math.round(v * 100)} %`;
}
/** a pedal held by the pointer: captured, so letting go off the button still lets go */
const press = which => e => {
  e.currentTarget.setPointerCapture(e.pointerId);
  studio.pedal(which, true);
};
const lift = which => () => studio.pedal(which, false);
/** the patch slides its tyres, and reads which ground they are on */
let slides = $derived(studio.usedInputs.includes(GAME_INPUT.SKID));
let readsGround = $derived(Object.values(GROUND_INPUT).some(input => studio.usedInputs.includes(input)));
</script>

<Strip
  title="Game inputs"
  bind:open={studio.inputsOpen}
  help="inputs"
  guide={GUIDE_PART.INPUTS}
  class={['inputs', { following: studio.driving }]}
>
  {#snippet summary()}
    {studio.usedInputs.map(n => `${n} ${text(n)}`).join(' · ')}
  {/snippet}
  {#snippet tools()}
    <span class="seg">
      <button type="button" aria-pressed={!studio.driving} onclick={() => studio.setDriving(false)}>Sliders</button>
      <button type="button" aria-pressed={studio.driving} onclick={() => studio.setDriving(true)}>Drive</button>
    </span>
  {/snippet}
  <div class="input-grid">
    {#each studio.usedInputs as name (name)}
      <div class="cell">
        <div class="cell-top"><label for="{uid}-{name}">{name}</label><span>{text(name)}</span></div>
        <input
          id="{uid}-{name}"
          type="range"
          min="0"
          max="100"
          value={Math.round(studio.inputs[name] * 100)}
          style="--p: {studio.inputs[name]}"
          aria-valuetext={text(name)}
          disabled={studio.driving && DRIVEN_INPUTS.includes(name)}
          oninput={e => studio.setInput(name, Number(e.currentTarget.value) / 100)}
        >
      </div>
    {/each}
  </div>
  {#snippet foot()}
    <!-- the pedals stay when the strip is folded: on a phone they are the only way to drive -->
    {#if studio.driving}
      <div class="drive">
        <button
          class={['btn primary', { held: studio.pedals.gas }]}
          type="button"
          onpointerdown={press('gas')}
          onpointerup={lift('gas')}
          onpointercancel={lift('gas')}
        >
          <Gauge />Hold to drive
        </button>
        <button
          class={['btn', { held: studio.pedals.brake }]}
          type="button"
          onpointerdown={press('brake')}
          onpointerup={lift('brake')}
          onpointercancel={lift('brake')}
        >
          <OctagonMinus />Brake
        </button>
        {#if slides}
          <button
            class={['btn', { held: studio.pedals.slide }]}
            type="button"
            onpointerdown={press('slide')}
            onpointerup={lift('slide')}
            onpointercancel={lift('slide')}
          >
            <Waves />Slide
          </button>
        {/if}
        <span>or hold W and S{slides ? ', D' : ''}</span>
        {#if readsGround}
          <span class="seg" title="What the tyres slide on">
            {#each Object.keys(GROUND_INPUT) as ground (ground)}
              <button type="button" aria-pressed={studio.ground === ground} onclick={() => studio.setGround(ground)}>
                {ground}
              </button>
            {/each}
          </span>
        {/if}
      </div>
    {/if}
  {/snippet}
</Strip>
