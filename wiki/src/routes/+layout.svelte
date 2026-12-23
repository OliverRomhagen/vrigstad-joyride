<script lang="ts">
// what every page of the site shares: the colours and base styles, and the game's own self-hosted Barlow (#389), so the site asks
// no third party for its fonts either; a browser downloads only the weights it draws with, here Barlow Condensed's 600 and 700.
// The wiki's frame is in routes/wiki/, and the marketing page (routes/, the front page) brings its own header and footer.
import '#lib/wiki.css';
import '#fonts/barlow';
import { LIVE_SITE_URL, SEARCHABLE } from '#lib/site';
import { resolve } from '$app/paths';
import { page } from '$app/state';

let { children } = $props();

// The page's own address on the live site, whatever build this is: a preview's copy of a page names the live one, so a search
// engine that finds the copy credits the original, and a link shared from a preview shows the live page's address
// resolve('/') is relative while the pages prerender (../../ on a page two folders down), so against the page's own address it
// gives the base path: / live, /pr-preview/pr-<n>/ in a preview
const canonical = $derived(
  `${LIVE_SITE_URL}${page.url.pathname.slice(new URL(resolve('/'), page.url.href).pathname.length)}`,
);
// the picture a shared link shows (Open Graph, and X's large card): the poster's chase, framed wide, from tools/trailer/share-card.js.
// On the live site, as only the deploy copies media/ next to the pages. A page can give its own after this one.
const SHARE_CARD = `${LIVE_SITE_URL}media/share-card.jpg`;
</script>

<svelte:head>
  {#if !SEARCHABLE || page.error}
    <meta name="robots" content="noindex">
  {:else}
    <link rel="canonical" href={canonical}>
  {/if}
  <meta property="og:url" content={canonical}>
  <meta property="og:image" content={SHARE_CARD}>
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta
    property="og:image:alt"
    content="A red Volvo 240 ahead of three police cars on a village street, beside the title Vrigstad Joyride"
  >
  <meta name="twitter:card" content="summary_large_image">
</svelte:head>

{@render children()}
