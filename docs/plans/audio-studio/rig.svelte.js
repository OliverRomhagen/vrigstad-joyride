// fallow-ignore-file unused-class-member -- ui/Rig.svelte and ui/Inputs.svelte call it, and Fallow can't follow into .svelte files
// The car rig: one car, driven by the game's own driving model at the game's own step, its engine and tyres played by
// the game's own sound drivers through the game's player and mixer, so what you hear is the game's car without the
// village round it. No world: the ground is one surface everywhere, with no walls, no other cars and no crashes, and
// no houses to echo off. A sound the studio edits is the rig's too: heard at once, and in every play after.
import { EngineSound } from '#game/audio/engine-sound';
import { Mixer } from '#game/audio/mixer.svelte';
import { CONTEXT_STATE, SoundPlayer } from '#game/audio/player';
import { TyreSound } from '#game/audio/tyre-sound';
import { WheelSound } from '#game/audio/wheel-sound';
import { CarMode, Fleet, NO_FLAT, newCar, TURBO_AT, WHEEL } from '#game/cars';
import { VEHICLES, vehicleDefinition } from '#game/render/vehicle-registry';
import { FixedStep, STEP_S } from '#game/sim/fixed-step';
import { SoundBank } from '#game/sim/sounds/bank';
import { engineSoundFor, SOUND, SOUNDS } from '#game/sim/sounds/library';
import { engineShares, newEngineShares, newGearbox } from '#game/sim/sounds/revs';
import { TyreGround, turboCharge, turboSpark, tyreSkid } from '#game/sim/sounds/tyres';
import { VOICE_BUDGET } from '#game/sim/sounds/voices';
import { topSpeedOf } from '#game/sim/upgrades';
import { specFor } from '#game/sim/vehicle-spec';
import { Surface } from '#world/data';
import { makeRnd } from '#world/random';
import { GAME_INPUT } from './kinds.js';
import { followPatch } from './player.js';

/** the models the rig can drive, by their ids in the vehicle registry: each plays its own engine, as in the game */
export const RIG_CARS = VEHICLES.map(v => v.id);
/** where the ears are behind the car (m): the chase camera sits 10 to 13 m back */
export const RIG_CAMERA_M = { MIN: 4, MAX: 30, START: 11 };
/** the chase camera looks down on the car from this far above the horizon (rad), and sits this far over its roof (m) */
const CAMERA_PITCH = 0.25;
const CAMERA_UP_M = 1.5;
/** the driver's head, from the car's middle: a little back, and this high (m) */
const SEAT_BACK_M = 0.3;
const SEAT_UP_M = 1.1;
/** the rig's controls, by the game's names for them (src/game/input.ts) */
export const RIG_KEY = { UP: 'up', DOWN: 'down', LEFT: 'left', RIGHT: 'right', BRAKE: 'brake' };
/** the keys that hold them: W and S the throttle, A and D the wheel, Space the brake */
export const RIG_KEYS = {
  w: RIG_KEY.UP,
  s: RIG_KEY.DOWN,
  a: RIG_KEY.LEFT,
  d: RIG_KEY.RIGHT,
  ' ': RIG_KEY.BRAKE,
};
/** where the blue spark comes, as a share of the way to the orange: the turbo bar's mark */
export const RIG_BLUE_AT = TURBO_AT[0] / TURBO_AT[1];
/** the mini-turbo's spark as the readout names it, by turboSpark's step */
export const SPARK_NAME = { 0: 'none', 0.5: 'blue', 1: 'orange' };
/** the ground the rig drives on, as the world's surface it stands for: only a hard top is a road */
const SURFACE_OF = {
  [TyreGround.HARD]: Surface.ASPHALT,
  [TyreGround.GRAVEL]: Surface.GRAVEL,
  [TyreGround.GRASS]: Surface.GRASS,
};
/** what nearestRoad says, on a road (d < 0) and off one; drive() grips harder on a road */
const ON_ROAD = { d: -1, ri: 0 };
const OFF_ROAD = { d: 9, ri: -1 };
/** a world with no edge the car can reach in a session (m) */
const NO_EDGE_M = 1e6;
/** the most frame time one frame counts (s): a tab that slept doesn't drive on for the time it was away */
const MAX_FRAME_S = 0.25;
/** the seed of the driving model's own stream, beside the player's (5800) and the tyres' (5802) */
const DRIVE_SEED = 5801;
/** the loops the rig plays beside the engines: the deck leaves them to it, so they aren't heard twice */
const RIG_LOOPS = new Set([SOUND.TYRES, SOUND.FLAT_TYRE, SOUND.WADE]);

