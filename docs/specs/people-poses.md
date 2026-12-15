# Poses for the village's people

A plan, nothing built. From three agents: the `technical-artist` (how box people get limbs and keep the look), the
`threejs-specialist` (how it fits the render code and the ink), and the `game-designer` (which poses play needs). Every
angle and time is a starting value.

## Why

Each drafted villager is one merged mesh (`docs/plans/npc-drafts/people-model.ts`), legs and arms included, so nobody can move. A gun goes
where `handOf` guesses a hand is, and a weapon can't be raised, swung or thrown. The game's own pedestrians have a body
and two legs that swing (`personParts` in `src/game/render/models.ts`); the player has arms too
(`src/game/render/player-pose.ts`). Nearly every pose below needs separate arms.

## The rig: seven rigid limbs

| Limb | Pivot | Holds |
|---|---|---|
| Torso, with the head | the hips | the face, hair, hats |
| Upper arm × 2 | the shoulder, the top middle of the arm box | |
| Forearm × 2, with the hand | the elbow | a **hand socket** at the hand's middle |
| Leg × 2, with the shoe | the hip, as `hipY` and `legX` already place them | |

No knees and no neck: not in this look.

- **One rigid mesh per limb**, each with its origin at its joint, the forearm a child of the upper arm. The toon pass
  adds a mesh's ink lines as its child (`toon-style.ts`), so the ink follows a limb for free, and lines are cached per
  geometry. `personParts` already puts each limb's origin at its joint, and the ragdolls already draw people as boxes
  between points (`ragdoll-meshes.ts`).
- **Turned down:** a skinned mesh. The ink lines are built once from the rest pose and three.js doesn't skin lines, so
  they'd stay behind while the body moves. Rigid boxes gain nothing from skinning.
- **Kept as a fallback:** one mesh with a limb index per vertex, the rotations in the vertex shader. Fewest draw calls,
  but the ink, the toon swap and WebGPU would each need a patch. Only if the crowd's draw calls ever demand it.

**What it costs:** a near villager goes from 3 draw calls (body, shadow, ink) to about 15 (7 limbs, 7 ink sets,
shadow). Fine for the workbench and the player. For the game's crowd:

