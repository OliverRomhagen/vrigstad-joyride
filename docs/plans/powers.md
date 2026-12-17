# Powers: a character is a body and the powers it carries

A plan to discuss, nothing decided. It takes the idea in [builds.md](builds.md), that cars and weapons are a base and parts, all plain data, and applies it to the characters' own ways of moving: Conny's farts and EPA-lillebror's sneakers, and Kaparen's hook later. Disagree, add, or cross out, in a PR.

## The idea

- **A power is a domain's moves, as data.** Conny's whole way through the air is already one object of numbers (`CONNY` in `src/game/sim/conny.ts`, in the stack under [#1547 "feat(player): leave an EPA-lillebror afterimage the police chase"](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1547)) and a few rules. That object *is* the power Luft.
- **A character is a body and points spread over the powers.** The body is the look (a plan of parts, [#1043 "Build your own character in a creator worth getting lost in"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1043)); the points say how much of you goes into each power.
- **The drafted characters are default builds**, as tiers are for weapons: Conny is all in on Luft, lillebror all in on Fart. Your own character can copy one, or mix.
- **All in is a choice you feel.** Each power's last move comes only with everything in it. A specialist has that move and a taste of a second power; a hybrid gives it up for more of both.

The touchstone is DC Universe Online's way of building a hero: a way to move, a power set, and points spent along trees, with more points than one tree takes, so two heroes with the same powers still play differently. The other is [Odens öga](https://www.mobygames.com/game/58874/odens-oga/) (BigBite Interactive and Decam, with SVT, 1999), the computer game of SVT's Jupiter: comic Vikings after Odin's stolen eye, one who flies by farting, one on a magic carpet, one with a snake that spits. Conny's farts are already its closest cousin here. What to take from it is the comedy of a hero's way of moving being their whole character.

## The powers

Two exist, each in its own lab, and can be tried together in `?lab=powers` ([#1599 "feat(player): give the box person any build of powers in a lab"](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1599)).

| Power | Default build | Moves, in the order they unlock | The last move, all in |
|---|---|---|---|
| **Luft** (air) | Conny ([#1527 "Play as Conny with ?lab=conny, who farts to boost, hover and slam"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1527)) | a boost in the air, a hover | the slam: gas rings and dizzy stars |
| **Fart** (speed: the pun with Conny's farts is a bonus) | EPA-lillebror ([#1538 "Play as EPA-lillebror with ?lab=lillebror, whose sneakers burst fast"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1538)) | a burst, the wall run | the afterimage the police chase |

### Powers to come

Each from a character or a draft we already have, and each about more than getting around:

| Power | From | Moves, in order | The last move, all in |
|---|---|---|---|
| **Smyg** (stealth) | Kaparen ([#1484 "Play as Kaparen, the pirate sniper, with ?lab=kaparen"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1484)) | quiet steps, his hook pulling you up onto a roof or a car | **invisibility**: for a few seconds nobody sees you, so the police lose sight on the spot and the 18 s evade starts at once |
| **Dans** | Freddie För Tusan, and the weapons' dance, the players' favourite effect | a song that makes people near you dance, then the police too | *Sista dansen*, from the hero battle: everyone around you dances |
| **Kraft** (strength) | Wagge and the raggare | a burp that shoves people back, carrying and throwing a bin or a person | tipping a car over |
| **Kompis** (a companion) | Kaparen's crow, and the spitting snake in Odens öga | a creature that scouts or steals for you | it spits and blinds |

Invisibility needs a gentle tell, so a player can still be found: a shimmer and footprints in gravel, say. Dans's natural button is Use on the ground, which is already E (get in a car, buy at the kiosk): the first real clash between a power and the game's own buttons, to settle before it is built.

The hop is the body's, not a power's: every character jumps, and a power only changes how high (Luft's lower gravity).

## Points

- **More points than one power holds**: say 15 to place, and at most 10 in one power. All in is 10 and 5: one last move, and the first move of a second power. A 7 and 8 split has the first two moves of both, and neither last move.
- **Moves unlock at levels 3, 6 and 10.** Which levels is for the `systems-designer` agent.
- **The numbers move in steps, with the moves**, not a little with every point: a point you can't feel is a point wasted. At level 10 they are today's numbers (Conny's 12 m/s² gravity is Luft at 10), so today's characters stay exactly as they are.
- **Points come from using a power** (you get better at flying by flying), and **move only at a safehouse**: a choice you can undo anywhere, for free, isn't a choice. To be decided before the points are built, as it is what makes this part of the game rather than a menu.

```mermaid
flowchart LR
  body[Body: the look] --> char
  points[Points per power] --> resolve
  powers[Powers: moves, their levels, and their numbers at each step] --> resolve
  caps[Caps, in the tunables registry] --> resolve
  resolve[One rule] --> moves[The moves the player has, and their numbers] --> char[A character]
```

This is the same rule as builds.md: each number belongs to one power, which sets it, and it is capped.

## Buttons

On foot the player has Jump (the Brake button on a phone) and Use, so powers share them, by situation:

- **Each move claims one button in one situation**: Luft has Jump in the air and Use in the air; Fart has Jump while running, which then bursts instead of hopping (as lillebror does today). Those don't collide, which is why Conny and lillebror could already be one character.
- **When two powers claim the same one, the one with more points takes it**, and on a tie, the one you picked as your main. It is builds.md's "each characteristic belongs to one slot", for buttons.
- **Where you place points shows what each button will do**, so moving one point never changes a button without your seeing it.

## Hero battle

The hero battle ([#1114 "Pick a gang hero and fight in teams, each gang a role"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1114), plan in [hero-battle.md](hero-battle.md)) has fixed kits and no unlocks, and its lillebror and Conny aren't these: lillebror has a BMX and the Basbazookan, and Conny is half of the tank Tvåvåningsraggarn. So the battle keeps its fixed kits, which keeps it balanced, and points are for the open world. What the two share is the format: a power's moves are written in the battle's columns (wind-up, duration and cooldown, a tell, a counter), so a kit can later take a power's move as it is.

## What is already open, and what isn't

The code is heading this way: each character's numbers are one plain-data object in the tunables registry, and their rules are pure functions. Three things still weld a character to one power:

- **One set of moves at a time.** The player takes `conny?.moves ?? lillebror?.moves` (`src/game/main.ts`, in the stack), so with both labs on, Conny wins and lillebror's lab doesn't load.
- **The body and the moves are chosen together.** Turning on `?lab=conny` both dresses you as Conny and gives you his moves; the character creator can't give the box person his farts.
- **The registry's keys name characters**, `character.conny.*`. Once powers are separate, they'd be `power.luft.*`. Links with `?tune=` use these keys, so the rename is cheapest before anyone shares one.

## A way in, in steps

1. **Leave it open**, with no change for players: moves become a list the player steps through, chosen separately from the body, and the keys move to `power.*`. A `refactor` PR on the character stack, once it has merged.
2. **Try it:** a lab that puts powers on any body at set levels, `?lab=powers&powers=luft:10,fart:5`, with the levels and steps above and a console command to change them (`powers luft:7 fart:8`), like `tune`. Play 10 and 5 against 7 and 8: whether the split is fun is the plan's real claim.
3. **Points in the game:** earned by use, moved at a safehouse, and set in the character creator.

## Open

- How many points in all, and how fast they come: is 10 in one power reachable in an evening, or the end of a long road?
- Are a power's numbers the same for every body, or does a body (a heavy raggare, a small kid) shift them?
- Which power comes next, and how a power gets a button already taken on the ground (Dans).
