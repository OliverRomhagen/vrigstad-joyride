<script lang="ts">
// The map over the game (#707): map.html in a frame that covers the page. The frame stays hidden behind a short card until
// the map has drawn its first frame (it posts 'joyride-map-ready'), so the page never shows a blank frame. It asks to close
// with 'joyride-map-close', when M, Esc or its close button is pressed in it. src/game/map-overlay.ts mounts it and unmounts it.
const { x, z, onClose }: { x: number; z: number; onClose: () => void } = $props();

let frame: HTMLIFrameElement | undefined = $state();
let ready = $state(false);

// only the map frame's own messages count: another frame or window posting one is ignored
function onMessage(e: MessageEvent) {
  if (e.source !== frame?.contentWindow) return;
  if (e.data === 'joyride-map-ready') ready = true;
  else if (e.data === 'joyride-map-close') onClose();
}
</script>

<svelte:window onmessage={onMessage} />

<div class="map-overlay" role="dialog" aria-label="Map of Vrigstad">
  {#if !ready}
    <p class="loading" role="status">Loading the map…</p>
  {/if}
  <iframe
    bind:this={frame}
    class:ready
    title="Map of Vrigstad"
    src="map.html?embed=1&focus={x.toFixed(1)},{z.toFixed(1)}"
  ></iframe>
</div>

<style>
.map-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  background: #dfe9ea;
}
iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  opacity: 0;
  transition: opacity 0.3s;
}
iframe.ready {
  opacity: 1;
}
.loading {
  position: relative;
  margin: 0;
  font:
    600 15px / 1.4 system-ui,
    sans-serif;
  color: #1d2a26;
}
</style>