- Past the ink's distance (60 m, 40 m on touch screens) a villager swaps to today's merged mesh in its rest pose.
- The crowd draws one `InstancedMesh` per limb kind (#859), in cells so culling still works. That needs inked
  instanced meshes first: today an instanced mesh would get one set of lines at its own transform. Instanced ink, each
  instance's matrix applied before the ink's pull towards the camera, is #859's first job.
- Under WebGPU only the instanced ink needs a node port; the mesh side ports as it is.
- The ink as a screen-space edge pass (#502, the direction #876 names over three's `ToonOutlinePassNode`) would make
  all of this free: it outlines the finished picture, so limbs, instanced people and effect pieces cost no ink objects.
  Until then the rigid limbs carry today's ink.

## A pose is a table of angles

As `player-pose.ts` writes them: per limb an `x` (swing forward) and for the arms a `z` (out to the side), the elbow by
`x` only, plus the body's lift, lean and twist. Render reads the numbers; the rules never touch meshes (today
`pedestrians.ts` turns the legs' meshes itself, which this ends).

| Pose | Right shoulder x / z | Right elbow | Left shoulder x / z | Left elbow | Hips | Body |
|---|---|---|---|---|---|---|
| Idle | 0 / 0.08 | 0.15 | mirror | 0.15 | 0 | lift 0.01·sin |
| Walk | ∓0.4·sin | 0.3 | ±0.4·sin | 0.3 | ±0.5·sin | bob 0.03·\|sin\| |
| Run | ∓0.9·sin | 1.4 | ±0.9·sin | 1.4 | ±0.9·sin | lean −0.2 |
| One-handed hold | 0.25 / 0 | 1.3 | idle | idle | 0 | — |
| Two-handed hold | 0.4 / 0.1 | 1.4 | reaches the second grip | | 0 | twist 0.2 |
| Shoulder carry | −0.2 / 0 | 2.5 | idle | idle | 0 | — |
| Swing, wind-up | 2.6 / 0.3 | 1.2 | 0.3 / 0 | 0.3 | 0 | twist +0.4 |
| Swing, strike | 0.6 / 0 | 0.2 | 0.3 / 0 | 0.3 | 0 | twist −0.4, lean −0.15 |
| Throw, wind-up | 2.9 / 0 | 1.6 | 0.6 / 0 | 0.3 | 0 | lean +0.1 |
| Throw, release | 1.2 / 0 | 0.1 | 0.6 / 0 | 0.3 | 0 | lean −0.2 |

Knocked down is a silhouette only (the body pitched −1.57, arms out at z ±1.2); the motion is the ragdolls'.

## The poses play needs

Who uses each, and the tell the player reads:

- **Everyday:** idle and walk (everyone, per family, below); run (the jogger, raggare closing in); flee, arms up, looking
  back (the crowd, children, the pram parent: a weapon they turn down is dropped as they run); lean on the counter
  (the kiosk keepers, in their bodies already); sit on a bench (pensioners, the EPA gang).
- **Holding:** one hand (pistols, the comb, a can); two hands (rifles, the hagelbössa, the sprayer, the shovel); on the
  shoulder (Dunken, the Basbazookan); from the hip (the Minigun); a melee tool hanging at the side (the raggare). The
  tell: a holder who raises the weapon is about to fire.
- **Attacks:** fire, a 0.3 s raise then recoil; a swing, its wind-up as long as the tool's swing (0.5, 0.8 and 1.3 s,
  overhead for the jack); a throw, the arm back for 0.4 s; the burp, a 0.8 s lean back and a chest thump; Conny's
  squat, held still for 1.0 s; the ground slam, a 1.5 s sway with both arms up; Freddie singing, the mic to his mouth,
  then his revolver drawn and fanned.
- **Reactions:** hit, a 0.3 s flinch; knocked down, 1.5 s on the ground; getting up, 0.6 s; cheer or taunt, the
  player's wave and finger reused.

**Draft first (8):** each family's idle, walk/run, flee, the two-handed hold, the one-handed hold with fire, the swing,
the burp's lean back, and hit / down / get up. Together they cover every group, every kind of weapon and every kind of
damage; the burp's lean back also starts the slam and the horn. The squat, the throw and the shoulder carry are each a
small step from these.

## Body language per family

Lean, walk speed and arm swing, starting values:

- **Jaktlaget:** feet planted wide, leaning back a little over the belly, slow heavy steps; idle scans the horizon.
- **EPA-gänget:** a slouch (+0.1 forward, head down), hands in the hoodie pocket, a shuffle with a small arm swing.
  Lillebror copies the tall one's idle half a second late.
- **Raggarna:** chest out, a swagger (a 0.15 twist each step), arms wide. Conny waddles, rocking side to side, where
  Wagge struts.
- **Pigga Pensionärer:** she shuffles at 0.6× speed, both hands locked on the walker; he walks upright with poles in a
  stiff, steady rhythm.
- **The crowd:** a plain arm swing. The jogger has fists up and double cadence; the farmer stands with hands on her hips.

## Holding things

- Each forearm has a **hand socket** at the hand's middle: z where the fist points, y up the grip. It replaces
  `handOf`'s guess.
- Each weapon declares a **`grip`** (a point and its turn), and if it needs them an **`offGrip`** for the second hand
  and a **`rest`** for a shoulder. The weapon sits in the socket at minus its grip, so any weapon fits any hand. (The
  model registry plan's `grip` and `hand`, #863.)
- **A holster** is a socket on the hip: a revolver rests there until drawn.
- **Two hands:** the main hand carries the weapon; the off arm reaches `offGrip` by two-bone IK (the law of cosines on
  the upper arm's and forearm's lengths). Out of reach, as a child with the 1.1 m Minigun would be, it falls back to one
  hand.
- **Props are held too:** Freddie's mic stand and the pensioners' walker and poles move out of the body into the hand,
  each with a walking-stick hold.

**Freddie:** his legendary is Rock-Rullen, a six-shooter (the cowboy, country and rebel side of rockabilly), so he
fires it one-handed and never lets go of the mic stand. The mic is his silhouette and his tell, and putting it down
would need a drop, a pick-up and a prop left lying on the ground. His tell: the mic comes up to his mouth, his thumb
cocks the hammer from the holster, and the song fires as he fans it. (The Minigun he had first stays a gun with no
gang, for later or for someone it fits.)

## Pitfalls in this look

- **Ink at the joints:** the ink is pulled 0.1% of its distance towards the camera, 3 cm at 30 m, so an edge buried
  less than that inside the next box draws through it. Make each child limb 1–2 cm thinner than its parent and overlap
  it at the joint; better, drop the edges of the end face at the pivot, as the houses drop their buried feet.
- **Shoulders:** a stooped, wide shoulder box (Freddie's is 0.52 m) swallows a raised arm. Keep the shoulder box inside
  the pivot's x less half the arm's width, and limit each kind's angles in the workbench.
- **Grime:** mud is painted by height and wear hashed from each face's position, so paint the assembled rest pose,
  then split it into limbs, or mud ends up at the elbows.
- **The bevel** works per box, so it's unaffected.

## In steps

1. **The data:** each kind's arms as parts measured from the shoulder, as legs are from the hip, and held props out of
   the body list. Start with Wagge, Freddie and a child. This sets the shape every kind copies.
2. **The builder:** assemble the rest pose, paint the grime, split it into the seven limbs, add the sockets.
3. **In the workbench:** the poses from the table, and sliders over them, checked with ink and bevel on and off, at
   5 m and 30 m.
4. **Grips** on the weapons, and the off hand's IK.
5. **Walk and run** as functions of their phase, then each family's body language.

**Left to the game:** instanced limbs and their ink (#859), the merged far mesh, blending between poses, the ragdolls,
and feet on the terrain.
