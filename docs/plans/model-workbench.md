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
| Animals | the cats, the jägare's dog, a few birds from the bird quest ([#329](https://github.com/OliverRomhagen/vrigstad-joyride/issues/329)) and an älg (drafts, as style samples) |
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

`docs/workbench/index.html`, served locally with one command: `npm run workbench`, and deployed with each PR's preview, as the drafts' workbench already is ([#1012](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1012)). Never part of the wiki.

- **Public, from `main`, only what's in the game** (decided 2026-12-04): a workbench linked from the main page lists only models the game already has. Drafts show only in PR previews, so a player finds a new model in the game first, as the wiki's no-spoilers rule asks.
- **Its panels are the game's windows** (decided 2026-12-04): the menu, the switches and the caption are panels you can fold, drag and arrange, built on the frame and layout of the panels plan (`docs/plans/panels.md`, step 2), and the workbench is that frame's first user, before the console's rebuild ([#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386)). So the frame lives where both the game and the workbench import it, and a workbench panel talks to the workbench's own store, not to console commands. A panel folded to its title, such as the menu down to its categories, is the same data a toolbar would show.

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

### Judged where it's seen

Two presets, because the reviews found that the drafts fail where the page doesn't look:

- **The light:** dawn, noon, dusk and night, from the game's own day cycle. In the game's two darkest light bands, near-black cloth reaches the ink's colour and inner shapes vanish.
- **The distance:** the chase camera's view at 8, 12 and 20 m, at a phone's pixel ratio. An eye is 1–2 pixels at those distances, and a 3 cm pole is an ink line.

## Putting models together

### Scenes are data

A scene is a list of placements, not code, so any combination is one more link, never a custom page:

```ts
interface Placement {
  model: string; // a registry id
  at?: Vec3; // metres, from the scene's origin
  turn?: number; // radians about y
  heldBy?: number; // the index of the placement whose hand holds this one, at its `grip`
  pose?: string; // a pose id, for models with limbs
}
type Scene = { name: string; placements: Placement[] };
```

The jägare with the Älgstudsare in his hand, his dog at heel and the Volvo 240 two metres to his left is four placements. The workbench adds what you pick to the scene, saves it in the link (`?scene=`), and keeps a few named scenes as presets: a family, a weapon in every hand, the cast beside a car and a house. Because `hand` and `grip` are on the entries, "held by" works for any weapon in any body, which the villager drafts tune by hand today.

### In context

The cast is judged beside what it shares the village with: the realistic GLB cars, a house as the game draws one, a tree, the kiosk. They're registry entries like any other, so a scene can stand a villager by a Volvo in front of a house.

## Limbs and poses

A model can declare its limbs: parts that turn about a pivot (a shoulder, a hip), as the box person's arms and legs already are separate meshes.

```ts
interface Limb {
  name: LimbName; // LEFT_ARM, RIGHT_ARM, LEFT_LEG, RIGHT_LEG; more as models need them (a tail, a wing)
  pivot: Vec3; // where it turns, in the model's metres
}
```

- **A pose** is a table of angles per limb, plus a lift and a lean for the body: exactly what the game's `player-pose.ts` already writes for walking, jumping and the emotes. The workbench offers those poses by calling the game's code, so a pose made for the workbench is a pose the game can play.
- **An animation** is a pose over time, as the walk already is. The page plays it on the turntable, so a body's swing is checked before it's in the game.
- **A held thing** takes its pose from what's holding it: a one-handed pistol, a two-handed rifle, a shouldered speaker, a carried shovel. That's a small set of holding poses, one per way of holding, not one per weapon.

The villager drafts merge their legs into the body today; they need the legs and arms split out for this, which reviews asked for anyway.

## More people than we draw

The families are hand-made; the crowd around them shouldn't be. **Regulars are generated:** a few neutral bodies (slim, average, stocky, tall, short), each with an outfit drawn from a neutral palette and a hair or hat choice, from a seeded stream, so a handful of bodies makes dozens of ordinary villagers who blend in, and the families stand out because they're the only ones made by hand. The registry lists each body once, with its generator; the workbench has a reroll.

## The comic layer

Speech bubbles are coming as DOM over the canvas, following whoever speaks ([#213](https://github.com/OliverRomhagen/vrigstad-joyride/issues/213)). Little effects belong in the same layer and the same style: music notes around the EPA gang when they play EPA-dunk, pulses out of a speaker, a surprised !, ZZZ, a stink cloud. One module pins a DOM element to a point on a model (a head, a speaker) and keeps it there each frame; bubbles and effects both use it, so they share their look, stacking and fading. It's CSS, so it's sharp at any size, costs no draw calls and doesn't care whether the game draws with WebGPU. An effect that needs 3D, such as a speaker cone that pumps, is a limb with an animation instead.

The workbench shows them on their models, so a bubble's size and an effect's motion are judged against the cast.

## The page itself

- **Plain Svelte** for the menu, the switches and the scene list, as the HUD is moving to ([#51](https://github.com/OliverRomhagen/vrigstad-joyride/issues/51)). The 3D stays the shared turntable, drawn by the game's code.
- **Not Threlte, for now.** It makes three.js scenes declarative in Svelte, which suits building UI around a scene. But the game builds its scenes imperatively with its own toon pass and is moving to WebGPU; Threlte would be a second way to build scenes, and a runtime dependency, on the one page meant to prove "drawn by the game's own code". If composing scenes in markup ever beats a list of placements, it can wrap the same entries later.

## In steps

Each step its own PR, as a stack:

1. **The list and the turntable:** `ModelEntry`, the categories, the game's first entries (street furniture, trees, cats, the box person, Plåt-Pelle, the vehicles), and `turntable.ts` from the wiki's preview with the game's look. The wiki's `NPC_MODELS` becomes two entries of the list.
2. **The page:** `docs/workbench/`, `npm run workbench`, the menu, the switches and the scale figure, in panels on the panels plan's frame, built here first.
3. **The drafts move in:** the weapon drafts and the villager drafts list themselves, and their own preview pages are deleted (#863's "the pistol drafts are in it, and their own preview page is gone").
4. **Scenes, limbs and poses:** placements and `?scene=`, the holding poses, and the game's poses on the turntable.
5. **The comic layer:** the pinned-DOM module that #213's bubbles and the effects share, shown on the workbench first.
6. **Later:** the private builders exported one by one (kiosk, Skroten, the range), the regulars' generator, and the inventory reading the list.

## To decide

- **The categories above,** and whether a weapon's ranged, melee and thrown are families or sub-categories. For now: the six categories.
- **Ids:** one namespace for everything (`villager-jagare`, `pistol-2`), as above, or prefixed by category. For now: one namespace.
- **Whether the wiki's character pages move to the shared turntable in step 1,** which gives them the toon look and the ink, a visible change for players. For now: not in step 1.

## Not covered

- Changing a model's numbers on the page (#863 leaves it for later).
- Loading a model made in Blender: GLB already works for the cars, and an entry's `build` can load one the same way.
