// The camera: it circles the village behind the intro, follows you on foot, and swings in behind the car while you
// drive; a crash shakes it. The sun's shadow and the sky dome follow it.
// Moved from src/game/main.ts (#177); main.ts passes in the camera, the sun, the sky and the shared view state.
import type * as THREE from 'three';
import type { ToyCamera } from '#game/rc-lab';
import type { RideView } from '#game/sim/riding';
import { SHOWROOM_CAMERA_FROM_NOSE_RAD, SHOWROOM_PITCH_DEFAULT_RAD } from '#game/sim/showroom-views';
import { topSpeedOf } from '#game/sim/upgrades';
import type { GameState, ViewState } from '#game/state';
import { clamp, wrap } from '#world/math';
import { clampIntoRoom, depthInRoom, type Room } from '#world/rooms';
import type { Sky } from './sky';
import { CAMERA_FOV_DEG, SUN_DIR } from './stage';
import { SHADOW_SUN_M, shadowFocus, steadyShadowCentre } from './sun-shadow';

type Point = { x: number; z: number };
const _focus = { x: 0, y: 0, z: 0 }; // where the shadow box would go, before steadyShadowCentre: no allocation per frame
const _feet = { x: 0, y: 0, z: 0 }; // where the player stands, for the shadow's pivot: no allocation per frame
const _inRoom = { x: 0, y: 0, z: 0 }; // where the camera would be, clamped into the room you are in (keepInRoom): no allocation per frame

/** the camera layer the garage draws on, the showroom, the car on the lift and the lights (render/showroom.ts). */
export const SHOWROOM_LAYER = 1;

// camera shake on a crash: a jolt that dies away, bigger for a harder hit; none with reduced motion
const SHAKE_S = 0.45,
  SHAKE_MIN_M = 0.08,
  SHAKE_MAX_M = 0.5,
  SHAKE_PER_DMG_M = 1 / 150; // s it lasts; camera offset (m) at the smallest and largest hit, and per point of car damage
/** the camera's closest zoom (#208), times the normal camera distance; zooming in past it enters first person, or the driver's seat in a car */
export const ZOOM_MIN = 0.6;
export const ZOOM_MAX = 2; // and its furthest
// looking from your own eyes, in first person and through the weapons' aim: both use these, so the view
// doesn't jump as you start or stop aiming
/** the eye, above your feet: the head's middle is 1.62 m up (models.ts) */
export const EYE_M = 1.6;
/** rad up or down from level */
export const LOOK_PITCH_MAX_RAD = 1.25;
/** how far the game's camera behind you looks down, from just above level to steeply down, as the look keeps it (rad) */
export const CAM_PITCH_MIN_RAD = 0.06,
  CAM_PITCH_MAX_RAD = 1.25;
/**
 * On foot the look goes on past CAM_PITCH_MIN_RAD, up to this far above level (rad; negative, as the pitch is down), so a
 * shot or Entrahaken's hook from the hip can go up at a roof or a tree: about 34°, with your head still at the bottom of
 * the picture. Aiming over the shoulder goes higher (LOOK_PITCH_MAX_RAD). In a car the camera stays above level
 */
export const CAM_PITCH_UP_MIN_RAD = -0.6;
// looking up on foot, the camera comes down behind you to this pitch (rad) at most, and no more than this far (m) below
// where it looks from level, however far you've zoomed out, so it stays well off the floor or roof you stand on; it
// turns up about itself for the rest; it comes in by this share of its distance at the top of the look, so more of you
// stays in the picture; and its view turns up no further than this (rad above level)
const LOOK_UP_ORBIT_RAD = -0.1,
  LOOK_UP_DROP_M = 0.45,
  LOOK_UP_IN = 0.3,
  LOOK_UP_VIEW_MAX_RAD = 1.3;
/**
 * m an eye stays above the water's surface at least, while you wade or aim over the water: clear of first person's
 * 0.1 m near plane even looking steeply down, so the surface isn't cut away and the lake bed seen through it
 */
export const EYE_ABOVE_WATER_M = 0.3;
/** rad per pixel of look, as the game's own camera turns and tilts */
export const LOOK_YAW_K = 0.006,
  LOOK_PITCH_K = 0.004;
// the car camera's field of view widens with speed, so top speed reads as fast; the widening is the share of top speed, eased in
const FOV_TOP_ADD_DEG = 12; // at top speed the view is about 70°
const FOV_K = 3; // 1/s: how fast the view angle follows the speed, so a crash or getting out doesn't snap it: 90% in about 0.75 s
const RISE_K = 5; // 1/s: how fast the camera follows a new height under your feet (a car's roof, #451): 90% in about 0.45 s
const HOP_FOLLOW = 0.3; // share of a hop's height the camera lifts with: some life in a jump, without the view bobbing
// above this over what you stand on, the camera follows all of the rest (#1531): a hop, even Conny's 1.1 m, only lifts it a
// share, but a hover, a fart boost or a run up a wall would otherwise carry you out of the top of the picture
const HOP_HIGH_M = 1.2;
// 1/s: how fast the camera comes down under a roof over you, a petrol station's (#798), and how far under it the camera stays (m)
const CEILING_K = 12,
  CEILING_CLEAR_M = 0.5;
