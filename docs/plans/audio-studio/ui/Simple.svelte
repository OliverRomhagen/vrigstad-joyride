<!--
  The Simple tab. A synth sound shows the synth's sliders, every knob in its section; any other sound shows its main
  controls (SmartControls).
-->
<script>
import { ICONS } from '../icons.js';
import { fmt, taperFor } from '../logic.js';
import { SIMPLE_SECTIONS } from '../simple.js';
import Choice from './Choice.svelte';
import Control from './Control.svelte';
import SmartControls from './SmartControls.svelte';

let { studio } = $props();
const uid = $props.id();

/** a level from 0 to 1 reads as a percentage, and a variation as ± one */
const text = spec => {
  const value = studio.simple[spec.key] ?? 0;
  if (spec.percent) return value ? `± ${fmt(value, '%')}` : 'off';
  return fmt(value, spec.unit === '' && spec.max === 1 ? '%' : spec.unit);
};
</script>

{#if !studio.isSynth || studio.simpleChanged}
  <SmartControls {studio} />
{:else}
  <p class="simple-intro">
    A synth with no wiring: every knob is here. The board shows this same sound as modules and wires, to change what
    goes where.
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
      <div class="knob-grid">
        {#each section.knobs as spec (spec.key)}
          <div class="knob">
            <label for="{uid}-{spec.key}">{spec.label}</label>
            <Control
              {studio}
              label={spec.label}
              id="{uid}-{spec.key}"
              value={studio.simple[spec.key] ?? 0}
              scale={taperFor(spec)}
              text={text(spec)}
              oninput={v => studio.setSimple(spec.key, v)}
              onchange={() => studio.released()}
            />
            <output class={{ changed: studio.changed.has(spec.key) }} for="{uid}-{spec.key}">{text(spec)}</output>
          </div>
        {/each}
      </div>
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
