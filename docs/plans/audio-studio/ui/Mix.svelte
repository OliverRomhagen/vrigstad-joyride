<!-- The mix strip: what a sound is to the game's mix. Only the level changes what this page plays. -->
<script>
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import { GUIDE_PART } from '../guide.js';
import { BUS, PRIORITY } from '../kinds.js';
import Strip from './Strip.svelte';

let { studio } = $props();

/** the game's five priority tiers, highest first, each with what it keeps when the voices run out */
const PRIORITIES = [
  [PRIORITY.WARNING, 'warnings, the siren'],
  [PRIORITY.REWARD, 'rewards'],
  [PRIORITY.OWN_ACTION, 'your own actions'],
  [PRIORITY.WORLD, 'other things happening'],
  [PRIORITY.AMBIENT, 'hovers, ambience'],
];
let mix = $derived(studio.patch.mix);
// a priority that is no tier (a misspelt one in a pasted patch) shows as itself, so the menu says what is stored; the
// game ranks it below every tier. Picked by its place in the list, so re-picking it keeps it as it was, a number too
let priorities = $derived(
  PRIORITIES.some(([p]) => p === mix.priority)
    ? PRIORITIES
    : [...PRIORITIES, [mix.priority, `${mix.priority}: not a tier, goes first`]],
);
</script>

<Strip title="Mix" bind:open={studio.mixOpen} help="mix" guide={GUIDE_PART.MIX} class="mix-bar">
  {#snippet summary()}
    {mix.bus} · {priorities.find(([p]) => p === mix.priority)?.[1]} · {mix.gainDb} dB
  {/snippet}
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
    <select
      id="prio"
      value={mix.priority}
      onchange={e => studio.setPriority(priorities[e.currentTarget.selectedIndex][0])}
    >
      {#each priorities as [p, what] (p)}
        <option value={p}>{what}</option>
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
        Voices {mix.maxVoices}{mix.cooldownS ? `, ${mix.cooldownS} s apart` : ''}. This page plays every sound flat; the
        game adds the buses and the distance.
      </p>
    </details>
  </div>
</Strip>
