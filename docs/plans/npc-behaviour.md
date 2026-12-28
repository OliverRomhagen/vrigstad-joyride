# NPC behaviour: one shape for everything that moves on its own

A proposal: the points under "Decided so far" are settled, the rest is open. It says how the pedestrians, named characters, pets and followers, gangs and the
police could share one way of deciding what to do, instead of each module counting down timers of its own. The
tickets it would become are drafted at the end.

## The idea in short

- **A brain is plain data on the entity**: which mode it is in, how long it has been there, when it next thinks, and a
  little memory. No methods, so it copies, snapshots and compares like the rest of the sim.
- **A behaviour is a table**: for each mode, what it does each step and which conditions move it to which mode. A finite
  state machine written as data, hand-rolled, as ARCHITECTURE.md already decides for the police and the wanted level
  (#63).
- **Two tiers of thinking**: the regulars (the crowd you drive into) switch between a few modes; named people and gang
  members also weigh needs, Sims-like, and go about a day's business that they keep between visits.
- **Senses are shared**: sight, hearing and a remembered last position, as named numbers per kind of NPC, checked
  against a grid rather than every NPC against every other. Being seen or heard is what makes sneaking possible.
- **How people see you** follows what they saw you do: the village's reputation (#702), as in Fable, read by everyone
  who decides how to treat you.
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

**Status: decided: two tiers. Regulars run a state machine as data; named people and gang members add utility
scoring on top. The shapes below are the proposal.**

| | Finite state machine as data | Behaviour tree | Utility scoring |
|---|---|---|---|
| What it is | a few named modes; each lists ordered conditions that switch to another mode | a tree of sequences and fallbacks, run from the root each tick | every option gets a score each tick; the highest wins |
| Readable for the player | yes: one mode is one thing you can see (a pedestrian squares up, a cat freezes) | mostly | poorly: the choice slides between options as scores cross |
| Plain data, no allocation | yes: a mode is a number, the table is built once | hard: running nodes keep state per NPC | yes, but every option is scored every think |
| Testable | a seeded scenario asserts the mode at each step | harder: the path through the tree | harder: the scores |
| Fits | 3 to 8 modes per kind, which is what every NPC here has | long scripted sequences: quests | many options with no clear order: a shopkeeper's day |

In plain words: a **state machine** keeps each NPC in exactly one mode (walking, standing, angry), and fixed rules
switch it ("knocked over: angry"). A **weighted pick** is a dice roll inside a mode: someone standing around looks about
60% of the time, sits 30% and wanders off 10%. **Utility scoring** gives every option a score all the time (how tired,
how hungry, how scared, how far from home) and does whatever scores highest, as the Sims do.

Few games score everyone, for three reasons: it costs a score for every option on every think, the player can't read
why someone did something (the choice slides as scores cross), and the curves take a lot of tuning before people stop
doing odd things. So most games mix, and so do we:

| Tier | Who | How they decide | Kept |
|---|---|---|---|
| Regulars | the crowd, the cats, traffic: the people you drive into | a state machine, with weighted picks inside a mode | until they despawn |
| People | named characters (#9, Plåt-Pelle), gang members (#746, #1052), raggare (#704) | the same modes for reactions (angry, scared, down), and in their calm mode, utility scoring over their needs and their day | in the `People` registry, between visits |

**Companions.** A named person or gang member can come with you, in two ways:

- **Hired**, as in GTA: San Andreas, Fable or The Godfather: you pay them, by the day or by the job.
- **Recruited**, as in Sly 3: you win them over with a job done for them, or because their gang trusts you.

Either way they add a few modes on top of following you: wait here, guard this spot, and join a fight or a chase on
your side. Their loyalty rises and falls with pay and with how you treat them; a companion you abandon or hurt leaves,
and the village remembers. Each gang member's role (their kit, their moves, such as the raggare brawlers' in #1016)
is written once, as data: the same role is what a companion can do for you, and, with multiplayer (#1), what you can
do when you play as that character. The gangs' roles are the classes of a multiplayer game (#746, #1052).

A reaction always wins over business: a named person you knock over is angry first, and goes back to scoring their
day once they've calmed down. That keeps the hits and chases as legible as the crowd's.

**Business.** Both tiers can look busy, at different cost:

- **A regular** gets a destination when they spawn, rolled by the place and the hour: on the way to the kiosk, the bus
  stop, the church, home. They walk there by route (ticket 5), stand about, and despawn as now. Nothing is kept.
- **A named person** has needs (hunger, money, company, rest) that rise over the day, and a few places that meet each
  one. Their calm mode scores the places and goes to the best. The registry keeps where they are and how their needs
  stand while you're away, updated in coarse steps, so Plåt-Pelle can be at the kiosk when you come back.
- **A home.** Each named person lives in a real house: one of the buildings with a plot of its own (the plots and
  driveways `?debug=plots` outlines, from #607). At home they potter about their own yard, driveway and front door, so
  you know where to find them. Walking around indoors waits until houses have interiors, which only the safehouses have
  planned so far (#136, #85).

A behaviour tree waits for quests (#4) if they ever need one, and the decision in ARCHITECTURE.md already leaves room
for XState there.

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

**Status: sight, the noise buffer and memory are built, standalone, in `src/game/sim/senses.ts` (#1120), as plain
functions any NPC can call; the brain (#1118) uses them once it lands. The grid, staggered thinking and the physics ray
come later; the ray is passed in, and sight shrinks with the light (#1723) down to the near range (`nearSenseM` in the
code). The numbers below are first guesses for `systems-designer` to own. The plan for 3D sight, hearing through
walls, witnesses and their debug view is [senses.md](senses.md).**

| Constant (per kind) | Meaning | Pedestrian | Cat | Yard dog (#687) | Police (only if ticket 7) |
|---|---|---|---|---|---|
| `SIGHT_M` | how far it sees the player (m) | 35 | 12 | 40 | 120 |
| `SIGHT_HALF_ANGLE_RAD` | half its field of view | 1.2 | 1.6 | 1.6 | 0.9 |
| `NEAR_SENSE_M` | sensed whatever the angle (m) | 8 (today's glance) | 5 (today's sprint scare) | 10 | 15 |
| `HEAR_SCALE` | times each noise's own radius | 1 | 1.5 | 2 | 1 |
| `MEMORY_S` | how long the last known position is kept (s) | 10 | 3 | 30 | 18 (as `EVADE_S`) |

- **Sight** is a distance check, then the angle (one dot product), then a line-of-sight test only for what passed both.
  Decided: the line of sight is a ray in the physics world (Rapier), as the shots find what they hit, so a hedge, a
  fence or a parked car hides you too. The cheap checks first keep the rays few: only NPCs who think this step, are
  close enough and face you cast one. If the measured cost is too high on a phone, the fallback is a few samples
  along the line against the house outlines (`BuildingIndex`), which sees houses only.
- **Hearing** is a small buffer of noises raised this step (a crash, a shot, a horn, a siren, a sprint), each with a
  place and a radius, at most 8 a step, reused. When it is full, a new noise replaces the quietest one (the smallest
  radius), or is dropped if it is quieter still. A thinking NPC reads the buffer, not the world. When the event bus
  (#367) arrives, its events feed the buffer; the senses don't wait for it.
- **Unseen** includes: the player inside a safehouse or a shop, and, for pedestrians, the player in a car past
  `NEAR_SENSE_M` (they see a car, not who is in it). Memory then runs down as usual.
- **What they react to** is the kind's business: #940 (people notice your weapon) is a sight check that reads what you
  hold; #34 (witnesses) is a sight or hearing check at the moment of a crime.
- **Sneaking** comes with it: walking makes less noise than sprinting, a hedge hides you, and someone who only heard
  you goes to look where the noise was. Tailing someone unseen (#332) is the first use; stealth as a way to play is
  a ticket of its own (ticket 8).

## Memory and relationships

**Status: open.** Three layers, each in a different place:

| Layer | Lives in | Holds | Lasts |
|---|---|---|---|
| Short memory | `Brain.mem` | last known player position, seconds since seen, a grudge 0..1 that decays | until the NPC despawns |
| A person | a `People` registry by id, plain data | home, faction, opinion of the player | the session; across sessions with saves (#77) |
| The village | one record (#702) | counts of what was seen done, by kind of deed and place, decaying slowly | with saves (#77) |

- Decided: the anonymous crowd forgets when it despawns, as it already despawns 250 m from you (`NPC_FAR`). The village
  remembers instead, and only what a witness saw or heard counts (#34), so a deed nobody saw costs nothing. Whether a
  passer-by should remember you for longer is a question for a playtest, once this is built.
- **Reputation, as in Fable.** The village's record (#702) turns into how people treat you: a village that saw you
  help people greets you, one that saw you run people over steps aside or calls the police sooner. It's read by the
  regulars' modes (how easily they get scared or angry) and by the people's scoring (whether you're worth talking to).
  Per-gang trust sits beside it.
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

**Planned days, built for Knallen and shared.** Someone whose day is planned rather than played out, the same for every
player in a room, needs no brain to be where they should be. Three shared pieces in `src/game/sim/` do that, and a
character writes only their planner (which places, when, the ways they'd rather walk) on top:

- `walk-router.ts`: a walk between two spots along the paths and streets, weighed by what each way costs that walker
  and kept to the pavement, routed once and kept.
- `day-timeline.ts`: a day as stays and walks back to back, where someone is at any hour, and a companion who keeps a
  step behind or beside them.
- `linger.ts`: what someone does through a stay, so nobody stands frozen: looks about, and roams spots about the
  place where they can stand, planned once a stay from a stream of its own.

Knallen and Dragen's round (`knallen-round.ts`) is the first planner. A brain can still take over from it near the
player, as Draugr does at night.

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
- The pedestrians' walking stays on the game's stream in ticket 1. In plain words: the game has one seeded list of
  random numbers, and traffic, the police and the pedestrians take from it in turn. If the pedestrians took from a list
  of their own, everyone after them would get different numbers, so traffic and the police would make different
  choices from then on. Not worse, just different, which needs a playtest; so it's a small ticket of its own, later.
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

**Status: decided: the debug view and the command come with the first ticket, and every later ticket adds what it
needs to them, so no behaviour is ever built blind.**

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

### 1. The angry pedestrians from #278 run on the shared brain, playing exactly as before, and you can watch them think

Type Task, `scope:npc`, `prio:mid`. Blocked by #278.

- **Problem:** #278 adds two more countdowns (`mad`, `cool`) to the four a pedestrian already has, and every kind to
  come would add its own. Nobody can see what a pedestrian is doing or why.
- **Proposal:** `src/game/sim/brain.ts` (`Brain`, `enter`, `think`, `ModeTable`), and the pedestrians' walk, idle, gawk,
  lost, mad and cool as a `PedMode` table on it, with `outOfReach` and `shove` as guards and steps. Everyone thinks
  every step for now; staggering is ticket 3. The game's random stream, in the same order. With it, `?debug=brains`
  (mode and countdown over each pedestrian) and the `npc` console command (`list`, `show`, `mode`, `freeze`).
- **Done when:** a Vitest scenario with a seed, a hand-built street (`tests/unit/world/fixture.ts`) and a scripted
  player gives the same positions and modes, step for step, before and after the move (record the trace from #278's
  code first); `?debug=brains` shows an angry pedestrian's mode counting down; `pnpm run check` and the smoke tests pass
  unchanged; #1107–#1111 are checked against the new shape.
- **Not in it:** senses, staggering, other kinds.

### 2. Named people weigh their needs and go about their day, from a home of their own

Type Feature, `scope:npc`. Blocked by tickets 1 and 5. The people tier: needs, places that meet them, utility scoring
in the calm mode, and the `People` registry keeping where they are while you're away. First user: Plåt-Pelle (#449),
who already has a yard and opening hours. `?debug=brains` shows each need and the score of each choice.

### 3. NPCs see, hear and remember, near the player first

Type Task, `scope:npc`, `prio:mid`. Blocked by ticket 1. The senses (sight by Rapier ray, after the cheap checks), the
noise buffer, the NPC grid and staggered thinking. First users: people notice your weapon (#940), and witnesses (#34).
Done when a seeded test shows a pedestrian behind a hedge doesn't react and one in the open does, and the cost is
measured on a phone. `?debug=brains` draws each sight cone and the rays cast.

### 4. Cats run on the shared brain, playing exactly as before

Type Task, `scope:npc`, `prio:low`. Blocked by ticket 1. Replaces the cats' string `state` with a `CatMode` map; keeps
`makeRnd(9094)` and its order.

### 5. Find a route over the walk graph: regulars on their way somewhere, and a follower

Type Feature, `scope:npc`. Blocked by ticket 1. A* over the walk graph, cached per decision. First users: a regular
spawns with a destination for the place and the hour (the kiosk, the bus stop, home), and a companion follows you
across town (see #655). The yard dog (#687) is the first new kind built on the base, without routes.

### 6. People, factions and the village's memory

Type Feature, `scope:npc`. Blocked by ticket 3, and by #77 for anything kept between sessions. Faction opinions for
gangs (#746, #1052) and raggare (#704, #705), and #702's memory fed by witnesses.

### 7. The police see you instead of always knowing where you are

Type Feature, `scope:police`. Only if `game-designer` agrees; with #63. Today's chase as modes, with sight and a last
known position, so losing them behind a barn becomes possible. Evade's 170 m for 18 s stays the rule the player learns.
Built behind `?lab=heist` (#1124): `src/game/sim/police-sight.ts` gives each police car modes (patrol, suspicious,
search, alert), a suspicion that fills only where you're lit or in its headlights, and a last known position, which the
chase drives to while it can't see you.

### 8. Sneak past people: noise and cover decide whether you're noticed

Type Feature, `scope:player`. Blocked by ticket 3. Walking is quieter than sprinting, cover hides you, and a crouch or
slow walk if `game-designer` wants one. Tailing someone unseen (#332) is the first mission to use it.

### 9. Lab: chat with a named person on an in-game phone or computer, through a local language model

Type Feature, `lab`, `scope:npc`. Blocked by ticket 2. Behind `?lab=<id>`, a small model run in the browser on WebGPU
writes what a named person says, from their needs, their mood and what the village thinks of you. It never decides
what they do: the brain stays deterministic. It starts where the game can pause its own GPU work: a phone or a
computer screen in the game, where you chat with someone while the world stands still, so the model doesn't fight
the renderer for the GPU. Lines spoken out in the world come later, if the cost allows. Its cost line says the download
(hundreds of MB) and the GPU time it takes.

### 10. Hire or recruit a companion who follows you, waits, guards and fights at your side

Type Feature, `scope:npc`. Blocked by tickets 5 and 6. Companions hired for money or recruited with a job, their
modes, and loyalty. The price is for `economy-designer`. Each gang member's role is written as data, so the same role
becomes a playable class once multiplayer (#1) lets you play as someone else; that part is a ticket of its own then.

## Decided so far

- Two tiers: regulars think in modes; named people and gang members add needs and a day's business.
- Named people live in a real house and roam its plot; indoors waits for interiors.
- Line of sight is a Rapier ray, within a measured budget; house outlines only as the fallback.
- The anonymous crowd forgets when it despawns; the village remembers what witnesses saw.
- Reputation, as in Fable, is the village's record (#702), read by both tiers.
- The debug view and the `npc` command come with the first ticket.
- Companions can be hired or recruited, and a gang member's role is written once: as a companion and, later, as a
  multiplayer class.
- A language model, if any, is a lab experiment that speaks and never decides, starting on an in-game phone or computer.

## Open questions

1. How long should a passer-by remember you before they despawn? A playtest question, once ticket 1 is built.
2. Does sneaking need a crouch or a slow walk of its own, or is walking instead of sprinting enough?
3. Which language model, if any, is small enough to download for a lab?
