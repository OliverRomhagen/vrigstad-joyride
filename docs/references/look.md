# The look

References for the art style: how characters, props and the land are drawn, the colours, and how far toward fantasy the game leans. The rules for this folder are in the [README](README.md).

## What we like here

In the words of the person who started this page: "I do love this style, but our characters will be less detailed and probably slightly more vivid and cheery (much of that will just have to do with the beautiful nature in our game, compared with Borderlands). And I like the weight of realism against fantasy."

A reading of that, to discuss: the vivid, cheery colour comes from the land and the light (saturated greens, lake blue, a bright sky); the grit and wear are on things people made (cars, sheds, weapons); and the loud accents are the makers' paint and the gegga.

## What the renderer makes cheap

What's possible leads: a look we can't draw on a mid-range phone stays a picture to admire. The tiers below are estimates from reading the renderer, not measurements; measure with `/perf-profile` before choosing one.

| Trait | Today | Cost on a phone |
|---|---|---|
| Calm base, loud accents | A palette choice, through `col()` | Have |
| Makers' paint | `paint-decals.ts`, `paint-flakes.ts` | Have |
| Ink outlines | Thin crease lines on rigid things near the camera (`toon-style.ts`); none on smooth curves, terrain or trees | Have. A thick silhouette line drawn as a second, inverted copy of each mesh: Moderate. A full-screen edge pass: Expensive |
| Brighter, saturated nature | Vertex and material colours | Cheap |
| A colour grade through the day (Firewatch, Tchia) | None: `daylight.ts` changes only the sky light | Cheap, folded into each material's output; Moderate as a full-screen pass |
| Worn materials on simple models | Toon copies keep colour and normal maps | Cheap, as wear in vertex colours or a small atlas |
| A clean, toy-like plastic (LEGO) | None | Cheap, as a hard highlight band in its own finish, as glass has. Real reflections: Expensive |
| Comic effects: speed lines, impact stars (Hi-Fi Rush) | None | Cheap, as a few sprites. Halftone shading: Moderate |
| Hand-drawn hatching | None | Moderate, and it shimmers at phone resolution |
| Soft warm fog (Hela) | Fog exists | Cheap. Light shafts and bloom: Expensive |
| Ink on everything, terrain and trees too (Sable) | None | Not on phones |

Where that points: let colour do the work. A palette, the toon bands and a grade through the day cost almost nothing on both WebGPU and WebGL. Keep ink as crease lines near the camera, and argue for every full-screen pass, since a phone pays for each pixel. Firewatch and Tchia colour on Sly 3 and LEGO shapes fits; Sable, and Hela's light shafts, are to look at, not to reach. A new effect is written for both renderers, since WebGPU skips the WebGL shader patches (`onBeforeCompile`).

## Borderlands

**Mordecai, Brick and Lilith in hats, in Fyrestone.** A screenshot from [Borderlands Game of the Year Enhanced](https://store.steampowered.com/app/729040/Borderlands_Game_of_the_Year_Enhanced/) (Gearbox, 2019); the picture itself isn't linked, so this description is the record. A tinfoil cone, a police cap and a hat of corn cobs on three hardened characters, in front of bunting, a rusty tank and corrugated sheds.

What we take:

- **The weight of realism against fantasy.** Real proportions, real wear and real materials (leather, rust, denim, sheet metal), and one thing that doesn't belong, worn with a straight face: here, the hats.
- **Ink outlines** that make a simple model read clearly. We have thin ones; Borderlands' thick silhouette lines cost more (see the table).
- **Accents on a calm base.** Most of the picture is warm browns and near-black under a clear blue sky, and the colour comes from small things: the bunting, the corn hat, a cyan light on a vest, a pink jacket. Measured from the picture, the base is:

  | Colour | Share | Where |
  |---|---|---|
  | `#2a2729` | 19 % | Clothes, shadows |
  | `#423936` | 18 % | Leather, ground in shade |
  | `#594e47` | 17 % | Rock, dirt, wood |
  | `#719ed2` | 14 % | The sky |
  | `#1b1819` | 13 % | Ink lines, deep shadow |
  | `#76706d` | 7 % | Sheet metal, rock in light |
  | `#baab92` | 3 % | Sunlit sand |

- **Makers you spot at a glance.** Borderlands is already our reference for weapons with a maker each, every maker with its own look; the same thinking can carry to cars and props.

What we don't take:

- **The detail.** Ours are simpler characters, readable on a phone, with fewer straps, buckles and tattoos.
- **The hatching.** Their rock and clothes are shaded with hand-drawn hatching; the game has toon bands and outlines, not hatching. Whether to add it is a question for rendering, not a given.
- **The desert, and its dull base.** Their calm base is brown; ours is the green and blue of Småland, and brighter. Take the accents on a calm base, not the colours.
- **The grimness.** Their world is hard and violent; ours is silly, not cruel.

## Suggested, not yet discussed

Games whose look might be worth a reference of its own, each for one thing; the table above says what each costs us:

- [Hela: of Mice & Magic](https://store.epicgames.com/p/hela-6d220a): a forest in northern Sweden made cosy without being twee, the nearest look to our woods (suggested by Martina).
- [Sly 3](https://en.wikipedia.org/wiki/Sly_3:_Honor_Among_Thieves): cel shading with ink outlines on chunky props and gadgets, close to our 3D look; already a touchstone for the game's tone.
- LEGO games: the charm half of where we started ("the charm of the LEGO games with the excitement of Borderlands", in [game-design.md](../plans/game-design.md)): bright, clean, toy-like things.
- [Firewatch](https://store.steampowered.com/app/383870/Firewatch/): nature as flat, graded colour that changes through the day, for our sky and day cycle.
- [Tchia](https://store.steampowered.com/app/1496590/Tchia/): a real place, stylised with love, bright and warm, as Vrigstad is.
- [Hi-Fi Rush](https://store.steampowered.com/app/1817230/HiFi_RUSH/): cel shading at its most cheery, with comic-book effects; its cheer, not its neon and chrome.
- [Sable](https://store.steampowered.com/app/757310/Sable/): ink lines on flat colour, taken as far as they go; a limit to look at rather than reach.
