# Backlog review, 2026-12-02

Snapshot against `main` at d3338e7a. 441 open issues (98 closed), 54 open PRs (27 drafts), 218 merged PRs. The project is three weeks old (first issues 2026-11-12).

## Where we are

The foundation is mostly in: Vite + TS modules (#177), fixed-step sim (#831), Rapier for every player, the console, lab flags, the economy, day/night, lights, trees. What is not keeping up is **landing work**: 54 open PRs, only two approved (both inside a stack), many with changes requested. The backlog itself is big but mostly sound (~70% OK); about 19 tickets can close outright.

## Focus first

1. **Land and review the open PRs** before starting new ones: plots stack #607→#608→#634, the world PRs with changes requested (#662, #691, #822, #824, #825), and reviewers for Oliver's Hagabanan drafts #765–#774.
2. **Smoke tests take 13–19 min in CI** against the 4-min target in #241: rescope it, give it #404/#481/#539 as sub-issues, rescope #275 (half done by #831).
3. **Deploy gate #173**: Pages deploys every push without waiting for the smoke tests. Cheap, and #89 waits on it.
4. **Decide the driving model, #789**: Rapier car (#787/#788) vs drive-v5 (#696, stalled since 11-29). Six vehicle issues wait on it; #55 (ECS) is due as the motocross bike #869 arrives.
5. **Gameplay spine: inventory #713** (blocks six issues), then the talking chain #213 → #718 → #719 → #720, and a data ticket for what a quest is before #4.
6. **Multiplayer decision #732** is made in a comment but not in the docs; #733 moves the design doc to main.

## Close as stale

#76, #78, #296, #387, #99, #250, #40, #473, #304, #399 (check a screenshot), #269, #270, #388, #178, #525, #64, #118, #119, #125. Close #622, #623, #626 after writing their decisions into #117, then #620.

## Duplicates / merge

#150 ↔ #600 (colour management), #81 ↔ #656, #757 ↔ #542, #574 ↔ #712; link #438 with #718/#719, #367 with #12, #544 with #277.

---

# Backlog review: scope:architecture (87) + no scope (36)

Checked against `origin/main` at d3338e7a, 2026-12-02. 123 issues: ~76 OK, 9 STALE, 21 NEEDS-UPDATE, 8 NEEDS-REFINEMENT, plus 9 needing only a scope label (wiki, rendering, tooling).

## Top 5 now

1. **#241 smoke tests under 4 min.** E2E on main takes 13–19 min of wall time today (runs 46852342259, 46852157994), against a target of 4 and about 10 when the issue was filed. `tests/e2e/smoke.spec.js` grew from 760 to 1319 lines. Every PR from all five contributors waits on this. #404 (one spec per area) and #481 (the flaky kiosk test) sit under it.
2. **#173 deploy only what passed the smoke tests.** `pages.yml` still deploys every push to main with no `needs`/`workflow_run` gate. With ~54 open PRs and agents merging, this is the cheapest guard on the live site, and #89 (live = release) depends on it.
3. **#49 sim/render split.** It is moving: #831 fixed 60 Hz steps, #840/#841 cats; #858/#860 are open. #361, #380, #723, #794 and multiplayer (#732) all build on it, so keep it first among the code work.
4. **#55 ECS decision.** Its own title says "before bikes and horses share behaviour with cars", and PR #869 (motocross bike) is open now. Decide now, even if the answer is "no ECS, keep narrow structural types", or the bike sets the pattern by default.
5. **#732 multiplayer wire decision.** The decision is recorded in a comment ("a room has a host"), but ARCHITECTURE.md and docs/console.md on main still say "commands only". Agents read main. What's left is a docs PR, then close.

Also time-sensitive: **#525** (`pull_request_target` restriction from 2 Dec, today). Oliver set the policy and triage labelled today's PRs (#874), so it can be closed.

## Non-OK issues

### STALE (close)
- #269 "Wrapping an angle returns at once, even for Infinity" — STALE — done: `src/world/math.ts:3` already uses the remainder form — close, citing the line.
- #270 "Police, cats and pedestrians import wrap instead of taking it as a dep" — STALE — `cats.ts:7` imports wrap, and no `*Deps` in src/game has a `wrap` field — close.
- #388 "Game and map code imports shared modules through # aliases" — STALE — done by #861; the bulk rewrite is #862 — close as done by #861.
- #178 "AGENTS.md and ARCHITECTURE.md describe the build and deploy as they are on main" — STALE — the lines it lists ("Until #44 splits…") are gone, and AGENTS.md has been rewritten since — close.
- #525 "PR triage and the Claude review keep running after GitHub restricts pull_request_target" — STALE — Oliver's comment: policy active for both workflows; triage ran on #874 today — close (assignee Oliver).
- #64 "Version releases: tags and GitHub Releases with changelog" — STALE — `release.yml` exists, releases v0.1.0-alpha.3…alpha.7 are published; "which version is live" is #89 — close into #89.
- #118 "Map viewer built with Threlte, as a trial" — STALE (obsolete) — no activity since 11-13; the render direction since is imperative three.js plus the WebGPU spike (#57, #763), and #58 decided to stay on three — close as not planned, or status:future.
- #119 "Decide whether the game loop can run on Threlte, from a benchmark" — STALE (obsolete) — as #118 — close with #118.
- #125 "The game runs on Threlte, if the benchmark in #119 passes" — STALE (obsolete) — blocked on #119 — close with #118.

### NEEDS-UPDATE
- #61 "Architecture and tooling foundation (tracking)" — NEEDS-UPDATE — status line is from 11-19; 12 of 30 children are closed; the open ones are mostly seed ideas (Threlte, HTML-in-canvas, ECS), not the current foundation — refresh the status, drop obsolete children, add #173, #241, #335, #367, #732.
- #49 "Separate simulation from rendering, with a fixed-timestep loop" — NEEDS-UPDATE — the fixed step is done (#831), cats are drawn from render (#840/#841), and its only sub-issue is #361 — add a checklist of what's left (player on foot after #858/#860, cars, police) to the body.
- #241 "Smoke tests take under 4 minutes in CI" — NEEDS-UPDATE — numbers are from 19 Nov; now 13–19 min on main — refresh the numbers, link #404, #481 and #539 as sub-issues.
- #275 "Smoke tests step the game several times per frame and screenshot only on failure" — NEEDS-UPDATE — #831 replaced the `dt` clamp it quotes with fixed steps (max 4 a frame); half of the proposal is done — rescope to what's left (screenshot only on failure, state polls).
- #404 "E2E tests live in one spec file per area" — NEEDS-UPDATE — smoke.spec.js is now 1319 lines (760 when filed); fleet, grain and wiki already have their own specs — update the numbers; make it a sub-issue of #241.
- #823 "The map page handles WebGL context loss too" — NEEDS-UPDATE — says the game already handles it "(#69)", but main has no `webglcontextlost`; #824 is still open — mark blocked by #69.
- #217 "Gameplay numbers live in one typed registry" — NEEDS-UPDATE — first slice merged (#371, #381); only #380 is a sub-issue — add #540 (toon) and #827 (grain) as sub-issues.
- #402 "Graphics settings live in one typed object" — NEEDS-UPDATE — `src/game/settings.svelte.ts` (#599) and URL/console (#828) merged — re-verify the table; close or narrow to quality tiers (#72).
- #239 "Frames stay smooth: fewer shadow draw calls, adaptive resolution…" — NEEDS-UPDATE — Torget numbers predate #425 and #666; three goals in one — refresh the numbers, or split into shadow/DPR/model preload under #72.
- #59 "Asset pipeline: glTF models, compression and loading" — NEEDS-UPDATE — status:future, but 7 GLBs already load through GLTFLoader (`render/vehicle-visuals.ts`) — rewrite to what's missing (compression, budgets, licences) and drop status:future.
- #51 "Svelte 5 for the HUD, menus and map UI" — NEEDS-UPDATE — Svelte is in use (`ui/SettingsPanel.svelte`, #681 weapon wheel) — turn into a checklist of what's still imperative.
- #73 "Separate random-number streams for world generation and runtime" — NEEDS-UPDATE — `makeRnd` exists (`src/world/random.ts`), and cats, crashes and grain have their own streams; the world/runtime split itself isn't done — update the body.
- #89 "The live site serves the latest release, and main deploys to /next/" — NEEDS-UPDATE — the GITHUB_TOKEN caveat (a release made by a workflow won't trigger `release: published`) is only in a comment, and `release.yml` now makes releases — fold that in; mark blocked by #173.
- #175 "The marketing page is the site's front page and the game moves to /play.html" — NEEDS-UPDATE — decided `/play` not `/play.html` (Oliver, 11-30), and PR #786 is open — retitle.
- #601 "The game, wiki and marketing site share one npm workspace" — NEEDS-UPDATE — asked to land first, but #786 and #783 are already open without it — decide before or after them, and say so.
- #732 "Decide what multiplayer sends between players" — NEEDS-UPDATE — decided in a comment ("a room has a host"); the docs on main still say commands only — the docs PR is what's left.
- #716 "Claude can put screenshots in a PR without a person uploading them" — NEEDS-UPDATE — pr-assets is in use and documented (#797) — retitle to the remaining cleanup of old folders, or close and file that.
- #314 "The code reads clearly (tracking)" — NEEDS-UPDATE — 2 of its 15 open sub-issues (#269, #270) are done — close those.
- #622 "Do the spec's track rules match Hagabanan's drone photo and club map?" — NEEDS-UPDATE — answered in practice by draft PRs #765/#767 (racing line, berms) — record the decision in #117, close.
- #623 "Should airtime stay limited to Hagabanan's lips?" — NEEDS-UPDATE — #773/#774 build lips-only airtime — record in #117, close.
- #626 "How does driving on Hagabanan's dirt fit today's drive() tunables?" — NEEDS-UPDATE — #769 builds dirt grip — record in #117, close; then #620 (map) can close.

### NEEDS-REFINEMENT
- #55 "Decide on an ECS before bikes and horses share behaviour with cars" — NEEDS-REFINEMENT — its trigger has arrived (motocross bike #869), and it has no owner or deadline — decide now, or close as decided against.
- #149 "The repo gets an open licence" — NEEDS-REFINEMENT — prio:high, but Mikael argued on 11-30 for holding off; waiting on a decision with Oliver — decide, or drop to prio:low with "decided to wait" in the body.
- #63 "State machines for player, wanted level, police AI and app flow" — NEEDS-REFINEMENT — too big, and overlaps #49, #55 and the commands (#366) — split per machine or fold into #49.
- #26 "Enable modding" — NEEDS-REFINEMENT — one line, no done-when — status:future, or close.
- #367 "Game events go through one bus" — NEEDS-REFINEMENT — AGENTS.md already names "the event bus's types from #367" as if it exists; overlaps #12 "Audio events" — link #12 as blocked by it; decide who builds the first event (it's a first-of-a-kind).
- #438 "What people in the game say lives in data files" — NEEDS-REFINEMENT — overlaps #719 "Named characters have a conversation with choices, written as data" and #718 (prio:high npc) — pick one data format; make #438 the foundation that #718/#719 are blocked by.
- #600 "Colour management is on" — NEEDS-REFINEMENT — duplicate pair with #150 "Both pages use three's colour management…" (flagged 11-28, not acted on) — merge into one.
- #544 "A sandbox mode lets players tune the game's numbers" — NEEDS-REFINEMENT — overlaps #277 (flagged 11-28) — merge or make one the parent.
- #416 "Players can buy us more tokens…" — NEEDS-REFINEMENT — waits on "whose account" — add status:future until decided.

### Missing a scope (one clearly fits)
- scope:wiki: #444, #488, #491, #492, #493, #494, #495 (and the status:future ones #489, #490, #497).
- scope:architecture (tests/tooling): #481, #605, #645, #553, #555.
- Rendering styles (#502, #503, #504, #540, #595, #692, #750, #827) have no scope that fits; consider a `scope:render` if they keep coming, else leave them unscoped.

### Outside this slice (noted in passing)
- #387 "The game shows which build it is" (hud) is partly done: the console's `fps` and the test hook show the build commit (AGENTS.md). Check what's left.

---

# Backlog review: scope:world (74) + scope:vehicles (55)

Checked against origin/main (d3338e7a), merged PRs and open PRs, 2026-12-02.

**Counts (129):** OK ≈ 92 · STALE 6 · NEEDS-UPDATE 17 · NEEDS-REFINEMENT 14 (some overlap with update).

**What matters most now in this slice**
1. **Land the open world PRs before filing more:** plots stack #607→#608→#634 (#401, budget #853, shed rule #852), shadows #697 (#695, conflicting), lamps at dusk #689 (#144), Backgränd #822 (#135), idle cars #825 (#70), props #674/#691 (#432). Most have CHANGES_REQUESTED; they are the slice's work in progress.
2. **Decide the driving model (#789 "Every car drives on Rapier").** Rapier now runs for every player (#809), the Rapier car is a draft (#787/#788), drive-v5 (#696) is a conflicting draft idle since 29 Nov, and #87, #40, #258, #462, #463, #477, #775 all assume one model or the other. One decision unblocks or retires half the vehicle backlog.
3. **Determinism for saves/multiplayer (#793):** a new build reshuffles parked cars; becomes a blocker the moment #77 saves or #741 rooms land.
4. **Frame-time budget cluster:** #853 plots 65→40 ms, #396 water 286→40 ms, #403 open views on phones, #699 furniture, #725 trees, #761 ink, #557 Skroten shadows. No parent ties them together (none is under #72 per these issues); worth one tracker, since phones are the weak point.
5. **Hagabanan (#117):** Oliver's 8-PR draft stack #765→#767→#768→#769→#770→#771→#773→#774 is active (rebased today, mergeable, no reviews yet). It's the biggest unreviewed chunk in the slice; it needs reviewers, not more tickets.

Draft PRs status: Hagabanan stack, #776/#777 (top-speed feel, #775), #787/#788 (Rapier drive, #277), #869 (motocross, #299) all rebased 2 Dec, not stalled. **Stalled:** #696 drive-v5 (last commit 29 Nov, conflicting, references no issue) and #781 builder (#779, conflicting).

## Non-OK issues

### STALE (done or overtaken)
- #99 "Day and night cycle" — STALE — done by #204 (day 05–19, night skip), #586, #576 (console clock), `src/game/day-cycle.ts` — close; seasons live in #114.
- #250 "Town trees and riverside greenery make central Vrigstad feel lush" — STALE — merged in #675; follow-up perf is #725 — close.
- #40 "Collision engine for car crashes" — STALE — car damage #200, Rapier for everyone #543/#809, rest is #789 — close in favour of #789 (and #111 for water).
- #473 "Drive from the driver's seat… (lab)" — STALE — `?lab=cockpit` merged in #474 and is in `LAB_EXPERIMENTS` — close, or retitle as the graduation decision.
- #399 "Asphalt roads look the same and meet without a seam at junctions" — STALE (verify) — #588 colours roads by surface, #589 fades at surface changes — check the junction screenshot, then close.
- #304 "Cars show working headlights, brake lights and reversing lights" — STALE (mostly) — #587, #590, #591 merged — close, or file what's left (wrecked car hazards?) separately.

### NEEDS-UPDATE
- #144 "Street lamps, benches and bins…" — NEEDS-UPDATE — shipped in #303; only §9 (lit at dusk) left, in open #689 — close when #689 merges, say so in a comment.
- #432 "Street furniture flies off when you drive into them" — NEEDS-UPDATE — knock-over shipped with Rapier (#543, #808, `render/physics-props.ts`); #674 (stay down) and #691 (car slowed) finish it — link those PRs; close after them. Body still says "doesn't need Rapier".
- #305 "Villa streets and the countryside get bins, mailboxes, posts and walls" — NEEDS-UPDATE — bins/mailboxes #306, posts #592, bales #596 done; utility poles and field walls/gärdsgårdar left — tick a checklist, or split the rest and close.
- #19 "More world assets" — NEEDS-UPDATE — parent of #144, #145, #305, #401, #250, #432, most done or in PR — refresh the list; close once its subs close.
- #407 "The car models read true to their real cars" — NEEDS-UPDATE — Volvo 240 #429, XC70 #471, Saab 900 #443 merged — tick the per-model checklist.
- #150 "Both pages use three's colour management and physical light units" — NEEDS-UPDATE (duplicate) — same goal as open #600 "Colour management is on…", both under #652 — merge into one, close the other.
- #594 "Toon board seams draw in the walls' own shader" — NEEDS-UPDATE — says `?lab=toon`; cel-shading graduated to a setting (`?cel-shaded=`, #599) — fix the body.
- #758 "The garage fits a long car on a phone held upright" — NEEDS-UPDATE — says `?lab=garage`; garage left the lab in #778 — recheck at 390 px and fix the body.
- #754 "The time of day keeps real time when the frame rate drops below 20 fps" — NEEDS-UPDATE — the 0.05 s cap is gone; loop now uses `sim/fixed-step.ts` (max 4 steps → slow below 15 fps) — restate against the fixed step.
- #3 "Garages let you tune and restyle your car" — NEEDS-UPDATE — is a sub-issue of #683 yet parents 16 issues (#454–#466, #549, #433, #758); Skroten's garage already ships tune/paint/decals (#441, #442, #778) — make #3 the restyle tracker under #683, or fold it into #683.
- #683 "Skroten… (tracking)" — NEEDS-UPDATE — #850 (stop selling cars as new) reverses #390; #421 (move the yard) is a decision, not work — flag both as decisions in the body.
- #70 "Abandoned and stolen cars are never removed" — NEEDS-UPDATE — open PR #825 (changes requested) — fine, just link; no action beyond reviewing #825.
- #135 "Backgränd 6 is a safehouse" — NEEDS-UPDATE — open PR #822 (changes requested) — link; remove `good first issue`, it's being done.
- #344 "Parked cars stand in parking lots…, never in the road" — NEEDS-UPDATE — assigned to Martina since 21 Nov, no PR; `parkOne` (`src/game/cars.ts:341`) now refuses curbs/pavement (`canPark`) but still ignores street-parking data (`pk` in `src/world/data.ts:37`) — ask whether she's on it, update the body.
- #557 "Skroten's wrecks and cars for sale cast shadows only from their bodies" — NEEDS-UPDATE — assigned to Martina, remeasured 29 Nov, no PR — confirm owner.
- #29 "World events" — NEEDS-UPDATE — now only a parent (#127, #128, #129, #114, #115, #193); body is still the original idea list — turn into a short tracker body.
- #87 "Drivetrain feel: front, rear and four-wheel drive, with drifting" — NEEDS-UPDATE — drift + handbrake shipped (#174); drivetrain is in draft #696 and #789's Rapier plan; body describes `src/game.html` — rewrite after the #789 decision.

### NEEDS-REFINEMENT
- #789 "Every car drives on Rapier, and drive() goes" — NEEDS-REFINEMENT — the decision under #87, #258, #462, #463, #477, #775 and draft #696; competing with drive-v5 — decide Rapier vs drive-v5 first, then close #696 or re-scope it; mark the dependants blocked by it.
- #258 "Each car has its own engine and drivetrain, with rare sleeper swaps" — NEEDS-REFINEMENT — depends on which driving model wins (#789 / #696) — add blocked-by.
- #462 / #463 "Turbo, gearbox… upgrades" / "tune springs… on the rolling road" — NEEDS-REFINEMENT — need the driving model, plus the open "Skroten vs Maxxtuning" question on #3 — decide where tuning lives.
- #421 "Skroten stands on the industrial plot by the treatment plant" — NEEDS-REFINEMENT — a decision: yard, wiki garage and the range (#546) are all built around Stockarydsvägen now — decide yes/no; cost grows each week.
- #850 "Plåt-Pelle sells parts and materials instead of cars as new" — NEEDS-REFINEMENT — undoes #390's car lot; needs an economy call (#76) — decide with Martina/economy.
- #14 "Moheda", #10 "Add Sävsjö as an expansion; hidden behind paywall", #95 "Drive to Huskvarna…", #6 "High Chaparall area/zone" — NEEDS-REFINEMENT — all need world streaming (#60) and are one-liners or idea dumps — mark `status:future`, link blocked-by #60.
- #32 "Nydala kloster as a landmark" — NEEDS-REFINEMENT — Nydala lies well outside the 2.6 × 2.2 km world (unverified distance, roughly 10 km) — same as the expansions: `status:future` or a far-off landmark only.
- #5 "Flying vehicles…" — NEEDS-REFINEMENT — idea plus rendering notes, no done-when — `status:future`.
- #98 "Hide in a koja in the forest" — NEEDS-REFINEMENT — one line, no done-when (sub of #85) — add done-when or fold into #85.
- #696 (PR, no issue) "add tyre and drivetrain driving model (lab: drive-v5)" — stalled draft since 29 Nov, conflicting, overlaps #787 — ask Axel: close or tie to #789.

### Likely duplicates / overlaps
- #150 ≈ #600 (colour management) — merge.
- #36 (steal bikes from NPCs) ↔ #299 (ride mopeds/motocross, draft #869) — not dupes, but #36 should be blocked by #299.
- #706 (race a driver) ↔ #745 (multiplayer race) ↔ #117 (lap timer) — share route/checkpoint code; #745 should build on #706.
- #193 (Fössta tossdan) ↔ #114 (seasons and holidays) — #193 belongs under #114, not directly under #29.

---

# Backlog review: gameplay scopes (player, hud, npc, multiplayer, minigames, police, audio, wiki)

189 open issues reviewed against main d3338e7a (2026-12-02). 4 stale (done or superseded), 13 need refinement, 18 need updating; the rest are OK. Most issues were filed 11-12 → 11-30 and are well-formed: outcome titles, "What the player gets", "Done when". The weak ones are the day-one seed issues (#4, #9, #18, #93, #97), which have barely been touched since.

## What matters most in this slice

1. **#713 inventory.** It's the keystone. #339 (shovel), #328 (camera), #506/#700/#714 (weapons out of the lab) and #717 (kiosk's first puffra) are all blocked by it. It's refined and ready, and it's a first-of-a-kind, so the shape gets settled once.
2. **The talk chain: #213 bubble → #718 small talk → #719 conversations → #720 errand.** The blocked-by links are in place and #37 lists the order. #213 has no PR, and it gates everything the prio:high NPC work wants. #719 sets the conversation-data shape.
3. **Quests (#4) need a foundation ticket before #720/#717/#79/#705 can land.** #4 still has its day-one body, and #720 is blocked by #4 while #4 has no data shape of its own. Split out "quest data and the HUD line" as the first-of-a-kind, and leave #4 as the tracker.
4. **Multiplayer decision #732.** It's open since 11-30 and asked on #1. It blocks #734, which blocks the #411 prototype merge, which is where #866 (security) lives. #733 (doc to main) is unblocked and cheap.
5. **Quick correctness bugs, cheap and player-facing:** #285 (camera faces the house after Däckad; `knockedOut` in `src/game/actions.ts` still doesn't set `camYaw`), #726 (`respawn()` still doesn't clear `player.emote`), #604 (pause still lets real-clock timers run; PR #874 fixes only the trisslott half), #530 (police vanish in view).

On the prio:high set: #4, #9, #37, #718 and #719 overlap by design and are layered correctly through #37. #9 and #4 are the vague ones. #76 is effectively done. #866 is prio:high on code that exists only on a draft branch.

## Non-OK issues

### Stale
- #76 "Money and economy v1" — STALE — `src/game/economy.ts` on main has the wallet, fines on Gripen!, trisslott payouts and Skroten buying and selling cars (PRs #220, #346, #390, #424, #441, #442, all "Part of"). The done-when (one way to earn, two to spend) looks met, and Martina already moved Skroten to #683 — check the HUD shows kr, then close; move #77 out from under it.
- #78 "Pause menu and settings" — STALE as written — the pause menu (#521) and settings (#599, #828) are on main, and what's left is its sub-issues #604, #642, #643 and #402 — close it, or retitle as the tracker for those and drop the old proposal text.
- #296 "Emotes: dance, blow a kiss, the finger, twerk" — STALE — shipped in #560 (`src/game/emotes.ts`). Its review follow-ups are filed as #726–#729 — close it, with the follow-ups under #654.
- #387 "The game shows which build it is" — STALE/narrow — `__BUILD__` (`src/build.d.ts`) is shown in the dev overlay's `fps` and in the test hook's `build`. Only a player-visible version without `?dev` is missing — close, or narrow to "players see the version in the pause menu".

### Needs refinement
- #4 "Quests" — NEEDS-REFINEMENT — day-one body, while #720/#717/#79/#705 now depend on it, and nobody has decided the quest data shape (trigger, goals, reward, HUD line, save) — split out the foundation as a first-of-a-kind ticket and keep #4 as the tracker. Also put #720 under #4, or decide which parent owns it.
- #9 "Add important persons for vrigstad" — NEEDS-REFINEMENT — the done-when ("three characters on the NPC system #8") is overtaken: Plåt-Pelle is on main (`src/game/skroten.ts`), and the cast is spread over #146, #337, #448, #449, #331, #705 and #717 — make it the cast list and tracker (name, place, ticket), and drop prio:high to mid; a list isn't urgent work.
- #18 "Character builder" — NEEDS-REFINEMENT — one line, no done-when — add scope (what's adjustable) or set status:future.
- #93 "Possibility to become Jesus" — NEEDS-REFINEMENT — a list of suggestions, no done-when, a tone risk — status:future, or shape it with the game-designer.
- #97 "Steal and ride horses" — NEEDS-REFINEMENT — one line — add a done-when or set status:future; it relates to #146 (Hästgubben's horses).
- #13 "Radio stations" — NEEDS-REFINEMENT — no done-when; music licensing has the same open question as #41 — needs the station list and the licensing decision; should be blocked by #580.
- #41 "Song to play near Tallåsen" — NEEDS-REFINEMENT — waits on a licensing decision (the track isn't cleared), no done-when — make the decision or set status:future.
- #31 "Fishing minigame", #33 "Moose encounters" — NEEDS-REFINEMENT — no done-when (seed issues) — add one each.
- #7 "Global text chat", #84 "Proximity voice chat" — NEEDS-REFINEMENT — no done-when, and both now depend on #740/#741's room model — add one, or set status:future until #734 lands.
- #81 "Mobile UX pass" — NEEDS-REFINEMENT/duplicate — an open-ended pass that #656 (phone tracking) now holds as a child; the two say the same thing — close it into #656, or turn it into one concrete test-on-device checklist.
- #259 "Automatic chase camera with free look" — NEEDS-REFINEMENT — 24k characters, status:future, waiting on design approval since 11-19 — get a yes or no from the team; close if no.

### Needs update
- #218 "In-game console opens with §" — NEEDS-UPDATE — the console is built (#262, #354, #372, #382, #392), and the issue now acts as a tracker with 25 sub-issues, 9 of them closed — retitle it as the console tracker and drop the original proposal text.
- #75 "Keep map attribution visible in game, and self-host fonts" — NEEDS-UPDATE — fonts are self-hosted since #389. Only the attribution half remains (index.html:326 is on the intro card; PR #782 touches the attribution lines) — retitle to the attribution half.
- #86 "More minigames: arcade and bowling" — NEEDS-UPDATE — split into #133/#134, it also parents #31 fishing, while #545 (range), #790 (disc golf) and #129 (bingolotto) sit elsewhere — retitle as the minigames tracker, or close it.
- #12 "Audio events" — NEEDS-UPDATE — the tracker should name #580 (sounds as data) as the first step, and #130/#131/#132/#512/#13 should be blocked by #580 — add the links.
- #82 "Accessibility basics" — NEEDS-UPDATE — an umbrella whose items now have their own tickets (#343, #643, #516, #752, #132 subtitles) and only two sub-issues — make it the accessibility tracker and attach them.
- #866 "Stop a peer from changing other players' parked cars and clock" — NEEDS-UPDATE — prio:high on code that exists only on draft PR #411, with no parent — put it under #1 or #734, make it block #734's merge, and drop to mid until the prototype heads for main.
- #142 "Local Småland sayings" — NEEDS-UPDATE — the body points to branch `feat/smor-i-smaland`, which isn't on origin; it also sits under #37 (dialogue mechanic) though it's only lines — fix the pointer, and move it under #9 or #655.
- #358 "Console has tabs, a Log tab, room for panels" — NEEDS-UPDATE — overtaken by the panel plan in #820 (`docs/plans/panels.md`), which #386 already follows — rewrite it as a step of #820's plan.
- #138 "Idea? entry in the game menu" — NEEDS-UPDATE — says it waits for #51 and #78, which are now on main (Svelte, pause menu); it overlaps #708 (bug or idea from the console) — mark it unblocked, and link or merge it with #708.
- #757 "Start screen shows loading: an EPA knocks over lamp posts" — NEEDS-UPDATE — the visual of #542's first bullet (Start shows progress) — make it a sub-issue of #542, or blocked by it.
- #574 / #712 (wiki header on a phone) — NEEDS-UPDATE — the same header from two sides (without scripts, and the Menu button's place); fixing #712 changes #574's premise — link them, and do them in one PR.
- #604 "Pausing stops every game timer and the redraw" — NEEDS-UPDATE — PR #874 fixes the trisslott temper — note the remaining timers on the issue and keep it open.
- #677 "Players see their fps and pick a frame-rate cap" — NEEDS-UPDATE — PR #873 (?debug=fps, ?dpr=, lab) is the dev half — link it, and say what's left for players.
- #707 "M opens a map of Vrigstad" — NEEDS-UPDATE — Oliver's draft PR #766 implements it, and #551 (the map opens where you stand) overlaps — link both.
- #688 "Skroten has opening hours" — NEEDS-UPDATE — Martina's PRs #834 and #836 do it — link them (closing keyword).
- #199 "Range of skin tones" — NEEDS-UPDATE — the body points to `personParts` in `src/game/main.ts`; it's now `SKIN` in `src/game/render/models.ts:328`. Community draft PR #348 does it — update the pointer and link the PR.
- #291 "Pedestrians you drive into chase and shove you" — NEEDS-UPDATE — draft PR #278 implements it, and the PR carries prio:mid, which belongs on the issue — link them.

Dependencies checked and fine: #339, #328, #506, #700, #714 and #717 are blocked by #713; #718 by #213; #719 by #718; #720 by #719 and #4; #734 by #732.

---

