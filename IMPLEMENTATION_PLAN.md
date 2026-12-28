# IMPLEMENTATION_PLAN.md — #2530 "Tallåsen looks like a real football ground"

**Scope:** `feat(world)` — make Tallåsen idrottsplats (Vrigstad IF's home ground) recognisable: marked
football pitches with goals, a clubhouse, and the small things around a village football ground, in both the
game and the map. One coherent PR.

**Labels:** `prio:mid`, `scope:world`, type `Feature`. PR title (≤ 65 ch):
`feat(world): mark Tallåsen's pitches, goals and clubhouse`. `Closes #2530`.

---

## 1. Overview

Today every `leisure=pitch` becomes the same land kind (`LandUse.PITCH`, code 6) and is painted as flat grass
on the ground texture in both pages; `tools/process.py` throws away each pitch's `sport` and `surface`, so the
game can't tell football from tennis or boules. The mapped outlines already exist in the data (verified below),
and the three buildings west of the main pitch already exist as ordinary houses.

The change has three layers:

1. **Data** — keep `sport` + `surface` on pitch land areas in `data/vrigstad.json` (a `process.py` change that
   requires a byte-exact regeneration on Ubuntu, see Task 8).
2. **Shared world model** (`src/world/`) — a pure, deterministic module that reads each pitch's oriented
   rectangle from its outline and its `sport`/`surface`, and produces the marking geometry (touchlines, centre
   circle, penalty areas, goal + corner-flag anchors) for football pitches, and the court treatment for tennis
   and boules. Shared so the game and the map can't disagree, and unit-tested in Node.
3. **Game + map render and props** — the game draws lines, goals with nets, corner flags, the clay/sand courts
   with net and fence, the boules border; the Tallåsen-specific furniture around the main pitch (a low rail,
   team benches, spectator benches, a scoreboard, an entrance sign) and the clubhouse look; and it makes the
   goals, benches and rail collide with cars (and be knocked about in the Rapier lab) the way the shooting
   range's props and the fences' panels already do. The map paints the pitch lines and the clay/sand courts.
   A `tallasen` showcase macro and a gateway at the entrance round it off, as a `feat` requires.

The pitch markings and goals are **data-driven by `sport`**, so they apply to every football pitch in the world
(there are two more soccer pitches outside Tallåsen; see Assumptions). The furniture and the clubhouse are
**specific to Tallåsen**, pinned to the main pitch and the three buildings beside it.

---

## 2. "Done when" (acceptance for the whole PR)

From the issue, each mapped to the task that satisfies it:

- **A1** All three football pitches have lines and goals that fit their mapped outlines. → Tasks 2, 3.
- **A2** The clubhouse is recognisable from the main pitch and looks different from nearby houses. → Tasks 5, 6.
- **A3** The main pitch has its rail, team benches, scoreboard and entrance sign. → Tasks 5, 6.
- **A4** Tennis and boules courts no longer look like football grass. → Tasks 3, 4, 7.
- **A5** The game AND the map both show the pitches and their lines. → Tasks 3 (game), 7 (map).
- **A6** You can drive on the pitches; goals, benches and rails react to a car the way similar props do. → Task 6
  (base-game collision via `addSolid`) and Task 6b (Rapier knockability). Driving on the grass itself is already
  possible — pitches are flat terrain with no collision; the markings add none.
- **A7** (feat requirement, AGENTS.md "Workflow") A showcase mode `tallasen` and a gateway. → Task 9.

A documented assumption (Section 11) is flagged as needing playtest confirmation; the PR's "How to playtest"
and `Preview params` must carry `?mode=tallasen`.

---

## 3. How the pieces fit today (file:line facts)

### Data pipeline — where `sport`/`surface` are dropped

- `tools/process.py:518–520` — the land-kind maps. `LEIS = {'pitch': 6, ...}` turns `leisure=pitch` into land
  kind 6; `LAND` maps `landuse=*`.
- `tools/process.py:778–796` — the closed-ring branch that emits land. For a leisure area:
  `k = LEIS.get(t['leisure'])` (line 789), then `land.append({'k': k, 'p': flat(r)})` (line 796). **Only `k`
  and `p` are written; `t['sport']` and `t['surface']` are read nowhere here — this is where they are dropped.**
  The name, if any, is turned into a label (lines 790–792; `SHORT` at `tools/process.py:521–522` already
  shortens "Tallåsen, Vrigstads Idrottsplats" → "Tallåsen idrottsplats").
- `tools/process.py:275–276` — `surface(v)` maps an OSM `surface=*` string to the `SURF` code table
  (`tools/process.py:262–264`); `clay`, `sand` are **not** in `SURF`, so they'd map to 0 (unknown). The new
  field must keep clay and sand (see Task 1).
- Raw data confirmed present (`data/raw/osm.json`): 7 `leisure=pitch`, sports `soccer`×4, `tennis`, `boules`,
  `basketball`, `beachvolleyball`; surfaces include `clay`, `sand`, `grass`.
- `tests/unit/tools/process.test.ts` runs `process.py` on a hand-made Overpass answer and asserts the emitted
  JSON (helpers `node`/`way`/`ring` at lines 28–52). This is where the pipeline change is tested.
- **Data caveat** (`AGENTS.md:37`): `pnpm run data` is byte-exact only on Linux x86-64; CI checks the committed
  JSON against Ubuntu. Regenerating from a Mac must use the documented Docker command (Task 8).

### The world data model (shared)

- `src/world/data.ts:119–122` — `interface LandArea { k: LandUse; p: number[]; }`. New optional `sp`/`sf` go here.
- `src/world/data.ts:251–260` — `LandUse` const (`PITCH: 6`).
- `src/world/data.ts:298–299` — `Surface` enum (`UNKNOWN…GRASS`); clay and sand are not members — pitches need a
  small sport/surface vocabulary of their own (Task 1/2), not the road `Surface`.
- Precedent for a pure, shared, deterministic world module that lays geometry out from `data.l`:
  `src/world/field-boundaries.ts` and `src/world/plot-boundaries.ts` (both `scope:world`, no three.js,
  hash-seeded). `src/world/plots.ts:473` and `src/world/vegetation.ts:445`, `:570` already iterate `data.l` by
  `LandUse`.

### The render path for land, pitches, buildings and props

- **Ground paint (game):** `src/game/render/ground-texture.ts:88–125`. `land[]` palette at line 89 (index 6 =
  `#7cc163`); `fillLand` (lines 94–99) fills each land area with its flat colour; pitches (k 6) are filled over
  the mottling at line 125. **There is no 3D mesh for a pitch today — a pitch is flat painted grass.** This is
  where clay/sand court surfaces get painted (Task 4), and where tennis/boules stop looking like grass.
- **Buildings (game):** `src/world/mesh/building-shells.ts` builds the shells from `data.b`;
  `src/world/buildings.ts:87–135` `forEachBuilding` gives each building's outline/roof; house details (doors,
  windows, lit panes, signs) are added by `src/game/render/house-meshes.ts`, `shopfronts.ts`, `signs.ts`,
  `window-frames.ts`. The clubhouse is building index **136** (see data facts below); the look is added on top
  of the normal shell (Task 5).
