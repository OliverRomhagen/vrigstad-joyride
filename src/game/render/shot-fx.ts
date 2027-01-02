// Draws the shots (#17): the shots in the air, the splats they leave on the ground, on walls, on cars
// and on people, and the mark where the next shot would land. The rules are in ../sim/shots.ts.
import * as THREE from 'three';
import { AMMOS, AmmoId } from '#game/sim/ammo';
import { HitKind, SHOTS_MAX, type Shot, type ShotHit } from '#game/sim/shots';
import { SPIKES_MAX } from '#game/sim/spikes';
import { ColourCache, col } from '#world/three-legacy';
import { CelBlades, CelRing, HOT, steppedShare } from './cel-shapes';
import { GlowLook, glowOpacity, STEP_S, WARM_AT } from './drift-look';
import { VIEW_ORDER, VIEW_SCALE } from './gun-view';
import { INK_COLOR } from './ink-flag';

const SPLATS_MAX = 600,
  SPLATS_MAX_COARSE = 220; // splats on the ground and the walls; the oldest is painted over first. On a touch screen
const STUCK_MAX = 80,
  STUCK_MAX_COARSE = 36; // splats on cars and people, each its own mesh
// splats are drawn after the walls and cars they sit on, and after the road layers (src/world/mesh/road-ribbons.ts, to
// 8; the kerbs and parking, 9), which wrote their depth pulled up to 32 units towards the camera: drawn before them, or
// pulled less, a splat on a road was painted over. Under the toon style's ink (10)
const SPLAT_ORDER = 9.5,
  STUCK_ORDERS = 4096,
  GROUND_SPLAT_PULL = -36, // polygonOffsetUnits for the splats on the ground and walls: past the centre line's -32
  STUCK_SPLAT_PULL = -2; // and on cars and people, whose surfaces have none
const LIFT_M = 0.03; // a splat sits this far off its surface, so the two don't flicker
const SHOT_R_M = 0.07;
// a fast shot is its paintball stretched along its flight: motion blur, so it reads as one shot, not dots far apart
const HOOK_LINE_M = 0.025; // how thick Entrahaken's line is drawn: twine, thicker than life so it shows a street away
// a shot is drawn at its calibre (a .68 paintball, 9 mm, 4.5 mm), but never thinner on screen than this, or it twinkles
// and drops out between pixels a few metres off: a thin line far away, its real size near
const SHOT_MIN_PX = 1.5;
const STREAK_MIN_R_M = 0.004, // and in the world no thinner than this either, close up
  STREAK_S = 0.07, // the last stretch of a fast shot's streak stays this long where it ended
  STREAKS_MAX = 24; // of those at once; the oldest goes first
// an impact: a shot is drawn where it was when the frame began, so the last place it is seen is up to a frame's flight
// short of what it hits. It is drawn on the surface instead for a moment, squashing flat, and its splat grows in
const IMPACT_S = 0.05,
  IMPACT_FLAT = 0.35, // the squashed ball's depth, as a share of its round one
  IMPACTS_MAX = 32, // at once; the oldest goes first
  POP_S = 0.08, // a new splat grows to its size in this long,
  POP_FROM = 0.6, // from this share of it
  POPS_MAX = 48;
// droplets: a few bits fly off where a shot stops, out from the surface and falling, and shrink away
const DROPS_PER_HIT = 5,
  DROPS_MAX = 120, // at once; the oldest goes first
  DROP_R_M = 0.025,
  DROP_S = [0.15, 0.25], // each lasts between these
  DROP_OUT_MS = [1.5, 3.5], // out from the surface, between these
  DROP_SIDE_MS = 2, // and along it, up to this
  DROP_GRAVITY_MS2 = 9.8;
// a puff at the muzzle: a few balls of paint mist that swell and shrink away, in the ammo's colour paled towards white.
// Not see-through: solid balls read as the cel-shaded style's smoke, and need no sorting; only your own in first
// person is (PUFF_NEAR_OPACITY), so close to your eyes it doesn't hide what you aim at
const PUFF_BALLS = 3,
  PUFF_S = 0.16,
  PUFFS_MAX = 16, // at once; the oldest goes first
  PUFF_PALE = 0.45, // share of white mixed into the ammo's colour
  PUFF_DRIFT_MS = 1.6, // the mist drifts on along the shot's way
  PUFF_SPREAD = 0.6; // its balls sit up to this share of its size apart
// your own puff in first person, before the gun drawn at your eyes: at that gun's scale (viewScale), or a puff the size
// of the one from behind covered half the view; a little see-through, and quicker gone
const PUFF_NEAR_S = 0.12,
  PUFF_NEAR_OPACITY = 0.7;
// a homing pea's trail: small balls dropped along its way that shrink to nothing where they lie, so a player sees it
// curve. Solid and lit like the puffs, in the pea's colour paled as theirs is; they stay put, so they suit less motion
const TRAIL_GAP_M = 0.5, // a ball about this far apart along the way: one a frame at the pea's 30 m/s and 60 fps
  TRAIL_PER_STEP = 6, // at most this many for one stretch, however long a slow frame made it
  TRAILS_MAX = 128, // at once; the oldest goes first
  TRAIL_S = 0.3, // each shrinks away in this long
  TRAIL_K = 0.6, // starting at this share of the pea's radius
  TRAIL_BRIGHT_K = 0.85, // or larger, on the new line a pea locked onto off a bounce (at 1 the newest dot pokes through the pea),
  TRAIL_BRIGHT_PALE = 0.75; // and paled further, towards white: lighter, whatever its hue
// the cel-shaded flash and impacts (docs/plans/cel-fx.md), on twos as the drift's sparks are: five hot blades out of the
// muzzle for a step, fanned round the barrel's axis, with a halo; a paint ring jumping out of a paint ball's splat; and
// three small blades off a hard round's soot mark, white then orange, with no glow
const FLASH_BLADES = 5,
  FLASH_LEN_M = 0.25,
  FLASH_THICK_M = 0.045,
  FLASH_FAN_RAD = 0.55, // each blade this far off the barrel's axis
  FLASH_HALO_M = 0.6,
  FLASH_HALO_OPACITY = [0.35, 0.8], // by day, in the dark
  HALOS_MAX = 4;
const RING_FROM_M = 0.3,
  RING_TO_M = 0.6,
  RING_STEPS = 3,
  RING_INNER = 0.78, // the ring's hole, as a share of its radius
  RINGS_MAX = 8;
const CHIPS = 3,
  CHIP_LEN_M = [0.1, 0.18],
  CHIP_THICK_M = 0.025,
  CHIP_FAN_RAD = 0.7, // how far off the surface's normal a chip flies
  CHIP_STEPS = 2;
const BLADES_MAX = 48;
const ARC_MAX = 64, // dots in a throw's arc
  ARC_DOT_M = 0.045;
/** How a gun model sits in the hand (ShotFx.lookGun). */
export const GunHold = {
  // its origin at the end of its stock, the barrel down -y, sitting on top of the hand as the box does: Tysta Tora
  STOCK: 'stock',
  // its origin at the hand's front, the barrel down -y and its top towards -z, the grip in the fist (gun-models.ts)
  GRIP: 'grip',
} as const;
export type GunHold = (typeof GunHold)[keyof typeof GunHold];

/** A model drawn in the gun's place, how it is held, and where its muzzle is in its own frame (m), when it says. */
export interface GunLook {
  readonly model: THREE.Object3D;
  readonly hold: GunHold;
  readonly muzzleM?: readonly [x: number, y: number, z: number];
}

const ARM_M = 0.6, // the player's arm, shoulder to hand (models.ts)
  ARM_HALF_THICK_M = 0.08,
  GUN_GRIP_M = 0.08; // the hand holds the gun this far in from its end
