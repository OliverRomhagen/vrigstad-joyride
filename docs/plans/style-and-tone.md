# Style, feel and tone: a discussion

A draft for the team to talk about, not decided: what the game looks, feels and sounds like, so every new feature can be checked against one picture. It grows out of [The core of the tone](game-design.md#the-core-of-the-tone) in the game design plan, and out of the weapon drafts ([#868](https://github.com/OliverRomhagen/vrigstad-joyride/pull/868)), where most of it first came up. Everything below is a proposal; disagree, add, or cross out, in a PR.

```mermaid
mindmap
  root((Vrigstad Joyride))
    Charming
      Affectionate toward Vrigstad
      Local in-jokes
      Things to find by poking around
    Fun
      Easy to get into
      Adult humour, Småland swearing
      Nobody really dies: gegga, dans
    Exciting
      Chases with real stakes
      Feels good on the controls
    Look
      Cel shading and ink lines
      Makers you spot at a glance
      Colours with grit, gegga stays bright
    Build your own
      Default builds, not set levels
      Parts that mix like LEGO
    Swedish car culture
      EPA-dunk and EPA-gänget
      Raggare in Moheda
      Dansband
```

## Touchstones

Games, and one culture, whose feel we want a piece of. Each piece is something a feature can be checked against:

- **LEGO games:** things break into pieces you can see, there is something to collect round every corner, and you build your own.
- **Borderlands:** weapons with personalities and silly names, made by makers you recognise at a glance, loud on purpose.
- **Sly 3:** a crew of oddballs, gadgets, and a plan that runs in clear steps, each one a small game of its own.
- **South Park: The Stick of Truth** (and the other South Park games): wacko, but you always know what happens next and why; everyday things become weapons and quests; the people you meet remember what you did.
- **The Sims:** default builds you start from and change, a house or an outfit; the default is a starting point, not a ceiling.
- **Swedish car culture,** treated with love: EPA-traktorer and EPA-dunk, raggare and their meets, Norway's rånare, dansband.

## The look

- **Cel shading and ink lines** ([#598](https://github.com/OliverRomhagen/vrigstad-joyride/pull/598)) are the base. Models are built from code, simple and readable from the chase camera: silhouette first.
- **Makers, proposed.** A family of things is made by someone in the village, and you see who from one colour and one shape. The weapon drafts try six: Kiosken, Skroten (Plåt-Pelle's scrapyard, already in the game), the hunting club Jaktlaget, the smithy Smedjan, the EPA-raggare's EPA-gänget, and Moheda's raggare. An `art-director` agent to keep the thread is proposed in [#917](https://github.com/OliverRomhagen/vrigstad-joyride/pull/917).
- **Colours with grit, proposed.** Bright, but not pastel or childish: deeper colours, a touch of black, dirt along edges and seams, painted into the vertex colours, so it costs no frame time and needs no textures. **Gegga is the exception:** the code keeps it bright so nobody reads it as blood (`src/game/sim/ammo.ts`), so the grit goes on what's around it, and its own colours change only in ways that keep them unlike blood.
- **Gold for legendaries, proposed,** and on nothing else, so gold always means "rare".
- **Light** carries the mood: the day cycle, the night skip, the sun's streaks and the film grain lab ([#673](https://github.com/OliverRomhagen/vrigstad-joyride/pull/673)). A strong grade over the whole game ([#140](https://github.com/OliverRomhagen/vrigstad-joyride/issues/140)) is another way to add grit.
- **On a phone too:** the look has to hold at a phone's size and frame rate, so detail too small to see from the chase camera is left out.

## The feel

- **Driving comes first.** The car, the drift and the police chase are the core loop: a car should feel heavy and a little loose, a crash should be a laugh and a jolt, and losing the police should be a thrill, not a chore.
- **Every action answers.** A hit already does (ticks, splats, people reacting); firing barely does yet: a sound, a small kick and a puff at the muzzle are the next steps.
- **Silly, not cruel.** Gegga, dans, a stare: people react with humour, nobody really dies. Making people dance is what players have said they like most so far, so it is an effect worth building on.
- **Build your own, proposed.** A weapon's tiers as **default builds**: a gun is a body with a few slots for parts (the barrel, the glass its ammo sits in, the gas bottle that drives it, the sight), parts from different makers mix, and a legendary is a unique part. A part changes how it shoots; the ammo changes what a hit does. The same thinking could reach cars ([#3](https://github.com/OliverRomhagen/vrigstad-joyride/issues/3)) and clothes.

## Sound and voices

- **People speak Swedish,** informal and local, with Småland swearing (AGENTS.md, Language and tone); the `writer` agent writes it.
- **Sound** is still to come ([#512](https://github.com/OliverRomhagen/vrigstad-joyride/issues/512) for the weapons). Music is our own: EPA-dunk and dansband in their style, made for the game.

## Lines we don't cross, proposed

- Real people only with the maintainers' go-ahead, and never in a mean or embarrassing way (AGENTS.md, [#9](https://github.com/OliverRomhagen/vrigstad-joyride/issues/9)); this proposes the same for bands and artists.
- Real places are fine, and the jokes stay affectionate: Moheda as much as Vrigstad.
- No real songs or recordings: a nod to a title at most, and our own music in the style.
- No brand names or logos: a pine-tree air freshener, never the brand.
- No hate symbols, even where a real scene uses them (the Confederate flag at some raggare meets).
- Jokes about how slow an EPA-traktor is, not about crashes in tuned ones, which are a real safety debate.

## Open

- Does this picture hold, and what is missing from it?
- Are the makers the way to go, and do cars and clothes have makers too?
- How much grit: the models' colours a little darker, a grade over the whole game, or both?
- How far does "build your own" go before it gets in the way of picking something up and playing?
