# Melee: what fighting up close should feel like

The inspiration for melee, gathered before anything is built, for [#2185 "Fight up close with quick combos, and grab and throw what's at hand (tracking)"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/2185). It names the games we borrow from and the one or two things we take from each, then says how melee fits what the game already has. Nothing here is decided: disagree, add, or cross out, in a PR. Every number is a starting value for the `systems-designer` agent.

## The feel in one line

**Snappy for the one who swings, floppy for the one who is hit.** Your hits go where you meant, quickly, and commit you for a short moment. A pedestrian they land on goes over in the ragdolls the game already has; a player goes flat on their back in the knock-down pose, since a player is never a ragdoll today. Slapstick, never gore.

## Try it

A sandbox to feel the three styles side by side, before any of it goes into the game: a small square with people, bins, garden gnomes, crates, gas bottles and a ball, and brick walls to throw them at. It lives in the drafts' workbench (`npc-drafts/melee/`), whose Scenes list it under Fights, and comes with every PR's preview there. Two pages play the same rules:

- **From above** (`above.html`): the sandbox's own toon look, the camera high behind you, to see the whole fight at once.
- **The game's view** (`game-view.html`): the game's own renderer set-up, sky and toon pass, on its WebGL 2 path (the fallback where WebGPU can't start, so the ink is drawn on each mesh rather than in one pass over the screen), its box people for you and the villagers, and its camera behind you, which the mouse turns. Zoom in past the closest camera (the wheel, or V) and you are in the game's first person, with your fists at the bottom of the view; there you face where you look, and a swing seeks only what is near the middle of the view.

Their rules are in `melee-sim.ts` (plain data, no three.js, its own small physics rather than Rapier), what both draw in `melee-kit.ts`.

```sh
pnpm exec vite --config docs/plans/npc-drafts/vite.config.mjs
```

Then open <http://localhost:5198/docs/plans/npc-drafts/melee/above.html> or <http://localhost:5198/docs/plans/npc-drafts/melee/game-view.html>. Keys 1, 2 and 3 switch between:

1. **Snappy**, after Kingdom Hearts: every hit lunges at the nearest person, three taps make a chain with a finisher, the launcher pops someone up and you jump after them for hits in the air, the third of which slams them down.
2. **World is your weapon**, after Dad 'n Me: tap to jab, hold to pick up whatever is in front of you, a person too; then throw it, or swing it as a club. Crates break after three swings, gas bottles go up, and a thrown body bowls over whoever it meets.
3. **Floppy**, after Gang Beasts: a haymaker carried by your own speed, grab and drag, spin with someone and let go, and a dropkick that floors you too.

H turns the hit pause off and on, L the lunge, so each can be felt with and without. The panel lists the keys; on a phone, a stick and four buttons stand in for them, and in the game's view a drag elsewhere looks around. The game's view keeps the game's keys where it can: Shift runs and the dodge moves to C, which is the game's aim toggle: a stand-in (Ctrl would bring the system's own shortcuts, such as Ctrl+W), and the first of the clashes below that a real lab has to settle.

## The references

### Kingdom Hearts: the anchor

What made its fights feel good, and what we take:

- **The swing finds its target.** A hit lunges you a short way toward the enemy you face, so you never miss by a step. Aiming is choosing whom, not where.
- **A short chain with a finisher.** A few quick hits, then a bigger one that throws the enemy away. The rhythm is tap, tap, tap, boom.
- **Into the air.** Some hits launch the enemy, and you follow them up and keep hitting. Conny's hover and slam make this ours: his air is where a juggle can end.
- **Get out of the way.** A dodge roll, with a moment where nothing touches you, so a fight is also about reading the other side.
- **The weight of a hit.** The swing freezes for a few frames on contact, the target flinches, and a sound marks it. Small things, and most of the feel.
- **One context button.** Kingdom Hearts II shows a button prompt when a special move is open on an enemy. We already have E for what you can do here: a downed raggare could offer one, on the ground only, since E in the air is Conny's slam.

What we leave: its menus, its spells and its long boss fights. We borrow how a hit feels, not the game.

### Dad 'n Me: the world is the weapon

A side-scrolling beat-'em-up on Newgrounds (2005): you walk through a park and fight your way through the kids and bullies in it. What we take:

- **Tap to hit, hold to grab.** Its jab and its pick-up share one key. On a phone this keeps melee to one button. Holding Fire already aims a throwable, showing its arc, so the grab is held on bare hands only, where Fire holds nothing.
- **Anything at hand.** Objects in the level are picked up and thrown, and some explode when hit. In Vrigstad: a bin, a bike, a garden gnome, a sign, a gas bottle at Skroten.
- **The level plays along.** It breaks into a game of football in the middle of a fight. Chains of events like that are the Sly 3 / Stick of Truth tone the weapons already aim for.
- **Many weak opponents at once.** A gang to wade through, each easy alone: the raggare in [the brawler draft](npc-drafts/raggare-brawlers.md) fit.

What we leave: its targets. Children aren't who you fight here (see Open questions).

### Ratchet & Clank: melee beside the guns

The wrench and the guns live in the same hands, and switching between them costs nothing. That is the fit we want with the weapons lab: melee is one more slot in the weapon wheel, and a gun's owner still has a swing.

### Sly 3 and South Park: The Stick of Truth: the tone

Already the weapons' touchstones. Sly's cane knocks a guard out from behind, which is Kaparen's stealth with a swing in it. Stick of Truth's fights are silly and readable: a move does one clear thing, and you see it coming.

### Gang Beasts: the floppy side

Grab someone, drag them, throw them off the edge, all with wobbly bodies. We take the comedy of a body that flops, not the controls: in Gang Beasts the attacker is floppy too, and fighting the controls is the joke. Here the attacker stays in control.

## How it fits what the game has

- **A swing is a weapon's delivery.** The weapons lab's rule is that the weapon decides how a hit is delivered and the ammo decides what it does ([#17 "Weapons that fire gegga, tried as lab experiments (tracking)"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/17)). A swing is an arc in front of you instead of a shot, so every ammo works with it: a bat loaded with dans makes people dance, with pang it throws them, with gegga it splats them. Melee weapons become workshop parts, a handle and a head from a maker, like the raggare's tyre iron, lug wrench and car jack.
- **A hit is a push, in N·s, as a shot's.** A gun's hit is already turned into what each body takes: a speed for a pedestrian's ragdoll, a slide for the player's knock-down, a stumble or a fall with gegga. A swing goes through the same turn, so a swing and a shot of the same push land the same.
- **The freeze on contact is the guns' hit pause.** A heavy shot already holds the picture for two or three frames, on the shooter's screen only, which is also why it can't stop anyone else's world in a room. Melee uses the same pause, but on every hit that lands, not only heavy ones: a swing that doesn't stop for a moment feels like air.
- **In a room, the one who swings decides, in the toy fights' shape.** Each player owns their own body. The attacker counts the hits it lands, as a running total for each player it hit, carried in its own snapshots, with no message of its own. The one hit takes the difference from the last total it saw, so a lost or repeated snapshot loses or adds nothing, and only from an attacker within reach and facing it, no faster than a swing can land: this is how an RC plane's owner takes a toy gun's hits today. The lunge makes a little lag forgiving. The host sets a room rule for hits between players (off, knock-down only, on), beside the toys' rule. A thrown prop belongs to its thrower while it flies, as a car belongs to its driver.
- **On a phone, no new button.** With the weapons lab the pad already has Fire and Aim; a swing is a weapon slot, so it goes on Fire: tap to swing, tap again to chain. The dodge needs a place that isn't a fifth button: Brake is the jump on foot, so a double tap of it while you move, or a flick of the joystick.

## Starting values

| What | Value | Why |
|---|---|---|
| Hits in a chain, finisher included | 3 | short enough to learn at once |
| Time to press for the next hit | 0.35 s after a hit lands | a rhythm, not a test |
| Lunge toward the target | up to 1.5 m | closes a step, never a run |
| Freeze on contact | the guns' hit pause: 2 frames, 3 on the finisher | the guns found one frame can't be felt and four reads as a stall |
| Finisher's push | 100 N·s | where gegga starts to sit people down, so the finisher floors whoever it hits with any ammo |
| Dodge roll | 0.4 s, untouchable for the first 0.25 s | out of one swing's reach |

## Open questions

- Whether grabbing and throwing a *person* is in the first lab, or props only.
- Whether hits between players are on by default in a room.
- Where the dodge goes on a phone.
- Who you may hit. Pedestrians, gangs and the police, as now; the village's children stay out until the maintainers say otherwise, a line to add to [style-and-tone.md](style-and-tone.md)'s "Lines we don't cross" if they agree.
- Whether a hit costs a star, and when someone must see it: the shovel's rule in [#341 "Swinging the shovel knocks pedestrians over and costs a star"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/341) is the model.
- The raggare draft gives its melee weapons fixed damage and knockback and no ammo, against "every ammo works with a swing": one of the two gives way.
- How a swing's hit becomes hearts of damage: the guns' scale, from the push, or its own.

## To settle before a prototype

- **Whom the swing picks** when several people are in front of you, and how far the owner lets a hit reach once the lunge and the lag are added.
- **Walls:** the lunge and the dodge never carry you through one.
- **Cancelling:** whether a swing can be broken off into the dodge, which decides how committed a swing really is.
- **A gang at once:** at most six ragdolls fall at a time (three on a phone), and past that a hit is a half-metre shove; a finisher into a crowd needs a plan for the rest.
- **Props in a room:** who owns a prop before anyone picks it up (the host, as with parked cars?), and how it passes to the one who grabs it.
- **Hitting back:** whether the police and the raggare fight you up close, and with the same swings.
- **In a car:** nothing, probably, as a swing reaches no one from a seat.
- **First person:** the game draws no body there today (`render/first-person.ts` hides yours), so a fight from your eyes needs arms of its own: the game's view draws two fists and a leg at the bottom of the view, and lifts what you carry into sight, since over your head it is out of it. In first person you face where you look and the lunge seeks its target only near the middle of the view (30° either side, against 75° with the camera behind you; the hit itself still reaches its whole arc), which makes aiming matter more there; whether that is right, or the lunge should turn the view too, is for a playtest.