const flat = () => 0;

export class CarRig {
  model = $state(RIG_CARS[0]);
  ground = $state(TyreGround.HARD);
  /** the front right tyre is burst, and thumps once a turn */
  isFlat = $state(false);
  /** the car drives in water: it splashes in and wades, and its tyres go quiet */
  inWater = $state(false);
  cameraM = $state(RIG_CAMERA_M.START);
  /** the ears in the driver's seat: the world through the car's body (the mixer's cabin) */
  seated = $state(false);
  running = $state(false);
  /** what the car is doing, as words: rounded, so the page wakes only when a figure changes, not every frame */
  readout = $state({ kmh: 0, revsPct: 0, gear: 1, slipDeg: 0, skidPct: 0, chargePct: 0, spark: SPARK_NAME[0] });
  /**
   * The same, unrounded, for the picture (Rig.svelte), which reads it each frame on its own: plain, so writing it
   * every frame wakes nothing. Revs, skid and charge are shares; slip and the wheel in rad; `travelM` the road run.
   */
  live = { kmh: 0, revs: 0, gear: 1, slip: 0, wheel: 0, skid: 0, charge: 0, spark: 0, travelM: 0 };
  /** the controls held, by RIG_KEY */
  held = $state({
    [RIG_KEY.UP]: false,
    [RIG_KEY.DOWN]: false,
    [RIG_KEY.LEFT]: false,
    [RIG_KEY.RIGHT]: false,
    [RIG_KEY.BRAKE]: false,
  });
  /**
   * a slider or knob is being dragged: a sound that has to start again waits for released(), as the studio's own loop
   * does, or it would start again at every step of the drag
   */
  dragging = false;
  /** the sounds as the studio has changed them: the player reads a sound here each time it plays */
  bank = new SoundBank(SOUNDS);
  #mixer = new Mixer();
  #player = null;
  /** the studio's audio context, the rig's player's too */
  #ctx = null;
  #engine = null;
  #tyres = null;
  #wheels = null;
  #fleet = null;
  #car = null;
  #clock = new FixedStep();
  #gearbox = newGearbox();
  #shares = newEngineShares();
  #lastFrame = 0;
  #frame = 0;
  /** the sounds that have to start again once the drag ends */
  #restartWanted = new Set();
  /** the rig's mix was muted for a hidden tab, and is unmuted as it shows */
  #hiddenMuted = false;

  /** how many of the game's voices play now: the engine, and the tyres while they slide */
  get voices() {
    return this.#player?.state.voices ?? 0;
  }

