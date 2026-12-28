<script lang="ts">
// The 3D map, at /play/map.html (#1268): its markup is prerendered, and src/map/main.ts starts in the browser, finding
// the page's elements by id. Its styles are global.
import { onMount } from 'svelte';
import { tabTitle } from '#lib/site';
import { reloadOnStaleFiles } from '#lib/stale-files';
import { version } from '$app/env';
import './map.css';

const TITLE = 'Vrigstad in 3D';
const DESCRIPTION = 'The village of Vrigstad, Sweden, in 3D: every building and street, from OpenStreetMap and elevation data.';

onMount(() => {
  if (import.meta.env.SSR) return; // keeps the map out of the prerender's own build
  reloadOnStaleFiles(version); // a tab left open across a deploy reloads once, rather than missing what loads late (#2350)
  import('../../../../../../src/map/main').catch(err => console.error(err));
});
</script>

<svelte:head>
  <title>{tabTitle(TITLE)}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="claude:viewport-fit-sides" content="cover">
  <meta name="description" content={DESCRIPTION}>
  <meta property="og:title" content={TITLE}>
  <meta property="og:description" content={DESCRIPTION}>
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Vrigstad Joyride">
</svelte:head>

<!-- Every link out of the map is a full page load (the root layout's beforeNavigate), so the router doesn't take it, nor
     download the next page's code on a hover or a tap it would throw away: its hover and tap listeners return at once (#2257) -->
<div id="stage" data-sveltekit-reload data-sveltekit-preload-data="off">
  <canvas id="gl" tabindex="0" aria-label="3D terrain model of Vrigstad. Drag to rotate, scroll or pinch to zoom, right-drag or two-finger drag to pan."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <div id="fail" hidden>This map needs WebGPU or WebGL 2, which this browser or view does not provide.</div>
  <div id="ui">
    <header id="title" class="panel">
      <h1>Vrigstad</h1>
      <p class="where">576 96 · Sävsjö kommun · Jönköpings län</p>
      <p><span class="coord">57.3555° N, 14.4756° E</span> · <span id="relief"></span></p>
    </header>
    <div id="tools">
      <div class="btns panel">
        <button type="button" id="b-reset">Reset view</button>
        <button type="button" id="b-top">Top-down</button>
        <button type="button" id="b-in" aria-label="Zoom in">Zoom in +</button>
        <button type="button" id="b-out" aria-label="Zoom out">Zoom out −</button>
        <label class="check"><input type="checkbox" id="c-labels" checked> Place names</label>
      </div>
      <div id="north" class="panel" title="North">
        <svg viewBox="-15 -15 30 30" id="north-svg" aria-label="North arrow"><g id="north-g">
          <path class="n" d="M0-13 5 0H-5Z"/><path class="s" d="M0 13 5 0H-5Z"/></g></svg>
      </div>
    </div>
    <details id="legend" class="panel" open>
      <summary>Legend</summary>
      <ul id="legend-list"></ul>
      <p class="note">2.6 × 2.35 km. Terrain height is drawn at 2×. Building heights are estimated from footprint size because the source has none. Drag to rotate, scroll or pinch to zoom, right-drag to pan.</p>
    </details>
    <div id="credit" class="panel">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors. Elevation: Mapzen terrain tiles.</div>
  </div>
</div>
