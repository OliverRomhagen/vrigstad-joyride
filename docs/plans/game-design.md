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

Where we started: the charm of the LEGO games with the excitement of Borderlands. Anything grimmer would be a mod. The look, the feel and the lines we don't cross are discussed in [Style, feel and tone](style-and-tone.md).

**Open:** does this core hold?

### Mechanics worth borrowing

Add a row for your favourite: a game, a mechanic or two, why it fits, and what it costs on a phone.

| From | Mechanic | Why it fits | Cost |
|---|---|---|---|
| Red Dead Revolver | Dead Eye: slow motion, mark targets, fire them all at once | Shooting about timing rather than aim; marking works with a finger | Slow motion has to fit the deterministic sim |
| Red Dead Revolver | Duels: a staged, timed showdown | A ready-made activity, and an ending for a quest | Small: a camera, a timer, one input |
| Borderlands | Weapons with silly names and stats | Humour in every pickup | None beyond the weapons lab |
| Red Dead Revolver | A strong colour grade on simple scenes | Does a lot with little; gives grading a job ([#140](https://github.com/OliverRomhagen/vrigstad-joyride/issues/140)) | Low: a post effect |
| LEGO games | Things that break into pieces; collectibles everywhere | Rewards poking around | Many small physics objects |
| Sly 3 | A crew of oddballs and a heist plan in clear steps, each a small game | Gives quests a shape that's easy to follow, and the village's characters a job | Content more than code: each step is an activity |
| South Park: The Stick of Truth | Everyday things as weapons and quests; wacko, but the chain of events is easy to follow | Our gegga, trisslott and EPA-traktorer are exactly that kind of everyday | None beyond writing |
| The Sims | Default builds you start from and change | A car's tuning, an outfit or a weapon's tiers as ready-made builds, not a ceiling | A slot for each part, which the inventory ([#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713)) has to hold |
| Paralives | The Sims' life sim in one open town: walk out of your house and into the shops, parks and neighbours' homes without a loading screen | Vrigstad is already one open village, and every house stands on its own plot ([#401](https://github.com/OliverRomhagen/vrigstad-joyride/issues/401)): a door you can go through would make it a place people live in | High: interiors for houses we only have outsides for |
| GTA | Wanted stars, safehouses and minigames inside the world | Where our open world started ([#2](https://github.com/OliverRomhagen/vrigstad-joyride/issues/2), [#11](https://github.com/OliverRomhagen/vrigstad-joyride/issues/11)) | Built in part; each minigame is content of its own |
| Need for Speed: Underground 2 | A garage where every part you pick shows on the car right away, with a score for how far it's built | Plåt-Pelle's garage at Skroten already has the try-on, the circling camera and paint ([#3](https://github.com/OliverRomhagen/vrigstad-joyride/issues/3), [#441](https://github.com/OliverRomhagen/vrigstad-joyride/pull/441), [#442](https://github.com/OliverRomhagen/vrigstad-joyride/pull/442), [#778](https://github.com/OliverRomhagen/vrigstad-joyride/pull/778)); what's left is parts you can see on the body, and a score such as Raggarpoäng ([#464](https://github.com/OliverRomhagen/vrigstad-joyride/issues/464)) | Parts on the body have to fit each car's model, made in Blender |
| Need for Speed: Most Wanted | Heat that rises the longer a chase lasts, things to knock down on the police behind you, spots to hide in while it cools, and a respray that changes how wanted you are | Gives the stars and the evade more to play with: a barn door, a stack of hay bales, a new coat of paint at Skroten | Physics for what falls, which Rapier has. Heat over time would change a rule: today a star comes for each crime |
| Goat Simulator | A chaos sandbox: the physics is the joke | The model for the sandbox mode ([#544](https://github.com/OliverRomhagen/vrigstad-joyride/issues/544)): turn the gravity down and watch the mailboxes fly | Many physics objects at once |
| Pokémon Snap, Red Dead Redemption 2 | A camera: Snap scores each photo and fills a catalogue; RDR2's photo mode keeps the moments the game makes | The birding hobby ([#327](https://github.com/OliverRomhagen/vrigstad-joyride/issues/327)) is Snap's loop in our woods | Low: a free camera and a screenshot |
| DayZ, Rust | A shared world where players are each other's story: crews, bases, rivalries | Safehouse gangs ([#746](https://github.com/OliverRomhagen/vrigstad-joyride/issues/746)), minus the cruelty: gegga and dans, not death | Needs multiplayer ([#1](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1)) |
| GTA: San Andreas | Gang wars: start a war on a rival's turf, survive its waves, and the map turns your colour | The gang war ([#1052](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1052)): Vrigstad's areas held by its gangs, on the full-screen map | Gangs the game runs, fighting on their own, which our pedestrians don't yet; player crews ([#746](https://github.com/OliverRomhagen/vrigstad-joyride/issues/746)) need multiplayer ([#1](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1)) |
| Bully | Cliques, each with its own respect for you; pleasing one can cost you another | Per-gang trust on top of the village's reputation ([#702](https://github.com/OliverRomhagen/vrigstad-joyride/issues/702)), which opens the gang war | Low once the reputation is built: one number per gang |
| The Godfather | Take over the town shop by shop: lean on the owner, and the shop pays you | What holding an area gives in the gang war ([#1052](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1052)): the kiosk, Plåt-Pelle's garage at Skroten. Owners won over, not beaten: gegga on the rival's sign, a dans on the doorstep | Content more than code: each shop is a small scene |
| Saints Row 2 | Absurd side activities that earn the respect you need before you can take more of the city | Earn the right to start a gang war ([#1052](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1052)) with a silly local job: an EPA-traktor race, a dansband gig | Content more than code: each activity is a small game |
| Splatoon | Turf war: cover the ground in your team's colour, and the map shows who holds what | Gegga stays where it hits, and a gang is its colour ([#1022](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1022)); turf you can see ([#1052](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1052)) | Painting the ground needs a layer of paint that stays, at a phone's cost |
| Red Dead Redemption: Undead Nightmare; Project Zomboid | Undead Nightmare: the main game's map and towns overrun by the dead. Project Zomboid: noise draws the horde, so a loud car is a risk | The zombie mode ([#1047](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1047)): the same village, cars and day cycle. A separate mode that is darker on purpose, gore included, but still Vrigstad's humour | Many chasing villagers at once and their AI; a night long enough to survive (today it's skipped); with friends needs multiplayer ([#1](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1)) |
| The Simpsons: Hit & Run | A small comic town to drive around: a gag on every corner, things to collect, the townspeople's errands as missions | The nearest game to ours in shape: one known place, small and dense, driving between jokes | Content more than code |
| Burnout 3 | Crashes as the reward: a slow crash camera, takedowns that score | "A crash should be a laugh and a jolt" | Slow motion has to fit the deterministic sim, as for Dead Eye |
| Wreckfest, FlatOut | Racing where contact is the point, and wrecks that stay bent | Races at the Hagabanan cross track ([#765](https://github.com/OliverRomhagen/vrigstad-joyride/pull/765)) and the car damage we have | Damage is built; drivers that race aren't |
| My Summer Car | A rural Nordic car built bolt by bolt, between chores, beer and the sauna | The closest cousin to our car culture, in Finland | Bolt by bolt is too fine for a phone: borrow its tone, not its depth |
| Untitled Goose Game | A village and a to-do list of pranks; people react and put things right | Mischief without cruelty, and errands with a twist ([#720](https://github.com/OliverRomhagen/vrigstad-joyride/issues/720)) | Low: rules and reactions on what's already there |
| Animal Crossing | A village on the real clock, with neighbours who remember you | The real-clock village ([#755](https://github.com/OliverRomhagen/vrigstad-joyride/issues/755)) and the village remembering you ([#702](https://github.com/OliverRomhagen/vrigstad-joyride/issues/702)) | Low for the clock; the memory needs saves ([#77](https://github.com/OliverRomhagen/vrigstad-joyride/issues/77)) |
| Hela: of Mice & Magic | A small creature in a forest in northern Sweden, gathering ingredients for potions, with up to four friends dropping in to help | Foraging Småland's plants and mushrooms ([#446](https://github.com/OliverRomhagen/vrigstad-joyride/issues/446)) as a loop with a use, not only a collection; and a look for our woods, cosy and Swedish without being twee | Low for the loop on top of foraging; co-op needs multiplayer ([#1](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1)) |
| Mario Kart | The drift's mini-turbo: the sparks change colour as it charges | Already in our drift ([#174](https://github.com/OliverRomhagen/vrigstad-joyride/pull/174)) | Built |
| Crazy Taxi | Timed drives: pick someone up, get them there before the clock runs out | A ready-made errand for a village where you drive everywhere ([#720](https://github.com/OliverRomhagen/vrigstad-joyride/issues/720)) | Low: a timer and a drop-off point |

## Ways to play

Newer issues replaced the first idea of three modes (Story, Versus, Sandbox). Where it stands ([#740](https://github.com/OliverRomhagen/vrigstad-joyride/issues/740)):

- **One world that keeps going** ([#741](https://github.com/OliverRomhagen/vrigstad-joyride/issues/741)): no single player or multiplayer to choose between. You start a world and it is yours; share a code and friends are in it with you. Story is a set of rules on that world, not a mode of its own.
- **Quick modes are rounds** ([#742](https://github.com/OliverRomhagen/vrigstad-joyride/issues/742)): teams, a countdown, a timer, a score and a rematch, shared by races, capture the flag, cops and robbers and the like.
- **A sandbox mode puts the game's numbers in the player's hands** ([#544](https://github.com/OliverRomhagen/vrigstad-joyride/issues/544)): gravity, grip, how far things fly.
- **A village on the real clock** ([#755](https://github.com/OliverRomhagen/vrigstad-joyride/issues/755)) proposes a mode too; decide it with the persisting world.
- **The networking** stays in [#1](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1); a lab prototype over tabs and WebRTC is [#411](https://github.com/OliverRomhagen/vrigstad-joyride/pull/411).
- **Minigames live inside the world**, not in a mode of their own.
- **Factions are the weather every mode is played in**, proposed: players play a gang, while a faction is never picked and acts the same everywhere. The police are the first ([police.md](npc-drafts/police.md)): crooked, a ladder from two old constables to Landsfiskalen, raids, a truce in the hero battle, and the authorities (myndigheterna) as a second branch that costs you money rather than freedom.

### Activities

A smaller set of rules that takes over for a while, in the world or in a quick mode. Ideas:

- **A case:** a noir mystery in a cosy village, as in Cluedo or Among Us. Question people, find clues, accuse someone.
- **A party night:** friends play a board of short minigames around the village, Mario Party style (the trisslott, bowling, the arcade).
- **Races, cops and robbers:** the quick modes. The cross track at Hagabanan is being built ([#765](https://github.com/OliverRomhagen/vrigstad-joyride/pull/765) and the PRs stacked on it); its race rules aren't.
- **Hobbies:** collect-and-complete loops: photographing birds ([#327](https://github.com/OliverRomhagen/vrigstad-joyride/issues/327)), foraging for a herbarium ([#446](https://github.com/OliverRomhagen/vrigstad-joyride/issues/446)), digging up treasure ([#338](https://github.com/OliverRomhagen/vrigstad-joyride/issues/338)).
- **Loppis on Torget:** a flea market of stalls with silly-named junk, haggled for with a small timing game. Some finds are items for the power slots ([#1600](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1600)); the stalls are the builder's market stall ([#1252](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1252)). Open on Saturdays once the game has days of the week, as the real-clock village would give it ([#755](https://github.com/OliverRomhagen/vrigstad-joyride/issues/755)); by day until then.
- **The paper round:** at first light, on a moped or the motocross bike, throw the morning paper onto porches and into mailboxes, scored street by street. Houses have mailboxes; porches are coming ([#1340](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1340)).
- **Hitchhikers on Jönköpingsvägen:** each a small character with somewhere to go, a quirk and a running commentary in Småland Swedish (a gossip, a lost German tourist, someone with a crate of crayfish). Builds on the Crazy Taxi row's timed drives ([#720](https://github.com/OliverRomhagen/vrigstad-joyride/issues/720)): what's new is who's in the passenger seat.
- **Traktordrag at Hagabanan:** pull a weighted sled with an EPA-traktor or the John Deere, so Skroten's upgrades have a contest to matter in, with no AI drivers needed.
- **Kräftskiva night:** a late-summer evening when Torget fills, a dansband plays (the gig from the Saints Row row), the police call a truce and the emotes become a dance-off. A first concrete event for seasons and holidays ([#114](https://github.com/OliverRomhagen/vrigstad-joyride/issues/114)).

An activity's tone can differ from the rest of the game: a case can be darker than driving around.

## Saves

- The world you keep saves ([#77](https://github.com/OliverRomhagen/vrigstad-joyride/issues/77)), like Project Zomboid: one section per player, so everyone gets their own money, clothes and quests back ([#723](https://github.com/OliverRomhagen/vrigstad-joyride/issues/723)).
- A save and a friend joining a world use one world format ([#794](https://github.com/OliverRomhagen/vrigstad-joyride/issues/794)): a snapshot of the sim's plain data.

## Progress

- **The village remembers you** ([#702](https://github.com/OliverRomhagen/vrigstad-joyride/issues/702)): a reputation that moves slowly, from what people see you do.
- **Money and what you own:** an economy ([#76](https://github.com/OliverRomhagen/vrigstad-joyride/issues/76)) and one inventory ([#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713)).
- **Your car:** Skroten buys, sells, mends and restyles cars ([#683](https://github.com/OliverRomhagen/vrigstad-joyride/issues/683)), with garages to tune them ([#3](https://github.com/OliverRomhagen/vrigstad-joyride/issues/3)). Cars and weapons could share one way of being built from parts: [Builds](builds.md).
- **Quests start small:** a guided first mission ([#79](https://github.com/OliverRomhagen/vrigstad-joyride/issues/79)), conversations with choices written as data ([#719](https://github.com/OliverRomhagen/vrigstad-joyride/issues/719)), and errands from named characters ([#720](https://github.com/OliverRomhagen/vrigstad-joyride/issues/720)), on the way to quests ([#4](https://github.com/OliverRomhagen/vrigstad-joyride/issues/4)).

## Appearance

What a person looks like is one piece of plain data (build, skin, face, hair, top, bottom, hat), shared by the player, NPCs and other players. NPCs roll it from a seed, which gives the village its variety ([#199](https://github.com/OliverRomhagen/vrigstad-joyride/issues/199); a first draft rolls skin tones only, [#348](https://github.com/OliverRomhagen/vrigstad-joyride/pull/348)); the player changes it in a wardrobe first (where [#137](https://github.com/OliverRomhagen/vrigstad-joyride/issues/137) makes it a disguise), and the character builder ([#18](https://github.com/OliverRomhagen/vrigstad-joyride/issues/18)) comes later as UI over the same data.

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
