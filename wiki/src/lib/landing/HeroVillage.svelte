<!-- Vrigstad by day, along the foot of the front page's hero: the same village as the wiki's footer at nightfall (village.ts),
     with the road in front of it, where a red Volvo 240 drives in and parks by the village's sign. Each star of the hero's wanted
     level puts a police car behind it, and each change of it brings the lot in again. It only moves when the page opens and when
     the visitor clicks, for under 5 s each time, so it needs no pause button (WCAG 2.2.2); with reduced motion it stands parked.
     Decorative: the wanted level is the hero's button, which says it in words. -->
<script lang="ts">
import { forest, GROUND, H, SIGN, village, W } from '#lib/village';

let { stars }: { stars: number } = $props();

// the road runs in front of the village, so its cars are drawn larger than the houses, as near the viewer
const ROAD_Y = 188;
const CAR_SCALE = 1.5; // and larger again than that, to be seen at all: at the houses' own scale a car would be 4 px tall
const POLICE_GAP = 62 * CAR_SCALE; // from one car's back to the next's, in the drawing's units
const POLICE = [0, 1, 2];
</script>

<svg
  class="hero-village"
  viewBox="0 0 {W} {H}"
  preserveAspectRatio="xMidYMax slice"
  aria-hidden="true"
  focusable="false"
>
  <defs>
    <linearGradient id="hero-village-haze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8fb0c4" stop-opacity="0" />
      <stop offset="0.75" stop-color="#8fb0c4" stop-opacity="0.45" />
      <stop offset="1" stop-color="#8fb0c4" stop-opacity="0" />
    </linearGradient>
    <!-- the Swedish police's blue and yellow checks, in a car's own units -->
    <pattern id="hero-village-checks" width="12" height="4" patternUnits="userSpaceOnUse">
      <rect width="6" height="4" class="check-blue" />
      <rect x="6" width="6" height="4" class="check-yellow" />
    </pattern>
  </defs>
  <rect width={W} height={GROUND} fill="url(#hero-village-haze)" />
  <path d={forest} class="forest" />
  <rect y={GROUND - 10} width={W} height={H - GROUND + 10} class="forest" />
  <path d={village} class="ground" />
  <rect y={GROUND} width={W} height={H - GROUND} class="ground" />
  <!-- the village's sign by day, in its own colours -->
  <rect x={SIGN.x + 57} y={SIGN.y + 40} width="4" height={GROUND - SIGN.y - 40} class="post" />
  <rect x={SIGN.x} y={SIGN.y} width="118" height="42" rx="4" class="sign-plate" />
  <text x={SIGN.x + 59} y={SIGN.y + 29} text-anchor="middle" class="sign-name">Vrigstad</text>
  <path d="M0,{ROAD_Y + 4}H{W}" class="lane" />

  {#key stars}
    <g class="convoy">
      {#each POLICE as i (i)}
        {#if i < stars}
          <!-- a police estate: white, with the checked band and a light bar, on the Volvo's roofline -->
          <g transform="translate({-POLICE_GAP * (i + 1)} {ROAD_Y}) scale({CAR_SCALE})">
            <path d="M0,-4V-21L2,-23H38L42,-14H54V-4Z" class="police" />
            <path d="M4,-15V-21H36L39,-15Z" class="glass" />
            <rect x="25" y="-21" width="2" height="6" class="police" />
            <rect y="-12" width="54" height="4" fill="url(#hero-village-checks)" />
            <rect x="15" y="-26" width="6" height="3" class="beacon left" />
            <rect x="21" y="-26" width="6" height="3" class="beacon right" />
            <circle cx="11" cy="-4" r="4.5" class="tyre" />
            <circle cx="44" cy="-4" r="4.5" class="tyre" />
          </g>
        {/if}
      {/each}
      <!-- the Volvo 240: a brick with an upright cabin, a long flat roof and its black bumpers sticking out -->
      <g transform="translate(0 {ROAD_Y}) scale({CAR_SCALE})">
        <path d="M0,-5V-14H8L11,-23H38L42,-14H54V-5Z" class="volvo" />
        <path d="M13,-15L15,-21H36L39,-15Z" class="glass" />
        <rect x="25" y="-21" width="2" height="6" class="volvo" />
        <rect x="-2" y="-9" width="6" height="3.5" class="bumper" />
        <rect x="50" y="-9" width="6" height="3.5" class="bumper" />
        <circle cx="11" cy="-4" r="4.5" class="tyre" />
        <circle cx="44" cy="-4" r="4.5" class="tyre" />
      </g>
    </g>
  {/key}
</svg>

<style>
.hero-village {
  display: block;
  width: 100%;
  height: max(150px, 12.5vw);
  pointer-events: none;
}
.forest {
  fill: #35434f;
}
.ground {
  fill: var(--road);
}
.post {
  fill: #6c707a;
}
.sign-plate {
  fill: var(--sign-blue);
  stroke: #fff;
  stroke-width: 2.5;
}
.sign-name {
  font: 700 24px var(--font); /* in the drawing's own units, not the page's */
  fill: #fff;
}
.lane {
  stroke: var(--cream);
  stroke-opacity: 0.18;
  stroke-width: 1.5;
  stroke-dasharray: 18 22;
}
.volvo {
  fill: #b51f2a;
}
.police {
  fill: #e9edf0;
}
.check-blue {
  fill: var(--sign-blue);
}
.check-yellow {
  fill: #d7e02a;
}
.bumper {
  fill: #16171b;
}
.glass {
  fill: #9fb9c9;
}
.tyre {
  fill: #121317;
}
.beacon {
  fill: #2f7de1;
}
/* parked by the sign: the Volvo, and up to three police behind it, in the middle a phone shows (x 530–1070) */
.convoy {
  transform: translateX(930px);
}
@media (prefers-reduced-motion: no-preference) {
  /* in from the left, the last police car out of sight, slowing to a stop by the sign */
  .convoy {
    animation: drive-in 3.5s cubic-bezier(0.2, 0.6, 0.3, 1) both;
  }
  /* the light bar's halves alternate, 2.5 flashes a second as the page's blue lights do,
     and stop after six (4.8 s): blinking that goes on past 5 s needs a way to stop it (WCAG 2.2.2) */
  .beacon {
    animation: beacon 0.8s step-end 6;
  }
  .beacon.right {
    animation-delay: 0.4s;
  }
}
@keyframes drive-in {
  from {
    transform: translateX(-420px);
  }
}
@keyframes beacon {
  50% {
    fill: #0b2a52;
  }
}
@media (width <= 47.5em) {
  .hero-village {
    height: 120px;
  }
}
</style>
