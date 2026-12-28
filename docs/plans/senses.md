# Senses: witnesses, true line of sight and hearing

**Status: a plan, not built.** It takes ticket 3 of [npc-behaviour.md](npc-behaviour.md) ("NPCs see, hear and
remember", #1120) the rest of the way, and builds witnesses (#34) on it. The numbers are first guesses for
`systems-designer`; the rules a player meets are `game-designer`'s. Written from the reports of `ai-programmer`,
`game-designer` and `threejs-specialist`, and a read of the code on `main` on 2026-12-28.

## What a player gets

A crime counts only when someone saw it or heard it. Take a parked car behind a hedge and nobody calls; take it in
front of the woman at the bus stop and she stops, points, shouts, and takes out her phone. Reach her before the call goes
through and she drops it. A shot is heard far, but a house between you and a listener muffles it; a sprint behind a barn
goes unheard. At night people see less. The player learns all of it in normal play, not from a debug view: every deed
says whether anyone noticed (the "Nobody noticed." toast the theft already has), and the one who did shows it.

## What the code does today

- **Sight** (`src/game/sim/senses.ts`): `sees()` checks distance, then the angle, then a `ClearLine` ray, and the range
  shrinks with the light (#1723). It is 2D: `ClearLine` takes x and z, and `physicsClearLine`
  (`src/game/sim/police-sight.ts`) casts from a fixed 1.3 m eye to a fixed 1 m target, from the ground under each. Only
  the police call it, the chase's and the night heist's patrols, and only under `?lab=heist`. Pedestrians and cats have
  numbers in `SENSES` but never use them.
- **What a ray can hit**: the terrain, the houses' walls (foot to eave, no roofs), the range's and kiosk's boxes,
  Skroten's fences and wrecks, every car, and people within 260 m. **Not hedges, stone walls, trees or roofs**: they
  have no collider, so today's ray sees through every hedge, which #1120's "done when" asks it not to.
- **Hearing**: `Noises` holds up to 8 noises raised this step, each a point and a radius, with no walls. Only the heist
  raises any (a sprint, a shot lamp's glass), and it clears them every step, so an NPC that thinks less often would miss
  them.
- **Memory**: `SenseMemory` keeps a last known position, but not whether it was seen or heard.
- **Stars** all go through `Wanted.addStar` (`src/game/police.ts`). Taking a parked car rolls 35% ("A neighbour saw
  you…", `src/game/actions.ts`) with no witness at all; a knock-down always costs a star; a shot never does.
- **Noticing**: pedestrians glance at you and gawk at crashes and chases by distance only (`Crowd.stare`,
  `src/game/onlookers.ts`); nothing records that anyone saw you.
- **Debug**: `?debug=` views (`src/game/debug-view.ts`) are read at start; only `coords` can be switched at runtime
  (`coords on|off`, `src/game/sim/coords.ts`). There is none for senses.

## Sight in 3D

`ClearLine` takes both ends in 3D. A viewer has an eye (x, y, z, heading), with y its real height: ground plus eye
height, a roof or a window row included. A target is looked at in up to two points, head first, then chest:

| Pose | Head (m) | Chest (m) | Weights |
|---|---|---|---|
| standing | 1.6 | 1.1 | 0.4, 0.6 |
| in a car | 1.2 | – | 1 |

```ts
/** 0..1: how much of the target shows. Distance and angle first; then at most two rays, head first. */
visibleShare(eye, spec, target, light, clearLine): number
```

- **A witness needs your chest.** Hedges stand 0.9 to 1.6 m and a board fence 1.4 m, so a standing head shows over
  almost all of them, from a pedestrian's 1.6 m eye and a police driver's 1.3 m alike. A head alone over a hedge makes
  someone look (alarmed, below), not a witness; your chest in view makes them one. The police's suspicion fills by the
  share, so a head over a hedge fills slowly. Whether that is the rule, or hiding means crouching, is decision 2.
- **Roofs.** The walls stop at the eaves and nothing caps a house, so a ray from the street to someone set back on a
  roof would pass over the near wall and through where the roof is. Each house gets a flat slab at its eave height in
  the sight group (below); the target's base is then where it really stands, so someone at a roof's edge can be seen
  from the street and someone set back from it can't. Until the slabs exist, today's rule stays: a target on a roof is
  looked at from the ground under it.
- **The viewer's own body.** A pedestrian's ray starts inside their own capsule, and a cast hits that at distance 0:
  the viewer is left out through `hittable`, as the police's own car is.
- **In a car**, your body is parked out of the world and the target is the car, at one point: the car you sit in is
  left out through `castSegment`'s `hittable` filter, instead of today's "a car hit within 3 m of you is yours", and a
  knock-down by car is looked at as the car.
- **Before the physics world loads**, a clear line counts as clear today, so everyone would witness a deed in the first
  seconds after Start. For witnesses, nobody sees until it has loaded.
- There is no crouch. If sneaking (npc-behaviour.md, ticket 8) adds one, it is a third row in the table.
- Draugr's hiding (#2450) adds `seenByAny` with a camera view on the same `ClearLine`; whichever merges second moves
  onto the other's shape.

### What hides you

Hedges and board fences (`BoundaryKind` in `src/world/plot-boundaries.ts`, which already holds each run's height)
become **sight-only colliders** in the physics world: thin boxes along each run, at its height, plus the roof slabs
above. One ray then sees houses, cars and hedges alike. Low walls (0.6 m), and picket, mesh and roundpole fences, which
you see through, get none. Tree trunks join later, if a playtest misses them; a crown is not solid enough to hide
someone, and a fan of crowns would cost the most colliders.

Sight-only takes changes in the physics world, since every collider there today keeps Rapier's default groups, in every
group and touching all, and `castSegment` passes no groups:

- the sight colliders are sensors with no collision of their own, so no car or person bumps into one;
- `castSegment` takes a groups argument: the sight ray includes them, and shots leave them out;
- the Rapier-driven car's wheel rays (`CHASSIS_GROUPS`) leave them out too.

The fallback, if the colliders cost too much to build or to cast: a 2D test of the line against the boundaries' segments
in a grid, beside the ray.

## Hearing through walls

Noises last a little and are muffled by buildings.

- **They last one think cycle.** `Noises` becomes a ring of 32 slots, each stamped with the step it was raised in, and a
  noise lives `NOISE_HOLD_S` = 0.5 s, the longest an NPC goes between thoughts (2 Hz far away). Each listener keeps the
  step it last read up to, and reads only newer noises, so it hears each noise once, whenever it thinks; this replaces
  the police's `heard` flag. The heist's sprint, raised every 0.5 s, is then a new noise each time, as it is today. When the ring is full, the quietest live noise is overwritten, as now.
- **A house muffles.** For a listener within a noise's full reach, the 2D line between them is tested against the house
  outlines it crosses: `reach = radius × hearScale × MUFFLE^crossings`, with `MUFFLE_PER_BUILDING` = 0.5, never below
  `MUFFLE_FLOOR` = 0.3 of the open reach, which stands in for sound bending round a corner: two houses or ten, a shot
  is still heard within 18 m. A hedge doesn't muffle.
- **Not around corners for real.** Walk-graph distance leaves out yards and fields, and a flood over a 5 m grid blocks
  sound instead of muffling it through a house, at the price of a 244k-cell map. The flood is the fallback if a
  playtest says corners feel wrong.
- **Cost.** `BuildingIndex.grid` is keyed by strings, which allocate on every lookup, so the crossing test gets a
  number-keyed grid of its own, built once. About 10 listeners a noise, about 3 buildings each, capped at 64 tests a
  step.
- **Who made it.** Every NPC and car gets a sense id at spawn from one counter (the player is 0), so a police car raises
  its siren and leaves it out of what it hears.

## Witnesses

A deed is a crime at a moment and a place. Whoever raises it puts it in a small buffer; the NPCs near it check, right
then, whether they saw or heard it. Nobody senses continuously to be a witness, which keeps the cost to the moment of
the deed.

| Deed | How it's sensed | Call delay |
|---|---|---|
| Taking a parked car | seen | 6 s |
| Knocking someone down | seen, or heard as a crash (40 m) | 3 s |
| A shot | heard far (60 m today), muffled by houses; seen too | 3 s |
| Taking a car from its driver, a crew's car, ramming the police | as today: always a star, the victim or the police are the witness | – |

Each call gives one star; a second deed gives the next. A police car that sees a deed calls at once. That is a change:
today any theft is a star while any police car is out anywhere (`src/game/actions.ts`), seen or not.

- **Where the police go.** A call tells the police where the deed was, not where you are now: `addStar` takes a spot,
  and `witnesses` turns police sight on, since without it every police car aims at the player whatever it was told.
- **Who can witness.** Pedestrians near the player (they have a body in the physics world within 260 m, so only they
  block rays and witness), and the police. Traffic's drivers don't yet, so a crash in front of a queue goes unseen;
  they are a later step.

| Witness mode | Does | Moves to |
|---|---|---|
| unaware | its day | sees a deed: saw; hears one: alarmed |
| alarmed | turns to the noise and looks for 2 s | sees the doer: saw; else back to unaware |
| saw | freezes facing you for 0.6 s and shouts: the sign the player reads | calling, or scared if its nerve fails |
| calling | phone to the ear, a ring over its head fills | ring full: a star, the police told the deed's spot, not yours; reached within 3 m: drops the call |
| scared | flees for 10 s and doesn't call | unaware |

- A witness who is calling doesn't despawn until the call ends, and leaving their sight doesn't stop it: otherwise
  outrunning them would be the exploit.
- Nerve and the delay's spread come from a stream of their own (`makeRnd`), so traffic's rolls don't shift.
- Only the nearest two callers show their ring, so a crowd at Torget doesn't fill the screen.
- No deed seen or heard: the toast says nobody noticed, as it does now. The theft's 35% roll goes.
- Bribing with a trisslott, filming, and the village remembering what witnesses saw (#1123) come later. The neighbour
  at her window (#1606) is a fixed witness built on the same shape.

Evade stays 170 m for 18 s. Whether being unseen by every police car should count toward it is a change of its own
(#1727), so a playtest can tell the two apart.

## Debugging

Everything a sense decides can be seen, and asked why. `?debug=senses`, and `senses on|off` in the console, as
`coords on|off` switches its line.

- **Cones**: each NPC's field of view on the ground, from its kind's numbers and the light where you stand. Kinds that
  don't sense continuously are drawn dim.
- **Viewsheds**: for the nearest few police and the picked NPC, the cone clipped by what blocks it, from a fan of rays
  (32 for the police, 64 for the picked one), refreshed about 10 times a second and spread across frames.
- **Rays cast this step**: green where clear, red where blocked, with a cross at the hit, coloured by what it hit
  (house, car, hedge, ground).
- **Hearing**: each live noise as a ring that fades over its hold time; the picked NPC's hearing reach as a fan shrunk
  by the houses each line crosses; lines from listener to noise, marked heard or not, with the crossings.
- **Witnesses**: the deed's spot, a line to everyone who saw or heard it, and a label over each witness with mode,
  call timer and nerve.
- **`senses pick`** picks the NPC nearest the crosshair; **`senses why`** prints its last check, step by step: distance,
  angle, light, range, each point cast and what blocked it, each noise and its crossings. "Why didn't she see me" gets an
  answer without reading code.
- **`deed <kind>`** raises a deed where you stand, to test witnesses without committing the crime.
- **Test hook**: the live witnesses (mode, timer) and the last deed's outcome (seen, heard, nobody), for smoke steps.

How it's built:

- The sim writes what it decided (rays, noises, crossings, witnesses) into a `SenseDebug` of preallocated typed arrays,
  made only while the view is on and handed to the sim (null otherwise): the first debug channel from sim to render, so
  later debug views copy its shape. Render only draws it.
- The viewshed fan is a pure sim function given a cast callback, as `ClearLine` is, so render never queries the physics
  world. It casts the same eye and target heights as the real check, or the view would lie.
- Drawing: one `Mesh` of fan triangles and one `LineSegments`, built once with every attribute and updated in place
  with a draw range, as `src/game/render/car-beams.ts` does; laid on the ground in 4 m steps with polygon offset, as
  `ground-ring.ts`'s mark ring; colours made once with `col()`. Hidden with `visible` when toggled off, freed only with the
  page. Labels are DOM, as the heist's police marks (`src/game/heist-hud.ts`), capped at 12.

## Budget

- At most 24 sight rays a step (Rapier). A viewer over the cap keeps last step's result and goes first next step;
  deeds take from the budget first. Round-robin in spawn order, so it stays deterministic.
- NPCs past 150 m don't sense, except for a deed's check.
- A grid of NPCs by 50 m cell waits until something senses continuously beyond the police: with 42 pedestrians, a
  deed's check loops over them all for less than a grid costs to fill.
- `performance-analyst` measures it on a phone against npc-behaviour.md's target (80 brains under 0.2 ms a step), with
  #1742's police rays.

## PRs

Three, each with its commits by concern (fewer, larger PRs):

1. **`feat(npc): see in 3d past hedges and hear muffled through houses`**, the shape every sense user copies: the 3D
   `ClearLine`, `visibleShare`, the hedge, fence and roof colliders with the groups they need, noises that last, muffling, sense ids, `SenseMemory`
   telling seen from heard, `EVADE_S` read rather than copied, the police moved onto it, and `?debug=senses` with cones,
   rays, noises, `senses pick` and `senses why`. Seeded tests on a hand-built street: behind a hedge unseen, in the open
   seen; a sprint behind a house unheard, the same sprint in the open heard. Changes play only in `?lab=heist`.
2. **`feat(npc): a crime costs a star only when someone sees or hears it`**: deeds, witnesses, the theft roll gone,
   knock-downs and shots through witnesses, viewsheds and witness labels in the debug view, `deed`, the test hook
   fields, and a `witness` mode (a car behind a hedge and one in plain view at Torget, at midday) with its gateway. Lab
   `witnesses` until a playtest says it's better.
3. **`feat(npc): a neighbour at her window phones the police`** (#1606), on PR 2's shape.

## Decisions to make before PR 1

1. **Hedges hide you how?** Sight-only colliders in the physics world (one ray for everything, the plan), or a 2D test
   against the boundaries beside the ray (no change to the physics world, sees only hedges and fences).
2. **What a hedge hides.** A standing head shows over almost every hedge. Either a witness needs your chest (the plan:
   a head over a hedge makes them look, nothing more), or hiding means crouching, which adds a player pose and a key.
3. **Sense ids.** The first ids the sim hands out to every NPC and car. A counter of their own now, or wait for the
   ECS (#55) and multiplayer's shared car ids?
4. **Deeds: a buffer of their own, or the event bus (#367) first?** A deed is the first game event that feeds the
   wanted level. The plan: its own buffer, which the bus feeds once it lands, as `Noises` already does.
5. **Witnesses behind a lab flag?** Removing the theft roll and adding stars for heard shots changes play for every
   player. The plan: lab `witnesses`.

## Open questions

- Whether a knock-down's victim is a witness of their own, as a driver pulled out is.
- In multiplayer the police are each window's own, so a call is local; whether the host settles deeds goes with the police being the same for everyone in a room (#1307).
- Whether tree trunks should hide you too.
