# The Pickadoll as a paintball pistol: a draft

A first model for the starting gun, to look at and change before anything goes into the game. Today every gun in the
hand is one dark box. Nothing here is decided.

The idea: plainly a paintball gun, a little fantastical, village-built. A barn-red enamel body, a glass ball of
paintballs on top like a gumball machine, a gas bottle under the barrel, and two hoses: a yellow one from the bottle
round to the back of the body, and a dark one that feeds balls from the glass to the barrel. Brass fittings, a pressure
dial on the left side and a wide bell at the muzzle.

![The pistol from the left, without the hand](no-hand.png)

In the hand, with the player's arm at its real size (the grip is inside the fist):

![From the right, with the gas hose](right.png)
![From the left, with the dial and the feed hose](left.png)
![From the front, into the muzzle](front.png)

At a phone's width:

![The same view at 390 px](phone.png)

## Turn it yourself

```sh
npx vite --config docs/plans/paintball-pistol/vite.config.mjs
```

Then open <http://localhost:5199/docs/plans/paintball-pistol/preview.html> and drag. `?hand=off` hides the arm,
`?yaw=60&pitch=12` holds one view and `?dist=0.7` moves the camera closer. The page draws it roughly as the game does
(the cel shading's bands and ink lines), not exactly: it has its own light.

The model is code, like the people and the cats: `pickadoll-model.ts`, about 60 small parts merged into one mesh, plus
the glass. Sizes and colours are named at its top.

## To decide

- Is this the direction: the gumball glass, the hoses, the red?
- How fantastical? It could go further (a bigger bell, a crank, a bellows) or plainer.
- Should the balls in the glass take the colour of the ammo loaded, and drop as you fire?
- It is big for a pistol, 0.4 m from the back of the body to the muzzle and 0.33 m tall with the glass, so it reads
  from the chase camera. Too big?

## Not done

- It isn't in the game: the hand still holds the box. Putting it there is the first model of a kind, so how a weapon
  names its model is worth agreeing on first.
- Only this gun. The others keep their boxes.
- Not seen under the game's own light or at the chase camera's distance.
