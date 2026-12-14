# The police: a faction, not a gang

A proposal, nothing decided. From the `game-designer`, `art-director`, `writer` and `level-designer` agents, for the
hero battle (`docs/plans/hero-battle.md`, [#1114](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1114)) and
the police everywhere else. The bodies are drafted in `people-model.ts`, under **Polisen** in the workbench. The ideas
hang off tickets that already exist (listed at the end), so none needs a ticket of its own yet.

![Bygdepolisen, Värnamokonstapeln, the same at three stars, and P-vakten](police.png)
![Konstapel Donk and Konstapel Dunk, Bygdestyrkan and Landsfiskalen](police-classic.png)

## A faction, not a gang

**Players play a gang; a faction is the weather they play in.** A faction:

- is never picked as a hero and never owned by a team;
- has an agenda of its own, written as rules players can read: noise, area held, money owed;
- acts the same in every mode, with the same people, the same heat and the same price;
- can be dodged, fooled, bribed and briefly ganged up on, but never joined and never beaten for good: shoved, never
  hurt, and it always comes back.

The police aren't the good guys. They're a satire of the institution, as South Park and The Simpsons do it: slow,
greedy, keen in the wrong places and fond of paperwork. Never of real people, and nobody dies.

## The ladder

| Step | Who | Open world | Rounds |
|---|---|---|---|
| Before the stars | **Konstapel Donk and Konstapel Dunk**, the village's two oldest constables, on bicycles: a wink at Kling and Klang | They notice you (the face of "the police see you", [#1124](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1124)), blow the whistle and call it in. Escaping them is slapstick: they collide, argue and lose you | The first _Polisen kommer_, if a round is quiet |
| ★ | **Bygdepolisen**, the village's own, slow and fond of everyone | one car, as now | _Polisen kommer_ (below) |
| ★★ | **Värnamokonstapeln**, keen, from the city, lost on the village roads | officers on foot, with cuffs you can see | a second visit, if the bars are close |
| ★★★ | **Värnamokonstapeln** in a helmet, with a shield | roadblocks ahead of you | — |
| A raid | **Bygdestyrkan**, the village's own SWAT, sent when Värnamo doesn't come | _tillslag_: a street shut for two minutes round a random house, the rest of the village unwatched meanwhile | raids on the point, or on a base |
| Above the stars | **Landsfiskalen**: the old office (1918–1964) that was police chief, prosecutor and debt collector in one, back as the kommun's law machine | not a fourth star: he comes for **unpaid fines** over a set amount, takes your car to Skroten and your kronor | only in overtime or sudden death |

Keeping Landsfiskalen off the star count leaves the stars' rule alone (one car per star, lose them at 170 m for 18 s):
he's the end of the money loop, not a harder chase.

## Crooked

- **Mutan, the bribe:** at _Gripen!_, pay instead of the fine: keep your car and your place, and lose one star instead
  of all. Bygdepolisen takes it; Värnamo refuses the first time ("Jag är inte sån!"), then asks double. Each bribe
  raises the next one's price: they learn you pay.
- **Beslag, confiscation:** caught with a weapon, it's taken, and turns up at Skroten at a markup, the police taking a
  cut.
- **The speed trap funds the party:** fines from the trap fill a _polisfest_ jar. When it's full, the whole force is at
  the party for a few in-game hours and no stars spawn. Feed the trap on purpose to buy a lawless night: the corruption
  becomes a tool.
- **Looking the other way:** Bygdepolisen doesn't stop raggare cars ("svågern"); drive one and your speeding is ignored
  at one star.
- **The quarterly report:** near the end of the in-game month, Värnamo needs arrests and takes anyone, pedestrians too.
- **Tips:** pay the kiosk keeper and the next raid goes to someone else.

## In every mode

| Mode | The police there |
|---|---|
| Open world | the ladder by stars, the bribe, the speed trap and the party, raids, Landsfiskalen for debt |
| Hero battle ([#1114](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1114)) | _Polisen kommer_ and the truce (below) |
| Gang war ([#1052](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1052)) | raids go to whoever holds the most area: a catch-up rule. A tip at the kiosk sends one to a rival |
| Safehouse gangs ([#746](https://github.com/OliverRomhagen/vrigstad-joyride/issues/746)) | Bygdestyrkan raids the base with the most loot; while a raid is on every base is hot, so everyone lies low. A tip shows a rival's base to the police, not to you |
| Rounds ([#742](https://github.com/OliverRomhagen/vrigstad-joyride/issues/742)) | cops and robbers uses the ladder as its difficulty |

### _Polisen kommer_ in the hero battle

He doesn't sit in the counter triangle: he goes after whoever is loudest, so he adds pressure to every matchup without
beating any gang.

- **When:** the first time a team's bar reaches 50%, a siren from 45% so it never feels random. A catch-up rule: it
  slows the leading team.
- **How:** the patrol car comes down Gästgivaregatan, the one road neither team starts on, parks across Torget's north
  tip and stays as cover. He walks about 45 m to the point, about 35 s: the walk is the event.
- **On the point,** neither bar moves, and he cuffs the hero near him who used a move most recently, shown by a noise
  meter built on the NPC plan's hearing. Cuffing has a 1.6 s wind-up you can see and hear, and a teammate's shove
  stops it. Caught is _Utslagen_ with **Gripen!** on the HUD, about 4 s in the car's back seat.
- **The truce, without a truce button:** both teams win by keeping still. If everyone on the point stays quiet for
  5 s, he loses interest and leaves early: **hiding together**. Using a move breaks it, makes noise, and he takes you: a
  prisoner's dilemma the noise rule enforces by itself. **Beating him back together:** shoves from both teams fill one
  shared _Ut med snuten_ meter, and when it's full he leaves. Then a 3 s countdown and the bars run again.
- **He leaves** after 30 s, after two arrests, or when the meter fills. Heroes can shove him, never hurt him; he
  ignores gegga, which also says he's neutral.

The point moves to the wide south end of Torget, about (−12, 48), so the kiosk is the one hard cover, 22 m north; team
A starts at the bridge's west end (−80, −13), team B down Växjövägen (14, 135). Check each with `?at=` first.

### Kits

Starting values, in hero-battle.md's format: wind-up / duration / cooldown in seconds. Bygdepolisen's kit is the
event's; both kits are heroes only if a "cops against everyone" mode comes.

**Bygdepolisen** (200 HP, 90%)

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Passive: **Lugn i stormen** | — | — | shoves move him half as far; can't be knocked down | — | shove him twice |
| **Stanna!** | 60° cone, 12 m | 0.6 / 1.5 / 8 | slowed 50% | hand up, the whistle | break his line of sight |
| **Handbojorna** | 2.5 m | 1.6 / — / 4 | _Gripen!_ | unclips the cuffs, they jingle | keep moving; a teammate's shove |
| Ultimate: **Vägspärren** | a 12 m line across a road | 1.0 / 8 / — | a wall that stops dashes and charges, not shots | blue lights fold out | go round, or over a fence |

**P-vakten** (100 HP, 100%)

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Passive: **Lappen** | — | — | anyone he hits is shown to his team 5 s | a yellow ticket on their back | stay out of his sight |
| **Boten** | thrown 15 m | 0.4 / 1.5 / 9 | silence | he licks his pen | sidestep it |
| **Hjullåset** | placed, 1 m | 1.0 / 30 / 10 | root 1.5 s | a yellow clamp on the ground | look where you step |
| Ultimate: **Bärgaren** | a 20 m line | 1.2 / 1.5 / — | pulls everyone within 3 m 8 m along it | reversing beeps | step aside |

Two new effects beside the plan's list: **pull** and **caught**.

## Myndigheterna: the authorities, ideas only

A second branch of the same faction: where the police cost you your freedom, the authorities cost you money and
patience. Not drafted as bodies; each would be one more way the village makes your life difficult and expensive.

- **Kronofogden** seals your car until a debt is paid; Landsfiskalen is his violent, armed relative.
- **Bilbesiktningsmannen** fails your EPA-traktor and sends you for re-inspection; a car that fails drives at 30 km/h.
- **TV-licenskontrollanten** knocks on safehouse doors and listens for a television: nostalgia, the licence went in 2019.
- **Fiskevårdaren** checks your fishing card at Slättsjön.
- **Bygglovshandläggaren** orders your garage at Skroten torn down; he stamps "avslag" (rejected) on everything.
- **Sotaren** writes up your chimney and sends a bill.
- **Gråsossen**, the grey party functionary in a grey cardigan, needs the maintainers' go-ahead: it points at a real
  party. Without one, the same grey bureaucrat with no party, _Handläggaren_.

## The look

The art-director agent's design, in two rounds; the first renders are kept as `police-v1*.png`.

- **The thread:** a peaked cap whose crown is wider than the head (Landsfiskalen's grows into three), a steel badge,
  a belt of pouches, and a blue stripe on the soles, which the chase camera sees from behind.
- **The family colour is a pattern:** reflex lime `#d6ec3c` with blue `#2f62b8` checks, never one without the other, so
  it can't read as the EPA gang's green or the kiosk's yellow.
- **No red anywhere,** as Swedish police lights are blue. Navy `#33426a`, lifted off the ink. Badges are made up and
  steel, never gold.
- **The old guard:** Donk and Dunk still wear the uniform they were issued, older than the vest: serge faded greyer
  than today's navy, two rows of brass buttons (on police, brass means the old days, and only they have it) and cream
  gloves, which pass up to Landsfiskalen, and which P-vakten copies.
- **Village-built:** gaffer tape, hose clamps, hockey pads, a bike lamp for a blue light.
- **Crooked, in the details:** Bygdepolisen's belt holds Wagge's confiscated fuzzy dice, Donk has a wad of notes in
  his cap band, Dunk eats the evidence (a korv, mustard down the buttons), and Landsfiskalen's chest is a P-automat, so
  the fines go straight into him. The Värnamo officer stays honest: the satire needs one straight man.

| | Who | Body | Signature |
|---|---|---|---|
| | **Konstapel Donk** | 2.16 m, tall and thin, one hand up in a "Stopp!" at traffic that isn't there | the notes in his cap band |
| | **Konstapel Dunk** | 1.67 m, a pear, his cap a size too small | a korv mid-bite |
| ★ | **Bygdepolisen** | 1.79 m, a block | a cream speed gun, its battery held on with a hose clamp; a smiling walrus moustache |
| ★★ | **Värnamokonstapeln** | 1.93 m, a deep box on stilts | a tourist map of Vrigstad with the kiosk's price sticker on it |
| ★★★ | the same | + a helmet, visor up over his shades | a taped shield with the gegga it caught |
| raid | **Bygdestyrkan** | 1.98 m, the widest shoulders in the cast | a moped helmet with a bike lamp, a leaf blower that blows gegga back |
| above | **Landsfiskalen** | 2.40 m | a rubber stamp the size of a sledgehammer, a P-skiva for a monocle, a robe of fines |
| — | **P-vakten**, who wishes he were police | 1.66 m, thin, municipal grey | a cap a size too big, a badge bigger than theirs |

Each is 20–41 boxes. Landsfiskalen is about 490 triangles, a little over the jägare's 468; every prop stays in the body
mesh, so a person is still about 7 draw calls.

![Side-on](police-side.png)
![The old guard side-on](police-classic-side.png)

**The two tests.** In solid black, the cap and each body's block (Donk's raised arm, Dunk's pear, Bygdestyrkan's hump,
Landsfiskalen's stepped crowns and stamp) stand apart from the jägare's brim and Wagge's quiff. In grey, the police are
the only ones with a light band between a dark cap and dark legs.

![Beside the families, in solid black](police-silhouette.png)
![In grey](police-gray.png)
![In colour, beside the families](police-cast.png)

## Lines

From the `writer` agent; more in its notes, to be placed with the features.

- Bygdepolisen: ”Nämen hej! Ja ska bara gripa dej lite, sen kan vi prata.” (Well hi! I'll just arrest you a bit, then
  we can chat.)
- Värnamokonstapeln: ”STANNA! Eh… va heter den här gatan?” (STOP! Er… what's this street called?)
- Donk and Dunk: ”Ska vi ringa efter förstärkning?” / ”Vi ä förstärkningen.” (Should we call for backup? / We are the
  backup.)
- Bygdestyrkan: ”Taktisk entré om tre… två… dörren ä ju olåst.” (Tactical entry in three… two… oh, the door's
  unlocked.)
- Landsfiskalen: ”JAG ÄR LAGEN. JAG ÄR DOMEN. KORT ELLER KONTANT?” (I AM THE LAW. I AM THE VERDICT. CARD OR CASH?), a
  nod to Judge Dredd's line.
- P-vakten: ”Ja ä nästan polis. Ja har mössa å allt.” (I'm almost police. I've got the cap and everything.)
- A bribe: ”…Ja tar kontanter. Å en korv.” (…I take cash. And a hot dog.)
- The truce: ”Vapenvila?” / ”Vapenvila. Tills snuten åker.” (Truce? / Truce. Until the cops leave.)

## Places

- **The police's lay-by** on Jönköpingsvägen at the village's western edge, about (−330, −51), the road in from
  Värnamo, with a thermos on the dashboard, and **the speed trap** there: over 50 km/h, a flash, your photo on the HUD
  and a fine for the party jar.
- **The coffee break:** at one hour of the day his car stands at the kiosk while he eats a korv med bröd; take it and
  you get three stars at once.
- **The kiosk keeper** sells to everyone, knows everyone, takes tips, and calls the police.

## Build first

1. **Mutan at _Gripen!_** (under [#649](https://github.com/OliverRomhagen/vrigstad-joyride/issues/649)): `busted()` in
   `src/game/actions.ts` already takes a fine scaled by your stars, so the bribe is one choice on that screen. It's the
   first crooked rule, so it sets the shape the others copy: a price that remembers you. The `economy-designer` agent
   sets its curve against the fine.
2. **The speed trap and the party jar** (also #649): one place, one counter and one "no stars spawn" timer, and the
   mechanic that shows the satire best.

The truce needs no work of its own: it comes with _Polisen kommer_, plus the shared shove meter.

## Where each idea belongs

| Idea | Ticket |
|---|---|
| Donk and Dunk noticing you | [#1124](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1124) "The police see you instead of always knowing where you are" |
| The ladder, raids, the bribe, the speed trap, the quarterly report | [#649](https://github.com/OliverRomhagen/vrigstad-joyride/issues/649) "The police behave like police" |
| _Polisen kommer_ and the truce | under [#1114](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1114), the hero battle |
| Raids on areas and bases | [#1052](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1052) "Gang war" and [#746](https://github.com/OliverRomhagen/vrigstad-joyride/issues/746) "Safehouse gangs" |
| Landsfiskalen, confiscation, the authorities | the economy [#76](https://github.com/OliverRomhagen/vrigstad-joyride/issues/76), the inventory [#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713), Skroten [#683](https://github.com/OliverRomhagen/vrigstad-joyride/issues/683) |
| What the police do about a held weapon | [#940](https://github.com/OliverRomhagen/vrigstad-joyride/issues/940) |

## Decisions only you can make

1. Can heroes hurt the officer? Proposed: shove yes, damage no.
2. What calls him in a round: the first team to 50% (proposed) or a fixed time?
3. Do officers on foot come to the open world's chase at two stars, or does it stay cars only?
4. Landsfiskalen for debt only (proposed), or a fourth star?
5. Is "the police look the other way for the raggare" fine with the maintainers? And Gråsossen?
6. The names: Donk and Dunk, Bygdestyrkan, Landsfiskalen.

## Not done

- Not seen at the chase camera's distance or under the game's light, like the rest of the drafts.
- The XC70's livery isn't compared with the vest; the two should share the lime and the blue.
- The numbers (the 5 s silence, the meter's size, how often raids come, when Landsfiskalen comes) are for the
  `systems-designer` agent.
