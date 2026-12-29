// The driver's door (#580): opened and shut as you get into a car and out of it, a wreck's too. It sounds from the
// car's left side, where the driver sits in a Swedish car, so it is heard where the player is seen getting in. It opens
// as you get in or out and shuts as the drawn door lands (sim/car-entry.ts, render/car-entry.ts). Not on the motocross
// bike, which has no door. It reads the car and never writes it.
import type { Car } from '#game/cars';
import { DOOR_SHUT_S } from '#game/sim/car-entry';
import { SOUND } from '#game/sim/sounds/library';
import { isRidden } from '#game/sim/vehicle-spec';
import type { WorldPoint } from './place';
import type { SoundPlayer } from './player';

/** the driver's door is this far left of the car's middle, and this far above the ground under it (m) */
const DOOR_LEFT_M = 0.9;
const DOOR_UP_M = 1;

/** What it reads of a car: where it is and which way it faces, and whether it is a two-wheeler, with no door. */
type DoorCar = Pick<Car, 'x' | 'z' | 'h'> & { T?: Pick<Car['T'], 'twoWheel' | 'saddle'> };

export class DoorSound {
  private car: DoorCar | null = null;
  private shutting: DoorCar | null = null; // the door that is open, to shut at shutAtS
  private shutAtS = 0;
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** the clock the drawn door swings by (s): the game's drawn time, which stands still while paused */
    private readonly now: () => number,
  ) {}

  /**
   * Once a frame: `car` is the one being driven, or null on foot. `lastLeft` is the car you last stepped out of
   * yourself: sent back to Torget, busted or knocked out, you leave a car without opening its door.
   */
  update(car: DoorCar | null, lastLeft: DoorCar | null = null) {
    const nowS = this.now();
    if (car !== this.car) {
      // in, or out: the door of the car you got into, or of the one you stepped out of
      const door = car ?? (this.car === lastLeft ? this.car : null);
      this.car = car;
      if (door && !(door.T && isRidden(door.T))) {
        this.shut(); // in and out again before it landed: it lands now
        this.play(SOUND.CAR_DOOR_OPEN, door);
        this.shutting = door;
        this.shutAtS = nowS + DOOR_SHUT_S;
      }
    }
    if (this.shutting && nowS >= this.shutAtS) this.shut();
  }

  private shut() {
    if (this.shutting) this.play(SOUND.CAR_DOOR_SHUT, this.shutting);
    this.shutting = null;
  }

  // at the car's left, where it is now: a car driven off before its door lands takes the thunk with it
  private play(id: string, door: DoorCar) {
    const { at } = this;
    // the car's left, with its nose along (sin h, -cos h): x is east and z south
    at.x = door.x - Math.cos(door.h) * DOOR_LEFT_M;
    at.z = door.z - Math.sin(door.h) * DOOR_LEFT_M;
    at.y = this.groundAt(door.x, door.z) + DOOR_UP_M;
    this.player.play(id, undefined, at);
  }
}