- **Reusable mesh primitives:** `src/game/render/models.ts:103–137` — `boxPart`/`boxGeo`/`mergeGeo` and
  `paintMat` (one shared `MeshLambertMaterial`, `vertexColors`). `col()` is `#world/three-legacy`. These build
  almost every small prop in the game (the range, Skroten, petrol stations). **No new dependency is needed.**
- **Special-place precedent (the template to copy):** the shooting range.
  - Pure layout: `src/game/sim/shooting-range.ts` — fixed coordinates, box lists, `rangeSolids()` (collision
    outlines), `groundsBlocks`/`rangeBlocks` (Rapier), `GALLERY_SPOT` (a `go` spot), driveways.
  - Meshes: `src/game/render/shooting-range.ts` — draws its boxes with `boxGeo`/`paintMat`.
  - Wiring in `src/game/main.ts`: `for (const p of rangeSolids()) buildings.addSolid(p);` (`main.ts:1494`); the
    Skroten yard and petrol stations wire the same way (`main.ts:560–561`).
- **Signs:** `src/game/render/signs.ts` draws shop signs as lit boxes with a canvas atlas; Skroten's `TILL SALU`
  board (`skroten-yard.ts:199–203`, drawn by `render/skroten.ts`) is a simpler one-off board precedent for the
  club sign / scoreboard / entrance sign. Lettering fonts load from `src/fonts/`.
- **Map render:** `src/map/main.ts` is one `// @ts-nocheck` script. `paint(pal)` at `:218–262` draws land
  (`:221–225`, palette `pal.land[6]` at `:54`/`:59`), water, streetscape, roads, then names. The legend lists
  "Sports pitch" at `:361`. Pitch lines and court surfaces are added inside `paint` (Task 7). The map draws land
  by reading `D.l` directly, so it sees the new `sp`/`sf` for free.

### The prop-vs-car physics path

- **Static collision (base game):** `src/world/buildings.ts:202–278` `BuildingIndex`. `addSolid(p)`
  (`:234–236`) adds an outline that cars/people are pushed out of but that is **not** counted as a building;
  `collide()` (`:242–247`) tests footprints, solids and barriers. A car hitting a solid is handled in
  `src/game/cars.ts:895–902`: `pushBodyOut(c, this.collideBuildings, …)` → a crash at the impact speed and the
  slide ends. This is exactly how the range's bench/pavilion and Skroten's heaps react to a car.
- **Soft "drive-through" boundaries:** `src/game/cars.ts:903–904` + `boundaryKeep()` (`:967–981`) reads
  `boundariesTouching` (the `BoundaryIndex` from plots/fields) and multiplies the car's speed — a hedge/fence/
  wall you plough through losing speed, never pushed out. (The low pitch rail is modelled as a **solid**, not a
  boundary — see the decision in Task 6.)
