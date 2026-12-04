<!-- The hero's chase: the Volvo you borrowed, and one police car behind it for each wanted star (hero-cars.ts). Decorative: the
     hero says the same in its text, so a failure just leaves the band out, and a screen reader skips it. -->
<script lang="ts">
import type { HeroLane } from './hero-cars';

let { stars = 0 }: { stars?: number } = $props();
let failed = $state(false);
let lane: HeroLane | undefined;

// an attachment: runs in the browser once the element exists (never while prerendering), and its cleanup runs when it goes
function chase(host: HTMLDivElement) {
  let gone = false;
  import('./hero-cars')
    .then(({ startHeroCars }) => {
      if (gone) return;
      lane = startHeroCars(host);
      lane.setStars(stars);
    })
    .catch(err => {
      console.warn('Wiki: the hero chase failed', err);
      if (!gone) failed = true;
    });
  return () => {
    gone = true;
    lane?.stop();
    lane = undefined;
  };
}

// the stars on the hero drive the police cars in and out
$effect(() => {
  lane?.setStars(stars);
});
</script>

{#if !failed}
  <div class="lineup" {@attach chase} aria-hidden="true"></div>
{/if}

<style>
/* the road the hero fades into: the chase runs along the hero's foot, in the space under the wanted meter, so it shows in
   the first screen rather than below the fold */
.lineup {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: clamp(130px, 18vh, 200px);
  overflow: hidden;
  pointer-events: none; /* decorative: the wanted meter above it is still clickable */
}
.lineup :global(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}
</style>
