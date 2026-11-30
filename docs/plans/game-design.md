# Game design: open plans

A draft for the team to discuss, not decided. What kind of game Vrigstad Joyride is growing into, and the ideas we haven't built yet. [ARCHITECTURE.md](../../ARCHITECTURE.md) is how the code is built; this is what it might build next. Disagree, add ideas, or cross out what we've dropped, in a PR.

Already settled and built, so left out here: the cel-shaded look with outlines ([#598](https://github.com/OliverRomhagen/vrigstad-joyride/pull/598)), ragdolls, film grain, and weapons as lab experiments ([#17](https://github.com/OliverRomhagen/vrigstad-joyride/issues/17)). The lab itself is in AGENTS.md ("Lab experiments").

## The aim

An open, easy-to-get-into and above all fun game, for (almost) everyone. And a game that's fun to make: if a feature stops being fun to build, that's worth saying.

## The core of the tone

We don't pin the game to one style. We agree on a core, and check features against it:

- **Charming:** affectionate toward Vrigstad, with little jokes and local in-jokes, and things that reward poking around ([#115](https://github.com/OliverRomhagen/vrigstad-joyride/issues/115)).
- **Fun:** easy to get into, nothing taken too seriously. Not a children's game, though: adult humour and the funny Småland kind of swearing belong.
- **Exciting to play:** chases, fights and challenges with real stakes and skill, that feel good on the controls.

Where we started: the charm of the LEGO games with the excitement of Borderlands. Anything grimmer would be a mod.

**Open:** does this core hold?

### Mechanics worth borrowing

Add a row for your favourite: a game, one mechanic, why it fits, and what it costs on a phone.

| From | Mechanic | Why it fits | Cost |
|---|---|---|---|
| Red Dead Revolver | Dead Eye: slow motion, mark targets, fire them all at once | Shooting about timing rather than aim; marking works with a finger | Slow motion has to fit the deterministic sim |
| Red Dead Revolver | Duels: a staged, timed showdown | A ready-made activity, and an ending for a quest | Small: a camera, a timer, one input |
| Borderlands | Weapons with silly names and stats | Humour in every pickup | None beyond the weapons lab |
| Red Dead Revolver | A strong colour grade on simple scenes | Does a lot with little; gives grading a job ([#140](https://github.com/OliverRomhagen/vrigstad-joyride/issues/140)) | Low: a post effect |
| LEGO games | Things that break into pieces; collectibles everywhere | Rewards poking around | Many small physics objects |

## Modes

Three modes, each playable alone or with friends:

| Mode | What it is | Alone | Together |
|---|---|---|---|
| **Story** | Quests, dialogue, progress | Solo story | Co-op story |
| **Versus** | Rounds with a winner | Time trials, races against a ghost | Cops and robbers, races, later battle royale |
| **Sandbox** | Free roam with toggles (police, traffic, time of day) | Today's game | A shared world to mess around in |

- **Playing together isn't a mode**, it's a layer that lets friends join any mode ([#1](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1)).
- **A mode is a set of rules over the same simulation**: which systems run, how you win or lose, which save it uses. It builds on the app-flow state machine ([#63](https://github.com/OliverRomhagen/vrigstad-joyride/issues/63)) and the sim split ([#49](https://github.com/OliverRomhagen/vrigstad-joyride/issues/49)).
- **Minigames live inside every mode**, not in a mode of their own.

### Activities

A smaller set of rules that takes over for a while, inside any mode. Ideas:

- **A case:** a noir mystery in a cosy village. Question people, find clues, accuse someone.
- **A party night:** friends play a board of short minigames around the village (the trisslott, bowling, the arcade).
- **Races, cops and robbers:** Versus is a playlist of these.

An activity's tone can differ from the rest of the game: a case can be darker than driving around.

## Saves

- Every mode with progress saves it ([#77](https://github.com/OliverRomhagen/vrigstad-joyride/issues/77)): Story always, Sandbox if you want to keep a world.
- **A shared world saves too**, like Project Zomboid: one section per player, so everyone gets their own money, clothes and quests back.
- One save format, alone or together: a snapshot of the sim's plain data.

## Appearance

What a person looks like is one piece of plain data (build, skin, face, hair, top, bottom, hat), shared by the player, NPCs and other players. NPCs roll it from a seed, which gives the village its variety ([#199](https://github.com/OliverRomhagen/vrigstad-joyride/issues/199)); the player changes it in a wardrobe first (where [#137](https://github.com/OliverRomhagen/vrigstad-joyride/issues/137) makes it a disguise), and the character builder ([#18](https://github.com/OliverRomhagen/vrigstad-joyride/issues/18)) comes later as UI over the same data.

## Maps

The game is generic systems running on a map. Vrigstad is the first map and stays the default. A map has two layers:

- **Geometry:** terrain, roads, buildings and water; for Vrigstad, from OpenStreetMap.
- **An authored layer:** named places (spawn, safehouses, the kiosk; [#74](https://github.com/OliverRomhagen/vrigstad-joyride/issues/74)), the people who live there and what they say ([#37](https://github.com/OliverRomhagen/vrigstad-joyride/issues/37)), quests ([#4](https://github.com/OliverRomhagen/vrigstad-joyride/issues/4)) and local flavour.

Systems ask for "a safehouse", never for coordinates, so the same game works on any map. Later maps, mainly for Sandbox: a village generated from a shareable seed, Småland that goes on past the edge, and "play your own village" from OSM. Anything can be procedural through its own random stream ([#73](https://github.com/OliverRomhagen/vrigstad-joyride/issues/73)); hand-made content stays the default where we have it.

A map is content (where things are, who's there); a mod changes rules.

## Lab ideas

Not started, for the lab when someone wants to try one:

- **Talk your way out of *Gripen!*** with speech-to-text and a small language model in the browser. It only proposes; the game's rules decide.
- **Shouting:** the microphone's volume scares off cats, horses and protesters ([#127](https://github.com/OliverRomhagen/vrigstad-joyride/issues/127)). No AI needed.
- **Dialect minigame:** say "inte för allt smör i Småland" and speech-to-text scores it ([#142](https://github.com/OliverRomhagen/vrigstad-joyride/issues/142)).
- **Order by voice** at the kiosk, trisslotter included.
- **Village gossip:** people bring up what you did ("va de du som körde i sjön?").
- **Radio Vrigstad** in the car: a host's chatter and made-up ads, generated at build time.