- **Knockable props (Rapier lab, `lab.on('rapier')`, #54):** `src/game/rapier-lab.ts`. Street furniture and
  fence panels become physics bodies a car can knock loose: `PROP_MASS_KG` (`:26–34`), `PANEL_MASS_KG`
  (`:36–40`), `PropSpec`/`PhysicsWorld` (`:18`), with `detach`/`reattach` callbacks
  (`RapierLabDeps.furniture`/`fences`, `:62–64`). The range contributes `rangeBlocks`/`groundsBlocks`/
  `targetSpecs`/`moverSpecs` (`:19–21`). New knockable props plug in here (Task 6b).
- **AGENTS.md note:** street furniture has *no* base-game collision ("cars and people pass through furniture").
  So "react to a car the way similar props do" means: the Tallåsen props follow the **range/solid** precedent
  (a solid that crashes a car in the base game, and a knockable body in Rapier), not the furniture precedent.

### Gateways and showcase macros (feat requirement)

- `src/game/built-in-macros.ts` — `BUILT_IN_MACROS` list; a `showcase: true` macro is a `?mode=<name>` mode
  (`:154`). Precedents: `hagabanan` (`:48–53`), `range` (`:97–102`), `macken` (`:55–60`). A macro's `lines` are
  console commands split on `;`.
- `src/game/sim/gateways.ts` — `GATEWAYS` (`:56–99`), `GatewayId` (`:11`), `GatewaySite` (`:42–47`), site
  helpers (`hagabananSite` `:130`, `skjutbananSite` `:148`). A gateway's `lines` typically run the mode's macro
  (`'macro hagabanan'`, `:83`).
- Wiring: `src/game/main.ts:178`, `:1189` (`gatewaySites`), `:1191` (`new Gateways`), `:1196`
  (`placeGatewayHosts`), `:1403` (gateway marks). `go` spots are registered at `main.ts:1140–1150` via
  `places.registerCommands(commands, goTo, { … })` (`places.ts:178–207`): a named spot or a function, carrying
  an optional car heading `h`.

### Data facts (from `data/vrigstad.json`, this worktree)

- Land kinds present: residential 69, farmland 7, industrial 10, grass/park 11, forest 6, **pitch 7**.
- Pitches (centre, axis-aligned bbox; the football pitches are rotated so the bbox is larger than the pitch):
  - `(543, 286)` 35×37 — **tennis** (issue 547,283 34×32, clay).
  - `(482, 216)` 80×116 — **main pitch** (issue 476,205 109×70, grass).
  - `(617, 329)` 76×115 — **second full pitch** (issue 610,339 111×70, grass).
  - `(484, 284)` 17×14 — **boules** (issue 482,282 16×13, sand).
  - `(431, 165)` 35×64 — **small pitch** (issue 433,172 62×29, grass).
  - `(-271, -62)` 36×25 and `(-578, -897)` 19×17 — **two pitches outside Tallåsen** (basketball/volleyball; see
    Assumptions). Football markings are sport-driven, so only genuine football pitches get lines/goals.
- Buildings west of the main pitch: index **136** `(436, 229)` 10×15 m (largest, nearest → **clubhouse**
  assumption), index **137** `(438, 215)` 9×8 m, index **138** `(422, 230)` 12×14 m (→ changing rooms + store).

---

## 4. Architecture & technology choices

- **No new dependencies.** three.js + the shared `boxGeo`/`paintMat`/`mergeGeo` primitives, canvas 2D for the
  map, Python stdlib for the pipeline. Justify-any-new-dependency rule (AGENTS.md) → none added.
- **Shared geometry lives in `src/world/`** (the deep-module seam): a new pure module `src/world/pitches.ts`
  computes everything the *lines and goals* need from `data.l` + `sport`/`surface`, with no three.js and no DOM,
  so the game render, the map, and the tests all consume one source of truth. This mirrors
  `field-boundaries.ts`/`plot-boundaries.ts`.
- **The Tallåsen-specific furniture is game sim** (`src/game/sim/tallasen.ts`, plain data, no three.js), because
  the map does not draw benches/goals/scoreboards — only lines (Done-when A5). This mirrors
  `src/game/sim/shooting-range.ts`. It is anchored to the main pitch's oriented rectangle (from
  `src/world/pitches.ts`) and to building indices 136/137/138.
- **Reuse, don't invent:** the club sign / scoreboard / entrance sign reuse the board builders used by Skroten's
  `TILL SALU` and `render/signs.ts`; benches reuse the box-prop pattern; goals/rails are box frames via `boxGeo`.
  The net is a thin double-sided plane with an alpha-tested diamond texture built in code — the chain-link
  fence's material (`src/world/mesh/plot-boundaries.ts`) is the precedent; reuse its approach rather than adding
  a texture asset.
- **Determinism:** any per-item variation (e.g. which spectator bench, net sag) hashes a stable key
  (`hashInts`/`fnv1a` in `src/world/random.ts`), never `rnd()` or data order — matches the streetscape rule
  (ARCHITECTURE.md).
- **Legacy colour maths** stay (`three-legacy.ts`): use `col()` for any colour, as the other props do.
- **Zones (Fallow):** `src/world/pitches.ts` and `src/game/sim/tallasen.ts` are rules zones (no three.js, no
  DOM); `src/game/render/*` is render zone; the map imports world through its aliases. A new `export` must land
  in the same PR as its first import (AGENTS.md), which it does here.

### Data shape decision

