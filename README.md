# Vrigstad Joyride

A small open-world driving game set in the real village of Vrigstad, Sweden (57.3555° N, 14.4756° E), plus the 3D map it grew out of. Everything runs in the browser from a single HTML file.

- **The game** (`/play/`): walk around, steal a Volvo 240, a Saab 900, an EPA-traktor or a tractor, and outrun the police.
- **The map** (`/play/map.html`) is an interactive 3D terrain model of the same 2.6 × 2.35 km area.

<p align="center">
  <a href="https://vrigstad-media.mickepunktjohn.workers.dev/teaser.mp4"><img src="https://vrigstad-media.mickepunktjohn.workers.dev/teaser.gif" width="640" alt="Teaser trailer: the village from the air, a red Volvo 240 chased by three police cars, an EPA-traktor at 30 km/h, and the title card"></a><br>
  <sub><a href="https://vrigstad-media.mickepunktjohn.workers.dev/teaser.mp4">Watch the full teaser with sound</a> · <a href="https://vrigstad-joyride.se/play/">Play the game</a></sub>
</p>

<p align="center">
  <img src="media/poster.png" width="360" alt="Poster: a red Volvo 240 ahead of the police under the line “Nothing ever happens here”, with the title Vrigstad Joyride">
</p>

The teaser and poster are rendered from the game itself by the scripts in `tools/trailer/` (`pnpm install` in the repo root and in `tools/trailer/`, a pnpm project of its own, then `pnpm run trailer` and `pnpm run poster` there, and `pnpm run share-card` for the 1200×630 picture a shared link shows; needs Node and Chrome). Without Google Chrome, set `CHROME` to Playwright's Chromium (`~/Library/Caches/ms-playwright/chromium-*/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`). `pnpm run release-trailer` renders `media/release-v0.2.0.mp4` and its gif, a cut of what a release brings (`tools/trailer/release-shots.js`, whose `VERSION` names the release). `pnpm run timelapse` there renders `media/timelapse.mp4`: the same police chase in every release (the `v*` tags) and then today's game, cut fast between cameras, to show how it grew.

## Play

Play it at https://vrigstad-joyride.se/play/, or run `pnpm install && pnpm run build && pnpm run preview` and open `/play/` at the address it prints. It needs WebGL. Opening `dist/play/index.html` from disk doesn't work: the browser won't load its scripts, fonts and models over `file://`.

| Action | Keyboard | Phone |
|---|---|---|
| Move / drive | W A S D or arrows | Left stick |
| Steal / get out | E | Use button |
| Sprint | Shift | Stick sprints on foot |
| Jump on foot / hop the motocross bike | Space | Jump button, which becomes Drift in a car or on the bike, and hops the bike |
| Brake, then reverse | S or ↓ | Pull the stick back |
| Drift (the handbrake), or slide the motocross bike | Hold Space while steering at speed | Hold Drift while steering |
| Wheelie on the motocross bike | Hold Shift with the throttle | |
| Look around | Move the mouse (click the game to lock it, Esc frees the cursor) | Drag the view |
| Back to Torget (Gripen! if the police are after you) | R | |
| Choose what the minimap shows | O | Map layers button beside the minimap |
| Zoom the minimap in / out | + / − beside 0 and right Shift, or the number pad's (- and / on an English keyboard) | + and − on the minimap's ring |
| A tuned EPA-traktor's limiter switch | T | Limiter button |
| Neon under the car, off and on | N | not yet |
| Hop a car with hydraulics | J | Hop button |
| Go inside a safehouse / scratch a trisslott | E | Use button |

Taking an occupied car always earns a wanted star; a parked one sometimes does. So does knocking someone over: hit a pedestrian at more than 15 km/h and they fly, tumble, and get back up a few seconds later. Each star (up to three) sends a police car. Stay about 170 m clear of them for 18 seconds and they give up. Get boxed in at low speed, or let a police car reach you on foot however fast you run, and you are *gripen* and sent back to Torget.

Four houses are safehouses, shown as green houses on the minimap and marked with a green door. Go inside on foot and stay for a minute and the police give up; it only works if no police car is within 60 m when you go in, and leaving early keeps your stars.

