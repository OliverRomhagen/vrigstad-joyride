<!--
  Simple for any sound that isn't the synth's own: a rack board's main controls, each moving several of its knobs as
  Logic's Smart Controls do, or each module's main knob for a sound without them (one built by hand). They read the
  patch, so the board always agrees with them.
-->
<script>
import AudioWaveform from '@lucide/svelte/icons/audio-waveform';
import Dices from '@lucide/svelte/icons/dices';
import Flame from '@lucide/svelte/icons/flame';
import Gauge from '@lucide/svelte/icons/gauge';
import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
import Wind from '@lucide/svelte/icons/wind';
import { MACRO_GROUP } from '../boards.js';
import { knobValue } from '../kinds.js';
import { fmt, macroShare, mainKnobs, scaleOf, TAPER } from '../logic.js';
import Control from './Control.svelte';
import Help from './Help.svelte';

let { studio } = $props();
const uid = $props.id();

/** a control's own slider: a share from 0 to 1, spread evenly; the knobs it moves keep their own tapers */
const SHARE = { min: 0, max: 1, taper: TAPER.LINEAR, unit: '%' };
let macros = $derived(studio.macros);
/** each group's section: its name, icon and help, so a long list reads at a glance as a few parts of the sound */
const GROUP_HEAD = {
  [MACRO_GROUP.RUNNING]: {
    title: 'Running',
    icon: Gauge,
    help: 'How it runs: its pitch at idle and flat out, and how unevenly.',
  },
  [MACRO_GROUP.BODY]: {
    title: 'Body',
    icon: AudioWaveform,
    help: 'The engine’s own tone: how big, how heavy, how bright.',
  },
  [MACRO_GROUP.EXHAUST]: {
    title: 'Exhaust',
    icon: Flame,
    help: 'What the pipe adds: its resonances, its ring and the crackle.',
  },
  [MACRO_GROUP.NOISE]: {
    title: 'Noise',
    icon: Wind,
    help: 'The hiss around the tone: the explosions, and wind at speed.',
  },
};
const UNGROUPED = {
  title: 'Controls',
  icon: SlidersHorizontal,
  help: 'The main controls of this sound: each moves several of its knobs together. The board shows every knob.',
};
/** the controls in their sections, in MACRO_GROUP's order, with any ungrouped ones first under Controls */
let sections = $derived.by(() => {
  const order = [undefined, ...Object.values(MACRO_GROUP)];
  return order
    .map(group => ({
      key: group ?? 'controls',
      head: group ? GROUP_HEAD[group] : UNGROUPED,
      items: macros.map((macro, i) => ({ macro, i })).filter(({ macro }) => macro.group === group),
    }))
    .filter(section => section.items.length);
});
let knobs = $derived(macros.length ? [] : mainKnobs(studio.patch));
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
{#if macros.length}
  {#each sections as { key, head, items } (key)}
    <section class="simple-sec">
      <header class="sec-head">
        <h3><head.icon />{head.title}</h3>
        <Help label={head.title} text={head.help} />
      </header>
      <div class="knob-grid">
        {#each items as { macro, i } (macro.label)}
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