Add to `LandArea` (`src/world/data.ts`): `sp?: PitchSport` and `sf?: PitchSurface`, two small new enums
(`PitchSport = { SOCCER, TENNIS, BOULES, BASKETBALL, VOLLEYBALL, OTHER }`, `PitchSurface = { GRASS, CLAY,
SAND, ASPHALT, OTHER }`). Reusing the road `Surface` enum is rejected: it has no clay/sand and conflates road
surfacing with court surfacing. `process.py` writes the integer codes (declared once in `process.py` with a
comment pointing at `data.ts`, exactly as the existing `LAND`/`SURF`/`PoiKind` tables are, `process.py:518`,
`:262`, `:394`). Only pitches carry these fields, so non-pitch land is unchanged → the JSON diff is minimal.

---

## 5. Task breakdown

Each task lists Description, Files, Dependencies, Acceptance, Testing. Build in the order of Section 12. The
whole thing is one PR; "tasks" are review-sized commits, not separate PRs.

---

### Task 1 — Keep `sport` + `surface` on pitches in the pipeline

**Description.** In `tools/process.py`, when emitting a `leisure=pitch` land area, add `sp` (sport) and `sf`
(surface) codes from the OSM tags. Declare two small code tables near `LEIS` (comment: "codes as
src/world/data.ts PitchSport / PitchSurface; change both together", matching the style at `process.py:258`,
`:355`, `:393`). Map `sport=soccer|football→SOCCER`, `tennis→TENNIS`, `boules|petanque→BOULES`,
`basketball→BASKETBALL`, `volleyball|beachvolleyball→VOLLEYBALL`, else `OTHER`; `surface=grass→GRASS`,
`clay→CLAY`, `sand→SAND`, `asphalt→ASPHALT`, else `OTHER`. Write `sp`/`sf` only on pitch land (`k == 6`), and
only when the tag is present, so the JSON diff stays small. Do **not** change any other land kind.

**Files.** `tools/process.py` (the `elif 'leisure'` branch around `:788–796`; new code tables near `:520`).

**Dependencies.** None (pure Python). Precedes Task 8 (regeneration).

**Acceptance.** Running `process.py` on an Overpass answer containing a `leisure=pitch, sport=soccer,
surface=grass` way yields a land area with `k:6, sp:<SOCCER>, sf:<GRASS>`; a `sport=tennis, surface=clay` pitch
yields `sp:<TENNIS>, sf:<CLAY>`; a pitch with no `sport`/`surface` yields neither key. No change to the emitted
shape of non-pitch land. The script's self-asserts (`:203`, `:335–340`) still pass.

**Testing.** Extend `tests/unit/tools/process.test.ts`: add pitch ways (soccer/grass, tennis/clay,
boules/sand, and one bare pitch) using the `way`/`ring` helpers; assert `sp`/`sf` codes and their absence.
Import the new `PitchSport`/`PitchSurface` from `#world/data` (added in Task 2 — land Task 2 first or in the
same commit). `pnpm test` green.

---

### Task 2 — World data model: `PitchSport`, `PitchSurface`, `LandArea.sp/sf`, and `src/world/pitches.ts`

**Description.**
(a) In `src/world/data.ts`: add `PitchSport` and `PitchSurface` consts/types (mirroring `LandUse` at `:251`),
and `sp?: PitchSport; sf?: PitchSurface;` on `LandArea` (`:119`), with doc comments.
(b) Add a new pure module `src/world/pitches.ts` exporting `pitches(data: Pick<WorldData, 'l'>): Pitch[]`, where
each `Pitch` carries: the source land index, `sport`, `surface`, the **oriented rectangle** (centre, unit
along-axis and across-axis vectors, length and width — computed from the 4-corner outline by taking the longest
edge as the long axis, as `tools/process.py gable()` at `:189–200` does for roofs), and, for football, the
**marking set**: touchlines + goal lines (the rectangle inset a margin), halfway line, centre circle + spot,
the two penalty areas and goal areas and penalty spots/arcs scaled to the pitch (FIFA-ish proportions clamped to
fit small pitches), the two **goal anchors** `{x, z, h}` at the goal-line centres (facing in), and the four
**corner-flag anchors**. For tennis: court lines (singles/doubles, service boxes, net line) and the net/fence
anchor. For boules: the court border rectangle. Everything in world metres, flat arrays like the rest of
`world/`. Pure, deterministic, no three.js.

**Files.** `src/world/data.ts`; new `src/world/pitches.ts`.

**Dependencies.** Task 1 defines the data; this defines the types it writes against. Land the `data.ts` enum in
the same commit as (or just before) Task 1's test import.

**Acceptance.** `pitches(D)` on the real `data/vrigstad.json` returns the 7 pitches with correct `sport`
derived from `sp`; the three grass soccer pitches (main, small, second) yield marking sets whose touchlines lie
inside their outlines (within a small margin) and whose goals sit centred on the short edges facing in; tennis
yields court lines inside its outline; boules yields a border inside its outline. Lengths/widths match the
oriented rectangle, not the axis-aligned bbox (so rotated pitches are handled).

**Testing.** New `tests/unit/world/pitches.test.ts`: a hand-made `WorldData` with a rotated rectangular soccer
pitch, a tennis pitch and a boules pitch (and a bare pitch → classified `OTHER`, no markings); assert the
oriented rectangle, that every marking point is inside the outline (`pointInPolygon` from `world/polygon`), goal
anchors on the goal-line centres, 4 corner flags, and determinism (same output twice). `pnpm test` green,
`pnpm run check` clean.

