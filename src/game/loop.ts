// The main loop: every frame it reads the controls, moves the player (or their car), steps traffic, pedestrians, cats
// and the police, places the camera, updates the HUD and renders. Also the Start button and fitting the canvas.
// DOM over the canvas. Moved from src/game/main.ts (#177); main.ts passes in the modules it steps.

import type * as THREE from 'three';
import type { WorldBounds } from '#world/data';
import type { DivingTower } from '#world/diving-tower';
import { clamp } from '#world/math';
import { type Car, CarMode, type Fleet, type TrafficCar } from './cars';
import type { Petting } from './cat-petting';
import type { Cat } from './cats';
import { type Emoting, stepEmote } from './emotes';
import { CRASH_COOL_S, type Health, impactSpeed, regen, runOverHurt } from './health';
import { type CarPedals, carPedalsOf, type Input } from './input';
import type { Swing } from './melee';
import type { Npc } from './pedestrians';
import type { Places } from './places';
import {
  type CarHold,
  CROUCH_DROP_M,
  carry,
  carTopAt,
  type FootInput,
  type FootMoves,
  HOP,
  holdCar,
  hop,
  OUT_OF_REACH_M,
  type PlayerState,
  type RoofsToStandOn,
  ride,
  roofFloor,
  standOn,
  swimmingNow,
  WALL_R_M,
  wadingFeetY,
  walk,
  wayOf,
} from './player';
import type { Wanted } from './police';
import type { RcLab } from './rc-lab';
import type { CameraRig } from './render/camera-rig';
import type { CatsBetween } from './render/cat-meshes';
import type { Person } from './render/models';
import type { NpcPose } from './render/pedestrian-meshes';
import { newPetDrawn, petDrawn } from './render/petting';
import { type PlayerPose, SWIM_EASE_PER_S, TREAD_FEET_M } from './render/player-pose';
import { type Pose, Smoothing } from './render/smoothing';
import type { StandSpot } from './render/stand-in';
import { poseThrown, releaseThrown } from './render/thrown-pose';
import type { ToonStyle } from './render/toon-style';
import { type Rock, rockLean, stepRock } from './sim/body-recoil';
import { bodyRadius, nearestOnSpine, PERSON_RADIUS_M } from './sim/car-body';
import { DiveKind, type DiveResult, newDive, score, spin, takeOff } from './sim/dive';
import { FixedStep, MAX_STEPS_PER_FRAME, STEP_S, stepTimeMs } from './sim/fixed-step';
import { downShare, isDown, type Knockdown, standUp, stepKnockdown } from './sim/knockdown';
import { type ClimbAt, ClimbEnd, type ClimbState, climb, grab } from './sim/ladder';
import { MELEE_MOVES } from './sim/melee';
import { type Perf, PerfSection } from './sim/perf';
import type { RideControl, RideIntent } from './sim/riding';
import { Locomotion } from './sim/vehicle-spec';
import { type Stamina, StaminaEvent, StaminaUse, stepStamina } from './stamina';
import type { GameState, ViewState } from './state';
import type { ThrownRider } from './thrown-rider';

type Point = { x: number; z: number };
const _onCar = { x: 0, z: 0 }; // nearestOnSpine writes here: no allocation per car per frame
const _stood = { x: 0, z: 0 }; // where you stood before the step, for collideOnFoot
const SIGN_S = 0.25; // the street sign, the prompt and the speed plate redraw this often (s)
const PRUNE_S = 0.5; // the cars left far behind are looked for this often (s): 400 m takes far longer to cover
const BLINK_S = 0.22; // the police lights change colour this often (s)
const START_LINE = 'Find a car and press E to take it. Occupied cars always get you a wanted star.';
// stamina's warnings while you swim (#92): the first while turning back still takes you to the shore you came from
const TIRED_LINE = 'Your arms are getting heavy. Time to turn back.';
const SPENT_LINE = 'You can hardly keep your head up. Get out of the water!';

/** What the loop steps and reads. The getters are read every frame. */
export interface GameLoopDeps {
  $(id: string): HTMLElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  coarse: boolean;
  bounds: WorldBounds; // the world's [x0, z0, x1, z1] (m)
  game: GameState;
  view: ViewState;
  player: PlayerState & Emoting & { mesh: Person };
  pose: Pick<
    PlayerPose,
    | 'walk'
    | 'emote'
    | 'wand'
    | 'remote'
    | 'down'
    | 'carry'
    | 'swing'
    | 'crouch'
    | 'climb'
    | 'swim'
    | 'pet'
    | 'reach'
    | 'rest'
    | 'dive'
    | 'diveTurn'
  >; // the player's arms and legs
  /** whether you hold crouch down (Z, Option on a Mac, or the touch button): you crouch on your feet, out of water */
  crouching(): boolean;
  /** you knocked over on foot (sim/knockdown.ts): down, you neither walk nor jump */
  knockdown: Knockdown;
  /** you rocked back on your heels by a heavy gun (sim/body-recoil.ts) */
  rock: Rock;
  /** you thrown off the bike as a ragdoll (thrown-rider.ts): down as well, stepped here and drawn from its points */
  thrown: Pick<ThrownRider, 'down' | 'step' | 'shown' | 'cancel'>;
  /** how far below level you hold the cat wand out, playing with your cat (rad, cat-wand.ts); null when you don't */
  readonly wandArmRad: number | null;
  /** you petting a cat (cat-petting.ts, #2670), while you do */
  readonly petting: Petting | null;
  readonly carried?: string | null; // the item you carry on foot (#339), or null
  readonly swing?: Readonly<Swing> | null; // a melee move under way (#2185), drawn over an emote and the walk
  health: Health;
  stamina: Stamina; // how long you can still swim (stamina.ts)
  drowned(): void; // it ran out (Actions.drowned): Drunknad! and Torget
  input: Pick<Input, 'keys' | 'joy' | 'lockMouse'>;
  places: Pick<Places, 'inside'>;
  readonly posing: boolean; // the character builder is open (#18): you stand still to be looked at
  wanted: Pick<Wanted, 'update'>;
  cars: readonly Car[];
  startCam: readonly [yaw: number, pitch: number];
  barMat: THREE.MeshBasicMaterial; // the police light bars
  barColours: readonly [blue: THREE.Color, red: THREE.Color];
  cameraRig: Pick<CameraRig, 'update'>;
  readonly toasting: boolean;
  inWater(x: number, z: number): boolean;
  waterLevelAt(x: number, z: number): number; // the water's surface (m) where it is wet, -Infinity where it is dry
  readonly bodySizeK: number; // the body you play as a share of the box person's (Lillebror's 0.66 on foot): a smaller one swims in shallower water
  collide(o: Point, r: number): unknown;
  collideOnFoot(p: PlayerState, r: number, from: Point): unknown; // collide from where you stood before the step (BuildingIndex.collide), but walls whose roof is under your feet you pass over (#1526)
  offDeck?(o: Point, x0: number, z0: number, above: number): unknown; // keeps you off a jetty you can't step up onto from (x0, z0) (Decks.keepOff, #2602)
  roofs: RoofsToStandOn;
  /** Slättsjön's diving tower (#2603): its railings and frame stop you, and its ladders and the jetty's bathing ladders are climbed */
  tower: Pick<DivingTower, 'near' | 'keepOff' | 'ladders'>;
  /**
   * a dive off the tower (#2603): `finished` as it hits the water `fromM` m below where it took off, at (x, z), to be
   * said, heard and seen (dive-run.ts); `landedDry` when it came down on the boards; the hints as you first stand on a
   * platform and after stepping off one without a jump. `tower` is the diving tower alone: only its platforms score,
   * and its ladder is the first of the loop's `tower.ladders`
   */
  dives: {
    readonly tower: Pick<DivingTower, 'topAt' | 'level' | 'ladders'>;
    finished(r: DiveResult, fromM: number, x: number, z: number): void;
    landedDry(): void;
    onBoard(): void;
    fellIn(): void;
  };
  /** the toys you steer by remote (#703): null until their code has loaded */
  readonly remote?: Pick<RcLab, 'steering' | 'steeredCar' | 'remember' | 'step' | 'drawnAt'> | null;
  readonly footMoves: FootMoves | null; // a character's own moves on foot (?character=conny, ?character=lillebror); null for the box person's
  groundAt(x: number, z: number): number;
  drive: Fleet['drive'];
  spaceBrakes: Fleet['spaceBrakes']; // the Space the vehicle you drive gets: a car's as held, for a slide or a soft rear brake; a bike's slides or hops
  updateTraffic: Fleet['updateTraffic'];
  pruneCars(T: Point): void; // takes away the cars left far behind (#70)
  knockedOut(): void;
  hurtPlayer(n: number): void;
  runOver(x: number, z: number, speedMs: number): void; // a car hit you at (x, z), at speedMs towards you: what you hear
  /** what you ride that isn't a car, as you steer it (a horse, #97, lab horses): null in a car or on foot */
  readonly rideControl: RideControl | null;
  throwOffRide(dx: number, dz: number, hp: number): void; // a car hit what you ride: you are thrown off it (dx, dz) (m), hurt by hp
  shake(dmg: number): void;
  toast(msg: string, secs?: number): void;
  hideTitleCard(): void; // when titleCardShowT runs out
  releaseTitleCard(): void; // when titleCardT runs out before it: you move again, and the card keeps only its text
  // the rules: stepped every fixed step (sim/fixed-step.ts), in this order
  stepDay(dt: number): void; // the time of day and the street lamps, first: it runs on the game's time like every other rule
  passPausedTime(dt: number): boolean; // while paused, the time of day by dt s of real time: true when the sky should be drawn again
  updateTrisslott(dt: number): void;
  updatePotato(dt: number): void; // het potatis: its fuse runs in the same fixed steps
  updateNpcs(T: Point, dt: number): void; // the pedestrians
  updateCats(T: Point, dt: number): void;
  updateClosingTime(dt: number): void; // Plåt-Pelle's reminders once Skroten has closed; last in the step
  drawCats(dt: number, between: CatsBetween): void; // after the cars are placed: a riding cat sits on its car
  cats: readonly Cat[];
  rememberNpcs(): void; // before every step: the ground under the pedestrians, to draw them between two heights as well as two places
  drawNpcs(pose: NpcPose, alpha: number): void; // the pedestrians on their feet; before the ragdolls and the weapons' dancers, which pose some of them over it
  npcs: readonly Npc[];
  // drawing: once a frame, in this order
  drawCarAt(c: Car, at: Readonly<Pose>): void; // puts the car's meshes at a pose between two steps
  updatePlaces(dt: number): void; // lights and moves the marks where E does something
  updateDriftFx(dt: number, c: Car | null, at: Readonly<Pose>): void; // at: where c is drawn
  updateLights(): void; // draws the street lamps (stepped with the day, in stepDay) and the lit windows, for the time of day: before the cars, whose lamps follow the same dark
  updateVehicles(T: Point, dt: number): void;
  updateSmoke(dt: number, T: Point): void;
  updatePuffs(dt: number): void; // ages the smoke puffs, after the drift and the bonnet smoke above have made this frame's puffs
  updateBanknotes(dt: number): void; // from låt det regna and a big trisslott win
  updateConfetti(dt: number): void; // from a trisslott win
  updateRagdolls(dt: number): void; // the ragdolls, which have their own fixed step, the weapons, and ?lab=multiplayer's other players, placed every frame
  // after every car has moved this frame; steppedS is the time this frame's steps covered, 0 when none ran: the suspension
  // reads the cars' speed and turn, which change only on a step, so it moves with the steps rather than in bursts
  updateBodies(T: Point, steppedS: number): void;
  updateDaylight(dt: number): void; // the light for the time of day the steps reached: before the camera, which places the sun along its direction
  drawHearts(dt: number): void;
  updateHud(dt: number): void;
  drawMini(T: Point & { h: number }): void;
  // a few times a second
  updateSign(T: Point): void;
  catRideLines(): void;
  closeMenuIfLeft(): void;
  updatePrompt(): void;
  drawHealth(): void;
  perf: Pick<Perf, 'startFrame' | 'lap' | 'endFrame'>; // where each frame's time goes (#359): the loop laps it after each section
  timeFrame(workStart: number, frameMs: number): void; // after drawing: the frame's work began at workStart (ms, performance.now), frameMs after the one before
  showPaused(): void; // after drawing while paused, which draws only when something changed: the frame times say so rather than freeze
  sizeCanvas(): void; // before each draw: sets the pixel ratio the frame is drawn at, so a change never shows a cleared canvas (sim/pixel-ratio.ts)
  drawWithoutOwn(draw: () => void, spot: Readonly<StandSpot>): void; // runs the draw with your own body left out while the character builder stands someone in your place, at spot (#1875)
}

