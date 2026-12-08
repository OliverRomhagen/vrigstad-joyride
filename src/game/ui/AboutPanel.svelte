<script lang="ts">
// What this page runs on, at the foot of the pause menu (#876): the renderer and the build, so a screenshot of the menu
// says both in a bug report. Fixed once the page has started, so plain props, not state.
import { RendererKind } from '#game/sim/renderer-kind';

const { renderer, build }: { renderer: RendererKind; build: string } = $props();

/** How each renderer is named to the player: WebGPU, or why it isn't. */
const DRAWN_WITH: Record<RendererKind, string> = {
  [RendererKind.WEBGPU]: 'WebGPU',
  [RendererKind.WEBGL2]: 'WebGL 2 (WebGPU fallback)', // not "no WebGPU": ?gpu=webgl2 forces it, and a GPU can be blocked
  [RendererKind.WEBGL]: "WebGL (WebGPU couldn't start)",
};
</script>

<section aria-labelledby="about-t">
  <h3 id="about-t">About</h3>
  <dl>
    <dt>Drawn with</dt>
    <dd>{DRAWN_WITH[renderer]}</dd>
    <dt>Build</dt>
    <dd>{build}</dd>
  </dl>
</section>

<style>
section {
  margin-top: 16px;
  color: var(--dim);
  font-size: 12px;
}
h3 {
  margin: 0 0 4px;
  font: 600 12px var(--display);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 10px;
  margin: 0;
}
dd {
  margin: 0;
}
</style>
