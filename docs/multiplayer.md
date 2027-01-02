# Multiplayer: a first design to argue with

**Status: draft for discussion. Two decisions are made: a room has a host (#732), and the host is the player who made the room.** The rest is the baseline for #1:
what the code allows today, the direction proposed, and the questions still open. The two-tab prototype was first
built without a host and then rebuilt on one (#734); "Trying the two-tab prototype" says what it does. Claims about outside services
and libraries are marked *(unverified)* where nobody has checked them against current documentation.

Mock screens of what a player might see are in [multiplayer-mock.html](multiplayer-mock.html) (open it in a browser).

## Goals

- **First: a few friends in one Vrigstad**, joined by a link, the way a party game works. Drop in, drop out, no lobby.
- **Then: see how far it scales**, towards large lobbies, without redesigning.
- **Plug and play.** How players connect is a connector that can be swapped: two tabs, WebRTC, a relay, a backend.
  The same pattern as the console's command registry and hooks (`docs/console.md`).
- **A backend is opt-in.** The game works without one. When one is attached, it adds abilities; nothing depends on it.
- **Single player is unchanged**, and costs nothing: no network code loads until a player joins a room.

Not goals for now: strangers in a public village (moderation, cheating), text chat (#7), voice (#84), accounts,
anything saved between sessions.

## Where the code stands

What helps:

- Cars are plain data with no meshes (`Car` in `src/game/cars.ts`), and the rules have no three.js or DOM.
- The world is built from a seed, so every client has the same roads, buildings and parked cars without sending them.
  That holds only for what exists at load: see the `rnd()` point below.
- Height never has to travel: every client has the same heightfield.
- The day cycle and the clouds run on time and a seed, so the host's time of day syncs the sky for free.
- The lab (`?lab=<id>`) lets this ship switched off.

What is in the way:

- **"The player" is singular everywhere.** One `player`, one `game.inCar` and `game.pcar` (`src/game/state.ts`), one
  `Wanted.stars`. Traffic, pedestrians, cats and the police each take one target `T` ("spawn 260 m from you", "chase
  you"). This is the largest piece of work, and it is independent of every network choice.
- **The rules step only inside the page.** They already run on a fixed step of 1/60 s (`FixedStep` in
  `src/game/sim/fixed-step.ts`, run by `src/game/loop.ts`), but that step is the page's loop, over the page's state:
  nothing can step the world without a browser drawing it yet (#49).
- **World generation and runtime rolls share one `rnd()` stream.** Traffic rolls it every frame (spawns, junctions,
  car types), so two clients' streams differ within the first second of play. Anything shared that is made while
  playing (police, traffic, pedestrians) has to travel as state from its owner, or roll its own stream from
  `makeRnd(seed)`; the same seed alone won't keep it in step.
- **No backend exists.** The game is a static page on GitHub Pages. Its runtime dependencies are three.js, Rapier,
  Svelte, the Lucide icons and two fonts; none of them talks to a network.

## How state is kept in step

Three models, and why the second-simplest is proposed.

| Model | How | Verdict |
|---|---|---|
| Deterministic lockstep | Only commands travel; every client runs the same sim | Not as the sync model |
| Server authority | A server runs the sim; clients predict and correct | Later, as an opt-in backend ability |
| **Ownership, with a host** | Each thing has one owner who simulates it and sends it; the rest draw it. A host settles what two players can want at once | **Decided (#732)** |

**Why not lockstep.** `ARCHITECTURE.md` used to say multiplayer "needs only the commands in". That holds for a replay
on one machine. Between machines it is fragile: the rules call `Math.sin`, `Math.cos` and `Math.hypot` about 40 times, and
the language does not promise the same last bit from every browser, so one differing bit is a permanent desync. A
late joiner needs a full snapshot anyway, and the slowest phone sets everyone's pace. The commands and determinism
work (#49, #361, #366) stays worth doing for replays, tests and tutorials; `ARCHITECTURE.md` now says that
multiplayer sends state, not only commands.

**Why not a server first.** It needs hosting, and prediction code so your own car doesn't feel late. Cheating doesn't
matter among friends. It fits later, as one ability a backend can offer (below).

### Ownership, with a host

Every moving thing has exactly one owner. The owner simulates it with the code we have, and sends its state about 15
times a second. Everyone else draws it, a little in the past, and never changes it.

One player in each room is the **host**: the one who made it, whose world it is (#741; decided, not only proposed). The host is a peer like the
others, and also settles everything two players could want at once. Without one, each client would settle those
alone from numbers the others made up, and the prototype showed how that goes wrong: two players could each count
themselves first into a car, and with three players the room's clock went round in a circle (#411's review).

| Thing | Owner | Notes |
|---|---|---|
| A player on foot | That player | |
| A car being driven | Its driver | The host said who may drive it; a passenger just follows the driver's car |
| A car nobody drives | The host | Parked at load, left standing, or pushed: the host's word is where it stands |
| Police | The player they chase, at first | Later the host (#737) |
| Traffic | Local at first | The host's, once it is shared (#737); see "Known rough edges" |
| Pedestrians, cats, confetti | Local | Share later, if ever |
| Time of day, clouds | The host | Sent in the welcome and again when it jumps |

**Owner state and commands.** Two kinds of thing travel. State is what a thing's owner says it is, every snapshot:
where a player stands, where a driven car is. Commands are one-off actions: getting in, getting out, later buying,
picking up and riding along. A guest's command goes to the host, and the host's answer decides; the guest's game
waits for it before acting. These are the same named commands the console and the keys run (#366), with a source
that says they came from the network, and the same refusals ("Someone else got in first").

**When two players want the same thing** (both press E at one car), the host takes the requests in the order they
reach it. The host's own commands go through the same arbitration, in arrival order, so refusals behave the same
for everyone; they just arrive at once.

**The host's head start.** The host's commands take no time and win ties; a guest's wait a round trip, 150 ms or
more. So a guest's game starts walking to the door at once, and seats them only on the host's yes: a no undoes
only the walk.

```mermaid
sequenceDiagram
  participant A as Sixten (guest)
  participant H as Majken (host)
  participant B as Lo (guest)
  A->>H: enter car 37
  B->>H: enter car 37
  H-->>A: yes: you drive car 37
  H-->>B: no: someone else got in first
  H-->>B: Sixten drives car 37
  Note over A: owns car 37, starts sending it
  loop 15 times a second
    A->>H: snapshot of car 37
    H->>B: snapshot of car 37
  end
```

**Cars nobody drives.** The host owns them. A guest who gets out says where they left the car, and a guest who
bumps one says where it ended up; the host takes either within bounds (no further than the car could have gone) and
passes it on. Reports are applied in arrival order, and the host's own physics doesn't move a car while a report on
it is pending. Damage to a standing car is the host's word too. A guest who drops while driving leaves the car to
the host, where its last snapshot put it, and the host announces where it stands.

**Crashes between players.** Each client resolves its own car against the others' drawn cars, so the two sides see
slightly different crashes. That is accepted for now. The speed used for the damage is not the speed a peer
reports but how far its car really moved between two snapshots, divided by the time between their arrivals (or by
their stamps, bounded by the arrivals), so a peer can't hit someone at a speed it made up. A peer still places its
own car, so it can step into you within the Checks bounds: positions that hit someone are trusted for now, which is
accepted among friends. A later fix is the hitter sending "I hit you this hard".

### What travels

- **Snapshots**, unreliable, about 15 Hz: a player, and the car they drive (`x, z, h, vh, v`, damage and a few
  flags). As JSON, as the prototype sends them, that is about 300 bytes, so about 5 kB/s from each player. A binary
  form would be about 40 bytes. A lost one is skipped. A guest sends theirs to the host, and the host passes each on
  to the other guests. The host checks it first (the Checks hook, and the guest's rate limit and size cap, so one
  guest's flood isn't multiplied by the room), and stamps it with the sender's id from the connection it came in
  on, never from the message. Guests trust only that stamp. The host relays from its message handler, not its
  frame, so a relayed snapshot waits for nothing.
- **Commands**, reliable and in order, from a guest to the host: enter, exit, and later the rest. The host answers
  each one.
- **Events**, reliable and in order, from the host to everyone: joined, left, who drives which car, where a car
  stands, new car (type and colour), the time of day.
- **Hello**, once, from a guest to the host: the protocol version, the build, and a hash of the world as it was
  built (each parked car's type and place, and the match settings). On any mismatch the host refuses and says which
  side is older: an older guest is told to reload, and a newer guest is told the host must reload, which ends the
  room. Pages deploys `main` once its smoke tests pass, many times a day, so a host on yesterday's build will meet a guest on today's. A
  matching build isn't enough on its own: a URL setting such as `?vehicle=` changes the parked cars under the same
  ids. The match settings travel in the invite or room link, so the guest builds its world with them before it
  hashes it.
- **Welcome**, once, from the host to a guest who passed the hello: who is in the room, who drives what, where
  every car nobody drives stands, and the time of day. Only the newcomer gets it, and ignores everything else until
  it arrives; the host sends it before any later event on the same ordered channel, so nothing falls between them.
  The others hear only the host's "joined".

**Drawing remote things.** Each is drawn about 150 ms in the past, between its two nearest snapshots, so movement is
smooth when packets arrive unevenly: at 15 Hz that is two intervals plus some jitter, enough to survive one lost
snapshot. A relayed snapshot crosses two hops, so the delay follows the jitter measured for each sender. When
snapshots stop, it coasts briefly on its last speed, then stands still.

**No shared clock.** Each sender stamps its snapshots with its own `performance.now()`, which doesn't jump when the
computer corrects its time, as `Date.now` does, and doesn't give away its wall clock. A receiver learns each
original sender's offset from the snapshots themselves: the smallest gap between a stamp and its arrival over the
last few seconds, eased toward each new reading so remote cars never jump. That is all drawing in the past needs,
and no player can move anyone else's clock. Times that matter to the room (who got in first, the time of day) are
the host's. The time of day isn't left to each client's own fixed step, whose game time runs slow below 15 fps
(`fixed-step.ts` caps a frame at four steps of 1/60 s, about 67 ms): the host sends the hour with its own stamp, and
each client works the hour out from that and the host's offset.

## The layers

```
 game modules ──► session ──► hooks ──► transport (a connector)
 (player, cars,   (ownership,  (lag, log,  loopback · tabs · WebRTC · relay · backend
  police)          snapshots,   limits,
                   the host)    checks)
```

### Transport: the connector

A connector moves bytes between the peers of a room, and knows nothing about the game.

```ts
export interface Transport {
  readonly selfId: PeerId;
  readonly peers: readonly PeerId[];
  send(to: PeerId | 'all', data: Uint8Array, reliable: boolean): void;
  receive(fn: (from: PeerId, data: Uint8Array) => void): () => void;
  peerJoined(fn: (id: PeerId, capabilities: readonly string[]) => void): () => void;
  peerLeft(fn: (id: PeerId) => void): () => void;
  close(): void;
}

transports.register('webrtc', room => import('./webrtc').then(m => m.connect(room)));
```

Connectors register by name, as commands do, and load with `import()`, so one that isn't used is never downloaded.
A player picks one with the link (`?room=torget&net=webrtc`) or a console command (`join torget`).

| Connector | Needs | Good for | Limits |
|---|---|---|---|
| `loopback` | Nothing | Unit tests, with fake lag and loss | One process |
| `tabs` (`BroadcastChannel`) | Nothing | Development, the first demo, smoke tests | One browser on one machine |
| `webrtc` | Signalling; TURN for some networks | Friends, no server in the data path, unreliable channels | About 8 players, by the host's browser and connection; the host and each guest see each other's IP |
| `relay` (WebSocket) | One small always-on service | The dependable default; hides IPs | Reliable only, so a lost packet delays those behind it |
| `backend` | Our own server | Large lobbies, authority, persistence | Hosting and upkeep |

### Session

The session owns what is in "Ownership, with a host" and "What travels": who owns what, encoding and decoding, the
buffers for drawing remote things, and, in the host's browser, the host's decisions. It talks to a `Transport` and
never knows which one. Encoding and decoding are pure
functions over plain data, so they are unit-tested without a browser.

### Hooks

Every message passes through hooks, in both directions, the way every command passes through `commands.use()`:

```ts
const stop = net.use((msg, next) => {   // msg: { from, to, kind, data, direction }
  if (msg.direction === 'in' && tooFast(msg)) return; // drop it
  next();
});
```

| Hook | What it does |
|---|---|
| Lag | Delays and drops messages (`?lag=150&loss=5`), to feel a bad connection on a good one |
| Stats | Feeds a Net tab in the console: peers, ping, bytes a second |
| Limits | Caps message size and rate per peer |
| Checks | Refuses what can't be true: a car at 400 km/h, a jump across the map, a snapshot for a thing the peer doesn't own |
| Record | Keeps a session for replaying a bug |

### Capabilities: how a backend stays opt-in

A backend joins a room as a peer, and says what it can do. A feature asks for a capability and falls back without it.

| Capability | With it | Without it |
|---|---|---|
| `relay` | Messages go through it; peers don't see each other's IP | Peers connect directly |
| `turn` | WebRTC works on networks that block direct connections | Those players can't join by WebRTC |
| `authority` | It orders contested requests, and can check claims, on a machine no player controls | The host does both, in a player's browser |
| `world` | It simulates traffic, police and pedestrians for everyone (needs the rules to step outside the page, #49) | Each owner simulates their own |
| `persistence` | Scores and rooms outlive a session | Nothing is saved |

The host is a player's browser offering `authority`. A backend that offers it takes the host's place, so the game
code that asks the host doesn't change.

The same room, three ways. Each is a star: every guest connects to one point. The game code above the connector is
the same in each:

```mermaid
flowchart LR
  subgraph star["Direct (WebRTC): a few friends"]
    A1((A)) --- H1((host))
    B1((B)) --- H1
    C1((C)) --- H1
  end
  subgraph hub["Relay: dependable, hides IPs"]
    A2((A)) --- R[relay]
    B2((B)) --- R
    C2((C)) --- R
  end
  subgraph back["Backend: large lobbies"]
    A3((A)) --- S[backend<br/>relay · authority · world]
    B3((B)) --- S
    C3((…50)) --- S
  end
```

## WebRTC

Worth exploring as its own piece of work, though probably not the default connector.

- **For it:** unreliable data channels, so a lost snapshot never delays the next; no server carries the game's data;
  the traffic is encrypted between peers; voice (#84) would reuse the same connections.
- **Signalling is still needed** to introduce two peers. Options, cheapest first: copy and paste an invite code
  between friends (no infrastructure at all); a library that borrows public networks for signalling, such as Trystero
  *(unverified)*; our own small endpoint.
  With a pasted invite, no service is involved at all:

  ```mermaid
  sequenceDiagram
    participant A as Sixten's browser
    participant D as Discord (any chat)
    participant B as Majken's browser
    A->>A: make an offer (how to reach me)
    A->>D: paste invite code
    D->>B: Majken pastes it in
    B->>B: make an answer
    B->>D: paste reply code
    D->>A: Sixten pastes it in
    A-->B: direct, encrypted connection
  ```

- **Some networks block direct connections**, mobile data often among them. Those need a TURN relay, which costs
  traffic and so is a backend capability. How many players this hits is worth measuring, not guessing.
- **A star, not a mesh.** Each guest swaps codes with the host only: one swap per guest, and no room where A and B
  are connected and B and C are, but A and C never meet. With 8 players the host sends each of 7 guests the other
  7 players' snapshots: 49 streams, about 220 kB/s as JSON, under 40 kB/s in binary with each guest's snapshots for
  a tick sent as one message (each WebRTC message adds 60 to 80 bytes of headers). Most home uplinks carry that; the
  likelier limits are the host's frame time, a phone as host, and mobile uplinks. Past that, traffic goes through a
  relay or a backend.
- **Privacy.** The host and each guest learn each other's IP address; guests don't learn each other's. Fine among
  friends who chose each other; not for strangers. Say so where a player picks the connector.

## Security and privacy

A first list, for whoever takes this part:

- **Trust.** A guest can lie about its own player and car, and only those: what is contested, the host decides. The
  Checks hook bounds the lies, including speed, which is checked against how far a car moved, not taken as told. The
  host is a player's browser and can lie about anything; among friends, and in a world that is the host's own
  (#741), that is accepted. Strangers need a backend with `authority`.
- **Rooms.** A room code long enough not to be guessed. No list of open rooms at first.
- **Invite codes are like keys.** Whoever answers a code first gets in, and sees the host's public address. A code
  works once and expires after a few minutes, and the panel says to send it to one person, not a group.
- **Input from peers is hostile input.** Every message is size-capped and checked before use. Only known fields are
  copied out of it, into a fixed shape, so a key such as `__proto__` goes nowhere. Booleans are checked as booleans,
  and times against that sender's learned offset: each stamp later than the last, and no further ahead of its
  arrival than the offset allows. Each peer gets a rate limit on messages. Nothing from a peer ever
  reaches the DOM as HTML or the console as a command line. JSON for now; a binary form with fixed sizes is a later
  saving, not a protection.
- **Dev commands** (#738). Only the host's console changes the room: `docs/console.md` already plans that the
  registry's `allowed` refuses a guest's dev command. That stops honest clients only, since a guest's console runs
  in their own browser; a guest's god mode or teleport shows only through their own state, which ownership trusts
  anyway. Match settings from the host go through the tunables registry's ranges (below).
- **Names.** A player's name is shown to others. Keep AGENTS.md's rule on real people in mind, and cap and clean it.
- **IP addresses** with WebRTC, above. With a relay, the relay's operator sees the traffic instead.
- **Third parties.** A signalling network or hosted relay is a new service that sees who plays with whom; name each
  in the README.

## Scaling

- **Bandwidth is not the limit**, once snapshots are binary. 50 players at 15 Hz and about 40 bytes of payload is
  roughly 30 kB/s down each, before headers; as today's JSON it would be about 220 kB/s, the same 49 streams as at
  an 8-player host. A host in a player's browser can't carry 50 (see WebRTC).
- **Interest management** is the main tool: nearby players at full rate, far ones at 2 Hz for the minimap. The map
  is 2.2 km wide, so a coarse grid is enough. The session does this; connectors don't change.
- **Drawing is a limit**: 50 cars with models, on a phone.
- **Local traffic stops being believable** in a big lobby: fifty players each with their own eighteen cars. That is
  where the `world` capability is needed, and it needs the rules, which already step at a fixed rate, to step
  outside the page (#49).
- **Topology** is a star at every size: the host for a few, a relay or backend beyond that. The `Transport`
  interface hides which.

## Gameplay notes

- **Finding each other comes first.** Minimap markers, name tags, a horn, an arrow to friends, a shared start at
  Torget.
- **Riding along** in a friend's car is cheap to build and most of the fun.
- **Share what two players would talk about**: each other, cars, damage, police, the time of day. The rest can wait.
- **Modes that fit the village**: one of you drives the Polis; tag; a race between two real places; hide and seek.
  Short rounds, no lobby.
- **Light punishment.** Run over by a friend is a ragdoll and a laugh: a quick return, a few seconds of protection.
- **No pause.** The kiosk and the trisslott happen while the world goes on.
- **Stars**: your own at first. Whether a crew shares a wanted level is a design question for co-op.
- **Talking**: Discord and emotes (#296) before any chat of our own.

### A mode idea: teams and safehouses

From the first discussion; a direction to play with, not a plan. Teams of friends each find a safehouse and try to
keep it secret. Others can find it, raid it or sabotage it; a team that is found digs in (traps, barricades) or
flees to a new one. Teams go out to rob and raid for resources: a better base, cars, tools, hired locals. Missions
and areas to hold give them reasons to cross paths. The comparisons are DayZ and Rust.

- **It builds on what exists**: safehouses, stars and the police, stealing cars, Skroten buying them, the kiosk,
  riksdaler.
- **A one-evening version first**: two teams, twenty minutes. Each picks a safehouse in secret, earns money by
  selling stolen cars at Skroten, and wins by finding and emptying the other's stash.
- **The police as a third force**: tip them off about a rival, and the rival gets the stars.
- **Tone**: tools that fit the village (a spikmatta, a potato gun, snowballs, hired raggare) keep it affectionate.
- **What it needs technically**: the far end of the stages below. A base that outlives a session needs
  `persistence`. Rivals who gain by cheating need `authority`. A secret safehouse needs the session to send a
  player only what they could see, so interest management becomes a secrecy feature, not only a saving.

### An idea: match settings from the tunables

The dev console stays off in a match, but the numbers in the tunables registry (#217) could be a match's settings:
top speed, grip, later gravity. The host picks them when making the room, and they travel in the welcome as a list
of `key: value`; the hello's world hash covers them.

- Every client applies them through the registry, which knows each key and its range. An unknown key is dropped
  and a value is clamped to its range, so a peer can't send `999999999`, `NaN` or code.
- Settings are fixed when the room is made, travel in its link and are covered by the hello's world hash: nobody
  changes them mid-match, and a joiner sees them first.
- With ownership, each client simulates its own car, so a client that ignores the settings cheats, but breaks
  nothing for the others.
- A backend with `authority` simulates on our machine: it sets its own, tighter ranges.

## Trying the two-tab prototype

A prototype behind the lab flag, first built with no host: every window settled a shared clock and its cars alone.
Its review found where that breaks (three players who joined about together could each follow a different clock,
in a circle; any peer could move or sell any car nobody drove), which is why the room has a host. It is rebuilt on
the host model (#734). What is still rough:

- **A push or damage to a standing car** shows in one window only: the host doesn't yet send where a crash moved
  a car nobody drives (#1306).
- **Crashes** use the speed a peer reports, up to 150 m/s, not the one worked out from their snapshots that
  "Crashes between players" proposes.
- **The world** isn't checked beyond the build, so `?vehicle=` gives different cars under the same ids.
- **The host is a player's browser.** It can't be stopped from cheating; a room is for friends (#1).
- **A host whose network drops** without closing the connection, and who reloads the page before the relay notices,
  comes in as a guest of their own old connection. When that times out, the room ends for everyone. Rejoining as
  oneself is #1300.
- **A host tab that crashes** never says goodbye, so it keeps the host's place in the `tabs` room until the others
  reload.
- **What comes in** is checked for shape and range, booleans as booleans. Not yet as the security section
  proposes: a snapshot's time is checked only as a number, not against that sender's learned offset; codes never
  expire; and a peer's snapshot, once checked, is kept and copied (`Object.assign`) as it came, not into a fixed shape.

Open the game in **two windows side by side** (a tab in the background stops its frames) with `?lab=multiplayer`;
add `&room=<name>` for a room of your own. Each window shows the other's player in a blue shirt on foot, and the car
they drive. Each build has rooms of its own, so a PR preview never meets the live game. With a host, that stays only
for PR previews against the live site: elsewhere a build mismatch is refused at the hello, which says who must
reload, so an old tab isn't left alone in an empty room.

![The second window shows the first window's player walking past](multiplayer-two-tabs.png)

What it is, in `src/game/net/`, in the layers described above:

- `start.ts`: joins the room the address names, and connects the session to the game; `src/game/main.ts` only
  gates it behind the flag and hands it what it reads.
- `transport.ts`: what a connector gives the session, a `Transport` that only moves messages in a room.
- `tabs-transport.ts`: the `tabs` connector, over a `BroadcastChannel`. `connectors.ts` holds the connectors by
  name and loads the one picked with `import()`.
- `webrtc-transport.ts`: the `webrtc` connector (see below).
- The menu's Friends tab, there only with the lab on: `src/game/ui/InvitePanel.svelte`, which `main.ts` adds as a tab
  at once, so `?menu=friends` can open it before the rest has loaded. It shows the room (connecting, how many play,
  or that multiplayer stopped, from `friends.svelte.ts`) and the way to invite: the swap of codes in
  `invite-swap.svelte.ts` or the room's link in `room-link.svelte.ts`. From the tabs room it has **Play online**, and
  from any other room, a broken link's included, **Leave the online room**: each loads the page again where the player
  stands, over the relay in a new room or back in the tabs room, and the car, money and stars start over (`switchRoom`
  in `main.ts`). `invite-panel.ts` fills it in from the transport, and puts on the HUD, as toasts, what the closed menu
  would hide: a friend joining or leaving, a swap that failed, a room the relay lost. Opening the menu pauses the game, so a player who opens Friends while driving stands
  still for the others until they close it; before Start the menu can't open.
- `loopback.ts`: the `loopback` connector, a room in memory with lag, jitter and loss on a clock the test moves.
- `session.ts`: sends this player's snapshots, checks and draws the others', and keeps the shared
  cars. It never touches the page, so the unit tests run two or three sessions over a bad loopback room.
- `snapshots.ts` (drawing in the past), `shared-cars.ts`, and the other players' meshes in
  `src/game/render/remote-players.ts`.

The message hooks (`net.use`) and the capabilities are not built yet.

**Limits.** Each player drops what another sends past the relay's own limits (`src/game/net/relay-protocol.ts`), as over
WebRTC no relay stands between them, and says so once in the console. Every connector
reads through `peer-reader.ts`, which drops a message past 100 a second (200 in a burst) from one player, or over 32 kB,
before parsing it. A tab can get around the rate by inventing a new sender id for each message, which is accepted: every
tab is the same browser.

The host's answers stay under the relay's rate too, or a few guests could have the relay cut the host off, which ends the
room. It sends 30 reliable messages a second at most, on average: what guests ask for meanwhile waits and goes out together,
as the newest word on each car and one table of who drives what, which names the last request settled of each guest. In
a quiet room that is at once; with 13 guests flooding a full room, within about a second.

**The host.** The one who made the room hosts it. No message says who that is: each connector knows it by itself
(`host` in `transport.ts`), so a guest can't become the host by what it sends.

| Connector | The host is |
|---|---|
| `relay` | the first to join the room, as the relay notes and tells everyone who joins |
| `webrtc` | the player who sent the invite |
| `tabs` | the tab that opened the room first, by the time each tab puts on the envelope |
| `loopback` | the first to join |

Until a player over WebRTC or in a tab meets the host, they host alone; coming in, they tell the host where they left
cars, which it takes for any car it has no word of its own about, and ask it for the car they drive.

When the host leaves, the room ends: each guest plays on alone, with every car where it last stood. The relay closes the
others' connections, and the Friends tab says why; the room's link then makes a new room, hosted by whoever opens it
first. A host who only goes silent (a locked phone, a page in the background) keeps the place: nobody draws them, and
what they settled stands until they are back. A host whose connection drops, or who reloads the page, has left.

There is no shared clock:
each window times a sender's snapshots against its own `performance.now()`, by the shortest delay seen from them in
the last 3 s.

**Room rules.** The host's rules for the room travel as `rules` (`src/game/net/room-rules.ts`), never in a message
of their own, and only in a room with the toys: with the first message of the reliable welcome to each guest,
with the host's next three snapshots when the host changes one (three, as a lost snapshot may be), and with one
snapshot a second besides, so a guest who lost all three still settles on them within a second or so. A guest plays by the last it heard from its host, and
takes only the fields it knows. When the host leaves, each guest plays on alone by the rules as they were. The first
is `toyHits` (`damage`, the default, or `paint`), set by the host's switch "Toy hits only paint" in the menu's
Friends tab (a guest sees it, greyed), their `room toy-hits` console line or `?toy-hits=` in their
address; a friendly-fire rule comes later.

**Names and the room's top tens** (#3001; `src/game/net/room-names.ts`, `src/game/net/room-records.ts`). A player
sets a name once, in the Friends tab, kept between visits under its own key (`src/game/player-profile.ts`; the rules a
name keeps are `src/game/sim/player-name.ts`). A guest's name rides its first three snapshots as `name`, again when it
hears someone new or the name changes, and one every 2 s. The host keeps the one table of who is shown as what, and
sends it as `names` the way it sends the rules: with the welcome, the next three snapshots after a change and one a
second. The host takes a guest's change of name at most once every 2 s. The first to come keeps a name and the
host's own always wins; the others get "Mikael 2", and a name the rules refuse, or none, is "Player n", by the order
the players came. A guest shows a name from the table only when it has a name's characters and at most four more than
a name's length, else "Player n"; it keeps its own name and is told in a toast what the room calls it. Until the host
has said, a player is shown by no name at all. Each player's top tens
(`src/game/records-store.ts`) go as `records: { full, byId: [id, values][] }`, taking a snapshot's place reliably at
most once every 2 s: the whole table once someone new is heard, every 20 s, and, with the player's name, as soon as
its frames run again after more than the silence timeout (a page back from the background), else only what changed. The whole table
brings back what a peer missed: a change it refused, or what a host dropped of a guest who went quiet to it. The receiver checks each
record's id and values, keeps only the records its own build shows (`src/game/record-ids.ts`), refuses a peer's second
message within a second, sorts them by its own order and its own checks (`believableTime`, a dive's 0 to 10), and only
shows them, beside its own, with the host's names: nothing of another player's is saved. A player's entries and name go
when they leave, as one who reloads comes back with a new id and would show twice. Names are unique only within a room: across rooms, and kept for good, they need the
server leaderboard in #2696.

**RC planes shooting each other** (#703; `src/game/net/toy-fights.ts`). The shooter tests its own
shots against the other planes as it draws them and counts what landed: a running total per victim, which rides its
own plane in every snapshot as `hitsOn: { [victim]: { n, ammo } }` (only victims hit in the last 2 s), so a fight adds
no message of its own. Only the plane's owner changes it, by the difference from the last total it saw: a lost
snapshot loses no hits, and a late or repeated one adds none. It takes no more hits from one shooter than its guns can
land (14 a second for a pair, refilled as it goes) or than its `shots` counter rose by; that allowance holds at most
one second's worth, so after a stall of longer than a second (a frozen tab, a link that held snapshots back) the hits
past it are dropped for good, never taken late. It takes them only from one whose plane
flies within about 55 m of its own and is pointed at it, within 55° either side of its nose, as the owner draws it, with the ammo its build
loads, and none while its own plane is just thrown (1.5 s, when no hit lands): its snapshots say so (`immune`), and
the shooter's shots pass it then, as a plane on its wheels. A plane shot down says by whom in its snapshots (`downedBy`) while it is down, and the shooter is told when the
plane as drawn goes down. Its `wear` and `paint` go out in its snapshots for everyone to draw, left out while they
are 0. As with a car's damage, the owner applies the hits to its own plane, so a player who changes their game can
ignore them: trusted among friends, as cars are. The other way round, a changed game can say it fires and hits
without ever missing; then only the cap of 14 hits a second bounds it, which downs a plane within range in about
3.3 s. The shooter hears it downed a plane only if it hit that plane in the last 4 s, so a forged `downedBy` shows
nothing. Toy shots hurt nobody else: a toy's pang wears only planes.

**RC helicopters** (#2089; `src/game/net/toys.ts`, `remote-toys.ts`). A player's helicopter rides their
toys' snapshots as `heli`, as the plane does: where it is, its tilt, its guns' tilt (`aim`), its rotor, whether it lies
broken, running counts of its guns' `shots` and its `missiles`, and which kind of missile is picked (`home`). The
others fire as many shots and missiles from where they draw it, from the same pods in turn and each the colour it is
on its owner's screen (`toyShotSeed`, with a stream of its own for each, so none match the plane's). A homing missile
locks on to what each screen has ahead of it. Nothing hits a helicopter yet, and its shots count as no hits on
planes: the fights are between planes. A tab from before it travelled sends no `heli`, and is still taken.

### Across two computers: the `webrtc` connector

Add `&net=webrtc`: `?lab=multiplayer&net=webrtc`. The menu's Friends tab (`&menu=friends` opens it at Start) swaps
two codes by hand, over any chat:

1. You press **Invite a friend** and send them the invite code.
2. They press **I have an invite**, paste it, and send back the reply code they get.
3. You paste the reply and press **Connect**.

![The menu's Friends tab with an invite code to send, waiting for the reply](multiplayer-invite-panel.png)

The browsers then talk straight to each other. There is no server of ours, and nothing to run or pay for.

- **What a player gives away.** The codes hold the player's network addresses, and the friend sees the address
  they connect from. To be reached from outside their home network, the browser asks a STUN server for its public
  address: that server sees the address and nothing of the game. The default is Cloudflare's public one
  (`stun.cloudflare.com:3478`), which its docs say anyone may use; `&stun=off` asks none (same network only) and
  `&stun=host:port` asks another. The panel names the server before a player makes a code. A server of our own
  would be the only fully private one, and belongs with the opt-in backend.
- **Who is who** comes from the code a player sent, and an id already in the room is refused, so a code can't take
  a connected player's place.
- **Your friend sees your address**, from the codes. The panel says so before a player makes a code. Codes and
  messages are size-limited and checked before use, and a code from another build is refused.
- **A code is only as trusted as the chat it came through.** Whoever swaps a code in the chat becomes the friend.
  A crafted code can also make the browser try to reach addresses it names, as WebRTC always does: send codes over
  a chat you trust.
- **Two players.** A room over WebRTC is you and the friend you swapped codes with (stage 1, #734); a third code is
  refused, as a third player would link to only one of you and never see the other. Rooms of more, joined from one
  link, are stage 2 (#735), which the relay brings (#1297).
- **No TURN.** Two players who are both behind strict networks (some mobile and company networks) won't connect.
- **Tested live once.** Two devices on one Wi-Fi connected once a VPN on one was off, and so did a player on
  another network; one on a strict network did not (No TURN, above). The smoke test only swaps the codes.

### Everyone with one link: the `relay` connector

Add `&net=relay`: `?lab=multiplayer&net=relay`, or press **Play online** in the Friends tab of the tabs room, which
loads the page again with it where the player stands (**Leave the online room** goes back). The page makes a new
room and puts it in the address (`&room=k3m9…`, with `&build=` the commit the page was built from); the menu's
Friends tab shows the room's link,
with **Share** and **Copy link**. Everyone who opens the link is in the room, on any network a web page works on, with
no codes to swap. The relay keeps each build's rooms apart, as two builds' messages can mean different things, so a
link opened, or a page reloaded, after the site has been deployed again names a build the page isn't: the page says
the link is from another version and doesn't join, rather than put the player alone in an empty room. It puts its own
build in the address, keeping the room, so a second reload joins that room in the new version, and the others join it
as they reload too.

The relay is a Cloudflare Worker with one Durable Object per room (`server/relay/`). Cloudflare makes a room the
first time anyone names it, so there is no step to create one, and it is gone when the last player leaves. The relay
passes each player's messages on to the rest of the room and reads none of them; what the two ends say is in
`src/game/net/relay-protocol.ts`, which both import.

- **Who is who** comes from the relay: it gives each connection an id and sends every message on under the id of
  the connection it came in on, so a player can't speak as someone else. A message can still say anything, as over
  WebRTC, and the session checks it the same way.
- **What a player gives away.** The others never see a player's address; the relay does. It runs on a personal
  Cloudflare account until the association has one of its own (#1289). It keeps a player's address for a
  minute, in the per-address join limit, and nothing else; its logs are off (`server/relay/wrangler.jsonc`). The title screen says so above Start, and the page connects to the relay only
  once Start is pressed, so nobody's address reaches it before they have read that; the panel says it again.
- **Anyone with the link can join.** A room's id is 12 random letters, which nobody finds by guessing; a link passed
  on is the way in. Rooms take 16 players.
- **Limits.** The relay takes pages from the game's own site (the deploy gives it the repo's `CNAME`), this
  computer and the home network only, and one address may open 60
  connections a minute. It closes a connection that sends a message over 32 kB, twice the biggest the game sends, and drops messages past 100 a
  second (200 in a burst), closing the connection only after 1,000 dropped within 10 s: a flood, not a busy moment.
  A script outside a browser can send any origin, so the limits are what hold.
- **Only the game's relay.** `&relay=` names another only on this computer or the home network
  (`ws://localhost:8788`), and the link to share carries it then: a link that named someone else's relay would hand
  it everyone who follows the link. The panel names a relay that isn't the game's. The game's relay is deployed
  on Cloudflare (`RELAY_URL` in `src/game/net/relay-transport.ts`), so every build reaches it, previews included.
- **Each build has its own rooms** (`/v1/<build>/room/<id>`): a link opened in another build is another room, as
  with the tabs connector. A relay can serve two versions of the protocol at once by the `v1`.
- **No reconnect yet.** A dropped connection says so in the Friends tab and on the HUD; reloading joins the room again as a new player.
- **Reliable only.** A WebSocket delivers everything in order, so a lost packet holds up what follows it for a round
  trip. Remote players are drawn 120 ms in the past and coast through a short stall; when the socket backs up, the
  connector skips snapshots, as the WebRTC one does.
- **Its address** is `RELAY_URL` in `src/game/net/relay-transport.ts`; `&relay=ws://localhost:8788` uses another,
  such as `pnpm exec wrangler dev -c server/relay/wrangler.jsonc --port 8788` on this computer, which needs no account.
  `.github/workflows/relay.yml` deploys it from `main`; it says which secret and variable it needs.

The project's `.mcp.json` lists Cloudflare's docs MCP server (`https://docs.mcp.cloudflare.com/mcp`), for an agent
looking up Cloudflare's docs. It reaches no account. The server that acts on an account (`https://mcp.cloudflare.com/mcp`)
isn't shared: an agent signed in to it that reads untrusted text, such as a fork's PR, could be talked into changing
or deleting Workers. Whoever needs it adds it to their own config. Deploys go through `relay.yml`.

**What it costs.** Cloudflare bills a room by the messages that come into it (20 count as one request), and by the
time it is open (at 128 MB); passing messages on is free, and their size costs Cloudflare nothing (not so a player
on a data plan, who gets every other player's snapshots: about 15 × 15 a second in a full room). So what keeps the relay
cheap is **one message per player per tick**: everything a player sends (their snapshot, the cars, the world a host
simulates later) goes in it, never one message per thing. Today a player sends 15 snapshots a second while anyone else is in the room
(alone, nothing, so a room left open on the title screen costs no requests), and a word about cars only when one
changes hands: about 15 messages a second, whatever the room's size. At about 20 a second
per player:

| | Free plan | Paid plan ($5 a month) |
|---|---|---|
| Included | 100,000 requests and 13,000 GB-s a day | 1 million requests and 400,000 GB-s a month |
| Lasts for | about 28 player-hours and 28 room-hours a day | about 280 player-hours and 860 room-hours |
| Beyond that | requests fail until midnight UTC | about a cent per hour of a room of 8 |

One room handles about 1,000 incoming messages a second, so 16 to 24 players before the send rates must drop or
players get only what is near them (Scaling). Voice chat doesn't go through the relay: it belongs on WebRTC with a
TURN server.

Cars are the same car in every window:

- **Ids.** The cars parked when the village is built get `p0`, `p1`, … from the order they were made in, which the
  seed makes the same in every window. Any other car (one taken from traffic, one from the `car` command) gets an
  id from the player who first drives it, such as `<player>:0`, and the other windows make it when they first hear
  of it.
- **Driving.** A snapshot names the car its player drives. The other windows move their own car with that id
  (mode `remote`): you crash into it, traffic stops behind it, it is on the minimap, and E doesn't offer it. The
  driver's window decides its damage.
- **Getting in.** A guest gets in at once and asks the host (`enter`). The host keeps the one table of who drives
  which car, and sends it whenever it changes, naming the last request of each guest it has settled. A guest whose
  car the table gives to another is put back on their feet, through the `exit` command, with "Someone else got in
  first."; a guest reads the table that way only once it names their last request. The host refuses a car further
  than 25 m from where it has it, or from where the guest last was.
- **Getting out.** A guest tells the host where they left the car, or that it is gone (sold at Skroten); the host
  takes it only from the player its table says drove it, and passes it on. A player who joins gets the host's
  whole table and every car's place.
- **Back from the background.** A host that dropped a silent guest freed their car; when the guest is back, they
  ask for it again, and lose it if someone got in meanwhile.
- **A limit.** A window makes at most 200 cars for the others' ids, so a peer that sends new ones without end
  can't fill the village.

What it leaves out, on purpose:

- Traffic and the police stay each window's own, so a friend can be chased by police you can't see.
- The loser of a car still gets the star and the "cars stolen" count for it.
- No name tags and no shared time of day.
- Messages are checked for shape, numbers in range (inside the map, real speeds, damage), colours and known car
  types, not for sense: a peer can still say it is anywhere, in any car.
- Remote cars don't knock down your pedestrians, and a teleport (to a safehouse, or the console's) is blended
  across the village between two snapshots.

## Where the code goes, and tests

- `src/game/net/`: the session, encoding, the registry and hooks, as sim code (plain data, no DOM), so the
  architecture checks apply from the first commit. The connectors that touch `WebSocket`, `RTCPeerConnection` or
  `BroadcastChannel` are page modules, listed as AGENTS.md's Tests section says.
- Drawing remote players and cars: `src/game/render/`.
- Gated by `lab.on('multiplayer')`, loaded with `import()`.
- **Unit tests** with the `loopback` connector: two sessions in one process, with lag, loss and reordering.
- **A smoke test** with the `tabs` connector: two pages in one browser see each other move. The test hook gets
  `remotePlayers`, the count of players shown, with `remoteCars` and `carCount`.

## Stages

1. **Two tabs.** The session, the `loopback` and `tabs` connectors, drawing a remote player and car. No
   infrastructure, and no decision about services needed. Behind the lab flag. Built, without a host; rebuilt on
   the host model in #734.
2. **Across the internet.** One real connector: `webrtc` with pasted invites, or the `relay`. Then the other. More
   than two players join the host by one link (#735).
3. **Playing together.** Riding along, finding each other, shared police chases, one simple mode.
4. **A shared world.** `T` becomes a list of players (#723); the host, or a backend with `world`, simulates
   traffic, police and pedestrians for everyone (#737). The host steps them on the game's fixed step, as it steps
   its own; a backend needs them to step outside the page (#49).
5. **Scale.** Interest management, a hub, the backend's capabilities.

## Worth doing now, whichever way this goes

- New code takes the player or target as an argument, instead of reading the one global.
- Keep a player's state (stars, health, treats, cash) apart from the world's.
- Give world generation its own `rnd()` stream, apart from runtime rolls, so "the same world from the seed" stays
  true whatever happens while playing.

## Known rough edges

- With local traffic, a friend swerves around cars you can't see, and can be stopped by one you can't see.
- Crashes look different on each side.
- A guest in a background tab stops stepping: after 3 s the host drops them, says where their car stands, and owns
  it from then on.
- A host in a background tab still answers and relays, from its message handler, but the cars it owns stop moving,
  and a browser may freeze a tab left in the background for minutes, which stops the whole room. After 3 s without
  a word from the host, guests no longer draw them and the Friends tab says a friend left, though the host keeps the
  place. The tab should say "the host is away" instead; it doesn't yet.
- **When the host leaves**, the room ends, as proposed for now: the world is the host's (#741), and each guest goes
  on playing alone in their own copy. Handing the host's role to a guest is an open question.
- No reconnect: a link that fails needs a new swap of codes (webrtc) or a reload (relay), and a player who rejoins
  gets a new id.
- A build mismatch is refused at the hello, with a message saying who must reload.
- A parked car nobody has driven yet shows each player's own `?vehicle=` model (#1400).

## Open questions

- Which real connector first: `webrtc` with pasted invites (no service, more to learn) or the `relay` (one service,
  dependable)? To be decided once the two-tab stage works.
- Which relay service, and who pays and holds the account? PartyKit, which #1 suggests, is now part of Cloudflare
  *(unverified: current state and pricing)*. Netlify functions, also in #1, don't hold WebSocket connections
  *(unverified)*.
- Is a runtime dependency acceptable for a connector (a WebRTC or signalling library), given it loads only on use?
- How many players do we test for first: 4, or 8?
- When the host leaves, does the room end, or does a guest become the host and carry the world on?
- Does a crew share a wanted level?
- What does a player see of others' names, and where do names come from?
