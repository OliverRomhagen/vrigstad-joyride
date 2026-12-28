# Review Report — #2530 Tallåsen football ground

- **Branch:** `issue/2530-tallasen-football-ground` (6 commits: 5f341e14f, 96fc36004, 305697c60, 85b327530, f87371244, 0b114303f)
- **Fixed point:** merge-base of `origin/main` (332b5d3b8) and HEAD = `a6239196c`; diff = `git diff origin/main...HEAD` (21 files, +2211 / −17)
- **Spec sources:** GitHub issue #2530, `IMPLEMENTATION_PLAN.md` (A1–A7), `NOTES_FOR_PR.md`
- **Standards sources:** `AGENTS.md`, `ARCHITECTURE.md` zones, fallow (in `pnpm run check`), smell baseline
- **Reviewer note:** I ran both axes myself in this session, one after the other, and kept them apart. I did not spawn the two parallel sub-agents.

## Gate evidence (I ran these myself in the worktree)

| Command | Result |
|---|---|
| `pnpm run check` | **exit 0.** svelte-check: 0 errors, 0 warnings. fallow: 7 "unused load data keys" in `site/src/routes/(site)/wiki/[...slug]/+page.server.ts`. That file is outside this diff, so the warning was already there. |
| `pnpm test` | **exit 0.** Test Files **400 passed (400)**, Tests **4940 passed, 1 skipped (4941)**. This matches what the developer reported. |
| pickadoll `document` failure | Did not show up. This branch's base has no `tests/unit/game/pickadoll*.test.ts`, so it does not apply here. |
| e2e `?mode=tallasen` | **Not run** (slow, software WebGL). The test is in `tests/e2e/smoke.spec.js`. It loads `/play/?mode=tallasen`, checks the player lands within 2 m of (445.7, 229.8), checks `pitches` equals `{count: 7, tallasen: true}`, and checks there are no console errors. It is shaped like its neighbours. |
| Merge cleanliness | `git merge-tree --write-tree --name-only --no-messages origin/main HEAD` → **exit 1, conflict in `src/game/main.ts` only.** `data/vrigstad.json` merges cleanly: its content on origin/main is identical to the merge-base. |

### Merge conflict detail
There is one hunk, at `src/game/main.ts` around line 574 in the merged tree. #2463 changed the `floorAt = …` line to add `landmarkStepAt`. This branch inserted the Tallåsen block just above the old `floorAt` line. Git can't merge them only because the edits touch neighbouring lines; the two changes do not interfere with each other. **To resolve:** keep the Tallåsen lines (`tallasenLayout`, `TallasenMeshes`, the `addSolid` loop), then keep origin/main's `landmarkStepAt` and `floorAt = … ?? landmarkStepAt(x, z)`. Then run the gate again.

I also checked whether #2463 overlaps this feature. None of its landmark anchors are near Tallåsen. The nearest is the planing works at (635, 187), which is clear of the second pitch at about (610, 339) and well away from buildings 136–138. Because of that, the test that keeps every Tallåsen solid clear of the buildings should still pass after the merge. Re-run it anyway.

### Data diff (`data/vrigstad.json`, linguist-generated)
I loaded the base and HEAD versions of the JSON and compared them as objects. Only the `l` key differs, and only 7 land areas changed. Each one gained `sp`/`sf` and kept every existing field:

- l[1]: tennis/clay
- l[44], l[45], l[51]: soccer/grass
- l[50]: boules/sand
- l[52]: basketball/other
- l[53]: volleyball/sand

Nothing else changed, so the diff touches pitches only. I did not repeat the byte-exact regeneration on Ubuntu; the developer reports `cmp` was identical.

---

## Standards

### MEDIUM
- **[MEDIUM] Tallåsen's props are modelled twice, which costs maintenance and leaves a comment that is now wrong.** `src/game/sim/tallasen.ts:336–393`, `src/game/rapier-lab.ts:42–50, 238–296`, `src/game/main.ts` (the `startRapier` deps).
  - The goals, benches, boards and rail are `addSolid` outlines and also Rapier props, with their own detach/reattach handling, a batched vertex-collapse in `render/tallasen.ts:142–192` and `TALLASEN_IMPACT`.
  - `startRapier()` runs for every player (`main.ts:1516`), and the solid stops the car before the Rapier body moves much. So the knock-over path, roughly 150 lines across 3 files, mostly never shows.
  - If something does push a prop (a light rail panel, or a car still sliding), its `addSolid` outline stays behind as an invisible wall where the prop used to stand.
  - The header comment `sim/tallasen.ts:6–8` says "In the Rapier lab they are knockable props **instead**". That is no longer true: they are both, and Rapier is not gated behind a lab.
  - Possible **Speculative Generality** (a judgement call). It doesn't block, because both precedents exist in the repo, but one model should be picked after the playtest: either drop GOAL / TEAM_BENCH / SPECTATOR_BENCH / RAIL_PANEL from `tallasenSolids`, or drop the Rapier registration. Either way, fix the comment.
- **[MEDIUM] Merge conflict with origin/main in `src/game/main.ts`.** This comes from the branch's older base, not from a mistake by the developer. The orchestrator must resolve it (see above) and re-run the gate before opening the PR.

