# The game's type: a direction

Which typefaces the game, the map and the wiki are set in, for [#796](https://github.com/OliverRomhagen/vrigstad-joyride/issues/796). Today everything is Barlow and Barlow Condensed, the prototype's font, which nobody chose for the game. This is a proposal to try in a fonts lab, not a decision yet.

## Two sets, not one font

The game has two kinds of text, and each gets its own set.

- **The interface** (the HUD, menus, the wiki) is something the player reads quickly, often small. It gets one friendly variable font: **Allo**.
- **The world** (street signs, Skroten's plank, posters, notes the player finds) is part of the village. It is lettered the way it would be in Småland: the Swedish road-sign face on street signs, 1890s letterpress on printed things, and one hand for anything written.

![The recommended set](recommended.png)

| Role | Font | Licence |
|---|---|---|
| Interface: headings, body, the HUD's numbers, buttons | [Allo](https://allo.joshpuckett.me) 1.0.3, roundness about 60 | OFL, no Reserved Font Name |
| Street and road signs | [Tratex](https://www.transportstyrelsen.se/sv/vagtrafik/trafikregler-och-vagmarken/vagmarken/om-vagmarken/teckensnitt/), the Swedish road-sign face; Barlow Condensed until its licence is clear | free for illustrations and print (see below) |
| Printed things: posters, adverts, the kiosk's paper | Ultra, Oswald, Abril Fatface, Old Standard TT; Rye and Ewert sparingly | OFL, but Ultra is Apache 2.0 |
| Handwriting: painted signs, notes | Caveat Brush for signs, Caveat for notes | OFL |
| Readable-font setting | Atkinson Hyperlegible Next | OFL |
| Logo | lettering drawn for the game, after the *Småland* masthead below ([#440](https://github.com/OliverRomhagen/vrigstad-joyride/issues/440)) | ours |

## Why Allo for the interface

![Allo at roundness 0, 50 and 100, and as a whole set](allo.png)

- One variable file covers display, body and the HUD's numbers: weight 100–900, optical size 9–32 (headings get the display drawing, small text the text drawing) and roundness 0–100. It has tabular figures and covers å ä ö.
- Its warmth suits an affectionate, slightly silly village better than Saira, which reads as a generic rally game, or Barlow, which is plain.
- The roundness axis is a lever no other candidate has. It hardly shows at the HUD's sizes: the strip at the bottom of the picture sets the game's own strings at 11, 12, 13 and 15 px, and roundness 0, 60 and 100 look nearly alike there. It shows in big words, as the two *Gripen!* above the strip do. Roundness 60, a little past the middle setting of Allo's static files, is the proposed default. A word that changes roundness by itself would be motion, so it would stay still for players who ask for less.
- It has no width axis, so it can't narrow. That matters for the HUD's street sign, which is still open (see Not decided).
- At line height 1 it loses the marks on its capitals: in the strip, SLÄTTSJÖN · ÅKE is cut at its line box and shows no dots or ring. The other candidates keep theirs (the strip in the next picture). Allo needs a line height above 1 wherever a capital can carry a mark.
- It has no stars. Its latin subset's character map has no ★ or ☆ (U+2605, U+2606), so the stars in the cards come from the browser's fallback font. The HUD's wanted level draws ★, so it would need a glyph or an image of its own.
- Its latin subset (`allo/allo-latin.woff2`, made as below) is 272 KB, against Barlow's five files today (`src/fonts/barlow.ts`: Barlow 400, 500 and 600, Barlow Condensed 600 and 700), about 22 KB each and 109 KB together. A trimmed subset (fewer features) is worth measuring before it ships.

The other candidates from #796 and the closed fonts PR (#350), set in the same text:

![Barlow Condensed + Barlow, Bricolage Grotesque + Barlow, Saira + Barlow, Archivo + Atkinson Hyperlegible](pairings.png)

The strip at the bottom sets the same HUD strings in each pairing, display font for the number, the car name and the sign, body font for the rest, as the HUD uses them today.

Saira + Barlow is Axel's and Martina's pick from that PR. Allo against Saira is a matter of taste, so the lab should let everyone try both before anyone decides.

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

### Tratex

Tratex is the typeface on Swedish road and street signs, so Gästgivaregatan would look like Vrigstad rather than like a game. Transportstyrelsen gives it away "for illustrations and printed matter"; whether that covers a web font in a public repo isn't clear, so we ask them before it goes in.

## The specimens

Each picture above is a page in this folder (`pairings.html`, `allo.html`, `handwriting.html`, `smaland-1893.html`, `recommended.html`), drawn in a browser with each font's own file: mocks, not screenshots of the game. They load the Google fonts from Google, so open them online; Allo comes from `allo/`. To look at them locally, serve the folder (`python3 -m http.server --directory docs/plans/type`), since a browser won't load a font from a `file://` page.

The Google Fonts links name a family and its axes, not a version, so Google can change what a page draws with. A picture shows the fonts as Google served them when it was taken.

The pictures are screenshots of each page's outer box, at 1440 px wide and a device pixel ratio of 1, in Playwright's headless Chromium, with the folder served locally and the page's fonts loaded first (`document.fonts.ready`). `allo.png`, `pairings.png`, `recommended.png` and `smaland-1893.png` were last taken that way on 23 December 2026; how `handwriting.png` was taken wasn't recorded.

`allo/allo-latin.woff2` is cut from `fonts/webfonts/AlloVariable.woff2` in the [Allo 1.0.3 release](https://github.com/joshpuckett/allo/releases/tag/v1.0.3) with fontTools' `pyftsubset` (4.65.0); this gives the committed file byte for byte:

```sh
pyftsubset AlloVariable.woff2 \
  --unicodes='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2190-2199,U+2212,U+2215,U+FEFF,U+FFFD' \
  --layout-features='calt,case,cv01,cv02,cv03,cv04,cv05,dnom,frac,kern,liga,numr,ss01,ss02,ss03,subs,sups,tnum,zero' \
  --name-IDs='*' --flavor=woff2 --output-file=allo-latin.woff2
```

Heading letter spacing is tightened slightly and body text runs at 1.5 line height, following the note on #796 that the earlier mocks used defaults that looked bad.

## Not decided

- **Allo or Saira** for the interface: try both in the fonts lab first.
- **The HUD's street sign:** the interface's set or the world's? It is HUD text (top left, under the minimap) that looks like a street sign. Each answer costs something:
  - The world's set: Tratex, or Barlow Condensed until its licence is clear, must then pass the HUD's rules too: 4.5:1 contrast and 12 px at least (ACCESSIBILITY.md). Its 11 px "near …" line is already under that minimum.
  - The interface's set: Allo has no width axis and runs wider than Barlow Condensed. On a 390 px phone the sign shares its column with the 108 px minimap, and the plates on the right (health, stars, money, Menu) take the rest of the width, so "Gästgivaregatan" may wrap or need a smaller size.
- **Tratex's licence** for a web font: ask Transportstyrelsen.
- **Allo's file size:** 272 KB for latin; how small a trimmed subset gets.
- **The logo:** drawn lettering after the masthead, under #440.
- **The game's big moments.** The art-director agent's review proposes setting *Gripen!*, a win and a place's name card as things the village printed (Ultra or Oswald), not in Allo, which in a big word looks like an app. The 1893 board shows *Gripen!* that way.
- **Which village maker letters what:** a rule, not a font list. For example, Plåt-Pelle paints in Caveat Brush, the kiosk has hand-lettered price signs, and the local-history society prints in letterpress. The 1893 set may then be only for old things (the logo, local-history posters).
- **Over the game:** the HUD's plates are see-through (dark at 74 %, `--hud` in `src/index.html`) over the 3D scene, and the street sign is solid blue; the cards above are opaque and dark instead. Allo and Saira need a mock of a see-through plate over a bright sky, best over a game screenshot, at a phone's width (about 390 px) and a desktop's (about 1280 px). The bar is ACCESSIBILITY.md's: 4.5:1 for text over the brightest scene a plate can sit on, and nothing new under 12 px. Worked out for the plate's colours, its main text clears it (about 8:1 over the CSS sky colour, 7:1 over white), but the dim "km/h" label doesn't (about 3.8:1 and 3.4:1), whatever the font.
- **Signs at a distance:** world lettering is painted into textures and seen from the chase camera. Abril Fatface's and Old Standard TT's thin strokes may vanish; look at a sign from about 20 m.
- **How many files:** the world's set adds about nine font files to Allo's. Each needs a size budget, and a plan for when it loads before a texture is painted (`technical-artist`).
- **The readable-font setting** has no specimen yet. Atkinson Hyperlegible Next, the newer redraw of Atkinson Hyperlegible, is the one to try. If notes ever show as text on screen, not only painted into textures, the setting should switch their handwriting too.
- **The stickers** ([#1886](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1886)) could take a 1970s font (Shrikhand) rather than one of these.
- **Paid, later:** a Swedish studio's face for the marketing site, such as Inline from Letters from Sweden (#796 lists the options).
