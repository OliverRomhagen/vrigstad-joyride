<!-- The marketing page (#170): what the game is, its trailer, a getaway to poke at on the real map, and the way in. It has
     its own header and footer, not the wiki's (+layout.svelte), and its own look (landing.css). -->
<script lang="ts">
import ArrowDown from '@lucide/svelte/icons/arrow-down';
import BookOpen from '@lucide/svelte/icons/book-open';
import Cat from '@lucide/svelte/icons/cat';
import House from '@lucide/svelte/icons/house';
import MapIcon from '@lucide/svelte/icons/map';
import MapPin from '@lucide/svelte/icons/map-pin';
import Play from '@lucide/svelte/icons/play';
import Siren from '@lucide/svelte/icons/siren';
import Smartphone from '@lucide/svelte/icons/smartphone';
import { SAFE_S, SAFE_SEEN_M, SAFEHOUSES } from '#game/places';
import { EVADE_DIST_M, EVADE_S } from '#game/police';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';
import BrandIcon from '#lib/landing/BrandIcon.svelte';
import Getaway from '#lib/landing/Getaway.svelte';
import HeroVillage from '#lib/landing/HeroVillage.svelte';
import RoadSign, { SignKind } from '#lib/landing/RoadSign.svelte';
import Nightfall from '#lib/Nightfall.svelte';
import { DISCORD_URL, GAME_URL, LIVE_SITE_URL, MAP_URL, MEDIA_URL, SOURCE_URL, tabTitle } from '#lib/site';
import { resolve } from '$app/paths';
import '#lib/landing/landing.css';

let { data } = $props();

// the poster is on the live site: only the deploy copies media/ next to the pages, so a preview and `pnpm run dev` have
// none of their own. The trailers are in the media bucket (MEDIA_URL), never in the repo, and are fetched only once
// someone plays one: until then a still stands in for the newest, and a visit asks the bucket's host for nothing. A new
// release's trailer (tools/trailer, `pnpm run release-trailer`) changes the version here and its still by hand: the release
// cut writes no still, so media/release-still.jpg is its frame at 22 s, taken with ffmpeg and stripped of its metadata.
// Its length and when it went into the bucket change with it, for search engines (STRUCTURED_DATA): `ffprobe` on the
// file gives the one, the bucket's Last-Modified the other
const TRAILER_VERSION = 'v0.1.0';
const TRAILER = `release-${TRAILER_VERSION}.mp4`;
/** the trailer's length, as schema.org wants it (ISO 8601): 125 s */
const TRAILER_DURATION = 'PT2M5S';
/** when the trailer was uploaded to the bucket */
const TRAILER_UPLOADED = '2026-12-23T16:59:42Z';
/** what the trailer shows, for its player's label and for search engines */
const TRAILER_SHOWS =
  "the village from the air, a motocross bike off Hagabanan's jumps, the red Volvo 240 drifting through the village, cats in eleven coats, a moose by the verge, the garage's paint and neon, Plåt-Pelle's scrapyard, an RC plane over the rooftops, and the title card";
const LIVE_MEDIA_URL = `${LIVE_SITE_URL}media/`;
const TRAILER_STILL = `${LIVE_MEDIA_URL}release-still.jpg`;

const FEATURES = [
  {
    sign: SignKind.INFO,
    icon: MapPin,
    title: 'The real Vrigstad',
    text: 'Every building, road, field and lake comes from OpenStreetMap and real elevation data. Drive past the church, round Slättsjön, up Gästgivaregatan.',
  },
  {
    sign: SignKind.WARNING,
    icon: Siren,
    title: 'Police with patience',
    text: `Up to three stars, one police car each. Lose them for ${EVADE_S} seconds and they go back to their coffee.`,
  },
  {
    sign: SignKind.INFO,
    icon: House,
    title: 'Safehouses',
    text: `${SAFEHOUSES.length} houses around the village. Get inside with no police within ${SAFE_SEEN_M} m, lie low for ${SAFE_S} seconds, and the stars are gone.`,
  },
  {
    sign: SignKind.SLOW_VEHICLE,
    title: 'The EPA-traktor',
    text: `A car legally limited to ${Math.round(VEHICLE_SPECS.epa.max * 3.6)} km/h, a Swedish rural classic. Perfect for getaways, if nobody is chasing you.`,
  },
  {
    sign: SignKind.WARNING,
    icon: Cat,
    title: 'Cats',
    text: "They live around the village. Some let you pet them. Some don't. A treat helps.",
  },
  {
    sign: SignKind.INFO,
    icon: Smartphone,
    title: 'Plays on your phone',
    text: 'No install, no account. Open the link, press Start. A stick and buttons appear on touch screens.',
  },
];

// three stars on the hero and the page gets blue lights; a fourth click calms it down
const HINTS = [
  'Go on. Raise your wanted level.',
  'Somebody saw that.',
  'They are calling it in.',
  'Well, now you have done it. Click once more to calm down.',
];
let heroStars = $state(0);

// The game was the site's root until it moved to play/ (#175), so links shared before then (?at=x,z, ?lab=…) land here. This
// page reads no query of its own: a visit with one goes on to the game, with the same query, before the page draws.
// Campaign tags (utm_…, fbclid, gclid, ref) don't count, so a shared link to the front page stays on it. Inline in the
// prerendered page, so it runs before Svelte loads; split '</' so this <script> doesn't end here.
const OLD_GAME_LINK_REDIRECT =
  '<script>(function(){for(var k of new URLSearchParams(location.search).keys())' +
  "if(!/^utm_|^(fbclid|gclid|ref)$/.test(k)){location.replace(location.pathname.replace(/[^/]*$/,'')+'play/'+location.search+location.hash);return}})()<" +
  '/script>';

// What the page is about, for search engines (schema.org, as JSON-LD): the game itself, free in a browser, with its Discord and
// source as its other homes and the trailer the page plays, which a search can show as a video with its still, and the site.
// Every value is ours and fixed, and '<' is escaped so nothing in it can end the script.
const DESCRIPTION =
  'An open-world driving game set in the real village of Vrigstad, Sweden. Borrow a Volvo 240 and outrun the police. Free in your browser.';
const STRUCTURED_DATA =
  `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'VideoGame',
        name: 'Vrigstad Joyride',
        url: LIVE_SITE_URL,
        description: DESCRIPTION,
        image: `${LIVE_MEDIA_URL}share-card.jpg`,
        genre: ['Driving', 'Open world'],
        gamePlatform: 'Web browser',
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        inLanguage: 'en',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'SEK' },
        contentLocation: {
          '@type': 'Place',
          name: 'Vrigstad, Sweden',
          geo: { '@type': 'GeoCoordinates', latitude: 57.3555, longitude: 14.4756 },
        },
        sameAs: [DISCORD_URL, SOURCE_URL],
        trailer: {
          '@type': 'VideoObject',
          name: `Vrigstad Joyride: the ${TRAILER_VERSION} trailer`,
          description: `The trailer of Vrigstad Joyride ${TRAILER_VERSION}: ${TRAILER_SHOWS}.`,
          thumbnailUrl: TRAILER_STILL,
          uploadDate: TRAILER_UPLOADED,
          duration: TRAILER_DURATION,
          contentUrl: `${MEDIA_URL}${TRAILER}`,
        },
      },
      { '@type': 'WebSite', name: 'Vrigstad Joyride', url: LIVE_SITE_URL },
    ],
  }).replaceAll('<', '\\u003c')}<` + '/script>';
</script>

<svelte:head>
  <!-- {@html}: a fixed string of ours with no input in it, so it is safe to write as it is -->
  {@html OLD_GAME_LINK_REDIRECT}
  <title>{tabTitle('Vrigstad Joyride')}</title>
  <!-- a phone's browser bar in the top of the hero's sky (--sky-top in landing.css) -->
  <meta name="theme-color" content="#34495a">
  <meta name="description" content={DESCRIPTION}>
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Vrigstad Joyride">
  <meta property="og:title" content="Vrigstad Joyride: nothing ever happens here">
  <meta
    property="og:description"
    content="Every building and real street in Vrigstad, one borrowed Volvo 240. Free in your browser."
  >
  <!-- {@html}: built above from fixed values of ours, with '<' escaped -->
  {@html STRUCTURED_DATA}
</svelte:head>

<div class={['landing', { sirens: heroStars === 3 }]}>
  <header class="hero">
    <div class="wrap">
      <nav aria-label="Site">
        <a class="brand" href="#top" id="top"><span lang="sv">Vrigstad</span> <b>Joyride</b></a>
        <div class="links">
          <a href="#getaway" class="wide">Getaway</a>
          <a href="{resolve('/(site)/wiki')}/">Wiki</a>
          <a href={MAP_URL} rel="external" class="wide">3D map</a>
          <a href={DISCORD_URL} class="icon" aria-label="Discord"><BrandIcon name="discord" /></a>
          <a href={SOURCE_URL} class="icon" aria-label="Source on GitHub"><BrandIcon name="github" /></a>
        </div>
      </nav>
      <div class="title">
        <p class="kicker">Småland, Sweden · 57.3555° N</p>
        <h1>Vrigstad <span>Joyride</span></h1>
        <p class="tagline">Nothing ever happens here</p>
        <hr>
        <p class="facts">
          <span class="fact">{data.buildings} buildings<span class="visually-hidden">,</span></span
          ><i aria-hidden="true">·</i>
          <span class="fact">every real street<span class="visually-hidden">,</span></span><i aria-hidden="true">·</i>
          <span class="fact">one borrowed Volvo 240</span>
        </p>
        <div class="cta">
          <a class="btn go" href={GAME_URL} rel="external"
            ><Play size="1em" strokeWidth={2.5} /> Play free in your browser</a
          >
          <a class="btn" href="#getaway"><ArrowDown size="1em" strokeWidth={2.5} /> Try a getaway first</a>
        </div>
        <button
          class="wanted"
          type="button"
          aria-label="Wanted level, {heroStars} of 3 stars. Click to change it."
          onclick={() => (heroStars = (heroStars + 1) % 4)}
        >
          {#each [0, 1, 2] as i (i)}
            <b class={{ on: i < heroStars }}>{i < heroStars ? '★' : '☆'}</b>
          {/each}
        </button>
        <span class="hint" aria-live="polite">{HINTS[heroStars]}</span>
      </div>
    </div>
    <div class="village"><HeroVillage stars={heroStars} /></div>
  </header>

  <main>
    <section id="trailer">
      <div class="wrap">
        <p class="kicker">The {TRAILER_VERSION} trailer · turn the sound on</p>
        <h2>What's new in <em>Småland</em></h2>
        <div class="screen">
          <!-- svelte-ignore a11y_media_has_caption -->
          <!-- biome-ignore lint/a11y/useMediaCaption: the trailer has no speech, only synthesised music and engines (tools/trailer/audio-release.js); its label describes what it shows -->
          <video
            controls
            playsinline
            preload="none"
            poster={TRAILER_STILL}
            src="{MEDIA_URL}{TRAILER}"
            aria-label="Trailer of {TRAILER_VERSION}: {TRAILER_SHOWS}"
          ></video>
        </div>
        <p class="note">Or the first one: <a href="{MEDIA_URL}teaser.mp4">the teaser, fifty seconds</a>.</p>
      </div>
    </section>

    <section id="getaway">
      <div class="wrap">
        <p class="kicker">Getaway · the real map</p>
        <h2>You just took <em>a Volvo 240</em></h2>
        <p class="lede">
          The owner saw. Stay {EVADE_DIST_M} m clear of every police car for {EVADE_S} seconds and they give up. Get
          rammed and you're
          <i lang="sv">gripen</i>. This is the real street map of Vrigstad, from OpenStreetMap.
        </p>
        <div class="stage"><Getaway /></div>
        <p class="note">Off-road is slower.</p>
      </div>
    </section>

    <section id="features">
      <div class="wrap">
        <p class="kicker">What's in it</p>
        <h2>A whole village, <em>one square kilometre at a time</em></h2>
        <div class="stats">
          <div>{data.buildings}<small>Buildings</small></div>
          <div>{data.streets}<small>Named streets</small></div>
          <div>{data.areaKm2.toFixed(1)} km²<small>Of Småland</small></div>
          <div>0 kr<small>To play</small></div>
        </div>
        <ul class="grid">
          {#each FEATURES as f (f.title)}
            <li>
              <RoadSign kind={f.sign} icon={f.icon} />
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </li>
          {/each}
        </ul>
      </div>
    </section>

    <section class="finale">
      <div class="wrap">
        <p class="kicker">Vrigstad is waiting</p>
        <h2>Something is about to <em>happen here</em></h2>
        <div class="cta">
          <a class="btn go" href={GAME_URL} rel="external"><Play size="1em" strokeWidth={2.5} /> Play now</a>
          <a class="btn" href={MAP_URL} rel="external"><MapIcon size="1em" strokeWidth={2.5} /> Explore the 3D map</a>
          <a class="btn" href="{resolve('/(site)/wiki')}/"><BookOpen size="1em" strokeWidth={2.5} /> Read the wiki</a>
        </div>
      </div>
    </section>
  </main>

  <!-- the page starts by day and ends as the wiki's pages do: the village at nightfall, the credit on the ground under it -->
  <footer>
    <Nightfall />
    <div class="ground">
      <div class="wrap credits">
        <span
          >Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL).
          Elevation: Mapzen terrain tiles. Landmarks traced from
          <a href="https://minkarta.lantmateriet.se/">Lantmäteriets Min karta</a>, ©Lantmäteriet, processed, CC BY
          4.0.</span
        >
        <span
          >Made with love for Vrigstad · <a href={DISCORD_URL}>Discord</a> · <a href={SOURCE_URL}>GitHub</a> ·
          <a href="{SOURCE_URL}/issues/new/choose">Got an idea?</a></span
        >
      </div>
    </div>
  </footer>
</div>

<style>
section {
  padding: clamp(64px, 10vw, 120px) 0;
}

/* ---------- hero ---------- */
.hero {
  position: relative;
  min-height: 100svh;
  display: grid;
  overflow: hidden;
  background: linear-gradient(
    180deg,
    var(--sky-top) 0%,
    var(--sky) 46%,
    color-mix(in srgb, var(--sky) 30%, var(--road)) 70%,
    var(--road) 100%
  );
}
.hero::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--road) 15%, transparent) 0%,
    color-mix(in srgb, var(--road) 45%, transparent) 30%,
    color-mix(in srgb, var(--road) 75%, transparent) 75%,
    var(--road) 100%
  );
}
/* the village by day along the hero's foot, over the darkening into the page and under the words */
.hero .village {
  position: absolute;
  inset: auto 0 0;
  z-index: 1;
}
.hero .wrap {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
  padding-block: 24px 40px;
}
nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.links {
  display: flex;
  align-items: center;
  gap: 22px;
  font: 600 1rem var(--font);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.links a {
  color: var(--cream);
  text-decoration: none;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.5);
}
@media (hover: hover) {
  .links a:hover {
    color: var(--gold);
  }
}
.links .icon {
  display: inline-grid;
  font-size: 1.375rem;
  /* the tap target is bigger than the mark: 44px, as a finger needs */
  padding: 11px;
  margin: -11px;
  filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.5));
}

