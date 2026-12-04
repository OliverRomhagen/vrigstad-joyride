# The model registry and workbench

A proposal, not decided. It designs the list [#863](https://github.com/OliverRomhagen/vrigstad-joyride/issues/863) asks to settle first: how a model gets a name, a category and a place in one list, which a workbench page shows, and which the inventory ([#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713)) and the wiki can reuse later. It starts from two draft pages that grew on their own: the weapon drafts' preview ([#868](https://github.com/OliverRomhagen/vrigstad-joyride/pull/868)) and the villager drafts' workbench (`docs/plans/npc-drafts/`, not yet in a PR).

## Why now

Models are about to multiply: a cast of villagers, the weapons, props for Skroten, the kiosk and the range. Each so far is looked at in its own way:

- **In the game only,** where it stands: a hay bale, a scrap heap, the kiosk.
- **On a page of its own,** with its own copy of the game's look: the weapon drafts and the villager drafts each convert materials to toon and add ink lines themselves, with their own lights.
- **On the wiki,** through a list of two (`NPC_MODELS` in `wiki/src/lib/npc-models.ts`: Plåt-Pelle and the cat) and a turntable that doesn't draw the toon look or the ink.
- **In the garage,** through the vehicle registry (`VEHICLES` in `src/game/render/vehicle-registry.ts`), the only real registry today.

A contributor who makes a model has no one place to see it beside the others, at the same size, in the game's look. One registry is that place, and makes everyone work the same way.

## The list

One entry per model, plain data plus a function that builds it:

```ts
interface ModelEntry {
  id: string; // kebab-case, unique across the list: 'silage-bale', 'volvo240', 'pistol-2', 'villager-jagare'
  name: string; // what people call it, Swedish where the game does: 'Ensilagebal', 'Jägare'
  category: Category; // where it sits in the menu: one of the fixed set below
  status: ModelStatus; // in the game, or a draft
  build: () => Built | Promise<Built>; // { object, dispose() }: a model at the origin, facing +z, metres, feet at y = 0
  source: string; // the file that builds it, for a contributor to open
  family?: string; // a group within the category: a weapon's gun ('pistol'), a villager's family ('epa-ganget')
  maker?: string; // who in the village makes it, for weapons and props that have one: 'kiosken', 'jaktlaget'
  budget?: number; // the triangles it may use; the page shows its count against this
  hand?: Vec3; // a body's hand, where it holds things (people)
  grip?: Vec3; // where a thing is held (weapons, tools)
  notes?: string; // one line: what it's for, what's unfinished
}
```

- **A hand and a grip** let any weapon go in any hand: the villager drafts' workbench tunes a weapon's place in each hand by eye, which won't last past a dozen bodies.

- **The shape is one we already use twice:** the street furniture's `FURNITURE_MODELS` and the wiki's `NPC_MODELS` are both an id that maps to a function that builds the model. The registry is that shape, with a name and a category added.
- **Fixed sets are maps, not strings** (AGENTS.md, Naming): `Category` and `ModelStatus` are `as const` maps.
- **One convention for every model:** facing +z, feet at y = 0, metres. Today the guns face −z and Plåt-Pelle faces −z; an entry's `build` turns them, so the page never special-cases one.
- **A GLB model** builds through the vehicles' existing template cache (`VehicleVisuals.template`), so it loads once.

### Categories

A fixed, short set to start, grown when a real model needs a new one:

| Category | Has today |
|---|---|
| People | the pedestrians' box person, Plåt-Pelle, the villager drafts |
| Animals | the cats, the jägare's dog (draft) |
| Vehicles | the 7 GLB cars, the procedural cars, the tractor |
| Weapons | the gun drafts (ranged, melee, thrown) |
| Props | street furniture (lamps, benches, bins, mailboxes, silage bales), trees and shrubs |
| Buildings | the kiosk, the containers, the range's pavilion |

A weapon's tiers or a villager's family is the entry's `family`, not a category of its own, so the menu stays two levels deep.

### Where entries live

- **Game models** are listed in `src/game/render/model-registry.ts`, in the render zone, beside the builders: render may import world and sim, so it reaches every builder. Nothing in the game imports the list, so the game's build doesn't change (#863's "the build's output is unchanged").
- **Drafts** list themselves in their own folder, `docs/plans/<draft>/models.ts`, each exporting a `MODELS` array of the same type. A draft that moves into the game moves its entries to the game's list and changes `status`.
- **Builders that are private today** (the kiosk, the scrap heaps, the range's targets, the reeds) are exported one at a time as they're listed, each as a function that needs no scene: the first PR lists only what's already reachable (street furniture, trees, cats, people, vehicles).

## The workbench page

`docs/workbench/index.html`, served on a developer's machine only, with one command: `npm run workbench`. Never built, never deployed, never part of the wiki.

- **The menu** groups the list by category, then family, as the villager drafts' workbench does today, and lists drafts beside finished models with a mark for which is which.
- **One model at a time on a turntable,** or a family in a row, swapped in place.
- **Switches:** side-on, and the silhouette and grey tests (a cast is told apart by shape in solid black, and by light and dark in grey). A model that can hold something, such as a villager holding their maker's weapon, gets that switch from its family.
- **A scale reference:** a 1.8 m figure beside anything that isn't a person, so a bale, a gun and a car are judged at the size the player sees them.
- **Any models side by side:** pick several in the menu (a weapon beside its holder, a draft beside the model in the game, a gun's tiers in a row), all at the same scale.
- **What it is, in the caption:** in the game or a draft, its maker, its source file, and its triangles against its budget, per model in a row.
- **Deep links:** `?model=<id>` opens one, so a PR can link to its model, and the view (turn, tilt, zoom) is written back to the link when you stop dragging. An id the list doesn't have says so, rather than showing something else.
- **Keys:** arrows turn the model, `[` and `]` step through the menu, `R` resets the view.
- **On a phone,** the menu folds into one button that opens it as a sheet, so the model keeps the screen.

### Drawn in the game's look, by the game's code

The two draft pages each copy a cut-down toon pass; the wiki's turntable draws none. The copies differ from the game in ways that matter for judging a model: their own light, no ACES tone mapping, no toon light scaling, and ink that isn't pulled towards the camera, so it flickers into the faces it sits on. Reviews found faces, thin parts and dark cloth looking better there than they will in the game.

One shared turntable in `src/game/render/turntable.ts` draws with the game's own `ToonStyle` and `INK_FLAG` ink, the game's tone mapping and lights (`setUpRenderer` and `gameLights` in `stage.ts`) and the wiki's camera fit (`startPreview` in `wiki/src/lib/game-look.ts`). The workbench, the wiki's character pages and later the inventory all use it. That's the "shared, not copied" #863 asks for.

- **The silhouette test** is `scene.overrideMaterial` set to one black material, with the ink off and the blobs hidden; it works the same in WebGPURenderer.
- **Both renderers:** the page starts through the WebGPU spike's `startOnCanvas` behind a switch, so a model is checked on WebGPU and on WebGL. The ink's pull towards the camera is a WebGL-only patch today; its WebGPU port is [#895](https://github.com/OliverRomhagen/vrigstad-joyride/pull/895).
- **Who frees what:** an entry's `build` returns `{ object, dispose() }`, as ARCHITECTURE.md's convention says, so the page never frees a geometry the game caches and still draws (the box person's body and legs, the blob).

## In steps

Each step its own PR, as a stack:

1. **The list and the turntable:** `ModelEntry`, the categories, the game's first entries (street furniture, trees, cats, the box person, Plåt-Pelle, the vehicles), and `turntable.ts` from the wiki's preview with the game's look. The wiki's `NPC_MODELS` becomes two entries of the list.
2. **The page:** `docs/workbench/`, `npm run workbench`, the menu, the switches and the scale figure.
3. **The drafts move in:** the weapon drafts and the villager drafts list themselves, and their own preview pages are deleted (#863's "the pistol drafts are in it, and their own preview page is gone").
4. **Later:** the private builders exported one by one (kiosk, Skroten, the range), and the inventory reading the list.

## To decide

- **The categories above,** and whether a weapon's ranged, melee and thrown are families or sub-categories.
- **Ids:** one namespace for everything (`villager-jagare`, `pistol-2`), as above, or prefixed by category.
- **Whether the wiki's character pages move to the shared turntable in step 1,** which gives them the toon look and the ink, a visible change for players.

## Not covered

- Changing a model's numbers on the page (#863 leaves it for later).
- Loading a model made in Blender: GLB already works for the cars, and an entry's `build` can load one the same way.
