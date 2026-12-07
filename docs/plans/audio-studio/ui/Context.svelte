<!--
  The context strip: hear the sound as a player will. A background under it (the rack's own loops), and a distance
  that makes a sound placed in the world quieter and duller, by its own distances (the format's referenceM and maxM),
  drawn as a curve with where you stand on it.
-->
<script>
import { fmt } from '../logic.js';
import { falloffPath, PICTURE } from '../pictures.js';
import { BED } from '../studio.svelte.js';
import Help from './Help.svelte';

let { studio } = $props();
const uid = $props.id();

/** the distance slider squares its travel, so the near metres, where most of the change is, get the room */
const TRAVEL = 1000;
let mix = $derived(studio.patch.mix);
let distances = $derived(studio.distances);
/** the slider reaches a little past where the sound goes silent, so you can hear it stop */
let rangeM = $derived(Math.max(20, Math.round(distances.maxM * 1.1)));
let distanceM = $derived(Math.min(studio.context.distanceM, rangeM));
let bed = $derived(Object.values(BED).find(b => b.id === studio.context.bed) ?? BED.NONE);
let gone = $derived(mix.positional && distanceM >= distances.maxM);
const metres = m => (m < 10 ? `${m.toFixed(1)} m` : `${Math.round(m)} m`);
</script>

<div class="mix-bar context-bar" data-guide="context">
  <details open={studio.contextOpen} ontoggle={e => (studio.contextOpen = e.currentTarget.open)}>
    <summary>
      Context: {bed.label.toLowerCase()} · {metres(distanceM)}{mix.positional ? '' : ' (this sound is flat)'}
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
            max="1000"
            value={mix.referenceM}
            onchange={e => studio.setReferenceM(Number(e.currentTarget.value))}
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
            onchange={e => studio.setMaxM(Number(e.currentTarget.value))}
          >
          m
        </span>
      {:else}
        <p class="context-note">
          This sound is flat, heard the same everywhere, as your own car and the menus are: distance moves only the
          sounds placed in the world, such as a sequence's crash or siren ({fmt(distances.referenceM, 'm')} to
          {fmt(distances.maxM, 'm')}).
        </p>
      {/if}
    </div>
  </details>
  <Help key="context" />
</div>
