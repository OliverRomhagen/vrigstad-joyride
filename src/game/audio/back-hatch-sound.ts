// The kiosk's back wall on her night side (#1521): your knock on it, and its small hatch sliding up when she comes,
// heard where they happen. It reads the hatch (kiosk-back-hatch.ts) and never changes it.
import type { KioskBackHatch } from '#game/kiosk-back-hatch';
import { KIOSK } from '#game/places';
import { SOUND } from '#game/sim/sounds/library';
import type { WorldPoint } from './place';
import type { SoundPlayer } from './player';

/** the knock is heard this high on the back wall, and the hatch at its middle (m above the ground) */
const KNOCK_UP_M = 1.5;
const HATCH_UP_M = 1.6;

/** What it reads of the hatch. */
type BackHatch = Pick<KioskBackHatch, 'knocks' | 'openShare'>;

export class BackHatchSound {
  /** the last reading: how many knocks, and how far up the hatch was; NaN before the first */
  private knocksWere = Number.NaN;
  private openShareWas = Number.NaN;
  private readonly knockAt: WorldPoint;
  private readonly hatchAt: WorldPoint;

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    groundAt: (x: number, z: number) => number,
  ) {
    const z = KIOSK.z - KIOSK.d / 2, // the back wall: the kiosk faces +z
      ground = groundAt(KIOSK.x, z);
    this.knockAt = { x: KIOSK.x, y: ground + KNOCK_UP_M, z };
    this.hatchAt = { x: KIOSK.x, y: ground + HATCH_UP_M, z };
  }

  /** Each step: a new knock sounds, and the hatch as it starts up from shut. The first reading only takes the state. */
  update({ knocks, openShare }: BackHatch) {
    const { knocksWere, openShareWas } = this;
    this.knocksWere = knocks;
    this.openShareWas = openShare;
    if (knocks > knocksWere) this.player.play(SOUND.KIOSK_KNOCK, undefined, this.knockAt);
    if (openShareWas === 0 && openShare > 0) this.player.play(SOUND.KIOSK_HATCH_UP, undefined, this.hatchAt);
  }
}