/** how far a placeholder box, or a gun held by its stock, reaches back past the hand's front (m) */
export const GUN_BEHIND_HAND_M = GUN_GRIP_M * 2;
/** the placeholder box's colour, for a weapon with no model: a dark gunmetal */
export const GUN_BOX_COLOUR = '#2a2f33';
const SPIKE_M = 0.16;
const FOTANGEL_COLOUR = AMMOS.find(a => a.id === AmmoId.FOTANGLAR)?.colours[0] ?? '#b4bcc3'; // as it flew
const SLOPE_STEP_M = 0.5; // the ground's slope under a splat is read over this distance
const TEX_PX = 128;
const SPLAT_INK_PX = 3; // the splat's ink edge, in the texture's pixels: about 5 % of a splat's radius
// where a splat lands on a person: on the front, the back or a side of the body's box (m, as personParts builds it)
const BODY_HALF_DEPTH_M = 0.15,
  BODY_HALF_WIDTH_M = 0.26,
  BODY_LOW_M = 0.9,
  BODY_HIGH_M = 1.4,
  BODY_SPLAT_MAX_M = 0.2;
// a headshot's splat goes on the head's box instead (personParts in ./models.ts: 0.27 m, its middle 1.62 m up), and
// smaller, to fit a face
const HEAD_SPLAT_OUT_M = 0.14, // 5 mm off the head's faces (0.135), as the body's sit off the torso, and inside the hair's
  HEAD_LOW_M = 1.6, // no lower, or its lower edge hangs in the air under the chin: the model has no neck
  HEAD_HIGH_M = 1.7,
  HEAD_SPLAT_MAX_M = 0.12;

export interface ShotFxDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera; // the line of sight starts here, and aiming moves it
  coarse: boolean;
  groundAt(x: number, z: number): number;
  rnd(): number; // its own stream: the shape of the splat
  calmMotion: { readonly matches: boolean }; // prefers-reduced-motion: an impact doesn't squash, and a splat doesn't grow
  readonly jolt: Readonly<{ x: number; y: number; z: number }>; // m the game's camera shakes this frame (camera-rig.ts)
  viewScale(): number; // the scale first person's gun is drawn at (GunView.scale): your puff there is drawn at it
  viewHeightPx(): number; // how tall the picture is drawn, in device pixels: a shot keeps SHOT_MIN_PX of it
  glow(): boolean; // the "Spark and fire glow" setting: the muzzle flash's halo
  dark(): number; // how dark it is, 0 by day to 1 at night: the halo is strongest in the dark
}

/** A paint ring jumping out of a splat, or a muzzle's halo: shown from `timeS`, the effects' own clock (s). */
interface CelShown {
  bornS: number;
}

/** A box someone lying down is drawn with, for a splat to sit on one of its faces (RagdollMeshes.partNear). */
export interface SplatBox {
  box: THREE.Object3D | null;
  /** its half sizes, in its own axes before its scale (m) */
  halfX: number;
  halfY: number;
  halfZ: number;
  /** how high its top face is, in the same axes: above halfY where something sits on it (a head's hair) */
  topY: number;
  isHead: boolean;
}

/** A shot that landed, drawn on the surface it hit for a moment. */
interface Impact {
  at: THREE.Vector3;
  normal: THREE.Vector3;
  scale: number; // of the shot ball's geometry
  colour: THREE.Color;
  leftS: number;
}

/** A muzzle puff: PUFF_BALLS balls swelling and shrinking where a shot left. */
interface Puff {
  at: THREE.Vector3;
  dir: THREE.Vector3; // the shot's way, a unit vector
  offsets: THREE.Vector3[]; // each ball's place, as a share of sizeM
  sizeM: number;
  driftK: number; // how far it drifts, times a puff's from behind: less before your eyes, with the gun's scale there
  colour: THREE.Color;
  leftS: number;
  lifeS: number; // all it lasts: PUFF_S, or PUFF_NEAR_S in first person
  ride: Readonly<{ x: number; y: number; z: number }> | null; // the barrel it rides with, moved every frame; null stays put
  isNear: boolean; // your own, in first person: drawn in nearPuffMesh, smaller and see-through
}

/** A droplet in the air. */
interface Drop {
  at: THREE.Vector3;
  v: THREE.Vector3; // m/s
  colour: THREE.Color;
  sizeK: number; // its size as a share of DROP_R_M: its shot's, an RC toy's smaller
  lifeS: number;
  leftS: number;
}

/** A ball of a homing pea's trail, shrinking where it was dropped. */
interface TrailDot {
  at: THREE.Vector3;
  radiusM: number; // as it was dropped
  colour: THREE.Color;
  leftS: number;
}

/** How many trail balls go along a stretch `lengthM` long: one every TRAIL_GAP_M, at least one, at most TRAIL_PER_STEP. */
export const trailDots = (lengthM: number) => Math.max(1, Math.min(TRAIL_PER_STEP, Math.floor(lengthM / TRAIL_GAP_M)));

/** A splat growing to its size: an instance of the splats' mesh, or a mesh of its own on a car or a person. */
interface Pop {
  index: number; // in the splats' mesh; -1 for `mesh`
  mesh: THREE.Mesh | null;
  at: THREE.Vector3;
  turn: THREE.Quaternion;
  full: THREE.Vector3; // its scale when grown
  leftS: number;
}

const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _spin = new THREE.Quaternion(),
  _p = new THREE.Vector3(),
  _n = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _grow = new THREE.Vector3(), // sizeSplat's own, so a pop can be handed _s
  _c = new THREE.Color(),
  Z = new THREE.Vector3(0, 0, 1),
  UP = new THREE.Vector3(0, 1, 0);
const _side = new THREE.Vector3(),
  _up = new THREE.Vector3(),
  _dir = new THREE.Vector3();
// a blade's colour for each step it lives: the flash's alternate white and orange, a chip goes white to orange
const HOT_WHITE = [col(HOT.WHITE)],
  HOT_ORANGE = [col(HOT.ORANGE)],
  CHIP_COLOURS = [col(HOT.WHITE), col(HOT.ORANGE)];

/** Shots, splats and the aim mark. */
export class ShotFx {
  private readonly g: ShotFxDeps;
  private readonly shots: THREE.InstancedMesh;
  private readonly ended: { at: THREE.Matrix4; colour: THREE.Color; leftS: number }[] = []; // streaks of shots that have landed
  private nextEnded = 0;
  private readonly impacts: Impact[] = [];
  private nextImpact = 0;
  private readonly pops: Pop[] = [];
  private nextPop = 0;
  private readonly drops: Drop[] = [];
  private nextDrop = 0;
  private readonly dropMesh: THREE.InstancedMesh;
  private readonly puffs: Puff[] = [];
  private nextPuff = 0;
  private readonly puffMesh: THREE.InstancedMesh;
  private readonly nearPuffMesh: THREE.InstancedMesh; // first person's, see-through (PUFF_NEAR_OPACITY)
  private readonly trailPool: TrailDot[] = []; // the whole pool, filled once
  private nextTrailDot = 0;
  private readonly trailMesh: THREE.InstancedMesh;
  private gunLengthM = 0;
  private gunThickM = 0;
  // the camera as the game and the aim placed it, before this frame's kick: the line of sight is read from it, so the
  // kick only shows and never moves where you aim, the same with or without reduced motion
  private readonly restQuat = new THREE.Quaternion();
  private restFov = 0;
  private readonly kickedQuat = new THREE.Quaternion(); // and as kicked, while the line of sight is read
  private kickedFov = 0;
  private isKicked = false;
  private readonly splats: THREE.InstancedMesh;
  private readonly spikes: THREE.InstancedMesh;
  private readonly arc: THREE.InstancedMesh;
  private readonly arcEnd: THREE.Mesh;
  private readonly gun: THREE.Mesh;
  private gunLook: GunLook | null = null; // a model drawn in the gun's place (lookGun)
  private readonly hookLine: THREE.Mesh; // Entrahaken's line: a box along z, stretched from the hand to the hook
  private isGunAway = false;
  private gunBackM = 0; // how far the last shot's recoil has the gun back along the arm
  private readonly quad = new THREE.PlaneGeometry(1, 1);
  private readonly texture: THREE.CanvasTexture;
  private readonly stuckMats = new Map<string, THREE.Material>();
  // a colour as the renderer wants it, worked out once: the shots in the air ask every frame
  private readonly colours = new ColourCache();
  private readonly paled = new Map<string, THREE.Color>(); // puff colours, by the ammo colour they pale
  private readonly brightened = new Map<string, THREE.Color>(); // a re-locked pea's trail colours, likewise
  private readonly stuck: THREE.Mesh[] = [];
  private readonly stuckMax: number;
  private minPerM = 0; // the radius per metre away a shot keeps on screen this frame (minRadiusPerM)
  private readonly fov: number; // the camera's usual field of view
  private next = 0; // the splat painted over next
  private celS = 0; // the cel-shaded flash and impacts' own clock (s), which their steps count
  private celWarmed = false; // whether the first frame has drawn them once, unseen (drift-look.ts WARM_AT)
  private readonly blades: CelBlades;
  private readonly rings: (CelShown & { ring: CelRing })[] = [];
  private nextRing = 0;
  private readonly halos: (CelShown & { halo: THREE.Sprite })[] = [];
  private nextHalo = 0;
  /** splats left so far, the painted-over ones included */
  splatted = 0;

