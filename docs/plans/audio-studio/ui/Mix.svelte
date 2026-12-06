<!-- The mix strip: what a sound is to the game's mix. Only the level changes what this page plays. -->
<script>
import { BUS } from '../kinds.js';
import { fmt } from '../logic.js';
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

<div class="mix">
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
      oninput={e => studio.setLevel(Number(e.currentTarget.value))}
    >
    <output for="level">{mix.gainDb} dB</output>
  </span>
  <span class="label">Length</span>
  <output>{studio.length === null ? 'held (loop)' : fmt(studio.length, 's')}</output>
  <details>
    <summary>Mix details</summary>
    <p>
      {mix.positional
        ? `Placed in the world: full volume within ${mix.referenceM ?? '?'} m, stopped past ${mix.maxM ?? '?'} m.`
        : 'Not placed in the world: the same everywhere, as your own car and the menus are.'}
      Voices {mix.maxVoices}{mix.cooldownS ? `, ${mix.cooldownS} s apart` : ''}. This page plays every sound flat; the
      game adds the buses and the distance.
    </p>
  </details>
  <span class="mix-help"><Help key="mix" /></span>
</div>
