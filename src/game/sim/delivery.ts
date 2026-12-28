// The RC helicopter's delivery (lab rc): Lillebror runs a delivery round from the toys' stand. A parcel waits on the
// ground by him; hover low and slow over it and the helicopter's hook takes it by itself, so it needs no key of its own.
// Fly it to the round's next drop and set it down there gently: inside the drop's mark it is delivered and comes off the
// hook, and the next parcel waits by Lillebror. Set down anywhere too hard and it breaks, and a new one waits by him
// while the clock runs on, which is what a bad drop costs. The clock starts as the first parcel is taken and stops as
// the last is delivered. The parcel hangs stiff under the helicopter, a fixed HANG_M below it. Plain data and
// functions: no three.js, no DOM.

/** m the parcel hangs under the helicopter's middle while it carries one: its bottom, on a short line */
export const HANG_M = 0.55;
/** m across the parcel, for its mesh and for how near its middle must come to a drop's or the pickup's */
export const PARCEL_M = 0.3;
/** the hook takes the parcel with the helicopter within this many m of it across, its bottom at most GRAB_HIGH_M over it */
export const GRAB_REACH_M = 0.9;
export const GRAB_HIGH_M = 1.2;
/** m/s at most across and up or down while the hook takes it, held for GRAB_HOLD_S: a hover, not a pass */
export const GRAB_SLOW_MS = 1.2;
export const GRAB_HOLD_S = 0.3;
/** m/s down at which a parcel set down breaks: past a gentle landing */
export const BREAK_MS = 2.2;
/** m over a surface that the parcel counts as touching it */
const TOUCH_M = 0.05;

/** One drop: where it is, how big its mark, a counter's or a table's height, and what is delivered there to whom. */
export interface Drop {
  x: number;
  z: number;
  /** m across the mark from its middle that a parcel set down counts */
  radiusM: number;
  /** m over the ground of a table or a counter it is set on; on a roof the roof's own height is used, as the world says */
  upM?: number;
  /** m across its drawn mark from its middle, where the surface is smaller than what counts: a table's top; else radiusM */
  markM?: number;
  /** what the parcel is, as the plate says it: "Korv med bröd" */
  parcel: string;
  /** where it goes, as the plate says it: "the café tables" */
  to: string;
}

export interface DeliveryRound {
  /** kebab-case, as a course's id */
  id: string;
  name: string;
  /** where each parcel waits, on the ground */
  pickup: { x: number; z: number };
  drops: readonly Drop[];
  /** s a good round takes, to measure a result against */
  parTimeS: number;
}

/** What a delivery step did, for the sound, the toasts and the HUD: the one that matters most. */
export const DeliveryEvent = {
  NONE: 'none',
  /** the first parcel taken: the clock runs */
  STARTED: 'started',
  TAKEN: 'taken',
  DELIVERED: 'delivered',
  BROKE: 'broke',
  FINISHED: 'finished',
} as const;
export type DeliveryEvent = (typeof DeliveryEvent)[keyof typeof DeliveryEvent];

/** A round under way. */
export interface DeliveryState {
  /** the drop the parcel goes to next, 0-based; drops.length once all are delivered */
  next: number;
  carrying: boolean;
  started: boolean;
  finished: boolean;
  clockS: number;
  /** parcels broken this round */
  broken: number;
  /** s the hook has hovered over the waiting parcel, slow enough to take it */
  grabS: number;
  /** the best time (s) of a finished round, kept across rounds; null before the first */
  bestS: number | null;
}

export function newDeliveryState(): DeliveryState {
  return { next: 0, carrying: false, started: false, finished: false, clockS: 0, broken: 0, grabS: 0, bestS: null };
}

/** Puts the round back to its start, keeping the best time. */
export function restartDelivery(s: DeliveryState) {
  s.next = 0;
  s.carrying = false;
  s.started = false;
  s.finished = false;
  s.clockS = 0;
  s.broken = 0;
  s.grabS = 0;
}

