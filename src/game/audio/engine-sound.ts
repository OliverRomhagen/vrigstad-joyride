// The engine of the car you drive (#580): a loop that starts as you get in, follows the car every frame and stops as
// you get out. Getting in, the starter cranks it first; getting out, it is switched off with a shudder. It sounds from
// under the car's bonnet, so it is heard where the car is seen. It reads the car and never writes it, as the drawing
// does. Other cars' engines are still to come.
import type { Car } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { ENGINE_BY_CAR, SOUND } from '#game/sim/sounds/library';
import { BUS } from '#game/sim/sounds/patch';
import { engineShares, newEngineShares, newGearbox } from '#game/sim/sounds/revs';
import { topSpeedOf } from '#game/sim/upgrades';
import type { Mixer } from './mixer.svelte';
import type { WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';

/** frames between two tries to start an engine that the player wouldn't start (sound off, the voices full) */
const RETRY_FRAMES = 30;

/**
 * how long after you get in the key is turned (s): after the door's thunk, which comes 0.35 s in (car-doors.ts), and
 * its ring, so the two are heard one after the other. Touching the throttle before then starts the engine at once.
 */
export const KEY_TURNS_AFTER_S = 0.7;

/**
 * how long the starter cranks before the engine catches and its loop takes over (s): the length of ENGINE_START up
 * to its catch. Touching the throttle catches it sooner.
 */
export const CRANK_S = 0.8;

/** the engine is this far ahead of the car's middle, and this far above the ground under it (m) */
const ENGINE_AHEAD_M = 1.4;
const ENGINE_UP_M = 0.7;

/** What it reads of a car: what its engine is doing, and where it is. */
type EngineCar = Pick<Car, 'type' | 'v' | 'thr' | 'dmg' | 'T' | 'mods' | 'limiterOff' | 'x' | 'z' | 'h'>;

export class EngineSound {
  private car: EngineCar | null = null;
  // the car you are in, running or a wreck: what tells getting in and out from a car being wrecked under you
  private driven: EngineCar | null = null;
  // when the key is turned, on `now`'s clock (s); 0 when it isn't waiting to be
  private keyAt = 0;
  // when the starter lets go and the loop starts, on `now`'s clock (s); 0 when it isn't cranking
  private catchesAt = 0;
  private voice: PlayingSound | null = null;
  private crank: PlayingSound | null = null;
  private retryIn = 0;
  // what the pause last set the bus to, so a mute from elsewhere (the settings, the console) isn't undone every frame
  private wasPaused = false;
  private readonly gearbox = newGearbox();
  private readonly shares = newEngineShares();
  // the engines' fader: quiet while the game stands still under the pause menu, where no frame moves the sound
  private readonly bus: { muted: boolean };
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    mixer: Pick<Mixer, 'buses'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** a clock in seconds, for the crank's length: frames come at the screen's rate, not a fixed one */
    private readonly now: () => number,
  ) {
    this.bus = mixer.buses[BUS.ENGINE];
  }

  /**
   * Once a frame: `car` is the one being driven, or null on foot. A wreck's engine is dead. `lastLeft` is the car you
   * last stepped out of yourself: leaving one any other way (sent back to Torget, busted, knocked out) doesn't switch
   * it off, as nobody turns a key.
   */
  update(car: EngineCar | null, paused: boolean, lastLeft: EngineCar | null = null) {
    if (paused !== this.wasPaused) {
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
      this.crank?.cut(); // out before it caught: the starter lets go
      this.crank = null;
      if (gotOut && this.car && this.car === lastLeft)
        this.player.play(SOUND.ENGINE_OFF, undefined, this.place(this.car));
      this.car = running;
      this.gearbox.gear = 0;
      this.retryIn = 0;
      this.catchesAt = 0;
      this.keyAt = gotIn && running ? this.now() + KEY_TURNS_AFTER_S : 0;
    }
    if (!running) return;
    if (this.keyAt) {
      // forwards or in reverse, the throttle before the key starts the engine at once, with no starter
      if (running.thr === 0 && this.now() < this.keyAt) return;
      const turned = running.thr === 0;
      this.keyAt = 0;
      // the loop waits for the starter only when it plays: inside its cooldown, or with sound off, it starts at once
      this.crank = turned ? this.player.play(SOUND.ENGINE_START, undefined, this.place(running)) : null;
      if (this.crank) {
        this.catchesAt = this.now() + CRANK_S;
        return;
      }
    }
    if (this.catchesAt) {
      // forwards or in reverse, the throttle catches it at once
      if (running.thr === 0 && this.now() < this.catchesAt) return;
      this.catchesAt = 0;
      this.crank = null;
    }
    const shares = engineShares(
      this.gearbox,
      { speedMs: running.v, topMs: topSpeedOf(running), throttle: running.thr, damageShare: running.dmg / DMG_MAX },
      this.shares,
    );
    const at = this.place(running);
    // a voice can be taken for a sound that matters more, or cut as sound is switched off: it is asked for again, now and then
    if (this.voice && !this.voice.isEnding) {
      this.voice.setInputs(shares);
      this.voice.moveTo(at);
    } else if (--this.retryIn <= 0) {
      this.voice = this.player.play(ENGINE_BY_CAR[running.type], shares, at);
      this.retryIn = RETRY_FRAMES;
    }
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
