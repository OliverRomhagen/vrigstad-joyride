<!--
  Simple for any sound that isn't the synth's own: the patch's own controls, each moving several of its knobs as
  Logic's Smart Controls do, or each module's main knob for a sound without them (one built by hand). They read the
  patch, so the board always agrees with them. A control with a group shows under that group's name, the groups in the
  order they first appear, so a long list reads at a glance as a few parts of the sound.
-->
<script>
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import Dices from '@lucide/svelte/icons/dices';
import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
import { knobValue } from '../kinds.js';
import { controlShare, fmt, mainKnobs, scaleOf, TAPER } from '../logic.js';
import { FOLD } from '../studio.svelte.js';
import Control from './Control.svelte';
import Help from './Help.svelte';

let { studio } = $props();
const uid = $props.id();

/** a control's own slider: a share from 0 to 1, spread evenly; the knobs it moves keep their own tapers */
const SHARE = { min: 0, max: 1, taper: TAPER.LINEAR, unit: '%' };
/** the heading for controls without a group */
const UNGROUPED = 'Controls';
let controls = $derived(studio.controls);
/** the controls in sections by group, in the order each group first appears; ungrouped ones under Controls */
let sections = $derived.by(() => {
  const titles = [...new Set(controls.map(c => c.group || UNGROUPED))];
  return titles.map(title => ({
    title,
    items: controls
      .map((control, i) => ({ control, i }))
      .filter(({ control }) => (control.group || UNGROUPED) === title),
  }));
});
let knobs = $derived(controls.length ? [] : mainKnobs(studio.patch));
/** what this sound's variation menus offer: ± this share on each play, or off */
const VARY_STEPS = [0, 0.02, 0.05, 0.1, 0.25, 0.5];
let variation = $derived(studio.patch.variation ?? []);
</script>

{#if studio.simpleChanged}
  <div class="simple-changed" role="status">
    <p>This synth sound was changed on the board, so the synth’s sliders can’t show it. Below are its main knobs.</p>
    <button class="btn" type="button" onclick={() => studio.startFromSliders()}>
      Start again from the synth sliders
    </button>
  </div>
{/if}
{#if controls.length}
  {#each sections as { title, items } (title)}
    <section class="simple-sec">
      <header class="sec-head">
        <h3>
          <button
            class="fold"
            type="button"
            aria-expanded={!studio.isFolded(FOLD.GROUP, title)}
            onclick={() => studio.toggleFold(FOLD.GROUP, title)}
          >
            <ChevronRight class="chev" /><SlidersHorizontal />{title}
          </button>
        </h3>
      </header>
      {#if !studio.isFolded(FOLD.GROUP, title)}
        <div class="knob-grid">
          {#each items as { control, i } (i)}
            {@const share = controlShare(studio.patch, control)}
            <div class="knob" title={control.help}>
              <label for="{uid}-{i}">{control.label}</label>
              <Control
                {studio}
                label={control.label}
                id="{uid}-{i}"
                value={share}
                scale={SHARE}
                text={fmt(share, '%')}
                oninput={v => studio.setControl(control, v)}
                onchange={() => studio.released()}
              />
              <output for="{uid}-{i}">{fmt(share, '%')}</output>
              {#if control.help}
                <p class="wired-line">{control.help}</p>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </section>
  {/each}
{:else if knobs.length}
  <section class="simple-sec">
    <header class="sec-head">
      <h3><SlidersHorizontal />Main knobs</h3>
      <Help
        label="Main knobs"
        text="This sound has no ready-made controls, so here is each module’s main knob. The board shows them all."
      />
    </header>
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
{#if variation.length}
  <section class="simple-sec">
    <header class="sec-head">
      <h3><Dices />Variation</h3>
      <Help
        label="Variation"
        text="What changes a little on each play. Play ×5 hears it; the dice on the board’s knobs add more."
      />
    </header>
    {#each variation as v (`${v.module}.${v.knob}`)}
      {@const steps = VARY_STEPS.includes(v.share) ? VARY_STEPS : [...VARY_STEPS, v.share].sort((a, b) => a - b)}
      <div class="vary-row">
        <label for="{uid}-vary-{v.module}-{v.knob}">{v.module} <small>{v.knob}</small></label>
        <select
          id="{uid}-vary-{v.module}-{v.knob}"
          value={v.share}
          onchange={e => studio.setVariation(v.module, v.knob, Number(e.currentTarget.value))}
        >
          {#each steps as step (step)}
            <option value={step}>{step ? `± ${Math.round(step * 100)} %` : 'off'}</option>
          {/each}
        </select>
      </div>
    {/each}
  </section>
{/if}
