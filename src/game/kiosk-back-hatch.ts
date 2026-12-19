// The kiosk's secret back hatch (#1521, #717): on her night side the front stays shut, and the keeper is found by
// knocking on the kiosk's back wall. A small hatch slides up after a beat, and she is behind it; she slides it shut
// when you walk off, and at dawn. Plain data and functions.
import { KioskSide } from './cast/kiosk-keeper';
import { KIOSK } from './places';

/** What she says through the hatch, until her night sale (#717): not for you, and the night is the point. */
export const KEEPER_NIGHT_LINE = '”Nä. Gå hem å lägg dej, natta ä inte för dej.”';

/** Where you stand to knock: behind the kiosk, at the middle of its back wall (the kiosk faces +z). */
export const BACK_KNOCK_AT = { x: KIOSK.x, z: KIOSK.z - KIOSK.d / 2 - 0.7 } as const;
const KNOCK_M = 1.5; // how close to that spot you knock, and talk through the hatch
const ANSWER_S = 1.6; // she takes a moment to come to it
/** How long the hatch takes to slide up (s): slowly, a crack at first. Its sound (sim/sounds/kiosk-back.ts) keeps to it. */
export const SLIDE_UP_S = 1.8;
const SLIDE_DOWN_S = 0.5; // shut again, quick
const LEAVE_M = 7; // she slides it shut once you're this far off

/** What the back hatch reads from the rest of the game. */
export interface KioskBackHatchDeps {
  readonly side: KioskSide; // the kiosk's side by the clock: she answers only on her night side
  readonly player: { readonly x: number; readonly z: number };
  readonly onFoot: boolean; // nobody knocks from a car
}

/** The back hatch; `update` runs every fixed step. */
export class KioskBackHatch {
  private knocked = false; // since the last time she shut it
  private waitS = 0; // until she comes to the hatch
  private up = 0;
  private knockCount = 0;

  constructor(private readonly g: KioskBackHatchDeps) {}

  /** How far up the hatch is: 0 shut, 1 open. */
  get openShare() {
    return this.up;
  }

  /** How many times you have knocked since the page opened: a sound plays on each new one. */
  get knocks() {
    return this.knockCount;
  }

  /** You stand at the back wall on her night side, and haven't knocked yet. */
  get canKnock() {
    return this.g.side === KioskSide.NIGHT && this.near(KNOCK_M) && !this.knocked;
  }

  /** You knocked and stand at the hatch while she comes and slides it up: E waits, it does nothing else. */
  get answering() {
    return this.knocked && this.up < 1 && this.near(KNOCK_M);
  }

  /** The hatch is up and you stand at it. */
  get canTalk() {
    return this.up === 1 && this.near(KNOCK_M);
  }

  /** E at the back wall: she'll come. False when there is nothing to knock on now. */
  knock() {
    if (!this.canKnock) return false;
    this.knocked = true;
    this.knockCount++;
    this.waitS = ANSWER_S;
    return true;
  }

  update(dt: number) {
    if (this.g.side !== KioskSide.NIGHT || !this.near(LEAVE_M)) this.knocked = false;
    this.waitS = Math.max(0, this.waitS - dt);
    if (this.knocked && this.waitS === 0) this.up = Math.min(1, this.up + dt / SLIDE_UP_S);
    else this.up = Math.max(0, this.up - dt / SLIDE_DOWN_S);
  }

  private near(m: number) {
    const { player, onFoot } = this.g;
    return onFoot && Math.hypot(player.x - BACK_KNOCK_AT.x, player.z - BACK_KNOCK_AT.z) < m;
  }
}
