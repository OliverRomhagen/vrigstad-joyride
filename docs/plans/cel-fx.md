# Cel-shaded effects: the flash, the impact, the bass wave and the slam

Built: the shared ring and blade are in `src/game/render/cel-shapes.ts`, beside `drift-look.ts`. Not built: the optional stink ticks. The muzzle flash rides with the barrel, so it goes where the gun goes, comes at most once a step, and in first person is drawn over the gun at its scale, with no halo, which so close would cover the view. The game's drift sparks and boost fire are drawn cel-shaded (#2792): flat hot shapes stepped on twos (`STEP_S`, 1/12 s), an ink rim, and a faked glow (`GlowLook`, `src/game/render/drift-look.ts`). This brings four more effects onto the same base, so the game's effects read as one style.

**Decided (2027-01-02):** the smoke stays as it is now: tyre smoke, damage smoke and Conny's gas cloud. **Changed the same day:** the shots' puffs went after all, on a look at the game: the puff at the muzzle, the round squashing on what it hits, its droplets and a shattering round's pop. A shot now shows its cel flash, its inked splat and its sparks alone. Three cel styles for smoke were drafted (ink curls, opening donuts, cel puffs) and none beat today's puffs. Only the four effects below change.

## The draft

A playable draft of all four, with today's smoke and the real drift sparks beside them, is the local commit `eb61f859ef` on the local branch `draft/cel-fx` (not pushed), page `docs/plans/npc-drafts/cel-fx/index.html`. Serve it from that branch's worktree with `pnpm exec vite --config docs/plans/npc-drafts/vite.config.mjs --port 5191 --strictPort` and open `http://localhost:5191/docs/plans/npc-drafts/cel-fx/index.html`; pick "Now" in the gas row for today's smoke. The numbers below are the draft's.

Lessons from building it, for whoever ports it:

- Pack each instanced mesh's per-instance values into one buffer: WebGPU refused pipelines with more than 8 vertex buffers.
- A flat shape carries its own position and axes, since three applies the instance matrix before a `positionNode`.
- Warm the new materials at start, as `DriftSparks` does (`WARM_AT`), or the first shot stalls while shaders build.
- Reduced motion: nothing reshapes or steps, things only fade (`prefers-reduced-motion: reduce`).

## Shared pieces

- **Colours:** ink is `INK_COLOR`; hot things are `#fff2c0`, `#ffa51f`, `#f2401c` (white, orange, red), rimmed dark red `#5a1208` as `drift-flame.ts` does, not inked.
- **A flat ring:** a disc or annulus in a plane (a wall's, the ground's, or facing along a flight), drawn in up to three bands (inner edge, body, ink outside). Its radius jumps each step rather than gliding, it can have lobes (a wobbly edge), and it lives a number of steps. Ink is about 7 % of its radius. All four effects use it; it belongs beside `drift-look.ts`.
- **A blade:** a thin hot shard, pointed, along a direction, living one or two steps.
- **The glow:** `GlowLook`'s halo and pool, behind the existing "Spark and fire glow" setting (`EFFECT_GLOW`), strongest in the dark.

## The four effects

1. **Muzzle flash** (new: the game draws none today; beside the shots in `src/game/render/shot-fx.ts`): four hot blades, all white on the first step and orange on the second, starting 0.1 m out from the muzzle so the flash bursts in front of it, for two steps, round a hot round core 0.07 m in radius where they meet (seen down the barrel, four blades from one point with their rims between read as a wedged logo), 0.34 m long and 0.06 m thick (the draft's 0.25 m for one step went by unseen from behind the shoulder), fanned round the barrel's axis (about 0.55 off it), with a 0.8 m halo for the same steps. The shot's puff is gone (see Decided, above).
2. **Paint impact** (`shot-fx.ts`): a paint ball leaves a lobed splat on the wall (five lobes, about 0.2 m, in the round's paint colour with an ink edge) that stays, and a hard round leaves a soot mark instead. Either throws three small sparks, white to orange, 0.16 to 0.26 m long, flying off at 2.5 to 4.5 m/s and falling, for three steps, with no glow; held still at the hit, at the draft's 0.13 m, none could be seen from the firing line. None off a bass box's beat shot that shatters or off its shards, which over the bass wave read as a spray of diamonds. **Changed (2027-01-02):** sparks only for now: the draft's flat paint ring out of the splat didn't read in the game. Each splat sits a hair off the last so they don't z-fight. **Changed (2027-01-02):** the splats are drawn a quarter of their blot's radius (`SPLAT_DRAWN_K`), nearer a real paintball's 10 to 20 cm: the Pickadoll's core is about 15 cm, not the metre and more it was. The blot's radius still sets the push and the damage, so only the look changes.
3. **The EPA kids' bass wave** (`src/game/render/bass-waves.ts`): three inked green hoops (`#3fd14a`, ink outside) fly out of the speakers 70 ms apart along the wave's arc, their radius jumping from 0.35 to 1.2 m over eight steps. Where they land, one flat shockwave on the ground jumps from 0.6 to 3.4 m over five steps, banded `#b8ff6a` inner edge, `#3fd14a` body, ink outside. At night, a 5 m green light pool under it for one step.
4. **Conny's slam** (`src/game/render/conny-fx.ts`): three flat waves on the ground, 90 ms apart, each from 0.45 m out to 2.2, 2.9 and 3.6 m over six steps, `#9cb43c` inside, `#7d8a2e` outside, inked, with seven gentle lobes. Seven inked yellow stars (`#ffd84a`) fly out and up from the body and spin, living 0.8 s. His gas cloud stays today's; the draft's two wavy ink "stink ticks" rising from it are optional.

## Done when

- The four effects are drawn this way on WebGPU and its WebGL 2 fallback, with the tyre, damage and gas smoke unchanged.
- Each steps on twos like the sparks, and only fades under reduced motion.
- The glows follow the "Spark and fire glow" setting, the one the drift sparks and boost fire follow: the same family of effects shares its settings.
- No shader stall on the first shot, impact, bass wave or slam.
- Looked at at 390 px and 1280 px, by day and at night.
