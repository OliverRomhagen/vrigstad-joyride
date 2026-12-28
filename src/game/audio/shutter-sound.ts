// The kiosk's roller shutter (#1521): rolled down at closing and up again, heard at its hatch. It reads how far down the
// shutter is (KioskShutter's downShare, kiosk-shutter.ts) and never moves it.
import { SHUTTER_OUT_M } from '#game/kiosk-shutter';
import { kioskPoint } from '#game/places';
import { SOUND } from '#game/sim/sounds/library';
import type { WorldPoint } from './place';
import type { SoundPlayer } from './player';

const SHUTTER_UP_M = 2; // it is heard this far up from the house's base (m)
// A roll first read part-way through is still heard while no more than this share of it is done (the game's first
// reading finds the shutter at rest, so this guards a reader that starts late): a sound starts at its beginning, so it runs on past the shutter by as much as was missed
const CATCH_UP_SHARE = 0.5;

export class ShutterSound {
  /** how far down the shutter was at the last reading, 0 rolled up to 1 down; null before the first */
  private was: number | null = null;
  /** the first reading found the shutter part-way: its first move says which roll it is in */
  private midRoll = false;
  private readonly at: WorldPoint;

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the height of Torggrillen's base, which the hatch is built on (kioskBaseY, m) */
    baseY: number,
  ) {
    const { x, z } = kioskPoint(SHUTTER_OUT_M);
    this.at = { x, y: baseY + SHUTTER_UP_M, z };
  }

  /**
   * Each step: `down` is how far down the shutter is, 0 rolled up to 1 down. A roll sounds as the shutter leaves rest,
   * down from fully up or up from fully down; the first reading only places it, as the page opens on the kiosk as it is.
   * A first reading part-way through a roll waits for the shutter to move, and sounds that roll if little enough of it
   * is done (CATCH_UP_SHARE).
   */
  update(down: number) {
    const { was } = this;
    this.was = down;
    if (was === null) {
      this.midRoll = down > 0 && down < 1;
      return;
    }
    if (this.midRoll) {
      if (down === was) return; // paused, or the clock held on the title screen
      this.midRoll = false;
      if (down > was && down <= CATCH_UP_SHARE) this.player.play(SOUND.KIOSK_SHUTTER_DOWN, undefined, this.at);
      else if (down < was && down >= 1 - CATCH_UP_SHARE) this.player.play(SOUND.KIOSK_SHUTTER_UP, undefined, this.at);
      return;
    }
    if (was === 0 && down > 0) this.player.play(SOUND.KIOSK_SHUTTER_DOWN, undefined, this.at);
    else if (was === 1 && down < 1) this.player.play(SOUND.KIOSK_SHUTTER_UP, undefined, this.at);
  }
}
