// The engine of the car you drive (#580): a loop that starts as you get in, follows the car every frame and stops as
// you get out. It sounds from under the car's bonnet, so it is heard where the car is seen. It reads the car and never
// writes it, as the drawing does. Other cars' engines are still to come.
import type { Car } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { ENGINE_BY_CAR } from '#game/sim/sounds/library';
import { BUS } from '#game/sim/sounds/patch';
import { engineShares, newEngineShares, newGearbox } from '#game/sim/sounds/revs';
import { topSpeedOf } from '#game/sim/upgrades';
import type { Mixer } from './mixer.svelte';
import type { WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';

/** frames between two tries to start an engine that the player wouldn't start (sound off, the voices full) */
const RETRY_FRAMES = 30;

/** the engine is this far ahead of the car's middle, and this far above the ground under it (m) */
const ENGINE_AHEAD_M = 1.4;
const ENGINE_UP_M = 0.7;

/** What it reads of a car: what its engine is doing, and where it is. */
type EngineCar = Pick<Car, 'type' | 'v' | 'thr' | 'dmg' | 'T' | 'mods' | 'limiterOff' | 'x' | 'z' | 'h'>;

export class EngineSound {
  private car: EngineCar | null = null;
  private voice: PlayingSound | null = null;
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
  ) {
    this.bus = mixer.buses[BUS.ENGINE];
  }

  /**
   * Once a frame: `car` is the one being driven, or null on foot. A wreck's engine is dead. `seat` is where the ears
   * sit in the driver's seat, or null outside: in there the engine comes through the whole body, not from the bonnet,
   * so it is heard at the ears, the same in both.
   */
  update(car: EngineCar | null, paused: boolean, seat: Readonly<WorldPoint> | null = null) {
    if (paused !== this.wasPaused) {
      this.bus.muted = paused;
      this.wasPaused = paused;
    }
    const running = car && car.dmg < DMG_MAX ? car : null;
    if (running !== this.car) {
      // out of the car, into another, or it was wrecked: the old engine dies away by its own release
      this.voice?.stop();
      this.voice = null;
      this.car = running;
      this.gearbox.gear = 0;
      this.retryIn = 0;
    }
    if (!running) return;
    const shares = engineShares(
      this.gearbox,
      { speedMs: running.v, topMs: topSpeedOf(running), throttle: running.thr, damageShare: running.dmg / DMG_MAX },
      this.shares,
    );
    const { at } = this;
    if (seat) {
      at.x = seat.x;
      at.y = seat.y;
      at.z = seat.z;
    } else {
      at.x = running.x + Math.sin(running.h) * ENGINE_AHEAD_M;
      at.z = running.z - Math.cos(running.h) * ENGINE_AHEAD_M;
      at.y = this.groundAt(running.x, running.z) + ENGINE_UP_M;
    }
    // a voice can be taken for a sound that matters more, or cut as sound is switched off: it is asked for again, now and then
    if (this.voice && !this.voice.isEnding) {
      this.voice.setInputs(shares);
      this.voice.moveTo(at);
    } else if (--this.retryIn <= 0) {
      this.voice = this.player.play(ENGINE_BY_CAR[running.type], shares, at);
      this.retryIn = RETRY_FRAMES;
    }
  }
}
