# The weapons as paintball guns: drafts

Models for the weapons, to look at and change before anything goes into the game. Today every weapon in the hand is
one dark box. Nothing here is decided.

The idea: plainly paintball guns, a little fantastical, village-built, with hoses and the paintballs in glass on the
gun itself. The guns are shown alone, and the pistol and the sprayer also in the player's hand, with the arm at its
real size (the grip is inside the fist).

## The workshop: build your own

The guns aren't levels you climb: they are **default builds**, starting points like the Sims' ready-made houses. The
preview's menu lists them under their makers, and picking one opens it in the workshop, ready to change. In the
workshop (`workshop.ts`) a weapon is a body and one part per slot (barrel, ammo glass, power, sight, under the barrel,
charm), plus the ammo and a gold-leaf finish. Every body has the same mounting points and the same two fittings, a
collar the barrel plugs into and a socket the glass stands in, so any part fits any body; the fittings, clamps, straps
and scope rings take the body maker's trim colour.

The numbers follow one rule, so any combination is one well-defined weapon: each characteristic belongs to one slot,
which sets it (the body the trigger and the rate, the barrel the speed and the number of shots, the glass how many it
holds), other slots only multiply it, and the result is capped (no faster than the Älgstudsare, no harder a push). A
part changes how it shoots, the ammo what a hit does. The card lists the weapon that comes out, and the console line
the weapon lab (#511) would build it with. The cars' upgrades in the garage already work this way (a car type, and
upgrades that multiply what they own), so one foundation could serve both.

Dirt is painted into the vertex colours once, when a gun is built: grime low down, wear where the hand goes, blotches.
It costs nothing per frame; the ammo and the glass stay clean, so gegga stays bright.

"Pull apart" in the workshop's panel (`?explode=on`) slides each slot's part out from the body, with its slot and
name beside it, to see what a build is made of. Each part is a piece of its own for this; in the game a weapon would
be merged into one mesh again. The sketches don't come apart: each is one merged model.

