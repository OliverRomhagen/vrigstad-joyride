<!-- A feature card's icon as the Swedish road sign you'd pass on the way: a blue information square, a yellow warning
     triangle with its red border, or the orange slow-vehicle triangle on the back of every EPA-traktor, which carries no
     symbol. Each is drawn in the same 100 × 100 box, so the titles under them line up. Decorative: the card's title says
     what it is. -->
<script lang="ts" module>
export const SignKind = {
  INFO: 'info',
  WARNING: 'warning',
  SLOW_VEHICLE: 'slow-vehicle',
} as const;
export type SignKind = (typeof SignKind)[keyof typeof SignKind];
</script>

<script lang="ts">
import type { LucideIcon } from '@lucide/svelte';

let { kind, icon: Icon }: { kind: SignKind; icon?: LucideIcon } = $props();

// the triangle's corners, and its inner panel's: the slow-vehicle sign's orange is the same size as a warning sign's yellow,
// about 58 % of the side, as on the road
const TRIANGLE = '50,12 94,92 6,92';
const PANEL = '50,35 75.4,81 24.6,81';
</script>

<svg class="road-sign" viewBox="0 0 100 100" aria-hidden="true">
  {#if kind === SignKind.INFO}
    <rect class="blue" x="8" y="8" width="84" height="84" rx="10" />
    <rect class="rim" x="11" y="11" width="78" height="78" rx="7" />
    {#if Icon}
      <Icon x={24} y={24} size={52} strokeWidth={2.25} class="glyph-white" />
    {/if}
  {:else if kind === SignKind.WARNING}
    <polygon class="red" points={TRIANGLE} />
    <polygon class="yellow" points={PANEL} />
    {#if Icon}
      <Icon x={33} y={49} size={34} strokeWidth={2.5} class="glyph-black" />
    {/if}
  {:else}
    <polygon class="slow-red" points={TRIANGLE} />
    <polygon class="orange" points={PANEL} />
  {/if}
</svg>

<style>
/* the icon is a component, so its class reaches it only through :global */
.road-sign :global(.glyph-white) {
  color: #fff;
}
.road-sign :global(.glyph-black) {
  color: #111;
}
.road-sign {
  display: block;
  width: 56px;
  height: 56px;
}
.blue {
  fill: var(--sign-blue);
}
.rim {
  fill: none;
  stroke: #fff;
  stroke-width: 3.5; /* close to the edge, as on a Swedish blue sign */
}
/* a warning sign's red border, inside the thin yellow edge it has on the road */
.red {
  fill: #c8202f;
  stroke: var(--gold);
  stroke-width: 4;
  stroke-linejoin: round;
}
.yellow {
  fill: var(--gold);
  stroke: var(--gold);
  stroke-width: 3;
  stroke-linejoin: round;
}
.slow-red {
  fill: #b3121f;
  stroke: #b3121f;
  stroke-width: 4; /* the same outer size as the warning triangles */
  stroke-linejoin: round;
}
.orange {
  fill: #f26419;
  stroke: #f26419;
  stroke-width: 3;
  stroke-linejoin: round;
}
</style>
