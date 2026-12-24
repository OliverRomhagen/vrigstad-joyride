<script lang="ts">
import ArrowRight from '@lucide/svelte/icons/arrow-right';
import House from '@lucide/svelte/icons/house';
import Menu from '@lucide/svelte/icons/menu';
import Search from '@lucide/svelte/icons/search';
import X from '@lucide/svelte/icons/x';
import { onMount } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { MediaQuery } from 'svelte/reactivity';
import { DRAWER_ID, MAIN_ID } from '#lib/anchors';
import { filterShortcut, isFilterShortcut, matchesFilter } from '#lib/filter';
import Nightfall from '#lib/Nightfall.svelte';
import { GAME_URL } from '#lib/site';
import { goto, onNavigate } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import type { RouteId } from '$app/types';

let { data, children } = $props();

// the header stays at the window's top as the page scrolls under it. At the top of the page it lies on the sky with
// nothing behind it; once the page has moved it gets the road's dark behind it, so the text passing under doesn't show.
let scrollY = $state(0);
const scrolled = $derived(scrollY > 16);

// by route, not by path: while prerendering, SvelteKit's paths are relative ('./garage'), so a page's pathname never equals
// resolve()'s, and the HTML would get the wrong frame and no aria-current until the page hydrates
const here = (route: RouteId, slug?: string) =>
  page.route.id === route && (slug === undefined || page.params.slug === slug);

// The sidebar's filter: a few words narrow its list to the pages that have them (lib/filter.ts). The sidebar and the phone's
// drawer show the same list, so they share what is typed.
let query = $state('');
const filtering = $derived(query.trim() !== '');
const sections = $derived(
  data.sections
    .map(g => ({ ...g, entries: g.entries.filter(e => matchesFilter(query, e)) }))
    .filter(g => g.entries.length),
);
// the wiki's pages that aren't lore pages, which the filter finds by their title
const GAME_PAGES: { title: string; href: string; route?: RouteId }[] = [
  { title: 'The map', href: resolve('/(site)/wiki/map'), route: '/(site)/wiki/map' },
  { title: 'The garage', href: resolve('/(site)/wiki/garage') },
  { title: 'About the game', href: resolve('/(site)') },
];
const gamePages = $derived(GAME_PAGES.filter(p => matchesFilter(query, p)));
const found = $derived(sections.reduce((n, g) => n + g.entries.length, 0) + gamePages.length);

// what the status line says aloud, once the typing pauses: said at every key, the counts would queue up one after another
const ANNOUNCE_AFTER_MS = 450;
let announced = $state('');
$effect(() => {
  const text = filtering && found > 0 ? `${found} ${found === 1 ? 'page' : 'pages'} found, Enter opens the first` : '';
  const wait = setTimeout(() => (announced = text), ANNOUNCE_AFTER_MS);
  return () => clearTimeout(wait);
});

// ⌘K on a Mac, Ctrl K elsewhere, puts the keyboard in the sidebar's box from anywhere on the page. Which one is known only
// in the browser, so the page is prerendered without the hint, which comes once it has loaded.
let isMac = $state<boolean>();
const shortcut = $derived(isMac === undefined ? undefined : filterShortcut(isMac));
onMount(() => (isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)));
// the sidebar's box; the phone's drawer has its own, which the menu reaches
let sideFilter: HTMLInputElement | undefined;
const keepSideFilter: Attachment<HTMLInputElement> = input => {
  sideFilter = input;
  return () => (sideFilter = undefined);
};
function focusFilter(e: KeyboardEvent) {
  // not on a phone's width, where the sidebar is hidden (no box to show)
  if (e.isComposing || isMac === undefined || !isFilterShortcut(e, isMac) || !sideFilter?.getClientRects().length)
    return;
  e.preventDefault();
  sideFilter.focus();
  sideFilter.select();
}

