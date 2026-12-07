<!--
  The context strip: hear the sound as a player will. A background under it (the rack's own loops), and a distance
  that makes a sound placed in the world quieter and duller, by its own distances (the format's referenceM and maxM),
  drawn as a curve with where you stand on it.
-->
<script>
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import { GUIDE_PART } from '../guide.js';
import { falloffPath, PICTURE } from '../pictures.js';
import { BED } from '../studio.svelte.js';
import Help from './Help.svelte';

let { studio } = $props();
const uid = $props.id();

/** the distance slider squares its travel, so the near metres, where most of the change is, get the room */
const TRAVEL = 1000;
let mix = $derived(studio.patch.mix);
/** a flat sound has no distances of its own: the slider then reaches as far as most placed sounds carry (m) */
const FLAT_RANGE_M = 200;
let distances = $derived(studio.distances);
/** the slider reaches a little past where the sound goes silent, so you can hear it stop */
let rangeM = $derived(distances ? Math.max(20, Math.round(distances.maxM * 1.1)) : FLAT_RANGE_M);
let distanceM = $derived(Math.min(studio.context.distanceM, rangeM));
let bed = $derived(Object.values(BED).find(b => b.id === studio.context.bed) ?? BED.NONE);
let gone = $derived(!!distances && distanceM >= distances.maxM);
/** a number field shows what the studio kept, which may differ from what was typed (clamped, or refused when empty) */
const keep = (field, set, kept) => {
  set(Number(field.value));
  field.value = String(kept());
};
const metres = m => (m < 10 ? `${m.toFixed(1)} m` : `${Math.round(m)} m`);
</script>

<div class="mix-bar context-bar" data-guide={GUIDE_PART.CONTEXT}>
  <details open={studio.contextOpen} ontoggle={e => (studio.contextOpen = e.currentTarget.open)}>
    <summary>
      <ChevronRight class="chev" /><span class="strip-title">Context</span>
      <span class="strip-sum"
        >{bed.label.toLowerCase()} · {metres(distanceM)}{mix.positional ? '' : ' (this sound is flat)'}</span
      >
    </summary>
    <div class="mix context">
      <label for="{uid}-bed">Background</label>
      <select id="{uid}-bed" value={studio.context.bed} onchange={e => studio.setBed(e.currentTarget.value)}>
        {#each Object.values(BED) as b (b.id)}
          <option value={b.id}>{b.label}</option>
        {/each}
      </select>
      <label for="{uid}-dist">Distance</label>
      <span class="level">
        <input
          id="{uid}-dist"
          type="range"
          min="0"
          max={TRAVEL}
          value={Math.round(Math.sqrt(distanceM / rangeM) * TRAVEL)}
          style="--p: {Math.sqrt(distanceM / rangeM)}"
          aria-valuetext={metres(distanceM)}
          oninput={e => studio.setDistance(rangeM * (Number(e.currentTarget.value) / TRAVEL) ** 2)}
        >
        <output for="{uid}-dist">{gone ? 'stopped' : metres(distanceM)}</output>
      </span>
      {#if mix.positional}
        <svg
          class="sec-pic falloff"
          viewBox="0 0 {PICTURE.W} {PICTURE.H}"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path class="curve" d={falloffPath(distances.referenceM, distances.maxM, rangeM)} />
          <line
            class="mark"
            x1={(distanceM / rangeM) * PICTURE.W}
            x2={(distanceM / rangeM) * PICTURE.W}
            y1="0"
            y2={PICTURE.H}
          />
        </svg>
        <label for="{uid}-ref">Full within</label>
        <span class="dist-field">
          <input
            id="{uid}-ref"
            type="number"
            min="1"
            max="2000"
            value={mix.referenceM}
            onchange={e =>
              keep(
                e.currentTarget,
                m => studio.setReferenceM(m),
                () => mix.referenceM,
              )}
          >
          m
        </span>
        <label for="{uid}-max">Silent past</label>
        <span class="dist-field">
          <input
            id="{uid}-max"
            type="number"
            min={mix.referenceM}
            max="2000"
            value={mix.maxM}
            onchange={e =>
              keep(
                e.currentTarget,
                m => studio.setMaxM(m),
                () => mix.maxM,
              )}
          >
          m
        </span>
      {:else}
        <p class="context-note">
          This sound is flat, heard the same everywhere, as your own car and the menus are: distance moves only the
          sounds placed in the world, such as a sequence's crash or siren, each by its own distances.
        </p>
      {/if}
    </div>
  </details>
  <Help key="context" />
</div>