/** Runs the game: `start` begins the frames, `startGame` is the Start button. */
const CAP_SLACK_MS = 2; // how early a capped frame may run (ms), so a 60 Hz screen's 33.3 ms isn't missed by a hair
/** how fast the drawn crouch follows the rules' (1/s): down or up in about a fifth of a second */
const CROUCH_EASE_PER_S = 14;
const FLOAT_FEET_M = 0.17; // knocked flat while swimming, you float on your back with your feet drawn this far under the surface
const LYING_SHADOW_M = 0.75; // knocked flat, your shadow lies this far from your feet, under your middle
const KEY_WALK_PACE = 0.3; // W without Shift asks a horse you ride for a walk (sim/horse-ride.ts PACE_TROT)
const THROWN_BY_CAR_M = 2; // a car that hits the horse you ride throws you this far from it (m)
const AIR_PUSH_MS = 4; // how fast a car pushes you off its side while you're in the air (m/s), rather than all at once
// a dive (#2603): after a scored one you're back on the tower's ladder this long after the water (s), unless you swim
// off, pushing the stick again once you've let go of it; the body is drawn as it went in for a moment after, flat on
// the water for a magplask; a dive moved further than this in a step was moved by something else (a respawn, `go`)
const DIVE_MIDDLE_M = 0.9, // the box person's middle over its feet (m): the body turns about it
  DIVE_BACK_S = 1.6,
  DIVE_HOLD_S = 0.35,
  SWIM_OFF_PUSH = 0.3,
  DIVE_JUMPED_M = 2,
  DIVE_TUCK_HOLD_S = 0.15, // Jump held this long in a dive tucks: a tap of it is the take-off alone
  DIVE_MOVED_M = 5, // after a dive, this far from where it went in you were moved (`go`, a respawn): swimming covers 2.4 m in the wait
  BOARD_EPS_M = 0.02; // feet this near a platform's boards stand on it

