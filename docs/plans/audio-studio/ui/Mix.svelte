<!-- The mix strip: what a sound is to the game's mix. Only the level changes what this page plays. -->
<script>
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import { GUIDE_PART } from '../guide.js';
import { BUS } from '../kinds.js';
import Help from './Help.svelte';

let { studio } = $props();

/** the five priorities, named by what they keep when the voices run out */
const PRIORITIES = [
  [9, 'warnings, the siren'],
  [7, 'rewards'],
  [5, 'your own actions'],
  [3, 'other things happening'],
  [1, 'hovers, ambience'],
];
let mix = $derived(studio.patch.mix);
let priorities = $derived(
  PRIORITIES.some(([p]) => p === mix.priority) ? PRIORITIES : [...PRIORITIES, [mix.priority, 'its own']],
);
</script>

<div class="mix-bar" data-guide={GUIDE_PART.MIX}>
  <details open={studio.mixOpen} ontoggle={e => (studio.mixOpen = e.currentTarget.open)}>
    <summary>
      <ChevronRight class="chev" /><span class="strip-title">Mix</span>
      <span class="strip-sum"
        >{mix.bus} · {mix.priority} {priorities.find(([p]) => p === mix.priority)?.[1]} · {mix.gainDb} dB</span
      >
    </summary>
    <div class="mix">
      <p class="mix-note">
        How the game will mix it. Only Level changes what you hear here: the bus and priority take effect in the game,
        once its sound player is built.
      </p>
      <label for="bus">Bus</label>
      <select id="bus" value={mix.bus} onchange={e => studio.setBus(e.currentTarget.value)}>
        {#each Object.values(BUS) as bus (bus)}
          <option value={bus}>{bus}</option>
        {/each}
      </select>
      <label for="prio">Priority</label>
      <select id="prio" value={mix.priority} onchange={e => studio.setPriority(Number(e.currentTarget.value))}>
        {#each priorities as [p, what] (p)}
          <option value={p}>{p} · {what}</option>
        {/each}
      </select>
      <label for="level">Level</label>
      <span class="level">
        <input
          id="level"
          type="range"
          min="-24"
          max="6"
          step="1"
          value={mix.gainDb}
          style="--p: {(mix.gainDb + 24) / 30}"
          oninput={e => studio.setLevel(Number(e.currentTarget.value))}
          onchange={() => studio.released()}
        >
        <output for="level">{mix.gainDb} dB</output>
      </span>
      <details>
        <summary><ChevronRight class="chev" />Mix details</summary>
        <p>
          {mix.positional
            ? `Placed in the world: full volume within ${mix.referenceM ?? '?'} m, stopped past ${mix.maxM ?? '?'} m.`
            : 'Not placed in the world: the same everywhere, as your own car and the menus are.'}
          Voices {mix.maxVoices}{mix.cooldownS ? `, ${mix.cooldownS} s apart` : ''}. This page plays every sound flat;
          the game adds the buses and the distance.
        </p>
      </details>
    </div>
  </details>
  <Help key="mix" />
</div>
