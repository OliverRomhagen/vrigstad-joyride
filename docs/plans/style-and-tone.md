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
      Nobody really dies in the main game: gegga, dans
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
      A garage like Need for Speed
    Swedish car culture
      EPA-dunk and EPA-gänget
      Raggare in Moheda
      Dansband
      Gross on purpose: gas, farts, burps
      EPA-raggare on energy drinks
    Who you play
      Classes, maybe
      Skills that grow
```

## Touchstones

Games, and one culture, whose feel we want a piece of. Each piece is something a feature can be checked against:

- **LEGO games:** things break into pieces you can see, there is something to collect round every corner, and you build your own.
- **Borderlands:** weapons with personalities and silly names, made by makers you recognise at a glance, loud on purpose.
- **Sly 3:** a crew of oddballs, gadgets, and a plan that runs in clear steps, each one a small game of its own.
- **South Park: The Stick of Truth** (and the other South Park games): wacko, but you always know what happens next and why; everyday things become weapons and quests; the people you meet remember what you did.
- **The Sims:** default builds you start from and change, a house or an outfit; the default is a starting point, not a ceiling. Its build mode matters too: the builder tool for fixing and placing things in the village ([#779](https://github.com/OliverRomhagen/vrigstad-joyride/issues/779)) is a developer's tool for now, and could become the players' own build mode later.
- **GTA:** where our open world started: wanted stars, safehouses to lie low in ([#2](https://github.com/OliverRomhagen/vrigstad-joyride/issues/2)), minigames inside the world such as bowling and the arcade ([#11](https://github.com/OliverRomhagen/vrigstad-joyride/issues/11)), and a full-screen map, being built ([#766](https://github.com/OliverRomhagen/vrigstad-joyride/pull/766)). We take its shape; the humour stays warmer than its satire, except toward institutions, proposed: the police and the authorities get adult-cartoon satire, as South Park and The Simpsons do it, crooked and provocative ([police.md](npc-drafts/police.md)), never aimed at real people.
- **Need for Speed,** above all *Underground 2*, for the cars and modding: you roll into the garage, the camera shows the car off, and every part you pick shows on the car right away; paint, vinyls and stripes make it yours ([#3](https://github.com/OliverRomhagen/vrigstad-joyride/issues/3), [#441](https://github.com/OliverRomhagen/vrigstad-joyride/pull/441), [#442](https://github.com/OliverRomhagen/vrigstad-joyride/pull/442)). Ours is Plåt-Pelle's garage at Skroten ([#778](https://github.com/OliverRomhagen/vrigstad-joyride/pull/778)), with our own mechanics, look and names; a Raggarpoäng score ([#464](https://github.com/OliverRomhagen/vrigstad-joyride/issues/464)) could stand in for its star rating.
- **Need for Speed: Most Wanted,** for a chase worth having: heat that builds, and ways to shake the police off.
- **The Simpsons: Hit & Run:** the nearest game to ours in shape. One small, known town, a gag on every corner, and driving between the jokes.
- **DayZ and Rust:** friends against everyone else, with a crew, a hidden base and rivals who come looking for it: the safehouse gangs ([#746](https://github.com/OliverRomhagen/vrigstad-joyride/issues/746)) and the gang war ([#1052](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1052)). We want the thrill of getting away from a raid with your mates, minus the cruelty: in the main game, gegga and dans, not death.
- **Red Dead Redemption: Undead Nightmare** (and Project Zomboid): the main game turned over to the dead, its map, horse and towns meaning something new, played as a B-movie: gory and funny at once. From Zomboid, noise that draws the horde. This is the model for the zombie mode ([#1047](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1047)), a separate mode that is darker on purpose, gore included. It is the first mode where people really die; the lines we don't cross below still hold, and the humour stays.
- **Swedish car culture,** treated with love: EPA-traktorer and EPA-dunk, raggare and their meets, Norway's rånare (their raggare), dansband. And the Ronny & Ragge kind of raggare (the Swedish TV comedy duo): loud, a bit disgusting and proud of it, with stripes on the Ford, farting and bellowing.

## The look

- **Cel shading and ink lines** ([#598](https://github.com/OliverRomhagen/vrigstad-joyride/pull/598)) are the base. Models are built from code, simple and readable from the chase camera: silhouette first.
- **Makers, proposed.** A family of things is made by someone in the village, and you see who from one colour and one shape. The weapon drafts try six: Kiosken, Skroten (Plåt-Pelle's scrapyard, already in the game), the hunting club Jaktlaget, the smithy Smedjan, the EPA-raggare's EPA-gänget, and Moheda's raggare. An `art-director` agent to keep the thread is proposed in [#917](https://github.com/OliverRomhagen/vrigstad-joyride/pull/917).
- **Colours with grit, proposed.** Bright, but not pastel or childish: deeper colours, a touch of black, dirt along edges and seams, painted into the vertex colours, so it costs no frame time and needs no textures. **Gegga is the exception:** the code keeps it bright so nobody reads it as blood (`src/game/sim/ammo.ts`), so the grit goes on what's around it, and its own colours change only in ways that keep them unlike blood. In the zombie mode, gore is its own effect; gegga keeps its colours there too, so the two never mix up.
- **Gold for legendaries, proposed,** and on nothing else, so gold always means "rare".
- **Light** carries the mood: the day cycle, the night skip, the sun's streaks and the film grain, barely there by default ([#2172](https://github.com/OliverRomhagen/vrigstad-joyride/issues/2172)). A strong grade over the whole game ([#140](https://github.com/OliverRomhagen/vrigstad-joyride/issues/140)) is another way to add grit.
- **On a phone too:** the look has to hold at a phone's size and frame rate, so detail too small to see from the chase camera is left out.

## The feel

- **Driving comes first.** The car, the drift and the police chase are the core loop: a car should feel heavy and a little loose, a crash should be a laugh and a jolt, and losing the police should be a thrill, not a chore. The drift already borrows Mario Kart's mini-turbo: hold the slide and the sparks change colour, let go of the brake for a boost ([#174](https://github.com/OliverRomhagen/vrigstad-joyride/pull/174)).
- **Every action answers.** A hit already does (ticks, splats, people reacting); firing barely does yet: a sound, a small kick and a puff at the muzzle are the next steps.
- **Silly, not cruel.** Gegga, dans, a stare: people react with humour, nobody really dies. The zombie mode ([#1047](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1047)) is an exception so far, a separate mode you choose. Making people dance is what the people who have played it so far say they like most, so it is an effect worth building on.
- **Build your own, proposed.** A weapon's tiers as **default builds**: a gun is a body with a few slots for parts (the barrel, the glass its ammo sits in, the gas bottle that drives it, the sight), parts from different makers mix, and a legendary is a unique part. A part changes how it shoots; the ammo changes what a hit does. The same thinking could reach cars ([#3](https://github.com/OliverRomhagen/vrigstad-joyride/issues/3)) and clothes; a plan for one way to build both cars and weapons is in [#918](https://github.com/OliverRomhagen/vrigstad-joyride/pull/918).
- **EPA-raggare and raggare play their own way, proposed.** Dans is their best effect, but dans every time gets dull, so they get more than one trick. Ours, like Ronny & Ragge, are proud of being disgusting: gas, farts and burps as weapons (a hot-water bottle of gas, a burp horn, a stink ammo, drafted in the workshop). The EPA-raggare live on energy drinks, so their side plays fast, explosive and in your face; the raggare's is louder and slower, chrome, a whitewall drum and dansband.

## Who you play, proposed

Two ideas we have talked about, for later and not for the weapons now (a weapon is built from parts, whoever holds it):

- **Classes:** a few kinds of player, each with its own way to play, such as jägare (hunters), EPA-raggare, raggare and Jönköpingsbor (people from Jönköping, the city up the road). In multiplayer, a team with mixed classes has more to do together, and a rivalry between them is a game in itself.
- **A skill system:** you get better at what you do, such as driving, shooting or digging, rather than buying it.

## Sound and voices

- **People speak Swedish,** informal and local, with Småland swearing (AGENTS.md, Language and tone); the `writer` agent writes it.
- **Sound** is still to come ([#512](https://github.com/OliverRomhagen/vrigstad-joyride/issues/512) for the weapons); [the audio plan](audio.md) proposes how it is made, with voices as a made-up jabber that sounds Swedish under the written line. Music is our own: EPA-dunk and dansband in their style, made for the game.

## Lines we don't cross, proposed

- Real people only with the maintainers' go-ahead, and never in a mean or embarrassing way (AGENTS.md, [#9](https://github.com/OliverRomhagen/vrigstad-joyride/issues/9)); this proposes the same for bands and artists.
- Real places are fine, and the jokes stay affectionate: Moheda and Jönköping as much as Vrigstad.
- No real songs or recordings: a nod to a title at most, and our own music in the style.
- No brand names or logos: a pine-tree air freshener, never the brand.
- No hate symbols, even where a real scene uses them (the Confederate flag at some raggare meets).
- Jokes about how slow an EPA-traktor is, not about crashes in tuned ones, which are a real safety debate.

## Open

- Does this picture hold, and what is missing from it?
- Are the makers the way to go, and do cars and clothes have makers too?
- How much grit: the models' colours a little darker, a grade over the whole game, or both?
- How dramatic is a crash: do cars spin and roll? A proposal on [#789](https://github.com/OliverRomhagen/vrigstad-joyride/issues/789) lets Rapier carry the player's and the police's cars, so how often one rolls becomes a tuning number per vehicle: spins common and rolls earned (a big hit, a bad landing), with a way back onto the wheels.
- How far does "build your own" go before it gets in the way of picking something up and playing?
- Classes: which ones, what does each change (how you play, what you start with, who likes you), and can you switch?
- Skills: what grows with use, and how does it sit beside classes and builds without one making the others pointless?
- How gross is too gross for "(almost) everyone"?
- How do players get into the zombie mode: a content warning, an age gate, and how gory is it?