export class GameLoop {
  private readonly g: GameLoopDeps;
  private last = performance.now();
  private runOverAt = -9; // the player's own cooldown for being run over, apart from the cars' crash cooldowns
  private stood: Car | null = null; // the car you stood on last step
  private readonly hold: CarHold<Car> = { car: null, x: 0, z: 0, h: 0 }; // the car you were on last step, standing or not, and where it was
  private readonly rideIntent: RideIntent = { ahead: 0, steer: 0, pace: 0 }; // what you ask of a horse you ride, each step
  private left: Car | null = null; // the car you last stepped off: you don't climb back onto it before you've landed
  private readonly footInput: FootInput = {
    jump: false,
    jumpHeld: false,
    run: false,
    push: 0,
    standing: true,
    wading: false,
    way: null,
  }; // what a character's moves read, rewritten each step
  private fromRoof = false; // whether you last stood on a roof (#1526): in the air after it, you catch no roof's edge until you land
  private readonly climbState: ClimbState = { ladder: -1, t: 0, phase: 0 }; // the ladder you're on (#2603), -1 for none
  private readonly climbAt: ClimbAt = { x: Number.NaN, z: 0, feetY: 0, landing: -1 }; // where the last climb step put you
  // near the diving tower, where the ground under you can drop 1.6 m from the planks to the lake bed while you stay up on
  // its boards: your height in the world before the last step, and whether to draw and follow you by it (#2603)
  private worldYBefore = Number.NaN;
  private steady = false;
  private readonly dive = newDive(); // a dive off the tower under way (#2603)
  private diveJumpS = 0; // s Jump has been held in the dive, 0 once let go
  private readonly diveAt = { x: 0, z: 0 }; // where the dive was after the last step
  private lastDive: DiveResult | null = null; // how the last dive went in: drawn so a moment after, and read by the test hook
  private diveSinceS = Infinity; // s since the last dive hit the water
  private diveBackS = 0; // s until a scored dive puts you back on the tower's ladder, 0 for none
  private stickFree = false; // the stick let go since the water: pushing it again swims off instead
  private boardBeforeM = 0; // the platform you stood on last step, m over the water; 0 off them
  private fellOffBoard = false; // stepped off a platform without a jump, in the air until you land
  private pressTaken = false; // a character's move took a jump from a platform (Lillebror's burst): no hint to jump off it
  private divePitchBefore = 0; // the dive's somersault and twist before the last step (rad), drawn between steps
  private diveTwistBefore = 0;
  private isBlobHidden = false; // the blob shadow hidden while diving
  private diveSplashed = false; // a dive went in and you've not yet stood on the bed under it
  private readonly clock = new FixedStep();
  private readonly smoothing = new Smoothing();
  /** where the cats are drawn: between their last two steps, as the cars are */
  private readonly catsBetween: CatsBetween = {
    pose: (k, out) => {
      this.smoothing.between(k, this.clock.alpha, out);
    },
    behindS: 0,
  };
  /** where the pedestrians are drawn: between their last two steps, as the cars are */
  private readonly npcPose: NpcPose = (n, out) => {
    this.smoothing.between(n, this.clock.alpha, out);
  };
  private readonly playerOnly: readonly PlayerState[];
  private playerYBefore = 0; // how high the player was before the last step (m): hops are drawn between steps too
  private playerPhaseBefore = 0; // the walk cycle's phase before the last step: the legs are drawn between steps too
  private readonly at: Pose = { x: 0, z: 0, h: 0 }; // where to draw a car or the player this frame
  private wasThrown = false; // drawn thrown last frame: the limbs and the blob go back once you're up
  private wasInCar = false; // in a car (or on the motocross) last frame
  private readonly feet: StandSpot = { x: 0, y: 0, z: 0, yaw: 0 }; // where your feet are drawn and the way you face, before an emote's pose: where a stand-in goes (#1875)
  private readonly focus = { x: 0, z: 0, h: 0, floor: 0, y: 0, steady: false }; // what the camera follows this frame: you or your car, as drawn
  private readonly toyAt = { x: 0, z: 0, h: 0, y: 0 }; // where the toy you steer by remote is drawn this frame
  private wetNow = false; // whether the player stands in water after the last step
  private groundY = 0; // how high the ground under the player is drawn this frame (m): see playerGroundY
  private crouchK = 0; // how far down the drawn crouch is, 0 to 1, easing after player.crouched; a pet takes it further (render/petting.ts)
  private readonly petAt = newPetDrawn(); // a pet as drawn this frame, kept
  private swimK = 0; // how far into swimming you're drawn, 0 to 1, easing after player.swimming (#92)
  private strokeK = 0; // and from treading water (0) into the stroke (1), easing after whether you move
  private drawnAhead = 0; // how far the model stands ahead of your feet this frame, along the way it faces (m): back, crouched
  private drawnYaw = 0; // the model's turn as placed this frame (rad, three's rotation.y): the way you face and the pose's own
  private chased = false; // whether the police chased you in the last step: their light bars blink while they do
  private readonly carsToPlace = new Set<Car>(); // the cars a step moved or changed: drawn once, by the frame, not by each step
  private signT = 0;
  private holdS = 0; // a hit pause (#1491): the picture holds this much longer while the game runs on
  private pruneT = 0;
  private blinkT = 0;
  private laterLines: string[] = [];
  private nextDraw = -Infinity; // when the next frame is due under a frame-rate cap (ms): a deadline that advances by the interval, so a 75 Hz screen averages 30 fps
  private readonly pedals: CarPedals = { throttle: 0, burning: false }; // the frame's pedals, reused (carPedalsOf)
  private drawnPaused = false; // while paused: the canvas shows the scene as it is. The menu opening, a resize and redraw() clear it
  private style: Pick<ToonStyle, 'render'> | null = null;
  private unstyled: Pick<ToonStyle, 'render'> | null = null;
  private readonly stepStarts: ((atMs: number) => void)[] = [];
  private readonly stepUpdates: { update: (dt: number) => void; section: PerfSection }[] = [];
  private readonly frameUpdates: { update: (alpha: number) => void; section: PerfSection }[] = [];
  private readonly overlayUpdates: { update: () => void; section: PerfSection }[] = [];
  private lapAt = 0; // when the last section's time was booked (ms): see lap
  /** Frames a second the game is held to (the player's Limit to 30 fps), 0 for the screen's own rate. */
  capFps = 0;
  /** the police lights' phase, so the minimap blinks with them */
  blink = false;

  constructor(g: GameLoopDeps) {
    this.g = g;
    this.playerOnly = [g.player];
  }

  /**
   * Draws every frame through a style: the cel-shaded one (#206). Set before the first frame, not later; it's a setter
   * rather than a dep so the page can leave the style off, which the Graphics setting is for (#402).
   */
  drawThrough(style: Pick<ToonStyle, 'render'>) {
    this.style = style;
  }

  /**
   * A hit pause (#1491): the picture holds for `seconds` while the game's clock, the traffic and the police run on under
   * it, so nothing stalls and nothing over the network waits. A longer one already holding wins.
   */
  holdPicture(seconds: number) {
    this.holdS = Math.max(this.holdS, seconds);
  }

  /**
   * Has the frame place `c`'s meshes where it is, after the steps: the sim calls it when it moves or changes a car (its
   * paint, or sinking into water). The frame draws a moving car between two steps anyway, so a step placing it would be
   * work the frame throws away.
   */
  placeAfterSteps(c: Car) {
    this.carsToPlace.add(c);
  }

  /** how far the frame is into the next fixed step (0 to 1): what drawing between two steps blends by */
  get alpha() {
    return this.clock.alpha;
  }

  /**
   * Runs `update` at the start of every fixed step, after where everything stood before it is remembered and before the
   * game's rules, with the time the step stands for (ms, on performance.now's clock): the frame's time, less the steps
   * after it in this frame and what is left over for the next. ?lab=multiplayer moves the cars the others drive here,
   * to where they were then, so the step carries you on one's roof by where it moved, and the frame draws the car
   * between its last two steps as it draws you.
   */
  addStepStart(update: (atMs: number) => void) {
    this.stepStarts.push(update);
  }

  /**
   * Runs `update` at the end of every fixed step, after the cars, the people and the police have moved, with the step's
   * length (s): Rapier's world (#54), once it has loaded, steps with the game's rules on their one clock. Its time is
   * booked to `section` (#359).
   */
  addStepUpdate(update: (dt: number) => void, section: PerfSection = PerfSection.OTHER) {
    this.stepUpdates.push({ update, section });
  }

  /**
   * Runs `update` once every frame, after the steps, with how far the frame is from the last step towards the next, 0
   * to 1: Rapier's knocked props are drawn that far between their last two steps. Its time is booked to `section` (#359).
   */
  addFrameUpdate(update: (alpha: number) => void, section: PerfSection = PerfSection.OTHER) {
    this.frameUpdates.push({ update, section });
  }

  /**
   * Runs `update` once every frame after the camera has moved, with the HUD: what is laid over a point in the world
   * (speech bubbles, #213) is placed by this frame's view, not the last one's, so it doesn't trail what it marks as the
   * camera turns. Its time is booked to `section`.
   */
  addOverlayUpdate(update: () => void, section: PerfSection = PerfSection.HUD) {
    this.overlayUpdates.push({ update, section });
  }

  /**
   * Books the time since the last lap to `section` (#359). The loop laps after each part of the frame; the cel-shaded
   * style laps inside its render, so the walk it does before three draws, and putting its swap back after, is told
   * apart from three's own.
   */
  lap(section: PerfSection) {
    this.lapAt = this.g.perf.lap(section, this.lapAt);
  }

  /** The car that carries you on foot (#451): the one you stand on, or are in the air above, or null. */
  get carriedBy() {
    return this.hold.car;
  }

  /** Writes where this frame draws the car `c`: between its last two steps. */
  carDrawnAt(c: Car, out: Pose) {
    this.smoothing.between(c, this.clock.alpha, out);
  }

  /** What the camera follows this frame: you or your car, where it is drawn between two steps. */
  get cameraTarget(): Readonly<Pose> {
    return this.focus;
  }

  /**
   * How high the ground under the player is drawn this frame (m): the bed when wading, and lowered by an emote such as
   * sitting, but without what you stand on, a hop, the walk's bob or an emote's lift. An eye placed on it, lifted as
   * the camera is (CameraRig.lift), moves with the body you see without jumping onto a car's roof; in a car, the ground
   * under the car.
   */
  get playerGroundY() {
    return this.groundY;
  }

  /**
   * The weapons turned you to the aim after you were placed (updateRagdolls), while you aim or fire, the whole turn, the
   * pose's own with it: the model's step back from your feet goes the way it faces as drawn, and so does a stand-in.
   * Along the way the steps had you face, a crouched body moving sideways as it aimed or fired was drawn off to one
   * side, shaking as that way swung between the walk's and the aim's each frame.
   */
  private faceAsTurned() {
    const m = this.g.player.mesh,
      h = -m.rotation.y,
      { feet } = this;
    m.position.x = feet.x + Math.sin(h) * this.drawnAhead;
    m.position.z = feet.z - Math.cos(h) * this.drawnAhead;
    feet.yaw = -h;
  }

  /** Where your feet are drawn this frame, between the game's steps: the model itself stands back from them as you crouch. */
  get drawnFeet(): Readonly<StandSpot> {
    return this.feet;
  }