---

### Task 3 — Game render: pitch lines, goals + nets, corner flags, court nets/fence

**Description.** New `src/game/render/pitches.ts` (render zone). From `pitches(data)`:
- **Football:** draw the white lines as thin flat ribbons laid just above the terrain (follow `groundAt`, like
  the road ribbons / range markings), one merged mesh; draw each **goal** as a box frame (posts + crossbar) with
  a **net** (thin double-sided alpha-tested plane, built in code — reuse the chain-link material approach from
  `src/world/mesh/plot-boundaries.ts`, no asset); draw **corner flags** (thin pole + small flag). Scale posts/
  net to each pitch (full vs small pitch).
- **Tennis:** court lines (over the clay painted in Task 4), a **net** across the middle and a surrounding
  **fence** (reuse the chain-link material/box posts).
- **Boules:** a low timber **border** box frame around the court (sand painted in Task 4).
Lines lift a few cm off the ground to avoid z-fighting, as other decals do. Draw into the scene once at build
(not per frame). Expose the goal/flag/rail collision outlines to Task 6 (or let Task 6's sim module own them and
render consume them — see Files).

**Files.** New `src/game/render/pitches.ts`; wired in `src/game/main.ts` near the other world meshes (around the
ground-texture/world-meshes section, `main.ts:520`, `:603`).

