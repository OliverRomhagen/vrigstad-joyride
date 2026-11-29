// A physics lab for the V5 driving model (src/game/sim/drive-v5.ts): one car on flat ground, the same parameters every
// run, driven by scripted inputs. The unit tests use it; `DRIVE_LAB=1 npx vitest run drive-v5` prints its report.
import {
  type Drivetrain,
  newV5State,
  stepV5,
  type TireGround,
  tireGround,
  type V5Car,
  type V5Input,
  type V5State,
} from '../../../../src/game/sim/drive-v5';
import { type CarType, specFor } from '../../../../src/game/sim/vehicle-spec';
import { Surface } from '../../../../src/world/data';

const DT = 1 / 60;
export const KMH = 3.6;

export interface Rig {
  c: V5Car;
  s: V5State;
  ground: TireGround[];
  t: number;
}

/** A car of `type` standing at the origin, nose north (−z), on asphalt; `drive` overrides its drivetrain. */
export function rig(type: CarType, drive?: Drivetrain, v = 0): Rig {
  const T = specFor(type);
  const c: V5Car = { type, T, x: 0, z: 0, h: 0, vh: 0, v, yr: 0, slip: 0, drift: 0 };
  const s = newV5State(v);
  if (drive) s.drive = drive;
  return { c, s, ground: surface(Surface.ASPHALT), t: 0 };
}

export const surface = (sf: Surface) => [0, 1, 2, 3].map(() => tireGround(sf, false, false, { mu: 0, rr: 0 }));

/** Runs the car for `seconds` with the inputs `control` gives at each frame (time since this call, the rig). */
export function run(
  r: Rig,
  seconds: number,
  control: (t: number, r: Rig) => Partial<V5Input> = () => ({}),
  every?: (r: Rig) => void,
) {
  const T = (r.c.T as ReturnType<typeof specFor>) ?? specFor(r.c.type);
  for (let t = 0; t < seconds - 1e-9; t += DT) {
    const input: V5Input = {
      thr: 0,
      steer: 0,
      handbrake: false,
      topMs: T.max,
      accMs2: T.acc,
      gripScale: 1,
      ...control(t, r),
    };
    stepV5(r.c, r.s, input, r.ground, DT);
    r.t += DT;
    every?.(r);
  }
  return r;
}