  /** Draws the frames without a style through this in place of the renderer: the film grade (render/film-grade.ts). */
  drawUnstyledThrough(drawer: Pick<ToonStyle, 'render'>) {
    this.unstyled = drawer;
  }

  /** Whether frames are drawn through a style. */
  get styled() {
    return this.style !== null;
  }

  /** The game's time (s) as this frame draws it: between the last two steps, as the cars and cats are, so what moves by it doesn't judder above 60 fps. */
  get drawnS() {
    return this.g.game.clockS - this.catsBetween.behindS;
  }

  /** Draws the scene again on the next frame while paused, for a change made in the pause menu or by a command. */
  redraw() {
    this.drawnPaused = false;
  }

  // a line that waits for the toast and any title card to clear, so it doesn't cut off what was just said; lines queued in the same step show one after another
  sayLater = (line: string) => {
    this.laterLines.push(line);
  };

  /** Drops the lines still waiting: a title card (Gripen!, Däckad!) moves the player, so what was about to be said no longer fits. */
  dropLater() {
    this.laterLines.length = 0;
  }

  start() {
    const { canvas } = this.g;
    addEventListener('resize', this.resize);
    if (window.ResizeObserver) new ResizeObserver(this.resize).observe(canvas);
    this.resize();
    requestAnimationFrame(this.frame);
  }

  startGame = (e: MouseEvent) => {
    const { $, game, view, canvas, coarse, input, startCam, toast } = this.g;
    game.started = true;
    $('intro').hidden = true;
    $('intro').inert = true; // it fades out (game.css): out of Tab's reach and a screen reader's while it does
    view.camYaw = startCam[0];
    view.camPitch = startCam[1];
    canvas.focus();
    const byMouse = (e as PointerEvent).pointerType ? (e as PointerEvent).pointerType === 'mouse' : !coarse; // by how Start was pressed: a tap on a touchscreen laptop shouldn't lock
    // A Start tap kept while the game loaded (#870, #542) is replayed after it, maybe past the few seconds a click lets
    // a page take the pointer: then the lock is left out, and the first click on the game takes it (Input's pointerdown)
    if (byMouse && (navigator.userActivation?.isActive ?? true)) input.lockMouse();
    toast(START_LINE, 5);
  };

  private resize = () => {
    const { canvas, renderer, camera } = this.g,
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    this.drawnPaused = false; // the resize cleared the canvas
  };

  private frame = (now: number) => {
    const g = this.g,
      {
        game,
        player,
        cars,
        input: { keys, joy },
      } = g;
    requestAnimationFrame(this.frame);
    // a frame the cap skips leaves `last` alone, so the next one runs all the time that passed: the game keeps its speed
    // and only the drawing is halved. A little under the interval, as a screen's frames never come at an exact multiple
    if (this.capFps > 0 && !game.paused) {
      const interval = 1000 / this.capFps;
      if (now < this.nextDraw - CAP_SLACK_MS) return;
      // advance the deadline by the interval, not from this frame, so frames that come late average out; after a stall
      // (more than an interval behind) start over rather than draw in a burst to catch up
      const due = this.nextDraw + interval;
      this.nextDraw = due >= now ? due : now + interval;
    } else this.nextDraw = -Infinity;
    this.lapAt = g.perf.startFrame(); // before the pause: a frame drawn while paused is timed but never ended, so the next start drops it
    const workStart = performance.now(),
      frameS = (now - this.last) / 1000,
      dt = clamp(frameS, 0, STEP_S * MAX_STEPS_PER_FRAME); // for what is drawn: the camera, the HUD and the effects ease by the frame's time
    this.last = now;
    if (game.paused) {
      if (g.passPausedTime(frameS)) this.drawnPaused = false; // the time of day doesn't pause: the clock is real time
      // the scene stands still but for the time of day: draw it as the menu opens, and again only when it changed, rather than
      // every frame. The whole frame, with no game time passing, so what the console changed shows too: the lamps after a
      // `time`, a car after a `go`
      if (!this.drawnPaused) {
        this.drawFrame(now, 0, 0);
        this.drawnPaused = true; // after drawing: a frame that threw is tried again
        g.showPaused();
      }
      return;
    }
    this.drawnPaused = false;
    // W and S: S brakes a car rolling forward, and at a stop the two are a burnout, Space handed on as held (#2866, #1182)
    const pcar = game.started && game.inCar ? game.pcar : null, // what you drive, none on foot or before Start
      pedals = carPedalsOf(
        this.pedals,
        game.started && !!keys.up,
        game.started && !!keys.down,
        game.started ? joy.y : 0,
        pcar ? pcar.v : null,
        !!pcar?.drift, // a slide past sideways reads as backing up: S still wins there, and ends it
        !!pcar && !pcar.T.twoWheel && pcar.T.locomotion !== Locomotion.WATER, // a bike hops on Space, a hull brakes on it
      ),
      burning = pedals.burning,
      mx = game.started ? clamp((keys.right ? 1 : 0) - (keys.left ? 1 : 0) + joy.x, -1, 1) : 0,
      my = pedals.throttle;
    // where the frame's real time becomes the game's time (game.clockS, the day, every rule): a time scale goes here, once
    const steps = this.clock.advance(frameS);
    for (let n = steps; n > 0; n--) {
      this.smoothing.remember(cars);
      this.smoothing.remember(this.playerOnly);
      this.smoothing.remember(g.cats);
      this.smoothing.remember(g.npcs);
      g.rememberNpcs();
      g.remote?.remember();
      // someone knocked down gets up between two steps, where their ragdoll lies (ragdolls.ts): drawn from there, not
      // swept from where they were hit
      for (const npc of g.npcs) if (npc.down) this.smoothing.forget(npc);
      this.playerYBefore = player.y;
      this.playerPhaseBefore = player.phase;
      this.divePitchBefore = this.dive.pitch;
      this.diveTwistBefore = this.dive.twist;
      this.worldYBefore =
        this.climbState.ladder >= 0 || g.tower.near(player.x, player.z)
          ? g.groundAt(player.x, player.z) + player.y
          : Number.NaN;
      this.lap(PerfSection.CROWD_MESHES); // the crowd's meshes are most of what is remembered
      const atMs = stepTimeMs(now, n - 1, this.clock.alpha);
      for (const update of this.stepStarts) update(atMs); // booked with the step's first lap
      this.step(STEP_S, mx, my, burning);
    }
    this.drawFrame(now, dt, steps * STEP_S);
    g.perf.endFrame(steps);
    g.timeFrame(workStart, frameS * 1000);
  };

  // a car that hits what you ride hard enough to hurt you on foot throws you off it, away from the car; a softer one only
  // pushes the horse aside, as it pushes you
  private hitWhileRiding(steered: RideControl) {
    const { ride: r, radiusM } = steered,
      { g } = this,
      { game, cars } = g;
    for (const c of cars) {
      if (Math.abs(r.x - c.x) > c.T.lengthM + radiusM || Math.abs(r.z - c.z) > c.T.lengthM + radiusM) continue;
      nearestOnSpine(c, r.x, r.z, _onCar);
      const dx = r.x - _onCar.x,
        dz = r.z - _onCar.z,
        d = Math.hypot(dx, dz),
        apart = bodyRadius(c) + radiusM;
      if (d >= apart || d <= 0.01) continue;
      const x0 = r.x,
        z0 = r.z;
      r.x += (dx / d) * (apart - d);
      r.z += (dz / d) * (apart - d);
      steered.bumped(x0, z0); // run into squarely it stops, rather than gallop on the spot against the car
      const a = c.mode === CarMode.AI ? c.h : c.vh,
        towardsMs = impactSpeed(Math.sin(a) * c.v, -Math.cos(a) * c.v, -dx / d, -dz / d),
        n = c.T.toy ? 0 : runOverHurt(towardsMs);
      if (n <= 0 || game.clockS - this.runOverAt < CRASH_COOL_S) continue;
      this.runOverAt = game.clockS;
      g.runOver(r.x, r.z, towardsMs);
      g.throwOffRide((dx / d) * THROWN_BY_CAR_M, (dz / d) * THROWN_BY_CAR_M, n);
      g.shake(n);
      return;
    }
  }