/* the title is the hero; the catchphrase sits under it, smaller, as on a film poster */
.title {
  margin: auto 0;
  text-align: center;
}
.title h1 {
  font-size: clamp(3.5rem, min(18vw, 19vh), 12.5rem); /* the floor lets "Vrigstad" fit a 320 px screen in Saira */
  line-height: 0.8; /* Saira's capitals have no accents here to clip, so the two lines can sit closer than Barlow's did */
  letter-spacing: -0.03em;
}
.title h1 span {
  display: block;
  color: var(--gold);
}
.tagline {
  font: 600 clamp(1.25rem, 3vw, 2rem) / 1.1 var(--font);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  margin: clamp(14px, 2.5vh, 22px) 0 0;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);
}
.title hr {
  width: 120px;
  border: 0;
  border-top: 6px solid var(--gold);
  margin: clamp(16px, 3vh, 28px) auto;
}
.facts {
  font: 700 clamp(0.9375rem, 2.2vw, 1.375rem) var(--font);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  margin: 0;
}
.fact {
  white-space: nowrap; /* a narrow screen breaks the line at a dot, not inside a fact */
}
.facts i {
  color: var(--gold);
  font-style: normal;
  padding: 0 0.25em 0 0.5em; /* and the space after it: as much room on both sides */
}
.cta {
  display: flex;
  gap: 14px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: clamp(18px, 3vh, 30px);
}
.wanted {
  display: inline-flex;
  gap: 4px;
  margin-top: clamp(14px, 2.5vh, 26px);
  padding: 4px 12px 6px;
  background: var(--glass);
  border-radius: 4px;
  border: 0;
  cursor: pointer;
  font-size: 1.875rem;
  line-height: 1;
  color: color-mix(in srgb, var(--cream) 50%, transparent); /* an empty star is part of the control: 3:1 at least */
}
.wanted b {
  font-weight: 400;
}
@media (prefers-reduced-motion: no-preference) {
  .wanted b {
    transition:
      color 0.15s,
      transform 0.15s;
  }
}
.wanted b.on {
  color: var(--gold);
  transform: scale(1.12);
}
.hint {
  display: block;
  font-size: 0.8125rem;
  margin-top: 6px;
  color: var(--cream); /* not muted: on a wide window it sits over the village's haze, which needs the brighter text */
  text-shadow: 0 1px 4px var(--road);
}
/* Three stars on the hero: blue lights at the window's edges. The two sides alternate, 2.5 flashes a second in all, under WCAG
   2.3.1's three, and hold still with reduced motion. */
