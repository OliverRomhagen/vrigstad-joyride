# The game's type: a direction

Which typefaces the game, the map and the wiki are set in, for [#796](https://github.com/OliverRomhagen/vrigstad-joyride/issues/796). The interface's set is decided and in: Saira for headings, buttons and numbers and Barlow for text, in the game, the map and the wiki (`src/fonts/families.ts`), replacing the prototype's Barlow Condensed. The world's lettering below is still a proposal.

## Two sets, not one font

The game has two kinds of text, and each gets its own set.

- **The interface** (the HUD, menus, the wiki) is something the player reads quickly, often small. It gets **Saira** for headings, the big moments, buttons and numbers, and **Barlow** for text and labels, with headings set tighter than today (see Letter spacing).
- **The world** (street signs, Skroten's plank, posters, notes the player finds) is part of the village. It is lettered the way it would be in Småland: the Swedish road-sign face on street signs, 1890s letterpress on printed things, and one hand for anything written.

![The recommended set](recommended.png)

| Role | Font | Licence |
|---|---|---|
| Interface: headings, display, buttons, the HUD's numbers | [Saira](https://fonts.google.com/specimen/Saira), a variable font: width 50–125, weight 100–900, tabular figures | OFL |
| Interface: text, labels | [Barlow](https://fonts.google.com/specimen/Barlow), already the game's (`src/fonts/families.ts`) | OFL |
| Street and road signs | [Tratex](https://www.transportstyrelsen.se/sv/vagtrafik/trafikregler-och-vagmarken/vagmarken/om-vagmarken/teckensnitt/), the Swedish road-sign face; Saira narrowed on its width axis until its licence is clear | free for illustrations and print (see below) |
| Printed things: posters, adverts, the kiosk's paper | Ultra, Oswald, Abril Fatface, Old Standard TT; Rye and Ewert sparingly | OFL, but Ultra is Apache 2.0 |
| Handwriting: painted signs, notes | Caveat Brush for signs, Caveat for notes | OFL |
| Readable-font setting | Atkinson Hyperlegible Next | OFL |
| Logo | lettering drawn for the game, after the *Småland* masthead below ([#440](https://github.com/OliverRomhagen/vrigstad-joyride/issues/440)) | ours |

## Why Saira and Barlow for the interface

- **It's the team's pick.** Saira + Barlow is Axel's and Martina's choice from the closed fonts PR (#350), and the plan now follows it.
- **Barlow is already in the game** (`src/fonts/families.ts`: Barlow 400, 500 and 600, about 22 KB each), so the text the player reads most doesn't change, and nothing new loads for it.
- **Saira has a width axis**, so it can narrow where a line has to fit, such as the HUD's street sign on a phone (see Not decided). Allo has none.
- **It keeps the marks on its capitals at line height 1**: SLÄTTSJÖN · ÅKE keeps its dots and ring at 15 px and at 40 px in a box clipped to its line (checked in a browser, and in the strip of the pairings picture below), where Allo's are cut off (the strip in its own picture, below).
- **It has tabular figures** (`font-variant-numeric: tabular-nums`: "1111" and "0000" come out the same width), so the HUD's speed and money don't jiggle as they change.
- **It's wide**, and reads as a rally game when it's spaced loosely. Set tight, as below, it reads as a headline instead. Its whole latin range, every weight and width, is one 99 KB file (`@fontsource-variable/saira`), replacing Barlow Condensed's two 22 KB files. Where a line has to fit, it narrows on the width axis: the HUD's street sign, the garage's street sign, the touch buttons, the weapon wheel and the wiki's table labels.

Allo, the warmer, rounder alternative this plan first proposed, is kept here as the one considered: [allo.html](allo.html), with its latin subset in `allo/`.

![Allo at roundness 0, 50 and 100, and as a whole set](allo.png)

The other candidates from #796 and the closed fonts PR (#350), set in the same text:

![Barlow Condensed + Barlow, Bricolage Grotesque + Barlow, Saira + Barlow, Archivo + Atkinson Hyperlegible](pairings.png)

The strip at the bottom sets the same HUD strings in each pairing, display font for the number, the car name and the sign, body font for the rest, as the HUD uses them today.

Saira + Barlow is Axel's and Martina's pick from that PR, and the one this plan proposes.

## Letter spacing

Saira is wide, and the wiki's headings were spaced for the narrow Barlow Condensed: the landing's title at +0.01em, its tagline at 0.12em, its facts line at 0.1em and its kickers at 0.32em. In Saira that spread the words apart, so they follow this rule now (`site/src/lib/landing/landing.css`, `site/src/routes/+page.svelte`): the title at −0.03em, the tagline and the facts line at 0.06em, the kickers at 0.18em. The rule: the bigger the letters, the closer they sit, and small capitals keep a little air.

| Text | Size | Letter spacing |
|---|---|---|
| Display and hero titles | 64 px and up | −0.03em |
| Headings | 24 to 64 px | −0.015em to −0.025em |
| Card titles | about 20 px | −0.01em |
| Small text in capitals: kickers, the nav, labels, buttons, a tagline or facts line | up to about 32 px | +0.06em to +0.18em, less than today's 0.32em |
| Running text (Barlow) | any | 0 |

The size picks the row, not whether the text is in capitals: the landing's title and section headings are in capitals and still sit tight. A heading that grows with the window, as the landing's section headings do from 40 to 72 px, keeps one value at every size.

The wiki's landing hero, as spaced today and tightened:

![The landing hero in Saira, as spaced today and tightened, with a section heading and the wiki's cards](hero.png)

## The world's lettering

### Småland, 1893

The newspaper *Småland*, printed in Jönköping, 21 November 1893: a striped, shaded script masthead, tall condensed wood type, fat slab serifs, a few shaded and outlined letters and small newspaper text. Scans of the front page and a poster for its second issue (public domain, as printed in 1893; where these two scans were taken from wasn't noted when they were added, so that needs finding before anything is copied from them):

<p>
<img src="smaland-1893-front-page.jpg" alt="Front page of Småland, 21 November 1893" width="49%">
<img src="smaland-1893-poster.jpg" alt="Poster for issue 2 of the newspaper Småland" width="49%">
</p>

Free fonts that come close, set in the game's words:

![The 1893 set as a poster for the game](smaland-1893.png)

The striped masthead script has no free match. It is the strongest idea for the logo: "Vrigstad" lettered that way, drawn for us.

### Handwriting

![Four handwriting choices on a sign and a note](handwriting.png)

Caveat Brush and Caveat are one family, so a painted sign and a note read as the same person with a brush and a pen. Kalam is the readable fallback; Permanent Marker with Patrick Hand is louder but two hands.

Caveat is in the game for the notes people pin up (`src/fonts/handwriting.ts`, #2677), at one weight, 600: Gunnar's notice at Torget is the first, painted on its paper and shown on screen to read. The Handwriting setting shows a note in print instead, the first step of the readable-font setting below.

### Tratex

Tratex is the typeface on Swedish road and street signs, so Gästgivaregatan would look like Vrigstad rather than like a game. Transportstyrelsen gives it away "for illustrations and printed matter"; whether that covers a web font in a public repo isn't clear, so we ask them before it goes in.

## The specimens

Each picture above is a page in this folder (`pairings.html`, `allo.html`, `handwriting.html`, `smaland-1893.html`, `recommended.html`, `hero.html`), drawn in a browser with each font's own file: mocks, not screenshots of the game. They load the Google fonts from Google, so open them online; Allo comes from `allo/`. To look at them locally, serve the folder (`python3 -m http.server --directory docs/plans/type`), since a browser won't load a font from a `file://` page.

The Google Fonts links name a family and its axes, not a version, so Google can change what a page draws with. A picture shows the fonts as Google served them when it was taken.

The pictures are screenshots of each page's outer box, at 1440 px wide and a device pixel ratio of 1, in Playwright's headless Chromium, with the folder served locally and the page's fonts loaded first (`document.fonts.ready`). `allo.png`, `pairings.png`, `recommended.png`, `hero.png` and `smaland-1893.png` were last taken that way on 23 December 2026; how `handwriting.png` was taken wasn't recorded.

`allo/allo-latin.woff2` is cut from `fonts/webfonts/AlloVariable.woff2` in the [Allo 1.0.3 release](https://github.com/joshpuckett/allo/releases/tag/v1.0.3) with fontTools' `pyftsubset` (4.65.0); this gives the committed file byte for byte:

```sh
pyftsubset AlloVariable.woff2 \
  --unicodes='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2190-2199,U+2212,U+2215,U+FEFF,U+FFFD' \
  --layout-features='calt,case,cv01,cv02,cv03,cv04,cv05,dnom,frac,kern,liga,numr,ss01,ss02,ss03,subs,sups,tnum,zero' \
  --name-IDs='*' --flavor=woff2 --output-file=allo-latin.woff2
```

Headings are spaced as in Letter spacing, above, and body text runs at 1.5 line height, following the note on #796 that the earlier mocks used defaults that looked bad.

## Not decided

- **The HUD's street sign:** the interface's set or the world's? It is HUD text (top left, under the minimap) that looks like a street sign. Each answer costs something:
  - The world's set: Tratex, or narrowed Saira until its licence is clear, must then pass the HUD's rules too: 4.5:1 contrast and 12 px at least (ACCESSIBILITY.md). Its 11 px "near …" line is already under that minimum.
  - The interface's set: Saira at its normal width runs wider than Barlow Condensed. On a 390 px phone the sign shares its column with the 108 px minimap, and the plates on the right (health, stars, money, Menu) take the rest of the width, so "Gästgivaregatan" would wrap at Saira's normal width. For now the sign is in the interface's set, narrowed to 75% on its width axis, which fits.
- **Tratex's licence** for a web font: ask Transportstyrelsen.
- **The logo:** drawn lettering after the masthead, under #440.
- **The game's big moments.** The art-director agent's review proposed setting *Gripen!*, a win and a place's name card as things the village printed (Ultra or Oswald), not in the interface's font, which in a big word can look like an app. The 1893 board shows *Gripen!* that way.
- **Which village maker letters what:** a rule, not a font list. For example, Plåt-Pelle paints in Caveat Brush, the kiosk has hand-lettered price signs, and the local-history society prints in letterpress. The 1893 set may then be only for old things (the logo, local-history posters).
- **Over the game:** the HUD's plates are see-through (dark at 74 %, `--hud` in `src/index.html`) over the 3D scene, and the street sign is solid blue; the cards above are opaque and dark instead. Saira and Barlow need a mock of a see-through plate over a bright sky, best over a game screenshot, at a phone's width (about 390 px) and a desktop's (about 1280 px). The bar is ACCESSIBILITY.md's: 4.5:1 for text over the brightest scene a plate can sit on, and nothing new under 12 px. Worked out for the plate's colours, its main text clears it (about 8:1 over the CSS sky colour, 7:1 over white), but the dim "km/h" label doesn't (about 3.8:1 and 3.4:1), whatever the font.
- **Signs at a distance:** world lettering is painted into textures and seen from the chase camera. Abril Fatface's and Old Standard TT's thin strokes may vanish; look at a sign from about 20 m.
- **How many files:** the world's set adds about nine font files to the interface's. Each needs a size budget, and a plan for when it loads before a texture is painted (`technical-artist`).
- **The readable-font setting** has no specimen yet. Atkinson Hyperlegible Next, the newer redraw of Atkinson Hyperlegible, is the one to try. If notes ever show as text on screen, not only painted into textures, the setting should switch their handwriting too.
- **The stickers** ([#1886](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1886)) could take a 1970s font (Shrikhand) rather than one of these.
- **Paid, later:** a Swedish studio's face for the marketing site, such as Inline from Letters from Sweden (#796 lists the options).
