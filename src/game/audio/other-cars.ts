// Other cars heard as they pass (#1181): traffic and the police play the same engine and squeal as the car you drive,
// from where each car is. Only the nearest few: each is a voice, and on a phone the budget is eight. A car is heard
// from near enough that it comes in quietly, a car being heard keeps its place over a slightly nearer one so the few
// don't swap every frame, and one that drives off is let go a little farther out than it came in. Parked cars and the
// car you left are silent, as nobody drives them. It reads the cars and never writes them.
import { type Car, CarMode } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { OTHER_CARS_HEARD, otherEngineSoundFor, SOUND } from '#game/sim/sounds/library';
import type { Surface } from '#world/data';
import type { Rnd } from '#world/random';
import { ENGINE_ROLE, type EngineCar, EngineSound } from './engine-sound';
import type { Mixer } from './mixer.svelte';
import type { SoundPlayer } from './player';
import { type TyreCar, TyreSound } from './tyre-sound';

export { OTHER_CARS_HEARD };
/**
 * a car starts to be heard within this distance of the ears (m): at the engine's 12 m reference about 16 dB down, so
 * it comes in quietly; and is let go past the farther one, so one at the edge isn't started and stopped as it wavers
 */
export const HEAR_FROM_M = 80;
export const LET_GO_M = 100;
/** a car being heard counts as this much nearer than it is, against one that isn't: it keeps its place until passed */
const KEEP_SHARE = 0.75;

/** What it reads of another car. */
export type OtherCar = EngineCar & TyreCar & Pick<Car, 'mode' | 'engineOff'>;

/** Whether a car is driven by someone else and running: traffic, the police, a crew out on its lap or another player,
 * not a wreck, not the car you drive. */
export const isDrivenByOthers = (car: OtherCar, driven: OtherCar | null) =>
  car !== driven &&
  (car.mode === CarMode.AI ||
    car.mode === CarMode.POLICE ||
    car.mode === CarMode.CREW ||
    car.mode === CarMode.REMOTE) &&
  !(car.mode === CarMode.CREW && car.engineOff) &&
  car.dmg < DMG_MAX;

/**
 * The cars to hear from (x, z), nearest first, written into `out` (as long as how many are heard), the rest of it null.
 * A car in `heard` (those heard now) counts as nearer by KEEP_SHARE and stays until LET_GO_M; another starts within
 * HEAR_FROM_M. `outM` holds each chosen car's distance as it counts. Makes nothing: it runs every frame.
 */
export function pickHeard(
  cars: readonly OtherCar[],
  driven: OtherCar | null,
  x: number,
  z: number,
  heard: readonly (OtherCar | null)[],
  out: (OtherCar | null)[],
  outM: number[],
): void {
  out.fill(null);
  outM.fill(Infinity);
  for (const car of cars) {
    if (!isDrivenByOthers(car, driven)) continue;
    const m = Math.hypot(car.x - x, car.z - z);
    const isHeard = heard.includes(car);
    if (m > (isHeard ? LET_GO_M : HEAR_FROM_M)) continue;
    const counts = isHeard ? m * KEEP_SHARE : m;
    if (counts >= outM[outM.length - 1]) continue;
    // in by its place, the farther ones moving down one
    let i = outM.length - 1;
    while (i > 0 && outM[i - 1] > counts) {
      outM[i] = outM[i - 1];
      out[i] = out[i - 1];
      i--;
    }
    outM[i] = counts;
    out[i] = car;
  }
}

interface Hearing {
  car: OtherCar | null;
  readonly engine: EngineSound;
  readonly tyres: TyreSound<OtherCar>;
}

export class OtherCarsSound {
  private readonly hearings: Hearing[];
  private readonly heard: (OtherCar | null)[] = new Array(OTHER_CARS_HEARD).fill(null);
  private readonly picked: (OtherCar | null)[] = new Array(OTHER_CARS_HEARD).fill(null);
  private readonly pickedM: number[] = new Array(OTHER_CARS_HEARD).fill(Infinity);
  private startedCount = 0;

  constructor(
    player: Pick<SoundPlayer, 'play'>,
    mixer: Pick<Mixer, 'buses'>,
    /** the ground's height at (x, z), in metres */
    groundAt: (x: number, z: number) => number,
    /** what the ground at (x, z) is laid with */
    surfaceAt: (x: number, z: number) => Surface,
    /** a clock in seconds */
    now: () => number,
    /** rolls each slide's own character: a stream of its own */
    rnd: Rnd,
  ) {
    // the key doesn't turn for a car already running, and the car you drive's engine quiets the bus under the pause
    const hearing = { soundOf: otherEngineSoundFor, role: ENGINE_ROLE.OTHER };
    // what they start is counted, for the test hook
    const counted: Pick<SoundPlayer, 'play'> = {
      play: (id, shares, at) => {
        const voice = player.play(id, shares, at);
        if (voice) this.startedCount++;
        return voice;
      },
    };
    this.hearings = Array.from({ length: OTHER_CARS_HEARD }, () => ({
      car: null,
      engine: new EngineSound(counted, mixer, groundAt, now, hearing),
      // traffic's brake is a gentle stop for a queue, its lights only; the police brake as you do
      tyres: new TyreSound<OtherCar>(
        counted,
        groundAt,
        surfaceAt,
        rnd,
        SOUND.OTHER_TYRES,
        car => car.brk && car.mode !== CarMode.AI,
      ),
    }));
  }

  /** For the test hook: how many other cars are heard now, and how many sounds they have started so far. */
  get state(): { heard: number; started: number } {
    let heard = 0;
    for (const h of this.hearings) if (h.car) heard++;
    return { heard, started: this.startedCount };
  }

  /**
   * Once a frame: `cars` is every car, `driven` the one you drive (or null on foot), (x, z) where the ears are. Under
   * the pause menu the cars heard stay as they are, as nothing moves.
   */
  update(cars: readonly OtherCar[], driven: OtherCar | null, x: number, z: number, paused: boolean) {
    const { hearings, heard, picked } = this;
    if (!paused) {
      for (let i = 0; i < hearings.length; i++) heard[i] = hearings[i].car;
      pickHeard(cars, driven, x, z, heard, picked, this.pickedM);
      // one no longer picked is let go; one newly picked takes a free hearing
      for (const h of hearings) if (h.car && !picked.includes(h.car)) h.car = null;
      for (const car of picked) {
        if (!car || heard.includes(car)) continue;
        for (const h of hearings)
          if (!h.car) {
            h.car = car;
            break;
          }
      }
    }
    for (const h of hearings) {
      // a car wrecked or taken over by you since it was picked goes quiet at once
      const car = h.car && isDrivenByOthers(h.car, driven) ? h.car : null;
      h.engine.update(car, paused);
      h.tyres.update(car, paused);
    }
  }
}
