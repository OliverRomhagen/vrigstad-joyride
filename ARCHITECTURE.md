# Architecture

How Vrigstad Joyride is put together: where it is today, where it's going, and why. Conventions for day-to-day work are in [AGENTS.md](AGENTS.md). The migration is tracked in [#61](https://github.com/OliverRomhagen/vrigstad-joyride/issues/61).

## Today

```
tools/fetch.sh ──► data/raw/ (osm.json, tile.png)
                       │
tools/process.py ──────┴──► data/vrigstad.json
                                   │
Vite (tools/build.mjs) ── imports it ──► play/index.html  (from src/index.html + src/game/main.ts)
                                      └─► play/map.html    (from src/map.html + src/map/main.ts)
```

- Each page is one HTML file (CSS and DOM) and one script. The game's, `src/game/main.ts`, creates the modules in `src/game/` and connects them (#177); the map's, `src/map/main.ts`, is still one big script, moved as-is with `// @ts-nocheck`. Each page builds to a single HTML file, with its fonts and models beside it (#44).
- three.js is imported from npm (`three`, `three/addons/...`) and bundled into each page (#47). Both pages keep the colour and light maths of r128, which the look was tuned with: `ColorManagement` is off and light intensities are scaled by π (`LEGACY_LIGHT`), both in `src/world/three-legacy.ts`, which both pages import. Moving to managed colour and retuning is #150.
- ISO 800 grain (`src/game/presentation/`) is a monochrome DOM layer over the whole game, HUD and menus included, on by default at a strength meant to be barely noticed (#2172). The pause menu's Graphics settings switch it off (`grain`, or `?grain=off` for one visit) and set its amount (`grain-amount`, 20 to 100% of the strength it had in the lab); both change it while you play, through `FilmGrain`'s `amount`, and with it off no layer exists. One seeded 256 px texture jumps between precomputed offsets: 12 times a second while the camera moves, 4 while it is still (`main.ts` passes a moving flag from `cameraMoved()` after the camera rig places the camera, with a small tolerance because the chase camera eases in). The effect has no three.js dependency or loop of its own. Reduced motion keeps it static.
- Generated normal maps (#1038) are made in code at start, never drawn by hand: `src/game/render/normal-tile.ts` turns a spec (pattern, size in texels, relief, seed) into a tileable height field on its own seeded stream and then a repeating, mipmapped normal map, so the mipmaps fade the detail with distance. The first is the ground's fine relief (#1039), the `textures` lab experiment: `?lab=textures` puts it on the terrain material, repeated every 6 m through the texture's own `repeat`, since the terrain's UVs span the world. Under the toon ramp, flat ground sits mid-band, where a few degrees of tilt change nothing, or at a band's edge, where the relief flips between bands in patches. So the relief's material (its name in `ground-materials.ts`) gets a finish of its own in `toon-style.ts`: a ramp with no edges, through the paint's levels. The SURFACES table (#1040) is to name a spec per surface.
- The game's shared state is plain data in `src/game/state.ts` (#294): `GameState` (`started`, `inCar`, `pcar`, ...) for the game itself and `ViewState` for the camera, one object each, made in `main.ts`, which hands the modules the fields they need through their `*Deps`. What a module owns stays in that module (`cars` in the fleet, `stars` in the police); the loop's own counters are in `src/game/loop.ts`. The game runs one `requestAnimationFrame` loop there that steps input, simulation, rendering and HUD updates in turn; separating the simulation from the rendering is #49.
- `src/world/` (#48) holds the world's data and queries, with no three.js outside `mesh/` and `three-legacy.ts`: the data's types and class codes, the height lookup, the seeded random stream, building shapes and tree spots, which both pages use, and the roads, water and building footprints with their spatial queries (`nearestRoad`, `groundAt`, `inWater`, `collide`), which only the game uses so far. `src/world/mesh/` builds the terrain, the building shells, the game's road ribbons, the streetscape and the bridges (below) from them. Each page keeps its own look: its ground texture, colours, house details and tree models.
- Time of day (#99) is already split along the target lines: `src/world/sun.ts` gives the sun's direction over Vrigstad, `src/game/day-cycle.ts` is a plain-data clock that keeps Swedish time, on the real date and through the night, with the moon (#1677), and the light levels it gives; the page sets it from the computer's clock, so sim code and tests get a fixed time, and `src/game/render/daylight.ts` applies those to the lights, sky dome and fog.
- Car lights (#304) follow the same split. The sim keeps a brake signal on each car (`Car.brk`, written by `drive()` and the traffic); `src/game/car-lamps.ts` is pure: `lightLevel(clock, mode)` says how dark it is (0 by day, nearly 1 in the night; street lighting is to read the same value) and `lampState(car, dark, …)` what each lamp group shows. Render turns that into lamps: `VehicleVisuals` swaps each model's lamp meshes (named per model in `vehicle-registry.ts`, checked against the GLBs) to shared lit materials, `CarMeshes` lights the procedural body's lamps through a thin shared mesh made only when a car first needs it, and `CarGlow` draws a glow at every lit lamp in the dark as one `THREE.Points`. Lit lamps skip tone mapping, which would bleach a bright red to pink. The houses' windows light the same way: `src/game/render/lit-windows.ts` puts a warm pane over the glass of about a third of the windows, chosen from a hash of where each house stands (no `rnd()`), as one mesh that fades in with `dark` and is hidden by day; `addBuildings` adds the panes as it lays out each house's windows. Which windows are lit does not change through the night. Not yet: beams on the road and a real light from your own headlamps, which cost every pixel all day for a few seconds of dark until there is a real night.
- The sky is one dome (`src/game/render/sky.ts`): the blue gradient, the sun's glow and procedural fair-weather clouds in a single shader, so the clouds add no draw call. Each pixel meets a gently curved cloud layer about 1.8 km up and reads a deterministic, periodic noise field there (`src/world/clouds.ts`), so the clouds stay put in the world, drift with the wind by time rather than frames, and pass with parallax. The same field in TypeScript says once a frame whether the sun is behind a cloud, and the sun's intensity eases down while it is. The clouds take their colours from the dome's sun, horizon and zenith colours and their light from the shared sun direction, so whatever drives the daylight drives them too.

### Streetscape (#187)

Sidewalks, curbs, verges, junction corners, lowered curbs, crossings, parking and street trees, from OSM where OSM says and from documented rules where it doesn't.

```
data/vrigstad.json ──► streetscape-rules.ts ──► StreetSides per road (sidewalk, curb, verge, parking per side + evidence)
   (+ streetscape-overrides.ts)                      │
                                   streetscape.ts ◄──┘  layout: strips, corners, openings, triangles, lots, tree spots
                                     │        │
              mesh/sidewalk-mesh.ts ─┤        ├─ StreetscapeIndex.surfaceAt: the walkable height (the game's groundAt)
              mesh/parking-mesh.ts  ─┘        └─ the map paints the same layout's outlines
```

- `polyline.ts` is the sampling both `RoadRibbons` and the streetscape use, so a curb starts on its ribbon's edge vertex, bit for bit.
- `streetscape-rules.ts`, `streetscape.ts` and `polyline.ts` are pure (no three.js); the mesh builders batch one surface and one markings mesh per chunk of the world (`WORLD_CHUNK_M` in `chunks.ts`, 250 m).
- Every feature carries its **evidence**: `mapped` (an OSM tag or object says it exists and where), `derived` (OSM says it exists; defaults fill the geometry), `inferred` (a rule guessed it: a street in the centre or a residential area). The evidence is computed at runtime, never stored in the JSON, so retuning the rules needs no data rebuild. `?debug=streetscape` tints by it, and `pnpm run data:report` sums it.
- A missing OSM tag means unknown, never "no". Explicit tags beat inference; overrides (by OSM way id, empty by default) beat both, but fixing OSM is the better fix.
- Choices hash the OSM way id (`fnv1a` in `random.ts`), never data order or the game's `rnd()`.

### Points of interest and signs (#798)

- `tools/process.py` collects the mapped businesses, services and destinations (shops, the amenities, tourism, healthcare, craft and office tags, railway stations; `fetch.sh` has the selectors) into `WorldData.poi`: nodes and ways, with OSM id, a kind (`PoiKind`), the OSM subtype, name, brand, operator and a few tags. Street furniture and parking keep their own data and are not repeated.
- **Matching to buildings** is deterministic and kept in the data (`b` is the building's index in `WorldData.b`, `m` how it was found): the same OSM way first, then the smallest footprint a node is inside, then, within `POI_NEAR_M`, the one building a node is clearly nearest to (`POI_NEAR_GAP_M` closer than the next one, never a shed). Anything else stays unmatched, and so does a way that is not a building (a market square). Several POIs may share a building; the same name and kind within `POI_DUPLICATE_M` is one business mapped twice, and the building-tied element is kept.
- `src/world/signage.ts` (pure) turns the surely matched POIs into signs: the wall that faces the nearest street best (longest first), a board over the ground floor's windows, shared side by side where several businesses share a facade, in generic Swedish words per kind (`Bensin`, `Livs`, `Apotek`): never the name or brand, which stay data (`docs/plans/style-and-tone.md`). `src/game/render/signs.ts` draws them as one mesh. Nothing yet reads the POIs for the map, labels or archetypes.
- `src/world/building-families.ts` (pure) sorts the buildings into houses, outbuildings, barns and industrial buildings by size, neighbours and land use, since OSM says `building=yes` for nearly all of them (#1341): the first steps of #225's classification, which replaces it when it lands. A house gets a front door (`building-doors.ts`); the others get doors of their own that open from the ground (`outbuilding-doors.ts`): a garage door, a shed door, a barn's double doors, or loading doors with a door for people beside them, on the wall that faces the road or the yard, drawn by `src/game/render/outbuilding-door-mesh.ts` into the houses' shell mesh. The wheelie bins and the shop signs keep clear of both kinds.

### Street furniture (#144)

- `src/world/furniture/` decides where street lamps, benches and waste bins stand; `src/world/mesh/street-furniture.ts` models and draws them. Placement knows each kind's footprint (`definitions.ts`), never its model; the models know nothing about OSM.
- **Source priority:** OSM objects (`fu` in the JSON) stand where mapped and are never moved; overrides (`overrides.ts`, empty by default) add, remove or move by id; then rules fill in, and their objects are labelled `procedural`. A generated object never duplicates a mapped one of its kind, and a road with two or more mapped lamps gets no generated ones.
- **Context per road** (`context.ts`): the streetscape's profile (`centre`, `residential`, `outskirts`) decides it, so streets aren't classified twice; lit paths (`lit=yes`) are `path`, and Torget's own outline is `torget`. Lamp spacing, benches and bins follow the context: each rule module names its numbers (`lamps.ts`, `seats.ts`, `bins.ts`), on the shared queries and checks in `placer.ts`, and `placement.ts` runs them in order.
- **Checks** keep every generated object out of carriageways, buildings, water, parking lots, crossing openings, other furniture and the game's places (safehouse doors, the kiosk's lucka), and off steep ground.
- **Deterministic:** every choice hashes a stable id (the OSM way id and piece), never the game's `rnd()` or data order, so furniture shifts no other roll. Ids are stable too: an override names one.
- **By the houses (#305):** `houses.ts` ties each house (a 40–400 m² building) to the street it fronts, the side it's on and its driveway when one is mapped; `homes.ts` places what the house has there, after the lamps, benches and bins. Each house gets a mailbox at the property line beside its front, past any sidewalk, and one or two wheelie bins against the wall that faces the street; a street cabinet stands in the verge after every few houses. In the outskirts, a few houses along a road share a mailbox stand. Mapped `man_made=street_cabinet` nodes come first, as `fu` code 4.
- **Drawing:** one `InstancedMesh` per model body and per lamp glass in each 400 m cell, as the trees are, so the main and shadow passes cull whole cells; set once, at `groundAt`. The lamp glass is one shared material, and `lampEmitters()` gives each lamp's light position, both for the night (#99). No collision yet: cars and people pass through furniture. `?debug=furniture` tints by source, and `pnpm run data:report` sums it.

### Plots and driveways (#401)

- `src/world/plots.ts` (pure) gives each house from `houses.ts` its plot and its driveway, and `plot-boundaries.ts` (pure) what stands on the plots' edges; `mesh/plot-boundaries.ts` draws that, and `?debug=plots` outlines the plots and driveways (`mesh/plot-outlines.ts`). OSM has no property boundaries, so all of it is inferred. The plots are laid out between the streetscape's classification and its build: `buildStreetscape` takes the generated driveways' mouths (`driveways`) and lowers the curb there as at a mapped driveway, so the mailboxes, which stand beside driveway openings, stand beside them too. The gardens (#145) read the plots too; parked cars (#344) will.
- **The shape:** a rectangle in the coordinates of the stretch of street the house fronts (along it, and out from it), between the street's sharp bends and carried on straight past them. It grows from the house: forward to the property line (where the mailboxes stand), to the sides by up to 12 m, and back to at most 40 m from its front. Each edge stops at ground nearer another building than its own house, so neighbours meet halfway; at another road, a parking lot or water; and at the edge of the house's residential area.
- **Sheds and garages** (under 70 m² within 8 m of a building twice their size) get no plot, claim no ground and join the plot they stand on; a mapped driveway to one goes to that plot.
- **Driveways:** a mapped one is kept; else one is generated, 3.2 m wide, from the carriageway: to a garage beside the house, beside the house on the side with more room, then the other, or straight to its front, whichever comes first that runs through no building. A house with none clear, such as one behind another, gets no driveway. `mesh/driveways.ts` lays each generated one on the ground (a mapped one is drawn by its road's ribbon, with its own OSM `surface=*`), asphalt or gravel (`drivewaySurface`: asphalt more often in the centre, gravel on farms), from where its street's own strips end (`streetsideBackM`: behind the sidewalk, or at the carriageway's edge where a side has none), so the sidewalk runs on across it.
- **Boundaries:** a clipped hedge, a white or falu red picket fence, a grey or falu red board fence, a low stone wall, or nothing. A plot is fenced in on every edge or on none: 85 % in the centre, 80 % in the suburbs, half on the outskirts. Half the plots take their street's style (whether they are fenced in, and their street edge's kind) and half choose their own, from shares by the streetscape profile (the centre's hedges, picket fences and stone walls, the suburbs' mix, the outskirts' stone walls). The sides and the back each choose on their own, mostly hedges and board fences for shelter. Each plot has its own boundaries on its own side of the line, so a hedge and a fence can stand side by side between two houses. Gaps at a garden gate opposite the house, at every driveway that crosses a boundary (any plot's, mapped or generated, by its width and 0.3 m either side), and where a road or path crosses; a boundary keeps out of a carriageway. It keeps off every building's walls (its house, sheds and garages, neighbours' houses) by its own thickness (a hedge 0.8 m, a fence 0.15 m), leaving out only the stretch near the wall, and a plot leaves out its own boundary where it would run alongside an industrial chain-link fence. Where a mailbox stands at a hedge or a wall, it is half as thick for a metre, cut back from the street side, so the mailbox stands in the notch; a picket or board fence leaves a gap; the plots are laid out after the furniture for that. Where two boundaries of different kinds overlap, one gives way: a plot's sides to its back and front, its back to its front, and between two plots the one with the greater key.
- **Industrial land:** a 2.5 m galvanised chain-link fence (nätstängsel) runs round each industrial land use area, on its edge and on its side: standing back from a road it runs along, inside the area, by the first of 1–8 m that clears it, and left out where a road or an entrance crosses (a gap), along or through a building, within 15 m of the box round Skroten's yard, which has a fence and a gate of its own, and in water.
- **Drawing:** in each 250 m chunk, one vertex-coloured mesh of boxes (a hedge's 2.4 m pieces each with their own height and shade, stone pieces, fence posts) and one of fence panels: a double-sided plane each piece with a texture built in code (`DataTexture`), pickets with pointed tops on two rails and see-through between (`alphaTest`, which the shadows follow too), boards in four shades with dark joins. The chain-link fence has its own material: a diamond mesh repeating along and up the fence, blended rather than alpha-tested, as the mipmaps average its thin wires to a faint alpha that a test would throw away a few metres off: blended, it fades to the grey haze a real fence is from afar. It casts no shadow, which would be a solid block at the shadow map's resolution; its top rail and posts, boxes, cast theirs and carry its line far off. The vertex colour paints both. Everything but the chain-link's mesh casts shadows, and everything takes them. The boundaries and the driveways' paving are built after the first frame, behind the intro, as they cost a good part of the page's start; the plots themselves are laid out before, with the streetscape. The test hook's `plots` reports the counts, metres of each kind, meshes, triangles, build time and `ready`, once they are built.
- **Driving into them:** a car goes through a hedge, fence or wall and is slowed while its body touches one (`BoundaryIndex` finds them, `boundaryKeep` in `src/game/cars.ts`), never pushed out: each second it keeps 0.4 of its speed in a hedge, half in the chain-link, 0.65 and 0.55 through a picket or board fence and 0.2 on a stone wall, far gentler than another car (0.05) or a house (0.02). Coasting through a hedge, a car loses about a quarter of its speed at 90 km/h, 40 % at 50 and two thirds at 30. People, cats and pedestrians walk through them. In the Rapier world (#54) the panels of the picket, board and chain-link fences (15, 30 and 20 kg, the chain-link's with its top rail) are physics props too, which a car knocks off between their posts (`PlotBoundaries.detach` takes a panel out of its chunk's mesh, as the street furniture's are).
- **Limits:** a plot never shrinks below its house's own rectangle, which takes in every corner of the house, bends included, so where a house stands within a couple of metres of a road a corner can reach into it (about 2 % of plots); houses more than 35 m from a street get none (`houses.ts`). Choices hash the house's key, never data order.

### Gardens (#145)

- Each house's plot (#401) with a front door gets a few ornamental shrubs and flower beds: `src/world/gardens.ts` (pure) places them and `src/world/mesh/garden-meshes.ts` draws them, the shrubs with models from `tree-models.ts`, as the town's vegetation below. The hedges are the plots' boundaries, above. OSM maps no gardens here, so all of it is made up; the map page, which lays out no plots, doesn't show them. `?gardens=off` leaves them out, and `?debug=vegetation` tints them red.
- **Styles:** the street's profile gives the centre `minimal` (a bed by the door or nothing) and the outskirts `rural` (big round shrubs, and on a few farms a tractor tyre painted white with flowers in it). A residential street's houses are `traditional` (beds under the windows, a flowering shrub by the stoop, a juniper at the corner) more often near Torget and `suburban` (low spreading shrubs, an island bed on the lawn) more often further out, leaning the same way within 200 m. Five to fifty per cent have no garden, by style. A garden has one colour of flowers.
- **Placement:** an item has a few spots, takes the first free one and is left out when none is. Free means on the house's own plot and clear of its edges (and so the hedges), of the path from the garden gate to the door, driveways, walls, furniture, trees, roads, sidewalks, water, steep ground, the safehouses' doors and the garden's other plants. The front door is `frontDoor`'s (`building-doors.ts`), and shops get no garden. Every choice hashes the house's key.
- **Drawing:** a chunk's shrubs and beds are one vertex-coloured mesh, 100 m chunks, hidden beyond 130 m (70 m on touch screens). One mesh rather than the vegetation renderer's instances: a chunk has every kind of shrub, so the instances were some 750 meshes in the village, against about 130 now. Built after the first frame, as the boundaries are. No collision: cars and people pass through them.

### Town trees and riverside greenery (#250)

- OSM maps no trees, parks or bank cover round Vrigstad, so rules decide: `src/world/vegetation.ts` places, `src/world/mesh/tree-models.ts` models, `src/world/mesh/vegetation-renderer.ts` draws. The forest (`trees.ts`) and the street trees (#187) stay as they were; these keep clear of them, and of the furniture.
- **Contexts:** `town-green` is unzoned open ground within 300 m of Torget, off the square and away from buildings and water: few large trees in ones, twos and threes, with lawns left open by a value noise. `open-grass` plants only the edge band of a grass area. `riverside` walks both banks of every river and stream, and every lake shore, in 12 m stretches: shrub clusters and young trees near the water, mature trees behind, with view gaps, open stretches where a road runs beside the water, and nothing within 12 m of a road over water. The waterline's reeds stay the shore's (#263).
- **Checks** keep trunks out of water, carriageways, junctions, bridges, buildings (further in residential areas, the gardens' zone), steep ground, furniture and other crowns. Trees are accepted before shrubs, landmarks before young trees, then by id.
- **Deterministic:** every roll hashes a cell or bank key, never the game's `rnd()` or data order.
- **Drawing:** three archetypes (broad, dense, light) and a shrub cluster, three silhouettes each, at three levels of detail built on the same lobes. 100 m chunks: near and medium are one `InstancedMesh` per model, far is one merged mesh per chunk; each frame only picks a chunk's level (60 m and 180 m, with 10 m of hysteresis). Only near and medium cast shadows. Crown normals bend towards a dome over the crown, so the cel-shaded bands shade a crown as one mass. No ink on foliage.
- **Quality:** high, medium or low thin young trees and shrubs by their own hash and shorten the levels' reach; landmark trees are never dropped. Touch screens get low until #72's tiers; `?veg=` overrides. The map draws the same rules at their far level, recoloured by its theme.

### Water: lakes, rivers in their channels, shores (#263)

```
data/vrigstad.json ──► water-shapes.ts: WaterBodies (levels, widths, banks) ◄── the uncut Heightfield
                            │ implements TerrainCut
                            ▼
                     Heightfield({ cut }) ── heightAt, groundAt, inWater: everything stands on the cut ground
                            │
     mesh/terrain.ts (refined cells) · mesh/water-surface.ts · shore.ts ──► mesh/shore-props.ts, ground paint
```

- **One method cuts the ground.** `WaterBodies` (pure) is the only thing that changes terrain heights. It implements `TerrainCut`; `Heightfield` asks it once which 25 m cells it touches and stores the cut there on a finer grid (24, 12 or 6 sub-samples a side: streams, rivers and steep or road-side shores, gentle shores), each cell on the coarsest of those grids, halving, that holds the cut within 5 cm. `heightAt` interpolates those samples with the grid's own diagonal, and `TerrainMesh` draws exactly them, the refined cells in 200 m blocks the camera culls, so the mesh and every height query agree. A refined edge shared with a plain cell stays a straight line between its corners, and one shared with another refined cell carries the cut at the points both have, so there are no cracks. Without a cut, `Heightfield` behaves bit for bit as before. The map's exaggeration multiplies the cut ground, so its channels are doubled too.
- **Construction order** (both pages): `base = new Heightfield(D)` → `bodies = new WaterBodies(D, base)` → `heightfield = new Heightfield(D, { exaggeration, cut: bodies })`; everything else is built on `heightfield`, except the bridge decks: `new BridgeIndex(D, base)` (the map passes its exaggerated uncut ground).
- **Rivers and streams** (`ww`) are joined end to start into courses and sampled every 2 m. A course runs downstream: OSM's direction, unless its end lies clearly higher than its start. Its **level** is the highest that stays a recess below the uncut ground (1.0 m for rivers, 0.55 m for streams, easing to a lake's 0.35 m within 40 m of one), climbing at most 1.5 % along the flow (the 25 m grid carries metres of noise along the river; a level that never rose would cut metres deep through every bump), held at a lake's level inside it and falling at most 2 % to meet it. The cross-section: a bed `bed` below the level at the centre line rising to the waterline at the half width, then a bank rising at its slope until it meets the ground, rounded where it does. Width (±12 %) and bank steepness (±30 %) wander along the course from a hash of its key.
- **Lakes** are level planes. A lake's level is 0.35 m below the low tenth of its shore's ground, and no higher than the ground where an outlet leaves it or the level of a river flowing in. The bed falls from the shore to a shelf 1.2 m under the level; past the shore a bank rises at its slope until it meets the ground. Where the shore's ground is lower than the water, it is raised just enough to hold it, fading out by 10 m. The world's edge, where the map cuts a lake, isn't a shore. Islands are rings like the shore. This replaces #263's terrain-conforming surface: the grid's heights vary by metres inside each lake, so a surface following them tilts visibly, while a level plane with a locally cut shore reads as a lake.
- **What the cut leaves alone:** roads (to their edge plus 2.5 m for streets, 1.5 m for paths) and buildings (1.5 m), easing into the bank over the next few metres. A road across a river stays at its height, so until the bridges (#238) exist, a crossing is an embankment the channel runs into, with the water hidden under the road. Nothing beyond 12 m from the water's edge is touched.
- **Water queries:** `levelAt(x, z)` is a lake's level inside its rings or a course's within its half width. The game's `Water.inWater` is true where that level stands above the cut ground, never on a bridge deck (`decks`); a road crossing without a bridge keeps its ground above the water, so it stays dry by the same test. Without the cut ground (the map's streetscape, tools), any road over water counts as a crossing. so what is wet is what you see under water. Streams are water now, at their own width. Wading and slowdowns are unchanged. The map's streetscape reads the same cut ground (its own, divided by the exaggeration), so the two pages agree on what is wet.
- **Surfaces** (`mesh/water-surface.ts`): a plane per lake, cut into squares from 32 m down to 4 m near the shore, and a ribbon per river run that tucks 0.9 m into the banks. Both carry `shore`, the distance from the waterline, and `flowUv`, along and across the flow (x and z on lakes). Each mesh sits at its own centre. **Material** (`mesh/water-material.ts`): a `MeshLambertMaterial` extended with `onBeforeCompile`, so fog, shadows and the scene's lights work as on everything else: three bands from the shore (edge, shallows, deep) whose edges wobble with the ripples, two procedural ripple layers drifting downstream or with a light wind, a tint towards the fog's horizon colour at grazing angles, and small hard glints on the sun's path (the shared `SUN_DIR`). No textures, render targets or extra passes; coarse devices and the map get one ripple layer and no glints. The colours are tokens in `water-palette.ts`, the season swap point (#114). Water meshes carry `userData.keepMaterial` so the cel-shaded style (#206) leaves them alone. `WaterMaterial.toon` would harden the bands to match, but nothing switches it on: the water keeps its soft bands in the cel-shaded look.
- **Shores** (`shore.ts`, pure): every lake ring and river bank is cut into 8 m stretches, typed by the cut bank's steepness and what stands near: stony (steep, or by a road or building), sandy (gentle lake shore, in runs), reedy (gentle, in runs), grassy. Reeds and stones are placed from a hash of the stretch, never `rnd()`, and drawn instanced per 400 m cell (`mesh/shore-props.ts`); the game's ground texture paints bare earth on the banks and sand or gravel along those stretches. Trees and shrubs behind the banks are #250's.
- **Bridges (#238):** this is the one channel #238 asked for, along whole rivers rather than local cuts under each bridge. A bridge road keeps no ground, so the channel runs on under its deck. A road that ends at a bridge keeps its ground square to its end and on under the abutment's seat (2 m for streets, 0.8 m for paths), then eases into the bank, so the bank meets the abutment. The deck follows the uncut `base`, so it spans the channel at the approaches' height.

### Bridges (#238)

- **Found from OSM only:** `tools/process.py` writes `br` (`layer`, `bicycle=designated`) on every highway piece tagged `bridge=*`; `layer` confirms grade separation and is never read as a height. `BridgeIndex` (`src/world/bridges.ts`, pure) joins pieces that share an end node, class and layer into one bridge and picks an archetype: `road-slab` for a road, `path-steel` for a cycle path or a path over 10 m, `path-timber` otherwise. Six bridges on today's data.
- **One deck height:** the base terrain (before anything is cut into it), plus the road lift, plus a crest `rise · 4t(1 − t)` along the bridge, capped at a 5 % grade for roads and 8 % for paths. It is zero at both ends, so the deck meets its approaches exactly. `RoadRibbons` takes it as `heightOf` (sampling bridge roads every metre), `RoadNetwork.groundAt` returns `deckAt` within a deck's footprint, and `BridgeMesh` sweeps its parts relative to it, so the ribbon, the ground and the structure agree.
- **The deck is the ground** within its footprint: there is no layer under a bridge to stand on. Road bridges have walkways a curb above the carriageway (`walkOffsetM` puts pedestrians on them); on footbridges they walk the path's centre line, as on every path. The railings collide: `BridgeIndex.collide` pushes cars, people, cats and ragdolls out from them as walls do, through `BuildingIndex.addBarrier`, so they never become footprints. A car fits between a road bridge's railings but stops at the end of a footbridge.
- **The structure** (`mesh/bridge-mesh.ts`) is boxes swept along the deck, one vertex-coloured body and one railing mesh per bridge, in coordinates local to its middle: slab, walkways and edge beams; steel girders and a deck plate; timber beams and boards. Undersides are darkened. On a road bridge the ribbon is the driving surface in the game, and the deck's top sits under it; the map, with no ribbons, draws the carriageway itself (`top: true`). A footbridge gets no ribbon (`RoadRibbons`' `skip`): its steel plate or timber boards are the walking surface, at `deckAt`'s height, in both pages. The streetscape leaves bridge roads bare: their decks carry their own walkways.
- **Over the channels:** each end rests on an abutment (`groundAt`, the cut ground) from the deck's underside down into the bank; the deck's underside is darkened. Both pages leave bridge roads out of their ground paint, so the channel bed shows under the deck. The water stays at least 0.45 m under every structure on today's data (`bridge-channels-real.test.ts`).
- Dimensions, materials, heights and railings are inferred (OSM maps none of them here); `state().bridges` lists each bridge's archetype, width and evidence.

### The wiki (`wiki/`)

- A SvelteKit app, with its own `package.json`, built after the game into `dist-site/` and copied into `dist/`, so one deploy serves both. Its routes are under `routes/wiki/` (the wiki, at `/wiki/`), with the marketing page at `routes/about/` (`/about`) beside them, under the root layout (fonts and base styles). Its pages are the Markdown files in `docs/lore/` (mdsvex), each checked against its kind by `wiki/src/lib/lore-index.ts` when the index is built. Some of what it shows is the game's own code: a character or an animal in 3D is built by the game's builders (`platPelle()` in `render/skroten.ts`, `catMesh()` in `cats.ts`), the garage draws Skroten from `src/game/skroten-yard.ts` and `render/skroten.ts` with the game's car models, and the map page embeds `map.html?focus=x,z&embed`.
- **Prerendered in full, not only server-rendered.** Every route is written to static HTML at build time (`prerender = true` in the root layout, `adapter-static`), and nothing runs on a server: GitHub Pages serves files. A page's text, links and frame are in its HTML before any script runs, so it reads without JavaScript and search engines see it. The 3D scenes start in the browser, from attachments. The marketing page (`/about`) follows the same rule. So a route that needs a server, or a layout that renders differently in the browser than in the prerender, is a bug: decide what to draw from the route (`page.route.id`), not by comparing `page.url.pathname` with `resolve()`, which gives relative paths (`./garage`) while prerendering, so the two never match there.
- **A scene is a class in a `.ts` file, not code in a component.** `wiki/src/lib/game-look.ts` has the `Stage` every 3D scene stands on (the game's renderer settings and lights, a camera you drag, the size, one loop, and `dispose`); `startPreview` sets one up for an infobox's model, and its component, `NpcPreview.svelte`, only starts it from an attachment. The garage's scene is `GarageScene` (`garage-scene.ts`); its component, `Skroten.svelte`, starts it the same way and hands it the page's state. A scene honours `prefers-reduced-motion` through `Stage.still`: nothing turns or drives by itself then. A scene inside a page's text lets a finger scroll the page past it.
- **Styles live with their component**, in its `<style>`, which Svelte keeps to that component. `wiki/src/lib/wiki.css` holds only what every page shares: the colour and font tokens, the page's ground, headings, prose and tables, and a few classes more than one component uses. Text sizes are in `rem`. A kind of page (`place`, `character`, …) is defined once, in `KINDS` in `lore-index.ts`, with a branch for its infobox in `kinds/Infobox.svelte`.
- Without scripts a page still reads, and a phone shows the sidebar in the page in place of the Menu button; the 3D scenes, the map and the garage need scripts.
- It reads the game's code through aliases (`#game/`, `#world/`, `#data/`, `#fonts/` in `wiki/vite.config.ts` and `wiki/tsconfig.json`), and Fallow's `wiki` zone lets it import the world, the rules, the rendering and the fonts, never the game's page code. The world, rule, rendering and font code can't import the wiki; page code in `src/` has no rule, so it isn't checked there, and doesn't import it either.

This was the right shape for a prototype. It stops scaling once several people add features at the same time, which is happening now.

## Target

```
pipeline (Python, unchanged) ──► data/vrigstad.json (imported, so it's inlined in single-file builds)
                                        │
src/
  world/      shared: heightfield, terrain, roads, buildings, water, trees,
              spatial queries (nearestRoad, inWater, collide)
  game/
    sim/      pure TS game state + rules: player, vehicles, traffic, police,
              wanted level, pedestrians. step(state, input, dt). No three.js, no DOM.
    render/   three.js scene and the game's ground texture; syncs meshes
              from sim state each frame
    input/    keyboard, touch, gamepad ──► intents and commands
    audio/    plays the sounds in sim/sounds/ as Web Audio: a one-shot in reply
              to a sim event, a loop from sim state it reads each frame
    loop.ts   fixed-timestep sim, interpolated render
    store.svelte.ts   HUD state the UI reads
  ui/         Svelte components: HUD, intro, menus, touch controls
  map/        map page: world/ + its own ground texture + orbit camera
              + Svelte legend
tests/
  unit/       Vitest, against world/ and game/sim/
  e2e/        Playwright smoke tests against the built pages
```

### Data flow in the game

```
 Input devices ──► input/ ──► intents, commands
                                   │
                                   ▼
               ┌──────── sim.step(state, input, dt) ────────┐  fixed 60 Hz
               │  state: plain objects     events: caught,  │
               │                           star-added, ...  │
               └──────┬───────────────────────────┬─────────┘
                      │ read only                 │
                      ▼                           ▼
              render/ (three.js)          store ──► ui/ (Svelte HUD)
                                          audio/
```

### Why these boundaries

- **world/ is shared** so the game and the map can't drift apart, and so data-heavy work (mesh building, spatial indexes) is done once and tested once.
- **sim/ has no three.js** so game rules can be unit-tested in Node, run at a fixed timestep (same feel at any framerate), and later run on a server or in a worker for multiplayer (#1).
- **The UI only reads a store** so Svelte's reactivity never touches the hot loop. The game writes HUD values when they change (speed throttled to ~10 Hz), not every frame.
- **Events, not calls, between sim, render, UI and audio.** The sim says "a star was added"; the UI shows a toast, audio plays a siren, render flashes the lights. New features plug in without editing the sim.

### Commands in, events out

The direction the boundaries above add up to: a small, deterministic sim core with two doors. **Commands** go in, **events** come out, and everything else is a client of those two: input, UI, audio, render, the network, dev tools and tests.

```
 keys, touch, gamepad ─┐                                  ┌─► audio, HUD, render
 the console, panels  ─┼─► commands ─► sim.step ─► events ┼─► the Log, achievements, stats
 links, scripts, tests ┤    (hooks: Log,                  └─► the network (#1)
 the network (#1)     ─┘     Record for replays)
```

- **A command is a named thing that can happen**: `enter`, `buy trisslott`, `stars 3`, and `tune set vehicle.volvo.top-speed 45` (#357). Players, dev tools and tests all go through the same registry (`docs/console.md`, which follows a few commands through it, #354), with access (`player` or `dev`) and the source on each call. A command only calls its module's rule. Player actions move there in #366: getting in and out of a car are `enter` and `exit`, and E only picks which to run; the kiosk, the cats and the rest follow.
- **Input still becomes intents** (rule 3): what is held every frame (`throttle`, `steer`, `brake`) stays an intent, and what happens once (pressing E to get into a car) becomes a command. Today a command runs between frames; once the sim steps on a fixed timestep (#49), a command that changes sim state queues an intent for the next step (#361).
- **An event is a named thing that happened**, in the past tense: `caught`, `star-added`, `knocked-over`. One typed bus in sim code delivers them after the step that raised them (after the frame, until #49), so a listener never changes that step. A listener gets its own off switch, like the console's hooks. The bus comes in #367.
- **A feature is a plugin**: its commands, its event listeners, its hooks and its panel, installed and taken out as one. Cats, pets, the trisslott and lab experiments (#323) fit that shape; so would mods, later, without a new design.
- **Content is a registry**: places, cars and shop items are lists that commands read (a `choice` argument). A new place then completes in the console and works with `go`, without wiring of its own.
- **Overlays are panels** in one host, the console's (`docs/console.md`, "Panels and plugins"), so the kiosk and cat menus and a future phone ask one owner for the cursor (#335).

Why: once #49 and #361 land, replays need only the commands in, each stamped with its step, and a deterministic step (the seeded `rnd()` of rule 5). Multiplayer needs them too, but not only them: a room's host settles the commands two players contest, such as two reaching for one car, and the positions of players and cars travel as state ([docs/multiplayer.md](docs/multiplayer.md), #732). Key remapping and accessibility become another mapping. A tutorial waits for a command, and a test runs one. A new reaction to something (a siren, a line, an achievement) is a listener, not an edit to the module where it happens.

This is a direction, not a rewrite: code moves when it is touched for another reason, or in the tickets above.

## Stack

| Concern | Choice | Notes |
|---|---|---|
| Build | Vite, multi-page | #44 |
| Language | TypeScript, strict | #44 |
| 3D | three.js, current, from npm | #47 |
| DOM UI | Svelte 5 | #51; HUD and menus only |
| Unit tests | Vitest | #52 |
| Smoke tests | Playwright | #43 |
| Lint/format | Biome | #46 |
| Wiki | SvelteKit, mdsvex, fully prerendered | `wiki/`; #375 |
| Deploy | GitHub Actions ──► Pages | #45 |
| Media | Cloudflare R2, served by a Worker | `server/media/`: the teaser and its gif, never committed; deployed by hand; #1571 |
| Data pipeline | Python stdlib | unchanged; #60 for later options |

## Decisions

Short records so settled questions stay settled. Add one when you make a choice someone might reasonably question later.

- **Stay on three.js; no game engine.** Phaser is 2D. Babylon.js, PlayCanvas and Godot were considered; see #58 for the trade-offs and when to revisit.
- **Svelte for DOM UI, not for the scene.** Declarative scene graphs (Threlte) don't suit a hot game loop. They might suit the map viewer.
- **Supersedes #23's npm-free approach.** The module split in #23 still applies; the concatenating Python build doesn't. The project chose to grow, and types, tests and a UI layer need a bundler.
- **Still ships as one `index.html`, for now.** `vite-plugin-singlefile` inlines the scripts, styles and images per page, so the game stays a single HTML file. The fonts stay files beside it, so a browser downloads only the weights a page draws with (`vite.config.ts`), and so do the models in `media/`. Switch to normal multi-file output when models and audio make caching worth it (see #44).
- **Modes are state machines.** Player, wanted level, police AI and app flow become explicit typed state machines in `sim/`, hand-rolled first, with XState only if quests need more (#63).
- **World meshes are returned, never added to a scene.** Each `src/world/mesh/` builder is a class that hands back its `Object3D`s and frees what it made in `dispose()`; the page adds them. So the game keeps `scene.add(...)`, and the map can mount the same objects in Threlte (#118). Each page passes its look (materials, colours, details) as options and callbacks.
- **Static world meshes are built per chunk, so what is out of view is culled (#121).** A mesh as wide as the village is drawn whole every frame, in the main pass and the sun's shadow pass, wherever the camera looks: its bounds always cross the view. So the houses (their shells, window skin and board seams) and the streetscape are one mesh per square of `WORLD_CHUNK_M` (`src/world/chunks.ts`), and both find a point's chunk with `chunkKeyAt`. A house is whole in the chunk its footprint's centre falls in, with its mesh in world coordinates; the streetscape is a soup of triangles, so each triangle goes where its own middle falls, and a chunk's mesh stands at that chunk's corner (the road patches at junctions are few, and stay one mesh per road class, at the origin). The grid counts from the world's origin and has no edge, so it doesn't change when the world grows. Chunks add draw calls, most of all when the whole village is in view, which is what set the size. The trees and the street furniture are instanced per 400 m cell, on their own grids; the terrain and the road ribbons are still one mesh each (#665).
- **HUD stays DOM; in-world UI uses canvas textures.** HTML-in-canvas (#56) replaces the canvas textures once browsers support it.
- **Rapier for what gets hit (#54).** Tried behind `?lab=rapier`, kept, and on for every player since #751: cars knock street furniture over in its world, and the shots find what they hit with its ray casts (from #546); crashes (#40), flying furniture and falling people build on it. It runs beside the game's own collisions, which are still hand-rolled and stay in charge of where cars and people can go. See [docs/rapier-trial.md](docs/rapier-trial.md).
- **One command registry, and modules own their commands (#218).** `src/game/commands.ts` is sim code; the console box is page code over it. A command reads typed arguments and calls its module's API; logging, access, recording and multiplayer go in hooks around every run, not in the commands. See [docs/console.md](docs/console.md).
- **Lab experiments are written where their code belongs, off by default (#227, #323).** An experiment's code goes where it would live once it graduates (a module in `src/game/` or `src/game/sim/`, `src/game/render/`, `src/world/`, or a page module), in its own files where possible, so the architecture checks apply from its first commit. In `src/lab/`, the ragdolls (#253) met those checks only when they graduated, and splitting their rules from their drawing then was most of the work. `src/lab/flags.ts` lists the experiments, each with an English name and what it costs; `?lab=<id>,<id>` switches them on, and later the settings menu (#78) and the console (#218) set the same flags. The game reads them once, at page load, so a change there takes a reload until experiments can start and stop while it runs. Gameplay asks the flags, never the URL. The flags are page code, which sim and render code can't import, so each gate is a `lab.on('<id>')` check where page code wires the experiment in, and sim and render code get it as a constant or a callback when they're built. An experiment may change the rules, but only behind its flag. Its code is loaded with a dynamic `import()` behind the check, so with the flag off it doesn't run; while the page is built as one file it still ships in that file, and with multi-file output it becomes its own chunk. It's imported statically only when it must apply before the page draws, such as a font. Graduating deletes its entry and turns each gate into ordinary wiring; dropping one deletes its files too.
- **Multiplayer sends each owner's state and the host's answers, not only commands (#732).** Each player sends where they and the car they drive are; one-off actions (getting in and out, later buying) are commands to the room's host, who settles what two players want at once. Not lockstep: the seeded world is still built the same on every machine, so the parked cars share ids. The design is [docs/multiplayer.md](docs/multiplayer.md).
- **No ECS yet.** Plain arrays per entity kind; revisit with miniplex when entity kinds multiply (#55).

## Coordinates and data

Metres; origin 57.3555° N, 14.4756° E; x east, z south, y up; the world spans x −1100..1500 and z −1100..1250 (`bounds`), so Torget is not its middle.

`data/vrigstad.json`:

| Key | Content |
|---|---|
| `bounds`, `nx`, `nz` | World edges `[x0, z0, x1, z1]` in metres (`[-1100, -1100, 1500, 1250]`) and the elevation samples along x and z (105 × 95, 25 m apart) |
| `elev` | Row-major heights in **decimetres**, `nz` rows of `nx` from the north-west corner |
| `b` | Buildings: `p` flat `[x, z, x, z, ...]` footprint, `h` height (guessed), `k` kind |
| `r` | Roads: `c` class, `n` street name, `p` polyline; optional `i` OSM way id, `j` piece number when clipping split the way, `s` service/footway use, `sf` surface, `w` width, `lt` lit (1 yes, 2 no), `ow` one-way for vehicles (1 in the way's own direction, -1 against it), and per side [left, right] of the way's own direction: `sw` sidewalk state, `sww` width, `ssf` surface, `pk` street parking, `po` its orientation |
| `w` | Water polygons |
| `ww` | Waterways: `k` kind, `p` polyline |
| `l` | Land use: `k` class, `p` polygon |
| `labels` | Named places: `t` text, `x`, `z`, `k` kind |
| `pa` | Parking areas on the ground: `i` OSM id, `p` outline, `h` holes, `sf` surface, `k` kind, `cap` capacity (optional key) |
| `ps` | Parking spaces mapped as polygons: `i`, `p` (optional key) |
| `x` | Crossing nodes: `i`, `x`, `z`, `k` kind, `kb` kerb, `r`/`v` the road and vertex it sits on (optional key) |
| `kb` | Kerb nodes that are not crossings: `i`, `x`, `z`, `kb` (optional key) |
| `t` | Mapped trees, flat `[x, z, ...]`, tree rows sampled every 8 m (optional key) |
| `fu` | Mapped street furniture: `i` OSM id, `k` kind (`FurnitureCode`: street lamp, bench, waste basket, bus stop), `x`, `z`, `d` a bench's `direction` in degrees from north (optional key); bus stops are context only, never drawn |

Class codes are assigned in `tools/process.py`; `src/world/data.ts` types the file and names them (`RoadClass`, `LandUse`, `BuildingKind`, `WaterwayKind`, and the streetscape's `RoadUse`, `SideState`, `Surface`, `StreetParking`, `ParkingOrientation`, `ParkingKind`, `CrossingKind`, `Kerb`, and `FurnitureCode`). Change both together. Raw OSM tags never reach the JSON: everything is reduced to these codes, and 0 always means "not mapped".