Money is in riksdaler, everyday Swedish for kronor when you want to sound a little funny. You start with 200, shown under the stars. The kiosk on Torget sells trisslotter (30 riksdaler), cat treats and food. One ticket in ten wins, from 30 riksdaler up to a rare 10 000, and the more losing tickets you scratch in a row, the worse your language gets. Skroten, the scrapyard by the treatment plant, down the small road off Växjövägen south-west of the village, buys the cars you steal: follow the signs, drive onto the ring inside the gate and press E. Plåt-Pelle, who runs it, has a word for you if you walk up to him. He keeps hours, 8 to 17 on the clock under the street sign: outside them the gate is shut and he does no business, and he wants you out of his yard by 17. A clean car pays up to 1 600 riksdaler, a wreck only scrap, and nobody there buys a police car or deals with you while the police are after you. He also sells the cars by the TILL SALU sign, for two and a half times what Skroten pays for one whole (up to 4 000 riksdaler), and keeps them as new until they're sold: press E by one to buy it, and it's yours. Drive a car onto the lift in his workshop and press E: he mends a damaged one for up to half what he would pay for it whole, tunes the engine (600 riksdaler), fits sport springs (400) or a reinforced body that takes half the crash damage (500), and resprays it in another colour (150), or in one of his special paints that no other car comes in (400). Only he paints on flames, rally stripes or a rally number (500). A tuned EPA-traktor does 50 km/h, and T flips the switch under its wheel that takes the limiter off altogether. Getting *gripen* costs a fine: a quarter of your money, or 100 riksdaler per star if that is more. And if 1 000 riksdaler is burning a hole in your pocket, press L.

For testing, `pnpm run dev` or `?dev` on any build's URL turns on dev mode: `§` (or `` ` ``) opens a console, where `help` lists the commands, `kr 500` adds 500 riksdaler, `mynt` adds 1 000 riksdaler, `adopt cat` gives you a new cat, `car volvo240` parks that car next to you, already yours (`car guldmetallic` a random car in that paint, `car traktor guldmetallic` both, plain `car` a random one), `damage 60` damages the car you drive, `stamina 10` leaves you ten seconds of swimming, `emote dance` (or `kiss`, `finger`, `twerk`, `wave`, `shrug`, `grodorna`, `sit`) plays an emote on foot until you move or press E, and `go skroten` takes you to Skroten (or to `torget`, the `kiosk`, `verkstan`, Plåt-Pelle's lift, or a safehouse by its street). `url` lists the URL parameters, such as the clouds and the time of day, and `url clouds=clear time=18` loads the page again with them (`url clouds=` removes one), so you never edit the address bar.

## How it is built

Contributors (human or agent): read [AGENTS.md](AGENTS.md) for conventions, including how tickets are filed, labelled and linked, and [ARCHITECTURE.md](ARCHITECTURE.md) for the structure and where it's heading.

```
site/              the site's one SvelteKit app: the front page, the wiki, and the game's and the map's pages (routes/(play)/)
src/game/          the game's code; src/game/main.ts starts it
src/map/main.ts    the 3D map's code
data/raw/          OpenStreetMap extract (osm.json) and one elevation tile (tile.png)
data/vrigstad.json processed data: buildings, roads, water, land use, 25 m elevation grid
tools/fetch.sh     re-downloads data/raw from the Overpass API and Mapzen terrain tiles
tools/process.py   projects and clips the raw data into data/vrigstad.json
```