  /** One fixed step of the game's rules: the clock, health, you, the traffic, the people, the cats and the police. */
  private step(dt: number, mx: number, my: number, burning: boolean) {
    const g = this.g,
      {
        game,
        view,
        player,
        health,
        places,
        cars,
        input: { keys, joy },
      } = g;
    game.clockS += dt;
    this.diveSinceS += dt;
    g.stepDay(dt);
    if (game.started) regen(health, dt);
    if (health.hp <= 0) g.knockedOut(); // here, not where the hit lands: that can be halfway through moving the car
    if (game.titleCardShowT > 0) {
      game.titleCardShowT -= dt;
      if (game.titleCardShowT <= 0) g.hideTitleCard();
    }
    if (game.titleCardT > 0) {
      game.titleCardT -= dt;
      if (game.titleCardT <= 0 && game.titleCardShowT > 0) g.releaseTitleCard();
    }
    if (game.ramCool > 0) game.ramCool -= dt;
    g.updateTrisslott(dt);
    g.updatePotato(dt);
    this.lap(PerfSection.OTHER);

    let jump = game.jumpQ;
    game.jumpQ = false;
    // a toy you steer by remote takes the stick, and you stand still holding the remote: on foot all the same,
    // so a car can still run you over and the police still find you there
    const remote = g.remote;
    if (remote) {
      const steering = !!remote.steering && !game.ride;
      remote.step(dt, steering ? my : 0, steering ? mx : 0, steering && !!keys.brake);
      if (remote.steering) {
        mx = my = 0;
        jump = false;
      }
    }
    stepRock(g.rock, dt);
    const swam = !!player.swimming;
    player.swimming = false; // in a car, on a ladder or inside; on foot, worked out below
    if (game.inCar && game.pcar) {
      player.crouched = false; // in a seat, not ducked: crouch held as you got in counts again once you are out
      this.crouchK = 0; // and drawn up, so you get out standing
      this.swimK = 0; // and out of the water
      const c = game.pcar; // a hard crash in drive() can throw you off the bike (thrown-rider.ts): game.pcar is null after it
      g.drive(c, my, mx, g.spaceBrakes(c, !!keys.brake || burning, mx), dt, true); // S brakes a car; on the motocross Space slides or hops (cars.ts)
      ride(player, c);
      player.emote = null;
      standUp(g.knockdown);
      this.hold.car = this.stood = this.left = null;
      this.wetNow = false;
      this.climbState.ladder = -1;
      this.steady = false;
      this.dive.active = false;
      this.diveBackS = 0;
    } else if (g.rideControl) {
      // on a horse (lab horses): it carries you, steered as a car is, and you sit on it as you would in a car's seat
      const steered = g.rideControl,
        intent = this.rideIntent;
      player.crouched = false;
      this.crouchK = 0;
      intent.ahead = my;
      intent.steer = mx;
      // a touch stick asks as fast as it is pushed, any way forward; keys a walk, or with Shift (run) all it has
      intent.pace = joy.on ? Math.min(1, Math.hypot(mx, my)) : keys.run ? 1 : KEY_WALK_PACE;
      steered.step(dt, intent);
      player.emote = null;
      standUp(g.knockdown);
      this.hold.car = this.stood = this.left = null;
      this.swimK = 0;
      this.wetNow = false;
      this.climbState.ladder = -1;
      this.steady = false;
      this.dive.active = false;
      this.diveBackS = 0;
      // a car pushes it aside, or throws you off it, before you are put where it ended up
      this.hitWhileRiding(steered);
      if (g.rideControl) ride(player, steered.ride);
    } else if (!this.climbs(dt, mx, my, jump)) {
      carry(player, this.hold); // the car you're on moved since last step, and turned (#451)
      const x0 = player.x,
        z0 = player.z,
        y0 = player.y, // where you stood, for the jetties below
        aloft = y0 > 0 || player.floor > 0; // up off the ground: near the diving tower, kept at its height in the world as the ground under you changes
      if (game.titleCardT > 0 || places.inside) standUp(g.knockdown); // Gripen!, Däckad! or a safehouse: on your feet
      if (places.inside) g.thrown.cancel(); // thrown, you fly on under Däckad!: the respawn after it stands you up
      const moves = g.footMoves,
        input = this.footInput,
        down = isDown(g.knockdown) || g.thrown.down,
        live = !places.inside && game.titleCardT <= 0 && !g.posing && !down,
        wet = player.floor === 0 && g.inWater(player.x, player.z); // on a car's roof in the lake, you're dry
      input.jump = jump && live;
      input.jumpHeld = !!keys.brake && live;
      input.run = !!keys.run || joy.on;
      input.push = Math.min(1, Math.hypot(mx, my));
      input.standing = player.y === player.floor && player.vy <= 0; // on your floor as the step starts: a roof's pitch carries you up and down
      input.wading = input.standing && wet;
      // afloat where it's deep, on the bed as the step starts: in the air you aren't, and land on the bed first (#92)
      player.swimming =
        input.standing &&
        wet &&
        swimmingNow(swam, g.waterLevelAt(player.x, player.z) - g.groundAt(player.x, player.z), g.bodySizeK);
      const still = game.titleCardT > 0 || !!places.inside || g.posing || down;
      player.crouched = g.crouching() && input.standing && !wet && !down && !places.inside && !player.emote;
      if (down) stepKnockdown(g.knockdown, player, dt); // the fall's slide: the wall check below keeps it out of walls
      g.thrown.step(player); // one ragdoll step a game step: both are 1/60 s
      input.way = still ? null : wayOf(mx, my, view.camYaw);
      // a dive off the tower (#2603): a jump from one of its platforms takes off, and in the air the stick spins you
      // instead of walking you, holding Jump or crouch tucks, and you keep the take-off's speed
      const dive = this.dive,
        boardM = this.boardUnder(input.standing),
        takesOff = !dive.active && boardM > 0 && input.jump && live;
      if (dive.active && (!live || Math.hypot(player.x - this.diveAt.x, player.z - this.diveAt.z) > DIVE_JUMPED_M))
        dive.active = false; // knocked down, caught or moved: no score
      if (takesOff) {
        takeOff(dive, boardM, player.h, player.speed);
        this.divePitchBefore = this.diveTwistBefore = 0; // drawn from upright, not from the last dive's entry
        this.diveJumpS = 0;
      } else if (dive.active) {
        this.diveJumpS = input.jumpHeld ? this.diveJumpS + dt : 0;
        spin(dive, my, mx, this.diveJumpS >= DIVE_TUCK_HOLD_S || g.crouching(), dt);
        input.jump = input.jumpHeld = false; // the dive has Jump: no boost or hover in the air (sim/conny.ts)
      }
      if (boardM > 0 && this.boardBeforeM === 0) g.dives.onBoard();
      this.boardBeforeM = boardM;
      // after a scored dive, the stick let go and pushed again, or Jump, swims off instead of going back to the ladder
      if (this.diveBackS > 0) {
        if (input.push < SWIM_OFF_PUSH) this.stickFree = true;
        else if (this.stickFree) this.diveBackS = 0;
        if (jump || !live || !wet || Math.hypot(player.x - this.diveAt.x, player.z - this.diveAt.z) > DIVE_MOVED_M)
          this.diveBackS = 0;
      }
      if (dive.active && !takesOff) {
        player.x += dive.vx * dt;
        player.z += dive.vz * dt;
        player.speed = 0;
      } else
        walk(
          player,
          dt,
          mx,
          my,
          view.camYaw,
          {
            run: input.run,
            pace: moves?.pace ? moves.pace(player, dt, input) : 1, // a character's burst of speed takes its Jump press
            wet,
            still,
            crouched: player.crouched,
            swimming: player.swimming,
          },
          g.bounds,
        );
      _stood.x = x0;
      _stood.z = z0;
      g.collideOnFoot(player, WALL_R_M, _stood); // from where you stood: a knockdown's slide or a throw goes into a room only by its door
      // the diving tower's frame and railings, before what you stand on is found, so you never stand a step off its boards
      const nearTower = g.tower.near(player.x, player.z);
      if (nearTower) {
        g.tower.keepOff(player, x0, z0, g.groundAt(x0, z0) + y0);
        if (aloft) player.y += g.groundAt(x0, z0) - g.groundAt(player.x, player.z);
      }
      const xa = player.x,
        za = player.z;
      let on: Car | null = null; // the car you stand on, or pull yourself up onto: it neither pushes you off nor runs you over
      let isOnRoof = false; // whether your floor this step is a roof
      // a character's moves before the floor (a boost, a slam), so the floor takes them in; in the air over water a boost
      // still goes, and only take-off waits for dry ground, below
      const wasOnFloor = input.standing,
        charHop = moves ? moves.hop(player, dt, input) : HOP,
        how = dive.active ? HOP : charHop; // a dive flies the box person's hop (#2603): the same time in the air for everyone
      if (places.inside) player.floor = 0;
      else {
        on = standOn(player, cars, dt, this.left, this.stood, how.grabsEdges);
        const roof = roofFloor(player, g.roofs, dt, wasOnFloor, !this.fromRoof && how.grabsEdges);
        if (roof > player.floor) {
          player.floor = roof;
          on = null; // up on a roof above the car, it no longer carries you
        }
        isOnRoof = roof > 0 && player.floor === roof;
      }
      if (!places.inside)
        for (const c of cars) {
          // the cheap box first: it leaves out nearly every car, before its top is worked out
          if (c === on || Math.abs(player.x - c.x) > c.T.lengthM || Math.abs(player.z - c.z) > c.T.lengthM) continue;
          if (player.y >= carTopAt(c, player.x, player.z) - 0.05) continue; // above its body: stepping off it, say
          nearestOnSpine(c, player.x, player.z, _onCar);
          const dx = player.x - _onCar.x,
            dz = player.z - _onCar.z,
            d = Math.hypot(dx, dz),
            apart = bodyRadius(c) + PERSON_RADIUS_M;
          if (d < apart && d > 0.01) {
            // in the air (just off a car, or a jump that fell short), you slide off its side rather than being thrown clear
            const out = player.y > player.floor ? Math.min(apart - d, AIR_PUSH_MS * dt) : apart - d;
            player.x += (dx / d) * out;
            player.z += (dz / d) * out;
            const a = c.mode === CarMode.AI ? c.h : c.vh,
              towardsMs = impactSpeed(Math.sin(a) * c.v, -Math.cos(a) * c.v, -dx / d, -dz / d), // the car's speed towards you
              n = c.T.toy ? 0 : runOverHurt(towardsMs); // a toy weighs two kilos: it pushes you, never hurts you
            if (n > 0 && game.clockS - this.runOverAt >= CRASH_COOL_S) {
              this.runOverAt = game.clockS;
              g.runOver(player.x, player.z, towardsMs);
              g.hurtPlayer(n);
              g.shake(n);
              if (health.hp <= 0) break;
            }
          }
        }
      g.offDeck?.(player, x0, z0, y0); // wading beside a jetty, its side stops you; walked or pushed
      if (nearTower && aloft && (player.x !== xa || player.z !== za)) {
        // moved after the floor was found: it and you stay where they are in the world, over the new ground
        const shift = g.groundAt(xa, za) - g.groundAt(player.x, player.z);
        player.y += shift;
        if (player.floor > 0) player.floor = Math.max(0, player.floor + shift);
      }
      this.steady = nearTower && aloft && !Number.isNaN(this.worldYBefore);
      const wetNow = player.floor === 0 && g.inWater(player.x, player.z); // after this step's move: take-off and wading depth follow where the player stands now
      this.wetNow = wetNow;
      hop(player, dt, input.jump && !wetNow, how); // on foot, Space and the touch Jump button jump, unless a move took the press
      const standing = player.y === player.floor;
      if (dive.active) this.diveStep(standing, takesOff, wetNow);
      else if (boardM > 0 && !standing) this.fellOffBoard = !this.pressTaken; // stepped off without a jump: a plain fall
      if (standing && boardM === 0) this.pressTaken = false;
      if (standing && this.diveSplashed) {
        this.diveSplashed = false;
        player.landedMs = 0; // the dive's own splash is heard (g.dives), not the footsteps' landing on the bed under it
      }
      if (standing && this.fellOffBoard) {
        this.fellOffBoard = false;
        if (wetNow) g.dives.fellIn();
      }
      if (this.diveBackS > 0) {
        this.diveBackS -= dt;
        if (this.diveBackS <= 0) this.backOnLadder();
      }
      if (standing) {
        this.fromRoof = isOnRoof;
        game.onRoof = isOnRoof && player.floor >= OUT_OF_REACH_M;
      }
      if (this.stood && on !== this.stood) this.left = this.stood; // stepped off it
      if (standing && on !== this.left) this.left = null; // landed: on the ground, or on another car
      this.stood = on && standing ? on : null;
      holdCar(this.hold, on); // in the air above it or climbing onto it too, so a moving car doesn't drive out from under you
      // in the air over the ground or over the car you stand on (#451); moving, jumping, Gripen! or Däckad! and a
      // safehouse end an emote at once (#296)
      const air = player.y > player.floor;
      stepEmote(player, dt, player.speed > 0 || air || wetNow || down || game.titleCardT > 0 || !!places.inside);
    }
    // stamina (#92): it runs down while you swim and fills up out of deep water; at its end you drown. It holds while
    // something else has the game, and once a title card is up: whatever put it up this step is the one outcome
    // and while a scored dive waits to put you back on the ladder (#2603): diving doesn't tire you
    const held =
        !game.started || game.titleCardT > 0 || health.god || g.posing || !!g.remote?.steering || this.diveBackS > 0,
      tiring = stepStamina(
        g.stamina,
        dt,
        held
          ? StaminaUse.HELD
          : player.swimming
            ? player.speed > 0
              ? StaminaUse.STROKING
              : StaminaUse.TREADING
            : this.wetNow
              ? StaminaUse.WADING
              : StaminaUse.DRY,
      );
    if (tiring === StaminaEvent.OUT) g.drowned();
    else if (tiring !== StaminaEvent.NONE) g.toast(tiring === StaminaEvent.TIRED ? TIRED_LINE : SPENT_LINE);
    this.lap(PerfSection.PLAYER);
    const T = game.ride ?? player;
    for (const c of cars) if (c.mode === CarMode.AI) g.updateTraffic(c as TrafficCar, dt); // spawnTraffic gives every 'ai' car its place on the road
    this.pruneT -= dt;
    if (this.pruneT <= 0) {
      this.pruneT = PRUNE_S;
      g.pruneCars(T);
    }
    this.lap(PerfSection.TRAFFIC);
    g.updateNpcs(T, dt);
    this.lap(PerfSection.PEOPLE);
    g.updateCats(T, dt);
    this.lap(PerfSection.CATS);
    this.chased = g.wanted.update(dt, T, player.speed, !game.ride && !places.inside, !game.ride && game.onRoof); // inside a safehouse the police wait outside, as for a car; under a roof you're on, too
    this.lap(PerfSection.POLICE);
    for (const { update, section } of this.stepUpdates) {
      update(dt);
      this.lap(section);
    }
    if (game.started) g.updateClosingTime(dt); // last, so he waits for a toast from this step
    this.lap(PerfSection.OTHER);
  }

