// The kiosk's roller shutter (#1521): rolled down quickly at closing, it stays down all night and rolls up slowly at
// dawn. Plain data, as Skroten's gate (skroten-gate.ts) is: render/kiosk-keeper.ts draws it and audio/shutter-sound.ts
// hears it, both reading `downShare`, so it rolls, and is heard, whether or not her meshes load.
import { KioskSide, kioskSideAt, SHUTTER_DOWN_S, SHUTTER_UP_S } from './cast/kiosk-keeper';
import { KIOSK } from './places';

/** How far in front of the kiosk's middle the shutter hangs (m): outside its face, clear of the day keeper's cap brim. */
export const SHUTTER_OUT_M = KIOSK.d / 2 + 0.08;

/** The front shutter; `update` runs every fixed step. */
export class KioskShutter {
  private down = 1;
  private open = false;
  private started = false;

  /** How far down the shutter is: 0 rolled up, 1 down on the counter. */
  get downShare() {
    return this.down;
  }

  /** The kiosk is on its day side, the shutter up or on its way up. */
  get frontOpen() {
    return this.open;
  }

  /** The kiosk's `side` (kioskSideAt) as its front hatch serves it: its day side only once the shutter is all the way
   * up, and shut while it rolls, so nobody shops through it at dawn. */
  frontSide(side: KioskSide): KioskSide {
    return side === KioskSide.DAY && this.down > 0 ? KioskSide.SHUT : side;
  }

  /** Follows the clock's `hour` (hourOf in day-cycle.ts), `dt` s of game time on. */
  update(hour: number, dt: number) {
    this.open = kioskSideAt(hour) === KioskSide.DAY;
    // a page that opens mid-day or mid-night finds the kiosk as it is, not rolling
    if (!this.started) this.down = this.open ? 0 : 1;
    else if (this.open) this.down = Math.max(0, this.down - dt / SHUTTER_UP_S);
    else this.down = Math.min(1, this.down + dt / SHUTTER_DOWN_S);
    this.started = true;
  }
}
