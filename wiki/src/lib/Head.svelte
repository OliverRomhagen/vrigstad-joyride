<!-- What a page puts in the document's head: its title, which SvelteKit also reads out after a navigation, its description,
     and the same two for a link shared elsewhere (Open Graph). -->
<script lang="ts">
import { tabTitle } from './site';

const SITE = 'Vrigstad wiki';

let { title, description }: { title?: string; description?: string } = $props();
const full = $derived(tabTitle(title ? `${title} · ${SITE}` : SITE));
</script>

<svelte:head>
  <title>{full}</title>
  <meta property="og:title" content={title ?? SITE}>
  <!-- the whole site's name, as the front page, the game and the map give it -->
  <meta property="og:site_name" content="Vrigstad Joyride">
  <meta property="og:type" content="article">
  {#if description}
    <meta name="description" content={description}>
    <meta property="og:description" content={description}>
  {/if}
</svelte:head>
