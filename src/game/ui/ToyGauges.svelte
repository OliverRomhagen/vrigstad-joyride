<script lang="ts">
// The RC toy you steer's height and reach in the speed plate, under its speed (./toy-gauges.svelte.ts): its height
// against its build's ceiling, for the plane and the helicopter, and its distance from you against the remote's range,
// each with a thin bar that has a tick where its limit starts and goes amber past it. Always shown while you steer;
// ./Altimeter.svelte is the opt-in scale beside the aim mark. Not a live region: a screen reader reads it when asked.
import { LIMIT_AMBER, type ToyGauges } from './toy-gauges.svelte';

const { gauges }: { gauges: ToyGauges } = $props();

const share = (v: number, top: number) => (top > 0 ? Math.min(1, Math.max(0, v / top)) : 0);
</script>

{#if gauges.shown}
  <div class="reads" style:--amber={LIMIT_AMBER}>
    {#if gauges.ceilingM > 0}
      <div class={['read', { near: gauges.nearCeiling }]}>
        <span class="words"
          ><span class="label">Height</span>
          <span class="value">{gauges.heightM}<span class="of">/{gauges.ceilingM} m</span></span></span
        >
        <span class="bar" style:--tick="{gauges.ceilingShare * 100}%" aria-hidden="true"
          ><span class="fill" style:width="{share(gauges.heightM, gauges.ceilingM) * 100}%"></span></span
        >
      </div>
    {/if}
    <div class={['read', { near: gauges.fading }]}>
      <span class="words"
        ><span class="label">Range</span>
        <span class="value">{gauges.distM}<span class="of">/{gauges.rangeM} m</span></span></span
      >
      <span class="bar" style:--tick="{gauges.fadeShare * 100}%" aria-hidden="true"
        ><span class="fill" style:width="{share(gauges.distM, gauges.rangeM) * 100}%"></span></span
      >
    </div>
  </div>
{/if}

<style>
/* under the speed, side by side, right-aligned with the plate */
.reads {
  display: flex;
  justify-content: flex-end;
  gap: 14px;
  margin-top: 4px;
  text-align: left;
}
.read {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 78px;
}
.words {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.label {
  font: 700 10px / 1 var(--display);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--dim);
}
.value {
  font: 700 14px / 1 var(--display);
  font-variant-numeric: tabular-nums;
}
.of {
  font-size: 10px;
  color: var(--dim);
}
.bar {
  position: relative;
  height: 3px;
  border-radius: 2px;
  background: rgba(244, 241, 230, 0.22);
}
/* where the bar turns amber: past this line is near the limit, whatever its colour */
.bar::after {
  content: "";
  position: absolute;
  top: -2px;
  bottom: -2px;
  left: var(--tick);
  width: 2px;
  background: var(--amber);
}
.fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 2px;
  background: var(--ink, #f4f1e6);
}
.near .fill {
  background: var(--amber);
}
.near .value {
  color: var(--amber);
}
</style>