  constructor(g: ShotFxDeps) {
    this.g = g;
    this.fov = g.camera.fov;
    this.texture = splatTexture(g.rnd);
    this.blades = new CelBlades(g.scene, BLADES_MAX);
    for (let i = 0; i < RINGS_MAX; i++)
      this.rings.push({
        bornS: -Infinity,
        ring: new CelRing(g.scene, { bands: [{ from: RING_INNER, to: 1, colour: HOT.WHITE }], lying: false }),
      });
    const glowLook = new GlowLook(document);
    for (let i = 0; i < HALOS_MAX; i++) {
      const halo = glowLook.halo(col(HOT.ORANGE));
      halo.visible = false;
      g.scene.add(halo);
      this.halos.push({ bornS: -Infinity, halo });
    }
    const max = g.coarse ? SPLATS_MAX_COARSE : SPLATS_MAX;
    this.stuckMax = g.coarse ? STUCK_MAX_COARSE : STUCK_MAX;
    this.shots = new THREE.InstancedMesh(
      new THREE.SphereGeometry(SHOT_R_M, 8, 6),
      new THREE.MeshBasicMaterial(),
      SHOTS_MAX,
    );
    this.splats = new THREE.InstancedMesh(this.quad, this.splatMaterial(GROUND_SPLAT_PULL), max);
    // a fotangel: a small steel jack, four points whichever way it lies
    this.spikes = new THREE.InstancedMesh(
      new THREE.TetrahedronGeometry(SPIKE_M),
      new THREE.MeshLambertMaterial({ color: new THREE.Color(FOTANGEL_COLOUR).convertSRGBToLinear() }),
      SPIKES_MAX,
    );
    this.spikes.count = 0;
    this.spikes.frustumCulled = false;
    this.spikes.castShadow = true;
    g.scene.add(this.spikes);
    // a throw's arc: pale dots, and a ring on the ground where it ends
    const pale = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false });
    this.arc = new THREE.InstancedMesh(new THREE.SphereGeometry(ARC_DOT_M, 6, 4), pale, ARC_MAX);
    this.arc.count = 0;
    this.arc.frustumCulled = false;
    this.arcEnd = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40).rotateX(-Math.PI / 2), pale);
    this.arcEnd.visible = false;
    // a placeholder gun: one dark box, sized for the weapon held, for a weapon with no model (lookGun)
    this.gun = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshLambertMaterial({ color: new THREE.Color(GUN_BOX_COLOUR).convertSRGBToLinear() }),
    );
    this.gun.castShadow = true;
    this.hookLine = new THREE.Mesh(
      new THREE.BoxGeometry(HOOK_LINE_M, HOOK_LINE_M, 1),
      new THREE.MeshLambertMaterial({ color: new THREE.Color('#e8742a').convertSRGBToLinear() }), // baler twine
    );
    this.hookLine.visible = false;
    g.scene.add(this.hookLine);
    g.scene.add(this.arc, this.arcEnd);
    this.dropMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(DROP_R_M, 0),
      new THREE.MeshBasicMaterial(),
      DROPS_MAX,
    );
    this.dropMesh.setColorAt(0, _c.set('#ffffff')); // the colour buffer, before the first frame compiles the material
    this.dropMesh.count = 0;
    this.dropMesh.visible = false; // none in the air: no draw call
    this.dropMesh.frustumCulled = false;
    this.dropMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.scene.add(this.dropMesh);
    this.puffMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshLambertMaterial(), // lit, unlike the splats: a flat disc of mist read as a sticker, a shaded ball as a cloud
      PUFFS_MAX * PUFF_BALLS,
    );
    this.puffMesh.setColorAt(0, _c.set('#ffffff'));
    this.puffMesh.count = 0;
    this.puffMesh.visible = false; // none in the air: no draw call
    this.puffMesh.frustumCulled = false;
    this.puffMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.scene.add(this.puffMesh);
    // see-through, so it needs its own material, and writes no depth, so the view behind it still draws; at most a few
    // balls at once, all near the camera, so their order hardly shows
    this.nearPuffMesh = new THREE.InstancedMesh(
      this.puffMesh.geometry,
      new THREE.MeshLambertMaterial({ transparent: true, opacity: PUFF_NEAR_OPACITY, depthWrite: false }),
      PUFFS_MAX * PUFF_BALLS,
    );
    this.nearPuffMesh.setColorAt(0, _c.set('#ffffff'));
    this.nearPuffMesh.count = 0;
    this.nearPuffMesh.visible = false;
    this.nearPuffMesh.frustumCulled = false;
    this.nearPuffMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // after the first-person gun's glass ammo canister, which it is always ahead of, and so after every see-through
    // thing in the world (VIEW_ORDER): its own Group, as three sorts by a Group's order before a mesh's
    const nearOrder = new THREE.Group();
    nearOrder.renderOrder = VIEW_ORDER + 1;
    nearOrder.add(this.nearPuffMesh);
    g.scene.add(nearOrder);
    for (let i = 0; i < TRAILS_MAX; i++)
      this.trailPool.push({ at: new THREE.Vector3(), radiusM: 0, colour: new THREE.Color(), leftS: 0 });
    this.trailMesh = new THREE.InstancedMesh(this.puffMesh.geometry, this.puffMesh.material, TRAILS_MAX);
    this.trailMesh.setColorAt(0, _c.set('#ffffff'));
    this.trailMesh.count = 0;
    this.trailMesh.visible = false; // no trail: no draw call
    this.trailMesh.frustumCulled = false;
    this.trailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.scene.add(this.trailMesh);
    for (const mesh of [this.shots, this.splats]) {
      mesh.setColorAt(0, _c.set('#ffffff')); // makes the colour buffer before the first frame compiles the material
      mesh.count = 0;
      mesh.frustumCulled = false; // the instances are all over the village
      mesh.renderOrder = SPLAT_ORDER;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      g.scene.add(mesh);
    }
  }

  // The game keeps colour management off (src/world/three-legacy.ts), so every colour here is converted by hand.
  // cut out, not blended: crisp edges, and no sorting against the glass and the water. Unlit: in full sun a lit splat
  // on the ground washed out to pastel, so the colour is drawn as it is (and glows a little at night)
  private splatMaterial(pullUnits: number, colour?: string) {
    return new THREE.MeshBasicMaterial({
      map: this.texture,
      color: new THREE.Color(colour ?? '#ffffff').convertSRGBToLinear(),
      alphaTest: 0.5,
      depthWrite: false, // splats that overlap are settled by the order they landed in, not by depth, where they would flicker
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: pullUnits,
    });
  }

  // a colour paled towards white for a puff, mixed as written (sRGB) and then converted: mixed in linear, white took over
  // `bright`: paled further, for a re-locked pea's trail
  private pale(colour: string, bright = false) {
    const cache = bright ? this.brightened : this.paled;
    let c = cache.get(colour);
    if (!c) {
      c = new THREE.Color(colour)
        .lerp(_c.setRGB(1, 1, 1), bright ? TRAIL_BRIGHT_PALE : PUFF_PALE)
        .convertSRGBToLinear();
      cache.set(colour, c);
    }
    return c;
  }

  /**
   * Draws the shots in the air; `colour` gives each its colour. One with a `streakM` is stretched along its flight, up to
   * that long and no longer than it has flown; the rest are round.
   */
  drawShots<S extends Shot>(
    shots: readonly S[],
    colour: (s: S) => string,
    radiusM: (s: S) => number,
    streakM: (s: S) => number,
    dt: number,
  ) {
    this.growSplats(dt);
    this.flyDrops(dt);
    this.swellPuffs(dt);
    this.fadeTrail(dt);
    this.drawCel(dt);
    this.minPerM = this.minRadiusPerM();
    const n = Math.min(shots.length, SHOTS_MAX);
    if (!n && !this.shots.count) return; // nothing in the air, and nothing was: no buffers to send
    let balls = 0;
    for (let i = 0; i < n; i++) {
      const s = shots[i],
        streak = streakM(s);
      if (streak > 0) {
        const speed = Math.hypot(s.vx, s.vy, s.vz),
          long = speed > 0 ? Math.min(streak, speed * s.ageS) : 0;
        if (long <= 0) continue; // it has only just left
        _n.set(s.vx, s.vy, s.vz).divideScalar(speed);
        this.stretch(s.x, s.y, s.z, long, radiusM(s));
      } else {
        const real = radiusM(s),
          r = this.atLeastPx(real, s.x, s.y, s.z) / SHOT_R_M;
        _m.makeScale(r, r, r).setPosition(s.x, s.y + (s.lying ? real : 0), s.z);
      }
      this.shots.setMatrixAt(balls, _m);
      this.shots.setColorAt(balls++, this.colours.get(colour(s)));
    }
    // the last stretch of fast shots that landed this moment
    for (const e of this.ended) {
      if (e.leftS <= 0) continue;
      if (balls < SHOTS_MAX) {
        this.shots.setMatrixAt(balls, e.at);
        this.shots.setColorAt(balls++, e.colour);
      }
      e.leftS -= dt;
    }
    // the shots that just landed, on the surface they hit: flattening against it, quick to start and slowing
    const calm = this.g.calmMotion.matches;
    for (const e of this.impacts) {
      if (e.leftS <= 0) continue;
      if (balls < SHOTS_MAX) {
        const t = 1 - e.leftS / IMPACT_S,
          flat = calm ? 1 : 1 - (1 - IMPACT_FLAT) * (1 - (1 - t) * (1 - t)),
          scale = this.atLeastPx(e.scale * SHOT_R_M, e.at.x, e.at.y, e.at.z) / SHOT_R_M; // seen landing, far off too
        _q.setFromUnitVectors(Z, e.normal);
        _p.copy(e.at).addScaledVector(e.normal, SHOT_R_M * scale * flat); // resting on the surface, not in it
        this.shots.setMatrixAt(balls, _m.compose(_p, _q, _s.set(scale, scale, scale * flat)));
        this.shots.setColorAt(balls++, e.colour);
      }
      e.leftS -= dt;
    }
    this.shots.count = balls;
    this.shots.instanceMatrix.needsUpdate = true;
    if (this.shots.instanceColor) this.shots.instanceColor.needsUpdate = true;
  }

  // _m: the ball of radius radiusM stretched to `long` metres along _n (unit), its front at (x, y, z)
  private stretch(x: number, y: number, z: number, long: number, radiusM: number) {
    const r = this.atLeastPx(Math.max(radiusM, STREAK_MIN_R_M), x, y, z),
      half = Math.max(long / 2, r);
    _q.setFromUnitVectors(Z, _n);
    _p.set(x, y, z).addScaledVector(_n, -half);
    _m.compose(_p, _q, _s.set(r / SHOT_R_M, r / SHOT_R_M, half / SHOT_R_M));
  }

  // the radius per metre away that is SHOT_MIN_PX across on screen now: the field of view a scope or speed gives included
  private minRadiusPerM() {
    const px = this.g.viewHeightPx();
    return px > 0 ? (SHOT_MIN_PX / 2) * ((2 * Math.tan(THREE.MathUtils.degToRad(this.g.camera.fov) / 2)) / px) : 0;
  }

  // radiusM, or more where that would be thinner than SHOT_MIN_PX on screen at (x, y, z)
  private atLeastPx(radiusM: number, x: number, y: number, z: number) {
    const c = this.g.camera.position;
    return Math.max(radiusM, this.minPerM * Math.hypot(x - c.x, y - c.y, z - c.z));
  }

  /**
   * A fast shot ended at (x, y, z), having come from (fromX, fromY, fromZ) this frame: the last `longM` metres of that
   * stretch stay, in `colour`, for a moment. Without it a shot that lands within its first frame would never be seen.
   */
  endStreak(
    fromX: number,
    fromY: number,
    fromZ: number,
    x: number,
    y: number,
    z: number,
    longM: number,
    radiusM: number,
    colour: string,
  ) {
    _n.set(x - fromX, y - fromY, z - fromZ);
    const long = Math.min(longM, _n.length());
    if (long < 0.05) return;
    _n.normalize();
    if (this.ended.length < STREAKS_MAX)
      this.ended.push({ at: new THREE.Matrix4(), colour: new THREE.Color(), leftS: 0 });
    const e = this.ended[this.nextEnded];
    this.nextEnded = (this.nextEnded + 1) % STREAKS_MAX;
    this.stretch(x, y, z, long, radiusM);
    e.at.copy(_m);
    e.colour.copy(this.colours.get(colour));
    e.leftS = STREAK_S;
    this.shots.count = Math.max(this.shots.count, 1); // so the next drawShots doesn't take the air for empty
  }

  /**
   * A shot of radius `radiusM` stopped on what `hit` says: it is drawn there for a moment, squashing against the surface,
   * so it is seen to arrive rather than to vanish a little short of it.
   */
  impact(hit: Pick<ShotHit, 'x' | 'y' | 'z' | 'nx' | 'ny' | 'nz'>, radiusM: number, colour: string) {
    if (this.impacts.length < IMPACTS_MAX)
      this.impacts.push({
        at: new THREE.Vector3(),
        normal: new THREE.Vector3(),
        scale: 1,
        colour: new THREE.Color(),
        leftS: 0,
      });
    const e = this.impacts[this.nextImpact];
    this.nextImpact = (this.nextImpact + 1) % IMPACTS_MAX;
    e.at.set(hit.x, hit.y, hit.z);
    e.normal.set(hit.nx, hit.ny, hit.nz);
    if (e.normal.lengthSq() < 1e-6) e.normal.copy(UP);
    e.normal.normalize();
    e.scale = radiusM / SHOT_R_M;
    e.colour.copy(this.colours.get(colour));
    e.leftS = IMPACT_S;
    this.shots.count = Math.max(this.shots.count, 1); // so the next drawShots doesn't take the air for empty
  }

  /**
   * A few droplets fly off where a shot stopped: out from the surface `hit` faces and a little along it, falling, in
   * `colour`, `sizeK` the size of a full shot's (an RC toy's are smaller). None for someone who asked for less motion.
   */
  spray(hit: Pick<ShotHit, 'x' | 'y' | 'z' | 'nx' | 'ny' | 'nz'>, colour: string, sizeK = 1) {
    if (this.g.calmMotion.matches) return;
    const { rnd } = this.g;
    _n.set(hit.nx, hit.ny, hit.nz);
    if (_n.lengthSq() < 1e-6) _n.copy(UP);
    _n.normalize();
    for (let k = 0; k < DROPS_PER_HIT; k++) {
      if (this.drops.length < DROPS_MAX)
        this.drops.push({
          at: new THREE.Vector3(),
          v: new THREE.Vector3(),
          colour: new THREE.Color(),
          sizeK: 1,
          lifeS: 0,
          leftS: 0,
        });
      const d = this.drops[this.nextDrop];
      this.nextDrop = (this.nextDrop + 1) % DROPS_MAX;
      d.sizeK = sizeK;
      d.at.set(hit.x, hit.y, hit.z).addScaledVector(_n, DROP_R_M * 2 * sizeK);
      d.v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).multiplyScalar(DROP_SIDE_MS);
      d.v.addScaledVector(_n, DROP_OUT_MS[0] + rnd() * (DROP_OUT_MS[1] - DROP_OUT_MS[0]) - d.v.dot(_n));
      d.v.y = Math.max(0, d.v.y); // off a wall, a car or a person none starts downwards, into the ground below
      d.colour.copy(this.colours.get(colour));
      d.lifeS = d.leftS = DROP_S[0] + rnd() * (DROP_S[1] - DROP_S[0]);
    }
    this.dropMesh.visible = true;
  }

  /**
   * A puff of `sizeM` at (x, y, z), where a shot left going along (dx, dy, dz), a unit vector, in the ammo's `colour`.
   * With less motion it only shrinks away, without swelling or drifting. With `ride`, a point moved every frame (your
   * gun's barrel), it goes along with it for its short life: left in the air, a gun walked or turned into it went
   * through it. `isNear` is your own in first person: at the gun's scale there (viewScale), see-through and quicker gone.
   */
  puff(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    sizeM: number,
    colour: string,
    ride: Readonly<{ x: number; y: number; z: number }> | null = null,
    isNear = false,
  ) {
    if (sizeM <= 0) return;
    const { rnd } = this.g;
    if (this.puffs.length < PUFFS_MAX)
      this.puffs.push({
        at: new THREE.Vector3(),
        dir: new THREE.Vector3(),
        offsets: Array.from({ length: PUFF_BALLS }, () => new THREE.Vector3()),
        sizeM: 0,
        driftK: 1,
        colour: new THREE.Color(),
        leftS: 0,
        lifeS: 0,
        ride: null,
        isNear: false,
      });
    const e = this.puffs[this.nextPuff];
    this.nextPuff = (this.nextPuff + 1) % PUFFS_MAX;
    e.at.set(x, y, z);
    e.dir.set(dx, dy, dz);
    // the first ball at the muzzle, the others a little ahead along the shot's way and to the sides. One that rides with
    // a gun sends none back towards it, and draws each its own size ahead of its place (swellPuffs), clear of the barrel
    for (let i = 0; i < PUFF_BALLS; i++) {
      const o = e.offsets[i]
        .set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1)
        .multiplyScalar(PUFF_SPREAD * (i ? 1 : 0.3));
      o.addScaledVector(e.dir, (ride ? Math.max(0, -o.dot(e.dir)) : 0) + i * PUFF_SPREAD);
    }
    e.ride = ride;
    e.isNear = isNear;
    // the near one shrunk with the gun and its drift with it, as the gun is shrunk to keep out of walls: the picture as
    // at the gun's usual scale
    const nearK = isNear ? this.g.viewScale() : 1;
    e.sizeM = sizeM * nearK;
    e.driftK = isNear ? nearK / VIEW_SCALE : 1;
    e.colour.copy(this.pale(colour));
    e.lifeS = e.leftS = isNear ? PUFF_NEAR_S : PUFF_S;
    (isNear ? this.nearPuffMesh : this.puffMesh).visible = true;
  }

  /**
   * Drops a homing pea's trail along the stretch it flew this frame, from (x0, y0, z0) to (x1, y1, z1): balls a little
   * smaller than its `radiusM`, in its `colour` paled. The last sits where it got to, inside it until it flies on.
   * `bright`: just after it locked onto a new target off a bounce, as big as the pea and paler still, so the new line
   * stands out from the one it came in on and reads as the same pea, by size and lightness, not by hue.
   */
  trail(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    radiusM: number,
    colour: string,
    bright = false,
  ) {
    const n = trailDots(Math.hypot(x1 - x0, y1 - y0, z1 - z0)),
      pale = this.pale(colour, bright);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        e = this.trailPool[this.nextTrailDot];
      this.nextTrailDot = (this.nextTrailDot + 1) % TRAILS_MAX;
      e.at.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t);
      e.radiusM = radiusM * (bright ? TRAIL_BRIGHT_K : TRAIL_K);
      e.colour.copy(pale);
      e.leftS = TRAIL_S;
    }
    this.trailMesh.visible = true;
  }

  // the flash's blades and halos, the paint rings and the chips, on the effects' own clock; each jumps a step at a time,
  // and with less motion asked for a ring shows at its full size and only fades
  private drawCel(dt: number) {
    this.celS += dt;
    if (!this.celWarmed) {
      this.celWarmed = true;
      this.blades.warm();
      for (const { ring } of this.rings) ring.warm();
      for (const { halo } of this.halos) {
        halo.position.copy(WARM_AT);
        halo.material.opacity = 0; // clear: drawn nearer the camera, a halo could reach out of the ground
        halo.visible = true;
      }
      return;
    }
    this.blades.update(this.celS);
    const calm = this.g.calmMotion.matches,
      step = Math.floor(this.celS / STEP_S);
    for (const e of this.rings) {
      const ageS = this.celS - e.bornS,
        lifeS = RING_STEPS * STEP_S;
      e.ring.root.visible = ageS < lifeS;
      if (ageS >= lifeS) continue;
      e.ring.root.scale.setScalar(
        calm ? RING_TO_M : RING_FROM_M + (RING_TO_M - RING_FROM_M) * steppedShare(ageS, RING_STEPS),
      );
      e.ring.opacity = calm ? 1 - ageS / lifeS : 1;
    }
    const dark = this.g.dark();
    for (const h of this.halos) {
      h.halo.visible = Math.floor(h.bornS / STEP_S) === step && this.g.glow();
      if (h.halo.visible) h.halo.material.opacity = glowOpacity(dark, FLASH_HALO_OPACITY[0], FLASH_HALO_OPACITY[1]);
    }
  }

  private fadeTrail(dt: number) {
    const mesh = this.trailMesh;
    if (!mesh.visible) return;
    let n = 0;
    for (const e of this.trailPool) {
      if (e.leftS <= 0) continue;
      e.leftS -= dt;
      const r = (this.atLeastPx(e.radiusM, e.at.x, e.at.y, e.at.z) * Math.max(0, e.leftS)) / TRAIL_S;
      if (r <= 0.0005) continue;
      mesh.setMatrixAt(n, _m.makeScale(r, r, r).setPosition(e.at));
      mesh.setColorAt(n++, e.colour);
    }
    mesh.count = n;
    mesh.visible = n > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  private swellPuffs(dt: number) {
    const { puffMesh, nearPuffMesh } = this;
    if (!puffMesh.visible && !nearPuffMesh.visible) return;
    const calm = this.g.calmMotion.matches;
    let n = 0,
      nNear = 0;
    for (const e of this.puffs) {
      if (e.leftS <= 0) continue;
      e.leftS -= dt;
      const t = 1 - Math.max(0, e.leftS) / e.lifeS,
        // swells fast to its size and shrinks away; with less motion it only shrinks
        k = calm ? 1 - t : Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.15)) * (1 - t * 0.5),
        drift = calm ? 0 : PUFF_DRIFT_MS * t * e.lifeS * e.driftK,
        mesh = e.isNear ? nearPuffMesh : puffMesh;
      if (e.ride) e.at.set(e.ride.x, e.ride.y, e.ride.z);
      for (let i = 0; i < PUFF_BALLS; i++) {
        const r = e.sizeM * k * (i ? 0.7 : 1);
        if (r <= 0.001) continue;
        // riding with a gun, its own radius ahead of its place, so the ball's back is at the muzzle and not over the barrel
        _p.copy(e.at)
          .addScaledVector(e.offsets[i], e.sizeM)
          .addScaledVector(e.dir, e.ride ? drift + r : drift);
        const at = e.isNear ? nNear++ : n++;
        mesh.setMatrixAt(at, _m.makeScale(r, r, r).setPosition(_p));
        mesh.setColorAt(at, e.colour);
      }
    }
    ShotFx.finishPuffs(puffMesh, n);
    ShotFx.finishPuffs(nearPuffMesh, nNear);
  }

  private static finishPuffs(mesh: THREE.InstancedMesh, count: number) {
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  private flyDrops(dt: number) {
    if (!this.dropMesh.visible) return;
    let n = 0;
    for (const d of this.drops) {
      if (d.leftS <= 0) continue;
      d.leftS -= dt;
      d.v.y -= DROP_GRAVITY_MS2 * dt;
      d.at.addScaledVector(d.v, dt);
      const k = Math.max(0, d.leftS / d.lifeS) * d.sizeK; // shrinks away as it goes
      this.dropMesh.setMatrixAt(n, _m.makeScale(k, k, k).setPosition(d.at));
      this.dropMesh.setColorAt(n++, d.colour);
    }
    this.dropMesh.count = n;
    this.dropMesh.visible = n > 0;
    this.dropMesh.instanceMatrix.needsUpdate = true;
    if (this.dropMesh.instanceColor) this.dropMesh.instanceColor.needsUpdate = true;
  }

  // a splat just left starts small and grows to its size, quick at first: `index` in the splats' mesh, or a mesh of its own
  private pop(index: number, mesh: THREE.Mesh | null, at: THREE.Vector3, turn: THREE.Quaternion, full: THREE.Vector3) {
    if (this.g.calmMotion.matches) return;
    if (this.pops.length < POPS_MAX)
      this.pops.push({
        index: -1,
        mesh: null,
        at: new THREE.Vector3(),
        turn: new THREE.Quaternion(),
        full: new THREE.Vector3(),
        leftS: 0,
      });
    const e = this.pops[this.nextPop];
    this.nextPop = (this.nextPop + 1) % POPS_MAX;
    if (e.leftS > 0) this.sizeSplat(e, 1); // the oldest, still growing, is finished at once
    e.index = index;
    e.mesh = mesh;
    e.at.copy(at);
    e.turn.copy(turn);
    e.full.copy(full);
    e.leftS = POP_S;
    this.sizeSplat(e, POP_FROM);
  }

  private growSplats(dt: number) {
    for (const e of this.pops) {
      if (e.leftS <= 0) continue;
      e.leftS -= dt;
      const t = Math.min(1, 1 - e.leftS / POP_S);
      this.sizeSplat(e, e.leftS <= 0 ? 1 : POP_FROM + (1 - POP_FROM) * (1 - (1 - t) ** 3));
    }
  }

  // a growing splat at share k of its size
  private sizeSplat(e: Pop, k: number) {
    _grow.copy(e.full).multiplyScalar(k);
    if (e.mesh) {
      e.mesh.scale.copy(_grow);
      return;
    }
    this.splats.setMatrixAt(e.index, _m.compose(e.at, e.turn, _grow));
    this.splats.instanceMatrix.needsUpdate = true;
  }

  /**
   * Draws a throw's arc: `n` points, x, y, z after each other in `points`, as a dotted line, and a ring of `ringM`
   * metres on the ground where it ends. n = 0 hides it.
   */
  drawArc(points: readonly number[], n: number, ringM: number) {
    if (!n && !this.arc.count) return;
    const dots = Math.min(n, ARC_MAX);
    for (let i = 0; i < dots; i++)
      this.arc.setMatrixAt(i, _m.makeTranslation(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]));
    this.arc.count = dots;
    this.arc.instanceMatrix.needsUpdate = true;
    this.arcEnd.visible = n > 0;
    if (n > 0) {
      this.arcEnd.position.set(points[(n - 1) * 3], points[(n - 1) * 3 + 1] + LIFT_M * 2, points[(n - 1) * 3 + 2]);
      this.arcEnd.scale.setScalar(ringM);
    }
  }

  /** Draws Entrahaken's line from `from` to `to` (world, m), or takes it away (from null). */
  drawHookLine(from: { x: number; y: number; z: number } | null, to: { x: number; y: number; z: number }) {
    const line = this.hookLine;
    line.visible = !!from;
    if (!from) return;
    const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    line.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    line.scale.set(1, 1, Math.max(length, 0.01));
    line.lookAt(to.x, to.y, to.z);
  }

  /** Puts a placeholder gun in a hand: `arm` is the hand's frame (models.ts's Person), measured down the arm from its
   * shoulder, so the gun points the way the forearm does. */
  giveGun(arm: THREE.Object3D) {
    arm.add(this.gun);
  }

  /** Puts the gun away, out of sight, or draws it again. */
  holsterGun(away: boolean) {
    this.isGunAway = away;
    this.gun.visible = !away && !this.gunLook;
    if (this.gunLook) this.gunLook.model.visible = !away;
  }

  /**
   * Draws the gun in the hand as `look`'s model instead of the placeholder box, or as the box again (null). Its model
   * isn't freed here, and is moved onto the arm, so a model is one holder's.
   */
  lookGun(look: GunLook | null) {
    if (look === this.gunLook) return;
    this.gunLook?.model.removeFromParent();
    this.gunLook = look;
    if (look) {
      this.gun.parent?.add(look.model);
      // on the box's layers: first person moves the body and its gun to a layer of their own every frame, but only
      // what is on the arm as it ends, so a model taken off meanwhile would come back on that layer, unseen
      look.model.traverse(o => {
        o.layers.mask = this.gun.layers.mask;
      });
    }
    this.holsterGun(this.isGunAway);
    this.kickGun(this.gunBackM);
  }

  /** The gun's length and thickness (m), for the weapon held. */
  sizeGun(lengthM: number, thickM: number) {
    this.gunLengthM = lengthM;
    this.gunThickM = thickM;
    this.gun.scale.set(thickM, lengthM, thickM);
    this.kickGun(0);
  }

  /** The gun jerked `backM` metres back along the arm, towards the shoulder, by a shot's recoil; 0 in the hand. */
  kickGun(backM: number) {
    this.gunBackM = backM;
    // on top of the hand when the arm is raised (the arm's -z is up then), so it shows over the arm from behind
    const stockY = -ARM_M + GUN_BEHIND_HAND_M + backM,
      onTopZ = -(ARM_HALF_THICK_M + this.gunThickM / 2);
    this.gun.position.set(0, stockY - this.gunLengthM / 2, onTopZ);
    const look = this.gunLook;
    if (!look) return;
    // held by its grip in the fist: the model's origin is the hand's front, at the arm's end
    if (look.hold === GunHold.GRIP) look.model.position.set(0, -ARM_M + backM, 0);
    else look.model.position.set(0, stockY, onTopZ);
  }

  /** Where the gun's far end is, as a distance from the shoulder along the arm (m): a muzzle puff goes there. */
  get gunReachM() {
    const muzzle = this.gunLook?.muzzleM;
    return muzzle ? ARM_M - muzzle[1] : ARM_M + this.gunLengthM - GUN_BEHIND_HAND_M;
  }

  /** How far above the arm's middle the barrel runs (m), up while the arm aims: a muzzle puff goes up there too. */
  get gunAboveArmM() {
    const muzzle = this.gunLook?.muzzleM;
    return muzzle ? -muzzle[2] : ARM_HALF_THICK_M + this.gunThickM / 2;
  }

  /** Draws the fotanglar that lie on the ground. Call it when the list changes. */
  drawSpikes(spikes: readonly { x: number; y: number; z: number; turn: number }[]) {
    const n = Math.min(spikes.length, SPIKES_MAX);
    for (let i = 0; i < n; i++) {
      const s = spikes[i];
      _q.setFromAxisAngle(UP, s.turn * Math.PI * 2);
      this.spikes.setMatrixAt(i, _m.compose(_p.set(s.x, s.y + SPIKE_M * 0.6, s.z), _q, _s.set(1, 1, 1)));
    }
    this.spikes.count = n;
    this.spikes.instanceMatrix.needsUpdate = true;
  }

  /**
   * A shot leaves the muzzle at (x, y, z) along (dx, dy, dz), a unit vector: five hot blades fanned round the barrel's
   * axis for a step, and a halo when the glow setting is on. Not for your own shot in first person, where the gun is
   * drawn at the view's scale over the world.
   */
  flash(x: number, y: number, z: number, dx: number, dy: number, dz: number) {
    _n.set(dx, dy, dz);
    _side.set(-dz, 0, dx);
    if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0); // straight up or down: any side will do
    _side.normalize();
    _up.crossVectors(_side, _n);
    const twist = this.g.rnd() * Math.PI * 2;
    for (let i = 0; i < FLASH_BLADES; i++) {
      const a = twist + (i / FLASH_BLADES) * Math.PI * 2,
        off = Math.sin(FLASH_FAN_RAD),
        on = Math.cos(FLASH_FAN_RAD);
      _dir
        .copy(_n)
        .multiplyScalar(on)
        .addScaledVector(_side, Math.cos(a) * off)
        .addScaledVector(_up, Math.sin(a) * off);
      this.blades.add(
        this.celS,
        x,
        y,
        z,
        _dir.x,
        _dir.y,
        _dir.z,
        FLASH_LEN_M,
        FLASH_THICK_M,
        1,
        i % 2 ? HOT_ORANGE : HOT_WHITE,
      );
    }
    if (!this.g.glow()) return;
    const h = this.halos[this.nextHalo];
    this.nextHalo = (this.nextHalo + 1) % HALOS_MAX;
    h.bornS = this.celS;
    h.halo.position.set(x + dx * FLASH_HALO_M * 0.3, y + dy * FLASH_HALO_M * 0.3, z + dz * FLASH_HALO_M * 0.3);
    h.halo.scale.setScalar(FLASH_HALO_M);
  }

  /**
   * A shot stopped on the ground or a wall: a paint ball throws a ring of its `colour` out of its splat, and a `hard`
   * round (one that damages) throws three small hot chips off its soot mark instead.
   */
  celImpact(hit: Pick<ShotHit, 'x' | 'y' | 'z' | 'nx' | 'ny' | 'nz'>, colour: string, hard: boolean) {
    if (hard) {
      _n.set(hit.nx, hit.ny, hit.nz);
      _side.set(-hit.nz, 0, hit.nx);
      if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0);
      _side.normalize();
      _up.crossVectors(_side, _n);
      for (let i = 0; i < CHIPS; i++) {
        const a = this.g.rnd() * Math.PI * 2,
          off = Math.sin(CHIP_FAN_RAD * (0.5 + this.g.rnd() * 0.5)),
          on = Math.sqrt(1 - off * off);
        _dir
          .copy(_n)
          .multiplyScalar(on)
          .addScaledVector(_side, Math.cos(a) * off)
          .addScaledVector(_up, Math.sin(a) * off);
        const len = CHIP_LEN_M[0] + this.g.rnd() * (CHIP_LEN_M[1] - CHIP_LEN_M[0]);
        this.blades.add(
          this.celS,
          hit.x,
          hit.y,
          hit.z,
          _dir.x,
          _dir.y,
          _dir.z,
          len,
          CHIP_THICK_M,
          CHIP_STEPS,
          CHIP_COLOURS,
        );
      }
      return;
    }
    const e = this.rings[this.nextRing];
    this.nextRing = (this.nextRing + 1) % RINGS_MAX;
    const ring: CelRing = e.ring;
    e.bornS = this.celS;
    ring.tint(0, this.colours.get(colour));
    ring.root.position.set(hit.x + hit.nx * LIFT_M, hit.y + hit.ny * LIFT_M, hit.z + hit.nz * LIFT_M);
    ring.root.quaternion.setFromUnitVectors(Z, _n.set(hit.nx, hit.ny, hit.nz));
  }

  /** Leaves a splat of radius `r` (m) where a shot hit the ground or a wall; `turn` (0..1) turns it, so no two look the same. */
  splat(hit: Pick<ShotHit, 'kind' | 'x' | 'y' | 'z' | 'nx' | 'ny' | 'nz'>, r: number, colour: string, turn: number) {
    _n.set(hit.nx, hit.ny, hit.nz);
    if (hit.kind === HitKind.GROUND) {
      const { groundAt } = this.g,
        d = SLOPE_STEP_M;
      _n.set(
        groundAt(hit.x - d, hit.z) - groundAt(hit.x + d, hit.z),
        2 * d,
        groundAt(hit.x, hit.z - d) - groundAt(hit.x, hit.z + d),
      ).normalize();
    }
    this.place(hit, r, turn);
    const i = this.next;
    this.next = (this.next + 1) % this.splats.instanceMatrix.count;
    this.splats.setMatrixAt(i, _m);
    this.splats.setColorAt(i, this.colours.get(colour));
    this.splats.count = Math.min(this.splats.count + 1, this.splats.instanceMatrix.count);
    this.splats.instanceMatrix.needsUpdate = true;
    if (this.splats.instanceColor) this.splats.instanceColor.needsUpdate = true;
    this.splatted++;
    this.pop(i, null, _p, _q, _s);
  }

  // _m: a quad of radius r at the hit, facing along _n and turned about it
  private place(at: { x: number; y: number; z: number }, r: number, turn: number) {
    _q.setFromUnitVectors(Z, _n).multiply(_spin.setFromAxisAngle(Z, turn * Math.PI * 2));
    _p.set(at.x, at.y, at.z).addScaledVector(_n, LIFT_M);
    _m.compose(_p, _q, _s.set(r * 2, r * 2, 1));
  }

  /** Leaves a splat on something that moves, a car's mesh: it goes where the car goes. */
  splatOn(
    target: THREE.Object3D,
    hit: Pick<ShotHit, 'x' | 'y' | 'z' | 'nx' | 'ny' | 'nz'>,
    r: number,
    colour: string,
    turn: number,
  ) {
    _n.set(hit.nx, hit.ny, hit.nz);
    this.place(hit, r, turn);
    const mesh = this.stick(colour);
    _m.decompose(mesh.position, mesh.quaternion, mesh.scale);
    mesh.updateMatrixWorld();
    target.updateWorldMatrix(true, false);
    target.attach(mesh); // keeps it where it is in the world, as the target's child
    this.pop(-1, mesh, mesh.position, mesh.quaternion, mesh.scale);
  }

  /**
   * Leaves a splat on one of the boxes someone lying down is drawn with, on the face nearest where the shot met them,
   * as on a standing person's: no bigger than fits that face
   */
  splatOnBox(part: SplatBox, hit: Pick<ShotHit, 'x' | 'y' | 'z'>, r: number, colour: string, turn: number) {
    const { box } = part;
    if (!box) return;
    box.updateWorldMatrix(true, false);
    const p = box.worldToLocal(_p.set(hit.x, hit.y, hit.z)),
      kx = Math.abs(p.x) / part.halfX,
      ky = Math.abs(p.y) / part.halfY,
      kz = Math.abs(p.z) / part.halfZ,
      scale = box.scale.x || 1;
    const mesh = this.stick(colour),
      lift = LIFT_M / scale;
    p.set(
      THREE.MathUtils.clamp(p.x, -part.halfX, part.halfX),
      THREE.MathUtils.clamp(p.y, -part.halfY, part.halfY),
      THREE.MathUtils.clamp(p.z, -part.halfZ, part.halfZ),
    );
    if (kx >= ky && kx >= kz) _n.set(Math.sign(p.x) || 1, 0, 0);
    else if (ky >= kz) _n.set(0, Math.sign(p.y) || 1, 0);
    else _n.set(0, 0, Math.sign(p.z) || 1);
    // on the face: its own coordinate at the face, the others where the shot met it
    if (_n.x) p.x = _n.x * part.halfX;
    else if (_n.y) p.y = _n.y > 0 ? part.topY : -part.halfY;
    else p.z = _n.z * part.halfZ;
    mesh.position.copy(p).addScaledVector(_n, lift);
    mesh.quaternion.setFromUnitVectors(Z, _n).multiply(_spin.setFromAxisAngle(Z, turn * Math.PI * 2));
    mesh.scale.setScalar((Math.min(r, part.isHead ? HEAD_SPLAT_MAX_M : BODY_SPLAT_MAX_M) * 2) / scale);
    box.add(mesh);
    this.pop(-1, mesh, mesh.position, mesh.quaternion, mesh.scale);
  }

  /** Leaves a splat on a person's body, on the side the shot came from: (dx, dz) is the way the shot flew, `y` its height. */
  splatOnPerson(
    person: THREE.Object3D,
    dx: number,
    dz: number,
    y: number,
    r: number,
    colour: string,
    turn: number,
    isHead = false, // a headshot: on the head, not the body
  ) {
    person.updateWorldMatrix(true, false);
    // the way back to the shooter, in the person's own axes
    _n.set(-dx, 0, -dz).transformDirection(_m.copy(person.matrixWorld).invert());
    const up = THREE.MathUtils.clamp(
        _p.set(person.position.x, y, person.position.z).applyMatrix4(_m).y,
        isHead ? HEAD_LOW_M : BODY_LOW_M,
        isHead ? HEAD_HIGH_M : BODY_HIGH_M,
      ),
      halfDepth = isHead ? HEAD_SPLAT_OUT_M : BODY_HALF_DEPTH_M,
      halfWidth = isHead ? HEAD_SPLAT_OUT_M : BODY_HALF_WIDTH_M;
    const mesh = this.stick(colour);
    if (Math.abs(_n.z) >= Math.abs(_n.x)) {
      mesh.position.set(0, up, Math.sign(_n.z) * halfDepth);
      _n.set(0, 0, Math.sign(_n.z) || 1);
    } else {
      mesh.position.set(Math.sign(_n.x) * halfWidth, up, 0);
      _n.set(Math.sign(_n.x), 0, 0);
    }
    mesh.quaternion.setFromUnitVectors(Z, _n).multiply(_spin.setFromAxisAngle(Z, turn * Math.PI * 2));
    mesh.scale.setScalar(Math.min(r, isHead ? HEAD_SPLAT_MAX_M : BODY_SPLAT_MAX_M) * 2);
    person.add(mesh);
    this.pop(-1, mesh, mesh.position, mesh.quaternion, mesh.scale);
  }

  private shown(o: THREE.Object3D) {
    for (let p = o.parent; p; p = p.parent) if (p === this.g.scene) return true;
    return false;
  }

  // a splat mesh of its own, taking the oldest one's place when there are too many
  private stick(colour: string) {
    let material = this.stuckMats.get(colour);
    if (!material) {
      material = this.splatMaterial(STUCK_SPLAT_PULL, colour);
      this.stuckMats.set(colour, material);
    }
    // those on a person or a car that has left the scene go first, so they hold neither a slot nor the dead mesh
    let kept = 0;
    for (const old of this.stuck) {
      if (this.shown(old)) this.stuck[kept++] = old;
      else old.removeFromParent();
    }
    this.stuck.length = kept;
    if (this.stuck.length >= this.stuckMax) this.stuck.shift()!.removeFromParent();
    const mesh = new THREE.Mesh(this.quad, material);
    // a later one over an earlier one, all under the ink
    mesh.renderOrder = SPLAT_ORDER + (0.5 * (this.splatted % STUCK_ORDERS)) / STUCK_ORDERS;
    this.stuck.push(mesh);
    this.splatted++;
    return mesh;
  }

  /**
   * Moves the camera `k` of the way (0..1) from where the game put it to (x, y, z), looking at (lx, ly, lz), with the
   * field of view `zoom` times the usual at k = 1. Call it every frame, after the game's camera is placed; k = 0 only
   * leaves the field of view as the game set it.
   */
  aimCamera(k: number, x: number, y: number, z: number, lx: number, ly: number, lz: number, zoom: number) {
    const { camera } = this.g,
      fov = camera.fov * (1 + (zoom - 1) * k); // the angle the game set this frame, which widens with speed
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (k <= 0) return;
    _spin.setFromRotationMatrix(_m.lookAt(_p.set(x, y, z), _n.set(lx, ly, lz), UP));
    // the shake goes with the aim, after its direction: the camera already has it, so the view jolts all the way in
    const { jolt } = this.g;
    camera.position.lerp(_p.set(x + jolt.x, y + jolt.y, z + jolt.z), k);
    camera.quaternion.slerp(_spin, k);
  }

  /**
   * A shot's kick and a hit's punch on the camera, after aimCamera: the view tipped up by `upRad` and turned `sideRad`
   * (right for more than 0), and the field of view narrowed by the share `punch`. The camera is placed again every frame,
   * so nothing builds up.
   */
  kickView(upRad: number, sideRad: number, punch: number) {
    const { camera } = this.g,
      turns = upRad !== 0 || sideRad !== 0,
      punches = punch > 0.0005;
    this.isKicked = turns || punches;
    if (!this.isKicked) return;
    this.restQuat.copy(camera.quaternion);
    this.restFov = camera.fov;
    if (turns) {
      // through a scope the view is narrower, so the kick is too: the same share of the picture as without one
      const k = camera.fov / this.fov;
      camera.rotateX(upRad * k);
      camera.rotateY(-sideRad * k);
    }
    if (punches) {
      camera.fov *= 1 - punch;
      camera.updateProjectionMatrix();
    }
  }

  // puts the camera as it was before the kick (rest), or back as kicked
  private unkick(rest: boolean) {
    const { camera } = this.g;
    if (rest) {
      this.kickedQuat.copy(camera.quaternion);
      this.kickedFov = camera.fov;
      camera.quaternion.copy(this.restQuat);
      camera.fov = this.restFov;
    } else {
      camera.quaternion.copy(this.kickedQuat);
      camera.fov = this.kickedFov;
    }
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
  }

  /** The field of view through a scope that magnifies `times`, as a share of the usual: `zoom` for aimCamera. */
  magnified(times: number) {
    const half = THREE.MathUtils.degToRad(this.fov / 2);
    return Math.atan(Math.tan(half) / times) / half;
  }

  /**
   * The line of sight through a point on screen: `ndcY` is how far above the middle it is, as a share of half the
   * screen's height. Writes where it starts (the camera) and its direction, a unit vector, to `out`.
   */
  sightLine(ndcY: number, out: { x: number; y: number; z: number; dx: number; dy: number; dz: number }) {
    const { camera } = this.g;
    if (this.isKicked) this.unkick(true);
    _p.set(0, ndcY, 0.5).unproject(camera).sub(camera.position).normalize();
    if (this.isKicked) this.unkick(false);
    out.x = camera.position.x;
    out.y = camera.position.y;
    out.z = camera.position.z;
    out.dx = _p.x;
    out.dy = _p.y;
    out.dz = _p.z;
    return out;
  }
}