### LOW
- **[LOW] `main.ts` changes are spread out.** They touch about 7 places: imports, the pitches construction, the Tallåsen block, the `go tallasen` spot, `gatewaySites`, the `startRapier` deps and the test hook. That is not "one small section", but each change is a one-line entry in a list that already exists, which matches how the range, Hagabanan and the RC stand are wired. Acceptable.
- **[LOW] The `board()` export from `render/skroten.ts:1482` is clean and justified.** Its first outside caller, `render/tallasen.ts`, uses it 5 times. However, its documented look is "a rusty board with white lettering", which may read oddly on a club sign or scoreboard. This is cosmetic; check it in the playtest.
- **[LOW] The doors on 137/138 are plain `boxGeo` parts rather than going through `outbuilding-doors.ts`.** This differs from plan Task 5. The reason given in NOTES_FOR_PR holds: `outbuilding-doors.ts` places doors from road-facing data, while these doors face the pitch. Acceptable as is.
- **[LOW] `tools/process.py` maps a multi-valued `sport=soccer;football` to OTHER.** The real data has no such value; this is only an edge case.
- Positives:
  - **Zones are respected.** `src/world/pitches.ts` and `src/game/sim/tallasen.ts` are pure (no three.js, no DOM); three.js appears only in `render/*`.
  - **Existing code is reused rather than duplicated:** `boxGeo`/`paintMat`/`mergeGeometries`, the chain-link texture (`chainTexture`, `CHAIN_ALPHA_TEST`, `CHAIN_REPEAT_M`, newly exported from `plot-boundaries.ts` and still used by the fence), `addSolid`, the range's pattern, `polygonArea`/`vertexCentre`, `forEachBuilding`.
  - **Output is deterministic.** Nothing is random; the same outline always gives the same layout (unit-tested). `hashInts` isn't needed.
  - **Fallow reports nothing new.**

## Spec

- **A1 — met.** `pitches()` handles only `sport === SOCCER`, which covers soccer and football. On the real data that is exactly l[44], l[45] and l[51] (unit test "sees the real map's seven pitches"). Basketball (l[52]) and volleyball (l[53]) get no markings.
  - Geometry uses the oriented rectangle: the longest edge is the long axis, and the code turns onto the long side if needed.
  - Lines sit 1 m inside the outline and are scaled down only (`s ≤ 1`).
  - Goals sit at `±halfL` on the long axis, so on the short edges, facing in.
  - Tests check that the lines are inside the outline for both the full-size and the small pitch.
  - **[LOW]** The goal frame stands on the goal line, but its net is 1.8 m deep and runs outward, so its back sticks out about 0.8 m past the mapped outline. That still reasonably counts as fitting the outline.
- **A2 — met.** Building 136 gets a veranda (deck, green roof, posts), a yellow kiosk hatch with a counter, a door and a "VRIGSTAD IF" board on the wall that faces the pitch. Building 137 gets three green doors and "OMKLÄDNING"; 138 gets a ribbed roller door and "FÖRRÅD".
  - All three are checked against their middle (within 3 m) and area (within 25 %), and are skipped with a warning if either doesn't match (tested). Which building is which is a playtest assumption, recorded in NOTES.
- **A3 — met.** The rail has five runs with a 4 m gap level with the clubhouse, 2 team dugouts, 4 spectator benches, a scoreboard behind the far end and a "TALLÅSEN" sign beside the gap (tested: all outside the touchlines, ring with gap, clear of buildings and other pitches).
- **A4 — met.** The game's ground texture paints clay (`#b56a4e`) and sand (`#d8c68f`) over the pitch land. The tennis court gets lines, a net and a chain-link fence; boules gets a timber border. The map paints both in light and dark palettes.
- **A5 — met.** The game draws everything through `PitchesMeshes`. The map (`src/map/main.ts`) paints the court surfaces and every football and tennis line from the same `pitches(D)`.
- **A6 — met (decision called).** You can drive on the pitch grass, because pitch land doesn't block. The goals, benches, boards and rail are `addSolid`: a car crashes and stops, exactly like the shooting range's bench. That was the precedent the plan named ("the way similar props do"). The Rapier registration adds little. Its cost is recorded under Standards as a MEDIUM, and it doesn't stop A6 from being met.
- **A7 — met.** The `tallasen` built-in macro (`showcase: true`), `GatewayId.TALLASEN` with in/out/ended lines, `tallasenSite` at the gap facing in, `go tallasen` in `main.ts`, the macros unit test, and the e2e smoke test.
- **Scope creep:** none of note. The tennis net and fence and the boules border are in the issue's proposal. Floodlights and a stand were correctly left out ("to check first").
- **Missing:** no PR screenshots. The plan's git-tag checkpoints were replaced by commit messages. Both are process gaps, not spec gaps.

## Ponytail

The change is about the right size for what it delivers. The one piece of extra code is the Rapier knock-over path, which mostly never shows in play (the Standards MEDIUM above). Removing either it or the solids for the knockable kinds would cut about 100–150 lines.

---

**Summary:** Standards has 2 MEDIUM and 4 LOW findings; the worst is the double-modelled props and the stale comment, along with the `main.ts` merge conflict. Spec has 0 blocking findings and 1 LOW; the worst is the goal nets sticking out 0.8 m past the outline. There are no CRITICAL or HIGH findings.

**Before the PR:** resolve the `src/game/main.ts` conflict with origin/main and re-run `pnpm run check` and `pnpm test`.

VERDICT: PASS
