// The gauges beside the RC toy you steer, as flying games put them by the crosshair: how far it is from you against
// its remote's range, and for the plane and the helicopter how high it is against its build's ceiling, each going
// amber near its limit. The toys' code (../rc-lab.ts `reach`) gives the numbers each frame; ./ToyGauges.svelte draws
// them. Page code.

/** What the gauges read from the toys each frame: null while you steer none. */
export interface GaugeSource {
  readonly x: number;
  readonly z: number;
  readonly rangeM: number;
  readonly fadeM: number;
  readonly toyX: number;
  readonly toyZ: number;
  readonly heightM: number;
  readonly ceilingM: number;
}

/**
 * The amber of a limit near: the minimap's line where the signal breaks up (hud.ts), and a gauge near its limit. Apart
 * from the kiosk's yellow and Skroten's orange, which are filled marks.
 */
export const LIMIT_AMBER = '#ffb347';

/** the share of the ceiling past which the height gauge goes amber: where the motor's pull has mostly faded */
const NEAR_CEILING = 0.85;

/** The gauges' numbers, in whole metres, changed only when one changes, so the view draws again only then. */
export class ToyGauges {
  shown = $state(false);
  distM = $state(0);
  rangeM = $state(0);
  heightM = $state(0);
  ceilingM = $state(0);
  /** past where the signal starts to break up */
  fading = $state(false);
  /** near the build's ceiling */
  nearCeiling = $state(false);
  /** where each bar turns amber, as a share of it: the tick drawn on it, so the limit reads without colour */
  fadeShare = $state(1);
  readonly ceilingShare = NEAR_CEILING;

  /** Every frame: the toy you steer's reach, or null. */
  update(r: GaugeSource | null) {
    if (!r) {
      this.shown = false;
      return;
    }
    const d = Math.hypot(r.toyX - r.x, r.toyZ - r.z),
      dist = Math.round(d),
      height = Math.round(r.heightM),
      range = Math.round(r.rangeM),
      ceiling = Math.round(r.ceilingM);
    // $state compares before it signals, so the same number assigned again draws nothing
    this.shown = true;
    this.distM = dist;
    this.rangeM = range;
    this.heightM = height;
    this.ceilingM = ceiling;
    this.fading = d > r.fadeM;
    this.nearCeiling = r.ceilingM > 0 && r.heightM > r.ceilingM * NEAR_CEILING;
    this.fadeShare = r.rangeM > 0 ? r.fadeM / r.rangeM : 1;
  }
}
