# NPC behaviour: one shape for everything that moves on its own

A proposal: nothing is decided yet. It says how the pedestrians, named characters, pets and followers, gangs and the
police could share one way of deciding what to do, instead of each module counting down timers of its own. The
tickets it would become are drafted at the end.

## The idea in short

- **A brain is plain data on the entity**: which mode it is in, how long it has been there, when it next thinks, and a
  little memory. No methods, so it copies, snapshots and compares like the rest of the sim.
- **A behaviour is a table**: for each mode, what it does each step and which conditions move it to which mode. A finite
  state machine written as data, hand-rolled, as ARCHITECTURE.md already decides for the police and the wanted level
  (#63).
- **Senses are shared**: sight, hearing and a remembered last position, as named numbers per kind of NPC, checked
  against a grid rather than every NPC against every other.
- **Moving is shared**: a decision becomes a movement intent (walk the path, go to a point, flee, follow, hold), and the
  movers we already have carry it out.
- **Thinking is staggered and moving is not**: everyone moves every step; only NPCs near the player think every step.
- **Each kind keeps its own module and its own random stream**: `pedestrians.ts`, `cats.ts` and the rest stay where
  they are and describe their behaviour in their own table.

## What the code does today

Each module has the same three pieces, written differently each time: countdowns, a "what am I doing" read from
which countdown is running, and a scan of a list for something nearby.

| Module | What it is doing, and how that is stored | What it notices | Random rolls |
|---|---|---|---|
| `pedestrians.ts` | `idle`, `walk`, `gawk` and `lost` countdowns; the mode is whichever is above zero | the player within 8 m, by distance only; `stare()` sets `gawk` on everyone within a radius by scanning the whole crowd | the game's stream, passed in, "so the rolls stay in the order they were" |
| #278 (not on main yet) | adds `mad` and `cool` countdowns, an `outOfReach` dependency (a safehouse, the Gripen! card) and a `shove` callback | being knocked over; whether the player can still be reached | the game's stream; the shouts on their own `makeRnd(2910)` |
| `cats.ts` | `state` as a string union with a countdown `t` and a cooldown `nope` | a moving car within 12 m, a sprinting player within 5 m, by scanning every car | its own `makeRnd(9094)` |
| `police.ts` | no modes: chases always, with `stuck` and `rev` countdowns to back out | always knows where you are; you get away by distance and time alone | the game's stream |
| `ragdolls.ts` | a `down` flag on the pedestrian while the body falls | – | its own `makeRnd(3535)` |
| `cars.ts` (traffic) | follows its road, turns at random at a junction | – | the game's stream |

Every new kind on the list (an angry crowd, a yard dog, a follower, a gang, raggare in EPA-traktorer) would add a fourth
and fifth way. That is the problem this solves. The cats' string union also breaks the naming rule (`as const` maps,
not string unions); moving them onto the base fixes it in passing.

## How a behaviour is written

**Status: open. Proposed: a finite state machine as data, with a weighted pick allowed inside a mode.**

| | Finite state machine as data | Behaviour tree | Utility scoring |
|---|---|---|---|
| What it is | a few named modes; each lists ordered conditions that switch to another mode | a tree of sequences and fallbacks, run from the root each tick | every option gets a score each tick; the highest wins |
| Readable for the player | yes: one mode is one thing you can see (a pedestrian squares up, a cat freezes) | mostly | poorly: the choice slides between options as scores cross |
| Plain data, no allocation | yes: a mode is a number, the table is built once | hard: running nodes keep state per NPC | yes, but every option is scored every think |
| Testable | a seeded scenario asserts the mode at each step | harder: the path through the tree | harder: the scores |
| Fits | 3 to 8 modes per kind, which is what every NPC here has | long scripted sequences: quests | many options with no clear order: a shopkeeper's day |

