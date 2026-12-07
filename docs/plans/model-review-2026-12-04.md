# Review: the weapons, people, props and the workbench

A review of the 3D model work as of 2026-12-04, by three of the repo's agents (`art-director`, `threejs-specialist`, `game-designer`), with each claim checked against the code. It covers the stack of draft PRs from the weapon drafts ([#868](https://github.com/OliverRomhagen/vrigstad-joyride/pull/868)) up to the people's poses ([#1021](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1021)), the workbench plan and its revision ([#1014](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1014)), the builds plan ([#918](https://github.com/OliverRomhagen/vrigstad-joyride/pull/918)), and what is in the game on `main`. Nothing was played; the renders were judged from the drafts' PNGs and the code.

## In short

- **The vision is one, but it lives in four places.** `game-design.md` says "LEGO charm with Borderlands excitement". The drafts add makers, families and builds from parts, and the workbench plan adds one list of every model. No single doc ties them together, and `game-design.md` mentions none of the four.
- **It doesn't look like one game yet.** The people, the animals and Skroten share one look: hard boxes, flat earth colours, one mesh with colours painted on. The weapons are a second look: rounder, glossier and brighter, drawn on a page with its own lighting.
- **The foundations hold for looking at models, not for a crowd.** The first thing blocking 30–50 posed, armed villagers is how the ink outlines are drawn, not the triangle count.
- **Lots of drafts, nothing in the game.** There are about 30 weapons, about 20 villagers, 4 effect styles and 3 plans. Only the weapons lab has reached the game.

## Decided after the review

- **The outline pass comes first.** Drawing the outlines in one pass over the whole screen is settled before more villagers are drafted, since the rig, the weapon sockets and the crowd's budget all depend on it.
- **A weapon tier is a default build of swappable parts, none strictly better.** The weapon README's table, its "To decide" and the brawlers draft get reworded to match.

## How it ties together visually

1. **Bright colour is meant to mean ammo, and the weapons break that.** Gegga's six colours are bright "so nobody reads it as blood" (`src/game/sim/ammo.ts:53`). Several maker colours sit almost on them:
   - the hunting club's orange (`#f07a22`), the twine (`#ff6a13`) and the slow-vehicle triangle (`#ff6a2a`) are close to gegga's orange (`#ff7a1a`);
   - the EPA green is close to gegga's green;
   - the kiosk yellow is close to gegga's yellow.

   So a hit on a jägare disappears into the vest. The drafts toned down the flames for exactly this reason and nothing else.
2. **Pink means three things, and one of them is a balaclava.** Dans ammo is `#ff5fd2`. The EPA girl wears the same pink as a balaclava, and the whole gang has pink soles. A dans hit on an EPA member won't show.
3. **The weapons will lose their metal in the game.** The game shades chrome, glass and lamps differently from paint, and it picks which by the material's name or metalness (`src/game/render/toon-style.ts:75`). A draft weapon is one mesh with its colours painted on, so in the game its gold, chrome and brass all get the plain paint shading. Gold leaf already reads as mustard, close to the kiosk yellow.
4. **Black hides who made a weapon.** Six of the ten workshop builds have a near-black body, at the same colour as the ink outlines. The people drafts were already told to lift dark areas to about `#3a3d44`. The weapons never got that note.
5. **Boxes against cylinders.** People and animals are hard boxes. The weapons use 6–14-sided cylinders and spheres. The game draws an ink line on every edge sharper than 34°, so thin hoses and legs will get a line along every facet. In `tier-2-hand.png`, a raw box arm holds a smooth gun.
6. **Raggarna's people and weapon share nothing.** The people (Wagge, Conny, the raggarbrud) wear cream, denim and fox-rust. Their weapon, Kassettbandaren, is black lacquer, chrome and flames. The other makers do carry across: Jaktlaget's orange and green, EPA's black and green, the kiosk's red and yellow. The docs also disagree on where Raggarna live: the weapon README says Moheda, later; the people drafts put Wagge in Vrigstad now.
7. **No written scale rule.** People are life size, birds are 1.4–1.5×, pistols about 2× and fotanglar about 3×. Each choice is fine on its own. A rule would make them consistent, for example: people, cars and buildings real size; anything handheld or smaller than 0.3 m drawn at 1.5–2×.
8. **The in-game crowd still wears the banned red.** The drafts ban a dark red at the chest because it reads as blood. The game's shirt list still has it (`#8c1c1c`, `src/game/pedestrians.ts:20`).

## Foundations

1. **The ink outlines block a crowd.** The game gives every inked mesh its own set of outline lines as a child object (`addInk` in `src/game/render/toon-style.ts`). So no instancing or batching works, because they would draw the meshes without their lines.
   - **Today:** a pedestrian is 7 draws. The crowd is capped at 42 (`src/game/pedestrians.ts:14`), so about 290 draws.
   - **With the poses spec:** about 15 draws per villager, and up to 5 more for a held weapon. 50 armed villagers would be about 1,000 draws.
   - **The fix:** draw the outlines in one pass over the whole screen instead of per mesh. [#502](https://github.com/OliverRomhagen/vrigstad-joyride/issues/502) (open) proposes such a pass for an ink style; it would need to become the game's outline, not only a style. Under WebGPU it is a post-processing pass with no shader patching. Once outlines don't need their own meshes, BatchedMesh (many different meshes in one draw) works on both renderers.
   - **Triangles are not the problem:** the drafts are 300–660 each.
2. **There are four ways to build a person, and none of them is shared:**
   - the pedestrian (body plus two legs);
   - the player (arms, with the pose code hard-wired to the right arm);
   - the ragdoll (six boxes of its own, so every villager falls as the generic box person);
   - the drafts (everything merged into one mesh, which can't pose).

   The plan's limb list has four limbs. The poses spec ([#1021](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1021)) has seven, with forearms and elbows. Pick one before more villagers are drafted.
3. **The workbench plan's contract has two thin spots.**
   - **The hand point on the model entry won't work.** A fixed point on the entry is lost as soon as the arm moves. Each built copy should hand back its own attachment points, which move with the limb they sit on: a right hand, a left hand, a hip.
   - **The grip needs a turn and a second hand,** not only a point. Weapons are already modelled with the grip at the origin; what's missing is how the gun turns in the hand, where the other hand goes, and its rest pose on the shoulder.
   - **The budget should count draws,** not only triangles, since draws are the real cost.
4. **The plan is behind the code in two places.**
   - It says both draft pages copy their own look. The villager workbench already draws with the game's real renderer set-up, lights and shading; only the weapon page still has its own copy (`docs/plans/paintball-pistol/preview.html:172`). That copy has dimmer lights, no tone mapping, one shading ramp for every material, and ink that flickers into faces.
   - It calls the ink's WebGPU port ([#895](https://github.com/OliverRomhagen/vrigstad-joyride/pull/895)) future work. It has merged.
5. **Moving drafts into the game:**
   - **Clean:** `pickadoll-model.ts` and `people-model.ts` are three.js and box data, and move into the render code as they are.
   - **Not clean:** `workshop.ts` works out a weapon's numbers and builds its mesh in the same function. The numbers have to become plain data, as the builds plan proposes.
   - **Undecided:** the effects are 3D stickers in the drafts and DOM over the canvas in the plan.

## Concept and where it's going

How each strand ties to the core loop (driving, chases, the police, the village), strongest first:

- **Builds:** the strongest tie. Skroten's garage already upgrades cars by the same rule, with prices and a menu.
- **Weapons:** half tied. They fire from a car, and the fotanglar pop police tyres. But shooting a villager never adds a star, while knocking one over with a car does, so weapons have no stakes.
- **People:** strong characters on paper. In the game the crowd still rolls random shirts. The brawlers draft would add a fighting loop that touches neither the police nor the chases.
- **Workbench:** tooling, so it needs no player-facing reason.

The likely next three steps:

| Step | What blocks it |
|---|---|
| The model list and a shared turntable (step 1 of [#863](https://github.com/OliverRomhagen/vrigstad-joyride/issues/863)) | Almost nothing: the categories and the id scheme |
| The first real gun in the hand, replacing the dark box | How a weapon names its model (the first of a kind); hand points and grips; the metal shading (above); what a tier means (below) |
| Builds as the foundation (the car upgrades rewritten as parts, no change for players) | The open questions in the builds plan; the inventory ([#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713)), which already blocks six issues; moving every car to Rapier ([#789](https://github.com/OliverRomhagen/vrigstad-joyride/issues/789)) |

Villagers in the game need the outline pass and one way to build a person (Foundations, above). Weapons out of the lab need the inventory, prices and the first quest. Their sound waits on its stories.

## Holes in the docs

- **"Tier" means three things.** Decided after the review, above: a tier is a default build of swappable parts, none strictly better. The same weapon README's table says "a tier only makes it better", the brawlers draft says each tier trades speed for weight, and the README's "To decide" still asks whether tiers are upgrades at all.
- **The comic layer is planned two ways:** DOM in the workbench plan, 3D inked stickers in the drafts. One has to go before the speech bubbles ([#213](https://github.com/OliverRomhagen/vrigstad-joyride/issues/213)) set the shape.
- **Freddie För Tusan** is described both as invented and as a nod to a real person. Settle which before he ships.
- **Children:** nothing yet stops a car ragdolling a child. That needs a rule before any child model goes in.
- **The drafts depend on each other:** the people workbench only shows weapons when the weapon branch is merged in.
- **Scope:** the backlog review of 2026-12-02 says "land work before starting new". This stack is drafts on drafts.

## Wins being missed, cheapest first

1. **Fix what colour means.** It costs no triangles:
   - deepen dans to a raspberry, about `#c2287e`;
   - move the EPA girl to the gang's green;
   - pull the twine and the slow-vehicle triangle's orange to about `#c4561e`;
   - drop `#8c1c1c` from the crowd's shirts;
   - lift the black weapon bodies to about `#33363c`, and let each maker's trim carry who made it.

   Gegga is then the only bright thing on screen.
2. **Make dans a dance.** Today a hit villager only spins and hops (`src/game/pickadoll.ts:1317`), while the player has a real dance pose (`src/game/render/player-pose.ts:52`). Even without separate arms, a side-to-side sway, legs swinging opposite each other and one music note overhead would read as dancing.
3. **Put dans in the chase.** A dancing police officer can't arrest you, and a dancer sets off people nearby. That gives you an easy chain of events and an escape gadget in one, and it ties the weapons to the police.
4. **Make shooting count.** Shooting a villager costs a star, as knocking one over does. Graduate the fotanglar first: they already pop tyres and need no hand pose.
5. **Show the families now.** Give the existing box people each family's colour, such as the blaze-orange vest, instead of random shirts. The village then reads as families long before the new bodies ship.
6. **Lift the villager workbench's drawing code into a shared turntable** and delete the weapon page's copy. That is most of the workbench plan's step 1, already written.
7. **Split each held weapon into a paint mesh and a metal mesh,** with the metal one named so the game shades it as metal. It costs one extra draw per held weapon.
8. **Give each maker one part shared by its people and its weapon:** a fox tail and a cream grip for Raggarna, the dog's orange collar as Jaktlaget's twine.
