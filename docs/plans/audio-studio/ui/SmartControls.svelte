<!--
  Simple for any sound that isn't the synth's own: a rack board's main controls, each moving several of its knobs as
  Logic's Smart Controls do, or each module's main knob for a sound without them (one built by hand). They read the
  patch, so the board always agrees with them.
-->
<script>
import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
import { knobValue } from '../kinds.js';
import { fmt, macroShare, mainKnobs, scaleOf, TAPER } from '../logic.js';
import Control from './Control.svelte';

let { studio } = $props();
const uid = $props.id();

/** a control's own slider: a share from 0 to 1, spread evenly; the knobs it moves keep their own tapers */
const SHARE = { min: 0, max: 1, taper: TAPER.LINEAR, unit: '%' };
let macros = $derived(studio.macros);
let knobs = $derived(macros.length ? [] : mainKnobs(studio.patch));
</script>

{#if studio.simpleChanged}
  <div class="simple-changed" role="status">
    <p>This synth sound was changed on the board, so the synth’s sliders can’t show it. Below are its main knobs.</p>
    <button class="btn" type="button" onclick={() => studio.startFromSliders()}>
      Start again from the synth sliders
    </button>
  </div>
{/if}
{#if macros.length}
  <p class="simple-intro">
    The main controls of this sound: each moves several of its knobs together. The board shows every knob.
  </p>
  <section class="simple-sec">
    <h3><SlidersHorizontal />Controls</h3>
    <div class="knob-grid">
      {#each macros as macro, i (macro.label)}
        {@const share = macroShare(studio.patch, macro)}
        <div class="knob" title={macro.help}>
          <label for="{uid}-{i}">{macro.label}</label>
          <Control
            {studio}
            label={macro.label}
            id="{uid}-{i}"
            value={share}
            scale={SHARE}
            text={fmt(share, '%')}
            oninput={v => studio.setMacro(macro, v)}
            onchange={() => studio.released()}
          />
          <output for="{uid}-{i}">{fmt(share, '%')}</output>
          <p class="wired-line">{macro.help}</p>
        </div>
      {/each}
    </div>
  </section>
{:else if knobs.length}
  <p class="simple-intro">
    This sound has no ready-made controls, so here is each module’s main knob. The board shows them all.
  </p>
  <section class="simple-sec">
    <h3><SlidersHorizontal />Main knobs</h3>
    <div class="knob-grid">
      {#each knobs as { name, knob } (name)}
        {@const scale = scaleOf(studio.patch, name, knob)}
        {@const value = knobValue(studio.patch.modules[name], knob)}
        <div class="knob" title="{name} · {knob}">
          <label for="{uid}-{name}">{name}</label>
          <Control
            {studio}
            label={name}
            id="{uid}-{name}"
            {value}
            {scale}
            text={fmt(value, scale.unit)}
            oninput={v => studio.setKnob(name, knob, v)}
            onchange={() => studio.released()}
          />
          <output for="{uid}-{name}">{fmt(value, scale.unit)}</output>
        </div>
      {/each}
    </div>
  </section>
{:else}
  <p class="simple-intro">An empty sound: add modules on the board, and their main knobs show here.</p>
{/if}