A part placed for one barrel can end up over or under nothing on another, so the workshop bridges the gap with a
bracket in the maker's trim, as a village gunsmith would: a strut up from a front grip or legs to the barrel or the
power, a riser under each foot of a sight, an eyelet for the charm's string. `node
docs/plans/paintball-pistol/check-floaters.mjs` builds every combination that matters (about 950) and lists each part
that touches nothing else of its gun, with a `?build=` to look at it (#1051). Run it after changing a part.

![The workshop: a raggare body with a long barrel, a gumball glass, energy drinks, a super scope and legs](workshop.png)
![Default builds and mixes across makers](workshop-builds.png)

### The default builds

| Maker | Builds |
|---|---|
| Kiosken | Ärtpuffra, Pickadoll, Trisspuffran (legendary) |
| Skroten | Kpisten, Minigun |
| Jaktlaget | Luftgevär, Älgstudsare, Guldärtpuffran (legendary) |
| EPA-gänget | Dunken, Tvåtaktaren |
| Raggarna | Kassettbandaren, Rapkanonen, Ljuva åren (legendary) |

Most grew from the hand-made sketches below, and carry their names (#1056); Tvåtaktaren and Rapkanonen are new.
Pistol 3, Rifle 2, Sprayer 2 and 3, Dunken 2, Dunken 3 (Basbazookan), Rock-Rullen and Gamla Bettan have no build yet.

## The thread: makers

Every family of weapons is made by someone in Vrigstad, and you can tell who from one colour and one shape, the
way a gun's maker tells you what it's like before you fire it. Loud and full of character, in the game's own look.

| Maker | Looks like | Makes |
|---|---|---|
| Kiosken | glossy red plastic, kiosk-yellow trim, a sweet dispenser | the pistol |
| Skroten (Plåt-Pelle) | rust primer welded to a grey-blue sheet that doesn't match, hose clamps | the sprayer, the fotanglar |
| Jaktlaget | wood, hunter green, orange baler twine | the rifle, Gamla Bettan |
| Smedjan | black iron and pale ash | the shovel, the shotgun (no draft yet) |
| EPA-gänget | matte black plastic, a green LED strip (the gang's green, as on their hoodies), duct tape, the slow-vehicle triangle | Dunken |
| Raggarna (Moheda) | chrome, black lacquer, flames, fuzzy dice | Kassettbandaren |

What every weapon shares:

- The ammo shows in glass, all of it in the loaded ammo's colour. The drafts show the pink one.
- Every hose has a clamp ring at each end.
- A tier, a default build, looks the same way for every maker. Tier 1 is the bare gun, with steel fittings. Tier 2
  has the maker's full kit. Tier 3 has brass and one part that visibly works: a crank, spinning barrels, two legs.
  More parts don't make it strictly better: each build trades something for what it adds.
- A legendary is gold leaf, with one twist of its own. Gold is on nothing else.

The art direction came from the repo's `art-director` agent.

## Sketches

The hand-made models the default builds grew from, kept to follow the process: "Sketches" in the preview's menu
opens each as it was. Each is one model written by hand in `pickadoll-model.ts`, not built from parts, so it can't
be changed in the workshop or pulled apart.

### The pistol (Kiosken)

**Pistol 1, Ärtpuffra**, is the plain one: a short thin barrel, three paintballs in a tube along the top with yellow
caps like a sweet dispenser, a bare gas cartridge and yellow grip cheeks.

![Pistol 1 alone](tier-1.png)
![Pistol 1 in the hand](tier-1-hand.png)

**Pistol 2, Pickadoll**, has a full barrel with a ring at the muzzle, an upright jar with a yellow lid, a bigger gas
bottle, a yellow stripe along its side and a wooden grip.

![Pistol 2 alone](tier-2.png)
![Pistol 2 in the hand](tier-2-hand.png)

**Pistol 3** is a gumball machine: a glass ball of paintballs with a crank on its collar, a bell at the muzzle,
brass and a second hose.

![Pistol 3 alone](tier-3.png)
![Pistol 3 in the hand](tier-3-hand.png)

**Trisspuffran**, the legendary, is the kiosk's scratch ticket as a gun: the third tier in gold leaf, a scratch
card bolted to its left side with two symbols scratched free that match and a third still silver, a coin on a chain
to scratch it with, and one golden ball among the pink. Any shot might win: a hit that floors anyone, or kronor.

![Trisspuffran alone](tier-4.png)
![Trisspuffran in the hand](tier-4-hand.png)

### The sharpshooter (Jaktlaget)

The rifle, from Luftgevär to Älgstudsare: a wooden stock held to the shoulder, a long thin barrel, a glass tube of
paintballs under it and a sling of orange baler twine on every tier. What grows is the aiming. It's held with two
hands, which needs a pose of its own, so it isn't shown in the hand.

**Luftgevär** is beech, with iron sights.

![Luftgevär](rifle-tier-1.png)

**Rifle 2** is walnut, with a longer barrel, a small scope, a green cheek rest and brass rings counting the balls.

![Rifle 2](rifle-tier-2.png)

**Älgstudsare** has the longest barrel with a weight at the muzzle, a full scope, two legs, a horn tip on the
fore-end, and a bolt handle that is an antler's tine.

![Älgstudsare](rifle-tier-3.png)

**Guldärtpuffran**, the legendary, is the long thin pistol its name promises, in gold leaf: a super scope for the
surest aim in the game, a glass tube of golden peas on each side, and a radio aerial on the scope with a pea on its
tip, as its fast peas find their way to a target.

![Guldärtpuffran](guldartpuffran.png)

### The sprayer (Skroten)

Short and boxy, the size of a machine pistol, for many shots fast: two sheets that don't match welded into one body,
rust primer in front and grey-blue behind. The grip stands straight under the middle and the paintballs hang out of
it in glass, below the fist. The gas lies along the top, and each tier adds a barrel.

**Kpisten** has one barrel and runs on a jam jar, screwed in by its red lid.

![Kpisten alone](spray-tier-1.png)
![Kpisten in the hand](spray-tier-1-hand.png)

**Sprayer 2** has two barrels side by side, a magazine of five and a fire extinguisher for gas.

![Sprayer 2 alone](spray-tier-2.png)
![Sprayer 2 in the hand](spray-tier-2-hand.png)

**Sprayer 3** has three barrels in a brass-ringed bundle, a magazine of seven
that curves forward, a grip under the front, a squat gasol bottle and a second hose.

![Sprayer 3 alone](spray-tier-3.png)
![Sprayer 3 in the hand](spray-tier-3-hand.png)

### The dans weapons (EPA-gänget, Raggarna)

What they fire makes people dance, the ammo players have liked most, so their glass holds the dans ammo's own pink.
In Vrigstad the raggare are EPA-raggare, teenagers with EPA-traktorer and EPA-dunk from the boot (#704); real
raggare, in American cars, belong to Moheda (#14), later. Shown from the front, where they have their faces.

**Dunken**, EPA-gänget's, is a bass gun: its wave of EPA-dunk sets everyone it reaches dancing. **Dunken 1** is a
Bluetooth speaker taped to a plastic pipe, its dans in an upside-down PET bottle.

![Dunken 1](dunken-tier-1.png)

**Dunken 2** is a car subwoofer box with a carry handle, green LEDs round its front and the slow-vehicle triangle on
its side; the dans lies in a tube clipped to its left.

![Dunken 2](dunken-tier-2.png)

**Dunken 3** is the Basbazookan, EPA-lillebror's (the people drafts, #977): the sub out of the EPA's boot, carried on
the shoulder and fired by the amp's bass remote taped to a BMX grip, the cone at you with its dust cap in the gang's
green. A car-audio sticker brags about 3000 W. Its bass drop knocks you over. It used to be a twin subwoofer; the top
tier is now the one weapon of the gang's youngest, who is the hardest of them to beat, and the EPA-DJ carries no Dunken.

![Dunken 3](dunken-tier-3.png)

**Kassettbandaren**, Raggarna's, is a pistol built like a muscle car's front: black lacquer with flames down its
sides, a chrome grille and headlights, a hood scoop, twin chrome tailpipes for barrels, and fuzzy dice and a
pine-tree air freshener hanging off it. Its glass is a cassette standing in the deck, the dans in its tape window.

![Kassettbandaren](kassettbandaren.png)

**Ljuva åren**, the dans legendary, is a jukebox in gold leaf for the dansband: its arch of light is the glass,
full of dans, a record on its side is the magazine, and the muzzle is a saxophone's bell.

![Ljuva åren](ljuva-aren.png)

### Gamla Bettan (Jaktlaget)

The legendary crossbow: an old dark walnut stock held together with a hose clamp, its bow a leaf spring off a Volvo
in gold leaf (Plåt-Pelle helped), strung with orange baler twine. A glass quiver of gegga-tipped bolts lies along its
right side, her name is painted on a cream band on the butt, and the stirrup at the front is a horseshoe, for luck.

![Gamla Bettan](gamla-bettan.png)

## The shovel (Smedjan)

The first melee weapon, and what you dig treasure up with; each tier digs differently, and the third finds treasure
with its dowsing rod.

**Shovel 1** has an ash shaft, a flat galvanised blade and a wrap of black tape.

![Shovel 1](shovel-tier-1.png)

**Shovel 2** has a black iron shaft, a pointed blade with treads for the foot, and a splat of gegga on its back.

![Shovel 2](shovel-tier-2.png)

**Shovel 3** has a brass edge on the point and a dowsing rod taped to the shaft: why it finds treasure.

![Shovel 3](shovel-tier-3.png)

## Fotanglar (Skroten)

Bent nails welded at a knot, four legs so one always points up, with gegga-coloured tips so they read on asphalt.
Drawn big, 0.14 m across, or they vanish from the chase camera. 44 triangles each, with no caps
where nobody sees them: in the game, every one
thrown would be an instance of the one geometry (an InstancedMesh used as a ring, as the skid marks are), so a road
full of them is one draw call.

![One fotangel](fotangel.png)
![Fotanglar on the road](fotanglar-road.png)

## Turn them yourself

```sh
pnpm exec vite --config docs/plans/paintball-pistol/vite.config.mjs
```

Then open <http://localhost:5199/docs/plans/paintball-pistol/preview.html>, pick a weapon in the menu and drag. It
opens on Ärtpuffra. The menu lists the default builds under their makers, then the shovel, the fotanglar and the
sketches. `?model=w&build=body:kiosken,barrel:long,…` opens a build in the workshop (the address bar shows a build's
text as you change it), and `?model=` opens the others directly:

- the shovel: `m1` to `m3`; the fotanglar: `f1` one, `f7` on the road;
- the sketches: `1` to `3` the pistol, `r1` to `r3` the rifle, `s1` to `s3` the sprayer, `d1` to `d3` Dunken, `4`
  Trisspuffran, `gp` Guldärtpuffran, `g` Gamla Bettan, `rr` Rock-Rullen, `mg` the Minigun, `k` Kassettbandaren, `j`
  Ljuva åren.

`?hand=off` hides the arm, `?yaw=60&pitch=12` holds one view and `?dist=0.7` moves the
camera closer. The page draws them roughly as the game does (the cel shading's bands and ink lines), not exactly: it
has its own light and no tone mapping, so the colours look brighter here than they will in the game.

The models are code, like the people and the cats: `pickadoll-model.ts`, each a few dozen small parts merged into one
mesh, plus its glass. They share the grip and the trigger, so a part of one can go on another.

## Blender, for later

These drafts stay code for now: they are small and share parts, and a tier is a few lines changed. Blender would
fit in two ways, neither tried here (it isn't installed on the machine these were made on):

- A model made in Blender is exported as GLB, the format the cars already use (`src/public/media/vehicles/`), and
  loaded the same way. The workbench (#863) would show it beside the models built from code.
- An agent can drive a running Blender through the community add-on Blender MCP, or run Blender without a window
  from a script, for batch jobs such as exporting every model. The add-on runs third-party code inside Blender, so
  read it before installing.

It earns its place for curved shapes that code draws badly, such as a face or a car body. The code models could
also be exported to GLB and opened in Blender to sculpt by hand.

## The plan for the weapons

Where these drafts are meant to go. A plan, not a decision: nothing here is built.

The game has eleven weapons today, each a dark box in the hand. The plan is to cut the guns to four, each with three
tiers (default builds, as the workshop has them) and a legendary you find, and to keep today's names where they fit:

| Gun | Tier 1 | Tier 2 | Tier 3 | Legendary |
|---|---|---|---|---|
| The pistol | Ärtpuffra | Pickadoll | | Trisspuffran |
| The sharpshooter | Luftgevär | | Älgstudsare | Guldärtpuffran |
| The sprayer | Kpisten | | | |
| The shotgun | Hagelbössa | | | |

Gamla Bettan is a legendary of her own, a crossbow; a bow line could lead up to her. Freddie För Tusan (#977) has one
too: **Rock-Rullen**, a long-barrelled six-shooter, the cowboy, country and rebel side of rockabilly. Its cylinder, the
"rulle", is loaded with his song, a note in each chamber; nickel and black, an ivory grip with a fox-rust inlay, a fox
tail on the lanyard ring, gold leaf round the cylinder and the muzzle. It fires his song, so its shot is his notes, not
paint. **The Minigun** comes back with no gang: a heavy rotary gun of worn gunmetal, six fat barrels, an ammo can of
paintballs. It was Freddie's first draft and waits for whoever it fits. The dans weapons are a family
of their own: Dunken from EPA-gänget, Kassettbandaren from Moheda's raggare, and Ljuva åren at the top. The Knallen, a slingshot, was taken out of the arsenal.
The thrown ones, the Granat and the Fotanglar, are another kind of thing than a gun; the fotanglar fit best thrown
out of a car in a chase. The shovel is the first melee weapon (#338).

How they're meant to play, from the `game-designer` agent: the gun is how it shoots, and a tier is another build of
it, none strictly better: each trades something for what it adds. The ammo, its colour, is what a hit does. A mod at
Plåt-Pelle (#610) only unlocks another ammo for a gun, not a third thing to upgrade. A legendary keeps one twist: Trisspuffran's jackpot, Guldärtpuffran's homing peas.

## To decide

The plan's questions come first: nothing like it exists in the game yet, so they are settled before any of it is built.

- Decided on 2026-12-04, in the model review (#1026): a tier is a default build of swappable parts, none strictly
  better, not an upgrade. Still open: how you get parts, and where each legendary is found.
- How a weapon names its model, which the first model in the hand sets for every later one.
- What the empty names in the table are, what each tier trades against the others, and what each of the four
  guns does that the others don't.
- Trisspuffran's odds and prizes: how often a shot wins, and whether kronor from it upset the economy.
- Size: from the back of the body to the muzzle, the pistol is about 0.31 m at tier 1 and 0.38 to 0.39 m at tiers 2
  to 4, Guldärtpuffran 0.52 m and the sprayer about 0.3 m; the rifle is 1 to 1.2 m with its stock, and the shovel
  1.2 m. Big for handguns, so they read from the chase camera. Too big?

## Not done

- None is in the game: the hand still holds the box. Putting one there is the first model of a kind, so how a weapon
  names its model is worth agreeing on first.
- The rifle and Gamla Bettan need a two-handed pose, and the shovel a swing.
- The shotgun has no draft, nor a bow.
- The balls don't yet take the loaded ammo's colour in code: each draft paints them pink.
- To check with the `technical-artist` agent before any of it goes into the game: whether the ink lines flicker on
  the thinnest parts (the hoses, the legs, the aerial), and how the balls get the ammo's colour without a mesh each.
- The draft model's code is formatted and linted by `pnpm run check`, but not typechecked there: `tsconfig.json`
  reads only `src/`. It typechecks by hand today.
- Not seen under the game's own light or at the chase camera's distance.
- Cheaper before they go in: the hoses and the balls are most of each gun's triangles (Trisspuffran, the most, is
  about 3,900). Hoses with 6 sides and straight legs as plain cylinders would about halve it. A model built for the
  game also needs a `dispose()`.