  /**
   * A step on a ladder (#2603), in place of walking: you take one by pushing into it at a landing, standing and able to
   * move, and are let go of it, where you are, by a knockdown, Gripen!, a safehouse, the character builder or anything
   * that moves you off it (a respawn, `go`). True while you're on it, and on the step you get off.
   */
  private climbs(dt: number, mx: number, my: number, jump: boolean) {
    const g = this.g,
      { game, player } = g,
      c = this.climbState,
      at = this.climbAt,
      live = !g.places.inside && game.titleCardT <= 0 && !g.posing && !isDown(g.knockdown) && !g.thrown.down;
    if (c.ladder >= 0 && (!live || player.x !== at.x || player.z !== at.z)) c.ladder = -1;
    const way = wayOf(mx, my, g.view.camYaw),
      push = Math.min(1, Math.hypot(mx, my)),
      { ladders } = g.tower;
    if (c.ladder < 0) {
      const standing = player.y === player.floor && player.vy <= 0;
      if (!live || !standing || way === null) return false;
      if (!grab(c, ladders, player.x, player.z, g.groundAt(player.x, player.z) + player.y, way, push)) return false;
    }
    const ladder = ladders[c.ladder],
      end = climb(c, ladder, way, push, jump, dt, at);
    player.x = at.x;
    player.z = at.z;
    player.h = Math.atan2(ladder.fx, -ladder.fz); // facing it; stepped off, facing on the way you climbed
    player.y = at.feetY - g.groundAt(at.x, at.z);
    if (end === ClimbEnd.LANDING) player.y = Math.max(0, player.y); // stepped off, standing
    player.floor = end === ClimbEnd.LET_GO ? 0 : player.y; // let go, you fall from there
    player.vy = player.speed = 0;
    player.crouched = false;
    player.emote = null;
    this.hold.car = this.stood = this.left = null;
    this.wetNow = false;
    this.steady = !Number.isNaN(this.worldYBefore);
    game.onRoof = player.y >= OUT_OF_REACH_M; // high on it, out of reach as on a roof; let go there, until you land
    return true;
  }

  // the platform of the tower you stand on (#2603): how high it is over the water (m), 0 off them
  private boardUnder(standing: boolean) {
    const { player } = this.g,
      { tower } = this.g.dives;
    if (!standing || player.floor <= 0) return 0;
    const top = tower.topAt(player.x, player.z);
    return Math.abs(this.g.groundAt(player.x, player.z) + player.y - top) < BOARD_EPS_M ? top - tower.level : 0;
  }

