// The engine of the car you drive (#580): a loop that starts as you get in, follows the car every frame and stops as
// you get out. Getting in, the key turns once the door has shut, and the starter turns the engine's own sound over
// below its idle until it catches, flares and settles (startRevs); getting out, it is switched off with a shudder. It
// sounds from under the car's bonnet, so it is heard where the car is seen. It reads the car and never writes it, as
// the drawing does. Other cars' engines play through the same class, one per car heard (other-cars.ts).
import { type Car, CarMode, TURBO_S } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { MAX_STEPS_PER_FRAME, STEP_S } from '#game/sim/fixed-step';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { engineSoundFor, SOUND, type SoundId } from '#game/sim/sounds/library';
import { BUS } from '#game/sim/sounds/patch';
import {
  BOOST_PHASE,
  BOOST_REVS,
  type BoostSpark,
  boostKick,
  boostShares,
  CHARGE_LET_OFF_S,
  CHARGE_LET_OFF_THROTTLE,
  chargeShares,
  type Driving,
  type EngineShares,
  engineShares,
  followBurnout,
  followLoad,
  type LoadInput,
  newBurnoutRevs,
  newEngineLoad,
  newEngineShares,
  newGearbox,
  newStartShares,
  startShares,
} from '#game/sim/sounds/revs';
import { burnout, type Sliding, TURBO_SPARK, type TurboSpark, turboSpark } from '#game/sim/sounds/tyres';
import { accelOf, topSpeedOf } from '#game/sim/upgrades';
import type { Mixer } from './mixer.svelte';
import type { WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';
import type { RecordedEngine } from './recorded-engine';

/** frames between two tries to start an engine that the player wouldn't start (sound off, the voices full) */
const RETRY_FRAMES = 30;

/**
 * how long after you get in the key is turned (s): after the door's thunk, which comes 0.22 s in (car-doors.ts), and
 * its ring, so the two are heard one after the other. Touching the throttle before then starts the engine at once.
 */
export const KEY_TURNS_AFTER_S = 0.6;

/**
 * how long the starter turns the engine before it catches (s): the STARTER input is on this long. Touching the throttle catches it sooner.
 */
export const CRANK_S = 0.8;

/**
 * a boost that ends with less than this left (s) ran out by itself, and crackles; one cut short by a wall or water,
 * which empty it at once, doesn't. More than a frame's worth at the 15 frames a second the steps still keep up with
 */
const BOOST_RAN_OUT_S = 0.1;
/** a boost that grows by more than this in a frame (s) was fired again, by another drift */
const BOOST_REFIRED_S = 0.05;
/** the longest a frame counts for in the burnout's rise and fall (s) */
const MAX_DT_S = 0.1;

/** how far ahead of and behind the car the ground is read for the slope its engine works against (m) */
const GRADE_REACH_M = 4;

/** the engine is this far ahead of the car's middle, and this far above the ground under it (m) */
const ENGINE_AHEAD_M = 1.4;
const ENGINE_UP_M = 0.7;

/** What it reads of a car: what its engine is doing, and where it is. */
export type EngineCar = Pick<
  Car,
  | 'type'
  | 'model'
  | 'v'
  | 'thr'
  | 'brk'
  | 'wet'
  | 'drift'
  | 'charge'
  | 'boost'
  | 'dmg'
  | 'T'
  | 'mods'
  | 'limiterOff'
  | 'x'
  | 'z'
  | 'h'
  | 'vh'
  | 'mode'
>;

/**
 * Whose engine it is: the car you drive's, whose key turns and starter cranks as you get in and which quiets the
 * engines' bus under the pause menu (only one engine should), or another car's (other-cars.ts), which does neither.
 */
export const ENGINE_ROLE = { OWN: 'own', OTHER: 'other' } as const;
export type EngineRole = (typeof ENGINE_ROLE)[keyof typeof ENGINE_ROLE];

/** How an engine is heard: the car you drive's, or (other-cars.ts) one that passes you. */
export interface EngineHearing {
  /** which sound a car's engine plays; its model's when left out */
  soundOf?: (car: EngineCar) => SoundId;
  /** whose engine it is; the car you drive's when left out */
  role?: EngineRole;
}

export class EngineSound {
  private car: EngineCar | null = null;
  // the car you are in, running or a wreck: what tells getting in and out from a car being wrecked under you
  private driven: EngineCar | null = null;
  // when the key is turned, on `now`'s clock (s); null when it isn't waiting to be
  private keyAt: number | null = null;
  // when the key was turned, on `now`'s clock (s): the start runs from it; null once the engine idles
  private turnedAt: number | null = null;
  private voice: PlayingSound | null = null;
  private retryIn = 0;
  // the recorded engine's voice beside the synth's, for the cars it plays for (?lab=recorded-engine)
  private recordedVoice: PlayingSound | null = null;
  private recordedRetryIn = 0;
  // what the pause last set the bus to, so a mute from elsewhere (the settings, the console) isn't undone every frame
  private wasPaused = false;
  private readonly gearbox = newGearbox();
  private readonly shares = newEngineShares();
  private readonly start = newStartShares();
  private readonly spin = newBurnoutRevs();
  // what the burnout reads of the car: only the throttle, the brake, the speed and the water count
  private readonly sliding: Sliding = { speedMs: 0, throttle: 0, braking: false, slipRad: 0, wet: false, chargeS: 0 };
  // the clock at the last frame, for the burnout's rise and fall; null before the first
  private lastS: number | null = null;
  // the boost: how much was left last frame, which spark fired it, when it fired and when its crackle ends, on `now`'s
  // clock (s)
  private lastBoost = 0;
  private spark: BoostSpark = TURBO_SPARK.BLUE;
  private firedAt = Number.NEGATIVE_INFINITY;
  private crackleUntil = 0;
  // the drift's charge: the spark it had reached last frame, and when the let-off at the last step ends, on `now`'s clock
  private lastSpark: TurboSpark = TURBO_SPARK.NONE;
  private letOffUntil = 0;
  // the spark whose lift the revs have: the new one's only once the let-off is over
  private liftedSpark: TurboSpark = TURBO_SPARK.NONE;
  private isLettingOff = false;
  // what the car is doing, filled in each frame rather than made anew
  private readonly driving: Driving = { speedMs: 0, topMs: 0, throttle: 0, damageShare: 0 };
  // how hard the engine works, which its sound's throttle is: full pulling, easing to a cruise holding a speed
  private readonly load = newEngineLoad();
  private readonly loading: LoadInput = {
    throttle: 0,
    speedMs: 0,
    fullAccelMs2: 0,
    grade: 0,
    isSliding: false,
    nowS: 0,
    phaseS: 0,
  };
  // the engines' fader: quiet while the game stands still under the pause menu, where no frame moves the sound
  private readonly bus: { muted: boolean };
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly soundOf: (car: EngineCar) => SoundId;
  private readonly isOwn: boolean;
  /**
   * the recorded engine (?lab=recorded-engine, #1332), once its loops are loaded: for its cars it plays beside the
   * synth, which it has near idle and hands over as the revs climb
   */
  recorded: Pick<RecordedEngine, 'plays' | 'play' | 'fade'> | null = null;

  /** For the test hook: whether its engine plays now, not fading out. */
  get isPlaying(): boolean {
    return this.voice !== null && !this.voice.isEnding;
  }
  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    mixer: Pick<Mixer, 'buses'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** a clock in seconds, for the crank's length: frames come at the screen's rate, not a fixed one */
    private readonly now: () => number,
    { soundOf = engineSoundFor, role = ENGINE_ROLE.OWN }: EngineHearing = {},
  ) {
    this.bus = mixer.buses[BUS.ENGINE];
    this.soundOf = soundOf;
    this.isOwn = role === ENGINE_ROLE.OWN;
  }

  /**
   * Once a frame: `car` is the one being driven, or null on foot. A wreck's engine is dead. `lastLeft` is the car you
   * last stepped out of yourself: leaving one any other way (sent back to Torget, busted, knocked out) doesn't switch
   * it off, as nobody turns a key.
   */
  update(car: EngineCar | null, paused: boolean, lastLeft: EngineCar | null = null) {
    if (this.isOwn && paused !== this.wasPaused) {
      this.bus.muted = paused;
      this.wasPaused = paused;
    }
    const running = car && car.dmg < DMG_MAX ? car : null;
    const gotIn = !this.driven && car;
    const gotOut = this.driven && !car;
    this.driven = car;
    if (running !== this.car) {
      // out of the car, into another, or it was wrecked: the old engine dies away by its own release
      this.voice?.stop();
      this.voice = null;
      this.recordedVoice?.stop();
      this.recordedVoice = null;
      this.recordedRetryIn = 0;
      if (gotOut && this.car && this.car === lastLeft && this.caught())
        this.player.play(SOUND.ENGINE_OFF, undefined, this.place(this.car));
      this.car = running;
      this.gearbox.gear = 0;
      this.retryIn = 0;
      this.turnedAt = null;
      this.keyAt = gotIn && running && this.isOwn ? this.now() + KEY_TURNS_AFTER_S : null;
      this.spin.revs = 0;
      this.lastS = null;
      this.lastBoost = running?.boost ?? 0;
      this.firedAt = Number.NEGATIVE_INFINITY;
      this.crackleUntil = 0;
      this.lastSpark = TURBO_SPARK.NONE;
      this.letOffUntil = 0;
      this.liftedSpark = TURBO_SPARK.NONE;
      this.isLettingOff = false;
      Object.assign(this.load, newEngineLoad());
      // each car's foot wanders on its own: where it starts comes from where the car is
      this.loading.phaseS = running ? Math.abs(running.x * 0.37 + running.z * 0.21) % 60 : 0;
    }
    if (!running) return;
    const now = this.now();
    if (this.keyAt !== null) {
      // forwards or in reverse, the throttle before the key starts the engine at once, with no starter
      if (running.thr === 0 && now < this.keyAt) return;
      if (running.thr === 0) {
        this.turnedAt = now;
        this.player.play(SOUND.ENGINE_START, undefined, this.place(running)); // the starter meshing
      }
      this.keyAt = null;
    }
    const { driving } = this;
    driving.speedMs = running.v;
    driving.topMs = topSpeedOf(running);
    driving.damageShare = running.dmg / DMG_MAX;
    const gap = this.lastS === null ? 0 : Math.max(0, now - this.lastS);
    // held to a few frames' worth: the clock runs on while the key waits, and the burnout's revs mustn't jump
    const dt = Math.min(MAX_DT_S, gap);
    this.lastS = now;
    // the load reads the acceleration from the speed gained since the last frame, so it takes the game time the rules
    // ran: after a hitch (a GC pause, a tab coming back) they run only MAX_STEPS_PER_FRAME steps, not the whole gap
    driving.throttle = Math.sign(running.thr) * this.loadOf(running, now, Math.min(gap, STEP_S * MAX_STEPS_PER_FRAME));
    const shares = engineShares(this.gearbox, driving, this.shares);
    shares[GAME_INPUT.REVS] = Math.min(1, Math.max(0, shares[GAME_INPUT.REVS] + this.load.revsWander));
    this.burning(running, dt, shares);
    this.charging(now, shares);
    this.boosting(running, now, shares);
    if (this.turnedAt !== null) this.starting(now - this.turnedAt, running.thr !== 0, shares);
    // the throttle lifted, or a drift's step while the engine half pulls; not over a boost still running from the last
    // drift, which has opened the throttle again. It fed the overrun crackle, which is gone (#1416): no sound reads it
    // now, and #1423 decides whether it stays
    const isPopping = this.isLettingOff && running.boost <= 0;
    shares[GAME_INPUT.OVERRUN] = isPopping ? 1 : 1 - shares[GAME_INPUT.THROTTLE];
    const at = this.place(running);
    // a voice can be taken for a sound that matters more, or cut as sound is switched off: it is asked for again, now and then
    let isNewSynth = false;
    if (this.voice && !this.voice.isEnding) {
      this.voice.setInputs(shares);
      this.voice.moveTo(at);
    } else if (--this.retryIn <= 0) {
      this.voice = this.player.play(this.soundOf(running), shares, at);
      this.retryIn = RETRY_FRAMES;
      isNewSynth = this.voice !== null;
    }
    const recorded = this.recorded?.plays(running) ? this.recorded : null;
    if (!recorded) return;
    if (this.recordedVoice && !this.recordedVoice.isEnding) {
      this.recordedVoice.setInputs(shares);
      this.recordedVoice.moveTo(at);
    } else if (--this.recordedRetryIn <= 0) {
      this.recordedVoice = recorded.play(shares, at);
      this.recordedRetryIn = RETRY_FRAMES;
    }
    recorded.fade(shares, isNewSynth, this.recordedVoice !== null && !this.recordedVoice.isEnding);
  }

  // How hard the engine works: the slope is read from the ground either side of the car, along its line of travel,
  // which for traffic is where its nose points (it steers by h alone, and never moves vh)
  private loadOf(car: EngineCar, now: number, dt: number): number {
    const { loading } = this;
    const travel = car.mode === CarMode.AI ? car.h : car.vh;
    const dx = Math.sin(travel) * GRADE_REACH_M;
    const dz = -Math.cos(travel) * GRADE_REACH_M;
    const rise = this.groundAt(car.x + dx, car.z + dz) - this.groundAt(car.x - dx, car.z - dz);
    loading.throttle = car.thr;
    loading.speedMs = car.v;
    loading.fullAccelMs2 = accelOf(car);
    loading.grade = ((car.v < 0 ? -1 : 1) * rise) / (2 * GRADE_REACH_M);
    loading.isSliding = car.drift !== 0;
    loading.nowS = now;
    return followLoad(this.load, loading, dt);
  }

  // A burnout (#1182): the wheels spinning against the brake rev the engine, rising and falling at their own pace
  private burning(car: EngineCar, dt: number, shares: EngineShares) {
    const { sliding } = this;
    sliding.speedMs = car.v;
    sliding.throttle = car.thr;
    sliding.braking = car.brk;
    sliding.wet = car.wet;
    // only a drift on now is charging: the charge stays put after one until the next starts
    sliding.chargeS = car.drift ? car.charge : 0;
    const spin = burnout(sliding);
    shares[GAME_INPUT.REVS] = Math.max(shares[GAME_INPUT.REVS], followBurnout(this.spin, spin, dt));
    shares[GAME_INPUT.THROTTLE] = Math.max(shares[GAME_INPUT.THROTTLE], spin);
  }

  // A drift charging its mini-turbo (#1186): at each spark it reaches, the engine's own overrun crackles for a moment
  // while it half pulls, then the revs step up: pop-pop, then harder. Not up during the pops, which reads as a slipping
  // clutch; and only half lifted, so the engine doesn't go dull as the spark lands. Read after burning(), which
  // fills in the drift's charge
  private charging(now: number, shares: EngineShares) {
    const spark = turboSpark(this.sliding);
    if (spark > this.lastSpark)
      this.letOffUntil = now + (spark === TURBO_SPARK.ORANGE ? CHARGE_LET_OFF_S.ORANGE : CHARGE_LET_OFF_S.BLUE);
    else if (spark < this.lastSpark) this.letOffUntil = 0; // the drift is over: nothing to come back on for
    this.lastSpark = spark;
    this.isLettingOff = now < this.letOffUntil;
    if (!this.isLettingOff) this.liftedSpark = spark;
    chargeShares(this.liftedSpark, shares);
    if (this.isLettingOff) shares[GAME_INPUT.THROTTLE] = Math.min(shares[GAME_INPUT.THROTTLE], CHARGE_LET_OFF_THROTTLE);
  }

  // The drift's mini-turbo (#1186): a kick as it fires, the engine lifted while it runs, and a crackle as it runs out
  private boosting(car: EngineCar, now: number, shares: EngineShares) {
    const { boost } = car;
    // fired, or fired again before the last ran out: a new drift's boost replaces what was left of the old one
    if (boost > 0 && (this.lastBoost <= 0 || boost > this.lastBoost + BOOST_REFIRED_S)) {
      // the orange spark's boost lasts longer: its length as it fires says which it was
      this.spark = boost > TURBO_S[0] ? TURBO_SPARK.ORANGE : TURBO_SPARK.BLUE;
      const kick = this.spark === TURBO_SPARK.ORANGE ? SOUND.TURBO_KICK_ORANGE : SOUND.TURBO_KICK_BLUE;
      this.player.play(kick, {}, this.place(car));
      this.firedAt = now;
    } else if (boost <= 0 && this.lastBoost > 0 && this.lastBoost < BOOST_RAN_OUT_S)
      this.crackleUntil = now + BOOST_REVS.CRACKLE_S;
    this.lastBoost = boost;
    const phase = boost > 0 ? BOOST_PHASE.FIRING : now < this.crackleUntil ? BOOST_PHASE.CRACKLING : BOOST_PHASE.NONE;
    boostShares(this.spark, phase, shares);
    shares[GAME_INPUT.KICK] = boostKick(this.spark, now - this.firedAt);
  }

  /**
   * Plays the running engine again from its sound as it is now: for a change a playing voice can't follow (the studio
   * edits it). The car stays driven, so no key turns and no starter cranks; the next update asks for the new voice.
   */
  restart() {
    this.voice?.cut();
    this.voice = null;
    this.retryIn = 0;
    this.recordedVoice?.cut();
    this.recordedVoice = null;
    this.recordedRetryIn = 0;
  }

  // whether the engine runs by itself: the key was turned and the starter let go, or the throttle started it. One that
  // never caught has nothing to switch off with a shudder
  private caught(): boolean {
    return this.keyAt === null && (this.turnedAt === null || this.now() - this.turnedAt >= CRANK_S);
  }

  // The start, `sinceKeyS` after the key: the engine's inputs as the starter turns it and as it catches (startShares).
  // `pressing`: the throttle is down, forwards or in reverse, which catches it at once and drives it from then on.
  private starting(sinceKeyS: number, pressing: boolean, shares: EngineShares) {
    if (pressing && sinceKeyS < CRANK_S) {
      this.turnedAt = this.now() - CRANK_S;
      sinceKeyS = CRANK_S;
    }
    const start = startShares(sinceKeyS, CRANK_S, this.start);
    if (!start) {
      this.turnedAt = null; // it idles: the driving's inputs alone from here
      return;
    }
    // turning over and settling it is the start's alone; the throttle has it only where it asks for more
    shares[GAME_INPUT.REVS] = pressing ? Math.max(start.revs, shares[GAME_INPUT.REVS]) : start.revs;
    shares[GAME_INPUT.THROTTLE] = Math.max(start.throttle, shares[GAME_INPUT.THROTTLE]);
    shares[GAME_INPUT.DAMAGE] = Math.max(start.roughness, shares[GAME_INPUT.DAMAGE]);
    shares[GAME_INPUT.STARTER] = sinceKeyS < CRANK_S ? 1 : 0; // the starter motor, in the engine's own sound
  }

  // from the driver's seat too: a metre or two away it is near the middle and at full volume, where placing it at
  // the ears themselves would leave its side to rounding and flick it left and right
  private place(car: EngineCar): WorldPoint {
    const { at } = this;
    at.x = car.x + Math.sin(car.h) * ENGINE_AHEAD_M;
    at.z = car.z - Math.cos(car.h) * ENGINE_AHEAD_M;
    at.y = this.groundAt(car.x, car.z) + ENGINE_UP_M;
    return at;
  }
}
