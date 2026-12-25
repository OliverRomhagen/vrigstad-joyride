import { lore } from '#lib/lore';
import { LIVE_SITE_URL } from '#lib/site';

// Every page a search engine should know, at its live address, whatever build this is: the front page, the game and its map, the wiki's home,
// each of its pages from docs/lore/, and its garage and map. The redirects (about/, wiki/about) aren't pages and stay out.
// Prerendered into the site's root, where robots.txt names it.

const PATHS = ['', 'play/', 'play/map.html', 'wiki/', 'wiki/garage', 'wiki/map'];

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c] ?? c);

// an endpoint doesn't take routes/+layout.ts's prerender, so it says so itself; SvelteKit reads it, which Fallow can't see
// fallow-ignore-next-line unused-export
export const prerender = true;

export const GET = () => {
  const paths = [...PATHS, ...lore.all.map(e => `wiki/${e.slug}`)];
  const urls = paths.map(p => `  <url><loc>${escapeXml(`${LIVE_SITE_URL}${p}`)}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
