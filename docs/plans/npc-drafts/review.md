# The cast and the hero battle: a review

A review of the work as it stands on 2026-12-06, by the `game-designer` (concept), `art-director` (style),
`technical-artist` (cheap visual gains) and `level-designer` (places) agents. Advice, nothing decided. The police are in
`police.md`.

## The concept

**What's strong**

- **The tell is the joke.** Wagge chugging a can, Conny puffing his cheeks, the EPA-traktor creeping at 30 km/h: the
  wind-up you read to dodge a move is the gag itself, so readability and humour cost one thing, not two.
- **Body plan D passes the solid-black test,** and the colour scheme is disciplined.
- **_Utslagen_, not dead,** with dance capped at 2 s, keeps a round warm without making it toothless.

**What's at risk**

- **The art is far ahead of play.** About 15 bodies drafted and 8 heroes planned, none in the game, none seen from the
  chase camera.
- **Nothing tells the teams apart.** A 4v4 team is one hero from each gang, so both teams wear the same four colours.
  The mode needs a team marker.
- **Orange on orange.** The hunting club's orange is nearly gegga's, so a splat vanishes on a jägare. In a mode built on
  hits, that's a blocker.
- **Every gang knocks you down.** Markslaget, Tutan, Rapen, Burken, Raggarrundan, Basdroppet and Snaran all knock down
  or shove, so the roles blur. Give each gang one verb nobody else has: the raggare shove, EPA move and silence,
  Jaktlaget reveal and burst, the pensioners root and heal.
- **Freddie is overloaded:** two families, damage and healing in one gun, an aura and the best ultimate. He'd be picked
  every round. Split his kit.