**Dependencies.** Task 2 (geometry). Task 4 (so courts aren't green under the lines) can land together.

**Acceptance (A1, A4 game side).** In the game at `?mode=tallasen`, the main, small and second pitches show
white touchlines, centre circle, penalty areas and a goal at each end with a visible net and corner flags, all
within the mapped outlines. The tennis court shows court lines, a net and a fence; the boules court shows a sand
border. Nothing green-on-green remains where a court should be.

**Testing.** Vitest can't render; cover geometry in Task 2. Add a `?mode=tallasen` step to the e2e smoke
(`tests/e2e/smoke.spec.js`) that loads the page and asserts no console errors and that the world/test-hook
reports pitches built (add a small `pitches` count to the test hook, Task 10). Manual: screenshots in the PR
(committed to `pr-assets`, AGENTS.md). Flag as needs-playtest.

---

### Task 4 — Ground texture: clay and sand courts (game)

**Description.** In `src/game/render/ground-texture.ts`, after the land fill (`:88–125`), paint each pitch's
surface: `CLAY` as a terracotta fill, `SAND` as a pale sand fill, clipped to the pitch outline, so tennis/boules
no longer read as grass. Football (`GRASS`) keeps the grass fill (index 6) but the Task 3 lines go on top. Use
`pitches(data)` for the outlines and surfaces; add two palette colours beside `land[]` (`:89`). The minimap
reads the same canvas, so it updates for free.

**Files.** `src/game/render/ground-texture.ts`.

**Dependencies.** Task 2.

**Acceptance (A4).** The tennis court is clay-coloured and the boules court sand-coloured in the game and on the
minimap; grass pitches unchanged under their lines.

**Testing.** Covered by the smoke step + screenshots (Task 3). No unit test (canvas paint).

---

### Task 5 — Game render: the clubhouse look and the changing rooms / store

**Description.** In a new `src/game/render/tallasen.ts` (or extend `render/pitches.ts`), give building **136**
(the clubhouse assumption) a recognisable look that differs from nearby houses: a **club sign** on the wall
facing the main pitch (reuse the Skroten board / `render/signs.ts` board builder — a generic Swedish word per
style-and-tone.md, e.g. "Klubbstuga" or "Vrigstad IF", **as drawn lettering, not data**), a small **veranda**
(a roofed porch box along that wall) and a **kiosk hatch** (a shuttered opening). Give buildings **137** and
**138** simpler marks that read as **changing rooms** and a **store** (e.g. a row of narrow doors / a roller
door — reuse `src/world/building-families.ts` + `outbuilding-doors.ts` door styles). Additive on top of the
normal shell; do not move the buildings.

**Files.** New `src/game/render/tallasen.ts`; wired in `main.ts` with the other building-detail meshes. Building
indices are constants in `src/game/sim/tallasen.ts` (Task 6), guarded so they only apply when the building at
that index has roughly the expected size/position (so an OSM refresh that renumbers buildings degrades
gracefully — log a warning, skip, rather than decorate the wrong house).

**Dependencies.** Task 6 (building-index constants + guards). Reuses signs/doors builders.

**Acceptance (A2).** From the main pitch, the clubhouse (136) is clearly a clubhouse — sign + veranda + hatch —
and looks different from the ordinary houses around it. 137/138 read as changing rooms and a store.

**Testing.** Smoke + screenshots. A unit test in `tests/unit/game/tallasen.test.ts` asserts the building-index
guard picks 136/137/138 on the real data (size/position match) and skips when a fixture renumbers them.

---

### Task 6 — Tallåsen furniture layout + base-game collision (sim)

**Description.** New pure `src/game/sim/tallasen.ts` (plain data, no three.js — rules zone, mirrors
`sim/shooting-range.ts`). Anchored to the **main pitch's** oriented rectangle (from `world/pitches.ts`) it lays
out, in world metres:
- a **low rail** around the main pitch (a ring a couple of metres outside the touchlines, with a gap at the
  entrance),
- **team benches** (two, dugout-style, along one touchline),
- a few **spectator benches** (behind the rail on the main side),
- a **scoreboard** (a tall board at one end),
- an **entrance sign** (by the gap in the rail, where the gateway stands).
It exposes: the building-index constants (136/137/138) with size/position guards; the `go tallasen` spot (by the
main pitch entrance, facing in); a `tallasenSite()` gateway-site helper (Section/Task 9); and **collision
outlines** `tallasenSolids(): number[][]` for the goals (posts), benches, scoreboard, entrance sign and the rail
(the rail as a set of thin wall segments with the entrance gap). `render/pitches.ts` and `render/tallasen.ts`
consume these layouts so geometry and collision come from one place.

**Decision — the rail is a solid, not a drive-through boundary.** The `BoundaryIndex`/`boundaryKeep` path
(`cars.ts:903`, `:967`) is for hedges/fences that are *meant* to be ploughed through as shortcuts. A pitch rail
should stop a car like the range's bench does, so model it (and the goals/benches/scoreboard/sign) as
**`addSolid`** outlines — a crash + stop in the base game (`cars.ts:895–902`), which is "the way similar props
do". Document this decision in the module header.

**Wiring.** In `src/game/main.ts`, beside `rangeSolids()`/yard/petrol solids (`main.ts:560–561`, `:1494`):
`for (const p of tallasenSolids()) buildings.addSolid(p);`.

**Files.** New `src/game/sim/tallasen.ts`; `src/game/main.ts` (one `addSolid` loop + the `go tallasen` spot at
`:1140–1150`).

**Dependencies.** Task 2 (main pitch rectangle). Task 3/5 consume it for meshes.

**Acceptance (A3, A6 base game).** The main pitch has a rail (with an entrance gap), two team benches, spectator
benches, a scoreboard and an entrance sign, placed sensibly around the mapped outline. Driving a car into a goal,
bench, scoreboard, sign or the rail crashes and stops it, exactly as the range bench does; a car can still drive
freely onto the grass and through the entrance gap.

**Testing.** `tests/unit/game/tallasen.test.ts`: the layout is deterministic; every solid outline is a valid
polygon; the rail has a gap at the entrance; the benches/scoreboard/sign lie outside the touchlines; the goals
lie on the goal lines. `pnpm run check` clean (zones respected).

---

### Task 6b — Rapier knockability for the goals, benches, rail (lab)

**Description.** In `src/game/rapier-lab.ts`, register the Tallåsen goals, benches, scoreboard, entrance sign
and rail panels as physics props so a car in the Rapier lab (`?lab=rapier`) knocks them about, the way street
furniture (`PROP_MASS_KG`, `:26`) and fence panels (`PANEL_MASS_KG`, `:36`) already are. Add masses (goal ~60 kg
and tips over; a team bench ~80 kg; a spectator bench ~60 kg; a rail panel ~20 kg; scoreboard heavy/anchored or
very heavy; entrance sign ~15 kg) and build `PropSpec`s from the Task-6 layout boxes, with a `knockedOver`
impact sound member from `sim/sounds/impacts.ts`. This is **lab-gated** and must not affect the base game.

**Files.** `src/game/rapier-lab.ts`; possibly a small export from `src/game/sim/tallasen.ts` giving each prop's
box (size + pose + mass).

**Dependencies.** Task 6.

**Acceptance (A6 Rapier).** With `?lab=rapier`, driving into a goal topples it, benches and the entrance sign are
shoved/knocked over, rail panels detach between posts (as fence panels do); base game (lab off) is byte-for-byte
unchanged in behaviour (only the new solids collide).

**Testing.** Unit test the mass/box export (deterministic, correct counts). Optional e2e `?lab=rapier` step
reading the test hook's `rapier` props count. Manual in the preview with `?lab=rapier&mode=tallasen`. Flag as
needs-playtest.

---

### Task 7 — Map: pitch lines and clay/sand courts

**Description.** In `src/map/main.ts` `paint(pal)` (`:218–262`), after the land fill (`:221–225`) and before the
street names, draw each pitch using `pitches(D)` (imported via the map's `#world/` alias): football touchlines/
centre circle/penalty areas as thin white lines scaled to each pitch; fill tennis as clay and boules as sand in
the map palette (add `pal.land`-adjacent clay/sand tokens to both themes at `:54`/`:59`). Keep the existing
"Sports pitch" legend entry (`:361`); optionally note football vs tennis/boules if it reads well. Respect the
`// @ts-nocheck` style of the file.

**Files.** `src/map/main.ts`.

**Dependencies.** Task 2.

**Acceptance (A5).** On the map (`/play/map.html`), the three football pitches show their white lines, and the
tennis/boules courts are clay/sand, not grass — matching the game.

**Testing.** e2e: the map smoke (`tests/e2e/wiki.spec.js`/map step, if present, else add a minimal map load
step) loads without error. Screenshot in PR. No unit test (canvas).

---

### Task 8 — Regenerate `data/vrigstad.json` byte-exactly (Ubuntu/Docker)

**Description.** Because Task 1 changes `process.py` so the committed `data/vrigstad.json` changes, regenerate it
on Ubuntu x86-64 so the bytes match CI (AGENTS.md:37). **Do not** run a plain macOS `pnpm run data` — on macOS
the last bit of `math.cos` differs and lines split differently, and CI's data check would fail. Run the
documented command from the repo root:

```sh
docker run --rm --platform linux/amd64 -v "$PWD":/w -w /w ubuntu:24.04 \
  sh -c "apt-get update -qq && apt-get install -y -qq python3 && python3 tools/process.py data/raw data/vrigstad.json"
```

Then `pnpm run build` (the data is built into the pages). Commit the regenerated JSON in the same PR as Task 1.

**Files.** `data/vrigstad.json` (generated — note it is `linguist-generated`/`linguist-vendored` per
`.gitattributes`; the review folds it away).

**Dependencies.** Task 1 (the only pipeline change). Must run on whatever machine has Docker + the `linux/amd64`
platform; if the author's machine can't, say so in the PR and ask a maintainer to regenerate (do not commit a
Mac-generated file).

**Acceptance.** The CI "data is up to date" check passes (the committed JSON equals the Ubuntu-generated one);
the diff touches only pitch land areas (added `sp`/`sf`) and nothing else; `git diff --stat` shows
`data/vrigstad.json` with a small, pitch-only change.

**Testing.** CI's data-freshness check is the test. Locally, confirm `data:report` still runs; confirm
`pitches(D)` (Task 2) now sees `sp`/`sf` on the real data.

---

### Task 9 — `tallasen` showcase macro + gateway (feat requirement)

**Description.**
(a) `src/game/built-in-macros.ts`: add `{ name: 'tallasen', lines: 'go tallasen', help: 'by the main pitch at
Tallåsen, Vrigstad IF's football ground', showcase: true }`. (If a particular light reads best, prepend
`time …`, as `macken`/`night` do.) `go tallasen` is the spot registered in Task 6.
(b) `src/game/sim/gateways.ts`: add `GatewayId.TALLASEN = 'tallasen'`, a `GATEWAYS` entry whose `lines` is
`'macro tallasen'` (as `hagabanan` does, `:83`), with `enter`/`leave`/`saysIn`/`saysOut`/`saysEnded` lines, and
a `tallasenSite()` helper placing the ring at the entrance gap in the rail (from Task 6), facing in. No `lab`
(this is a plain feat).
(c) `src/game/main.ts:1189`: add `tallasenSite()` to `gatewaySites`.

**Files.** `src/game/built-in-macros.ts`, `src/game/sim/gateways.ts`, `src/game/main.ts`.

**Dependencies.** Task 6 (the `go tallasen` spot and the entrance location).

**Acceptance (A7).** `?mode=tallasen` drops the player by the main pitch looking at it. A gateway ring sits at
the entrance; pressing E there switches into the `tallasen` mode (which, being just a placement, mainly confirms
the showcase). `macro list` shows `tallasen`. The gateway's name/lines follow the existing shape.

**Testing.** e2e smoke step `?mode=tallasen` (shared with Task 3). Unit: `gatewayById('tallasen')` resolves and
`tallasenSite()` returns a point near the main pitch entrance. Add `tallasen` to any test that enumerates modes
if one exists.

---

### Task 10 — Test hook + docs

**Description.** Add a small `pitches` section to the test hook (`src/game/test-hook.ts`) — e.g.
`{ count, built }` — so the smoke test can assert the pitches were built (mirrors the `rapier`/`gallery`/
`rings` entries at `:377–388`). Update any coverage report comment if touched. No wiki change is required (the
wiki shows the game's world; a short note is optional), but if the clubhouse/pitches warrant a lore line, keep
it to drawn content, never page code.

**Files.** `src/game/test-hook.ts` (+ its type); optionally a line in `docs/lore/` if desired.

**Dependencies.** Tasks 3/6.

**Acceptance.** The smoke test can read a stable pitch count/flag. `pnpm run check` + `pnpm test` green.

**Testing.** The hook is exercised by the e2e step.

---

## 6. Dependencies between tasks (summary)

```
Task 1 (pipeline) ──┬─► Task 8 (regenerate data, Ubuntu/Docker)
                    └─► Task 2 (data.ts enums are what Task 1 writes)
Task 2 (pitches.ts) ──► Task 3 (game lines/goals), Task 4 (court paint),
                        Task 6 (furniture uses main-pitch rect), Task 7 (map)
Task 6 (sim layout) ──► Task 5 (clubhouse guards), Task 6b (Rapier), Task 9 (gateway/macro)
Tasks 3/6 ───────────► Task 10 (test hook)
```

---

## 7–11 condensed

### 7. Files created / changed

- **New:** `src/world/pitches.ts`, `src/game/render/pitches.ts`, `src/game/render/tallasen.ts`,
  `src/game/sim/tallasen.ts`, `tests/unit/world/pitches.test.ts`, `tests/unit/game/tallasen.test.ts`.
- **Changed:** `tools/process.py`, `data/vrigstad.json` (generated), `src/world/data.ts`,
  `src/game/render/ground-texture.ts`, `src/game/built-in-macros.ts`, `src/game/sim/gateways.ts`,
  `src/game/test-hook.ts`, `src/game/main.ts` (small, in its own section), `src/map/main.ts`,
  `tests/unit/tools/process.test.ts`, `tests/e2e/smoke.spec.js`.

### 8. (folded into Section 5 tasks)

### 9. Reused existing code (no new abstractions until a 2nd use)

`boxGeo`/`boxPart`/`mergeGeo`/`paintMat`/`col` (`render/models.ts`, `three-legacy.ts`); the board/sign builders
(`render/signs.ts`, Skroten `saleSign`); the chain-link net/fence material (`world/mesh/plot-boundaries.ts`);
door styles (`building-families.ts`, `outbuilding-doors.ts`); `addSolid` collision (`world/buildings.ts`); the
shooting-range place pattern (`sim/shooting-range.ts` + `render/shooting-range.ts`); `pointInPolygon`/
`polygonBounds` (`world/polygon.ts`); `hashInts`/`fnv1a` (`world/random.ts`); `go`-spot and gateway wiring.

### 10. (data-regen is Task 8 — the key risk/caveat, flagged there and in Section 11)

### 11. Assumptions needing playtest confirmation (the issue says "to check first")

Record these in the PR's "Not done / to confirm" and in the module header comments; all need a playtest because
we cannot verify on-site/photos:

- **A-clubhouse:** building **136** `(436,229)` (largest, nearest the main pitch) is the clubhouse; **137**
  `(438,215)` and **138** `(422,230)` are changing rooms + store. If wrong, swap the indices (constants in
  `sim/tallasen.ts`).
- **A-orientation:** goals go on the **short** edges of each football pitch's oriented rectangle; the main side
  (rail/benches/scoreboard/entrance) is the touchline nearest the clubhouse. Confirm the entrance/main side reads
  right.
- **A-sports mapping:** the two pitches outside Tallåsen (`(-271,-62)`, `(-578,-897)`) are basketball/volleyball
  and must **not** get football markings; only `sport=soccer|football` pitches do. The 4th OSM `soccer` value may
  be a `sports_centre`, not one of these three pitches — confirm exactly three football pitches get goals.
- **A-naming:** the club sign uses a generic Swedish word ("Klubbstuga"/"Vrigstad IF") drawn, not stored, per
  style-and-tone.md. Confirm wording.
- **A-dimensions:** real pitch/clubhouse dimensions are inferred from the mapped outlines (the issue's metres are
  approximate and axis-aligned); markings are clamped to fit. Confirm nothing overflows the small pitch.

### Risks

- **R1 (high) — data regeneration bytes.** A Mac-generated `data/vrigstad.json` will fail CI's data check (the
  `math.cos` last-bit / line-split difference, AGENTS.md:37). **Mitigation:** Task 8's Docker/Ubuntu command;
  if Docker/`linux/amd64` isn't available locally, ask a maintainer to regenerate — never commit a Mac file.
- **R2 (med) — building renumbering.** Clubhouse/changing/store are pinned by index (136/137/138); an OSM
  refresh could renumber. **Mitigation:** Task 6 guards by size/position and skips+warns on mismatch.
- **R3 (med) — rotated pitches.** Axis-aligned bbox ≠ pitch; markings must use the oriented rectangle
  (Task 2 copies `gable()`'s longest-edge approach). Covered by Task 2 tests.
- **R4 (low) — z-fighting of flat lines.** Lift lines a few cm and follow `groundAt`, as other decals do.
- **R5 (low) — scope creep.** Out of scope (issue): car football (#958), Apberget (#42), the song (#41),
  matches with players/crowd. Keep them out; file follow-ups if the playtest wants more.
- **R6 (low) — `main.ts` conflicts.** Several features touch `main.ts`; keep the additions in one small section
  (AGENTS.md "Several agents at once").

### 12. Suggested order & checkpoints

1. **Task 2** (data.ts enums + `src/world/pitches.ts`) with its unit test → checkpoint `pitches-model`.
2. **Task 1** (pipeline) + extend `process.test.ts` → **Task 8** (Docker regenerate `data/vrigstad.json`) →
   `pnpm run build` → checkpoint `pitch-data`. (CI data check must pass.)
3. **Task 3 + Task 4** (game lines/goals/nets/flags + court paint) → checkpoint `pitch-render`.
4. **Task 6 + Task 6b** (furniture layout + `addSolid` + Rapier) → checkpoint `tallasen-props`.
5. **Task 5** (clubhouse/changing/store look) → checkpoint `clubhouse`.
6. **Task 7** (map) → checkpoint `map-pitches`.
7. **Task 9** (macro + gateway) + **Task 10** (test hook + smoke step) → checkpoint `showcase`.
8. `pnpm run check`, `pnpm test`, build + `pnpm run test:e2e` (your specs), screenshots to `pr-assets`, open the
   PR (`Closes #2530`, `?mode=tallasen` in Preview params + "How to playtest", the assumptions under "Not done").

Each checkpoint is a git commit + annotated tag (pipeline step 9) so work can be rolled back.
