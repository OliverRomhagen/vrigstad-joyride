# Rapier trial: a physics engine for what gets hit

A proposal for [#54](https://github.com/OliverRomhagen/vrigstad-joyride/issues/54): we find out whether Rapier earns a place in the game. Then we either keep it, or drop it and write down why.

## The decision

**Kept** (November 2026). The decision rests on steps 1 to 3 here and on step 4, the shots through Rapier, with the shooting range ([#546](https://github.com/OliverRomhagen/vrigstad-joyride/pull/546), built on this), measured on desktop. The phone check that "How we decide" asks for is still open. As it says, the shots find what they hit with Rapier's ray casts (from #546 on), and the crashes, the flying furniture and the falling people build on it. ARCHITECTURE.md (Decisions) now says so too. It left the lab in #751: every player loads it, and `?lab=rapier` is ignored. Before that, Skroten's yard joined its world and knocked props came to rest on the curbs. The rest of this page is the trial as it ran, with its known limits kept up to date.

## Why now

Today nothing in Vrigstad reacts when it is hit. Cars and people are pushed out of walls by hand-written circle tests (`BuildingIndex.collide`), and that is all the physics there is. Several stories now want more, all at once:

- **Weapons** ([#17](https://github.com/OliverRomhagen/vrigstad-joyride/issues/17)): a shot that hits something should knock it, splat it or blow it over.
- **Street furniture** ([#432](https://github.com/OliverRomhagen/vrigstad-joyride/issues/432)): mailboxes and bins fly off when you drive into them.
- **People who fall** ([#326](https://github.com/OliverRomhagen/vrigstad-joyride/issues/326), [#342](https://github.com/OliverRomhagen/vrigstad-joyride/issues/342)), with joints that bend the right way.
- **Real crashes** ([#40](https://github.com/OliverRomhagen/vrigstad-joyride/issues/40)).

And the next weapons step, [#510](https://github.com/OliverRomhagen/vrigstad-joyride/issues/510), is about to build a grid and ray tests of its own to find what a shot hits. Rapier has both built in. If we build our own first and adopt Rapier later, we build that part twice. So we decide before #510 starts, and #510 waits for this.

## What Rapier is

[Rapier](https://rapier.rs) is a physics engine written in Rust and compiled to WebAssembly, published as `@dimforge/rapier3d`. It gives us bodies that fall, collide and stack; shapes for the world to collide with; ray casts ("what is the first thing along this line?"); and events when two things touch. Threlte wraps it as `@threlte/rapier`, but the game doesn't use Threlte, so we would call it directly.

Bullets are not physics bodies either way: a shot is too fast to simulate, so it is a ray cast along its path each frame. What Rapier would add is what happens after the hit, and one shared world that every cast and collision asks.

## What we build

One lab experiment, `?lab=rapier`. With the flag off, the game runs exactly as today. Four steps:

1. **Load it only for those who ask.** The ready-to-use package (`rapier3d-compat`) has the engine baked into its JavaScript: 4.3 MB, 1.65 MB compressed. Our pages were then built as single files, so an ordinary import would have put all of that inside every player's page, even with the flag off. The trial therefore fetches the engine as a separate file (the `.wasm` alone is 1.2 MB compressed), only when the flag is on. That's the first thing to get working. Then we measure the download and the start-up time.
2. **The village as shapes.** The ground and the buildings' walls become fixed shapes in a Rapier world. The cars and the player become shapes that Rapier moves where our own code says, so driving and walking feel exactly as they do now. Today's hand-written collisions stay in charge. Rapier only watches, for now.
3. **Something falls over.** The mailboxes, wheelie bins, waste bins and street lamps (from `src/world/furniture/`) become real bodies. A lamp collides as its pole, with its arm and head as a second box at the top, not one box round the whole model. A car that drives into one sends it flying, and it lands and rolls. Their meshes follow the bodies.
4. **Shots through it.** On top of the weapons branch ([#514](https://github.com/OliverRomhagen/vrigstad-joyride/pull/514)), the pickadoll finds its hits with Rapier's ray cast instead of stepping, and a hit knocks a mailbox too. We fire about 500 shots at once (a minigun's worth for eight players) and time it.

Steps 1 to 3 are one draft PR from `main`. Step 4 needs the pickadoll, which only exists on the weapons branch, so it is a branch that merges the weapons branch into the trial's (`54-rapier-shots`), and runs with both flags: `?lab=rapier,pickadoll`.

## Where the code goes

- The Rapier world is simulation: no three.js, no DOM, so it goes in `src/game/sim/`, and the architecture checks apply from the first commit.
- Drawing reads body positions from it and never writes to them (architecture rule 2).
- Rapier wants a fixed time step. It steps with the game's rules, one Rapier step in each of the game's fixed 1/60 s steps (`src/game/sim/fixed-step.ts`, [#49](https://github.com/OliverRomhagen/vrigstad-joyride/issues/49)).

## What we measure

| | Desktop | Mid-range phone |
|---|---|---|
| Extra download with the flag on | | |
| Page size with the flag off (must be unchanged) | | |
| Time from page load until Rapier is ready | | |
| Frame time added by the village's shapes, at Torget | | |
| Frame time for 500 shots in the air (#510's budget: under 1 ms on the phone) | | |

And by eye: does a mailbox you drive into look and feel right? Screenshots or a short video go in the PR.

## Found so far (steps 1 to 3)

- **Loading:** Rapier is served as its own file, `vendor/rapier.mjs` (now `tools/game-vite.ts`), and imported by its address only with the flag on. The game's page grows by about 4 KB compressed with the flag off: only the trial's own code, none of Rapier. The ready-made package carries its WebAssembly inside its JavaScript, 1.65 MB compressed; the plain package's `.wasm` is 1.2 MB and compiles while it downloads. So the download and load times measured here are higher than they need to be.
- **Rapier's ground is the terrain's elevation grid**, split into triangles as the drawn terrain is: about 15,000 triangles. A first version sampled the ground every 2 m, 1.2 million heights, most of the time to build the world; a second used the drawn mesh's own triangles, whose finer cells by the water came to 230,000 and took Rapier's memory to 48 MB. By the water Rapier's ground is now the coarser one. Where the game heaps earthworks on the ground (the shooting range's banks and the pads levelled under its pavilion and the club's cottage, `fineGround`), it is the drawn mesh's refined cells, about a metre apart, so a bank stands as it is drawn and a shot stops in it. On the real data these add about 25,000 triangles to the grid's 15,000, most of them the range's banks.
- **Props join the world only near a moving car.** Rapier pairs every body with any shape whose bounds overlap its own, and on uneven ground the ground's bounds overlap everything, so 1,660 mailboxes and bins sleeping in the world all woke on the first step. Instead a prop joins when a moving car comes within 12 m, and leaves again once nothing has been within 32 m of it for a second, unless it has been knocked. Kept for good, traffic had brought 277 props into the world after 90 s, and the step had grown by a quarter.
- **A prop is anchored until a car reaches it.** A tall, narrow box on a slope tips over by itself once it can move. So a prop joins as a fixed body, exactly where it is drawn, as a mailbox on its post. It comes loose one physics step before a car's capsule reaches it, so the car pushes it. Loosened only once the car touched it, a fast or glancing hit found the car already inside the box, and Rapier pushed it out sideways: at 90 km/h, 0.6 m off the car's middle, the mailbox didn't move. Untouched props never move and stay in their batch of street furniture, so they cost no extra draw calls.
- **The player knocks nothing loose.** A person is a kinematic body to Rapier, so it can't be pushed back: walking into a mailbox laid it flat and shoved it 3 m. Walking past one now leaves it standing; one already down still gets pushed.
- **Each step gets its own move.** Rapier gives a kinematic body the whole move it is told of in one step. When the trial still kept its own clock, below 60 fps it ran two or three steps a frame with the whole frame's move in the first, and a car going 15 m/s at 15 fps threw a mailbox 50 m instead of 15 m. Rapier now steps inside the game's own steps, so each step moves a car only as far as the game's rules did in that step. One that is put far away (a respawn, *Gripen!*, getting out of a car) jumps there instead of sweeping across the village.
- **Measured** (`performance-analyst`, headless Chromium; "slowed" is the CPU slowed 4× as a rough stand-in for a phone, which leaves out a phone's GPU and network):
  - Rapier's file is 1.65 MB compressed and takes about 26 ms to load and start on its own (57 ms slowed). In the game it is ready about 2.5 s after the page's `load` event, behind the game's own start-up; the flag doesn't delay the first frame or Start.
  - Building the world took 66 ms (309 ms slowed) with the 2 m grid. With the grid ground the walls, 12,318 triangles, are most of what is left.
  - The physics step took 0.3 to 0.5 ms a frame (1.1 to 1.9 ms slowed) at Torget and on a drive, running three steps a frame in headless Chrome's slow frames. That was measured while the trial kept its own clock, as all of a frame's steps; the test hook's `rapier.frameMs` measures the same now, moving the cars and people into the world included, while `rapier.stepMs` is only the frame's last step.
  - Rapier's memory was 10 MB with the 2 m grid, 48 MB with the drawn mesh's triangles; the JS heap grows about 6 MB.
  - Traffic brings about 470 props into the world in a minute. A loose prop on screen costs about 1.3 draw calls (its mesh and its shadow).
  - The page with the flag off grows 3.8 to 4.5 KB compressed.
- **Drawn smoothly at any frame rate.** Physics steps at 60 Hz. A knocked prop or a target is drawn between its last two steps, as far as the frame is into the next one (`PhysicsWorld.drawnPose`), so on a 120 Hz screen it moves every frame, not every other one. It's drawn up to one step, 17 ms, behind Rapier.
- **Tunable while you play:** with `?dev`, the console's `tune` changes `physics.gravity`, `physics.prop-join-distance`, `physics.prop-respawn-time`, `physics.prop-respawn-distance` and `physics.props-kept` at once (`src/game/sim/physics-tunables.ts`), and `?tune=physics.gravity:3` sets one at load. These are the first numbers a sandbox mode would hand to players.
- **By eye:** a Volvo at 60 km/h throws a mailbox several metres, turning over. Traffic knocks over the odd mailbox too.
- **Fences (#401):** the panels of the picket and board fences round the plots (15 and 30 kg, 2.4 m each) and of the chain-link round industrial land (20 kg, 2.5 m, with its top rail) are props as well, boxes 0.1 m thick; a car knocks one off and the posts stay. Hedges and stone walls only slow a car down (ARCHITECTURE.md, Plots and driveways).
- **Bales and posts (#305):** the roadside posts (3 kg) and the silage bales (700 kg) are props too. A bale (1.5 m across, 1.3 m long) is a cylinder lying on its side, so it rolls, and `physics.roll-damping` (2 per second, on its speed across the ground and its spin, never its fall, so a pyramid's bales come down as fast as anything) makes it roll a few metres, slowly, rather than across the field: hit at 90 km/h, it rolls on 10 to 15 m. About a third of the rows are pyramids, 4 + 3 + 2 + 1 bales: each upper bale is anchored in the groove of the two under it, wherever the ground puts them. A car comes within reach of a bale by its distance across the ground, whatever the bale's height (`loosenAhead`), so a car at a pyramid's foot loosens the bales stacked above the ones it hits too, and the pile comes down at once; an upper bale out of the car's reach stays anchored until a knocked one touches it. A knocked upper bale goes back on its stand only with the bales under it, or once they are back.

## Found in step 4: shots through Rapier

- **The weapons ask one question.** What a shot can hit (`ShotWorld` in `src/game/sim/shots.ts`) gained an optional ray cast: what the line from here to there meets first. With both flags on, `src/game/sim/shot-physics.ts` answers it through Rapier (`PhysicsWorld.castSegment`), so each step of a shot is one ray cast instead of a check every 0.25 m, and the line of sight is one cast instead of 640. Without Rapier the weapons' own checks find the hit, unchanged. The ground as the game draws it still stops a shot or the line of sight wherever it comes before what Rapier's coarser ground or the cast meets: it is looked for every 0.25 m along a shot and every 1 m along the line of sight.
- **The people near the player are in the world**, as capsules of their size, moved where the game puts them, out to 260 m: past the 250 m where the crowd ends, so everyone a scope can see is there. Like the player, they push what is loose but knock nothing loose. One knocked down leaves, as the ragdolls have them. Out to 160 m, as it first was, that was 36 to 39 people at Torget; the crowd is at most 42.
- **A shot passes through the shooter and the car it was fired from**, until it first bounces, and hits other cars, people, walls, the ground and street furniture. A prop is a new kind of hit: it knocks the prop loose with the weapon's push, what its shot weighs times its speed (40 N·s for the pickadoll's). A pickadoll shot sends a mailbox over and only rocks a 120 kg street lamp; nothing splats on a prop, as the mark would hang in the air once it falls.
- **Props near the player join too**, within 40 m, anchored as before, so a shot meets one that no car has been near.
- **People don't keep props in the world.** A prop leaves once no car or player has been within 32 m of it, whoever stands beside it. A person can't knock an anchored prop loose, so one kept for them cost a body and did nothing, and with up to 42 people around the player, they would hold props joined all over the village.
- **Measured** in Node, against the real village with 42 people and 20 cars, 500 shots kept in the air: 0.55 to 0.6 ms a frame through Rapier, against 0.9 to 1.2 ms for the weapons' own checks. That was before the ground as drawn was looked for along each step, and before people joined out to 260 m. Not yet measured in a browser or on a phone.

## The shooting range

A place to try the weapons on targets that fall (#545): a round lends you the pickadoll, and in dev mode `give <weapon>` gives you any other. `?at=955.7,458,0.825` starts you on its firing line, in the left-hand lane, the 45 m one, looking down the range. It stands where Vrigstads skytteförening shot from 1949, opposite Hoåsen, south of Stockarydsvägen: on the strip, about 300 m long, that the economic map of 1953 draws through the forest, with the firing line at its south-west end, where the cart track from the road comes in, shooting north-east up the rising ground (`src/game/sim/shooting-range.ts`, drawn by `src/game/render/shooting-range.ts` and its grounds by `src/game/render/range-grounds.ts`).

- **Seven lanes, 4 m apart, one target each**, at 20, 70, 95, 115, 135, 150 and 45 m from right to left as you face them, the 150 m one in line with the flagpole on the backstop: from any lane, no board hides another. A target is a thin post with a 1 m board on top (the far boards larger, 1.22 m at 150 m, so each still looks smaller than the one before), its bottom edge 1.1 m up, a body in Rapier's world from the start: a hit knocks it over, and it stands up again 4 s later, once nothing stands on its spot (`tune set physics.target-reset-time 10`). Three more move: a running moose at 92 m, between two screens, and two low sliders at 27 and 52 m.
- **The earth banks**, the backstop at the strip's far end and a bank along each side of the lanes, are hills in the ground (`src/game/sim/range-hills.ts`), not boxes: you walk up them rather than through, a car or a motocross rides up a side bank's long end and jumps off, and Rapier's ground follows them, so a shot stops in them.
- **The pavilion** stands at the right-hand end of the firing line, on a levelled pad, as the club's cottage behind it does. Its walls and roof are fixed boxes in Rapier's world, so a shot stops at them, and its walls and the shooting bench along its open side are solid to the game's own collisions too: you take a gun from in front of the bench, or walk in through the doorway in the side wall and take it from behind. The club's cottage, the privy, the woodpile, the bench behind the firing line, the markers' pit and the moose's screens are solid the same way.
- **A round** (`gallery`, or E at the right-hand end of the firing line, beside the pavilion): 45 s in which any standing board scores the ring you hit (10 for the red, then 5, 3, 2, and 1 off the rings) times the range you shot from (×1 under 30 m, up to ×7 past 145 m), and falls; lit boards score double. A board lights only while it stands: one still down in its turn lights once it is back up, for what is left of the turn. The red flag is up while it runs. The best is kept in the browser.
- **Not yet:** more programs.

## Known limits of the trial

- **The raised ground comes in where a prop is knocked.** Rapier's ground is the terrain. The game's ground adds curbs, road lifts, bridge decks and floors, and Rapier gets it a 16 m square at a time, sampled every 0.5 m, only where it stands above the terrain: the square under a prop as it comes loose at once, the squares within 20 m one a frame after it, and only for a prop knocked within 150 m of the player. A square takes about 1 ms to build on a desktop, and 3 to 6 ms with the CPU slowed four times, and goes again once no loose prop lies within 20 m of it. A prop thrown further than 20 m, or knocked far from the player, lands on bare terrain, and a curb is a slope half a metre wide, not a step. The car and player shapes don't follow bridge decks either.
- **Skroten's yard is boxes.** Its fence, workshop walls, hut, containers, wrecks and heaps are in Rapier's world as upright boxes at about their drawn height (`solids` in `src/game/skroten-yard.ts`), the fence a panel at a time so its top follows the ground, and the workshop's door open under the wall above it. A row of wrecks is one box, so a shot can't pass between two of them, and a heap's sloped sides are square.
- **What you knock over stays down.** A prop knocked over by the car you drive, by your shot, or by a prop one of those set going stays where it lies, as a trail of what you did. So does a prop traffic knocked over once the car you drive runs into it, or you shoot it; a prop that a car or a moving target throws against the car you drive while it stands stays traffic's. Each costs a draw call or two, and keeps the props within the join distance of it (`physics.prop-join-distance`, 12 m) in the physics world, anchored, so only the last 40 stay (`physics.props-kept`); past that, the oldest go back as traffic's do, below. A target isn't kept: it stands up by its own rule.
- **Traffic's knocked props go back after 90 s.** Traffic knocks props over anywhere in the village, and each one down is a draw call of its own, two with its shadow. So a prop traffic knocked goes back to its stand, anchored and back in its batch, 90 s after it was knocked, once the player is more than 100 m from both where it lies and where it stood. That is distance only, not what the camera sees: walls aren't asked. It waits while a car or another knocked prop is on its stand, which, when that prop is one you knocked over, can be until `physics.props-kept` newer ones of yours send it back: anchored inside a car it would be thrown out when the car next moved. Props that lie on each other's stands go back together.
- **A prop pressed by a car never sleeps.** A mailbox that ends up under or against a car that has stopped stays awake for as long as the car stands there: Rapier doesn't let a body sleep while something presses on it. Each costs a little every step.
- **A hit slows the car, and does nothing else to it.** Rapier's cars are moved by the game and can't be pushed back, so the world adds up the force each car's props push back with, along its way (Rapier's contact force events), and the game takes that impulse over `physics.car-mass` (1500 kg) off the car's speed (`speedAfterPushBack`). It counts only the momentum the prop took, shared between the two as momentum is, so a prop pinned to the ground or a wall doesn't hold the car back. A 700 kg prop hit at 90 km/h takes the car down to about 61 km/h (25 · 700 / 2200 ≈ 8 m/s lost); a fallen lamp post, pushed along, costs it next to nothing. A prop that hits the car from behind doesn't speed it up. No damage yet, and every car weighs the same.
- **The file has no version in its name.** `vendor/rapier.mjs` can be cached for a few minutes past an upgrade.
- **Shots meet only the props that have joined.** Past 40 m from the player, a shot passes through a prop no car has been near.
- **Only a direct hit knocks a prop.** A grenade's blast throws people and shoves cars, but leaves the props standing.
- **Each ray cast that meets something allocates** a few small objects in Rapier's JavaScript: the aiming arc of a throw casts up to 64 times a frame.
- **People and the props near the player join for the weapons' shots**, which steps 1 to 3 didn't have: there the world held only the cars, the player and the props a car comes near.
- **People stand on the terrain** in Rapier's world, not on the curbs and floors the game draws them on: a shot at their feet can meet the ground first.
- **Every player downloads it.** The build (now `tools/game-vite.ts`) writes `vendor/rapier.mjs` into `dist/` and every PR preview, 4.3 MB (1.65 MB compressed), and the game fetches it once the page has loaded, so the game starts without waiting for it. Until it has loaded, or if it fails to, nothing is knocked over and shots use their own checks.

## Questions for the decision

- **Should a hit come back to the game?** Crashes (#40), damage and a star for wrecking a neighbour's mailbox all need the physics world to say what it hit, as the `knocked-over` event ARCHITECTURE.md names for the event bus (#367). Is that part of "keep"?
- **The same everywhere?** #510 asks that a hit never depend on the frame rate, and under multiplayer (#411) every browser runs its own world. Knocked props differ between players and with the frame rate today: fine while they are only for show, not if one can block a road or a shot.
- **Is traffic knocking props everywhere wanted?** They go back after 90 s out of sight. Measure how many props are joined and loose after ten minutes of play, not only after a short drive.
- **Measure what the decision needs:** on a phone, the load with the plain `.wasm`, the memory Rapier holds, and the step with the village's 80 cars.

## How we decide

- **Keep Rapier** if the shots fit #510's budget, the mailbox feels right, and the download is acceptable on a phone. Then #510 uses Rapier's casts instead of its own grid, and the crashes, the flying furniture and the falling people build on it.
- **Drop it** if the download or the frame time costs a phone too much, or if keeping its bodies in step with our arcade cars is a fight. Then #510 goes ahead as written, and collisions stay hand-written for now. Dropping it also takes `vendor/rapier.mjs` out of `tools/game-vite.ts`, with the dependency.

Either way, the numbers go in #54, and the decision replaces "No physics engine yet" in ARCHITECTURE.md (Decisions).

## Not in the trial

- Cars driven by physics: the arcade driving stays as it is.
- Falling people and ragdolls: those come after the decision.
- Replacing today's collisions: Rapier runs beside them.
- Multiplayer: Rapier gives the same results on every machine only with the same build and the same order of steps. We note what that would need, and that's all.