  /** whether the rig plays a sound of this id: the engines, the tyres, a flat tyre and the wading */
  plays(id) {
    // only the engine its own model plays: another engine opened in the studio plays from the deck, not silently
    return RIG_LOOPS.has(id) || id === engineSoundFor({ type: this.#definition().archetype, model: this.model });
  }

  /**
   * Starts the car and its sounds, inside a click. `ctx` is the studio's audio context, `destination` where the game's
   * mix plays into it, so the studio's meter and listening volume hear it.
   */
  start(ctx, destination) {
    this.#ctx = ctx;
    if (!this.#player) {
      this.#player = new SoundPlayer({
        sounds: this.bank.patches,
        mixer: this.#mixer,
        makeContext: () => ctx,
        budget: VOICE_BUDGET.DESKTOP,
        rnd: makeRnd(5800),
        destination,
      });
      // no houses: nothing comes back, so the space adds nothing
      this.#mixer.space.enabled = false;
      this.#engine = new EngineSound(this.#player, this.#mixer, flat, () => performance.now() / 1000);
      this.#tyres = new TyreSound(this.#player, flat, () => SURFACE_OF[this.ground], makeRnd(5802));
      this.#wheels = new WheelSound(this.#player, flat, () => performance.now() / 1000);
      this.#fleet = new Fleet(this.#fleetDeps());
    }
    this.#player.unlock();
    if (!this.#car) this.#newCar(0, 0, 0);
    this.running = true;
    this.#lastFrame = 0;
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(t => this.#tick(t));
  }

  /** Parks it: the engine and the tyres die away by their own release. */
  stop() {
    this.running = false;
    cancelAnimationFrame(this.#frame);
    this.letGo();
    this.#engine?.update(null, false);
    this.#tyres?.update(null, false);
    this.#wheels?.update(null, false);
  }

  /**
   * The tab was hidden, or shows again: no frames run while it is hidden, so the car's sounds would hold their last
   * revs. Hidden, the rig's own mix is muted; the audio context is the studio's too, whose sequencer plays on in a
   * hidden tab, so it isn't suspended as the game's is. A mute set by hand stays.
   */
  setHidden(hidden) {
    const master = this.#mixer.master;
    if (hidden && !master.muted) {
      master.muted = true;
      this.#hiddenMuted = true;
    } else if (!hidden && this.#hiddenMuted) {
      master.muted = false;
      this.#hiddenMuted = false;
    }
    // an iPhone leaves the context interrupted after an app switch, and the player starts nothing until it runs
    if (!hidden && this.#ctx && this.#ctx.state !== CONTEXT_STATE.RUNNING) this.#ctx.resume().catch(() => {});
  }

  /** Another model, where this one stands, at a standstill: its own engine starts. */
  setModel(model) {
    this.model = model;
    const c = this.#car;
    if (c) this.#newCar(c.x, c.z, c.h);
  }

  setGround(ground) {
    this.ground = ground;
  }

  setSeated(on) {
    this.seated = on;
    this.#mixer.inside = on;
  }

  key(name, down) {
    if (name in this.held) this.held[name] = down;
  }

  /** every key up: the page lost the keyboard, so no key-up will come */
  letGo() {
    for (const key of Object.keys(this.held)) this.held[key] = false;
  }

  /**
   * The studio changed sound `id` to `patch`: the rig's bank has it for every later play, and what plays now follows it
   * knob by knob, or starts again when it can't.
   */
  follow(id, patch) {
    if (!this.bank.has(id)) return;
    const played = this.bank.patches[id];
    if (JSON.stringify(played) === JSON.stringify(patch)) return;
    this.bank.patches[id] = patch;
    const player = this.#player;
    if (!player || !this.running) return;
    const voices = {
      setKnob: (module, knob, value) => player.setKnob(id, module, knob, value),
      setChoice: (module, field, value) => player.setChoice(id, module, field, value),
      setLevel: db => player.setLevel(id, db),
    };
    if (followPatch(voices, played, patch)) return;
    this.#restartWanted.add(id);
    if (!this.dragging) this.#restart();
  }

  /** a slider or knob was let go: what couldn't follow the drag starts again */
  released() {
    this.dragging = false;
    this.#restart();
  }

  // the next frame's update starts each again from the bank: the engine with the car still driven, so the key isn't
  // turned again and the starter doesn't crank
  #restart() {
    for (const id of this.#restartWanted) {
      if (id === SOUND.TYRES) this.#tyres?.update(null, false);
      else if (id === SOUND.FLAT_TYRE || id === SOUND.WADE) this.#wheels?.update(null, false);
      else if (this.#car && id === engineSoundFor(this.#car)) this.#engine?.restart();
    }
    this.#restartWanted.clear();
  }

  /** the picked model's entry in the vehicle registry */
  #definition() {
    return vehicleDefinition(this.model) ?? VEHICLES[0];
  }

  #newCar(x, z, h) {
    const definition = this.#definition();
    const type = definition.archetype;
    const spec = specFor(type, definition);
    this.#car = newCar(type, x, z, h, CarMode.PLAYER, spec, spec.cols[0], this.model);
    this.#gearbox.gear = 0;
  }

  /** Only what drive() reads: a road everywhere or nowhere, by the ground picked, and nothing to hit. */
  #fleetDeps() {
    const noop = () => {};
    return {
      roads: {
        lines: [],
        junctions: [],
        driveable: [],
        nearestRoad: () => (this.ground === TyreGround.HARD ? ON_ROAD : OFF_ROAD),
      },
      buildings: { collide: () => false },
      water: { inWater: () => this.inWater },
      bounds: [-NO_EDGE_M, -NO_EDGE_M, NO_EDGE_M, NO_EDGE_M],
      rnd: makeRnd(DRIVE_SEED),
      pick: a => a[0],
      addCar: () => this.#car,
      placeCar: noop,
      crash: noop,
      rammed: noop,
      canPark: () => true,
      boundariesTouching: () => 0,
      player: { x: 0, z: 0 },
      inCar: true,
    };
  }

  #tick(now) {
    if (!this.running) return;
    const frameS = this.#lastFrame ? Math.min(MAX_FRAME_S, (now - this.#lastFrame) / 1000) : 0;
    this.#lastFrame = now;
    const c = this.#car;
    const k = this.held;
    // as the game's loop reads the keys: the throttle forward minus back, the wheel right minus left
    const thr = (k[RIG_KEY.UP] ? 1 : 0) - (k[RIG_KEY.DOWN] ? 1 : 0);
    const steer = (k[RIG_KEY.RIGHT] ? 1 : 0) - (k[RIG_KEY.LEFT] ? 1 : 0);
    c.flat = this.isFlat ? WHEEL.FRONT_RIGHT : NO_FLAT;
    for (let i = this.#clock.advance(frameS); i > 0; i--)
      this.#fleet.drive(c, thr, steer, k[RIG_KEY.BRAKE], STEP_S, true);
    this.#placeEars(c);
    this.#engine.update(c, false);
    this.#tyres.update(c, false);
    this.#wheels.update(c, false);
    this.#read(c, frameS);
    this.#frame = requestAnimationFrame(t => this.#tick(t));
  }

  /** the chase camera behind the car, looking at it; or the driver's head, looking ahead */
  #placeEars(c) {
    const fx = Math.sin(c.h);
    const fz = -Math.cos(c.h);
    const ears = this.#player.ears;
    if (this.seated) {
      ears.set(c.x - fx * SEAT_BACK_M, SEAT_UP_M, c.z - fz * SEAT_BACK_M, fx, 0, fz);
      return;
    }
    const back = this.cameraM * Math.cos(CAMERA_PITCH);
    const up = CAMERA_UP_M + this.cameraM * Math.sin(CAMERA_PITCH);
    ears.set(c.x - fx * back, up, c.z - fz * back, fx * back, -up, fz * back);
  }