// while the box narrows the list, Down and Up step from it through the links it leaves, and back up to it
function stepThroughList(e: KeyboardEvent) {
  if (!filtering || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
  const nav = (e.currentTarget as HTMLElement).closest('nav');
  if (!nav) return;
  const stops = [...nav.querySelectorAll<HTMLElement>('.filter input, ul a')];
  const i = stops.indexOf(e.currentTarget as HTMLElement);
  e.preventDefault();
  stops[Math.min(Math.max(i + (e.key === 'ArrowDown' ? 1 : -1), 0), stops.length - 1)]?.focus();
}
// Enter opens the first page found; Escape empties the box, and only a second one closes the drawer. Not while an input
// method is putting a word together, whose own Enter and arrows pick the word.
function openOrClearFilter(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
  if (e.isComposing) return;
  if (e.key === 'Enter' && filtering) {
    e.preventDefault();
    e.currentTarget.closest('nav')?.querySelector<HTMLAnchorElement>('ul a')?.click();
  } else if (e.key === 'Escape' && query) {
    e.preventDefault();
    query = '';
  } else stepThroughList(e);
}

// On a phone the sidebar is a drawer over the page. Opening it is a shallow history entry (page.state.menu), so going back,
// a swipe or the browser's button, closes it and leaves you on the page, as on any app; every way of closing it goes back.
const menuOpen = $derived(page.state.menu === true);
// the page's own address, #anchor and all, so a reload with the drawer open lands where you were
const openMenu = () => goto(page.url.hash, { state: { menu: true }, shallow: true });
const closeMenu = () => history.back();
// a window wider than a phone's shows the sidebar instead: the same width as in the styles below. Read in the browser only
// (the drawer's effect), never while prerendering, where no width is known.
const wide = new MediaQuery('width > 47.5em');

// Going into the garage and coming out of it, the page changes whole, from a page of text to a yard that fills the window:
// the browser's view transition carries one into the other (the animation itself is in wiki.css). A browser without view
// transitions, or a visitor who asks for less motion, gets the plain change of page; so does every other navigation, which
// stays instant, and the drawer, which isn't a change of page.
onNavigate(navigation => {
  const garage =
    navigation.to?.route.id === '/(site)/wiki/garage' || navigation.from?.route.id === '/(site)/wiki/garage';
  if (!garage || navigation.shallow || !document.startViewTransition) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  return new Promise<void>(resolve => {
    root.dataset.transition = 'garage';
    const transition = document.startViewTransition(async () => {
      resolve();
      await navigation.complete;
    });
    transition.finished.finally(() => delete root.dataset.transition);
  });
});

// the dialog follows page.state; its own Escape (cancel) goes back instead of closing it behind the history's back
function drawer(dialog: HTMLDialogElement) {
  $effect(() => {
    // in a wide window the drawer's entry is left, whether the window grew while it was open or Forward led back into it
    if (menuOpen && wide.current) closeMenu();
    else if (menuOpen && !dialog.open) dialog.showModal();
    else if (!menuOpen && dialog.open) dialog.close();
  });
}
</script>

<svelte:head>
  <!-- a phone's browser bar in the sky's orange at the top of the page -->
  <meta name="theme-color" content="#e58a5c">
  <!-- without scripts the Menu button can't open the drawer: a phone shows the sidebar in the page instead -->
  <noscript>
    <style>
    /* each class three times: to outweigh the component's own rule for a phone, which hides the sidebar */
    .side.side.side {
      display: block;
    }
    .menu.menu.menu {
      display: none;
    }
    /* the filter needs a script to narrow the list */
    .filter.filter.filter {
      display: none;
    }
    /* and with no drawer to hold it, the way to the game stays in a phone's header */
    .top.top.top .play.play.play {
      display: inline-flex;
      flex-shrink: 0;
      white-space: nowrap;
    }
    /* "Play" alone beside the tag: with "the game" too, a 320px phone has no room for both */
    @media (width <= 47.5em) {
      .top.top.top .play-long {
        display: none;
      }
    }
    /* and the header scrolls away with the page: nothing would give it its dark ground */
    .top.top.top {
      position: static;
    }
    </style>
  </noscript>
</svelte:head>

<svelte:window bind:scrollY onkeydown={focusFilter} />

{#snippet links(keepBox?: Attachment<HTMLInputElement>)}
  <div class="filter">
    <Search size="1em" strokeWidth={2.25} />
    <input
      type="search"
      aria-label="Filter pages"
      placeholder="Filter pages"
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="go"
      bind:value={query}
      onkeydown={openOrClearFilter}
      aria-keyshortcuts={keepBox && shortcut?.aria}
      {@attach keepBox}
    >
    {#if keepBox && shortcut}
      <kbd aria-hidden="true">{shortcut.hint}</kbd>
    {/if}
  </div>
  <!-- said as the list narrows; shown only when nothing is left -->
  <p class="found" role="status">
    {#if filtering && found === 0}
      No page matches. <button type="button" class="clear" onclick={() => (query = '')}>Clear the filter</button>
    {:else if filtering}
      <span class="visually-hidden">{announced}</span>
    {/if}
  </p>
  {#each sections as g (g.folder)}
    <h2>{g.label}</h2>
    <ul>
      {#each g.entries as p (p.slug)}
        <li>
          <a
            href={resolve('/(site)/wiki/[...slug]', { slug: p.slug })}
            aria-current={here('/(site)/wiki/[...slug]', p.slug) ? 'page' : undefined}
            onkeydown={stepThroughList}
            >{p.title}</a
          >
        </li>
      {/each}
    </ul>
  {/each}
  {#if gamePages.length}
    <h2>From the game</h2>
    <ul>
      {#each gamePages as p (p.href)}
        <li>
          <a href={p.href} aria-current={p.route && here(p.route) ? 'page' : undefined} onkeydown={stepThroughList}
            >{p.title}</a
          >
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

{#if here('/(site)/wiki/garage')}
  <!-- the garage is a scene that fills the window: no wiki frame around it -->
  {@render children()}
{:else}
  <a class="skip" href={`#${MAIN_ID}`}>Skip to the page</a>
  <!-- the page is at least as tall as the window: the shell takes what room there is, so the village at nightfall stands at
       the window's bottom on a short page too -->
  <div class="page">
    <div class="shell">
      <header class={['top', { scrolled }]}>
        <a class="brand" href="{resolve('/(site)/wiki')}/"><span lang="sv">Vrigstad</span> <b>wiki</b></a>
        <!-- the way back to the front page, beside the way to the game; a phone has it in the drawer -->
        <a class="home" href={resolve('/(site)')}><House size="1em" strokeWidth={2.5} /> Front page</a>
        <a class="play" rel="external" href={GAME_URL}
          >Play<span class="play-long"> the game</span> <ArrowRight size="1em" strokeWidth={2.5} /></a
        >
        <!-- a phone's header has the tag and this, last, at the window's edge, where a phone's menu is looked for; Play is
             in the drawer it opens -->
        <button
          type="button"
          class="menu"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-controls={DRAWER_ID}
          onclick={openMenu}
        >
          <Menu size="1em" strokeWidth={2.5} />
          Menu
        </button>
      </header>
      <nav class="side" aria-label="Wiki">{@render links(keepSideFilter)}</nav>
      <!-- tabindex: so the skip link can move the keyboard's focus here -->
      <main id={MAIN_ID} tabindex="-1">{@render children()}</main>
    </div>
    <!-- the credit is written on the dark ground the village stands on -->
    <footer>
      <Nightfall />
      <p>
        Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. Vrigstad is a real
        village in Småland; the game and this wiki are made with affection for it.
      </p>
    </footer>
  </div>

  <!-- a click on the backdrop lands on the dialog itself, outside the panel inside it -->
  <!-- biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard closes the dialog with Escape (oncancel) and its Close button -->
  <dialog
    id={DRAWER_ID}
    class="drawer"
    aria-label="Wiki"
    {@attach drawer}
    onclose={() => (query = '')}
    oncancel={e => {
      e.preventDefault();
      closeMenu();
    }}
    onclick={e => e.target === e.currentTarget && closeMenu()}
  >
    <!-- data-sveltekit-replacestate: a link to a page of the wiki takes the drawer's place in the history, so going back
         from that page doesn't open the drawer again. Play leaves the wiki, as any link out of it does. -->
    <nav class="drawer-panel" aria-label="Wiki" data-sveltekit-replacestate>
      <!-- the way to the game first, as the header has no room for it on a phone -->
      <div class="drawer-top">
        <a class="play" rel="external" href={GAME_URL}>Play the game <ArrowRight size="1em" strokeWidth={2.5} /></a>
        <!-- the dialog's focus starts here, not on Play before it: opening the menu shouldn't land you on the way out -->
        <!-- svelte-ignore a11y_autofocus -->
        <button type="button" class="drawer-close" autofocus onclick={closeMenu}>
          <X size="1em" strokeWidth={2.5} /> Close
        </button>
      </div>
      <a class="home" href={resolve('/(site)')}><House size="1em" strokeWidth={2.5} /> Front page</a>
      {@render links()}
    </nav>
  </dialog>
{/if}

<style>
/* the first thing the Tab key reaches: past the header and the sidebar to the page, shown only while it has the focus */
.skip {
  position: absolute;
  left: 16px;
  top: -4rem;
  z-index: 3; /* over the header */
  font: 600 1.125rem var(--font);
  text-transform: uppercase;
  color: var(--road);
  background: var(--gold);
  padding: 8px 14px;
  border-radius: 6px;
  text-decoration: none;
}
.skip:focus {
  top: 12px;
}
/* a gold ring round a gold button reads as the button grown: cream shows it's a ring */
:is(.skip, .play):focus-visible {
  outline-color: var(--cream);
}
/* but on the sky at the top of the page, before the header has its dark ground, gold and cream read under 3:1: a dark
   ring there. The skip link always sits on the sky */
.skip:focus-visible,
.top:not(.scrolled) :focus-visible {
  outline-color: var(--road);
}

.page {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}
.shell {
  flex: 1;
  display: grid;
  grid-template: "top top" auto "side main" 1fr / 13.75rem minmax(0, 1fr);
  gap: 0 40px;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 16px;
}
.top {
  grid-area: top;
  display: flex;
  align-items: center;
  gap: 12px;
  /* the gap under it is a margin, not padding, so the bar that stays is only as tall as what is in it */
  padding: 16px 0 12px;
  margin-bottom: 36px;
  position: sticky;
  top: 0;
  z-index: 2;
  /* its ground reaches the window's edges: a shadow as wide as any window, cut off level with its top and bottom */
  --ground-now: transparent;
  background: var(--ground-now);
  box-shadow: 0 0 0 100vmax var(--ground-now);
  clip-path: inset(0 -100vmax);
}
.top.scrolled {
  --ground-now: var(--road);
}
/* the tag stays as it is when the header goes dark under it: its white line and the faint edge round it keep the dark
   "wiki" half apart from the dark ground, so nothing in it needs to turn over */
@media (prefers-reduced-motion: no-preference) {
  .top {
    transition:
      background-color 200ms ease-out,
      box-shadow 200ms ease-out;
  }
}
/* the phone's menu button; the sidebar is always there on a wider screen */
.menu {
  display: none;
  font: 600 1.125rem var(--font);
  text-transform: uppercase;
  color: var(--cream);
  background: #1d1f2499;
  border: 1px solid var(--hairline);
  padding: 7px 12px;
  border-radius: 6px;
  cursor: pointer;
}
/* the village's sign (.brand) is in wiki.css: the marketing page wears it too */
/* the way back to the front page: quieter than Play beside it, and on the menu button's pane, as the header's sky behind it is
   too light for cream text before the page scrolls */
.home {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  margin-left: auto;
  font: 600 1rem var(--font);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--cream);
  background: #1d1f2499;
  border: 1px solid var(--hairline);
  padding: 7px 12px;
  border-radius: 6px;
  text-decoration: none;
}
@media (hover: hover) {
  .home:hover {
    color: var(--gold);
  }
}
/* a control with an icon beside its words: the two on one line, their middles level, and a finger's height */
.menu,
.play,
.drawer-close {
  align-items: center;
  gap: 6px;
  min-height: 44px;
}
.play {
  display: inline-flex;
  margin-left: auto;
  font: 600 1.125rem var(--font);
  text-transform: uppercase;
  color: var(--road);
  background: var(--gold);
  padding: 8px 11px 8px 14px; /* less on the icon's side, so the two sides look alike */
  border-radius: 6px;
  text-decoration: none;
}
/* the front page's link takes the free space before the two, and the header's gap is all that's between them */
.home + .play {
  margin-left: 0;
}
@media (hover: hover) {
  .play:hover {
    filter: brightness(1.08);
  }
  /* a faint gold edge, the current page's line half-drawn: where a click would take you */
  .side a:hover {
    color: var(--gold);
    box-shadow: inset 3px 0 color-mix(in oklab, var(--gold) 50%, transparent);
  }
}
@media (prefers-reduced-motion: no-preference) {
  .play,
  .menu,
  .drawer-close {
    transition: scale 200ms ease-out;
  }
  :is(.play, .menu, .drawer-close):active {
    scale: 0.97;
  }
}

.side {
  grid-area: side;
  font-size: 1rem;
  /* it stays beside the page as that scrolls, under the header, and scrolls by itself when it is taller than the window */
  position: sticky;
  top: 5.25rem;
  align-self: start;
  max-height: calc(100dvh - 5.25rem - 16px);
  overflow-y: auto;
  /* room for the scrollbar kept whether it shows or not, so the links don't shift sideways when the filter shortens the list
     until it fits */
  scrollbar-gutter: stable;
  /* a scrolling box clips what is outside its padding: room for the links, which reach 10px out to the left, so their gold
     edge shows, with the list where it was */
  padding-left: 10px;
  margin-left: -10px;
}
:is(.side, .drawer) h2 {
  font: 600 0.875rem var(--font);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--muted);
  margin: 24px 0 6px;
}
/* the filter: a line at the list's top rather than a box, in the sidebar's own quiet colours, a 44 px target, with its shortcut
   at its end where there is a keyboard. Focus turns its line and icon gold, drawn inside the field: the sidebar scrolls by
   itself, which clips anything drawn outside its edges, as an outline is */
.filter {
  position: relative;
  margin-bottom: 4px;
  color: var(--muted);
}
.filter > :global(svg) {
  position: absolute;
  left: 0;
  top: 50%;
  translate: 0 -50%;
  pointer-events: none;
}
.filter input {
  appearance: none;
  width: 100%;
  min-height: 44px;
  padding: 7px 0 7px 1.625em;
  font: inherit;
  color: var(--cream);
  background: none;
  border: 0;
  border-bottom: 1px solid #8a90a0; /* over 3:1 against the page behind the sidebar, the sky's foot included: the line has to show */
  border-radius: 0;
}
.filter input::placeholder {
  color: var(--muted);
}
.filter input:focus-visible {
  outline: 2px solid transparent; /* shown only in forced colours, where the border and the shadow lose their gold */
  outline-offset: -2px;
  border-bottom-color: var(--gold);
  box-shadow: inset 0 -2px var(--gold);
}
.filter:has(input:focus-visible) {
  color: var(--gold);
}
@media (prefers-reduced-motion: no-preference) {
  .filter,
  .filter input {
    transition-property: color, border-color, box-shadow;
    transition-duration: 150ms;
    transition-timing-function: ease-out;
  }
}
.filter kbd {
  display: none;
  position: absolute;
  right: 2px; /* its edge clear of the sidebar's, which clips */
  top: 50%;
  translate: 0 -50%;
  padding: 0 6px;
  font: 600 0.8125rem var(--font);
  color: var(--muted);
  border: 1px solid var(--line);
  border-radius: 4px;
  pointer-events: none;
}
/* a mouse is the best sign of a keyboard; and nothing shows over what is typed */
@media (hover: hover) and (pointer: fine) {
  .filter kbd {
    display: block;
  }
  /* room for the hint while it shows; once there is text, the browser's clear button takes the end instead */
  .filter input:placeholder-shown:has(+ kbd) {
    padding-right: 56px;
  }
  .filter input:not(:placeholder-shown) + kbd {
    display: none;
  }
}
.found {
  margin: 0 0 16px;
  font-size: 0.9375rem;
  color: var(--muted);
}
.found:empty {
  margin: 0;
}
:is(.side, .drawer) ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
:is(.side, .drawer) a {
  display: block;
  padding: 3px 10px;
  margin-left: -10px;
  color: var(--cream);
  text-decoration: none;
}
/* the link with the focus, in a list you move down with the keys: the hover edge made solid and a gold underline, quieter
   than a box round every link. The outline is there only for forced colours, as the filter's; the sidebar scrolls by
   itself and would clip one drawn outside, so it goes just inside */
:is(.side, .drawer) ul a:focus-visible {
  outline: 2px solid transparent;
  outline-offset: -2px;
  color: var(--gold);
  box-shadow: inset 3px 0 color-mix(in oklab, var(--gold) 50%, transparent);
  text-decoration: underline 2px var(--gold);
  text-underline-offset: 4px;
}
/* the filter's clear button sits at the sidebar's edge too: its ring inside */
.found .clear:focus-visible {
  outline-offset: -2px;
}
/* the page you're on: gold, with a gold edge like a road's centre line, and no block behind it */
:is(.side, .drawer) a[aria-current="page"] {
  color: var(--gold);
  font-weight: 600;
  box-shadow: inset 3px 0 var(--gold);
}
/* the page you're on, with the focus: its full edge stays, and the underline says it has the focus */
:is(.side, .drawer) a[aria-current="page"]:focus-visible {
  box-shadow: inset 3px 0 var(--gold);
}
/* on a touch screen wide enough for the sidebar (a tablet), its links get a finger's height too */
@media (pointer: coarse) {
  .side ul a {
    padding-block: 10px;
  }
}
/* a button that reads as a link in the sentence */
.found .clear {
  padding: 0;
  font: inherit;
  color: var(--gold);
  background: none;
  border: 0;
  text-decoration: underline;
  cursor: pointer;
}

main {
  grid-area: main;
  scroll-margin-top: 5.25rem; /* the skip link lands it under the header, not behind it */
  min-width: 0;
  padding-bottom: 64px;
}
/* it takes the focus from the skip link only to hand it on: no ring round the whole page */
main:focus {
  outline: none;
}
/* the drawing, and under it more of its ground, the window's full width, with the credit on it */
footer p {
  margin: 0;
  padding: 4px 16px 24px;
  background: var(--ground);
  font-size: 0.875rem;
  color: var(--muted);
  text-align: center;
}

/* a phone: the same width as `wide` in the script above */
@media (width <= 47.5em) {
  .shell {
    grid-template: "top" auto "side" auto "main" 1fr / minmax(0, 1fr);
  }
  /* a narrow header mustn't push the page wider than the screen: the brand gives way first (its rule is in wiki.css) */
  .top {
    gap: 8px;
    margin-bottom: 12px;
  }
  /* the tag at one end and the menu at the other; Play is in the drawer */
  .menu {
    display: inline-flex;
    margin-left: auto;
    flex-shrink: 0;
    white-space: nowrap;
    padding: 7px 10px;
  }
  .top .play,
  .top .home {
    display: none;
  }
  /* the drawer (below) takes the sidebar's place */
  .side {
    display: none;
  }
}

/* ---------- the phone's menu: a drawer from the right, over the page ---------- */
.drawer {
  margin: 0 0 0 auto;
  width: min(20rem, 86vw);
  height: 100dvh;
  max-height: none;
  padding: 0;
  border: 0;
  border-left: 1px solid var(--line);
  background: var(--panel);
  color: var(--cream);
  overscroll-behavior: contain;
  scrollbar-gutter: stable; /* as the sidebar's: the list keeps its place while the filter changes its length */
}
.drawer::backdrop {
  background: #0009;
}
/* it slides in from the edge, for those who haven't asked for less motion; the others get it there at once */
@media (prefers-reduced-motion: no-preference) {
  .drawer[open] {
    animation: drawer-in 0.2s ease-out;
  }
}
@keyframes drawer-in {
  from {
    translate: 100% 0;
  }
}
/* the page behind an open drawer stays put */
:global(html:has(.drawer[open])) {
  overflow: hidden;
}
.drawer-panel {
  min-height: 100%;
  padding: 16px 20px 32px;
  font-size: 1rem;
}
/* Play and Close side by side, stretched to one height whatever each one's own padding and border come to */
.drawer-top {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}
/* under Play and Close, on their left edge: the drawer's list links reach out for their gold edge, this one doesn't, and the
   drawer is dark enough to need no pane */
.drawer .home {
  display: flex;
  padding: 0;
  margin: 0 0 8px;
  background: none;
  border: 0;
}
.drawer-close {
  display: flex;
  font: 600 1.125rem var(--font);
  text-transform: uppercase;
  color: var(--cream);
  background: none;
  border: 1px solid var(--hairline);
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
}
/* the drawer's links are cream and stand one to a line; Play keeps its own dark on gold, and its own shape */
/* a finger's target: each link at least 44 px tall */
.drawer ul a {
  padding-block: 10px;
}
.drawer .play {
  display: inline-flex;
  margin: 0;
  padding: 7px 11px 7px 14px;
  font-stretch: 75%; /* "Play the game" on one line beside Close from a 360 px phone up; on a narrower one it wraps */
  color: var(--road);
}
</style>
