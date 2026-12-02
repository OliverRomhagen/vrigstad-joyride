# The weapons as paintball guns: drafts

Models for the guns, to look at and change before anything goes into the game. Today every gun in the hand is one
dark box. Nothing here is decided.

The idea: plainly paintball guns, a little fantastical, village-built, with hoses and the paintballs in a small
container on the gun itself. Each is shown alone, and in the player's hand with the arm at its real size (the grip is
inside the fist).

## Three guns, three tiers each

A gun keeps its body and grip in one colour, and what is bolted on grows as it is upgraded.

### The pistol

**Pistol 1** is the plain one: a short thin barrel, three paintballs in a row in a tube along the top, a bare gas
cartridge and steel fittings.

![Pistol 1 alone](tier-1.png)
![Pistol 1 in the hand](tier-1-hand.png)

**Pistol 2** has a full barrel with a ring at the muzzle, an upright jar of paintballs, a bigger gas bottle, a steel
band bolted along its side and a wooden grip.

![Pistol 2 alone](tier-2.png)
![Pistol 2 in the hand](tier-2-hand.png)

**Pistol 3** has a glass ball of paintballs, a bell at the muzzle, brass, a second hose and a pressure dial.

![Pistol 3 alone](tier-3.png)
![Pistol 3 in the hand](tier-3-hand.png)

### The air pistol

Long and thin, in cream: the sharpshooter's gun. Its paintballs lie in one glass tube along the gun's right side,
level with the barrel. The glass stays small, and what grows is the aiming.

**Air pistol 1** has a plain tube of three, half a gas tube under the barrel and iron sights.

![Air pistol 1 alone](air-tier-1.png)
![Air pistol 1 in the hand](air-tier-1-hand.png)

**Air pistol 2** has a counted tube of four (a brass ring between each ball, a plunger at its front), a longer
barrel, the gas tube at full length and a small scope.

![Air pistol 2 alone](air-tier-2.png)
![Air pistol 2 in the hand](air-tier-2-hand.png)

**Air pistol 3** has the same tube in a brass cage and a second one on the left side, the longest barrel with a
weight at the muzzle, a full scope and two legs to rest it on.

![Air pistol 3 alone](air-tier-3.png)
![Air pistol 3 in the hand](air-tier-3-hand.png)

### The sprayer

Short and boxy, in teal, the size of a machine pistol, for many shots fast. The grip stands straight under the middle
of the body and a long glass magazine of paintballs hangs out of it, below the fist. The gas lies along the top, and
each tier adds a barrel.

**Sprayer 1** has one barrel and a short magazine of three.

![Sprayer 1 alone](spray-tier-1.png)
![Sprayer 1 in the hand](spray-tier-1-hand.png)

**Sprayer 2** has two barrels side by side and a magazine of five.

![Sprayer 2 alone](spray-tier-2.png)
![Sprayer 2 in the hand](spray-tier-2-hand.png)

**Sprayer 3** has three barrels in a brass-ringed bundle, a magazine of seven that curves forward, a grip under the
front and a second hose.

![Sprayer 3 alone](spray-tier-3.png)
![Sprayer 3 in the hand](spray-tier-3-hand.png)

## Turn them yourself

```sh
npx vite --config docs/plans/paintball-pistol/vite.config.mjs
```

Then open <http://localhost:5199/docs/plans/paintball-pistol/preview.html>, pick a draft in the menu and drag. The menu is a tree: a kind, a gun, then its tiers.
`?model=2` opens a tier of the pistol directly, `?model=l2` one of the air pistol, `?model=s2` one of the sprayer, `?hand=off` hides the arm, `?yaw=60&pitch=12` holds one view and `?dist=0.7` moves the
camera closer. The page draws them roughly as the game does (the cel shading's bands and ink lines), not exactly: it
has its own light.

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

The game has eleven weapons today, each a dark box in the hand. The plan is to cut them to four guns, each with a
model in three tiers, and to keep today's names as the tiers' names where they fit:

| Gun | Tier 1 | Tier 2 | Tier 3 | Draft |
|---|---|---|---|---|
| The pistol | Ärtpuffra | Pickadoll | Guldärtpuffran | the pistol, above |
| The sprayer | Kpisten | | | the sprayer, above |
| The sniper | Luftgevär | | Älgstudsare | the air pistol, above |
| The shotgun | Hagelbössa | | | none yet |

The Minigun and the Knallen have no place in the table yet. The sprayer's third tier, with its three barrels, could
take the Minigun's name. The thrown ones, the Granat and the Fotanglar, are another kind of thing than a gun: they are
set aside for now, not removed.

To decide before any of it is built, since nothing like it exists in the game yet:

- Whether a tier is an upgrade of the gun you own or a weapon of its own, and what moves you from one to the next.
- How a weapon names its model, which the first model in the hand sets for every later one.
- What the empty names in the table are, and what each tier does better than the one before.

## To decide

- Whether the tiers are the way to go, and what in the game moves the gun from one to the next.
- The colours: barn red, cream and teal only because each gun needed one.
- Whether the air pistol and the sprayer are weapons of their own in the game, and what each does that the pistol
  does not.
- Should the balls in the glass take the colour of the ammo loaded, and drop as you fire?
- Size: from the back of the body to the muzzle, the pistol is about 0.31 m at tier 1 and 0.38 to 0.39 m at tiers 2 and 3, the air pistol 0.44 to 0.52 m and the
  sprayer about 0.3 m. Big for handguns, so they read from the chase camera. Too big?

## Not done

- None is in the game: the hand still holds the box. Putting one there is the first model of a kind, so how a weapon
  names its model is worth agreeing on first.
- The other weapons (the shotgun, the thrown ones) have no draft and keep their boxes.
- The draft model's code is formatted and linted by `npm run check`, but not typechecked there: `tsconfig.json`
  reads only `src/`. It typechecks by hand today.
- Not seen under the game's own light or at the chase camera's distance.
