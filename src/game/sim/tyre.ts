// The tyre model ported from drive-v5 (#1997): one wheel's load, surface and slip go through a combined-slip friction
// circle and a slip→grip curve that peaks then falls to a sliding grip, and its grip falls off sub-linearly with load.
// Pure: no three.js, no DOM, no Rapier; plain numbers. The chassis, suspension and weight transfer are Rapier's; this
// module only turns one wheel's state into a force. drive-v5's wet and flat-tyre branches were dropped: rapier-drive.ts wades and pulls a flat its own way, as drive() does.
import { Surface } from '#world/data';

/** A car's tyre numbers, shared by all four wheels: the car's own instance is CAR_TYRE (rapier-drive-tunables.ts). */
export interface TyreParams {
  /** dry-asphalt friction coefficient at the reference load */
  mu: number;
  /** what a sliding tyre keeps of its peak grip (share) */
  slideGrip: number;
  /** past the peak, how soon the grip falls to slideGrip (in peak slips) */
  slideFalloff: number;
  /** the slip angle at peak grip (rad) */
  peakSlipAngle: number;
  /** below 1: twice the load gives less than twice the grip, so weight transfer costs grip overall */
  loadExp: number;
  /**
   * how near its peak traction control and ABS hold the drive and brake slip (share; 0 is off): only within what the
   * friction circle has left after the sideways slip, so a corner keeps its grip and a full press never spins or locks
   */
  assist: number;
}

/** One surface's grip: its multiplier on TyreParams.mu, and its rolling-resistance share of the wheel's load. */
export const SURFACE_MU: Readonly<Record<Surface, { mu: number; rr: number }>> = {
  // relative to drive-v5's mu of 1.05: its gravel 0.7 and grass 0.6
  [Surface.ASPHALT]: { mu: 1, rr: 0.015 },
  [Surface.PAVING]: { mu: 0.95, rr: 0.015 },
  [Surface.SETTS]: { mu: 0.95, rr: 0.015 }, // as paving: no road is mapped as setts, only Torget's ground
  [Surface.CONCRETE]: { mu: 0.95, rr: 0.015 },
  [Surface.GRAVEL]: { mu: 0.67, rr: 0.03 },
  [Surface.UNPAVED]: { mu: 0.67, rr: 0.03 },
  [Surface.GRASS]: { mu: 0.57, rr: 0.05 },
  [Surface.UNKNOWN]: { mu: 0.57, rr: 0.05 },
};

// below this forward speed (m/s) the slips are taken against this speed, so they stay finite standing still
const LOW_SPEED_MS = 2.5;
// the least share of the drive and brake slip the assist leaves a tyre past its sideways peak
const ASSIST_LEAST = 0.4;

/** What the tyre reads of its wheel: load, surface, demand and the contact patch's speed (plain numbers, N and m/s). */
interface TyreContact {
  /** the wheel's normal load (N) */
  load: number;
  /** the static load per wheel (N): load sensitivity is centred on it */
  n0: number;
  /** the surface's grip multiplier on the tyre's mu */
  muScale: number;
  /** the surface's rolling-resistance share of the load */
  rr: number;
  /** longitudinal force demand (N): positive drives the wheel forward */
  demand: number;
  /** the contact patch's speed along the wheel (m/s) */
  forwardV: number;
  /** the contact patch's speed across the wheel (m/s): positive to the wheel's right */
  lateralV: number;
  /**
   * how much further the tyre grips along the wheel than across it (1 is a circle): over 1, the drive or the brake gets
   * that much more force, and the sideways grip is the same. Absent, 1
   */
  alongScale?: number;
}

/** The tyre's force in the wheel's frame (N): along forward, and lateral opposing lateralV (positive to the right). */
interface TyreForce {
  along: number;
  lateral: number;
}

/** The tyre's grip for a normalised combined slip s (1 is the peak): rises to 1, then falls towards slideGrip. */
export function tyreCurve(s: number, p: TyreParams): number {
  if (s <= 1) return s * (2 - s);
  return p.slideGrip + (1 - p.slideGrip) * Math.exp(-(s - 1) / p.slideFalloff);
}

/**
 * One wheel's quasi-static tyre force: a longitudinal demand and a lateral slip share one friction circle, whose budget
 * is the surface-scaled mu times the load-sensitivity of the wheel's load. Fills and returns `out`.
 */
export function tyreForce(c: TyreContact, p: TyreParams, out: TyreForce): TyreForce {
  const load = Math.max(0, c.load),
    grip = p.mu * c.muScale * c.n0 * (load / c.n0) ** p.loadExp;
  const d = Math.max(Math.abs(c.forwardV), LOW_SPEED_MS),
    sy = c.lateralV / d / Math.tan(p.peakSlipAngle),
    k = c.alongScale ?? 1,
    // an ellipse, not a circle, when k isn't 1: the demand is asked of k times the grip along, so the sideways share is
    // the same for the same slips and only the force along grows
    asked = grip > 0 ? c.demand / (grip * k) : 0,
    // sideways first: the drive and brake get what the circle has left, held below the peak
    // never nothing: a tyre sliding sideways still brakes and drives some, or a slide can't be braked or driven out of
    most = p.assist * Math.max(ASSIST_LEAST, Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(sy)) ** 2))),
    sx = p.assist > 0 ? Math.max(-most, Math.min(most, asked)) : asked,
    comb = Math.hypot(sx, sy),
    force = grip * tyreCurve(comb, p);
  const along0 = comb > 1e-6 ? (k * force * sx) / comb : 0,
    lateral = comb > 1e-6 ? (-force * sy) / comb : 0;
  // the tyre never pushes along harder than the demand asked
  const along = c.demand === 0 ? 0 : Math.sign(c.demand) * Math.min(Math.abs(along0), Math.abs(c.demand));
  out.along = along - c.rr * load * Math.max(-1, Math.min(1, c.forwardV / 0.5)); // rolling resistance, eased in below 0.5 m/s
  out.lateral = lateral;
  return out;
}
