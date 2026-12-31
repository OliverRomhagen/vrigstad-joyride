<script lang="ts">
// The gauges beside the RC toy you steer (./toy-gauges.svelte.ts): height against the build's ceiling, for the plane
// and the helicopter, and distance against the remote's range, each a slim bar that fills upwards and goes amber near
// its limit, right of the screen's middle, where flying games put them by the crosshair. Hidden from a screen reader:
// the speed plate says the height and the signal in words.
import { LIMIT_AMBER, type ToyGauges } from './toy-gauges.svelte';

const { gauges }: { gauges: ToyGauges } = $props();

const share = (v: number, top: number) => (top > 0 ? Math.min(1, Math.max(0, v / top)) : 0);
</script>

{#if gauges.shown}
  <div class="gauges" aria-hidden="true" style:--amber={LIMIT_AMBER}>
    {#if gauges.ceilingM > 0}
      <div class={['gauge', { near: gauges.high }]}>
        <span class="bar"
          ><span class="fill" style:height="{share(gauges.heightM, gauges.ceilingM) * 100}%"></span></span
        >
        <span class="words">
          <span class="label">Height</span>
          <span class="value">{gauges.heightM}<span class="of">/{gauges.ceilingM} m</span></span>
        </span>
      </div>
    {/if}
    <div class={['gauge', { near: gauges.farOut }]}>
      <span class="bar"><span class="fill" style:height="{share(gauges.distM, gauges.rangeM) * 100}%"></span></span>
      <span class="words">
        <span class="label">Range</span>
        <span class="value">{gauges.distM}<span class="of">/{gauges.rangeM} m</span></span>
      </span>
    </div>
  </div>
{/if}

<style>
/* right of the screen's middle, clear of the toy the camera keeps there; under the HUD's own plates and menus */
.gauges {
  position: fixed;
  left: calc(50% + clamp(70px, 12vw, 160px));
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
  z-index: 4;
}
.gauge {
  display: flex;
  align-items: stretch;
  gap: 6px;
  padding: 5px 8px 5px 5px;
  border-radius: 4px;
  background: rgba(16, 22, 20, 0.62);
  color: var(--ink, #f4f1e6);
}
.bar {
  position: relative;
  width: 5px;
  height: 40px;
  border-radius: 3px;
  background: rgba(244, 241, 230, 0.22);
  overflow: hidden;
}
.fill {
  position: absolute;
  inset: auto 0 0;
  border-radius: 3px;
  background: var(--ink, #f4f1e6);
}
.words {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.label {
  font: 700 11px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--dim, #b9b5a6);
}
.value {
  font: 700 16px / 1 var(--display);
  font-variant-numeric: tabular-nums;
}
.of {
  font-size: 11px;
  color: var(--dim, #b9b5a6);
}
/* near the limit: the minimap's amber line where the signal breaks up */
.near .fill {
  background: var(--amber);
}
.near .value {
  color: var(--amber);
}
@media (max-width: 759.98px) {
  .gauges {
    left: auto;
    right: 10px;
  }
}
</style>