.sirens::before,
.sirens::after {
  content: "";
  position: fixed;
  top: 0;
  bottom: 0;
  width: 26vw;
  pointer-events: none;
  z-index: 50;
}
.sirens::before {
  left: 0;
  background: linear-gradient(90deg, color-mix(in srgb, var(--sign-blue) 55%, transparent), transparent);
}
.sirens::after {
  right: 0;
  background: linear-gradient(-90deg, color-mix(in srgb, var(--sign-blue) 55%, transparent), transparent);
}
@media (prefers-reduced-motion: no-preference) {
  /* step-end: each side is hard on, then off; the 0.4 s delay puts the right side half a cycle behind the left */
  .sirens::before,
  .sirens::after {
    animation: siren 0.8s step-end infinite;
  }
  .sirens::after {
    animation-delay: 0.4s;
  }
}
@keyframes siren {
  50% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sirens::before,
  .sirens::after {
    opacity: 0.5;
  }
}

/* ---------- trailer ---------- */
#trailer {
  padding-top: 24px;
}
.screen {
  margin-top: 28px;
  border-radius: 6px;
  overflow: hidden;
  border: 3px solid var(--glass);
  background: #000;
  aspect-ratio: 16 / 9;
}
.screen video {
  display: block;
  width: 100%;
  height: 100%;
}

