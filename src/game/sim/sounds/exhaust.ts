// The exhausts heard (#1819): each exhaust Plåt-Pelle sells (sim/parts/exhaust.ts) plays the car's own engine
// (engine.ts) a step louder and rougher than the one before, so a Volvo with side pipes is still a Volvo. Members of
// the engine family (docs/plans/audio.md, "Sound families"), told apart by level and rasp: the boom a little up and
// lower, the rasp up, and the whole a step louder. The pipe's ring (`pipeS`) stays the car's own: shortened for the
// side pipes and the straight one, its comb moved a notch onto the firing's harmonics at some revs, and they measured
// quieter there than the twin pipes. And the straight pipe pops as the foot comes off at high revs (liftOffPops),
// once, then rests. Set by measuring (`pnpm run sound:measure`), to be tuned by ear. Plain data.
import { EXHAUSTS } from '#game/sim/parts/exhaust';
import { ENGINE_DEFAULTS, type EngineVoice } from './engine';

export type ExhaustId = (typeof EXHAUSTS)[keyof typeof EXHAUSTS];

/** The exhausts from the mildest to the loudest, as on the shelf. */
export const EXHAUST_ORDER: readonly ExhaustId[] = [EXHAUSTS.CHROME_TIP, EXHAUSTS.TWIN, EXHAUSTS.SIDE, EXHAUSTS.KANON];

/**
 * What one exhaust does to its engine: the boom's level and pitch as multipliers on the engine's own, the rasp added
 * to it, and a lift in level.
 */
interface ExhaustTone {
  boom: number;
  /** where the boom rings: under 1 is deeper */
  boomHz: number;
  /**
   * added, not multiplied: an engine with little rasp (the Volvo's 0.15) gains a buzz, one with plenty (the Impala's
   * 0.6) a little more
   */
  rasp: number;
  /** how much louder it plays (dB), on the engine's mix */
  liftDb: number;
}

export const EXHAUST_TONE: Readonly<Record<ExhaustId, ExhaustTone>> = {
  // a shiny tip on the stock pipe: next to nothing, a breath of rasp
  [EXHAUSTS.CHROME_TIP]: { boom: 1, boomHz: 1, rasp: 0.05, liftDb: 0.5 },
  // two pipes: more of the boom, a touch deeper
  [EXHAUSTS.TWIN]: { boom: 1.1, boomHz: 0.93, rasp: 0.12, liftDb: 1 },
  // short pipes under the doors: the rasp up front
  [EXHAUSTS.SIDE]: { boom: 1.12, boomHz: 0.9, rasp: 0.22, liftDb: 1.5 },
  // no silencer at all, as wide as a drainpipe: the loudest, deepest and roughest
  [EXHAUSTS.KANON]: { boom: 1.2, boomHz: 0.85, rasp: 0.35, liftDb: 2.5 },
};

/** the boom's and the rasp's tops: the sound studio's sliders' (engine.ts, its controls), so `sound set` still reaches them */
const BOOM_MAX = 2;
const RASP_MAX = 1.2;

/** An engine's voice through an exhaust: the same engine, its exhaust's numbers stepped up. */
export const exhaustVoice = (voice: EngineVoice, id: ExhaustId): EngineVoice => {
  const tone = EXHAUST_TONE[id];
  return {
    ...voice,
    boom: Math.min(BOOM_MAX, (voice.boom ?? ENGINE_DEFAULTS.boom) * tone.boom),
    boomHz: (voice.boomHz ?? ENGINE_DEFAULTS.boomHz) * tone.boomHz,
    rasp: Math.min(RASP_MAX, (voice.rasp ?? ENGINE_DEFAULTS.rasp) + tone.rasp),
  };
};

/** When a straight pipe pops: the revs' share and the throttle it lifts from, and the rest after. */
export const LIFT_OFF = {
  /** the revs' share (0 to 1) the foot must come off at or above: under it, idling or cruising, nothing pops */
  FROM_REVS: 0.7,
  /** the throttle held at least this far (0 to 1) ... */
  PRESSED: 0.5,
  /** ... for at least this long (s): a quick tap isn't a lift-off */
  HELD_S: 0.4,
  /** the foot is off below this */
  LIFTED: 0.1,
  /** eased off, between the two and holding steady, for longer than this (s), the pull is forgotten */
  EASE_S: 0.4,
  /**
   * the throttle falling faster than this (share/s) is still on its way off, not easing: the car's throttle follows
   * the key through its response (`throttleResponseS`, cars.ts), so a slow one takes most of a second to cross the band.
   * At the tunable's slowest (2 s) it still falls at 0.05/s at LIFTED
   */
  FALLING_PER_S: 0.03,
  /**
   * not falling for this long (s) is steady: longer than a frame without a step of the rules, or a gap between a
   * peer's snapshots, where the throttle holds still on its way down
   */
  STEADY_S: 0.15,
  /** after a pop, none for this long (s), however the throttle is pumped */
  REST_S: 1.5,
} as const;

/** What a lift-off is read from, frame to frame. */
export interface LiftOff {
  /** how long the throttle has been held down (s) */
  heldS: number;
  /** the revs' share the last frame it was down */
  heldRevs: number;
  /** how long the throttle has held steady, eased off, since (s) */
  easedS: number;
  /** the throttle the last frame */
  lastThrottle: number;
  /** how long the throttle hasn't fallen (s) */
  steadyS: number;
  /** no pop before this, on the caller's clock (s) */
  quietUntilS: number;
}
export const newLiftOff = (): LiftOff => ({
  heldS: 0,
  heldRevs: 0,
  easedS: 0,
  lastThrottle: 0,
  steadyS: 0,
  quietUntilS: Number.NEGATIVE_INFINITY,
});

/**
 * Once a frame, `dt` seconds after the last: whether the pipe pops now, as the throttle (0 to 1, the driver's foot)
 * comes off after pulling hard at high revs (`revs`, the engine's share, 0 to 1). The same driving pops the same:
 * nothing in it is random.
 */
export function liftOffPops(s: LiftOff, throttle: number, revs: number, nowS: number, dt: number): boolean {
  const isFalling = s.lastThrottle - throttle > LIFT_OFF.FALLING_PER_S * dt;
  s.lastThrottle = throttle;
  s.steadyS = isFalling ? 0 : s.steadyS + dt;
  if (throttle >= LIFT_OFF.PRESSED) {
    s.heldS += dt;
    s.heldRevs = revs;
    s.easedS = 0;
    return false;
  }
  if (throttle >= LIFT_OFF.LIFTED) {
    // easing off: the lift is still to come, unless this settles into cruising. A throttle still falling is a foot
    // coming off through the car's response, so only the time it holds steady counts
    if (s.steadyS > LIFT_OFF.STEADY_S) s.easedS += dt;
    if (s.easedS > LIFT_OFF.EASE_S) {
      s.heldS = 0;
      s.heldRevs = 0;
    }
    return false;
  }
  const pops = s.heldS >= LIFT_OFF.HELD_S && s.heldRevs >= LIFT_OFF.FROM_REVS && nowS >= s.quietUntilS;
  s.heldS = 0;
  s.heldRevs = 0;
  if (pops) s.quietUntilS = nowS + LIFT_OFF.REST_S;
  return pops;
}
