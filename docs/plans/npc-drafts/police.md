# The police: a neutral event, not a fifth gang

A proposal, nothing decided. From the `game-designer`, `art-director` and `level-designer` agents, for the hero battle
(`docs/plans/hero-battle.md`, [#1114](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1114)) and for the
police in the open world. The bodies are drafted in `people-model.ts`, under **Polisen** in the workbench
(`?model=g:police-local,police-city,police-riot,p-vakt`).

![The police: Bygdepolisen, Värnamokonstapeln, the same at three stars, and P-vakten](police.png)

## Where they fit

**Not a gang.** The four gangs already fill the four roles (tank, techie, damage, support), and a 4v4 team is one of
each. A police hero would overlap the pensioners' control role, and it would turn the joyride around: the player as the
law, beating villagers.

**A neutral event, once a round: _Polisen kommer_.** He doesn't sit in the counter triangle; he goes after whoever is
loudest, so he adds pressure to every matchup without beating any gang. It keeps the police the open world's
antagonist, with the rule players already know from the stars: stand still next to him and you're _Gripen!_

- **When:** the first time a team's bar reaches 50%. A siren from 45%, so it never feels random. It's a catch-up rule
  (it slows the leading team); the `systems-designer` agent checks whether it's too strong.
- **How he comes:** the patrol car from Värnamo comes down Gästgivaregatan, the one road neither team starts on, parks
  across Torget's north tip and stays there as cover for the rest of the round. He walks about 45 m to the point, about
  35 s: the walk is the event, and both teams see it coming.
- **On the point:** while he stands on it, neither bar moves: he's calming things down.
- **Who he takes:** the hero near him who used a move most recently, shown by a noise meter built on the NPC plan's
  hearing, so the same idea serves sneaking in the open world. Cuffs have a 1.6 s wind-up you can see and hear; a
  teammate's shove stops them. Caught is _Utslagen_ with the HUD saying **Gripen!**, about 4 s in the car's back seat.
- **Hurting him:** heroes can shove him, never hurt him. He ignores gegga, which also says he's neutral.
- **He leaves** after 30 s, or once he has caught two.

### The point moves

The 10 m circle at the Torget label would clip the kiosk. Put it in the wide south end, about (−12, 48): the kiosk is
then the one hard cover, 22 m north, splitting the square into a west lane and an east lane. Team A starts at the
bridge's west end (−80, −13), team B down Växjövägen (14, 135). Check each with `?at=` before building.

## The kits

Starting values, in hero-battle.md's format: wind-up / duration / cooldown in seconds.

**Bygdepolisen**: the event's officer, and a hero only if a "cops against everyone" mode comes later (200 HP, 90%).

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Passive: **Lugn i stormen** | — | — | shoves move him half as far; can't be knocked down | — | shove him twice |
| **Stanna!** | 60° cone, 12 m | 0.6 / 1.5 / 8 | slowed 50% | hand up, the whistle | break his line of sight |
| **Handbojorna** | 2.5 m | 1.6 / — / 4 | _Gripen!_ | unclips the cuffs, they jingle | keep moving; a teammate's shove |
| Ultimate: **Vägspärren** | a 12 m line across a road | 1.0 / 8 / — | a wall that stops dashes and charges, not shots | blue lights fold out | go round, or over a fence |

**P-vakten**: an ambient joke in the open world; area denial if he is ever a hero (100 HP, 100%).

| Move | Range | W / D / C | Effect | Tell | Counter |
|---|---|---|---|---|---|
| Passive: **Lappen** | — | — | anyone he hits is shown to his team 5 s | a yellow ticket on their back | stay out of his sight |
| **Boten** | thrown 15 m | 0.4 / 1.5 / 9 | silence | he licks his pen | sidestep it |
| **Hjullåset** | placed, 1 m | 1.0 / 30 / 10 | root 1.5 s | a yellow clamp on the ground | look where you step |
| Ultimate: **Bärgaren** | a 20 m line | 1.2 / 1.5 / — | pulls everyone within 3 m 8 m along it | reversing beeps | step aside |

Two new effects beside the plan's list: **pull** and **caught**.

### In the open world

The same entries, without changing the evade rule (170 m for 18 s):

- **1 star:** a car, as now, with Bygdepolisen in it.
- **2 stars:** when a police car stops within 9 m of you on foot, the Värnamo officer gets out and uses Stanna! and
  Handbojorna: today's hidden 1.6 s arrest timer becomes a cuffing you can see. This changes the core chase, so it goes
  with the NPC plan's "the police see you" ticket.
- **3 stars:** Vägspärren on the road ahead, the officer in his helmet behind it.
- **P-vakten** gives no stars: he clamps a car left on the pavement (3 s before it drives), and tickets a team's car
  left idling in the hero battle.

Police are enemies only, never companions. Hemvärnet stays out: soldiers sit badly with "nobody dies".

## The look

The art-director agent's design, drawn in `people-model.ts`:

- **The thread:** a flat peaked cap whose crown is wider than the head, a top line nobody else has, and a belt of
  pouches 4 cm proud at the hip.
- **The family colour is a pattern:** reflex lime `#d6ec3c` with blue `#2f62b8` checks along the vest's bottom, front
  and back. Lime only ever comes with the checks, so it can't read as the EPA gang's green or the kiosk's yellow.
- **No red anywhere,** as Swedish police lights are blue. Navy `#2c3a5c`, lifted off the ink. Badges are made up and
  steel, never gold.
- **Village-built:** tape and hose clamps, nothing tactical-shiny.
- **The stars are read from the gear:** the uniform stays; protection is added.

| | Who | Body | Signature |
|---|---|---|---|
| ★ | **Bygdepolisen**, the village's own, slow and fond of everyone | 1.79 m, a block: shoulders and belt one width, short legs | a cream speed gun, its battery held on with a hose clamp; a grey walrus moustache |
| ★★ | **Värnamokonstapeln**, keen, from the city, lost on the village roads | 1.93 m, a deep box on stilts | a tourist map of Vrigstad with the kiosk's price sticker on it; wraparound shades |
| ★★★ | the same, map put away | + a helmet with a lime band and a pale visor | a shield taped along its edges: the gegga catcher |
| — | **P-vakten**, who wishes he were police | 1.66 m, thin | their outline in municipal grey: a cap a size too big, a badge bigger than theirs, a ticket printer |

Each is 20–32 boxes, at most 444 triangles, under the jägare's 468, and every prop stays in the body mesh, so a person
is still about 7 draw calls.

![Side-on](police-side.png)

**The two tests.** In solid black, the cap and Bygdepolisen's block stand apart from the jägare's brim, the hood and the
quiff; P-vakten's oversized cap is the joke. In grey, the police are the only ones with a light band between a dark cap
and dark legs.

![Beside the families, in solid black](police-silhouette.png)
![In grey](police-gray.png)
![In colour](police-cast.png)

## Places

- **The police's lay-by:** on Jönköpingsvägen at the village's western edge, about (−330, −51), the road in from the
  Värnamo side, with a thermos on the dashboard. A **speed trap** there: past it over 50 km/h, a flash, your photo in
  the HUD and a fine.
- **The coffee break:** at one hour of the day his car stands at the kiosk while he eats a korv med bröd; take it and
  you get three stars at once.
- **The kiosk keeper calls him:** she knows everyone, sells to every family, and is the neutral hub the event starts
  from.

## Decisions only you can make

1. A neutral event (proposed), a fifth gang, a mode of its own, or out?
2. Can heroes hurt the officer? Proposed: shove yes, damage no.
3. What calls him: the first team to 50% (a catch-up rule, proposed) or a fixed time?
4. Do officers on foot come to the open world's chase at 2+ stars, or does it stay cars only?

## Not done

- Not seen at the chase camera's distance or under the game's light, like the rest of the drafts.
- The XC70's livery wasn't compared with the vest; the two should share the lime and the blue.
- No lines yet: the `writer` agent writes them ("Nu lugnar vi ner oss här" is a placeholder).
- Tickets, once decided: _Polisen kommer_ (Feature, `scope:police`, `lab`, blocked by the four-hero training yard), and
  officers on foot at 2+ stars (Feature, `scope:police`).