/* ---------- getaway ---------- */
#getaway {
  background: var(--panel);
}
.stage {
  margin-top: 28px;
}
.note {
  color: var(--muted);
  font-size: 0.875rem;
  margin: 12px 0 0;
}

/* ---------- features ---------- */
/* the numbers in the grid's columns, each under a gold rule like the one under the hero's tagline */
.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
  margin-top: 36px;
}
.stats div {
  font: 700 clamp(2.75rem, 6vw, 4rem) / 1 var(--font);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  padding-top: 14px;
  border-top: 2px solid var(--gold);
}
.stats small {
  display: block;
  font: 600 0.875rem var(--font);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted);
  margin-top: 6px;
  white-space: normal; /* the number above can't wrap, but a label can: "Named streets" is wider than a 320 px phone's column */
}
.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  background: var(--line);
  border: 1px solid var(--line);
  border-radius: 6px;
  overflow: clip; /* not hidden, which would make the grid the scroller the cards' step-in follows */
  margin: 40px 0 0;
  padding: 0;
  list-style: none;
}
.grid li {
  background: var(--road);
  padding: 26px 24px 28px;
}
.grid h3 {
  font-size: 1.625rem;
  margin: 14px 0 8px;
  color: var(--cream);
}
.grid p {
  margin: 0;
  color: var(--muted);
  font-size: 1rem;
}
/* the cards step in as they come into view, each column a beat behind the one to its left; a browser without scroll-driven
   animations shows them as they are. The ranges are in pixels, not the card's height, so a card taller than the window (zoomed,
   or a phone on its side) is done fading before its text is read */
