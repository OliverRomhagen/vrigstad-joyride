// The kiosk's roller shutter (#1521): rolled down at closing and up again, heard at its hatch. It reads how far down the
// shutter is and never moves it; the shutter itself is drawn in render code, which audio code can't import, so the page
// hands its share over each step.
import { KIOSK } from '#game/places';
import { SOUND } from '#game/sim/sounds/library';
import type { WorldPoint } from './place';
import type { SoundPlayer } from './player';

/** the shutter hangs this far in front of the kiosk's middle (m), as the drawn one does, and is heard this far up */
const SHUTTER_OUT_M = KIOSK.d / 2 + 0.08;
const SHUTTER_UP_M = 2;

export class ShutterSound {
  /** how far down the shutter was at the last reading, 0 rolled up to 1 down; null before the first */
  private was: number | null = null;
  private readonly at: WorldPoint;

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    groundAt: (x: number, z: number) => number,
  ) {
    const z = KIOSK.z + SHUTTER_OUT_M;
    this.at = { x: KIOSK.x, y: groundAt(KIOSK.x, z) + SHUTTER_UP_M, z };
  }

  /**
   * Each step: `down` is how far down the shutter is, 0 rolled up to 1 down. A roll sounds as the shutter leaves rest,
   * down from fully up or up from fully down; the first reading only places it, as the page opens on the kiosk as it is.
   */
  update(down: number) {
    const { was } = this;
    this.was = down;
    if (was === 0 && down > 0) this.player.play(SOUND.KIOSK_SHUTTER_DOWN, undefined, this.at);
    else if (was === 1 && down < 1) this.player.play(SOUND.KIOSK_SHUTTER_UP, undefined, this.at);
  }
}
