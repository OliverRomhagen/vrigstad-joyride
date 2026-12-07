<!--
  The Simple tab. A synth sound shows the synth's sections, each a header bar (its switch, its name, its help) over a
  picture of what it does and its knobs; a section switched off folds to its bar. Any other sound shows its main
  controls (SmartControls).
-->
<script>
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import Power from '@lucide/svelte/icons/power';
import PowerOff from '@lucide/svelte/icons/power-off';
import { ICONS } from '../icons.js';
import { fmt, taperFor } from '../logic.js';
import { isSectionOff, SIMPLE_SECTIONS } from '../simple.js';
import Choice from './Choice.svelte';
import Control from './Control.svelte';
import Help from './Help.svelte';
import PickScreen from './PickScreen.svelte';
import SectionPicture from './SectionPicture.svelte';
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
  {#each SIMPLE_SECTIONS as section (section.title)}
    {@const Icon = ICONS[section.icon]}
    {@const off = isSectionOff(section, studio.simple)}
    <section class={['simple-sec', { off, 'moves-a-knob': section.movesAKnob }]}>
      <header class="sec-head">
        <h3>
          <!-- the whole title folds the section, as the strips above it do. A section switched off is folded, and its
               title switches it on and opens it: off is a choice to make here, not a part that can't be used -->
          <button
            class="fold"
            type="button"
            aria-expanded={!off && !studio.folded.has(section.title)}
            title={off ? `Switch ${section.title} on` : undefined}
            onclick={() => {
              if (off) {
                studio.toggleSection(section);
                studio.folded.delete(section.title);
              } else studio.toggleFold(section.title);
            }}
          >
            <ChevronRight class="chev" /><Icon />{section.title}
          </button>
        </h3>
        <!-- its switch on the right, before the help, where the strips above keep their own controls -->
        {#if section.power}
          <button
            class="power"
            type="button"
            aria-pressed={!off}
            aria-label="{section.title} on"
            title={off ? `Switch ${section.title} on` : `Switch ${section.title} off`}
            onclick={() => studio.toggleSection(section)}
          >
            <!-- the shape says it as well as the colour: on and off look different without gold -->
            {#if off}
              <PowerOff />
            {:else}
              <Power />
            {/if}
          </button>
        {/if}
        <Help label={section.title} text={section.help} />
      </header>
      {#if !off && !studio.folded.has(section.title)}
        {#if section.pictureChoice}
          <PickScreen
            kind={section.picture}
            choice={section.pictureChoice}
            params={studio.simple}
            isLoop={studio.patch.isLoop}
            onpick={v => studio.setSimpleChoice(section.pictureChoice.key, v)}
          />
        {:else if section.picture}
          <SectionPicture kind={section.picture} params={studio.simple} isLoop={studio.patch.isLoop} />
        {/if}
        {#each section.choices ?? [] as c (c.key)}
          <Choice
            label={c.label}
            options={c.options}
            value={studio.simple[c.key]}
            onpick={v => studio.setSimpleChoice(c.key, v)}
          />
        {/each}
        {#if section.knobs.length}
          <div class="knob-grid">
            {#each section.knobs as spec (spec.key)}
              {@const changed = studio.changed.has(spec.key)}
              <div class={['knob', { changed }]}>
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
                <output class={{ changed }} for="{uid}-{spec.key}">
                  {text(spec)}
                  {#if changed}
                    <span class="sr"> (changed)</span>
                  {/if}
                </output>
              </div>
            {/each}
          </div>
        {/if}
        {#each section.more ?? [] as c (c.key)}
          <Choice
            label={c.label}
            options={c.options}
            value={studio.simple[c.key]}
            onpick={v => studio.setSimpleChoice(c.key, v)}
          />
        {/each}
      {/if}
    </section>
  {/each}
{/if}