// on foot, the camera tilts up its arc while a deck (a jetty) stands between it and you in the water (#2806): far enough
// for the line to your shoulders, SHOULDERS_M over a grown-up's feet, to pass DECK_CLEAR_M over the deck's near edge; 1/s it
// eases. Swimming (#92), your shoulders are at the surface
const SHOULDERS_M = 1.3,
  DECK_CLEAR_M = 0.1,
  DECK_TILT_K = 5, // 90% in about 0.45 s, as RISE_K
  DECK_TILT_MAX_RAD_S = 1.2; // and no faster than this: 7.4 m/s at the camera's 6.2 m, about as fast as a dive falls
const TOWER_CHECK_SHARES = [0, 0.5, 1] as const; // untilted, halfway, fully tilted
/** how far a toy's camera turns from the toy towards its guns' cross, by angle: halfway, both as far from the middle */
const TOY_AIM_SHARE = 0.5;
/** m: the near plane while the camera follows a toy you steer by remote, as close as first person's */
const TOY_NEAR_M = 0.1;
// in a room (#2924): the camera follows this close (m, times the zoom), its near plane comes in from the outdoor 0.8 m,
// and it stays this far inside the walls, floor and ceiling (m), more than the near plane's corners reach from the
// camera at 0.2 m: 0.3 m on a 16:9 screen, 0.36 m on a 21:9 one
const ROOM_FOLLOW_M = 2.5,
  ROOM_NEAR_M = 0.2,
  ROOM_CLEAR_M = 0.4;
/**
 * m: the camera is clamped into a room only once you are ROOM_COME_IN_FROM_M inside its walls, and fully this much further
 * in. Nearer the wall, as in the doorway, the clamp would put it ahead of you, looking back. The clamp is full by 0.48 m,
 * short of the 0.5 m your centre can come to a wall (player.ts WALL_R_M), so with your back to one the camera is all the
 * way in; any later, and it would stand out past the wall, behind it. From ROOM_COME_IN_FROM_M up to ROOM_CLEAR_M the
 * clamped spot is at most 0.12 m ahead of you and weighted low, so the camera still stays behind you in a doorway
 */
const ROOM_COME_IN_FROM_M = 0.28,
  ROOM_COME_IN_M = 0.2;
/** s: how long the camera takes to come in to ROOM_FOLLOW_M through a door, and to go back out to FOOT_FOLLOW_M */
const ROOM_EASE_S = 0.25;
/** m: once in a room, the camera keeps to it until you are this far out of its box: past a doorway's depth, so standing in the door doesn't flip it every frame */
const ROOM_KEEP_M = 0.5;
/** m: how far behind you the camera follows on foot, outdoors (times the zoom) */
const FOOT_FOLLOW_M = 6.2;