// one splat shape, white on clear: a blob with lobes around it and a few drops flung further out
function splatTexture(rnd: () => number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEX_PX;
  const ctx = canvas.getContext('2d')!,
    mid = TEX_PX / 2,
    dots: [number, number, number][] = [];
  const dot = (x: number, y: number, r: number) => dots.push([x, y, r]);
  dot(mid, mid, TEX_PX * 0.24);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + rnd() * 0.4,
      reach = TEX_PX * (0.2 + rnd() * 0.13);
    dot(mid + Math.cos(a) * reach, mid + Math.sin(a) * reach, TEX_PX * (0.05 + rnd() * 0.07));
  }
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2,
      reach = TEX_PX * (0.36 + rnd() * 0.1);
    dot(mid + Math.cos(a) * reach, mid + Math.sin(a) * reach, TEX_PX * (0.012 + rnd() * 0.025));
  }
  // the ink edge (docs/plans/cel-fx.md): every dot drawn a little bigger in ink first, then in white over it. The splat's
  // colour tints the white and leaves the ink dark, so each splat keeps its edge whatever its paint
  const fill = (colour: string, grow: number) => {
    ctx.fillStyle = colour;
    for (const [x, y, r] of dots) {
      ctx.beginPath();
      ctx.arc(x, y, r + grow, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  fill(`#${INK_COLOR.toString(16).padStart(6, '0')}`, SPLAT_INK_PX); // the ink as written: a canvas is sRGB
  fill('#fff', 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
