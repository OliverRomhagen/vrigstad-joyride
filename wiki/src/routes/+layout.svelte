<script lang="ts">
import ArrowRight from '@lucide/svelte/icons/arrow-right';
import Menu from '@lucide/svelte/icons/menu';
import X from '@lucide/svelte/icons/x';
import { MediaQuery } from 'svelte/reactivity';
import Nightfall from '#lib/Nightfall.svelte';
import { GAME_URL } from '#lib/site';
import { goto, onNavigate } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import '#lib/wiki.css';
// the game's own self-hosted Barlow (#389), so the wiki asks no third party for its fonts either; a browser downloads only
// the weights it draws with, here Barlow Condensed's 600 and 700
import '#fonts/barlow';

let { data, children } = $props();

// the header stays at the window's top as the page scrolls under it. At the top of the page it lies on the sky with
// nothing behind it; once the page has moved it gets the road's dark behind it, so the text passing under doesn't show.
let scrollY = $state(0);
const scrolled = $derived(scrollY > 16);

// by route, not by path: while prerendering, SvelteKit's paths are relative ('./garage'), so a page's pathname never equals
// resolve()'s, and the HTML would get the wrong frame and no aria-current until the page hydrates
const here = (route: string, slug?: string) =>
  page.route.id === route && (slug === undefined || page.params.slug === slug);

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
  const garage = navigation.to?.route.id === '/garage' || navigation.from?.route.id === '/garage';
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
  <!-- one tag for every page: the browser takes the first, so the about page's sky colour can't sit under the wiki's -->
  <meta name="theme-color" content={here('/about') ? '#34495a' : '#e58a5c'}>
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

<svelte:window bind:scrollY />

{#snippet links()}
  {#each data.sections as g (g.folder)}
    <h2>{g.label}</h2>
    <ul>
      {#each g.entries as p (p.slug)}
        <li>
          <a
            href={resolve('/[...slug]', { slug: p.slug })}
            aria-current={here('/[...slug]', p.slug) ? 'page' : undefined}
            >{p.title}</a
          >
        </li>
      {/each}
    </ul>
  {/each}
  <h2>From the game</h2>
  <ul>
    <li><a href={resolve('/map')} aria-current={here('/map') ? 'page' : undefined}>The map</a></li>
    <li><a href={resolve('/garage')}>The garage</a></li>
  </ul>
{/snippet}

<!-- a page that brings its own header and footer (the marketing page, #170) keeps only the fonts and colours of this layout.
     By its data, not its route: at about.html, which GitHub Pages serves too, the router would take it for a wiki page -->
{#if page.data.ownShell || here('/garage')}
  <!-- the garage is a scene that fills the window: no wiki frame around it -->
  {@render children()}
{:else}
  <a class="skip" href="#main">Skip to the page</a>
  <!-- the page is at least as tall as the window: the shell takes what room there is, so the village at nightfall stands at
       the window's bottom on a short page too -->
  <div class="page">
    <div class="shell">
      <header class={['top', { scrolled }]}>
        <a class="brand" href={resolve('/')}><span lang="sv">Vrigstad</span> <b>wiki</b></a>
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
          aria-controls="wiki-drawer"
          onclick={openMenu}
        >
          <Menu size="1em" strokeWidth={2.5} />
          Menu
        </button>
      </header>
      <nav class="side" aria-label="Wiki">{@render links()}</nav>
      <!-- tabindex: so the skip link can move the keyboard's focus here -->
      <main id="main" tabindex="-1">{@render children()}</main>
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
    id="wiki-drawer"
    class="drawer"
    aria-label="Wiki"
    {@attach drawer}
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
/* one tag in two halves, like a badge: the village's sign, then "wiki". A flex row, so the space between the two words
   stays in the page for a screen reader and takes no room, and both halves are one height. */
.brand {
  display: inline-flex;
  font: 700 1.75rem / 1 var(--font);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--cream);
  text-decoration: none;
  white-space: nowrap;
  --round: 5px; /* the tag's outer corners; where the halves meet they are square */
  border-radius: var(--round);
  /* a faint edge round the whole tag: when the header goes dark under it, the dark half would lose its own */
  box-shadow: 0 0 0 1px var(--hairline);
}
/* The two words stand on one baseline. Both halves are one line of the tag's own size, with the same room over and under:
   less over than under, so the capital V stands in the middle of the tag's height and the g's tail hangs into the room
   below it. */
.brand :is(span, b) {
  display: block;
  padding: 0.15em 0.42em 0.25em;
}
/* the village's name as the sign at its edge, as you drive in: blue, a white border inside its edge, the name in white */
.brand span {
  letter-spacing: 0.03em;
  text-transform: none;
  color: #fff;
  background: var(--sign-blue);
  border-radius: var(--round) 0 0 var(--round);
}
/* The tag's white line, a little inside its edge. The sign's runs all the way round it, down the side where the halves
   meet too; the "wiki" half's has no side there and joins onto it, so one line stands between them, not two. */
.brand :is(span, b) {
  position: relative;
}
.brand :is(span, b)::after {
  content: "";
  position: absolute;
  inset: 2px;
  border: 1.5px solid #fff;
  border-radius: 3px;
  pointer-events: none;
}
.brand span::after {
  right: 0;
  border-radius: 3px 0 0 3px;
}
.brand b::after {
  left: 0;
  border-left: 0;
  border-radius: 0 3px 3px 0;
}
/* "wiki" on the road's dark: cream straight on the orange sky reads at only 2.2:1. In capitals as tall as the name's V,
   on its baseline. Less room before the W than after the I: a W leans away from what is before it, and looks further
   off than it is. */
.brand b {
  font-weight: inherit;
  color: var(--cream);
  background: var(--road);
  padding-left: 0.3em;
  border-radius: 0 var(--round) var(--round) 0;
}
/* a control with an icon beside its words: the two on one line, their middles level */
.menu,
.play,
.drawer-close {
  align-items: center;
  gap: 6px;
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
@media (hover: hover) {
  .play:hover {
    filter: brightness(1.08);
  }
  .side a:hover {
    color: var(--gold);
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
}
:is(.side, .drawer) h2 {
  font: 600 0.875rem var(--font);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--muted);
  margin: 24px 0 6px;
}
.side h2:first-child {
  margin-top: 0;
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
/* the page you're on: gold, with a gold edge like a road's centre line, and no block behind it */
:is(.side, .drawer) a[aria-current="page"] {
  color: var(--gold);
  font-weight: 600;
  box-shadow: inset 3px 0 var(--gold);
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
  /* a narrow header mustn't push the page wider than the screen: the brand gives way first */
  .top {
    gap: 8px;
    margin-bottom: 12px;
  }
  .brand {
    font-size: 1.375rem;
    min-width: 0;
    overflow: hidden;
  }
  /* the tag at one end and the menu at the other; Play is in the drawer */
  .menu {
    display: inline-flex;
    margin-left: auto;
    flex-shrink: 0;
    white-space: nowrap;
    padding: 7px 10px;
  }
  .top .play {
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
}
.drawer[open] {
  animation: drawer-in 0.2s ease-out;
}
.drawer::backdrop {
  background: #0009;
}
@keyframes drawer-in {
  from {
    translate: 100% 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .drawer[open] {
    animation: none;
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
.drawer .play {
  display: inline-flex;
  margin: 0;
  padding: 7px 11px 7px 14px;
  color: var(--road);
}
</style>