  // a dive's step after the hop (#2603): scored as the body's middle meets the water, or where you land in water too
  // shallow for that; landing on the boards scores nothing, and a take-off that didn't leave them (a character's move
  // took the jump) ends with nothing said
  private diveStep(standing: boolean, tookOff: boolean, wetNow: boolean) {
    const g = this.g,
      { player } = g,
      dive = this.dive;
    this.diveAt.x = player.x;
    this.diveAt.z = player.z;
    const middleY = g.groundAt(player.x, player.z) + player.y + DIVE_MIDDLE_M * g.bodySizeK;
    if (!tookOff && (standing ? wetNow : middleY <= g.waterLevelAt(player.x, player.z))) {
      const r = score(dive);
      this.lastDive = r;
      this.diveSinceS = 0;
      this.diveBackS = DIVE_BACK_S;
      this.stickFree = false;
      this.diveSplashed = true;
      g.dives.finished(r, dive.fromM, player.x, player.z);
    } else if (standing) {
      dive.active = false;
      if (tookOff) this.pressTaken = true;
      else if (this.boardUnder(true) !== dive.fromM) g.dives.landedDry(); // a hop on the board is no dive
    }
  }

  /** After a scored dive (#2603): at the foot of the tower's ladder, holding it, to climb again. A cut, not a sweep. */
  private backOnLadder() {
    const g = this.g,
      { player } = g,
      c = this.climbState,
      at = this.climbAt,
      ladder = g.dives.tower.ladders[0];
    this.diveBackS = 0;
    c.ladder = 0;
    c.t = 0;
    climb(c, ladder, null, 0, false, 0, at);
    player.x = at.x;
    player.z = at.z;
    player.h = Math.atan2(ladder.fx, -ladder.fz);
    player.y = player.floor = at.feetY - g.groundAt(at.x, at.z);
    player.vy = player.speed = 0;
    player.swimming = false;
    this.smoothing.forget(player);
    this.playerYBefore = player.y;
    this.steady = false;
  }

  /** Whether a dive is under way (#2603): your hands are taken, as on a ladder, so no weapon. */
  get isDiving() {
    return this.dive.active;
  }

  /** A dive under way (#2603), or the last one's outcome: for the test hook. */
  get diving() {
    return { active: this.dive.active, fromM: this.dive.fromM, last: this.lastDive, backS: this.diveBackS };
  }

  /** The ladder you're on and how far up it (#2603), or null. */
  get climbing(): Readonly<ClimbState> | null {
    return this.climbState.ladder >= 0 ? this.climbState : null;
  }

