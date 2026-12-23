# The village's people: drafts

Rough sketches of three ways to refine the people, beside today's, to talk about before any of it goes into the
game. Nothing here is decided. Each shows the same four kinds of villager, the classes the style discussion
proposes ([#919](https://github.com/OliverRomhagen/vrigstad-joyride/pull/919)): a jägare, an EPA-raggare, a raggare
and a Jönköpingsbo.

**Today:** seven boxes in flat colours, about 86 triangles, one mesh.

![Today's people](people-now.png)

**A · Tidier boxes:** the same boxes and size, with shoes, hands, a face (eyes, brows, a nose) and one thing each
kind wears that nobody else does: the hunting club's orange vest and cap, a backwards cap and an energy drink, a
quiff and rolled-up jeans, glasses, a scarf and a coffee to go. About 300 triangles.

![A: tidier boxes](people-a.png)

**B · Toy figures:** toy proportions, as in the LEGO games: a big round head with a drawn face, short legs, a
tapered body, round hands and hair as one piece. It reads by its outline from far off; the round parts cost about
1,500 triangles.

![B: toy figures](people-b.png)

**C · Pixel skins:** today's boxes, the head a little bigger, painted with pixel art instead of flat colour: an 8×8
face and a jacket with its details, drawn with no smoothing, with a little noise in every pixel so it reads as cloth.
As cheap as today in triangles (72). Here every face has its own small texture; in the game every villager would
share one atlas, so they stay one material.

![C: pixel skins](people-c.png)

**D · A body each:** what A to C leave alone, as every kind keeps today's one body. Here each kind has its own
height, width and outline, from the `art-director` agent's proposal, and a pensioner and a child join the four:

- the child: 1.14 m, a big head and a backpack
- the jägare: 1.85 m, square with a belly and a wide hat brim
- the EPA-raggare: 1.76 m, thin, with the hood up
- the raggare: 1.95 m, broad shoulders and a quiff
- the pensioner: 1.60 m, stooped behind a walker
- the Jönköpingsbo: 1.90 m, narrow in a long coat

Each has one colour nobody else wears. Between 10 and 39 boxes each (the jägare with his dog and face is the most, 468 triangles). Triangles are cheap; draw calls are what count: the game draws a person as a body and two swinging legs, each with its ink lines, and a shadow blob, about 7 draw calls, and the props and the dog stay in the body so it stays at that.

![D: a body each](people-d.png)

### Charm

Each kind has one signature thing, and a family is told by a colour only it wears: orange for the hunting club,
green and white trainers for the EPA gang.

- **The EPA gang goes about in threes:** the tall one, a girl in a balaclava in the gang's green, and a little
  brother on the child's frame who copies the big one, cap on backwards and a size too big, a green can of soda.
  Dark hoodies, one green stripe each, and spotless white trainers: the grime leaves those clean, that's the joke.
- **The jägare's jämthund** stands at his heel: grey, pricked ears, the tail curled over its back, the club's
  orange collar with a GPS box.
- **The rest:** a fox tail on the raggare's belt, as on his car's aerial; rhubarb in the pensioner's basket; a bag
  of polkagris from Gränna for the day-tripper from Jönköping; a stick taller than the child.

![The EPA gang](people-d-epa-girl.png)
![The jägare and his dog, beside the child](people-d-jagare.png)

**The raggare's pair:** a raggarbrud rides in his passenger seat, 1.86 m to the top of her backcombed hair. His
cream tee under a cropped leather jacket, his turn-ups, a headscarf the rust of his fox tail, and cat-eye sunglasses
of her own. Light on top over dark for him, dark over light for her, so the pair tells apart in grey too.

**Wagge and Conny:** the tall raggare has a sidekick, Conny, 1.70 m with a mullet: a pear where Wagge is an
inverted triangle, wide at the hips with the belly out front, his cream tee riding up over the belt, and a denim vest
that won't close over it, with the rust fox of Wagge's tail sewn on its back, where the chase camera sees it. The
nicknames wink at Ronny & Ragge without using their names or likeness.

![The raggarbrud, Wagge and Conny](people-d-raggare-brud.png)
![From behind: the rust ties the three together](people-d-back-side-raggare-brud.png)
![Side-on, in solid black](people-d-silhouette-side-raggare-brud.png)

**The pensioners' couple, from a made-up village club** (*Pigga Pensionärer i Vrigstad*, the art-director's
suggestion; no real organisation's name or badge): matching lilac windbreakers with a cream band and a pin. She rolls
behind her walker; he walks upright with poles, a flat cap, and a thermos in his rucksack whose cup is the blue of her
walker.

![The pensioners' couple](people-d-pensioner.png)

### Ordinary villagers and the kiosk keeper

A street of only families reads as a theme park, and the families stand out only against ordinary people. Three plain
villagers wear shared neutrals and no family's colour: a jogger, the thinnest in the village, fists up and a reflex
on his zip; a mother upright behind a big Swedish pram with a sheepskin spilling over its edge; a farmer in a
blåställ, hands on her hips and a straw in her mouth. The jogger has a second skin tone, so the village isn't one
complexion.

The kiosk keeper wears the kiosk's own colours on her head, its roof's red as a glossy cap and its sign's yellow on
the brim, so she reads through the hatch from across Torget, with the korvtång up. She stands behind the kiosk's open
hatch in the game (#1521).

![The ordinary villagers and the kiosk keeper](plain.png)

### Faces

One face kit for every head, sized from its box, so a new body gets a face with nothing placed by hand: two eyes, two
brows and a nose, and a mouth, glasses or a grin only where a kind's character needs one. Wagge raises one brow and
smirks, Conny grins, the jägare squints into the wind, the old man has bushy white brows, the EPA gang look bored.
2 to 6 boxes a face.

![Faces](faces-a.png)
![Faces](faces-b.png)

### Short adults, and children who step aside

A car can knock over anyone in the village today, and a child ragdolled by a car breaks the game's tone. **Decided:**
both. Short adults keep the range of heights across the crowd, and the children stay, but always hop onto the
pavement, so a car never hits one. The step-aside rule is the pedestrians' code, not in these drafts. Short is
only height and a smaller frame; each has adult proportions and a grown-up's job in their family, never a joke about
size. In the gang, a 1.50 m lad with a speaker on his shoulder; in the hunting club, a 1.48 m woman with the coffee,
binoculars, an orange cap with ear flaps, and her seat pad on its elastic for the morning on the stand.

![The children](kids-pair.png)
![The short adults](short-pair.png)

### Colour

One scheme ties the cast together:

- **Shared neutrals** never mark a family: skin, denim, dark cloth, cream, earth browns.
- **One signature colour per family,** on a part big enough to read at 20 m, worn by every member: blaze orange for
  the hunting club (the vest, the hat band, the dog's collar), green and white trainers for the EPA gang, the cream
  tee over dark for the raggare's pair, lilac windbreakers for the pensioners' club.
- **One small echo** that ties a group together up close: the raggarbrud's headscarf is the rust of his fox tail;
  the old man's thermos cup is the blue of her walker. The EPA gang has no second colour: its green comes back on
  the girl's balaclava, all three's soles, the tall one's drawstrings and the kid's cap brim.
- **People are a step duller than gegga,** so the paint is always the brightest thing on screen, and no dark red
  sits at a person's chest or neck, where it would read as blood beside the pink-red gegga: the Jönköpingsbo's scarf
  is Vättern teal for that reason.
- **Gold is only for legendary weapons:** metal on a person is steel or chrome.

The hunting club's orange (`#f07a22`) is nearly gegga's orange (`#ff7a1a`, `src/game/sim/ammo.ts`), so a splat on a
jägare would vanish. Changing the ammo's colour is a decision outside these drafts.

### Grime

Wear and dirt are painted into the vertex colours once, when a person is built, as the weapon drafts' workshop does
([#868](https://github.com/OliverRomhagen/vrigstad-joyride/pull/868)): mud rises from the ground to a height each
kind has (the jägare and the child to the knee, the man from Jönköping barely a speck), and every face is a shade
lighter or darker than its neighbours, so flat colour reads as worn cloth. No texture and no shader of our own, so it
draws the same on WebGL and WebGPU and costs nothing per frame.

### Softer edges: a reference, not decided

How the box people and the game's realistic cars come together is decided once the people are in the game. For
reference, the workbench's **Edges** choice (`?edges=bevel`, shown only for the people) bevels the heads, hands and
shoes of every person of D: one flat cut along every edge and corner, only where the eye reads a person as blocky (the
head, every skin-coloured part and whatever stands on the ground). Parts under 4 cm (a face's plates, straps) stay
sharp, and so does an edge where another part sits on its face, so a head meets its hat or hair square and a shoe its
trouser leg, with no notch under them. About 1.4 times the triangles (the jägare 468 to 662). It needs refining in
places. Rounding every part was tried and dropped: softer still, but 19 times the triangles.

More detail up close, the other half of option 2, isn't drawn.

![The jägare, bevelled](bevel-jagare.png)

### The kiosk keeper after dark

The night side of the keeper from #717, who sells you your first puffra from under the counter. A hood alone would hide
the red cap, which is how you know her, and swallow her arms, so the hood goes up over the cap: its red front, the
price sticker and the yellow brim poke out of it, framing a face that squints and talks out of the side of its mouth.
One arm holds a long brown-grey coat open like a wing; its lining is the kiosk's yellow, hung with what she sells after
dark: lotter, a korv, and a puffra with the kiosk's biggest price sticker. The other forearm lies across the counter.
Square by day, one wing by night. The coat is a lifted brown-grey, not near-black, so the game's darkest light band
doesn't lose it in the ink. From the `art-director` agent's design, its second round.

Both keepers stand behind a stand-in counter in the workbench, as they're only seen through the hatch: without it the
day keeper's forearms, lying on the counter, read as stubs pointing at you.

![The kiosk keeper by day and after dark](kiosk-keeper-day-night.png)

### Freddie För Tusan

The raggare's legend: a tribute to Småland's raggare rock, invented, with none of a real singer's name, face or lyrics.
A retired rocker who played every raggare meet in the 80s; the raggare quote his songs without knowing who wrote them.
He joins two families: the raggare's cream tee under a black leather jacket, Wagge's turn-ups and the quiff Wagge
copied, and Pigga Pensionärer's lilac windbreaker knotted round his waist. Where the club has walkers, he walks with a
chrome mic stand, the mic still at mouth height and a fox tail tied to its clip, and he's the one armed raggare:
Rock-Rullen, a six-shooter in his free hand that fires his song. Reading glasses pushed up on the
quiff, over sunglasses worn at night. Under Raggarna and Special NPCs. He is a mix of the stage characters raggare
rock is full of, and nobody real. From the `art-director` agent's design.

![Wagge, Freddie För Tusan and a pensioner](freddie.png)

### Polisen

A faction, not a gang: Konstapel Donk and Konstapel Dunk before the stars (a wink at Kling and Klang),
Bygdepolisen at one star, Värnamokonstapeln at two, the same in a helmet with a shield at three, Bygdestyrkan for raids,
Landsfiskalen for unpaid fines, and P-vakten, who wishes he were police. A peaked cap wider than the head and a lime
vest with blue checks: a pattern, not one colour. Crooked, in the details. Their design, the ladder, the modes and the
lines are in [police.md](police.md); a review of the whole cast and the hero battle is in [review.md](review.md).

![The police](police.png)
![The old guard, the raid and the law machine](police-classic.png)

### Kaparen

A player character, not a villager: a stealth sniper who left Jaktlaget for the woods, in a hooded camo cape with the
club's Älgstudsare blacked over on his back, beside the game's Husqvarna in camo with a pirate flag on a speedway whip.
Bone white is his colour. Who he is, his gear and how he could come into the game are in [kaparen.md](kaparen.md).

![Kaparen beside his crosser](kaparen.png)

### Plåt-Pelle and Bulten

Skroten's pair, before and after the `art-director` agent's review, and now in the game. Before, Pelle was a
pedestrian's body in blue overalls, so he read as a passer-by, and Bulten's red collar was hidden inside his head.

- **Pelle is the yard's boss,** sizing up your car: arms crossed over a belly, work boots, a big grey beard and a
  welded patch on one knee in Skroten's orange, and a patch in Skroten's orange on the front of his cap, a stand-in for the yard's logo.
  He is built by the cast's builder, as the kiosk keeper is
  (`src/game/cast/plat-pelle.ts`), with a squint and one bushy brow up, and oil to the shins.
- **Bulten stops looking like a goat:** shorter legs, a bigger head and nose, and whiskers instead of a chin beard.
  His collar sits below his jaw, wider than his head, so it shows from every side, with a brass nut for a tag
  ("bulten" is the bolt). The builder makes only people, so his boxes are his own (`src/game/yard-dog.ts`), but he
  gets the cast's shading and mud to the belly.
- **They read as a pair:** red is their household's colour, on his cap and his dog's collar and nobody else's, and the
  owner's beard is the grey of his dog's.

Whether Bulten gets the ink outline in the game is a choice for every animal at once, as the cats have none either.

![Plåt-Pelle and Bulten in the game](skroten-pair.png)
![Plåt-Pelle, close up](skroten-draft.png)

### Every car, and the game's props

**In context** has a street scene for every car the game has (each GLB in the vehicle registry, and the tractor the
game builds in code), with a few of the game's street props along the kerb: a lamp, a bench, a bin, a mailbox stand
and a silage bale. **Props** shows each piece of street furniture on its own, or all of them in a row. The game's
other props (the kiosk, Skroten's workshop and yard, the shooting range, the trees) aren't in it yet: most are built
inside their scenes' classes and would need exporting from the game's code first.

### EPA-gänget as a crew

**Scenes → Crews** stages EPA-gänget by their gang EPA as the crews experiment (`?lab=crews`) has them: the Duett's
GLB through the game's own car code, in the crew's paint, stripes and parts, the bass box on its bed among them.
`crew:hang` has the three in the arc behind its boot and `crew:board` halfway to their doors, both placed by the game's
own crew rules (`src/game/sim/crews.ts`), so they show where the game puts them. `crew:cannon` is the gang turned on you
once you shoot or ram their EPA: the other two still in the arc, and the DJ up on the bed behind the box's handlebar,
stood on the box's own spot for its gunner with the box turned towards you, as the game draws them. `crew:tailgate` is
a pose the game doesn't do yet: the girl on the tailgate beside the box, the tall one leant on the corner and the DJ,
his speaker set down, stood back to listen. `&yaw=-50&pitch=30` looks at them from behind the car.

### Plåt-Pelle in the gritty look

Skroten's owner modelled in Blender as Wagge and Conny are (`blender/plat_pelle.py`, with their kit), shown in the
gritty look on `gritty-people.html` (the Plåt-Pelle view): the game's Pelle (#1152) as a man, not boxes. Stocky with his
belly out front and his arms crossed on it, a red work cap with a flat front and an orange patch where his
yard's logo would go (a round red cap with a white badge read as a famous plumber), a blåställ with oil
where he wipes his hands and a cream name tag on his chest, a full grey beard in his dog Bulten's grey, darker brows with one raised, a welded patch in
Skroten's orange on his left knee, and work boots. One mesh, 4.5k triangles, no weapon. Not decided, not in the game.

![Plåt-Pelle between Wagge and Conny, in the gritty look](gritty-pelle.jpg)
![Plåt-Pelle close up](gritty-pelle-head.jpg)

## The two tests

A cast should pass two tests: in solid black, each kind is told apart by its shape alone; in grey, by its light and
dark parts. A to C fail the first: their four villagers have one outline.

![A in solid black: four of the same shape](people-a-silhouette.png)

D passes it, from the front and side-on, where the hat brim, the hood's cap, the quiff, the belly and the walker
stand out:

![D in solid black, from the front](people-d-silhouette.png)
![D in solid black, side-on](people-d-silhouette-side.png)

In grey, A's four differ mostly in their small details; D's read top to bottom as different patterns of light and
dark:

![A in grey](people-a-gray.png)
![D in grey](people-d-gray.png)

## Turn them yourself

Without a checkout: a PR that has these drafts and a preview (a `feat` title or the `preview` label) carries the
workbench too, at `workbench/preview.html` under its preview link; the preview's comment links it. With one:

```sh
pnpm exec vite --config docs/plans/npc-drafts/vite.config.mjs
```

Then open <http://localhost:5198/docs/plans/npc-drafts/preview.html>: a workbench, as the weapon drafts have
([#868](https://github.com/OliverRomhagen/vrigstad-joyride/pull/868)). The menu on the left groups the cast: the
whole cast, the families (Jaktlaget, EPA-gänget, Raggarna, Pigga Pensionärer) one by one or together, the special
NPCs (the kiosk keeper, and Plåt-Pelle as the game draws him today), the regular crowd, the earlier sketches, and the
weapons on their own. Picking one swaps it in place; drag to turn it. The switches on the right put a weapon in the
hands of those whose story gives them one (decided: the hunting club, the EPA gang, the day keeper's hagelbössa,
and Freddie's six-shooter, the one raggare who's armed; the night keeper's puffra hangs in her coat), turn everyone side-on, run the silhouette or the grey test, and pick the
edges.

The weapons come from the weapon drafts (`docs/plans/paintball-pistol/`), which the page imports directly. `?model=` opens one thing (`p:jagare`, `g:epa-girl,epa,epa-kid`, `w:d2`,
`pelle`), `?armed`, `?side`, `?test=silhouette|gray` and `?edges=bevel|cut` set the switches, and `?yaw=20&pitch=8` holds one view. The
page draws them roughly as the game does (the cel shading's bands and ink lines), with its own light.

## Not done

- Not seen at the chase camera's distance or under the game's light.
- No animation: B's arms and C's textures would each need the walk checked.
- The props in a hand (the can, the coffee) are part of the body; in the game they would follow the arm.
- D can take A's faces, or C's pixel skins: the body and the surface are separate choices.

## Before it goes in the game

From reviews by the repo's `threejs-specialist`, `technical-artist` and `ai-programmer` agents:

- **Drawn here, not by the game.** This page copies the toon look with its own light, no tone mapping and ink that
  isn't pulled towards the camera, so the faces, thin parts and dark cloth look better here than they will at 8–20 m.
  The model workbench ([#863](https://github.com/OliverRomhagen/vrigstad-joyride/issues/863)) draws with the game's
  own `ToonStyle` and lights; judge the cast there.
- **Dark cloth may meet the ink.** In the game's two darkest light bands, the near-black hoodies, jackets and polo
  reach the ink's colour, and the hood, the brims and the gang's inner shapes vanish: lift large dark areas to about
  `#3a3d44` once seen in the game's light (`time dawn`, `noon`, `dusk` in `?dev`).
- **Faces and thin parts at a distance.** An eye is 1–2 pixels at 10–20 m on a phone, and the poles, walker tubes,
  straw and drawstrings under one pixel: they turn into ink lines. Levels of detail per kind: as drafted under 12 m,
  no face or thin props to 40 m, about 7 boxes beyond. Make the walker and poles 4–5 cm thick.
- **The legs must swing.** D merges the legs into the body; the game swings them as their own meshes. Build each kind
  once and cache it, as `personParts` does: a body, and one leg with its origin at the hip; the dog its own mesh.
- **Draw calls, not triangles.** A person is about 7 draw calls (body, two legs, their ink, the blob). Instancing per
  kind would cut that, but the ink can't follow instances yet.
- **The pedestrians' code assumes one body.** Nothing yet stops a car knocking a child over: the ragdoll needs to
  refuse children, and the step-aside is for show on top. Everyone shares one 0.4 m radius and a ±7% size spread; the
  walker, pram and dog need a shape ahead of the body and slower turns; groups split within seconds without a leader
  to follow; a knocked-over person's ragdoll is one generic body; new rolls should come from the crowd's own random
  stream, not the game's.
- **Grime barely reads.** The mud is near the jägare's own trousers, and a box fades it over the whole leg; a mud band
  box at the knee would read where it matters.