/** What the camera reads from the rest of the game. The getters are read every frame. */
export interface CameraRigDeps {
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  skyDome: Sky;
  game: Pick<GameState, 'started' | 'inCar' | 'pcar' | 'ride'>;
  /** how to follow what you ride that isn't a car (a horse, lab horses): null in a car or on foot */
  rideView(): RideView | null;
  view: ViewState;
  readonly dragging: boolean; // looking around by touch: the view doesn't swing back ahead meanwhile
  readonly inside: boolean; // in a safehouse: the camera pulls back
  groundAt(x: number, z: number): number;
  heightAt(x: number, z: number): number; // the terrain, which the camera stays above
  rnd(): number; // the shake's own stream, shared with the smoke, since both roll every frame
  calmMotion: { readonly matches: boolean }; // prefers-reduced-motion
  readonly sunIntensity: number; // the sun's intensity for the time of day under a clear sky (Daylight.sunIntensity)
  readonly showroom?: boolean; // the garage is open (#3); the camera stands still off the car, in the showroom's layer
  readonly showroomPitch?: number | null; // the pitch the open shelf's view wants (rad), null once a drag took the camera
  readonly showroomCar?: Readonly<{ height: number; length: number }>; // the car on the turntable (m), 0 until measured (render/showroom.ts)
  readonly posing?: boolean; // the character builder is open (#18): on foot, the camera comes in close to look at you
  readonly toy?: ToyCamera | null; // the toy you steer by remote: the camera follows it, and T is where it is drawn
  roofTopAt?(x: number, z: number): number; // the highest roof over a spot (m), -Infinity where there is none: a toy's camera stays over it
  ceilingAt?(x: number, z: number): number; // the underside of a roof you can go under (m), Infinity where there is none: the camera stays under it with you
  /** how steeply a line from a point on you out towards the camera must climb over the decks in its way (Decks.slopeOver) */
  slopeOver?(px: number, py: number, pz: number, cx: number, cz: number, clear: number): number;
  waterLevelAt?(x: number, z: number): number; // the water's surface (m), -Infinity off water: a swimmer's shoulders are there
  readonly swimming?: boolean; // afloat in deep water (player.swimming, #92): your shoulders are at the surface
  readonly bodySizeK?: number; // your body's size beside a grown-up's (lillebror's is smaller): where your shoulders are
  towerTopAt?(x: number, z: number): number; // the diving tower's top over a spot (m), -Infinity off it: the tilt lifts no camera through its boards
  /** the room you are in on foot (world/rooms.ts), at a height `y` (m, the terrain's), its box grown by `marginM` (m), or null: the camera comes in close and stays inside it */
  roomAt?(x: number, z: number, y: number, marginM: number): Room | null;
  /** a fixed shot on foot: the camera stands at `from` and looks at `to` (the salon's barber chair, at your face in its mirror), or null */
  readonly shot?: { readonly from: Point3; readonly to: Point3 } | null;
}
type Point3 = { readonly x: number; readonly y: number; readonly z: number };
const SHOWROOM_DIST_M = 7, // off a Volvo 240, 4.82 m long: the car the framing was tuned on
  SHOWROOM_LOOK_M = -0.4, // aims under the car, which lifts it in the frame, above the stats at the bottom
  SHOWROOM_REF_LENGTH_M = 4.82,
  SHOWROOM_REF_HEIGHT_M = 1.56, // the Volvo as measured, roof and mirrors
  SHOWROOM_HEADROOM_M = 1.9, // how tall a car the frame takes at 7 m with room to spare under the tabs
  SHOWROOM_FIT_MIN = 0.85, // a small car comes a little closer, but not so close that the camera looks down on its roof
  // the camera stays inside the room up to here: tilted all the way up (0.5 rad, main.ts) it stands 1.5 + 11.2 × sin 0.5 =
  // 6.9 m up, under the 7 m ceiling, and 11 m out, inside its 15 m wall (render/showroom.ts). The tractor is about 1.45
  SHOWROOM_FIT_MAX = 1.6,
  SHOWROOM_PITCH = SHOWROOM_PITCH_DEFAULT_RAD, // dragging up and down tilts it a little from here (main.ts)
  SHOWROOM_PITCH_EASE_PER_S = 6; // how fast the camera tilts to a shelf's view (#1786)
/**
 * Where the garage's camera stands off the car on the lift (rad, added to Car.h); render/showroom.ts sets its props across the car from it.
 * The shelves' views (sim/showroom-views.ts) turned half a round, so the views and the camera can't drift apart.
 */
export const SHOWROOM_SIDE = SHOWROOM_CAMERA_FROM_NOSE_RAD - Math.PI; // off the car's right front, as it stood when the garage opened: its paint, rims and nose
const RIDE_FOLLOW_PER_S = 4; // on a horse, the camera turns after it at this rate (1/s); how far behind is the ride's own (RideView)
// the character builder's camera: dragging circles you and the wheel zooms, as on foot, but from closer in; zoomed all the
// way in (ZOOM_MIN) it stands 1.8 m off and aims at your face, and from 4.5 m out at your middle, so all of you is in view
const POSE_DIST_M = 3,
  POSE_FACE_DIST_M = 1.8,
  POSE_BODY_DIST_M = 4.5,
  POSE_FACE_Y_M = 1.6,
  POSE_BODY_Y_M = 1;

