// The records this build keeps (#3001): each one's id, and for those kept as scores the values a result could have,
// which hold for another player's entries in a room as much as for your own (net/room-records.ts keeps only these
// ids of what a peer sends). A course's and a round's times are checked against their par (records-store.ts
// believableTime). No three.js, no DOM.
import { deliveryRecordId } from './delivery-run';
import { recordIdOf } from './ring-run';
import { KIOSK_ROUND } from './sim/delivery';
import { DiveLevel } from './sim/dive';
import { TORGET_RINGS, TORGET_TRIAL } from './sim/ring-course';

/** The donut challenge's best score. */
export const DONUT_RECORD_ID = 'donuts.score';
/** The record a platform's dives are kept under. */
export const diveRecordId = (level: DiveLevel) => `dive.${level}`;

/** a dive's score is 0 to 10 (sim/dive.ts score) */
const DIVE_SCORE_MAX = 10;
/** a donut combo's score past which none is believed: far past any run, as the multiplier has no cap */
const DONUT_SCORE_MAX = 10_000_000;

/** Whether `score` could be a dive's. */
export const couldBeDive = (score: number) => score >= 0 && score <= DIVE_SCORE_MAX;
/** Whether `score` could be a donut combo's: a whole number of points. */
export const couldBeDonuts = (score: number) => Number.isInteger(score) && score >= 0 && score <= DONUT_SCORE_MAX;

/**
 * Every record this build shows a room's top ten for: what a peer sends of any other is dropped, and none other is sent.
 * The shooting range shows only your own best until it gets its table.
 */
export const KNOWN_RECORD_IDS: ReadonlySet<string> = new Set([
  recordIdOf(TORGET_RINGS),
  recordIdOf(TORGET_TRIAL),
  deliveryRecordId(KIOSK_ROUND),
  ...Object.values(DiveLevel).map(diveRecordId),
  DONUT_RECORD_ID,
]);
