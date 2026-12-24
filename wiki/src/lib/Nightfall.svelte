<!-- Vrigstad at nightfall, under the wiki's footer: the sky from the top of the page comes back as the last light behind the
     forest, a few houses and the church, and the village's sign by the road. A drawing, not the game's rendering (village.ts). -->
<script lang="ts">
import { forest, GROUND, H, SIGN, village, W, windows } from './village';
</script>

<svg class="nightfall" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="nightfall-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1d1f24" stop-opacity="0" />
      <stop offset="0.55" stop-color="#3d3140" stop-opacity="0.7" />
      <stop offset="1" stop-color="#8f565b" stop-opacity="0.5" />
    </linearGradient>
  </defs>
  <rect width={W} height={H} fill="url(#nightfall-sky)" />
  <path d={forest} fill="#221f28" />
  <rect y={GROUND - 10} width={W} height={H - GROUND + 10} fill="#221f28" />
  <path d={village} class="ground" />
  <rect y={GROUND} width={W} height={H - GROUND} class="ground" />
  {#each windows as lit (lit.x)}
    <rect x={lit.x} y={lit.y} width="7" height="8" fill="#f3c98b" opacity="0.55" />
  {/each}
  <!-- the village's name on a blue Swedish place-name sign. Solid, so the forest doesn't show through it, in colours
       already dimmed by the dusk: a sign's blue, white and grey, each mixed about half and half with the evening behind -->
  <g>
    <rect x={SIGN.x + 57} y={SIGN.y + 40} width="4" height={GROUND - SIGN.y - 40} fill="#313239" />
    <rect x={SIGN.x} y={SIGN.y} width="118" height="42" rx="4" fill="#1b304a" stroke="#71747d" stroke-width="2.5" />
    <text x={SIGN.x + 59} y={SIGN.y + 29} text-anchor="middle" fill="#7c8088" class="nightfall-sign">Vrigstad</text>
  </g>
</svg>

<style>
/* the window's full width, under the footer */
.nightfall {
  display: block;
  width: 100%;
  /* the drawing's own shape (1600 × 200) on a window wider than 1440px, so the church's spire stays in */
  height: max(180px, 12.5vw);
  pointer-events: none;
}
/* the village and the ground it stands on, which the footer goes on with under the drawing */
.ground {
  fill: var(--ground);
}
.nightfall-sign {
  font: 700 24px var(--font); /* in the drawing's own units, not the page's */
}
@media (width <= 47.5em) {
  /* shorter, so a phone shows the village and the sign across */
  .nightfall {
    height: 120px;
  }
}
</style>