/** Places the camera every frame; `shake` jolts it after a crash. */
export class CameraRig {
  private readonly g: CameraRigDeps;
  private shakeT = 0;
  private shakeM = 0;
  private readonly joltNow = { x: 0, y: 0, z: 0 }; // m the shake moves the camera this frame: zero when still
  private rise = 0; // m the camera is lifted for what you stand on, easing after `floor`
  private isRiseCut = false; // you were put somewhere new: the next frame lifts the camera to your height at once
  private groundBefore = 0; // the ground under T last frame (m), for T.steady
  private lowered = 0; // m the camera is held down under a roof you are under, easing
  private deckTilt = 0; // rad the camera is tilted up over a deck in the way, easing; 0 with none
  private showing = false; // the garage's camera was on last frame
  private followedToy = false; // the camera followed a toy you steer by remote last frame
  private nearBefore = 0; // the camera's near plane (m) before it followed a toy, given back after
  private nearOutside = 0; // the camera's near plane (m) before it came into a room, given back after
  private room: Room | null = null; // the room the camera keeps inside this frame (roomAt), with ROOM_KEEP_M once it is in one
  private roomShare = 0; // 0 outdoors to 1 in a room: how far the follow distance has come in from FOOT_FOLLOW_M to ROOM_FOLLOW_M
  private clampShare = 0; // 0 to 1: how far keepInRoom moved the camera to its clamped spot this frame
  private fov = CAMERA_FOV_DEG; // the view angle (°), easing after the speed; the weapons' scope scales camera.fov, so it isn't read back
  private fitDist = 0; // m the garage's camera stands off the car, easing after its size
  private fitLook = 0; // m over the ground it aims at
  private pitchBefore = 0; // the pitch the garage found, given back when it closes
  private readonly shadowPivot = { x: Number.NaN, y: 0, z: 0 }; // a point of the shadow image's pixel grid at the player: the image turns about it as the sun turns

  constructor(g: CameraRigDeps) {
    this.g = g;
  }

  /**
   * You were put somewhere at a new height (up the church tower's scaffold): the next frame lifts the camera there at
   * once, as a cut, rather than easing it up as for a car's roof you stepped onto
   */
  cutRise() {
    this.isRiseCut = true;
  }

  /**
   * m the camera is lifted this frame for what you stand on and a share of a hop, eased (none of a hop with less
   * motion), for an eye placed after this one (first person, the weapons' aim) to rise and fall with it
   */
  get lift() {
    return this.rise;
  }

  /** m the shake moves the camera this frame, for a view placed after this one (first person) to shake too */
  get jolt(): Readonly<{ x: number; y: number; z: number }> {
    return this.joltNow;
  }

  shake = (dmg: number) => {
    if (this.g.calmMotion.matches) return;
    const m = Math.min(SHAKE_MAX_M, SHAKE_MIN_M + dmg * SHAKE_PER_DMG_M);
    if (this.shakeT <= 0 || m > this.shakeM) this.shakeM = m;
    this.shakeT = SHAKE_S;
  };

  /**
   * In a room the near plane comes in, so the walls close round the camera aren't cut away, and goes back once out of it.
   * Only lowered, and only its own value given back: first person's nearer one (render/first-person.ts) is left alone.
   * main.ts calls it after first person's update, which gives back the outdoor near plane as first person ends: in a
   * room this takes it in again before the frame is drawn.
   */
  fitNearToRoom() {
    const { camera } = this.g,
      { room } = this;
    if (room && camera.near > ROOM_NEAR_M) {
      this.nearOutside = camera.near;
      camera.near = ROOM_NEAR_M;
      camera.updateProjectionMatrix();
    } else if (!room && camera.near === ROOM_NEAR_M && this.nearOutside) {
      camera.near = this.nearOutside;
      camera.updateProjectionMatrix();
    }
  }

  /**
   * Moves `p` into `room`, ROOM_CLEAR_M inside its walls, floor and ceiling, by roomShare: as you walk in, the camera is
   * still FOOT_FOLLOW_M behind you outside, and clamped at once it would jump through the front wall. It comes in over
   * ROOM_EASE_S with the follow distance, and is all the way in once that is. And by how far in you stand (x, z): within
   * ROOM_CLEAR_M of a wall, as in the doorway facing in, the clamp would carry the camera past you, so it stays behind you
   * until ROOM_COME_IN_FROM_M in and comes in over ROOM_COME_IN_M as you walk on, all the way in before your back meets a
   * wall. That share follows your steps, not time, so it is the same with reduced motion.
   */
  private keepInRoom(room: Room, p: THREE.Vector3, x: number, z: number) {
    const k = this.roomShare * clamp((depthInRoom(room, x, z) - ROOM_COME_IN_FROM_M) / ROOM_COME_IN_M, 0, 1);
    this.clampShare = k;
    if (!k) return;
    _inRoom.x = p.x;
    _inRoom.y = p.y;
    _inRoom.z = p.z;
    if (!clampIntoRoom(room, _inRoom, ROOM_CLEAR_M)) return;
    p.x += (_inRoom.x - p.x) * k;
    p.y += (_inRoom.y - p.y) * k;
    p.z += (_inRoom.z - p.z) * k;
  }

  // the garage closed: the whole world in the picture again, behind the car, at the pitch it had
  private leaveShowroom() {
    const { camera, view } = this.g;
    camera.layers.set(0);
    view.lookOff = 0;
    view.camPitch = this.pitchBefore;
    this.showing = false;
  }

  /** Multiplies the camera distance by `factor` (above 1 is further out), within ZOOM_MIN..ZOOM_MAX. */
  zoom = (factor: number) => {
    this.g.view.zoom = clamp(this.g.view.zoom * factor, ZOOM_MIN, ZOOM_MAX);
  };

