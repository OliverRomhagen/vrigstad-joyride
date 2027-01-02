# Senses: witnesses, true line of sight and hearing

**Status: decided 2026-12-28 (below); PR 1 is built ("What PR 1 built", below), PRs 2 and 3 are to come.** It takes ticket 3 of [npc-behaviour.md](npc-behaviour.md) ("NPCs see, hear and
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
height, a roof or a window row included. A target is looked at in up to two points, chest first (one ray for a target in the open), then head:

| Pose | Head (m) | Chest (m) | Weights |
|---|---|---|---|
| standing | 1.6 | 1.1 | 0.4, 0.6 |
| in a car | 1.2 | – | 1 |

```ts
/** 0..1: how much of the target shows. Distance and angle first; then at most two rays, chest first. */
visibleShare(eye, spec, target, light, clearLine): number
```

- **A witness needs your chest.** Hedges stand 0.9 to 1.6 m and a board fence 1.4 m, so a standing head shows over
  almost all of them, from a pedestrian's 1.6 m eye and a police driver's 1.3 m alike. A head alone over a hedge makes
  someone look (alarmed, below), not a witness; your chest in view makes them one. The police's suspicion fills by the
  share, so a head over a hedge fills slowly. Whether that is the rule, or hiding means crouching, is decision 2.
- **Roofs.** The walls stop at the eaves and nothing caps a house, so a ray from the street to someone set back on a
  roof would pass over the near wall and through where the roof is. Every building's roof faces are a mesh in the sight
  world (What hides you, below): a flat roof at its walls' top, a pitched one as its two halves up to the ridge. A target
  is looked at where it really stands, so someone at a roof's edge can be seen from the street and someone set back
  from it can't.
- **The viewer's own body.** A pedestrian's ray starts inside their own capsule, and a cast hits that at distance 0:
  the viewer is left out through `hittable`, as the police's own car is.
- **In a car**, your body is parked out of the world and the target is the car, at one point: the car you sit in is
  left out through `castSegment`'s `hittable` filter, instead of today's "a car hit within 3 m of you is yours", and a
  knock-down by car is looked at as the car.
- **Before the physics world loads**, a clear line counts as clear today, so everyone would witness a deed in the first
  seconds after Start. For witnesses, nobody is asked until it has loaded (or if it fails to): a stolen car and a
  knock-down cost what they did without witnesses, and a shot costs nothing.
- Crouching (Z or Option) lowers the point the police and the arena's bots look at by `CROUCH_DROP_M` (`src/game/player.ts`),
  without a row of its own in the table. Witnesses still look at you standing.
- Draugr's hiding (#2450) adds `seenByAny` with a camera view on the same `ClearLine`; whichever merges second moves
  onto the other's shape.

### What hides you

Hedges (`BoundaryKind` in `src/world/plot-boundaries.ts`, which already holds each run's height) become **sight-only
colliders**: thin boxes along each run, at its height, plus the roofs. A board fence needs none: its panels are already
knockable props in the physics world, which a line of sight meets until a car knocks them down. One ray then sees houses, cars and hedges alike. Low walls (0.6 m), and picket, mesh and roundpole fences, which
you see through, get none: picket and chain-link panels are knockable props too, and a line of sight looks past them (`castPastSeeThrough`). Tree trunks join later, if a playtest misses them; a crown is not solid enough to hide
someone, and a fan of crowns would cost the most colliders.

They live in a **sight world** of their own: a second, static Rapier world beside the physics world, holding only the
hedge boxes and the roofs, which only `PhysicsWorld.sightBlocked` casts into, built on its first cast so a game where
nothing looks never pays for it. Nothing that drives, walks or
shoots ever meets them, so no collision groups were needed, and the Rapier-driven car's wheel rays stay as they were.
A line of sight is clear when neither world stops it.

The roofs are meshes from the same parts the houses are drawn with: a pitched roof's sloped faces, and a flat roof as
a lid at the walls' top (`roofTriangles` in `physics-world.ts`). Both are needed: the walls' boxes alone leave the top
of a house open, so a line could pass over the near wall and through where the roof is (**Roofs**, above).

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
| A shot | heard far (60 m today), muffled by houses; seen too. A suppressed one (Tysta Tora's) is heard a quarter as far (15 m) | 3 s |
| Taking a car from its driver, a crew's car, ramming the police | as today: always a star, the victim or the police are the witness | – |

Each call gives one star; a second deed gives the next. A police car that sees a deed calls at once. That is a change:
today any theft is a star while any police car is out anywhere (`src/game/actions.ts`), seen or not.

- **Where the police go.** A call tells the police where the deed was, not where you are now: `addStar` takes a spot,
  and police sight would send them there. It stays behind `?lab=heist` for now (#1727: a car that loses you parks at
  your last known spot for good), so with witnesses on for everyone the police still aim at you.
- **Who can witness.** Pedestrians near the player (they have a body in the physics world within 260 m, so only they
  block rays and witness), and the police. Traffic's drivers don't yet, so a crash in front of a queue goes unseen;
  they are a later step.

| Witness mode | Does | Moves to |
|---|---|---|
| unaware | its day | sees a deed: saw, or noticing when far off or in poor light; hears one: alarmed |
| alarmed | turns to the noise and looks for 2 s | sees the doer: saw, or noticing; else back to unaware |
| noticing | faces you and keeps watching, for up to 3 s | watched you plainly for its dwell: saw; lost you: unaware |
| saw | freezes facing you for 0.6 s and shouts: the sign the player reads | calling, or scared if its nerve fails |
| calling | phone to the ear, a ring over its head fills | ring full: a star, the police told the deed's spot, not yours; reached within 3 m, walking up from farther off: drops the call |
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

- The rays the senses cast are logged into `SightRays` (`src/game/sim/sense-debug.ts`), a ring of preallocated numbers,
  which the line of sight (`physicsClearLine`) is handed only while the view is on (null otherwise): the first debug
  channel from sim to render, so later debug views copy its shape. The rest of what is drawn (cones, viewsheds, hearing
  reach, noise rings) is worked out by the page module `src/game/sense-debug.ts` from the same numbers the senses use,
  and drawn by `src/game/render/sense-debug-view.ts`, which reads only what it is handed.
- The viewshed fan is a pure sim function given a cast callback, as `ClearLine` is, so render never queries the physics
  world. It casts the same eye and target heights as the real check, or the view would lie: each direction is cut into
  cells (5 m deep for the police, down to 1 m for a cat's short sight), and each cell is the real check
  (`visibleShare`, through the same line of sight, in the light there) with you standing in its middle, so behind a
  hedge it shows your head close behind and you again further off.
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

## What PR 1 built

As planned, but for these:

- **The sight world** (What hides you, above) instead of sight-only colliders in the physics world.
- **No sense ids yet.** Each listener remembers the newest noise it has heard by the noise's serial, and the police
  ignore no noise of their own, since they raise none yet (their siren isn't a noise). Ids come with witnesses, which
  must tell who saw what.
- **Noises raised**: your sprint and horn, a crash, a shot from Pickadoll's guns (not a throw or the hook; a suppressed one's is quieter) and the heist's breaking glass.
- **The debug view** draws the police's viewsheds (the first six cars, each cast again every seventh frame and one field a frame, filled where
  they would see you plainly and in yellow where only your head), the people's
  and cats' cones within 60 m, the rays, the noises, and the picked NPC's viewshed, hearing reach and line to you. Not
  yet: the per-step ray budget (Budget, above), labels, and the colour of a ray by what it hit. Over water, an area lies
  on the bed under the water's surface, so it is hidden there.

## What the second PR built

- **Deeds** (`sim/witnesses.ts`): eight slots; the same kind within 6 m and 2 s is one deed going on (a burst of shots,
  a car through a group; since the graduation a shot's burst follows you, below), asked again at most every 0.5 s, but for a knock-down, which is asked each time: each is
  another person, maybe the first in someone's view. One deed gives at most one star, from the first call to get
  through; the others' calls end with it.
- **Who is asked**: the police in the chase first (one that plainly sees it calls at once), then the pedestrians who
  could sense it, nearest first, at most 16 rays a deed. A pedestrian's ray passes through their own body. Before the
  physics world has loaded nobody is asked, and a deed costs what it did without witnesses.
- **Attentiveness and noticing** (decided 2026-12-28): no dice roll on whether someone sees you, so sight stays
  readable and learnable, with no luck in being detected. Instead:
  - Each person has a fixed attentiveness, 0.7 to 1 (`ATTENTIVENESS_MIN_SHARE`), from their crowd id, so the same
    person always sees as far. It scales only their daylight sight (24.5 to 35 m): within `nearSenseM` (8 m) everyone
    sees, and the field of view stays a pedestrian's, as the cone is what a player reads.
  - Noticing takes time at the edge. Seen within 8 m, or in good light within half the way from there to their
    range, a deed is seen at once. Past that, they need you plainly seen for a dwell first, rising smoothly to
    `NOTICE_MAX_S` (1 s) at the range's edge; in light under 0.6 (`NOTICE_GOOD_LIGHT`), the dwell is at least the
    dark's share of 1 s past 8 m. While noticing they face you and look every 0.15 s: a look that sees you adds
    0.15 s, one that doesn't takes as much off, and the sighting that started it counts as a look: so a lamppost
    passed doesn't wipe it, and once they have missed you more often than seen you, or after 3 s, they let it go. A look past the step's rays is skipped, neither adding nor draining. The dwell comes before the
    0.6 s freeze, so the freeze still means "seen". The police see at once, as before, and so does someone busy who
    sees a second deed (they already face you).
  - `?debug=senses` draws someone noticing in pale yellow, with a ring that fills as they watch; `senses why` on a
    person says their attentiveness, how far they see by day, the dwell where you stand, and how much of it they
    have watched.
- **Witness modes** live on the pedestrian (`Npc.witness`); the crowd stands them still facing what they look at, or
  runs them from you, and keeps a caller from being removed. Nerve and the call's spread come from the witnesses' own
  stream (seed 34). Nerve fails for 10% of a theft's witnesses, 30% of a knock-down's, 50% of a shot's: first guesses.
- **The theft** asks once you sit in the car, as the car's own body would hide you from anyone across it before.
- **A shot** is a deed for every gun fired (`firesShot`), and for a throw of yours that goes off (a grenade, decided
  2026-12-30), as it goes off (`WitnessLab.blast`): it is seen and heard where it went off, as far as a shot is, and
  its windows count from when it was thrown, so a shot and a grenade thrown at once are one crime, though the fuse
  (2.2 s) outlasts `DEED_SAME_S`. Whether it is free (the firing line, the arena) is judged where it was thrown. Its
  call and shouts have their own words. Not for the hook, a fotangel or a toy's. It is raised once a shot, apart from
  its noise: a suppressed gun's (Tysta Tora's, `isLoudShot` false) raises a quiet one and is asked as a quiet deed,
  so a witness is someone who sees it or is close by. A shot both seen and heard is still one deed. A shot on the shooting
  range's firing line (within 12 m of it, `offRange` false) is no deed: shooting is what the range is for. A shot from
  there at someone walking past is no deed either, and one from beside the targets is.
- **A knock-down** is a deed every time: the ragdolls' 3 s one-star-a-crash cooldown holds only without the lab, so an
  unseen knock-down doesn't hide one in front of a crowd just after. Knock-downs within 3 s of a deed's first, wherever
  they are (a car through a group), are that one deed, as the cooldown counts a crash; the next after that is a new one.
- **Vandalism** (#3057) is breaking public property: for now a bus shelter's glass broken by your swing, your car, a
  throw or the hook (a gun's shot that breaks one is a shot deed already). It is heard as glass, 25 m, and panes
  broken within 6 m and 2 s of each other (up to 8 s from the first) are one deed: a car through a shelter's back, or
  a run of swings along it. A grenade that breaks a pane on its way is vandalism, and its blast, if it is one, a deed
  of its own. It is the one deed some shrug off: of those whose nerve held
  (10% run), only 35% call (`DeedSpec.callShare`, 1 for the rest), so one witness calls about a third of the time, a
  shot's half. One who lets it be lets vandalism be for 20 s (`DECLINED_S`), so smashing a shelter pane by pane in
  front of them is one roll, not one a pane. First guesses, checked by systems-designer.
- **Someone busy** with another deed (frozen or calling) who sees a new one calls about it once their first call ends
  (decided 2026-12-28), so a deed that nobody free saw (someone who only heard it, or is still noticing, doesn't count) still costs its star, and the player can still reach them
  before that second call gets through: reaching them stops both calls. One running from a deed calls about neither.
  Each keeps at most one second deed (`Witness.nextDeedId`); a third they see is only noticed, so the theft's toast
  doesn't say nobody did.
- **Not yet** (each in #34's description, under "Left after the witnesses PR"): the heist's patrols as witnesses,
  traffic's drivers, a car's knock-down victim as a witness; the phone to the ear while calling (only the ring shows it);
  the debug view's labels over each witness with their mode, timer and nerve (`senses why` on a person says the mode
  and time left); and a "Nobody noticed." toast for a shot, which the theft and a knock-down already say.

## The graduation (2026-12-30)

Witnesses are on for everyone; the lab `witnesses` is gone and its flag ignored. Decided with it (2026-12-30):

- **A shot costs a star for everyone**, which it never did before, but only when someone sees or hears it: still no
  dice roll. In the village most shots are heard; out in the fields, few are.
- **A burst is one crime** while you keep firing: a shot within 2 s of the last is that deed wherever you are
  (`DeedSpec.sameM`, Infinity for a shot), up to 8 s from its first (`DEED_MAX_S`), so a trigger held across the
  village isn't one star. A deed that moved 6 m since it was last asked (`REJUDGE_M`) is asked again at once, so the
  people a burst from a car passes are asked too, and those who heard it look towards its latest shot.
- **The one your shot hits reports it** (`WitnessLab.victim`, `startVictim`): they know who did it whatever they
  faced, so it needs no ray (it is still asked only once the physics world has loaded, as every deed). They freeze and shout like any witness, never
  lose their nerve, and their call takes 2 s (`VICTIM_CALL_S`), against a shot's 3 s. Their hit is the burst's deed,
  so it is still one star; hit again in the same burst, their call isn't started over. Reaching them stops it as
  any call. One knocked over by it calls once they are up (`Witness.victimDeedId`, which the crowd's drop while they
  lie there keeps), and that knock-down is no crime of its own (`WitnessLab.knockedByShot`, for the very person the
  shot hit). They see to it in the next step, once the shot has knocked them over or not. One a heavy gun's headshot
  knocks out (`knocksOut`, as Tysta Tora's) lies there 30 s (`Ragdolls.knockOut`) and comes to knowing nothing of who
  did it: they never call (`WitnessLab.knockedOut`), so only someone who saw the shot reports it. Everyone a blast of
  yours hits or knocks over (a grenade's) is a victim too. Toy guns, another player's
  shots and a throw that doesn't go off make no victim; the range's firing line and the arena make none either, and
  the knock-downs a shot gives there are free.

## PRs

Three, each with its commits by concern (fewer, larger PRs):

1. **`feat(npc): see in 3d past hedges and hear muffled through houses`**, the shape every sense user copies: the 3D
   `ClearLine`, `visibleShare`, the hedge, fence and roof colliders with the groups they need, noises that last, muffling, sense ids, `SenseMemory`
   telling seen from heard, `EVADE_S` read rather than copied, the police moved onto it, and `?debug=senses` with cones,
   rays, noises, `senses pick` and `senses why`. Seeded tests on a hand-built street: behind a hedge unseen, in the open
   seen; a sprint behind a house unheard, the same sprint in the open heard. Changes play only in `?lab=heist`.
2. **`feat(npc): a crime costs a star only when someone sees or hears it`**: deeds, witnesses, the theft roll gone,
   knock-downs and shots through witnesses, viewsheds and witness labels in the debug view, `deed`, the test hook
   fields. Lab `witnesses` until a playtest says it's better. No mode or gateway while it is a lab: a mode's name is
   for good and a lab can be dropped (AGENTS.md), and witnesses are everywhere, not at one place. The PR's preview link
   sets it up instead; the `witness` mode (a car behind a hedge and one in plain view at Torget, at midday) comes with
   the graduation.
3. **`feat(npc): a neighbour at her window phones the police`** (#1606), on PR 2's shape.

## Decided (2026-12-28)

1. **Hedges hide you through sight-only colliders** in the physics world: one ray sees houses, cars, hedges and roofs
   alike. The 2D test against the boundaries stays the fallback if they cost too much.
2. **A witness needs your chest.** A head over a hedge makes someone look, nothing more. The police and the arena's bots
   look lower while you crouch (#2736); witnesses don't yet.
3. **Sense ids are a counter of their own**, handed out at spawn, the player 0. The ECS (#55) or multiplayer's shared
   car ids can take them over later.
4. **Deeds are a buffer of their own**, which the event bus (#367) feeds once it lands, as `Noises` is.
5. **Witnesses ship behind lab `witnesses`** until a playtest says they're better than the roll. They left it on
   2026-12-30 (above, "The graduation").

## Open questions

- Whether a car's knock-down victim is a witness of their own, as a driver pulled out is, and as one your shot hit
  is since the graduation.
- In multiplayer the police are each window's own, so a call is local; whether the host settles deeds goes with the police being the same for everyone in a room (#1307).
- Whether tree trunks should hide you too.
