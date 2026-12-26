# Builds: cars and weapons from parts

A plan to discuss, not decided: one foundation for everything you put together from parts, starting with the cars in Plåt-Pelle's garage and the weapons. It comes from the weapon drafts' workshop ([#868](https://github.com/OliverRomhagen/vrigstad-joyride/pull/868)), which builds a gun from any combination of parts, and the garage, which already upgrades a car by the same rule. Disagree, add, or cross out, in a PR.

## The idea

A **build** is a base and one part per slot. A car is a car type with an engine, springs, a body and so on; a weapon is a body with a barrel, an ammo glass, a power source and so on. Tiers and legendaries are **default builds**: ready-made starting points, like the Sims' houses, not levels you climb.

One rule turns a build into numbers, the same for cars and weapons, so any combination is one well-defined car or gun:

- **Each characteristic belongs to one slot**, which sets it: a gun's barrel sets the shot speed, a car's engine its top speed.
- **Other slots only multiply it**: a gun's power multiplies the speed the barrel set.
- **Or replace it outright**, now and then: a tuned EPA engine's limiter switch replaces its top speed and acceleration with a Volvo's, rather than multiplying them. With the limiter on, a tuned EPA engine replaces its top speed too, with 50 km/h (`EPA_TOP_MS`, 13.9 m/s, not 8.33 × 1.15), while its acceleration is still multiplied; step 1 keeps both, so the tuned EPA keeps its 50 km/h. A replacement is applied after the multiplying.
- **The result is capped**, so no combination runs away: no shot faster than the Älgstudsare's, and each car type its own ceiling, set above what today's best upgrade reaches, so the cap never slows a car that exists. A gun's push, worked out as its blot's weight times its speed, has caps of its own (`src/game/sim/gun-stats.ts`): at most 200 N·s a pull, about the Älgstudsare's one blot, by making the blot smaller, and at most 600 N·s a second, by firing slower. The gun caps are constants in that file, not yet in the tunables registry.
- **A twist** is the one thing a part does that isn't a number (a weapon's homing, the limiter switch as something you flip with T), written down once, with its own rule.

```mermaid
flowchart LR
  base[Base: a car type or a gun body] --> resolve
  parts[A part per slot: sets or multiplies what it owns, a twist] --> resolve
  caps[Caps: constants beside the rule for now] --> resolve
  resolve[One rule] --> numbers[The numbers the sim drives with] & look[The look, built from the parts]
```

## What there is today

- **Cars** (`src/game/sim/upgrades.ts`): a car is a type from `VEHICLE_SPECS` plus three upgrades, each on or off: the engine multiplies top speed and acceleration, the springs grip and steering, the body the share of crash damage taken. A tuned EPA engine adds a switch that takes the limiter off. The multipliers are in the tunables registry ([#217](https://github.com/OliverRomhagen/vrigstad-joyride/issues/217)). This is already the rule above, with one part per slot and two choices per part.
- **Weapons** (`src/game/sim/shots.ts`): each weapon is one row of numbers, and a gun with a build (`GUN_BUILDS` in `src/game/sim/gun-builds.ts`) takes its row's numbers from its parts (`src/game/sim/gun-stats.ts`); the weapon lab ([#511](https://github.com/OliverRomhagen/vrigstad-joyride/issues/511)) plans to build them from characteristics in the console instead. The workshop draft (`docs/plans/paintball-pistol/workshop.ts`, which comes with [#868](https://github.com/OliverRomhagen/vrigstad-joyride/pull/868)) shows the rule working on a gun, with seven slots, five makers and a card that lists the weapon that comes out.

## What it would add

- **Parts as plain data** in `src/game/sim/`: a part's slot, its maker, what it sets and multiplies, and its twist. No three.js or DOM (rule 2); the look is built from the same part list on the render side, as the workshop builds its models.
- **One `resolve`**, a pure function from a base and its parts to the numbers, with unit tests for the ownership and the caps.
- **More car slots**: exhaust, wheels, a light kit, beside the engine, springs and body. Makers carry over from the weapons: Raggarna's chrome and tailpipes, EPA-gänget's LED kit and slow-vehicle sign, a rånare spoiler. A part's look feeds the car's Raggarpoäng ([#464](https://github.com/OliverRomhagen/vrigstad-joyride/issues/464)).
- **Parts you own**: items in the one inventory ([#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713)), sold and salvaged by Plåt-Pelle ([#850](https://github.com/OliverRomhagen/vrigstad-joyride/issues/850)).
- **The weapon lab on top**: a console line builds a weapon from parts, and a part's numbers are tunables, so `?tune=` and the console change them as they do the cars'.

## What it touches

`src/game/sim/upgrades.ts`, and what reads a car's `mods`:

- `cars.ts` (driving) and `health.ts` (crash damage, where the body's share applies to every car in a crash, the police's and traffic's too);
- `garage.ts` (the lift, its before-and-after and what you're about to buy), `skroten.ts` (the jobs, and the shop's descriptions, built from the multipliers) and `economy.ts` (the prices, `UPGRADE_KR`);
- the limiter switch: `prompt.ts` (its line and the touch button) and `main.ts` (the T key);
- the test hook's `carMods`, `{ engine, springs, body }`, which a smoke test checks.

Cars and money aren't saved yet ([#77](https://github.com/OliverRomhagen/vrigstad-joyride/issues/77)); only settings and console macros are, in the browser. So no save has to change, and deciding the parts' data now gives saves and a friend joining a world one format for it ([#794](https://github.com/OliverRomhagen/vrigstad-joyride/issues/794)).

## A way in, in steps

1. **The foundation, with no change for players:** parts and `resolve` in `src/game/sim/`, and the three car upgrades written as parts with today's numbers and caps above every car's best, so the garage drives exactly as before. The test hook keeps reporting `carMods` in its old shape, so the smoke tests stay as they are. A `refactor` PR, with tests.
2. **The weapons on it:** the weapons built from parts.
3. **New parts:** car slots and makers, in the garage, one PR each.

## Open

- Does a part come off again? Today an upgrade, once bought, stays on the car.
- Is a part fitted to one car, or an item you own and move between cars?
- Can a slot take more than one part (two charms on a gun, stickers on a car), and how do they combine then?
- How far do players build, and how much is default builds to pick from? The workshop shows everything; a player may need less.
- One cap for every car, or one per car type? (One for all would slow the Saab, which already does 42 m/s stock.)
- Does `resolve` also give the garage's before-and-after and the shop's descriptions, so they can't disagree with the car?
- Who works on the garage now, and does this fit what they're doing?
