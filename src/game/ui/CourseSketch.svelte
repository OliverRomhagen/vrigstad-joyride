<script lang="ts">
// A course's sketch on a setup's card (sim/mode-setup.ts SetupSketch), north up: the lakes, the buildings and the
// streets round it, as a map, then the route, the course's marks and a signal's reach in gold over them. Drawn in world
// metres (x east, z south, which is the SVG's own down), with the marks sized from the sketch's span so they read the
// same on a phone and a desktop. The words for it are the card's: this is a picture only.
import { type SetupSketch, SketchMarkKind, SketchRoute } from '#game/sim/mode-setup';

const { sketch, chosen }: { sketch: SetupSketch; chosen: boolean } = $props();

const x0 = $derived(sketch.box[0]);
const z0 = $derived(sketch.box[1]);
const w = $derived(sketch.box[2] - sketch.box[0]);
const h = $derived(sketch.box[3] - sketch.box[1]);
// one unit of the marks' size, in metres
const u = $derived(Math.max(w, h) / 64);

// a line of points x, z, … as an SVG path, closed for an outline
function pathOf(p: readonly number[], closed: boolean): string {
  let d = '';
  for (let i = 0; i + 1 < p.length; i += 2) d += `${i ? 'L' : 'M'}${p[i]} ${p[i + 1]}`;
  return closed && d ? `${d}Z` : d;
}
const waterD = $derived(sketch.water.map(p => pathOf(p, true)).join(''));
const blocksD = $derived(sketch.blocks.map(p => pathOf(p, true)).join(''));
const streetsD = $derived(sketch.streets.map(p => pathOf(p, false)).join(''));

// the route through the marks but the start, in order, and back to the first for a loop
const routeD = $derived.by(() => {
  if (!sketch.route || sketch.route === SketchRoute.NONE) return '';
  const on = sketch.marks.filter(m => m.kind !== SketchMarkKind.START).flatMap(m => [m.x, m.z]);
  return pathOf(on, sketch.route === SketchRoute.LOOP);
});

// a ring or a gate across its heading: the way it is passed is (sin h, -cos h), across it (cos h, sin h)
const across = (hd = 0) => ({ x: Math.cos(hd), z: Math.sin(hd) });
// the drops, numbered in their order
const dropNumber = (i: number) => sketch.marks.slice(0, i + 1).filter(m => m.kind === SketchMarkKind.DROP).length;
</script>

<svg
  class={['sketch', { chosen }]}
  viewBox="{x0} {z0} {w} {h}"
  preserveAspectRatio="xMidYMid slice"
  aria-hidden="true"
  focusable="false"
>
  <rect class="ground" x={x0} y={z0} width={w} height={h} />
  {#if waterD}
    <path class="water" d={waterD} />
  {/if}
  {#if blocksD}
    <path class="blocks" d={blocksD} />
  {/if}
  {#if streetsD}
    <path class="streets" d={streetsD} stroke-width={u * 0.7} />
  {/if}
  {#if sketch.reach}
    <circle class="reach" cx={sketch.reach.x} cy={sketch.reach.z} r={sketch.reach.r} stroke-width={u * 0.5} />
  {/if}
  {#if routeD}
    <path class="route" d={routeD} stroke-width={u * 0.45} stroke-dasharray="{u * 1.4} {u}" />
  {/if}
  {#each sketch.marks as m, i (i)}
    {#if m.kind === SketchMarkKind.RING || m.kind === SketchMarkKind.GATE}
      {@const a = across(m.h)}
      {@const r = Math.max(m.radius ?? 0, u * 1.6)}
      {#if m.kind === SketchMarkKind.RING}
        <line
          class="ring"
          x1={m.x - a.x * r}
          y1={m.z - a.z * r}
          x2={m.x + a.x * r}
          y2={m.z + a.z * r}
          stroke-width={u * 0.9}
        />
      {:else}
        <circle class="post" cx={m.x - a.x * r} cy={m.z - a.z * r} r={u * 0.7} />
        <circle class="post" cx={m.x + a.x * r} cy={m.z + a.z * r} r={u * 0.7} />
      {/if}
    {:else if m.kind === SketchMarkKind.DROP}
      <circle class="drop" cx={m.x} cy={m.z} r={u * 2.2} stroke-width={u * 0.4} />
      <text class="n" x={m.x} y={m.z} font-size={u * 2.6}>{dropNumber(i)}</text>
    {:else if m.kind === SketchMarkKind.PICKUP}
      <rect class="pickup" x={m.x - u * 1.5} y={m.z - u * 1.5} width={u * 3} height={u * 3} />
    {:else}
      <circle class="start" cx={m.x} cy={m.z} r={u * 1.3} stroke-width={u * 0.5} />
    {/if}
  {/each}
</svg>

<style>
.sketch {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 3px;
}
.ground {
  fill: #1d2a24;
}
.water {
  fill: #2c4a58;
}
.blocks {
  fill: #3a463f;
}
.streets {
  fill: none;
  stroke: #5d6a60;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.reach {
  fill: rgba(240, 200, 60, 0.07);
  stroke: rgba(240, 200, 60, 0.55);
  stroke-dasharray: 2 1.5;
}
.route {
  fill: none;
  stroke: rgba(240, 200, 60, 0.6);
  stroke-linejoin: round;
}
.ring {
  stroke: var(--gold);
  stroke-linecap: round;
}
.post,
.pickup {
  fill: var(--gold);
}
.drop {
  fill: var(--card-ink-bg, #101614);
  stroke: var(--gold);
}
.n {
  fill: var(--gold);
  font-family: var(--display);
  font-weight: 700;
  text-anchor: middle;
  dominant-baseline: central;
}
.start {
  fill: #f4f1e6;
  stroke: var(--card-ink-bg, #101614);
}
/* the cards not chosen draw their map quieter, so the chosen one leads */
.sketch:not(.chosen) {
  opacity: 0.72;
}
@media (prefers-reduced-motion: no-preference) {
  .sketch {
    transition: opacity 120ms ease-out;
  }
}
</style>
