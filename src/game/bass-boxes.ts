// The bass boxes in the village (#704): every car that wears one (sim/parts/bass-box.ts) plays its piece from the box's
// speakers (audio/placed-music.ts), and shows the beat (render/bass-box-beat.ts). EPA-gänget's gang EPA wears one; take
// their car and the box plays on in yours. Each box keeps its own beat from the moment its car came into the game.

import { wrap } from '#world/math';
import type { WorldPoint } from './audio/place';
import type { MusicSource, PlacedMusic } from './audio/placed-music';
import type { BassBoxBeat, BeatBox } from './render/bass-box-beat';
import type { RenderedCar } from './render/car-meshes';
import { PART_SLOTS } from './sim/car-part-types';
import { BASS_BOX_FULL_M, BASS_BOX_SPEAKER, bassBoxGain } from './sim/parts/bass-box';

export interface BassBoxesDeps {
  /** every car in the game */
  cars: readonly RenderedCar[];
  music: Pick<PlacedMusic, 'add' | 'beatOf'>;
  /** makes what shows the beat: called once the first box plays, so a game with none (the crews lab off) builds and
   * draws none of its rings */
  makeBeat(): Pick<BassBoxBeat, 'update'>;
  /** the piece a box plays (src/game/sim/sounds/music.ts) */
  piece: string;
  /** whether a car's box is manned as the bass cannon (crews-lab.ts, lab crews) */
  armed(car: RenderedCar): boolean;
}

/** One box as it plays: its car, its music source and what removes it, and what the beat reads of it. */
interface Box {
  readonly car: RenderedCar;
  readonly source: MusicSource;
  readonly remove: () => void;
  readonly shown: { mesh: RenderedCar['mesh']; beat: number | null; yaw: number; armed: boolean };
  /** its car's turret yaw before the latest step (rad): drawn between it and the yaw the step left */
  yawWas: number;
  /** the frame it was last seen on a car wearing it */
  frame: number;
}

export class BassBoxes {
  private readonly boxes = new Map<RenderedCar, Box>();
  private readonly shown: BeatBox[] = [];
  private frame = 0;
  private beat: Pick<BassBoxBeat, 'update'> | null = null;

  constructor(private readonly deps: BassBoxesDeps) {}

  /** The beat `car`'s box has got to as the music plays it, as of the last frame: null while it plays none (switched
   * off, or no sound). */
  beatOf(car: RenderedCar): number | null {
    return this.boxes.get(car)?.shown.beat ?? null;
  }

  /** How many boxes play, for the test hook. */
  get count(): number {
    return this.boxes.size;
  }

  /** How far `car`'s turret is drawn turned (rad, as the car's `turretYaw`): between the last two steps' turns, for the
   * gunner standing on it (render/crew-members.ts) to turn with it. */
  yawOf(car: RenderedCar): number {
    return this.boxes.get(car)?.shown.yaw ?? car.turretYaw;
  }

  /** Before each of the game's steps: where each turret is, so it is drawn between where a step starts and leaves it. */
  remember = () => {
    for (const box of this.boxes.values()) box.yawWas = box.car.turretYaw;
  };

  /** Once a frame, `dt` its time (s) and `alpha` (0 to 1) of the way through the step after the last: a box for each car
   * that now wears one, none for a car gone or one that took it off. */
  update(dt: number, alpha: number) {
    const { deps, boxes } = this;
    const frame = ++this.frame;
    for (const car of deps.cars) {
      // a car's model comes a moment after the car: its box plays from then
      if (!car.parts[PART_SLOTS.BASS_BOX] || !(car.mesh as RenderedCar['mesh'] | undefined)) continue;
      const box = boxes.get(car) ?? this.add(car);
      box.frame = frame;
    }
    this.shown.length = 0;
    for (const box of boxes.values()) {
      if (box.frame !== frame) {
        box.remove();
        boxes.delete(box.car);
        continue;
      }
      box.shown.mesh = box.car.mesh;
      box.shown.beat = box.car.bassBoxOff ? null : deps.music.beatOf(box.source); // switched off, no rings either
      box.shown.yaw = box.yawWas + wrap(box.car.turretYaw - box.yawWas) * alpha; // the short way: one you man turns past ±π
      box.shown.armed = deps.armed(box.car);
      this.shown.push(box.shown);
    }
    if (boxes.size) this.beat ??= deps.makeBeat();
    this.beat?.update(this.shown, dt);
  }

  private add(car: RenderedCar): Box {
    const source: MusicSource = {
      piece: this.deps.piece,
      at: out => speakerOf(car, out),
      gain: () => bassBoxGain(car.bassBoxStep),
      referenceM: BASS_BOX_FULL_M,
    };
    const box: Box = {
      car,
      source,
      remove: this.deps.music.add(source),
      shown: { mesh: car.mesh, beat: null, yaw: car.turretYaw, armed: false },
      yawWas: car.turretYaw,
      frame: this.frame,
    };
    this.boxes.set(car, box);
    return box;
  }
}

/** Where a car's box speakers are in the world (m), from where the car stands and its nose points; false while it is off. */
export function speakerOf(car: Pick<RenderedCar, 'x' | 'z' | 'h' | 'mesh' | 'bassBoxOff'>, out: WorldPoint): boolean {
  // the box faces back from the bed: BASS_BOX_SPEAKER.z behind the car's middle, along its nose (h, 0 north, -z)
  const back = BASS_BOX_SPEAKER.z;
  out.x = car.x - Math.sin(car.h) * back;
  out.z = car.z + Math.cos(car.h) * back;
  out.y = car.mesh.position.y + BASS_BOX_SPEAKER.y;
  return !car.bassBoxOff;
}
