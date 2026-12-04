<!-- The hero's lineup: the game's cars in 3D, turning slowly on the road. Decorative: the hero says the same in its text, so a
     failure just leaves the band out, and a screen reader skips it. -->
<script lang="ts">
let failed = $state(false);

// an attachment: runs in the browser once the element exists (never while prerendering), and its cleanup runs when it goes
function lineup(host: HTMLDivElement) {
  let stop = () => {};
  let gone = false;
  import('./hero-cars')
    .then(({ startHeroCars }) => {
      if (!gone) stop = startHeroCars(host);
    })
    .catch(err => {
      console.warn('Wiki: the hero lineup failed', err);
      if (!gone) failed = true;
    });
  return () => {
    gone = true;
    stop();
  };
}
</script>

{#if !failed}
  <div class="lineup" {@attach lineup} aria-hidden="true"></div>
{/if}

<style>
/* the road the hero fades into: the cars stand on its dark ground along the hero's foot, in the space under the wanted
   meter, so they show in the first screen rather than below the fold */
.lineup {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: clamp(130px, 18vh, 200px);
  overflow: hidden;
}
.lineup :global(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}
</style>
