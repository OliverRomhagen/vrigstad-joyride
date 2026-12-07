# Hero battle: pick a gang hero and fight in teams

A plan from the `game-designer` agent for [#1114](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1114), nothing in the game yet. **Every number is a starting value for the `systems-designer` agent.** The player has 100 HP today (`src/game/health.ts`).

## The idea in short

- **A quick mode, played in rounds** ([#742](https://github.com/OliverRomhagen/vrigstad-joyride/issues/742)): two small teams fight over a real place in Vrigstad. Overwatch is the model: every hero has a role and a handful of moves you learn to read.
- **Each gang is a role.** Raggarna are the tanks, EPA-gänget the quick techies, Jaktlaget the damage at range, and Pigga Pensionärer the support and control.
- **A hero is a named character from that gang**, with a main weapon, two or three moves, a passive and an ultimate.
- **A kit is written once, as data.** The same entry is what that character does as a hired or recruited companion in the NPC plan ([#1113](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1113)), and as an enemy in the open world (the raggare draft in [#1015](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1015), [#1016](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1016)).
- **Nobody dies.** At 0 HP you are _utslagen_: you flop over, birds circle your head, and you're back at your team's start a few seconds later.

## Where it sits in the loops

- **Moment to moment:** read a tell, answer it, land your own move. Every move has a wind-up you can see and hear, so losing a fight is always something you could have seen coming.
- **5–15 minutes:** a match is best of three rounds, about 10 minutes, then a rematch.
- **The session:** trying another hero, learning a matchup, and playing with friends. There are no unlocks in the first version.
- **The open world:** the kits feed back in as companions and gang enemies, and later the gang war ([#1052](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1052)) can use the same heroes.

## The roles, and why each gang fits

| Gang | Role | Overwatch's nearest | Why it fits |
|---|---|---|---|
| Raggarna | Tank: soak, protect, hold ground | Reinhardt, Winston | Slow, loud and wide. The draft already gives them close-range moves with big wind-ups |
| EPA-gänget | Techie: fast, dive, disrupt | Tracer, Sombra, Lúcio | Teenagers on energy drinks, BMX bikes and bass. They fight with gadgets more than guns |
| Jaktlaget | Damage at range | Widowmaker, Ana's rifle | They hit you from far off if you stand still. Hides, traps and a dog |
| Pigga Pensionärer | Support and control | Mei, Ana, Lúcio's heal | They stop you moving, and they keep their side going with coffee and buns |

### The counter triangle

- **Raggarna beat EPA-gänget.** The techies have little HP and must get close, which is where a raggare is deadly.
- **EPA-gänget beat Jaktlaget.** A BMX reaches a hunter on his stand before his shot is charged.
- **Jaktlaget beat Raggarna.** A big, slow target walking across open ground is what a rifle is for.
- **Pigga Pensionärer sit across the triangle.** They make any side last longer, and their root is the answer to EPA's speed. They lose to whoever reaches them first.

## The heroes

Each move's timings are wind-up / duration / cooldown, in seconds. A row marked "from the draft" keeps the raggare draft's numbers. HP and speed are against today's player (100 HP, 100% speed). Weapon names are the weapon drafts' (`docs/plans/paintball-pistol/`, in the same stack).

### Raggarna (tank)

**Tvåvåningsraggarn**: Wagge with Conny on his shoulders. The anchor. 250 HP, 80% speed.

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Passive: **Två våningar** | — | — | At 0 HP he topples into Wagge and Conny for 3 s (from the draft). Each has 30 HP; if one is still up after 3 s, they climb back up with 60 HP | the tower wobbles at low HP | knock out both halves inside the 3 s |
| **Motorhuven** (a chrome bonnet held up as a shield) | a 3 m wall in front | 0.3 / up to 6 / 8 after it drops or breaks | blocks shots, 300 HP of its own; he walks at 50% | chrome flash, both shout "Huven upp!" | go round it; it can't turn quickly |
| **Markslaget** (from the draft) | a circle of 3 m | 1.5 / 0.2 / 8 | knocked down 1.5 s, 15 HP | Wagge sways, Conny raises both arms, both shout | leave the circle; he walks at 60% during it |
| **Tutan** (from the draft) | a 120° wave rolling out to 10 m | 1.2 / 0.6 / 12 | staggered 0.5 s, shoved 3 m, no damage; new: also blows away shots in flight | the horn swells, Conny puffs his cheeks | stand behind them |
| Ultimate: **Raggarrundan** | a 15 m charge in a line | 0.8 / 1.2 / — | anyone within 2 m of the line is shoved 5 m and takes 20 HP; his team within 6 m takes 30% less for 4 s after | a horn tune, engine noise from nowhere | step aside: it can't turn |

**Wagge**: the brawler who protects one friend at a time. 200 HP, 95% speed.

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Passive: **Stadig** | — | — | shoves and staggers move him half as far | — | knock him down instead |
| **Rapen** (from the draft) | a 60° cone, 4 m deep | 0.8 / 0.3 / 6 | shoved 5 m back, 5 HP | leans back, thumps his chest, a low rumble | step out of the cone sideways, or get behind him |
| **Ta smällen** (take the hit) | a teammate within 6 m | 0.2 / 2 / 12 | that teammate's damage goes to Wagge, halved | arms spread wide, "Kom hit, grabben!" | switch to another target, or knock him down |
| Ultimate: **Burken** (he downs a whole can, then burps) | a 90° cone, 8 m deep | 2.0 / 0.5 / — | shoved 8 m, 15 HP, knocked down 1 s | he chugs for 2 s; a knockdown stops it | stop the chug, or get behind him |

Conny's gas clouds make a good third raggare later. Picking Tvåvåningsraggarn takes Wagge and Conny off your team's list.

### EPA-gänget (techie)

**EPA-lillebror**: the gang's youngest, the hardest to pin down. 90 HP, 120% speed.

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Weapon: **Basbazookan** | a cone, 6 m | — | bass pulses, 8 HP each, 3 a second | the green cone and the thump | stay out of 6 m |
| Passive: **Lillebror** | — | — | smallest body to hit; his knockdowns last 0.5 s less | — | splash and area moves |
| **BMX-hoppet** | a 10 m dash, over a curb or a low fence | 0.1 / 0.5 / 5, two charges | moves him | the freewheel's tick | Rut's yarn; a raggare circle where he lands |
| Ultimate: **Basdroppet** (from the weapon draft: "its bass drop knocks you over") | a circle of 8 m around him | 1.0 / instant / — | knocked down 1.5 s, 20 HP | a rising whine, the LEDs blink faster | get out, or knock him down during the build-up |

**EPA-DJ**: gadgets and the EPA-traktor. He carries no Dunken, so his weapon is Ärtpuffra, the kiosk's pistol. 100 HP, 110% speed.

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Passive: **Bas i bröstet** | his team within 10 m | — | move 10% faster | you hear the beat | split them up |
| **Högtalaren** (a speaker left on the ground) | a circle of 6 m around it | 0.5 / 15 / 15 | enemies inside are slowed 30%; it has 60 HP | green LED triangle, a thump every second | shoot it |
| **Fel låt** (wrong song; a phone thrown onto your Bluetooth) | thrown 12 m, a circle of 5 m | 0.6 flight / 2 / 12 | enemies inside can't use moves for 2 s | a ringtone chirp as it lands | leave the circle before it lands |
| Ultimate: **EPA:n kommer** | 40 m along a road, at 30 km/h | 1.5 / about 5 / — | he drives the EPA-traktor through with the boot open; anyone within 4 m dances 2 s; it stays as a wall for 8 s | the slow-vehicle triangle, a horn, and it is very slow | step aside: you have plenty of time, which is the joke |

### Jaktlaget (damage)

**Älgjägaren** (a working name): the club's marksman. 100 HP, 100% speed.

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Weapon: **Älgstudsare** | 60 m | charges 1.5 s | 30 HP, up to 70 at full charge, gegga | an orange glint from the scope | break the line of sight, close in |
| Passive: **Stilla som en stubbe** | — | — | after 2 s standing still, he charges 30% faster | he stops moving | make him move |
| **Jakttornet** (a hunting stand) | built where he stands | 1.5 / 20 / 20 | 2.5 m up, 150 HP | hammering | Markslaget or Tutan topples it |
| **Lockpipan** (an elk call) | a decoy up to 20 m away | 0.5 / 3 / 14 | enemies within 15 m of the decoy are shown to his team | a call from somewhere odd | stay away from the noise |
| Ultimate: **Gamla Bettan** | three bolts, 60 m | 8 s to fire them | each bolt goes through everyone in its line, 60 HP, gegga | the crossbow's crank, heard across the map | cover; Motorhuven stops one bolt |

**Unga jägaren** (a working name): the club's youngest, with traps and the dog. 100 HP, 105% speed.

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Weapon: **Luftgevär** | 25 m | — | 12 HP a shot, fast | — | — |
| Passive: **Snabba fötter** | — | — | runs 15% faster for 3 s after he's hit | — | — |
| **Älghunden** (the club's jämthund) | a target within 20 m he can see | 0.2 / 4 / 12 | the dog barks at the target: shown to his team, slowed 20% | barking | a fence stops the dog |
| **Snaran** (a tripwire of baler twine) | a 4 m line, two at once | 1.0 / 30 / 8 | the first enemy across is knocked down 1 s | bright orange twine | look where you step |
| Ultimate: **Drevet** (a driven hunt) | 30 m around him | 0.5 / 6 / — | every enemy is shown to his team through walls | hunting horns | go further than 30 m from him |

### Pigga Pensionärer (support and control)

**Freddie För Tusan**: the raggare's legend, who belongs to Pigga Pensionärer too (he wears both families' colours in the drafts). 110 HP, 90% speed.

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Weapon: **Rock-Rullen** | 25 m, six notes, 2 s to reload | — | a note takes 12 HP from an enemy or heals a teammate 15 | notes in the air | — |
| Passive: the aura (from the draft) | 15 m around him | — | his team moves 20% faster and their cooldowns are 20% shorter (in the draft, only raggare) | you hear his song before you see him | deal with him first, or draw the others out of range |
| **Allsång** (a sing-along) | 10 m around him | 0.5 / 3 / 14 | his team heals 30 HP over 3 s; he can't shoot | he raises his hat | knock him down to stop it |
| Ultimate: **Sista dansen** (the last dance) | 12 m around him | 1.0 / 2 / — | every enemy dances 2 s; his team can't be made to dance for 6 s | the song swells | knock him down during the wind-up |

**Rut** (a working name: the pensioner with the walker). 100 HP, 85% speed.

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Passive: **Har varit med förr** | — | — | can't be knocked down, only staggered 0.5 s | — | damage, not knockdowns |
| **Garnnystanet** (a ball of yarn) | thrown 15 m, slow | 0.3 / 1.2 / 9 | the first enemy hit can't move for 1.2 s | she pulls out her knitting | sidestep the slow ball |
| **Rollatorn** | parked where she stands | 0.5 / 12 / 12 | a low barrier that stops BMX dashes and charges, but not shots | the brakes click | go round it |
| **Termosen** (a thermos of coffee) | thrown 15 m, splashes 2 m | 0.3 / 3 / 10 | teammates in the splash heal 30 HP over 3 s | the cap unscrews | — |
| Ultimate: **Kyrkkaffet** (church coffee: a table with coffee and buns) | a circle of 6 m, for 8 s | 1.0 / 8 / — | her team inside heals 10 HP a second; enemies inside are slowed 50% (they're offered a bun) | a tablecloth snapped open | fight outside it |

### Rules for every kit

- **Ultimates charge from fighting:** damage dealt, healed or blocked. A steady fight fills one in about 90 s. Your own team sees your charge.
- **Nobody is locked down for long.** Dans lasts at most 2 s in this mode (6 s in the open world, `src/game/sim/ammo.ts`). After a knockdown, dance, root or silence ends, that hero can't get the same one again for 1.5 s.
- **New effects:** kits need these beside the ones `ammo.ts` has (splat, stare, throw, shove, damage, dance, spikes, spatter, puncture): knockdown, stagger, slow, root, silence, heal, reveal, and a shield with HP of its own.

## How a round plays

- **Teams:** 2v2 up to 4v4. You pick a hero from a different gang than your teammates' heroes, so a 4v4 team has one of each gang. You can change hero at your start after you've been knocked out.
- **The place:** Torget, proposed. It is the game's start and the place everyone knows. One point, a circle 10 m across on the square; the two teams start about 120 m apart along the main road, with parked cars as cover. Skroten (fenced, piles of scrap, good corners for tanks) is the second map.
- **The goal:** hold the point. A team alone on it fills its bar 1% a second, so 100 s wins. With both teams on it, neither bar moves. After 4 minutes the team ahead wins, and while the point is still contested the round runs on into overtime.
- **The shape** is #742's round: teams, a countdown, a timer, a score and a rematch, with only the scoring rule (holding the point) and best of three added by this mode.
- **Off for the mode:** police and stars, money, the kiosk, traffic. Pedestrians stay out of the point.

### Knocked out, not dead

At 0 HP the hero is _utslagen_. They flop over (the ragdolls), birds circle their head, they say a line the `writer` agent writes, and the HUD says **Utslagen!**, as it says _Gripen!_ when you're busted. Gegga stays bright, so it never reads as blood. They're back at their team's start after 8 s, plus 1 s for each minute the round has run, at most 12 s. Nobody lies there long, and there are no bodies.

## Cars in the mode

| Option | Trade-off |
|---|---|
| A. No cars except the moves that are vehicles (EPA:n kommer) | The cleanest test of the kits; but driving is the game's core, and it's missing here |
| B. A car at each team's start, to drive back to the fight; a car doesn't count on the point, and hitting a hero shoves them with little damage | Driving joins the mode at once; running people over needs a cap, and the map needs room to drive |
| C. Cars as heroes: the raggare's cruiser and the EPA-traktor driven all round | Very much us; but it means a whole second set of kits, and Rapier carrying the cars (#789) first |

**Recommended: A for the first slice, B as its own ticket right after.** Respawning only takes 8–12 s, so driving back is a pleasure before it's a need.

## The first playable slice

The smallest thing worth a playtest, behind `?lab=hero-battle`:

1. **Kits as data**, for four heroes: Tvåvåningsraggarn, EPA-lillebror, Älgjägaren and Freddie För Tusan. Each needs only one new effect or none, and between them they cover every role.
2. **A training yard at Torget:** one player and target dummies that use their moves on a timer. This tests tells and counters without the network.
3. **2v2 over the multiplayer lab** ([#411](https://github.com/OliverRomhagen/vrigstad-joyride/pull/411)): one map, the hold-the-point goal, best of three.

**Done when:** four people can play a best-of-three 2v2 on Torget in the preview. Every move shows its tell before it lands, and being knocked out reads as a joke, not a death. The playtest notes then answer this question about each hero: "Did you see what hit you?"

**Left for later**, each its own ticket: the other four heroes; Conny and the other characters; cars at the starts; Skroten as a map; more than 2v2; hero voice lines; unlocks and progress; bots to fill an empty team, through the companion AI.

## Decided

- Overwatch is the inspiration.
- The raggare are the tanks.
- EPA-gänget are the techies: quick, agile and disruptive.
- A hero's kit is the same role that a hired or recruited companion gets, written once as data.

## Open questions

1. Jaktlaget and Pigga Pensionärer need a role each. Are they damage and support, as proposed?
2. Can a team have two heroes from one gang, or one from each, as proposed? Or is a team always one gang, the way the gang war might want?
3. Is Freddie a Pigga Pensionär hero, as proposed, or a raggare? He belongs to both.
4. What are the real names of the two hunters and the pensioner? Rut, Älgjägaren and Unga jägaren are working names.
5. Should a companion use the same numbers as a player's hero, or a weaker copy of the same kit?
6. Do we test the kits on a training yard first (proposed), or wait for #411 and test them only between people?
7. Torget or Skroten for the first map?
8. Should Gamla Bettan, a legendary weapon, be an ultimate, or stay something you find in the open world?

## Tickets it would become

1. **Hero kits are data: moves with wind-up, duration, cooldown and effects** (Task, `scope:npc`). This sets the shape that companions and NPC gang enemies copy, so its shape goes to review before it's built. Adds the new effects to the effect list `ammo.ts` already has.
2. **Four heroes, one per gang, in a training yard at Torget** (Feature, `lab`). Blocked by 1.
3. **Hold the point on Torget: 2v2, best of three, in the multiplayer lab** (Feature, `scope:multiplayer`, `lab`). Blocked by 2 and #411, built on #742's rounds.
4. **Utslagen: a comic knockout and a respawn at your team's start** (Feature, `scope:player`).
5. **Lines for the eight heroes and their knockouts** (Task, for the `writer` agent).
6. **The other four heroes** (Feature). Blocked by 2.
7. **Cars at each team's start** (Feature, `scope:vehicles`). Blocked by 3.
8. **Skroten as a second map** (Feature, `scope:world`), with the `level-designer` agent.
9. **Companions use the hero kits** (Feature, `scope:npc`). Blocked by 1 and the NPC plan's companions ticket.
