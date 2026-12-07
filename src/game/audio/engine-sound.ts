// The engine of the car you drive (#580): a loop that starts as you get in, follows the car every frame and stops as
// you get out. It reads the car and never writes it, as the drawing does. Other cars' engines wait for positional
// sound.
import type { Car } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { ENGINE_BY_CAR } from '#game/sim/sounds/library';
import { BUS } from '#game/sim/sounds/patch';
import { engineShares, newEngineShares, newGearbox } from '#game/sim/sounds/revs';
import { topSpeedOf } from '#game/sim/upgrades';
import type { Mixer } from './mixer.svelte';
import type { PlayingSound, SoundPlayer } from './player';

/** frames between two tries to start an engine that the player wouldn't start (sound off, the voices full) */
const RETRY_FRAMES = 30;

/** What it reads of a car: where the engine's sound comes from. */
type EngineCar = Pick<Car, 'type' | 'v' | 'thr' | 'dmg' | 'T' | 'mods' | 'limiterOff'>;

export class EngineSound {
  private car: EngineCar | null = null;
  private voice: PlayingSound | null = null;
  private retryIn = 0;
  private readonly gearbox = newGearbox();
  private readonly shares = newEngineShares();
  // the engines' fader: quiet while the game stands still under the pause menu, where no frame moves the sound
  private readonly bus: { muted: boolean };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    mixer: Pick<Mixer, 'buses'>,
    /** a sound every car plays in place of its own engine: for trying one out (?engine=) */
    private readonly tryOut: string | null = null,
  ) {
    this.bus = mixer.buses[BUS.ENGINE];
  }

  /** Once a frame: `car` is the one being driven, or null on foot. A wreck's engine is dead. */
  update(car: EngineCar | null, paused: boolean) {
    if (this.bus.muted !== paused) this.bus.muted = paused;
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
    // a voice can be taken for a sound that matters more, or cut as sound is switched off: it is asked for again, now and then
    if (this.voice && !this.voice.isEnding) this.voice.setInputs(shares);
    else if (--this.retryIn <= 0) {
      this.voice = this.player.play(this.tryOut ?? ENGINE_BY_CAR[running.type], shares);
      this.retryIn = RETRY_FRAMES;
    }
  }
}
