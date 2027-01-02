# Powers as items: what you wear decides how you move

A plan to discuss, nothing decided. It takes the idea in [builds.md](builds.md), that cars and weapons are a base and parts, all plain data, and applies it to the characters' own ways of moving: Conny's farts, EPA-lillebror's sneakers, Kaparen's invisibility. Disagree, add, or cross out, in a PR.

An earlier draft made these powers on the character, with points to spread over them. This one makes them items you wear: a power is something you have, not something you are.

## The idea

- **A power comes from an item.** A rocket strapped to Conny's back, EPA-lillebror's sneakers, Kaparen's cloaking bracelet. Each item is a part, as a gun's barrel is: plain data, made by a maker, with its moves and its numbers.
- **An item sits in a slot on the body**: back, feet, wrist or shoulder, one item each. What you wear is what you can do.
- **Any body wears any item.** The body is the look ([#1043 "Build your own character in a creator worth getting lost in"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1043)); the items are the powers. The box person in a rocket and sneakers is a character the game allows.
- **The drafted characters come with a kit**: the gear they start in, as a weapon's default build is the parts it starts with. Conny's kit is the rocket, lillebror's the sneakers, Kaparen's the bracelet. Each also has one trait of their own that changes how their gear works for them, so a character is never only their gear: Conny's gut makes the rocket's gas last longer, and lillebror, small, is harder for the police to spot.
- **Going all in is upgrading one item.** An item has tiers, and each tier adds a move: the sneakers burst, then run up walls, then leave an afterimage. The last tier is the one worth saving up for.

Why items rather than powers on the character:

- **One system, not two.** Cars and weapons are built from parts already; a bracelet is one more part, with a maker, a slot and a look, and the same garage, workshop and inventory. Where builds.md's parts set or multiply numbers, an item mostly adds moves: its tier says which, and its numbers sit in the tunables registry.
- **You see what someone can do.** A rocket on a back says "flies" before it flies: the tell the hero battle asks of every move, and room for the makers' look (`art-director`).
- **Getting a power is play**, not points: you buy it, find it, win it or steal it.
- **Slots answer the hard questions**: how many powers at once (one per slot), and which button does what (each slot owns its own).

The touchstones: DC Universe Online's hero building, where gear and powers mix, and [Odens öga](https://www.mobygames.com/game/58874/odens-oga/) (BigBite Interactive and Decam, with SVT, 1999), the computer game of SVT's Jupiter, where each comic Viking flies their own way: farting, on a magic carpet. What to take from it is the comedy of a hero's way of moving being their whole character.

## The items

The first three are in the powers lab ([#1599 "feat(player): wear items that give moves, in a powers lab"](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1599)), as items already, though not yet drawn on the body. Names are working names, for the `writer` agent.

| Item | Slot | Maker | Tier 1 | Tier 2 | Tier 3, all in |
|---|---|---|---|---|---|
| **Raketen**, a rocket on the back | back | Raggarna | a boost in the air | a hover | the slam: gas rings and dizzy stars |
| **Dojorna**, the sneakers | feet | EPA-gänget | a burst of speed | the wall run | the afterimage the police chase |
| **Armbandet**, the cloaking bracelet | wrist | Kaparen's crew | quiet steps | invisibility, with its shimmer | the vanish comes back twice as fast |

The rocket keeps Conny's joke: it runs on what he ate, so its puffs are still gas, green and gross.

More items wait for their slot and button to be decided (Open, below): Kaparen's hook, a radio on the shoulder that makes people dance (Freddie För Tusan's), gloves to shove and throw (Wagge's), and a companion that scouts or spits (Kaparen's crow, the snake in Odens öga).

## Slots and buttons

On foot the player has Jump (Space, or the pad's first button on a phone, which reads Jump on foot and Drift in a car) and Use. Each slot owns its buttons, by situation, so two items can never claim the same one:

| Slot | Owns |
|---|---|
| back | Jump in the air, Use in the air |
| feet | Jump while running, which bursts instead of hopping; a second Jump during the burst hops and ends it, so the rocket takes off from a run, at a run's pace |
| wrist | a button of its own: Z, and a touch button on foot |
| shoulder | to be decided |

Use on the ground is already the game's own: get in a car, buy at the kiosk. The radio would want it, so the shoulder needs its button decided before anything is built for it. Kaparen's hook would be a wrist item, competing with the bracelet: a choice you make, as a slot is meant to give. A phone fits three buttons beside the joystick (Jump, Use and one more), so a fourth slot with a button of its own needs a way to share that third place.

## Getting items, and losing them

- **Bought, found, won and stolen.** The kiosk's night sale, Skroten, a trisslott's top prize, an item left on a roof for whoever can reach it. Prices are for the `economy-designer` agent.
- **Upgraded by a maker**, as Plåt-Pelle upgrades a car: the next tier costs money and a part.
- **Items live in the one inventory** ([#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713)), so they save.
- **Caught by the police, you never lose an item.** A tier-3 item is hours of saving, and getting caught is common: losing it would make players stop, not play more carefully. The police take money instead, or knock an item down a tier for a while.

## Hero battle

The hero battle ([#1114 "Pick a gang hero and fight in teams, each gang a role"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1114), plan in [hero-battle.md](hero-battle.md)) keeps its fixed kits, which keeps it balanced. With items, a hero's kit is a body and fixed gear, written in the battle's columns (wind-up, duration and cooldown, a tell, a counter), so an item's move can join a kit as it is.

## What the lab has, and what changes

The lab already holds most of this: each power's moves are plain data, gated by level, on any body, and the first two can't step on each other. Moving it to items keeps the moves and changes how you get them:

- **A power became an item**, and its three gates became tiers: `?lab=powers&wear=raketen:3,dojorna:1`: step 1, in #1599. The moves and their effects stayed as they were. The lab was later folded into the character picker: `?lab=characters&wear=raketen:3,dojorna:1`, and an old `?lab=powers` link is rewritten to it.
- **The tunables follow**: `item.raketen.*`, `item.dojorna.*` and `item.armbandet.*` in place of `character.conny.*` and `character.lillebror.*`.
- **The look is new**: an item is drawn on the body that wears it, built from the same data, as a weapon is from its parts. Lillebror's body draws his sneakers already, as part of the body; they'd move to the item. Conny's gas is an effect, and his body has no rocket yet.

## A way in, in steps

1. **The lab moves to items**, in #1599: `wear=` in place of `powers=`, tiers in place of levels, and each slot's buttons as above. Play the rocket against the sneakers, and both against one item at tier 3.
2. **Items on the body**: each item drawn where it's worn, by its maker, on any body.
3. **Items in the game**: in the inventory, sold and found, upgraded by a maker.

## Open

- How many slots, and which: back, feet, wrist and shoulder, or fewer to start? A phone fits one more button beside Jump and Use, so only one slot can have a button of its own at a time.
- A maker's full set (Raggarna's rocket, belt and boots): does it give something on top, or is upgrading one item enough?
- Does a character's own trait ever grow, or is everything that grows an item?
- Can you take an item off and put another on anywhere, or only at a safehouse?
- When the police catch you: money, or an item down a tier for a while?
- The bracelet's quiet steps: what do the police and the people hear less of?
