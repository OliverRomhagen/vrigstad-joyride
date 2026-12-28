// The noises you make for NPCs to hear (senses.ts): running, your horn. Each is raised every step while it goes on, and
// the buffer keeps it as one noise (Noises.raise). Your shots are raised where they are fired (pickadoll.ts), a crash
// where it is felt (crashes.ts), a lamp shot out by the heist. Plain data, no three.js or DOM.
import { NOISE_RADIUS_M, NoiseKind, NoiseSource, type Noises } from './senses';

/** on foot faster than this you run, and are heard (m/s): a walk is 4.6 (player.ts) */
export const SPRINT_FROM_MS = 5;

/** What of you makes a noise this step. */
export interface YouHeard {
  /** where you are: you on foot, or the car you drive */
  x: number;
  z: number;
  /** on foot and out in the open: not in a car, nor inside a house */
  onFoot: boolean;
  /** how fast you move (m/s) */
  speed: number;
  /** your car's horn sounds */
  honking: boolean;
}

/** Raises this step's noises of yours into `noises`. */
export function raiseYourNoises(noises: Pick<Noises, 'raise'>, you: Readonly<YouHeard>): void {
  if (you.onFoot && you.speed > SPRINT_FROM_MS)
    noises.raise(you.x, you.z, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER);
  if (you.honking) noises.raise(you.x, you.z, NOISE_RADIUS_M[NoiseKind.HORN], NoiseKind.HORN, NoiseSource.PLAYER);
}