@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .grid li {
      animation: step-in linear both;
      animation-timeline: view();
      animation-range: entry 0px entry 120px;
    }
    /* a beat for each column to the left: three columns on a desktop, two on a tablet, none on a phone */
    @media (min-width: 901px) {
      .grid li:nth-child(3n + 2) {
        animation-range: entry 40px entry 160px;
      }
      .grid li:nth-child(3n + 3) {
        animation-range: entry 80px entry 200px;
      }
    }
    @media (min-width: 641px) and (max-width: 900px) {
      .grid li:nth-child(2n + 2) {
        animation-range: entry 40px entry 160px;
      }
    }
  }
}
@keyframes step-in {
  from {
    opacity: 0;
    translate: 0 12px;
  }
}

/* ---------- finale and footer ---------- */
/* the page starts by day and ends at nightfall: the last section's sky darkens into the dusk behind the village below */
.finale {
  background: linear-gradient(var(--road) 30%, var(--dusk));
  text-align: center;
  padding-bottom: 0; /* the village at nightfall, under it, is the end of the page */
}
/* no forced break: balance splits it into two even lines, at a size where Saira's widest line still fits */
.finale h2 {
  font-size: clamp(3rem, 9vw, 5.5rem);
}
.finale .cta {
  margin-top: 36px;
}
footer {
  background: var(--dusk);
  color: var(--muted);
  font-size: 0.875rem;
}
.ground {
  background: var(--ground);
  padding: 4px 0 calc(24px + env(safe-area-inset-bottom, 0px));
}
.credits {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

@media (max-width: 900px) {
  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 32px;
  }
  /* two columns of about 130 px on a 320 px phone: "6.1 km²" at the desktop floor would run into the next */
  .stats div {
    font-size: clamp(2.25rem, 11vw, 2.75rem);
  }
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .grid {
    grid-template-columns: 1fr;
  }
  /* one column: the sign beside the title and text, as on a roadside post */
  .grid li {
    display: grid;
    grid-template-columns: 56px 1fr;
    column-gap: 18px;
    align-items: start;
  }
  .grid li :global(.road-sign) {
    grid-row: span 2;
  }
  .grid h3 {
    margin-top: 4px;
  }
  .links {
    gap: 16px;
    font-size: 0.875rem;
  }
  .links .wide {
    display: none;
  }
}
/* a phone: the facts as three short lines, where one line would break and leave a dot at its end */
@media (max-width: 600px) {
  .facts {
    line-height: 1.5;
  }
  .fact {
    display: block;
  }
  .facts i {
    display: none;
  }
}
/* and each row of buttons, the hero's and the finale's, stacked at one width */
@media (max-width: 480px) {
  .cta {
    flex-direction: column;
  }
  .cta .btn {
    justify-content: center;
    padding-inline: 16px; /* room for the longest label on one line on a 360 px phone */
  }
}
</style>