  #read(c, frameS) {
    const top = topSpeedOf(c);
    const shares = engineShares(
      this.#gearbox,
      { speedMs: c.v, topMs: top, throttle: c.thr, damageShare: 0 },
      this.#shares,
    );
    const sliding = {
      speedMs: c.v,
      throttle: c.thr,
      braking: c.brk,
      slipRad: c.slip,
      wet: c.wet,
      chargeS: c.drift ? c.charge : 0,
    };
    const l = this.live;
    l.kmh = Math.abs(c.v) * 3.6;
    l.revs = shares[GAME_INPUT.REVS];
    l.gear = this.#gearbox.gear + 1;
    l.slip = c.slip;
    l.wheel = c.st;
    l.skid = tyreSkid(sliding);
    l.charge = turboCharge(sliding);
    l.spark = turboSpark(sliding);
    l.travelM += c.v * frameS;
    // a $state field set to the value it has wakes nothing, so these wake the page only when a figure changes
    const r = this.readout;
    r.kmh = Math.round(l.kmh);
    r.revsPct = Math.round(l.revs * 100);
    r.gear = l.gear;
    r.slipDeg = Math.round((c.slip * 180) / Math.PI);
    r.skidPct = Math.round(l.skid * 100);
    r.chargePct = Math.round(l.charge * 100);
    r.spark = SPARK_NAME[l.spark];
  }
}
