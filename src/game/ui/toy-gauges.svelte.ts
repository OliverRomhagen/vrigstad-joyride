// The RC toy you steer's height and reach: how far it is from you against its remote's range, and for the plane and the
// helicopter how high it is against its build's ceiling, each going amber near its limit. The toys' code (../rc-lab.ts
// `reach`) gives the numbers each frame. ./ToyGauges.svelte draws them in the speed plate, always; ./Altimeter.svelte
// draws the height as a scale above the speed plate, with the `rc-altimeter` setting on. Page code.

import { CEILING_FADE_SHARE } from '#game/sim/rc-plane';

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

/** the share of the ceiling past which the height gauge goes amber: where the toy's climb starts to fade out */
const NEAR_CEILING = 1 - CEILING_FADE_SHARE;

/** the steps between an altimeter's numbered ticks (m), the smallest that keeps them to at most ALTIMETER_MAX_TICKS */
const ALTIMETER_STEPS_M = [10, 20, 25, 50, 100] as const;
const ALTIMETER_MAX_TICKS = 4;

/**
 * An altimeter's scale for a build's ceiling (m): its top, a step past the ceiling so the ceiling's line shows below
 * it, and the step between its numbered ticks.
 */
export function altimeterScale(ceilingM: number): { topM: number; stepM: number } {
  const stepM =
    ALTIMETER_STEPS_M.find(s => Math.floor(ceilingM / s) + 1 <= ALTIMETER_MAX_TICKS) ?? ALTIMETER_STEPS_M.at(-1)!;
  return { topM: (Math.floor(ceilingM / stepM) + 1) * stepM, stepM };
}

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
  /** the altimeter above the speed plate: the `rc-altimeter` setting on, and a toy that flies */
  altimeter = $state(false);

  /** Every frame: the toy you steer's reach, or null, and whether the `rc-altimeter` setting is on. */
  update(r: GaugeSource | null, altimeterOn = false) {
    if (!r) {
      this.shown = false;
      this.altimeter = false;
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
    this.altimeter = altimeterOn && ceiling > 0;
  }
}