It needs Node and [pnpm](https://pnpm.io) (`npm i -g pnpm` once; `package.json` pins the version, and pnpm switches to it by itself). Work on it with a dev server, and rebuild after changing anything in `src/`:

```sh
pnpm install
pnpm run dev      # http://localhost:5173/play/ is the game, /play/map.html the map, / the front page
pnpm run build
```

If `pnpm` fails with `Cannot find module …/pnpm.cjs`, it's Corepack's shim, which can't start pnpm 12, and it also makes `npm i -g pnpm` fail with `EEXIST`: run `corepack disable pnpm`, then `npm i -g pnpm`. Where `corepack` itself is gone and only its links are left, delete the `pnpm` and `pnpx` links beside `node` instead (`ls -l "$(dirname "$(which node)")"` shows them pointing into `corepack/dist`), then run `npm i -g pnpm`.

Refresh the map data with `tools/fetch.sh` and then `pnpm run data` if you want the latest OpenStreetMap edits, and then `pnpm run build`: the data is built into the pages. That part only needs the Python standard library.

## Tests

A small Playwright suite in `tests/e2e/` smoke-tests the built pages: both load without console errors, Start shows the HUD, and the player can walk and get into the parked Volvo at Torget. It needs Node, and runs on every pull request that touches more than docs and repo settings.

```sh
pnpm install
pnpm exec playwright install chromium   # once
pnpm run build                          # the tests run against the built pages in dist/
pnpm run test:e2e
```

## Preview links

A `feat` pull request gets a preview of the whole site at `https://vrigstad-joyride.se/pr-preview/pr-<number>/`, with the game at `play/` under it, and a bot comments the links (the game, the game in dev mode, the front page, the wiki and the 3D map) on the PR a minute or two after each push. The dev mode link is `play/?dev` with the URL parameters on the description's `Preview params:` line after it (`time=12&cycle=off&cmd=macro rc-stand`), so a playtester starts where the change is; params copied from an address, with `%20` or `+`, work as they are. Edit the line, and the next push updates the link. Any other PR gets a preview when you add the `preview` label. The preview is removed when the PR closes, or when it loses the label or the `feat` title. PRs from forks get no preview.

Every page of a preview starts its title with the PR's number (`PR 681 · Vrigstad Joyride`), and the playtest's with `Playtest`, so a browser tab says which build it is; the dev server's start with `Dev`. The workflows set it with `SITE_LABEL` when they build; the live site has none.

To play several PRs together, add the `playtest` label to each and run **Actions → Playtest → Run workflow**: it merges them on top of `main` in a throwaway branch (`main` itself is not changed), oldest first, and deploys the result to `https://vrigstad-joyride.se/pr-preview/playtest/` (the game at `play/` under it). A PR that conflicts, or comes from a fork, is left out and named in the run's summary; one that merges but doesn't build fails the whole run, and the summary says to drop its label. There is one playtest link, so each run that deploys replaces the last; a run that merges nothing leaves the last one up. The build runs the labelled PRs' code and publishes it on the site, so only people with triage or write access, who can add labels, decide what goes in.

The wiki (`site/`, built from `docs/lore/`; the rest of `docs/` is internal) is deployed with the game, to `wiki/` under the live site and under each preview (`.../pr-preview/pr-<number>/wiki/`). The marketing page is a route of the same app, at `about/` beside it ([#170](https://github.com/OliverRomhagen/vrigstad-joyride/issues/170); whether it becomes the site's front page is [#175](https://github.com/OliverRomhagen/vrigstad-joyride/issues/175)). The game and the map are routes of the same app too, at `play/` and `play/map.html` ([#1268](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1268)), so `pnpm run dev` serves all of it, on port 5173 or the next free one. The site's addresses are in `site/.env`. `pnpm --filter ./site run check` checks its types and Svelte code (`svelte-check`), as CI does. The wiki takes `three` from the root's packages, so there is one copy to update, but has its own TypeScript 6: `svelte-check` needs TypeScript's JavaScript API, which the root's TypeScript 7 doesn't have.

Add `?lab=<id>,<id>` to the game's link, a preview's or the live one, to switch on lab experiments, which are off for everyone else. `src/lab/flags.ts` lists them, with what each one costs.

## Releases

Versions use semver tags on `main`: `vMAJOR.MINOR.PATCH`, and `vMAJOR.MINOR.PATCH-alpha.N` or `vMAJOR.MINOR.PATCH-beta.N` for prereleases. Bump the minor version for new features and the patch version for fixes.

To cut a release, open **Actions → release → Run workflow** and pick what to bump, or from a terminal:

```sh
gh workflow run release.yml -f bump=alpha   # alpha (v0.1.0-alpha.3 → alpha.4), beta (v0.1.0-beta.1 → beta.2), patch, minor or major
```

The workflow finds the next version from the existing tags, tags the latest `main` and publishes the release (alphas and betas as prereleases). Anyone with write access can run it. `patch`, `minor` and `major` count from the latest release that isn't a prerelease, so `minor` after `v0.1.0-alpha.3` releases `v0.1.0`.

The usual order is alphas, then betas of the same version, then the final release. Once a beta is out, `alpha` is refused until that version is released, since an alpha would sort below its betas; alphas for the next version start after the release.

The release notes are generated from merged PR titles, so keep those titles descriptive.

The notes come in sections by the PR titles' type (`.github/release.yml`): breaking changes, features, fixes, performance, data and reverts for players first, then code structure, tests and CI, tooling and docs. The sections read labels that the PR triage workflow sets from each title, so a PR merged without them lands under "Other".

Publishing a release also announces it in the Discord server: a repository webhook (Settings → Webhooks) posts `release` events to the channel's Discord webhook URL with `/github` appended. The URL is a secret, so it lives only in the webhook settings.

## Known simplifications

- Building heights are guessed from footprint size; the source data has none.
- Buildings are flat-roofed boxes.
- Traffic ignores one-way streets and roundabout direction.
- Only six woodland areas are mapped in the source, so the surroundings look more open than they are.

## License

All rights reserved. The game and map code are not open source; see [LICENSE](LICENSE) for what you may do. Third-party data and libraries keep their own licenses, listed there.

## Data credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the Open Database License.
- Elevation from Mapzen terrain tiles (terrarium format) hosted on AWS Open Data.
- The landmarks' plans and Torget's ground are traced from the orthophoto in [Lantmäteriets Min karta](https://minkarta.lantmateriet.se/), ©Lantmäteriet, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), processed.
