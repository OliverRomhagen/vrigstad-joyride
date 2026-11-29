// A Lucide icon as a plain SVG element, for page code built without Svelte, such as the weapons lab's buttons and wheel
// (#680). The icons come from @lucide/svelte, the package the menus and the wiki use, which ships only components: each
// is mounted once, its SVG kept, and a copy handed out every time it's shown.
import type { LucideIcon } from '@lucide/svelte';
import { flushSync, mount, unmount } from 'svelte';

const svgByIcon = new Map<LucideIcon, SVGSVGElement>();

/** A new copy of the icon's SVG, hidden from screen readers: the text beside it says the same. */
export function iconSvg(icon: LucideIcon): SVGSVGElement {
  let svg = svgByIcon.get(icon);
  if (!svg) {
    const host = document.createElement('span');
    const mounted = mount(icon, { target: host, props: { 'aria-hidden': 'true' } });
    flushSync(); // mount defers effects; the icon's attributes must be in place before the copy
    svg = (host.querySelector('svg') as SVGSVGElement).cloneNode(true) as SVGSVGElement;
    unmount(mounted);
    svgByIcon.set(icon, svg);
  }
  return svg.cloneNode(true) as SVGSVGElement;
}
