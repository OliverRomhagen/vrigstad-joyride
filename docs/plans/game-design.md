# Game design: open plans

A draft for the team to discuss, not decided. What kind of game Vrigstad Joyride is growing into, and the ideas we haven't built yet. [ARCHITECTURE.md](../../ARCHITECTURE.md) is how the code is built; this is what it might build next. Disagree, add ideas, or cross out what we've dropped, in a PR.

Already built, so left out here: the cel-shaded look with outlines ([#598](https://github.com/OliverRomhagen/vrigstad-joyride/pull/598)), ragdolls, emotes, Rapier physics ([#809](https://github.com/OliverRomhagen/vrigstad-joyride/pull/809)), and the garage on the lift ([#778](https://github.com/OliverRomhagen/vrigstad-joyride/pull/778)). In the lab and still taking shape, so not repeated here: weapons that fire gegga ([#17](https://github.com/OliverRomhagen/vrigstad-joyride/issues/17)), the driver's view, and film grain ([#673](https://github.com/OliverRomhagen/vrigstad-joyride/pull/673)). The lab itself is in AGENTS.md ("Lab experiments").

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

## Ways to play

Newer issues replaced the first idea of three modes (Story, Versus, Sandbox). Where it stands ([#740](https://github.com/OliverRomhagen/vrigstad-joyride/issues/740)):

- **One world that keeps going** ([#741](https://github.com/OliverRomhagen/vrigstad-joyride/issues/741)): no single player or multiplayer to choose between. You start a world and it is yours; share a code and friends are in it with you. Story is a set of rules on that world, not a mode of its own.
- **Quick modes are rounds** ([#742](https://github.com/OliverRomhagen/vrigstad-joyride/issues/742)): teams, a countdown, a timer, a score and a rematch, shared by races, capture the flag, cops and robbers and the like.
- **A sandbox mode puts the game's numbers in the player's hands** ([#544](https://github.com/OliverRomhagen/vrigstad-joyride/issues/544)): gravity, grip, how far things fly.
- **A village on the real clock** ([#755](https://github.com/OliverRomhagen/vrigstad-joyride/issues/755)) proposes a mode too; decide it with the persisting world.
- **The networking** stays in [#1](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1); a lab prototype over tabs and WebRTC is [#411](https://github.com/OliverRomhagen/vrigstad-joyride/pull/411).
- **Minigames live inside the world**, not in a mode of their own.

### Activities

A smaller set of rules that takes over for a while, in the world or in a quick mode. Ideas:

- **A case:** a noir mystery in a cosy village. Question people, find clues, accuse someone.
- **A party night:** friends play a board of short minigames around the village (the trisslott, bowling, the arcade).
- **Races, cops and robbers:** the quick modes. The cross track at Hagabanan is being built ([#765](https://github.com/OliverRomhagen/vrigstad-joyride/pull/765) and the PRs stacked on it); its race rules aren't.
- **Hobbies:** collect-and-complete loops: photographing birds ([#327](https://github.com/OliverRomhagen/vrigstad-joyride/issues/327)), foraging for a herbarium ([#446](https://github.com/OliverRomhagen/vrigstad-joyride/issues/446)), digging up treasure ([#338](https://github.com/OliverRomhagen/vrigstad-joyride/issues/338)).

An activity's tone can differ from the rest of the game: a case can be darker than driving around.

## Saves

- The world you keep saves ([#77](https://github.com/OliverRomhagen/vrigstad-joyride/issues/77)), like Project Zomboid: one section per player, so everyone gets their own money, clothes and quests back ([#723](https://github.com/OliverRomhagen/vrigstad-joyride/issues/723)).
- A save and a friend joining a world use one world format ([#794](https://github.com/OliverRomhagen/vrigstad-joyride/issues/794)): a snapshot of the sim's plain data.

## Progress

- **The village remembers you** ([#702](https://github.com/OliverRomhagen/vrigstad-joyride/issues/702)): a reputation that moves slowly, from what people see you do.
- **Money and what you own:** an economy ([#76](https://github.com/OliverRomhagen/vrigstad-joyride/issues/76)) and one inventory ([#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713)).
- **Your car:** Skroten buys, sells, mends and restyles cars ([#683](https://github.com/OliverRomhagen/vrigstad-joyride/issues/683)), with garages to tune them ([#3](https://github.com/OliverRomhagen/vrigstad-joyride/issues/3)).
- **Quests start small:** a guided first mission ([#79](https://github.com/OliverRomhagen/vrigstad-joyride/issues/79)), conversations with choices written as data ([#719](https://github.com/OliverRomhagen/vrigstad-joyride/issues/719)), and errands from named characters ([#720](https://github.com/OliverRomhagen/vrigstad-joyride/issues/720)), on the way to quests ([#4](https://github.com/OliverRomhagen/vrigstad-joyride/issues/4)).

## Appearance

What a person looks like is one piece of plain data (build, skin, face, hair, top, bottom, hat), shared by the player, NPCs and other players. NPCs roll it from a seed, which gives the village its variety ([#199](https://github.com/OliverRomhagen/vrigstad-joyride/issues/199); a first draft rolls skin tones only, [#348](https://github.com/OliverRomhagen/vrigstad-joyride/pull/348)); the player changes it in a wardrobe first (where [#137](https://github.com/OliverRomhagen/vrigstad-joyride/issues/137) makes it a disguise), and the character builder ([#18](https://github.com/OliverRomhagen/vrigstad-joyride/issues/18)) comes later as UI over the same data.

### Character builder ([#18](https://github.com/OliverRomhagen/vrigstad-joyride/issues/18))

- **What the player gets:** a screen that edits their own appearance: build, skin, face, hair, top, bottom and hat, from the same options the wardrobe offers, with a live preview of the character.
- **Not in the first version:** body-part sliders, and anything that needs new character models, which come first. Other players seeing your look waits for multiplayer ([#1](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1)).
- **Open:** whether the builder needs an NSFW toggle to show or hide some options, as the owner raised on #18. Decide before any option like that is drawn.
- **Done when:** a player can change each of the seven parts and see it on their character, the choice survives a reload, and NPCs still roll their looks from the seed.

## Maps

The game is generic systems running on a map. Vrigstad is the first map and stays the default. A map has two layers:

- **Geometry:** terrain, roads, buildings and water; for Vrigstad, from OpenStreetMap.
- **An authored layer:** named places (spawn, safehouses, the kiosk; [#74](https://github.com/OliverRomhagen/vrigstad-joyride/issues/74)), the people who live there and what they say ([#37](https://github.com/OliverRomhagen/vrigstad-joyride/issues/37)), quests ([#4](https://github.com/OliverRomhagen/vrigstad-joyride/issues/4)) and local flavour.

Systems ask for "a safehouse", never for coordinates, so the same game works on any map. Later maps: more real places around Vrigstad ([#650](https://github.com/OliverRomhagen/vrigstad-joyride/issues/650)) and the towns nearby, Sävsjö ([#10](https://github.com/OliverRomhagen/vrigstad-joyride/issues/10)) and Moheda ([#14](https://github.com/OliverRomhagen/vrigstad-joyride/issues/14)); a village generated from a shareable seed; and "play your own village" from OSM. Anything can be procedural through its own random stream ([#73](https://github.com/OliverRomhagen/vrigstad-joyride/issues/73)); hand-made content stays the default where we have it.

A map is content (where things are, who's there); a mod changes rules. Over a map run the things that change it with time: world events ([#29](https://github.com/OliverRomhagen/vrigstad-joyride/issues/29)) and seasons and holidays ([#114](https://github.com/OliverRomhagen/vrigstad-joyride/issues/114)).

## Lab ideas

Not started, for the lab when someone wants to try one:

- **Talk your way out of *Gripen!*** with speech-to-text and a small language model in the browser. It only proposes; the game's rules decide.
- **Shouting:** the microphone's volume scares off cats, horses and the protesters on Torget ([#127](https://github.com/OliverRomhagen/vrigstad-joyride/issues/127)). No AI needed.
- **Dialect minigame:** say "inte för allt smör i Småland" and speech-to-text scores it. The saying itself is coming to people's lines ([#142](https://github.com/OliverRomhagen/vrigstad-joyride/issues/142)).
- **Order by voice** at the kiosk, trisslotter included.
- **Village gossip:** people bring up what you did ("va de du som körde i sjön?"), the spoken side of the reputation ([#702](https://github.com/OliverRomhagen/vrigstad-joyride/issues/702)).
- **Radio Vrigstad** in the car ([#13](https://github.com/OliverRomhagen/vrigstad-joyride/issues/13)): a host's chatter and made-up ads, generated at build time.
