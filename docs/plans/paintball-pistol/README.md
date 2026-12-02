# The Pickadoll as a paintball pistol: drafts

Models for the starting gun, to look at and change before anything goes into the game. Today every gun in the hand is
one dark box. Nothing here is decided.

The idea: plainly a paintball gun, a little fantastical, village-built, with hoses and the paintballs in a small
container on the gun itself. The first draft, the gumball, read as clownish in its shape, so three plainer ones stand
beside it. Each is shown alone, and in the player's hand with the arm at its real size (the grip is inside the fist).

## Three guns, three tiers each

The latest idea: the shapes below are not rivals but steps. A gun keeps its body, barrel and grip in one colour, and
what is bolted on grows as it is upgraded. The containers stand on the body's top, not sunk into it.

### The pistol

**Pistol 1** has the workshop's row of paintballs in a tube, a bare gas cartridge and steel fittings.

![Pistol 1 alone](tier-1.png)
![Pistol 1 in the hand](tier-1-hand.png)

**Pistol 2** has the jam jar, a bigger gas bottle and a wooden grip.

![Pistol 2 alone](tier-2.png)
![Pistol 2 in the hand](tier-2-hand.png)

**Pistol 3** has the gumball's glass ball, a bell at the muzzle, brass, a second hose and a pressure dial.

![Pistol 3 alone](tier-3.png)
![Pistol 3 in the hand](tier-3-hand.png)

### The air pistol

Long and thin, in cream: the sharpshooter's gun. Its paintballs lie in one glass tube along the gun's right side,
level with the barrel. The glass stays small, and what grows is the aiming. (An earlier version had the tube leaning
back from the breech, as shape C below still does.)

**Air pistol 1** has a plain tube of three, half a gas tube under the barrel and iron sights.

![Air pistol 1 alone](air-tier-1.png)
![Air pistol 1 in the hand](air-tier-1-hand.png)

**Air pistol 2** has a counted tube of four (a brass ring between each ball, a plunger at its front), a longer
barrel, the gas tube at full length and a small brass tube to sight through.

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

The four shapes they came from follow.

## A. Gumball

A fat barn-red body, a glass ball of paintballs on top, a gas bottle under the barrel, two hoses, a pressure dial and
a wide bell at the muzzle. Brass everywhere. The most fantastical.

![The gumball alone](gumball.png)
![The gumball in the hand](gumball-hand.png)

## B. Workshop

A slim square body in grey-green. The paintballs lie in a row in a glass tube along its top, a bare gas cartridge sits
under a plain barrel, and one short hose joins them. The plainest, nearest a real paintball pistol.

![The workshop one alone](workshop.png)
![The workshop one in the hand](workshop-hand.png)

## C. Air pistol

Long and thin, in cream, like an old target pistol. A gas tube the barrel's length under it with a brass cap, and the
paintballs stacked in a glass tube that leans back from the breech.

![The air pistol alone](air-pistol.png)
![The air pistol in the hand](air-pistol-hand.png)

## D. Jam jar

The gumball's layout made plain: a square blue body, the paintballs in a small upright jar with a steel lid, a
straight barrel, steel where the gumball has brass, and one hose.

![The jam jar alone](jam-jar.png)
![The jam jar in the hand](jam-jar-hand.png)

## Turn them yourself

```sh
npx vite --config docs/plans/paintball-pistol/vite.config.mjs
```

Then open <http://localhost:5199/docs/plans/paintball-pistol/preview.html>, pick a draft in the menu and drag. The menu is a tree: a kind, a gun, then its tiers.
`?model=2` opens a tier of the pistol directly, `?model=l2` one of the air pistol, `?model=s2` one of the sprayer and `?model=b` a shape, `?hand=off` hides the arm, `?yaw=60&pitch=12` holds one view and `?dist=0.7` moves the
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

## To decide

- Whether the tiers are the way to go, and what in the game moves the gun from one to the next.
- The colours: barn red, cream and teal only because each gun needed one.
- Whether the air pistol and the sprayer are weapons of their own in the game, and what each does that the pistol
  does not.
- Should the balls in the glass take the colour of the ammo loaded, and drop as you fire?
- Size: from the back of the body to the muzzle, the pistol is about 0.39 m, the air pistol 0.44 to 0.52 m and the
  sprayer about 0.3 m. Big for handguns, so they read from the chase camera. Too big?

## Not done

- None is in the game: the hand still holds the box. Putting one there is the first model of a kind, so how a weapon
  names its model is worth agreeing on first.
- The other weapons (the shotgun, the thrown ones) have no draft and keep their boxes.
- The draft model's code is formatted and linted by `npm run check`, but not typechecked there: `tsconfig.json`
  reads only `src/`. It typechecks by hand today.
- Not seen under the game's own light or at the chase camera's distance.
