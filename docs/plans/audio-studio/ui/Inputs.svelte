<!--
  The values the game would send the sound each frame, as sliders, or driven by a pretend car: hold the button or W
  to accelerate through the gears, S to brake, D to slide the tyres on the ground picked. What Drive doesn't move
  (damage, the ground, a slide's character) stays a slider. The car rig drives the game's own car instead, with all
  its sounds at once (Rig.svelte), so Drive is offered only for a sound the rig doesn't play.
-->
<script>
import ArrowDown from '@lucide/svelte/icons/arrow-down';
import ChevronLeft from '@lucide/svelte/icons/chevron-left';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import Gauge from '@lucide/svelte/icons/gauge';
import OctagonMinus from '@lucide/svelte/icons/octagon-minus';
import Waves from '@lucide/svelte/icons/waves';
import { GUIDE_PART } from '../guide.js';
import { GAME_INPUT } from '../kinds.js';
import { RIG_KEY } from '../rig.svelte.js';
import { DRIVE, DRIVEN_INPUTS, GROUND_INPUT, PEDAL } from '../studio.svelte.js';
import Rig from './Rig.svelte';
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
/** the rig's keys held by the pointer, by the game's names */
const hold = name => e => {
  e.currentTarget.setPointerCapture(e.pointerId);
  studio.rig.key(name, true);
};
const free = name => () => studio.rig.key(name, false);
/** the rig's touch keys: on a phone they are the only way to drive it */
const RIG_PADS = [
  { name: RIG_KEY.LEFT, label: 'Left', icon: ChevronLeft },
  { name: RIG_KEY.RIGHT, label: 'Right', icon: ChevronRight },
  { name: RIG_KEY.UP, label: 'Gas', icon: Gauge, primary: true },
  { name: RIG_KEY.DOWN, label: 'Reverse', icon: ArrowDown },
  { name: RIG_KEY.BRAKE, label: 'Brake', icon: OctagonMinus },
];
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
    {#if studio.rig.running}
      {studio.rig.model} · {Math.round(studio.rig.readout.kmh)} km/h · gear {studio.rig.readout.gear}
    {:else}
      {studio.usedInputs.map(n => `${n} ${text(n)}`).join(' · ')}
    {/if}
  {/snippet}
  {#snippet tools()}
    <span class="seg">
      <button
        type="button"
        aria-pressed={!studio.driving && !studio.rig.running}
        onclick={() => studio.setDriving(false)}
      >
        Sliders
      </button>
      <!-- Drive's stand-in car is for a sound the game doesn't play yet: the rig drives the game's own -->
      {#if studio.driving || !studio.rigSoundId}
        <button type="button" aria-pressed={studio.driving} onclick={() => studio.setDriving(true)}>Drive</button>
      {/if}
      <button
        type="button"
        aria-pressed={studio.rig.running}
        title="Drive the game’s own car, all its sounds at once"
        onclick={() => studio.setRig(true)}
      >
        Car rig
      </button>
    </span>
  {/snippet}
  {#if studio.rig.running}
    <Rig {studio} />
  {:else}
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
  {/if}
  {#snippet foot()}
    <!-- the pedals stay when the strip is folded: on a phone they are the only way to drive -->
    {#if studio.rig.running}
      <div class="drive">
        {#each RIG_PADS as pad (pad.name)}
          <button
            class={['btn', { primary: pad.primary, held: studio.rig.held[pad.name] }]}
            type="button"
            aria-label={pad.label}
            title={pad.label}
            onpointerdown={hold(pad.name)}
            onpointerup={free(pad.name)}
            onpointercancel={free(pad.name)}
            onlostpointercapture={free(pad.name)}
          >
            <pad.icon />
          </button>
        {/each}
        <span class="rig-keys">or W S A D, Space to brake</span>
      </div>
    {:else if studio.driving}
      <div class="drive">
        <button
          class={['btn primary', { held: studio.pedals[PEDAL.GAS] }]}
          type="button"
          onpointerdown={press(PEDAL.GAS)}
          onpointerup={lift(PEDAL.GAS)}
          onpointercancel={lift(PEDAL.GAS)}
        >
          <Gauge />Hold to drive
        </button>
        <button
          class={['btn', { held: studio.pedals[PEDAL.BRAKE] }]}
          type="button"
          onpointerdown={press(PEDAL.BRAKE)}
          onpointerup={lift(PEDAL.BRAKE)}
          onpointercancel={lift(PEDAL.BRAKE)}
        >
          <OctagonMinus />Brake
        </button>
        {#if slides}
          <button
            class={['btn', { held: studio.pedals[PEDAL.SLIDE] }]}
            type="button"
            onpointerdown={press(PEDAL.SLIDE)}
            onpointerup={lift(PEDAL.SLIDE)}
            onpointercancel={lift(PEDAL.SLIDE)}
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
