<!-- The Simple tab: a fixed synth with no wiring, every knob a slider in its section. -->
<script>
import { ICONS } from '../icons.js';
import { fmt, taperFor } from '../logic.js';
import { SIMPLE_SECTIONS } from '../simple.js';
import { MODE } from '../studio.svelte.js';
import Choice from './Choice.svelte';
import Slider from './Slider.svelte';

let { studio } = $props();
const uid = $props.id();

/** a level from 0 to 1 reads as a percentage */
const text = spec => fmt(studio.simple[spec.key], spec.unit === '' && spec.max === 1 ? '%' : spec.unit);
</script>

{#if studio.simpleChanged}
  <div class="simple-changed" role="status">
    <p>
      This sound was changed in Full or on the board, and Simple can’t show those changes. Its sliders only build the
      synth as it is.
    </p>
    <button class="btn" type="button" onclick={() => studio.switchMode(MODE.FULL)}>Back to Full</button>
    <button class="btn" type="button" onclick={() => studio.startFromSliders()}>Start again from the sliders</button>
  </div>
{:else}
  <p class="simple-intro">
    A synth with no wiring: every knob is here. Full shows this same sound as modules and wires, to change what goes
    where.
  </p>
  {#each SIMPLE_SECTIONS as section (section.title)}
    {@const Icon = ICONS[section.icon]}
    <section class="simple-sec">
      <h3><Icon />{section.title}</h3>
      <p class="simple-help">{section.help}</p>
      {#each section.choices ?? [] as c (c.key)}
        <Choice
          label={c.label}
          options={c.options}
          value={studio.simple[c.key]}
          onpick={v => studio.setSimpleChoice(c.key, v)}
        />
      {/each}
      {#each section.knobs as spec (spec.key)}
        <div class="knob">
          <label for="{uid}-{spec.key}">{spec.label}</label>
          <Slider
            id="{uid}-{spec.key}"
            value={studio.simple[spec.key]}
            scale={taperFor(spec)}
            text={text(spec)}
            oninput={v => studio.setSimple(spec.key, v)}
            onchange={() => studio.released()}
          />
          <output class={{ changed: studio.changed.has(spec.key) }} for="{uid}-{spec.key}">{text(spec)}</output>
        </div>
      {/each}
      {#each section.more ?? [] as c (c.key)}
        <Choice
          label={c.label}
          options={c.options}
          value={studio.simple[c.key]}
          onpick={v => studio.setSimpleChoice(c.key, v)}
        />
      {/each}
    </section>
  {/each}
{/if}
