<script lang="ts">
// what every page of the site shares, the game and the map too: the game's own self-hosted Saira and Barlow (#389), so the site
// asks no third party for its fonts either (a browser downloads only the files it draws with, src/fonts/families.ts), and the
// tags a search engine and a shared link read. The front page's and the wiki's base styles are in (site)/, the game's and the
// map's in (play)/. The wiki's frame is in (site)/wiki/, and the marketing page ((site)/, the front page) brings its own header and footer.
import '#fonts/families';
import { LIVE_SITE_URL, SEARCHABLE } from '#lib/site';
import { beforeNavigate } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';

let { children } = $props();

// The game and the map own the whole page while they run (listeners on the window, the pointer lock, the test hook) and
// can't be taken down in place yet, so going into or out of one is a full page load, as when they were pages of their own
// (#1268). A link within one page, such as to an #anchor, stays as it is.
const PLAY_ROUTES = '/(play)/';
const isPlay = (routeId: string | null | undefined) => routeId?.startsWith(PLAY_ROUTES) ?? false;
beforeNavigate(({ from, to, cancel, willUnload }) => {
  if (willUnload || !to) return;
  if (!isPlay(from?.route.id) && !isPlay(to.route.id)) return;
  if (from && to.url.pathname === from.url.pathname && to.url.search === from.url.search) return;
  cancel();
  location.href = to.url.href;
});

// The page's own address on the live site, whatever build this is: a preview's copy of a page names the live one, so a search
// engine that finds the copy credits the original, and a link shared from a preview shows the live page's address
// resolve('/(site)') is relative while the pages prerender (../../ on a page two folders down), so against the page's own address it
// gives the base path: / live, /pr-preview/pr-<n>/ in a preview
const canonical = $derived(
  `${LIVE_SITE_URL}${page.url.pathname.slice(new URL(resolve('/(site)'), page.url.href).pathname.length)}`,
);
// the picture a shared link shows (Open Graph, and X's large card): the poster's chase, framed wide, from tools/trailer/share-card.js.
// On the live site, as only the deploy copies media/ next to the pages. A page can give its own after this one.
const SHARE_CARD = `${LIVE_SITE_URL}media/share-card.jpg`;
</script>

<svelte:head>
  <!-- the game and the map give their own, which reaches into a notched phone's corners; one tag a page, in its HTML -->
  {#if !isPlay(page.route.id)}
    <meta name="viewport" content="width=device-width, initial-scale=1">
  {/if}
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
