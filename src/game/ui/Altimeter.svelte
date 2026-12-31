<script lang="ts">
// The altimeter above the speed plate while you fly an RC plane or helicopter, with the `rc-altimeter` setting on
// (./toy-gauges.svelte.ts): a vertical scale from the ground to a step past the build's ceiling, numbered at even
// steps, with the ceiling drawn in amber, a faint band under it where the motor's climb runs out, and a cross-bar that
// rises and falls with the toy, its height beside it. Hidden from a screen reader: the speed plate says the height.
import { altimeterScale, LIMIT_AMBER, type ToyGauges } from './toy-gauges.svelte';

const { gauges }: { gauges: ToyGauges } = $props();

const scale = $derived(altimeterScale(gauges.ceilingM));
// every half step, numbered on the whole ones but near the ceiling, whose line has its own number
const ticks = $derived(
  Array.from({ length: (scale.topM / scale.stepM) * 2 + 1 }, (_, i) => ({
    m: (i * scale.stepM) / 2,
    major: i % 2 === 0,
  })),
);
const at = (m: number) => `${Math.min(1, Math.max(0, m / scale.topM)) * 100}%`;
</script>

{#if gauges.shown && gauges.altimeter}
  <div class={['altimeter', { near: gauges.nearCeiling }]} aria-hidden="true" style:--amber={LIMIT_AMBER}>
    <div class="scale">
      <span
        class="fade"
        style:bottom={at(gauges.ceilingM * gauges.ceilingShare)}
        style:top="calc(100% - {at(gauges.ceilingM)})"
      ></span>
      {#each ticks as t (t.m)}
        <span class={['tick', { major: t.major }]} style:bottom={at(t.m)}>
          {#if t.major && Math.abs(t.m - gauges.ceilingM) >= scale.stepM / 2}
            <span class="num">{t.m}</span>
          {/if}
        </span>
      {/each}
      <span class="ceiling" style:bottom={at(gauges.ceilingM)}><span class="num">{gauges.ceilingM}</span></span>
      <span class="cross" style:bottom={at(gauges.heightM)}><span class="now">{gauges.heightM}</span></span>
    </div>
  </div>
{/if}

<style>
/* a slim scale stacked above the speed plate, in the bottom-right column (#br), so it hides and dims with the HUD; no
   plate of its own, only a dark edge round its lines and numbers to read over the sky, and a box behind the height */
.altimeter {
  --dim: rgba(244, 241, 230, 0.8);
  padding: 6px 4px 6px 40px;
  color: var(--ink, #f4f1e6);
  pointer-events: none;
  filter: drop-shadow(0 0 1px rgba(10, 14, 12, 0.9)) drop-shadow(0 1px 2px rgba(10, 14, 12, 0.6));
}
.scale {
  position: relative;
  width: 30px;
  height: 150px;
  border-left: 2px solid var(--ink, #f4f1e6);
}
/* the band under the ceiling where the motor's climb runs out */
.fade {
  position: absolute;
  left: -2px;
  width: 6px;
  background: var(--amber);
  opacity: 0.45;
}
.tick {
  position: absolute;
  left: 0;
  width: 5px;
  height: 1px;
  background: var(--dim);
  translate: 0 50%;
}
.tick.major {
  width: 9px;
  height: 2px;
  background: var(--ink, #f4f1e6);
}
.num {
  position: absolute;
  left: 13px;
  top: 50%;
  translate: 0 -50%;
  font: 700 12px / 1 var(--display);
  font-variant-numeric: tabular-nums;
  color: var(--ink, #f4f1e6);
  white-space: nowrap;
}
.ceiling {
  position: absolute;
  left: -4px;
  width: 20px;
  height: 2px;
  background: var(--amber);
  translate: 0 50%;
}
.ceiling .num {
  left: 17px;
  color: var(--amber);
}
/* the cross-bar: across the scale at the toy's height, the number in a box to its left */
.cross {
  position: absolute;
  left: -10px;
  width: 26px;
  height: 2px;
  background: var(--ink, #f4f1e6);
  box-shadow: 0 0 0 1px rgba(10, 14, 12, 0.6);
  translate: 0 50%;
}
.now {
  position: absolute;
  right: calc(100% + 3px);
  top: 50%;
  translate: 0 -50%;
  min-width: 3ch;
  padding: 2px 4px;
  border-radius: 3px;
  background: var(--hud, rgba(16, 22, 20, 0.74));
  font: 700 13px / 1 var(--display);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.near .cross {
  background: var(--amber);
}
.near .now {
  color: var(--amber);
}
/* a phone held sideways: no room above the speed plate, which it would push off the bottom; the free strip at the top
   instead, between the aim mark and the plates on the right */
@media (max-height: 420px) {
  .altimeter {
    position: fixed;
    top: calc(10px + env(safe-area-inset-top, 0px));
    left: calc(50% + clamp(70px, 12vw, 160px));
  }
  .scale {
    height: 96px;
  }
}
/* a phone held upright: shorter, so the E prompt above it still has room */
@media (pointer: coarse) and (max-width: 560px) {
  .scale {
    height: 110px;
  }
}
@media (prefers-contrast: more) {
  .now {
    background: rgba(10, 14, 12, 0.9);
  }
}
</style>