  /**
   * Follows T, the player or the car they drive; `now` is the frame's time (ms), for the clouds. On foot, `floor` is how high
   * what you stand on is (a car's roof, #451) and `y` how high you are: the camera eases up and down after the floor, rather
   * than jumping a metre and a half in a frame as you climb up or step off, and lifts with a share of each hop, and all
   * of any height above HOP_HIGH_M.
   */
  update(
    T: Point & { readonly floor?: number; readonly y?: number; readonly steady?: boolean },
    now: number,
    dt: number,
  ) {
    const jolt = this.joltNow;
    jolt.x = jolt.y = jolt.z = 0;
    const { camera, sun, skyDome, game, view, groundAt, heightAt: hAt, rnd: dmgRnd } = this.g,
      floor = T.floor ?? 0,
      above = Math.max(0, (T.y ?? 0) - floor),
      // reduced motion: hops don't move the view; high up, it follows still, eased, so you stay in the picture
      hop =
        (this.g.calmMotion.matches ? 0 : HOP_FOLLOW * Math.min(above, HOP_HIGH_M)) + Math.max(0, above - HOP_HIGH_M);
    const toy = game.started && !game.ride ? this.g.toy : null;
    if (this.followedToy && !toy) {
      this.rise = floor; // back on you from a toy's height, at once: the view cuts to you anyway
      camera.near = this.nearBefore;
      camera.updateProjectionMatrix();
    } else if (toy && !this.followedToy) {
      // close behind a toy at knee height, the usual near plane would cut the ground away at the bottom of the screen
      this.nearBefore = camera.near;
      camera.near = TOY_NEAR_M;
      camera.updateProjectionMatrix();
    }
    this.followedToy = !!toy;
    const ground = groundAt(T.x, T.z);
    if (T.steady) this.rise += this.groundBefore - ground; // up on the diving tower its boards pass from over the planks to over the lake: the view stays level
    this.groundBefore = ground;
    if (this.isRiseCut) this.rise = floor + hop;
    this.isRiseCut = false;
    this.rise += (floor + hop - this.rise) * (1 - Math.exp(-RISE_K * dt));
    let dist: number,
      canLookUp = false, // on foot, where the look goes above level (CAM_PITCH_UP_MIN_RAD)
      lookY = 1.5, // m over the ground the camera aims at
      up = 1.5, // m over T the camera rides, before its pitch lifts it
      clear = 0.8, // m over the terrain it stays at least
      ty = ground + this.rise;
    const room =
      game.started && !game.ride && !toy ? (this.g.roomAt?.(T.x, T.z, ty, this.room ? ROOM_KEEP_M : 0) ?? null) : null;
    this.room = room;
    // eased by time, so the same at any frame rate: walking in through a door, the camera doesn't jump in by 3.7 m;
    // with reduced motion it cuts straight there, as the deck tilt and the FOV do
    const roomStep = dt / ROOM_EASE_S;
    this.roomShare = this.g.calmMotion.matches
      ? room
        ? 1
        : 0
      : clamp(this.roomShare + (room ? roomStep : -roomStep), 0, 1);
    if (!game.started) {
      view.camYaw = wrap(view.camYaw + dt * 0.07);
      dist = 46;
      view.camPitch = 0.42;
    } else if (game.inCar && game.pcar && this.g.showroom) {
      // the camera comes round to the car's front corner as the garage opens and stays there: dragging turns the car on its
      // turntable instead (render/showroom.ts), and only tilts the camera
      if (!this.showing) {
        this.pitchBefore = view.camPitch;
        view.camPitch = SHOWROOM_PITCH;
        view.lookOff = 0;
        camera.layers.set(SHOWROOM_LAYER);
      }
      const pitchGoal = this.g.showroomPitch;
      if (pitchGoal != null) {
        if (this.g.calmMotion.matches) view.camPitch = pitchGoal;
        else view.camPitch += (pitchGoal - view.camPitch) * (1 - Math.exp(-dt * SHOWROOM_PITCH_EASE_PER_S));
      }
      const side = game.pcar.h + SHOWROOM_SIDE;
      if (this.g.calmMotion.matches)
        view.camYaw = wrap(side); // reduced motion: there at once, no swing round the car
      else view.camYaw += wrap(side - view.camYaw) * Math.min(1, dt * 4);
      // a car taller or longer than the Volvo stands further off, and the camera aims up by half the extra height, so a tall
      // one's roof stays clear of the tabs at the top of the screen
      const size = this.g.showroomCar,
        fit = size?.height
          ? clamp(
              Math.max(size.height / SHOWROOM_HEADROOM_M, size.length / SHOWROOM_REF_LENGTH_M),
              SHOWROOM_FIT_MIN,
              SHOWROOM_FIT_MAX,
            )
          : 1;
      const toDist = SHOWROOM_DIST_M * fit,
        toLook = SHOWROOM_LOOK_M + Math.max(0, (size?.height ?? 0) - SHOWROOM_REF_HEIGHT_M) / 2;
      // eases to a new size, such as the model loading after the garage opened, rather than jumping; reduced motion: at once
      const k = !this.showing || this.g.calmMotion.matches ? 1 : Math.min(1, dt * 4);
      this.fitDist += (toDist - this.fitDist) * k;
      this.fitLook += (toLook - this.fitLook) * k;
      dist = this.fitDist;
      lookY = this.fitLook;
      this.showing = true;
    } else if (game.inCar && game.pcar) {
      if (this.showing) this.leaveShowroom();
      view.camPitch = Math.max(view.camPitch, CAM_PITCH_MIN_RAD); // a look up on foot comes down to level in the car
      view.lookIdle += dt;
      if (view.lookIdle > 1.2 && !this.g.dragging) view.lookOff *= 0.02 ** dt;
      view.camYaw += wrap(game.pcar.h - game.pcar.slip * 0.6 + view.lookOff - view.camYaw) * Math.min(1, dt * 4.5);
      dist = 10 + Math.abs(game.pcar.v) * 0.09;
    } else if (game.ride && this.g.rideView()) {
      // on a horse (lab horses): behind it as behind a car, as far and as high as it says
      if (this.showing) this.leaveShowroom();
      const r = game.ride,
        rv = this.g.rideView()!;
      view.camPitch = Math.max(view.camPitch, CAM_PITCH_MIN_RAD); // as in a car
      view.lookIdle += dt;
      if (view.lookIdle > 1.2 && !this.g.dragging) view.lookOff *= 0.02 ** dt;
      view.camYaw += wrap(r.h + view.lookOff - view.camYaw) * Math.min(1, dt * RIDE_FOLLOW_PER_S);
      dist = rv.distM + Math.abs(r.v) * rv.distPerMs;
      lookY = up = rv.lookM;
    } else if (toy) {
      // a toy you steer by remote: close behind it and low, as the car camera is behind a car, at its own height
      // rather than eased after it, as a plane climbs and dives faster than the rise follows
      if (this.showing) this.leaveShowroom();
      view.lookIdle += dt;
      if (view.lookIdle > 1.2 && !this.g.dragging) view.lookOff *= 0.02 ** dt;
      view.camYaw += wrap(toy.h + view.lookOff - view.camYaw) * Math.min(1, dt * 4.5);
      if (toy.pitch !== null) view.camPitch += (toy.pitch - view.camPitch) * Math.min(1, dt * 4.5); // flying with the mouse: a climb looks up
      this.rise = Math.max(0, T.y ?? 0);
      ty = groundAt(T.x, T.z) + this.rise;
      dist = toy.distM + Math.abs(toy.v) * toy.distPerMs;
      lookY = toy.lookM;
      up = toy.upM;
      clear = toy.clearM;
    } else {
      if (this.showing) this.leaveShowroom(); // out of the car with the garage open, as a sale or a respawn does
      canLookUp = game.started && !this.g.posing;
      // in the character builder or before Start the look stays above level, as the mouse look can't tell
      if (!canLookUp) view.camPitch = Math.max(view.camPitch, CAM_PITCH_MIN_RAD);
      dist = this.g.posing
        ? POSE_DIST_M
        : this.g.inside
          ? 15
          : FOOT_FOLLOW_M + (ROOM_FOLLOW_M - FOOT_FOLLOW_M) * this.roomShare;
    }
    if (game.started && !this.showing) dist *= view.zoom; // the showroom keeps its distance: zoomed out, the camera would leave the room
    if (canLookUp) dist *= 1 - LOOK_UP_IN * clamp(view.camPitch / CAM_PITCH_UP_MIN_RAD, 0, 1);
    // the least pitch the camera orbits down to (LOOK_UP_ORBIT_RAD and LOOK_UP_DROP_M): every check of where the
    // camera stands takes it from the look pitch held to this
    const upStop = canLookUp ? Math.max(LOOK_UP_ORBIT_RAD, -Math.asin(Math.min(1, LOOK_UP_DROP_M / dist))) : -Infinity;
    if (this.g.posing && game.started && !game.ride) {
      const k = clamp((dist - POSE_FACE_DIST_M) / (POSE_BODY_DIST_M - POSE_FACE_DIST_M), 0, 1);
      lookY = POSE_FACE_Y_M + (POSE_BODY_Y_M - POSE_FACE_Y_M) * k;
    }
    // driving, the view widens with speed, so top speed reads as fast; everywhere else it stays at the base angle
    // reduced motion keeps it at the base angle; the share is of the car's real top speed, upgrades and the limiter included
    const share = this.g.calmMotion.matches
        ? 0
        : game.inCar && game.pcar && !this.showing
          ? clamp(Math.abs(game.pcar.v) / topSpeedOf(game.pcar), 0, 1)
          : toy
            ? clamp(Math.abs(toy.v) / toy.topMs, 0, 1)
            : 0,
      toFov = CAMERA_FOV_DEG + FOV_TOP_ADD_DEG * share * share;
    this.fov += (toFov - this.fov) * (this.g.calmMotion.matches ? 1 : 1 - Math.exp(-FOV_K * dt));
    if (camera.fov !== this.fov) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
    }
    // over a deck between you and the camera: the least pitch at which the camera, `up` over you and `dist` out, sees
    // the line to your shoulders clear its edge, d(sin p - s cos p) >= k, solved as p >= atan s + asin(k / d√(1+s²))
    let tiltTo = 0;
    if (this.g.slopeOver && game.started && !game.ride && !toy && !this.g.posing) {
      const surface = this.g.waterLevelAt?.(T.x, T.z) ?? -Infinity,
        shoulders = this.g.swimming && surface > -Infinity ? surface : ty + SHOULDERS_M * (this.g.bodySizeK ?? 1),
        // asked from where the camera stands untilted, its furthest reach: from the tilted spot the answer fed back on
        // itself, and with the near edge in between, the camera cut back and forth every frame
        reach = dist * Math.cos(Math.max(view.camPitch, upStop)),
        s = this.g.slopeOver(
          T.x,
          shoulders,
          T.z,
          T.x - Math.sin(view.camYaw) * reach,
          T.z + Math.cos(view.camYaw) * reach,
          DECK_CLEAR_M,
        );
      if (s > 0) {
        const r = Math.hypot(1, s),
          need = Math.atan(s) + Math.asin(clamp((shoulders - ty - up) / (dist * r), -1, 1));
        tiltTo = clamp(need, view.camPitch, CAM_PITCH_MAX_RAD) - view.camPitch;
        // with the tower over the camera, untilted, tilted or halfway, the tilt would rise through its boards: none
        const towerAt = this.g.towerTopAt;
        if (towerAt)
          for (const k of TOWER_CHECK_SHARES) {
            const pk = Math.max(view.camPitch + tiltTo * k, upStop);
            if (
              towerAt(
                T.x - Math.sin(view.camYaw) * dist * Math.cos(pk),
                T.z + Math.cos(view.camYaw) * dist * Math.cos(pk),
              ) > -Infinity
            ) {
              tiltTo = 0;
              break;
            }
          }
      }
    }
    // reduced motion: there at once, a cut rather than a swing
    this.deckTilt = this.g.calmMotion.matches
      ? tiltTo
      : this.deckTilt +
        clamp(
          (tiltTo - this.deckTilt) * (1 - Math.exp(-DECK_TILT_K * dt)),
          -DECK_TILT_MAX_RAD_S * dt,
          DECK_TILT_MAX_RAD_S * dt,
        );
    if (this.deckTilt < 1e-4 && tiltTo === 0) this.deckTilt = 0;
    // capped as they add up: a flick of the mouse while tilted would take the camera past straight up, over to your far side
    // looking up on foot, the camera stops coming down at upStop, and the view turns up the rest of the way
    const pitched = Math.min(view.camPitch + this.deckTilt, CAM_PITCH_MAX_RAD),
      pitch = Math.max(pitched, upStop),
      tiltUp = pitch - pitched,
      cp = Math.cos(pitch),
      cx = T.x - Math.sin(view.camYaw) * dist * cp,
      cz = T.z + Math.cos(view.camYaw) * dist * cp;
    // behind a plane over the village the camera can come down on a house: it stays over its roof as over the ground
    // and looking up on foot, come down low behind you, it stays over the water you wade or swim in
    const under = Math.max(
      Math.max(hAt(cx, cz), toy && this.g.roofTopAt ? this.g.roofTopAt(cx, cz) : -Infinity) + clear,
      canLookUp ? (this.g.waterLevelAt?.(cx, cz) ?? -Infinity) + EYE_ABOVE_WATER_M : -Infinity,
    );
    const wanted = ty + up + dist * Math.sin(pitch),
      // over you, over the camera or halfway: a roof between the two would hide you
      ceilingAt = toy ? undefined : this.g.ceilingAt,
      overCamera = ceilingAt ? ceilingAt(cx, cz) : Infinity,
      ceiling = ceilingAt
        ? Math.min(ceilingAt(T.x, T.z), overCamera, ceilingAt((T.x + cx) / 2, (T.z + cz) / 2))
        : Infinity,
      over = ty + lookY < ceiling ? Math.max(0, wanted - ceiling + CEILING_CLEAR_M) : 0; // not from a roof beside it
    this.lowered += (over - this.lowered) * (1 - Math.exp(-CEILING_K * dt));
    // already in under the roof: at once, or a fast car would show the inside of it on the way down
    if (over > 0) this.lowered = Math.max(this.lowered, wanted - overCamera + CEILING_CLEAR_M);
    camera.position.set(cx, Math.max(wanted - this.lowered, under), cz);
    if (room) this.keepInRoom(room, camera.position, T.x, T.z); // a box with no way out but its doors: clamped, eased in with roomShare
    const aim = toy?.aim;
    if (aim) {
      // a toy with guns: the camera looks between the toy and where its guns' lines meet, by angle, so the toy sits as far
      // below the middle as the cross above it, and a climb that lifts the cross keeps it in view
      const { x: px, y: py, z: pz } = camera.position,
        tx = T.x - px,
        tyy = ty + lookY - py,
        tz = T.z - pz,
        ax = aim.x - px,
        ay = aim.y - py,
        az = aim.z - pz,
        toToy = Math.hypot(tx, tyy, tz) || 1,
        toAim = Math.hypot(ax, ay, az) || 1,
        k = TOY_AIM_SHARE;
      camera.lookAt(
        px + (tx / toToy) * (1 - k) + (ax / toAim) * k,
        py + (tyy / toToy) * (1 - k) + (ay / toAim) * k,
        pz + (tz / toToy) * (1 - k) + (az / toAim) * k,
      );
    } else if (tiltUp > 0 || (canLookUp && camera.position.y < ty + lookY)) {
      // from the line to you, turned up by what the orbit didn't take: you sink towards the bottom of the picture.
      // Measured over the orbit's own distance at least: against a room's wall the camera is clamped to a hand's
      // breadth behind you, where the line to your head is near upright and a look just past level would face the ceiling
      const { x: px, y: py, z: pz } = camera.position,
        across = Math.max(0.01, Math.hypot(T.x - px, T.z - pz)),
        upRad = Math.min(Math.atan2(ty + lookY - py, Math.max(across, dist * cp)) + tiltUp, LOOK_UP_VIEW_MAX_RAD);
      camera.lookAt(T.x, py + across * Math.tan(upRad), T.z);
    } else camera.lookAt(T.x, ty + lookY, T.z);
    const shot = game.started && !game.ride && !toy ? this.g.shot : null;
    if (shot) {
      camera.position.set(shot.from.x, shot.from.y, shot.from.z);
      camera.lookAt(shot.to.x, shot.to.y, shot.to.z);
    }
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = Math.max(0, this.shakeT / SHAKE_S) ** 2 * this.shakeM * 2; // eases out, so the jolt fades instead of stopping dead
      jolt.x = (dmgRnd() - 0.5) * k;
      jolt.y = (dmgRnd() - 0.5) * k;
      jolt.z = (dmgRnd() - 0.5) * k;
      camera.position.x += jolt.x;
      camera.position.y += jolt.y;
      camera.position.z += jolt.z;
      // only once all the way in: while it eases in, a second blend would pull the camera in further on a shaking frame
      if (room && this.clampShare === 1) clampIntoRoom(room, camera.position, ROOM_CLEAR_M);
    }
    // the shadow box: ahead of the player in the camera's direction, moved only in whole pixels (render/sun-shadow.ts)
    // cx, cz are where the camera is before the shake, so a crash doesn't jolt the box
    shadowFocus(_focus, T.x, T.z, ty, cx, cz);
    const box = sun.shadow.camera,
      map = sun.shadow.mapSize,
      target = sun.target.position;
    const texelX = (box.right - box.left) / map.x,
      texelY = (box.top - box.bottom) / map.y,
      pivot = this.shadowPivot;
    _feet.x = T.x;
    _feet.y = ty;
    _feet.z = T.z;
    if (Number.isNaN(pivot.x)) Object.assign(pivot, _feet);
    // the grid is counted from a point at the player, not from the box's centre ahead: as the sun turns, the image turns
    // about the player, and the shadows near them, which fill most of the view, are redrawn least (#695)
    steadyShadowCentre(pivot, pivot, _feet, SUN_DIR, texelX, texelY);
    steadyShadowCentre(target, pivot, _focus, SUN_DIR, texelX, texelY);
    sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, SHADOW_SUN_M);
    skyDome.update(camera.position, now / 1000, dt);
    sun.intensity = this.g.sunIntensity * skyDome.sunFactor; // also centres the dome; the time of day sets the base, a cloud in front of the sun takes some away
  }
}
