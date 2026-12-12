<!--
  One knob of a module in the rack: its slider and value, a plug to wire something into it (or the menu of what is
  wired), a lock for Mutate, a dice that makes it vary on each play, and a line saying what its wire does.
-->
<script>
import Dices from '@lucide/svelte/icons/dices';
import Lock from '@lucide/svelte/icons/lock';
import LockOpen from '@lucide/svelte/icons/lock-open';
import Plug from '@lucide/svelte/icons/plug';
import { isShelfQ, knobValue } from '../kinds.js';
import { fmt, isReplaced, kindOf, scaleOf, wireInto, wireParts, wouldLoop } from '../logic.js';
import { VARY_START } from '../studio.svelte.js';
import Control from './Control.svelte';

/** the variation a knob's menu offers: ± this share of its value on each play */
const VARY_STEPS = [0.02, 0.05, 0.1, 0.25, 0.5];

let { studio, name, knob } = $props();
const uid = $props.id();

let patch = $derived(studio.patch);
let module = $derived(patch.modules[name]);
let spec = $derived(kindOf(patch, name).knobs[knob]);
let scale = $derived(scaleOf(patch, name, knob));
let wire = $derived(wireInto(patch, name, knob));
let replaced = $derived(isReplaced(patch, name, knob));
let key = $derived(`${name}.${knob}`);
let text = $derived(replaced ? 'by input' : fmt(knobValue(module, knob), scale.unit));
let wireable = $derived(spec.wireable && !isShelfQ(module, knob));
let sources = $derived(Object.keys(patch.modules).filter(n => n !== name));
let vary = $derived(studio.varyShare(name, knob));
/** the menu keeps a share set elsewhere (a board's own, or Simple's Variation) among its steps */
let varySteps = $derived(VARY_STEPS.includes(vary) || !vary ? VARY_STEPS : [...VARY_STEPS, vary].sort((a, b) => a - b));
</script>

<div class="knob" title={spec.help}>
  <label for="{uid}-k">{knob}</label>
  <Control
    {studio}
    label={knob}
    id="{uid}-k"
    value={knobValue(module, knob)}
    {scale}
    {text}
    disabled={replaced}
    oninput={v => studio.setKnob(name, knob, v)}
    onchange={() => studio.released()}
  />
  <output class={{ changed: studio.changed.has(key) }} for="{uid}-k">
    {text}
    {#if studio.changed.has(key)}
      <span class="sr"> (changed)</span>
    {/if}
  </output>
  {#if wireable && (wire || studio.wiring.has(key))}
    <select
      class={['from', { wired: wire }]}
      aria-label="{knob} comes from"
      value={wire?.from ?? ''}
      onchange={e =>
        e.currentTarget.value ? studio.connect(e.currentTarget.value, name, knob) : studio.unwireKnob(name, knob)}
    >
      <option value="">{wire ? 'unwire' : 'wire from…'}</option>
      {#each sources as source (source)}
        {@const loops = wouldLoop(patch, source, name)}
        <option value={source} disabled={loops}>{source}{loops ? ' (a loop needs a delay)' : ''}</option>
      {/each}
    </select>
  {:else if wireable}
    <button
      class="icon plug"
      type="button"
      aria-label="Wire something into {knob}"
      title="Wire a module into {knob}"
      onclick={() => studio.wiring.add(key)}
    >
      <Plug />
    </button>
  {:else}
    <span class="from"></span>
  {/if}
  <span class="knob-tools">
    <button
      class="icon dice"
      type="button"
      aria-pressed={vary > 0}
      aria-label="Vary {knob} on each play"
      title={vary > 0 ? 'Varies on each play: click to stop it' : 'Vary it a little on each play'}
      disabled={replaced}
      onclick={() => studio.setVariation(name, knob, vary > 0 ? 0 : VARY_START)}
    >
      <Dices />
    </button>
    <button
      class="icon lock"
      type="button"
      aria-pressed={studio.locks.has(key)}
      aria-label="Lock {knob}"
      title="Mutate leaves a locked knob alone"
      onclick={() => studio.toggleLock(key)}
    >
      {#if studio.locks.has(key)}
        <Lock />
      {:else}
        <LockOpen />
      {/if}
    </button>
  </span>
  {#if vary > 0}
    <p class="wired-line vary-line">
      <label for="{uid}-vary">varies each play by</label>
      <select
        id="{uid}-vary"
        value={vary}
        onchange={e => studio.setVariation(name, knob, Number(e.currentTarget.value))}
      >
        {#each varySteps as step (step)}
          <option value={step}>± {Math.round(step * 100)} %</option>
        {/each}
      </select>
    </p>
  {/if}
  {#if wire}
    <p class="wired-line">
      {#each wireParts(patch, name, knob, wire) as part, i (i)}
        {#if part.name}
          <b>{part.name}</b>
        {:else}
          {part.text}
        {/if}
      {/each}
    </p>
  {/if}
</div>
