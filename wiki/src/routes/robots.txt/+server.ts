import { LIVE_SITE_URL } from '#lib/site';

// Search engines may read the whole site, and find the sitemap here. PR previews and the playtest (pr-preview/) aren't blocked:
// a blocked page can't be read, so its "noindex" (routes/+layout.svelte) would go unseen and the page could still be listed
// by its address alone. Only the live site's copy counts, at the domain's root; a preview's sits in its folder, unread.

// an endpoint doesn't take routes/+layout.ts's prerender, so it says so itself; SvelteKit reads it, which Fallow can't see
// fallow-ignore-next-line unused-export
export const prerender = true;

export const GET = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${LIVE_SITE_URL}sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain' },
  });