  /** Draws a frame: the cars and you between the last two steps, the effects, the camera and the HUD. dt is 0 while paused. */
  private drawFrame(now: number, dt: number, steppedS: number) {
    const g = this.g,
      { game, player, cars } = g,
      alpha = this.clock.alpha,
      at = this.at,
      focus = this.focus;
    // decided before this frame's hits, so the frame that lands one still draws it and the hold starts after: the picture
    // holds on the impact. Half a frame of slack, as dt jitters around a frame and 2/60 - dt - dt is often a hair over 0,
    // which would hold a frame longer; a paused frame (dt 0) always draws, for the menu
    const holding = dt > 0 && this.holdS > dt / 2;
    if (!holding) this.holdS = 0;
    for (const c of cars) if (this.smoothing.between(c, alpha, at) || this.carsToPlace.has(c)) g.drawCarAt(c, at); // between writes at either way
    this.carsToPlace.clear();
    this.lap(PerfSection.CAR_MESHES);
    const inCar = game.inCar && !!game.pcar;
    if (inCar && !this.wasInCar) g.pose.rest(); // the motocross's rider turns only the limbs: a pet's bent elbow and treat go
    this.wasInCar = inCar;
    if (game.inCar && game.pcar) {
      this.smoothing.between(game.pcar, alpha, at);
      focus.steady = false;
      focus.floor = focus.y = game.pcar.air; // off a lip the camera rises with the car (#117 part 3), easing after it
      this.groundY = g.groundAt(at.x, at.z); // the car as drawn: player.x and z stay where you got in
    } else if (g.rideControl) {
      // on a horse you are where it is each step, so drawn between your own steps; its meshes seat your body on it
      this.smoothing.between(player, alpha, at);
      focus.steady = false;
      focus.floor = focus.y = 0;
      this.groundY = g.groundAt(at.x, at.z);
    } else if (g.thrown.down) {
      // thrown off the bike: the ragdoll poses you, and player.x and z, which follow its hips, lead the camera
      this.smoothing.between(player, alpha, at);
      poseThrown(player.mesh, g.thrown.shown(alpha)!);
      this.wasThrown = true;
      this.drawnYaw = player.mesh.rotation.y; // posed by poseThrown: faceAsTurned would move the mesh off the ragdoll's hips
      this.groundY = g.groundAt(at.x, at.z);
      const feet = this.feet;
      feet.x = at.x;
      feet.y = this.groundY;
      feet.z = at.z;
      feet.yaw = -at.h;
      focus.floor = focus.y = 0;
    } else {
      if (this.wasThrown) releaseThrown(player.mesh);
      this.wasThrown = false;
      this.smoothing.between(player, alpha, at);
      // up on the diving tower or a ladder, between two heights in the world, as the ground under you can drop a step's width away
      const drawnGround = this.steady ? g.groundAt(at.x, at.z) : 0,
        shift = this.steady ? g.groundAt(player.x, player.z) - drawnGround : 0, // y over the ground drawn under you, not under where the step left you
        y = this.steady
          ? this.worldYBefore + (drawnGround + shift + player.y - this.worldYBefore) * alpha - drawnGround
          : this.playerYBefore + (player.y - this.playerYBefore) * alpha,
        // the phase only grows while you walk and shrinks towards 0 while you stand, never wrapping, so a plain blend is safe
        phase = this.playerPhaseBefore + (player.phase - this.playerPhaseBefore) * alpha,
        // how far the last step is behind this frame (s): the timed poses below are drawn that much before where it left
        // them, clamped for one begun since the last step
        behindS = (1 - alpha) * STEP_S,
        e = player.emote,
        air = player.y > player.floor,
        fallen = downShare(g.knockdown, Math.max(0, g.knockdown.t - behindS)),
        swing = g.swing,
        climbing = this.climbState.ladder >= 0,
        level = g.waterLevelAt(at.x, at.z),
        ease = Math.min(1, dt * SWIM_EASE_PER_S);
      // into swimming and out of it, eased (#92); at once on a ladder, or where there's no water to swim in, as after a respawn
      this.swimK = level === -Infinity || climbing ? 0 : this.swimK + ((player.swimming ? 1 : 0) - this.swimK) * ease;
      if (this.swimK < 1e-3) this.swimK = 0;
      this.strokeK += ((player.speed > 0 ? 1 : 0) - this.strokeK) * ease;
      // a dive (#2603), and for a moment after it hits the water, drawn as it went in
      const last = this.lastDive,
        diving = !fallen && !climbing && (this.dive.active || (!!last && this.diveSinceS < DIVE_HOLD_S));
      const swimK = this.swimK,
        // petting a cat: over what you carry, which the pose puts away while it lasts; never drawn while you swim, climb or dive
        pet = !fallen && !swing && !e && !swimK && !climbing && !diving ? g.petting : null,
        petAt = pet ? petDrawn(pet, pet.cat.size, g.groundAt(pet.x, pet.z), this.petAt) : null,
        // a held model (the shovel) in your arm: you stay up, as a crouch would drive it into the ground
        carry =
          !fallen &&
          !swing &&
          !e &&
          !swimK &&
          !pet &&
          !climbing &&
          g.wandArmRad === null &&
          !g.remote?.steering &&
          g.carried
            ? g.pose.carry(g.carried, phase, air)
            : null,
        posed = fallen
          ? g.pose.down(fallen)
          : diving
            ? g.pose.dive(this.dive.active ? this.dive.tucked : last?.kind === DiveKind.BOMB)
            : swing
              ? g.pose.swing(
                  swing.move,
                  Math.max(0, swing.k - behindS / MELEE_MOVES[swing.move].swingS),
                  g.carried ?? null,
                )
              : e
                ? g.pose.emote(e.id, Math.max(0, e.t - behindS))
                : swimK
                  ? g.pose.swim(phase, this.drawnS, this.strokeK, swimK)
                  : petAt
                    ? g.pose.pet(petAt, now / 1000)
                    : g.wandArmRad !== null
                      ? g.pose.wand(now / 1000, g.wandArmRad, player.phase, air)
                      : g.remote?.steering
                        ? g.pose.remote(now / 1000)
                        : climbing
                          ? g.pose.climb(this.climbState.phase)
                          : carry || g.pose.walk(phase, air);
      this.crouchK += ((player.crouched ? 1 : 0) - this.crouchK) * Math.min(1, dt * CROUCH_EASE_PER_S);
      // down by the cat, eased by the pet's own curve; in a hug the pet's alone, as the cat is held at your standing height
      if (petAt) this.crouchK = petAt.cradle > 0 ? petAt.crouch : Math.max(this.crouchK, petAt.crouch);
      if (this.crouchK < 1e-3 || fallen || e || carry || diving) this.crouchK = 0; // knocked flat, in an emote, carrying or diving: up at once
      const pose = diving ? posed : g.pose.crouch(posed, this.crouchK), // the dive's tuck shortens the legs itself
        m = player.mesh,
        size = m.scale.y, // a character drawn smaller than the box person (?character=lillebror) sits and bobs to scale
        poseLift = pose.lift * size,
        lift = y + poseLift,
        lean = pose.lean + (fallen ? 0 : rockLean(g.rock, Math.max(0, g.rock.t - behindS))); // a heavy gun's recoil
      // the blob shadow stays flat on the ground, in the turned model's own frame: under your feet, which a crouch puts
      // ahead of the model (pose.ahead), or knocked flat, under your middle
      const down = (0.06 - lift) / size,
        along = fallen ? LYING_SHADOW_M * Math.sin(lean) : pose.ahead, // in the model's own units, as `down`
        c = Math.cos(lean),
        s = Math.sin(lean);
      m.blob.position.y = down * c + along * s;
      m.blob.position.z = -down * s + along * c;
      m.blob.rotation.x = -lean;
      // where your feet are drawn, before the pose: wading, on the bed, or nearer the surface for a smaller body (#1226);
      // swimming, eased towards treading water at the surface, or floating on your back there as you're knocked flat
      const wadeY = wadingFeetY(g.groundAt(at.x, at.z) + y, this.wetNow ? level : -Infinity, size),
        swimY = level - (TREAD_FEET_M - (TREAD_FEET_M - FLOAT_FEET_M) * fallen) * size,
        standY = swimK ? wadeY + (swimY - wadeY) * swimK : wadeY;
      // a sit takes the eye down with you, and a crouch; a bob or a dance doesn't
      this.groundY = standY - y + (e ? Math.min(0, poseLift) : 0) - CROUCH_DROP_M * this.crouchK * size;
      const ahead = pose.ahead * size;
      this.drawnAhead = ahead;
      m.position.set(at.x + Math.sin(at.h) * ahead, standY + poseLift, at.z - Math.cos(at.h) * ahead);
      m.rotation.set(lean, -at.h + pose.twist, 0, 'YXZ'); // heading last, so the lean is forward whichever way you face
      if (diving) {
        // turned about the body's middle, which falls with you; for a moment after the water it stays as it went in:
        // flat on the surface for a magplask, a ball in it for a bomben, and under it for a clean entry
        const d = this.dive,
          middle = DIVE_MIDDLE_M * size;
        g.pose.diveTurn(
          at.x,
          d.active
            ? standY + middle
            : level - (last?.kind === DiveKind.MAGPLASK ? 0 : last?.kind === DiveKind.BOMB ? 0.1 : 1.2) * size,
          at.z,
          -at.h,
          pose.lean + // a ball's curl, drawn on top of the somersault
            (d.active
              ? this.divePitchBefore + (d.pitch - this.divePitchBefore) * alpha
              : last?.kind === DiveKind.MAGPLASK
                ? (Math.round(d.pitch / Math.PI - 0.5) + 0.5) * Math.PI // flat on the water, as its line says
                : d.pitch),
          d.active ? this.diveTwistBefore + (d.twist - this.diveTwistBefore) * alpha : d.twist,
          middle,
        );
      }
      if (this.isBlobHidden !== diving) {
        this.isBlobHidden = diving;
        m.blob.visible = !diving; // a shadow lying flat on the ground doesn't turn with you
      }
      this.drawnYaw = -at.h + pose.twist;
      if (petAt) g.pose.reach(petAt.hand, petAt.reach); // the hand on the cat, now the body is where it's drawn
      const feet = this.feet;
      feet.x = at.x;
      feet.y = standY;
      feet.z = at.z;
      feet.yaw = -at.h;
      focus.floor = player.floor + shift;
      focus.y = y;
      focus.steady = this.steady;
    }
    // a toy you steer by remote: the camera follows it, while you stand drawn where you are
    const toyCar = game.ride ? null : (g.remote?.steeredCar ?? null);
    if (toyCar) {
      this.smoothing.between(toyCar, alpha, at);
      focus.floor = focus.y = toyCar.air;
      focus.steady = false;
    } else if (!game.ride && g.remote?.drawnAt(alpha, this.toyAt)) {
      const toy = this.toyAt;
      at.x = toy.x;
      at.z = toy.z;
      at.h = toy.h;
      focus.floor = focus.y = toy.y;
      focus.steady = false;
    }
    focus.x = at.x;
    focus.h = at.h; // the trailer rig's cameras (capture-hook.ts) aim by it
    focus.z = at.z;
    this.lap(PerfSection.OTHER);

    const T = game.ride ?? player;
    this.catsBetween.behindS = (1 - alpha) * STEP_S;
    g.drawCats(dt, this.catsBetween);
    // not while paused, as updateRagdolls below: the weapons pose their dancers and stumblers over the crowd's pose, and
    // nothing moves the crowd while paused, so the pose drawn last is still right
    if (!game.paused) g.drawNpcs(this.npcPose, alpha);
    this.lap(PerfSection.CROWD_MESHES);
    g.updatePlaces(dt);
    this.lap(PerfSection.EFFECTS);
    g.updateLights();
    this.lap(PerfSection.LIGHTS);
    g.updateDriftFx(dt, game.inCar ? game.pcar : null, at); // at: your car as drawn, from above
    this.lap(PerfSection.EFFECTS); // the drift's sparks, skid marks and tyre smoke
    g.updateVehicles(T, dt);
    this.lap(PerfSection.CAR_MESHES);
    g.updateSmoke(dt, T);
    g.updatePuffs(dt);
    g.updateBanknotes(dt);
    g.updateConfetti(dt);
    this.lap(PerfSection.EFFECTS);
    // not while paused: the weapons read a menu as a reason to let go, and would drop a throw being wound up
    if (!game.paused) g.updateRagdolls(dt);
    if (!game.ride && g.player.mesh.rotation.y !== this.drawnYaw) this.faceAsTurned();
    this.lap(PerfSection.RAGDOLLS);
    if (this.chased) {
      this.blinkT += dt;
      if (this.blinkT > BLINK_S) {
        this.blinkT = 0;
        this.blink = !this.blink;
        g.barMat.color.copy(g.barColours[this.blink ? 1 : 0]);
      }
    }
    g.updateBodies(T, steppedS);
    this.lap(PerfSection.CAR_MESHES);
    for (const { update, section } of this.frameUpdates) {
      update(alpha);
      this.lap(section);
    }

    g.updateDaylight(dt);
    g.cameraRig.update(focus, now, dt);
    this.lap(PerfSection.CAMERA);
    for (const { update, section } of this.overlayUpdates) {
      update();
      this.lap(section);
    }

    // HUD
    g.drawHearts(dt);
    g.updateHud(dt);
    if (!g.toasting && this.laterLines.length && game.titleCardShowT <= 0 && !game.paused) {
      g.toast(this.laterLines.shift() as string, 3);
    }
    this.signT -= dt;
    if (this.signT <= 0) {
      this.signT = SIGN_S;
      g.updateSign(T);
      g.catRideLines();
      g.closeMenuIfLeft();
      g.updatePrompt();
      g.drawHealth();
    }
    g.drawMini(T);
    this.lap(PerfSection.HUD);
    // the canvas keeps the last picture until the next draw
    if (holding) this.holdS -= dt;
    else this.draw();
    this.lap(PerfSection.RENDER);
  }

  private draw() {
    this.g.sizeCanvas();
    this.g.drawWithoutOwn(this.drawScene, this.feet);
  }

  // through the style when it's on, so pausing keeps the look
  private drawScene = () => {
    const { scene, camera, renderer } = this.g;
    if (this.style) {
      this.style.render(scene, camera);
      return;
    }
    // the scene's matrices before three's render, timed as the walk as the style times them, so `render` holds the same
    // work with the style on or off and two readings compare
    const autoUpdate = scene.matrixWorldAutoUpdate;
    if (autoUpdate) scene.updateMatrixWorld();
    this.lap(PerfSection.SCENE_WALK);
    try {
      scene.matrixWorldAutoUpdate = false;
      (this.unstyled ?? renderer).render(scene, camera);
    } finally {
      scene.matrixWorldAutoUpdate = autoUpdate;
    }
  };
}
