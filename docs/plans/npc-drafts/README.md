# The village's people: drafts

Rough sketches of three ways to refine the people, beside today's, to talk about before any of it goes into the
game. Nothing here is decided. Each shows the same four kinds of villager, the classes the style discussion
proposes ([#919](https://github.com/OliverRomhagen/vrigstad-joyride/pull/919)): a jägare, an EPA-raggare, a raggare
and a Jönköpingsbo.

**Today:** seven boxes in flat colours, about 86 triangles, one mesh.

![Today's people](people-now.png)

**A · Tidier boxes:** the same boxes and size, with shoes, hands, a face (eyes, brows, a nose) and one thing each
kind wears that nobody else does: the hunting club's orange vest and cap, a backwards cap and an energy drink, a
quiff and rolled-up jeans, glasses, a scarf and a coffee to go. About 300 triangles, still one mesh.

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

Each has one colour nobody else wears. Between 10 and 26 boxes each (up to about 310 triangles), still one mesh.

![D: a body each](people-d.png)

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

```sh
npx vite --config docs/plans/npc-drafts/vite.config.mjs
```

Then open <http://localhost:5198/docs/plans/npc-drafts/preview.html>, pick a variant at the top and drag.
`?variant=now|a|b|c|d` opens one, `?yaw=20&pitch=8` holds one view, `?test=silhouette` or `?test=gray` runs a
test, and `?turn=90` turns everyone side-on. The page draws them roughly as the game does (the
cel shading's bands and ink lines), with its own light.

## Not done

- Not seen at the chase camera's distance or under the game's light.
- No animation: B's arms and C's textures would each need the walk checked.
- The props in a hand (the can, the coffee) are part of the body; in the game they would follow the arm.
- D's heights and the walker change what the pedestrians' code assumes (one height for hits and ragdolls, one radius
  for bumping into things): for the `ai-programmer` agent before it goes in.
- D can take A's faces, or C's pixel skins: the body and the surface are separate choices.