/** The helicopter as a delivery reads it: where it is (heights above sea level) and how fast it goes (m/s). */
export interface ParcelCarrier {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

/** What the round reads of the world: the ground's height, and how high a roof stands over it (m, −∞ where none). */
export interface DeliveryWorld {
  groundAt(x: number, z: number): number;
  roofAbove(x: number, z: number): number;
}

/**
 * The height of a drop's surface above sea level: its table or counter over the ground, or, for a drop without one, the
 * roof it is on. A table's own height wins over a roof, so a counter under a canopy is the counter, not the canopy.
 */
export function dropSurfaceY(d: Drop, w: DeliveryWorld) {
  return w.groundAt(d.x, d.z) + (d.upM ?? Math.max(0, w.roofAbove(d.x, d.z)));
}

/** Where the parcel is while it is carried: under the helicopter. */
export const parcelBottomY = (c: ParcelCarrier) => c.y - HANG_M;

/**
 * One step of `dt` s of a round, the helicopter `c` after the toys' step. Waiting by the pickup, the parcel is taken by
 * a slow hover over it; carried, it is delivered by touching the next drop's mark gently, and breaks by touching down
 * anywhere at BREAK_MS or faster. Touching down gently off the mark does nothing: it stays on the hook.
 */
export function stepDelivery(
  s: DeliveryState,
  round: DeliveryRound,
  c: ParcelCarrier,
  w: DeliveryWorld,
  dt: number,
): DeliveryEvent {
  if (s.finished || round.drops.length === 0) return DeliveryEvent.NONE;
  if (s.started) s.clockS += dt;
  if (!s.carrying) {
    const p = round.pickup,
      across = Math.hypot(c.x - p.x, c.z - p.z),
      over = parcelBottomY(c) - w.groundAt(p.x, p.z),
      slow = Math.hypot(c.vx, c.vz) < GRAB_SLOW_MS && Math.abs(c.vy) < GRAB_SLOW_MS;
    s.grabS = across <= GRAB_REACH_M && over >= -PARCEL_M && over <= GRAB_HIGH_M && slow ? s.grabS + dt : 0;
    if (s.grabS < GRAB_HOLD_S) return DeliveryEvent.NONE;
    s.grabS = 0;
    s.carrying = true;
    if (s.started) return DeliveryEvent.TAKEN;
    s.started = true;
    return DeliveryEvent.STARTED;
  }
  const drop = round.drops[s.next]!,
    bottom = parcelBottomY(c),
    surface = dropSurfaceY(drop, w),
    // over the mark, and not come in from beside its table or counter, under the top: there the parcel isn't on it
    onMark = Math.hypot(c.x - drop.x, c.z - drop.z) <= drop.radiusM && bottom >= surface - PARCEL_M,
    // what is under the parcel: the drop's table, counter or roof over its mark, else the ground or a roof
    under = onMark ? surface : w.groundAt(c.x, c.z) + Math.max(0, w.roofAbove(c.x, c.z));
  if (bottom > under + TOUCH_M) return DeliveryEvent.NONE;
  if (-c.vy >= BREAK_MS) {
    s.carrying = false;
    s.broken++;
    return DeliveryEvent.BROKE;
  }
  if (!onMark) return DeliveryEvent.NONE;
  s.carrying = false;
  s.next++;
  if (s.next < round.drops.length) return DeliveryEvent.DELIVERED;
  s.finished = true;
  if (s.bestS === null || s.clockS < s.bestS) s.bestS = s.clockS;
  return DeliveryEvent.FINISHED;
}

/**
 * Lillebror's round from the toys' stand behind Torggrillen: three parcels, each harder to set down than the last. On
 * the café tables by Torget 9's west gable, under open sky; on the kiosk's counter in Torggrillen's front, under its
 * canopy, with the house between you and it; and on the flat roof of the supermarket across the car park and the street.
 * Laid out by the level designer for the hand-built Torget.
 */
export const KIOSK_ROUND: DeliveryRound = {
  id: 'kiosk-round',
  name: 'Lillebrors budfirma',
  pickup: { x: -27.5, z: 54.6 },
  parTimeS: 90,
  drops: [
    // a café table's top is 0.85 m up, 1 m square (table() in render/landmark-parts.ts)
    { x: -44.5, z: 75.2, radiusM: 1.2, upM: 0.85, markM: 0.45, parcel: 'Korv med bröd', to: 'the café tables' },
    { x: -16.6, z: 53.3, radiusM: 0.8, upM: 1.1, markM: 0.4, parcel: 'En trisslott', to: 'the kiosk counter' },
    { x: 49.4, z: 52.3, radiusM: 1.5, parcel: 'Paket till brorsan', to: 'the supermarket roof' },
  ],
};