- **"A kit written once"** will strain: Motorhuven means nothing for an enemy fighting one player in the open world.
  Keep the moves everywhere, with numbers per context (the plan's open question 5).
- **No nods to real people or acts.** The EPA girl's was dropped in #977's review, and Freddie is a mix of raggare
  rock's stage characters, nobody real; keep it at none.

**What ties it together**

- **The counters as rivalries,** spoken in the lines, so the triangle explains itself with no text on screen: raggare
  against the EPA kids ("too young to drive"), EPA against Jaktlaget (the bass scares the elk), Jaktlaget against the
  raggare (who owns the gravel road at night); the pensioners scold everyone.
- **A place and an hour per family,** which the NPC plan's regulars need anyway:

  | Family | Where | When | One thing to do there |
  |---|---|---|---|
  | Jaktlaget | the field by Vrigstad Älgpark (x 1240–1500, z −300); the range on Skyttevägen by day | dawn | E on the hunting stand: binoculars over the field |
  | EPA-gänget | Tallåsen idrottsplats car park (462, 237): three EPA-traktorer nose to nose | after school | E on the speaker skips the song; the little brother copies you |
  | Raggarna | Vrigstad Värdshus car park (−480, −25), bonnets up | evenings | E on a car radio plays Freddie's song; every raggare nods |
  | Pigga Pensionärer | the bench by Vrigstad Kyrka's wall (−356, 0), walkers in a row | late morning | kyrkkaffe: a bun gives back a little health |
  | The kiosk keeper | the kiosk on Torget | always | her red cap through the hatch: the landmark across the square |

- **One bridge per family,** as Freddie is: EPA-lillebror idolises Wagge; the short hunter's coffee comes from the
  pensioners' thermos.

## The style

Today the people are cuboids in flat colour, cel-shaded, each with its own outline and one family colour. The
silhouettes are the hard part and they work. Three clashes, worst first:

1. **The people read as Minecraft or Roblox:** raw cubes, square black eyes, arms stiff at the sides. Borrowed identity,
   and it's what a player looks at in a crowd.
2. **A rough figure holding a polished gun:** the weapon drafts are bevelled and faceted; the hand holding one is a
   skin cube.
3. **Realistic cars beside cartoon people** matters least: the ink and the bands already pull the cars in. Leave them.

**Refinements, each nearly free**

1. **One head rule:** every adult head 0.27 × 0.29 × 0.27 m, a child's 0.30 m. A bigger head carries a face further.
2. **Warm faces by default:** brows 1 cm higher and shorter, a smile line on everyone (0.08 × 0.015 m, `#5a3a2e`),
   eyes 5 cm. A frown or squint only where the character needs it: today the cast scowls.
3. **Mitten hands:** 0.10 × 0.11 × 0.08 m, bevelled, a shade darker than the face, with a 2 cm cuff, and always holding
   or touching something. The hands are the crudest part now (the keeper's read as loaves).
4. **A sole stripe per family,** as the EPA gang's green: orange for the jägare, cream whitewalls for the raggare, lilac
   for the pensioners. At chase-camera height from behind.
5. **Posture per kind:** the pensioner 12° forward (the README says stooped; the render isn't), the jägare 4° back with
   the belly out, the EPA gang's heads 3 cm forward, Wagge's chest up. Arms 1 cm off the torso. The biggest charm gain
   here, at zero triangles.
6. **No blank panels:** Wagge's tee, Conny's belly and the keeper's apron get a 3 cm hem band a shade darker; Conny's
   belly juts 12 cm past his chest, so it reads as a belly, not a sign.
7. **White, dark and stripes:** cream `#efe9dc`, never pure white; large dark areas no darker than `#3a3d44`, so they
   stay off the ink; family stripes at least 6 cm wide (the EPA gang's 2 cm stripe vanishes at 20 m).
8. **Brass is not gold:** matte brass `#a8843f`, at most two brass parts on a non-legendary weapon; the tier-3 guns
   read as gold today.

**Applied in the drafts:** warm faces (2), mitten hands (3), a sole stripe per family (4) and the dark floor (7), with
the technical artist's grime from above (below, 1). Posture, the head rule, the blank panels and brass are not. Two
costs to judge: the floor lifts Wagge's black quiff and every black shoe to a dark grey, and the mittens leave the long
forearms (the farmer's, the keeper's on her counter) as they were. Before, then after:

![Before](refine-before.png)
![After](refine-after.png)
![Before](refine-before-plain.png)
![After](refine-after-plain.png)

**A bolder direction: cut blocks.** Let every box taper, a scale at its top and bottom: legs 20% narrower at the ankle,
Wagge an inverted triangle, Conny a pear, heads narrower at the chin. Still 12 triangles a part, and the ink follows
the mesh. It ends the Minecraft read in one move and gives the people the weapons' garage-made faceting. About a day or
two in the box builder; sketch it on Wagge, Conny, the jägare and the EPA girl first.

**Sketched:** the workbench's Edges switch has **Cut blocks** (`?edges=cut`) for every person, tapered across only
(x), so a face, a vest and buttons stay flat on the part they sit on. Legs and arms 20% narrower at the bottom, heads
12% at the chin, and a torso per kind (`TORSOS` in `people-model.ts`): Wagge an inverted triangle, Conny a pear, the
jägare's belly. Boxes, then cut blocks:

![Boxes](cut-blocks-before.png)
![Cut blocks](cut-blocks.png)

Subtle at these numbers on purpose; each is one value to push. Not checked: the ink's crease angle on the tapered
edges, from the chase camera.

**Off in the renders now:** the dog reads as a goat (stilt legs, square muzzle); the pram as a stove on legs; the
farmer's hands on her hips as shoulder pads; the night keeper's coat is near-black, not the brown-grey the README says;
the rhubarb's red stalk sits mid-chest, against the no-red-at-the-chest rule; the PNGs of the child are stale (yellow,
the code says sky blue).

## Cheap visual gains

From the `technical-artist` agent, best value first. Changes made only to the vertex colours work on both renderers at
no cost per frame. A shader change has to go into `ToonStyle`'s toon copy, or people lose their bands, and needs a
WebGPU port too.

1. **Grime that follows light from above,** not chance: top faces ×1.05, faces looking down ×0.75, sides from ×0.85 at
   the feet to ×1.0 at the head, ×0.8 under a brim or a vest (the bevel's covered-face search finds these), and faces
   looking down tinted 8% towards the ground fill `#9aa58a`, as the houses get. Ties the people to the world more than
   anything else here.
2. **Floor the dark cloth at `#3a3d44`** when a person is built; eyes stay ink-black.
3. **Ink people only within 30 m** (20 m on touch): past that, the lines on 30-odd boxes make a smudge. Saves 3 draw
   calls a person.
4. **Three levels of detail per kind,** built once: as drafted under 12 m; no face plates or props under 4 cm to 40 m;
   about 7 boxes and no ink beyond.
5. **A blob shadow sized to each body:** longer for the pram and the walker, wider for the jägare's dog.
6. **Movement from transforms only:** a 2–3 cm bob at twice the step rate, ±2° roll with the stride, a lean into turns.
7. **Warm the shared neutrals 8%** towards the houses' daylight.
8. **A rim light** for backs against the sun and at night: about 4 instructions a pixel, the only one with shader work.

**Costly in a crowd:** grime varied per person (no shared geometry), bevelling at spawn (do it once per kind), every
extra mesh (2 draw calls each), and parts under a pixel wide at 20 m (poles, straws): thicken to 4–5 cm or drop them
past 12 m. The grime's seed is `kind.length`, so the jägare and the farmer share their noise.

## Fun to add

| Idea | Size |
|---|---|
| Knockout birds per family: tiny elk, little EPA-traktors, music notes for Freddie | S |
| Rival barbs when rivals meet: Wagge to EPA-lillebror, "Ska du inte vara i skolan?" | S |
| A victory dance per family on the dance emote: raggare bugg, EPA headbang, the pensioners' foxtrot | S |
| Gegga stays on a hero all round: a scoreboard you can see | S |
| Training dummies are villagers with a "Träningsdocka" sign; the farmer comments on your aim | S |
| A raggarbil sunk off Slättsjön's jetty, aerial and fox tail out of the water; swim out for a line from Wagge | S |
| Pigga Pensionärer on benches round the point, clapping big plays and tutting at misses | S–M |
| _Korvpausen_: in overtime the kiosk hatch opens; the first hero there gets a heal and a korv | M |
| _Raggarrundan_ on Friday nights: raggare cruise Torget, an EPA-traktor at 30 km/h holds up the line, pensioners complain, Bygdepolisen patrols | M |
| A drag race on Esplanaden's 390 m straight, against a raggare from the Värdshus, for a garage weapon | M |
| A turf clash at Skroten when the EPA gang and the raggare buy from Plåt-Pelle at once; tests Skroten as a map | M |
| An elk wanders onto the point on Skroten: Jaktlaget go quiet, everyone else gets shoved | M |

## Next, in order

1. **A one-page check of the kits before more art:** one verb per gang, Freddie split, a team marker, the orange
   clash settled.
2. **A training yard with two heroes,** Tvåvåningsraggarn against EPA-lillebror, no network. Ask "Did you see what hit
   you?", and judge the bodies from the chase camera in the game's light while there.
3. **The families at their places in the open world,** as regulars with one reaction each: the cast playable now, the
   look tested, and a home for the police event and Raggarrundan.