A village of a few dozen people, cats and three police cars needs short, legible reactions, not plans. A state machine
gives each mode a look and a sound the player can learn, a one-number snapshot, and a test per transition. Where a mode
does need a choice ("idle: sit, look around or wander off"), its step makes a weighted roll from its stream; that is
the useful part of utility scoring without making it the whole design. A behaviour tree waits for quests (#4) if they
ever need one, and the decision in ARCHITECTURE.md already leaves room for XState there.

The shape, as a sketch:

```ts
export const PedMode = { WALK: 0, IDLE: 1, GAWK: 2, LOST: 3, MAD: 4, COOL: 5 } as const;
export interface Brain {
  mode: number;     // a value from the kind's mode map
  modeS: number;    // seconds in this mode
  waitS: number;    // the mode's own countdown; what idle, walk, mad and cool each are today
  thinkS: number;   // seconds until it next thinks (see Budget)
  nerve: number;    // 0..1, rolled at spawn: how easily it is scared or angered
  mem: Memory;      // see Memory
  move: Move;       // the intent this mode set; see Moving
}
// in pedestrians.ts, built once at load: per mode, a step and its transitions in priority order
const PED_MODES: ModeTable<Npc, PedCtx> = [ /* [PedMode.WALK]: { step, next: [[isHit, PedMode.MAD], …] } */ ];
```

`think(entity, brain, table, ctx, dt)` and `enter(brain, mode, waitS)` in `src/game/sim/brain.ts` are the only shared
code: two functions over plain data. Guards and steps are module-level functions that take `(entity, ctx)`, so no step
makes a closure. Mode names for the debug view come from the keys of the mode map.

## Senses

**Status: open. The numbers below are first guesses for `systems-designer` to own; the structure is the proposal.**

| Constant (per kind) | Meaning | Pedestrian | Cat | Yard dog (#687) | Police (only if ticket 7) |
|---|---|---|---|---|---|
| `SIGHT_M` | how far it sees the player (m) | 35 | 12 | 40 | 120 |
| `SIGHT_HALF_ANGLE_RAD` | half its field of view | 1.2 | 1.6 | 1.6 | 0.9 |
| `NEAR_SENSE_M` | sensed whatever the angle (m) | 8 (today's glance) | 5 (today's sprint scare) | 10 | 15 |
| `HEAR_SCALE` | times each noise's own radius | 1 | 1.5 | 2 | 1 |
| `MEMORY_S` | how long the last known position is kept (s) | 10 | 3 | 30 | 18 (as `EVADE_S`) |

- **Sight** is a distance check, then the angle (one dot product), then a line-of-sight test only for what passed both.
  Line of sight walks the building grid (`BuildingIndex`) in two or three samples along the line, not a Rapier ray per
  NPC. Open: whether that is good enough at hedges and fences, or the Rapier ray the shots use is worth its cost.
- **Hearing** is a small ring buffer of noises raised this step (a crash, a shot, a horn, a siren, a sprint), each with a
  place and a radius, at most 8 a step, reused. A thinking NPC reads the buffer, not the world. When the event bus (#367)
  arrives, its events feed the buffer; the senses don't wait for it.
- **Unseen** includes: the player inside a safehouse or a shop, and, for pedestrians, the player in a car past
  `NEAR_SENSE_M` (they see a car, not who is in it). Memory then runs down as usual.
- **What they react to** is the kind's business: #940 (people notice your weapon) is a sight check that reads what you
  hold; #34 (witnesses) is a sight or hearing check at the moment of a crime.

## Memory and relationships

**Status: open.** Three layers, each in a different place:

| Layer | Lives in | Holds | Lasts |
|---|---|---|---|
| Short memory | `Brain.mem` | last known player position, seconds since seen, a grudge 0..1 that decays | until the NPC despawns |
| A person | a `People` registry by id, plain data | home, faction, opinion of the player | the session; across sessions with saves (#77) |
| The village | one record (#702) | counts of what was seen done, by kind of deed and place, decaying slowly | with saves (#77) |

- The anonymous crowd forgets when it despawns. Proposed: the village remembers instead, and only what a witness saw or
  heard counts (#34), so a deed nobody saw costs nothing.
- Named characters (Plåt-Pelle in `skroten.ts`, the cast in #9) and gang members (#746, #1052) are entries in `People`:
  when one spawns, its brain starts from its record (a grudge, a faction), and writes back when it leaves.
- A faction is an `as const` map with one opinion number each, which is the "one number per gang" that
  [the game design plan](game-design.md) sets out. Raggare in EPA-traktorer (#704, #705) would be one.
- Conversations (#718, #719) read these numbers; they don't live here.

## Moving

**Status: open. Proposed: reuse the movers we have, and add route finding as its own ticket.**

A mode sets `brain.move`, one reused object: a kind from a `MoveKind` map, a target point or entity id, and a speed.

| `MoveKind` | Done by, today | Used by |
|---|---|---|
| `PATH` | the walk along the graph and `advance` at junctions (`pedestrians.ts`) | walking pedestrians |
| `RETURN` | running back to the path, then placed on it after `LOST_MAX_S` | after a shove, a fall, a chase |
| `GO_TO`, `FLEE`, `FOLLOW` | straight line with `BuildingIndex.collide` and a water check, as the cats move | a mad pedestrian, a bolting cat, a follower keeping `CAT_FOLLOW_M` |
| `HOLD` | stand and face a point | gawking, a dog barking at its fence |
| `DRIVE_TO` | `drive(c, throttle, steer, brake)` as the police chase turns a bearing into it (`police.ts`) | police, raggare |

The gap: nothing finds a route. Traffic and pedestrians turn at random at junctions, which is fine for wandering, but a
follower crossing town or a gang member walking home needs a path. The walk graph (`wnodes` in `pedestrians.ts`) is
small; an A* over it, run once per decision and cached on the brain, not per step, is a ticket of its own (ticket 5),
not part of the base.

## How it fits with #55 and #63

**Status: open. Proposed: build it now, shaped so neither decision has to undo it.**

- **#55 (an ECS):** a brain is a plain-data field on each entity kind, so under an ECS it is a component as it stands,
  and each kind's `think` loop is a system. Until then: plain arrays per kind, as ARCHITECTURE.md's "No ECS yet" says.
- **#63 (state machines):** this is #63's decision applied to NPCs. The wanted level and the player can use the same
  `enter` and `think` helpers or not; the base doesn't need them to.
- **Fixed step:** `think` runs inside the sim step (`STEP_S`, `src/game/sim/fixed-step.ts`), never in render, and render
  only reads `brain.mode` to pick an animation or a sign.

## Determinism

**Status: open, but close to a rule already (AGENTS.md, rule 5).**

- Each kind rolls from one stream. New kinds (the dog, followers, gangs) get their own `makeRnd(seed)`.
- The pedestrians' walking stays on the game's stream in ticket 1: moving it shifts every later roll in the game, which
  is a change in play. Giving them their own stream is a separate, small ticket with its own playtest.
- NPCs think in spawn order, never sorted by distance. Each NPC's stagger offset is rolled at spawn.
- A chance per second (`rnd() < CHANCE * dt`, as the cats roll theirs) uses the time since that NPC last thought, so a
  slower think rate doesn't change how often it happens.

## Budget

**Status: open. The cost is `performance-analyst`'s to measure.**

| Distance from the player | Moves | Thinks |
|---|---|---|
| under `THINK_NEAR_M` = 50 m | every step | every step |
| under `THINK_MID_M` = 150 m | every step | every 6th step (10 Hz) |
| further | every step | every 30th step (2 Hz) |

- A hit, a shot or a shove wakes the NPC it touches at once (`thinkS = 0`), so a reaction never waits for its turn.
- Senses use one shared grid of NPCs by 50 m cell (`ROAD_CELL_M`), refilled each step into reused arrays; "who heard
  the crash" reads nine cells, not the whole crowd as `stare()` does now.
- No allocation in `think` or the movers: memory, move and the noise buffer are reused objects.
- Today's count is about 42 pedestrians, 14 cats and up to 3 police. A target to measure against: 80 brains under
  0.2 ms a step on a mid-range phone.

## Edge cases every behaviour answers

| Case | What happens |
|---|---|
| Stuck against a wall | on foot: `RETURN`, then placed on the path after `LOST_MAX_S`; in a car: back out, as the police do |
| Player in a safehouse or shop | unseen; memory runs out; a chasing mode moves on when it does |
| Target despawned or gone home (a sent-home cat) | the target is held by id; a failed lookup is a transition of its own, never a crash |
| Knocked over | `down` freezes the brain; standing up enters the mode memory points to (still mad, or scared off) |
| Player teleports (the crowd's refill after a jump of over 120 m) | short memories are cleared |
| Despawn mid-chase | short memory goes; a person's record is written back |

## Debugging

**Status: open.**

- **`?debug=brains`**, a new value in `DebugView` (`src/game/debug-view.ts`): over each NPC its mode name and
  countdown, its sight cone, and a marker at its last known position of the player. Render code, reading the sim.
- **An `npc` command** in the dev console: `npc list` (the nearest, with mode and countdown), `npc show <n>`, `npc mode
  <n> <mode>` to force one, and `npc freeze` to stop all thinking while you look. Mode names complete from the maps.

## Not in scope

- What NPCs say, and conversations (#718, #719): a brain can be in a talking mode; the lines are theirs.
- Whether a behaviour belongs in the game (`game-designer`), and its numbers (`systems-designer`).
- Changing how the police find you. They stay all-seeing unless ticket 7 is agreed.
- Quests (#4), saves (#77), multiplayer sync (#1), an ECS library, animation.

## Tickets it would become

### 1. The angry pedestrians from #278 run on the shared brain, playing exactly as before

Type Task, `scope:npc`, `prio:mid`. Blocked by #278.

- **Problem:** #278 adds two more countdowns (`mad`, `cool`) to the four a pedestrian already has, and every kind to
  come would add its own.
- **Proposal:** `src/game/sim/brain.ts` (`Brain`, `enter`, `think`, `ModeTable`), and the pedestrians' walk, idle, gawk,
  lost, mad and cool as a `PedMode` table on it, with `outOfReach` and `shove` as guards and steps. Everyone thinks
  every step for now; staggering is ticket 3. The game's random stream, in the same order.
- **Done when:** a Vitest scenario with a seed, a hand-built street (`tests/unit/world/fixture.ts`) and a scripted
  player gives the same positions and modes, step for step, before and after the move (record the trace from #278's
  code first); `npm run check` and the smoke tests pass unchanged; #1107–#1111 are checked against the new shape.
- **Not in it:** senses, staggering, debug view, other kinds.

### 2. See what each NPC is thinking: `?debug=brains` and an `npc` command

Type Task, `scope:npc`, `prio:low`. Blocked by ticket 1.

### 3. NPCs see, hear and remember, near the player first

Type Task, `scope:npc`, `prio:mid`. Blocked by ticket 1. The senses, the noise buffer, the NPC grid and staggered
thinking. First users: people notice your weapon (#940), and witnesses (#34). Done when a seeded test shows a pedestrian
behind a house doesn't react and one in the open does, and the cost is measured on a phone.

### 4. Cats run on the shared brain, playing exactly as before

Type Task, `scope:npc`, `prio:low`. Blocked by ticket 1. Replaces the cats' string `state` with a `CatMode` map; keeps
`makeRnd(9094)` and its order.

### 5. Find a route over the walk graph, and a follower who uses it

Type Feature, `scope:npc`. Blocked by ticket 1. A* over the walk graph, cached per decision; first user a companion
that follows you across town (see #655). The yard dog (#687) is the first new kind built on the base, without routes.

### 6. People, factions and the village's memory

Type Feature, `scope:npc`. Blocked by ticket 3, and by #77 for anything kept between sessions. The `People` registry,
faction opinions for gangs (#746, #1052) and raggare (#704, #705), and #702's memory fed by witnesses.

### 7. The police see you instead of always knowing where you are

Type Feature, `scope:police`. Only if `game-designer` agrees; with #63. Today's chase as modes, with sight and a last
known position, so losing them behind a barn becomes possible. Evade's 170 m for 18 s stays the rule the player learns.

## Decided so far

- Only that this is a proposal. Every section above is open.

## Open questions

1. A state machine with weighted picks inside a mode (proposed), or utility scoring for some kinds?
2. Line of sight on the building grid (proposed), or Rapier rays?
3. Does the anonymous crowd forget when it despawns (proposed), leaving the memory to the village?
4. When do the pedestrians get a random stream of their own, given it changes every later roll?
