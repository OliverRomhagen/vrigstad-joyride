# The Pickadoll as a paintball pistol: drafts

Models for the starting gun, to look at and change before anything goes into the game. Today every gun in the hand is
one dark box. Nothing here is decided.

The idea: plainly a paintball gun, a little fantastical, village-built, with hoses and the paintballs in a small
container on the gun itself. The first draft, the gumball, read as clownish in its shape, so three plainer ones stand
beside it. Each is shown alone, and in the player's hand with the arm at its real size (the grip is inside the fist).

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

Then open <http://localhost:5199/docs/plans/paintball-pistol/preview.html>, pick a draft at the top and drag.
`?model=b` opens one directly, `?hand=off` hides the arm, `?yaw=60&pitch=12` holds one view and `?dist=0.7` moves the
camera closer. The page draws them roughly as the game does (the cel shading's bands and ink lines), not exactly: it
has its own light.

The models are code, like the people and the cats: `pickadoll-model.ts`, each a few dozen small parts merged into one
mesh, plus its glass. They share the grip and the trigger, so a part of one can go on another.

## To decide

- Which shape to go on with, or which parts of which.
- Colours: each draft has its own only to tell them apart.
- Should the balls in the glass take the colour of the ammo loaded, and drop as you fire?
- Size: the drafts are 0.4 to 0.45 m from the back of the body to the muzzle, big for a pistol, so they read from the
  chase camera. Too big?

## Not done

- None is in the game: the hand still holds the box. Putting one there is the first model of a kind, so how a weapon
  names its model is worth agreeing on first.
- Only this gun. The others keep their boxes.
- Not seen under the game's own light or at the chase camera's distance.
