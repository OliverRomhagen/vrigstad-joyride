# Notes for the #2530 PR (Tallåsen football ground)

Preview params: `?mode=tallasen` (also try `?mode=tallasen` then drive into the rail/goals/benches).

## Assumptions to confirm in a playtest

- **A-clubhouse:** building 136 `(436,229)` is the clubhouse (veranda, kiosk hatch, "VRIGSTAD IF" board); 137 `(438,215)`
  is the changing rooms (three green doors, "OMKLÄDNING"); 138 `(422,230)` is the store (roller door, "FÖRRÅD").
  Swap the indices in `BUILDINGS` in `src/game/sim/tallasen.ts` if wrong. The guard skips (with a console warning)
  any building whose middle moved > 3 m or whose area changed > 25 %.
- **A-orientation / main side:** goals sit on the short edges of each football pitch's oriented rectangle. The main
  side (entrance gap, team benches, spectator benches, sign) is the touchline nearest the clubhouse; the entrance gap is
  level with the clubhouse's middle, so it opens towards its veranda. The scoreboard stands behind the far (north) end,
  off towards the east touchline. Confirm this reads right.
- **A-sports mapping:** only `sport=soccer|football` pitches get lines and goals. On the real data that is exactly
  three (land indices 44 main, 45 second, 51 small); the pitches outside Tallåsen are basketball/volleyball and get
  none. Beach volleyball (`surface=sand`) is painted sand like boules.
- **A-naming:** the signs are drawn lettering, not data: "VRIGSTAD IF", "OMKLÄDNING", "FÖRRÅD", "TALLÅSEN",
  scoreboard "HEMMA 0 – 0 BORTA". Confirm wording.
- **A-dimensions:** markings are scaled from FIFA proportions to each mapped outline (clamped on the small pitch); rail
  3 m outside the touchlines and 4 m behind the goal lines; spectator benches 28–43 m from the halfway line on the
  clubhouse's side. The rail on the main side passes ~2.5 m from the clubhouse and changing-room walls; check it
  doesn't feel cramped.
- **Collision vs Rapier (needs a decision):** the goals, benches, boards and rail are `addSolid` outlines (crash and
  stop, as the range's bench), as the plan asked, *and* Rapier props. Rapier now starts for everyone
  (`main.ts` `startRapier()`), not only under a lab flag as the plan assumed, so in practice the solid stops the car
  before its Rapier body can shove the prop much. If the playtest wants goals/benches knocked about, drop those kinds
  from `tallasenSolids` (keep the rail and scoreboard solid).

## Deviations from IMPLEMENTATION_PLAN.md

- Task 5: the changing-room doors and store roller door are simple `boxGeo` parts, not wired through
  `outbuilding-doors.ts` (that module places doors from road-facing data, not a fixed wall); the club sign reuses
  Skroten's lettered `board()` (now exported from `render/skroten.ts`).
- Tasks 5/6/6b/9 and the hook landed in one commit (`tallasen-props`), as render/tallasen.ts holds both the props and
  the clubhouse dressing.
- Checkpoints are commit-message checkpoints (as the first three commits were); no git tags were created.
- Screenshots for `pr-assets` not taken.
