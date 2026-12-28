// The shooting range's first timed program (#545): a shooting-gallery round. A count of three, then
// 45 s of free fire: a shot on any standing board scores by the ring it meets times how far it was fired from, and knocks
// the board down until it stands again. Meanwhile the boards light up one or two at a time, each for a few seconds, in a
// fixed order, so the best score can be learned; a hit on a lit one scores double, and puts it out. A board that lies down
// in its turn stays dark until it stands, and the turn isn't passed on (../shooting-gallery.ts, #2223). Pure: no three.js, no
// DOM. The page wiring is ../shooting-gallery.ts, the lit boards are drawn by ../render/shooting-range.ts.

import { RecordOrder, type RecordsStore } from '#game/records-store';
import { makeRnd, type Rnd } from '#world/random';
import {
  FIRING_LINE_HALF_M,
  MOVING_TARGETS,
  outsideClearingM,
  RANGE_HEADING,
  RING_SHARES,
  rangeAt,
  rangeLocal,
  TARGET_DISTANCES_M,
} from './shooting-range';
import { WEAPONS, WeaponId } from './shots';

/** the count before the round, one word a second; the last one starts it */
export const COUNT_WORDS = ['Tre…', 'Två…', 'Ett…', 'Eld!'] as const;
/** how long each word of the count stands (s) */
const COUNT_STEP_S = 1;
/** how long the round runs from Eld! (s) */
export const ROUND_S = 45;
/** the last seconds, when the time left turns gold (s) */
export const HURRY_S = 10;

/** how many times a board lights up in a round: every board at least once, some twice */
const LIGHTINGS = 14;
/** how long a board stays lit, at the shortest and the longest (s) */
const LIT_MIN_S = 1.5,
  LIT_MAX_S = 4;
/** the first board lights this long after Eld! (s), and the last one is out this long before time runs out */
const FIRST_LIT_S = 1,
  LAST_OUT_S = 1;
/**
 * how far a board's lighting may come early or late of its even place in the round (s). With the spacing about 3 s and a
 * board lit 2.75 s on average, two are now and then lit at once
 */
const JITTER_S = 0.8;
/** the seed of program 1's order: the same every round, so a best score can be learned */
export const PROGRAM_1_SEED = 545;
/**
 * where the best score of program 1 is kept (RecordsStore). Not `range.program-1`, its first id: that one held scores
 * from when only a lit board scored, 1 to 3 points a hit, which a round now passes in a few shots, so its best would
 * crown the first round under these rules. Nor `range.program-1-v2`, from when the boards stood 10 to 100 m out, on the
 * old site, and scored ×1 to ×5: a best from there can't be set against one shot at these boards. Nor `range.program-2`,
 * which is for the range's second program
 */
export const PROGRAM_1_RECORD = 'range.program-1-v3';

/** what a shot scores by the ring it meets, outermost first as RING_SHARES: the outer black, the white, the inner black, the red */
const RING_POINTS = [2, 3, 5, 10] as const;
/** and outside the rings: anywhere else on the board, or on its post */
const OFF_RINGS_POINTS = 1;
/**
 * the range multiplier steps up by one at each of these distances from the shooter to where the shot met (m): ×1 under
 * 30 m, ×2 to 55, ×3 to 80, ×4 to 105, ×5 to 125, ×6 to 145 and ×7 beyond. A step falls between each two boards'
 * distances (TARGET_DISTANCES_M), so each board scores its own multiplier from the firing line, and the 150 m board is
 * worth seven of the 20 m one
 */
const RANGE_STEPS_M = [30, 55, 80, 105, 125, 145] as const;
/** a hit on a lit board scores this many times as much */
const LIT_TIMES = 2;

/**
 * The round is void if you go further than this from the painted firing line (m): the pavilion, 7 m past its right-hand end,
 * is inside; the nearest board, 20 m out, is not
 */
const RANGE_LEAVE_M = 12;
/**
 * A weapon borrowed from the table goes back once you go further than this outside the range's clearing (m): you can
 * walk the grounds with it, out to the cottage, the parking and up the strip to the pit, and a little into the woods
 */
const GROUNDS_LEAVE_M = 15;
/**
 * where E starts a round and `go range` takes you: on foot, at the firing line's right-hand end beside the pavilion,
 * facing down the lanes (m, rad)
 */
export const GALLERY_SPOT = { ...rangeAt(-FIRING_LINE_HALF_M - 1, -1), h: RANGE_HEADING };
/** how close to GALLERY_SPOT the E prompt offers a round (m) */
export const GALLERY_REACH_M = 2.5;

/**
 * under this score a round's line is a poor one; from GOOD_FROM, a good one. A decent shooter hits a board about every
 * 2.5 s, 18 in a round, at about 3 for the ring times 4 for the range (the boards' multipliers, ×1 at 20 m to ×7 at
 * 150 m, average 4), about 12 a hit: some 200 a round, more with the lit boards' double. Poor is well short of that,
 * good well past it: the far boards' rings, or most of the lit ones
 */
const POOR_BELOW = 120,
  GOOD_FROM = 300;

/** How a round went, for the line at its end. */
export const GalleryVerdict = { POOR: 'poor', DECENT: 'decent', GOOD: 'good', RECORD: 'record' } as const;
export type GalleryVerdict = (typeof GalleryVerdict)[keyof typeof GalleryVerdict];

/** What the club's man says at the end of a round, by how it went. */
const GALLERY_LINES: Record<GalleryVerdict, readonly string[]> = {
  [GalleryVerdict.POOR]: [
    '”Nå, tavlorna överlevde i alla fall.”',
    '”Dä ä fler som missat än som träffat här, ska du veta.”',
  ],
  [GalleryVerdict.DECENT]: ['”Dä va inte så tokit. Inte alls så tokit.”'],
  [GalleryVerdict.GOOD]: [
    '”Hörru, du borde gå me i föreningen!”',
    '”Sånt ser man inte varje lördag här ute vid Stockarydsvägen.”',
  ],
  [GalleryVerdict.RECORD]: [
    '”Nytt rekord! Dä ska upp på tavlan i paviljongen.”',
    '”Så bra har ingen skjutit sen paviljongen kom från Gettersryd.”',
    '”Ja får väl skriva in dej i boken då.”',
  ],
};
/** said when the round is void: you walked off the range, or got into a car */
export const VOID_LINE = '”Hallå! Man går inte från skjutvallen mitt i serien!”';
/**
 * added to the end of a round that another gun than the pickadoll as it comes scored in, a bench build of it too: such
 * a round sets no best, as each gun's score isn't comparable with the pickadoll's until it has a challenge of its own
 * (#2303)
 */
const OFF_RECORD_LINE = 'Only a round with the pickadoll as it comes counts for the best.';
/** added to the end of a round when the browser won't keep the best */
const NOT_KEPT_LINE = "This browser won't keep your best past this visit.";

/**
 * How many boards the range has: the standing ones, then the moving ones, numbered in the order the Rapier world makes
 * their props (rapier-lab.ts)
 */
export const BOARD_COUNT = TARGET_DISTANCES_M.length + MOVING_TARGETS.length;

/**
 * What the ring a shot met scores, from where it met the board: `dxM` across and `dyM` up from the rings' middle, in the
 * board's own frame, on a board `boardM` square that the rings are scaled to (m). The rings are squares, so it is the
 * larger of the two that counts.
 */
export function ringPoints(dxM: number, dyM: number, boardM: number): number {
  const offM = Math.max(Math.abs(dxM), Math.abs(dyM));
  let points = OFF_RINGS_POINTS;
  for (let n = 0; n < RING_SHARES.length; n++) if (offM <= (RING_SHARES[n] * boardM) / 2) points = RING_POINTS[n];
  return points;
}

/** How many times a hit counts for the distance it was fired from (m): RANGE_STEPS_M. */
export function rangeMultiplier(distanceM: number): number {
  let times = 1;
  for (const stepM of RANGE_STEPS_M) if (distanceM >= stepM) times++;
  return times;
}

/** One board lit for a while: from `fromS` to `toS` after Eld! (s). */
export interface Lighting {
  board: number;
  fromS: number;
  toS: number;
}

/**
 * The order the boards light up in, from `seed`: LIGHTINGS of them spread evenly over the round, each a little early or
 * late, every board at least once, the movers included, and never one that is still lit.
 */
export function gallerySequence(seed: number): Lighting[] {
  const rnd = makeRnd(seed),
    deck = Array.from({ length: BOARD_COUNT }, (_b, k) => k);
  while (deck.length < LIGHTINGS) deck.push(Math.floor(rnd() * BOARD_COUNT));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const endS = ROUND_S - LAST_OUT_S,
    spacingS = (endS - FIRST_LIT_S - LIT_MAX_S - JITTER_S) / (LIGHTINGS - 1),
    out: Lighting[] = [],
    litUntilByBoard: number[] = new Array(BOARD_COUNT).fill(-Infinity);
  for (let i = 0; i < LIGHTINGS; i++) {
    let fromS = Math.max(FIRST_LIT_S, FIRST_LIT_S + i * spacingS + (rnd() * 2 - 1) * JITTER_S);
    const litS = LIT_MIN_S + rnd() * (LIT_MAX_S - LIT_MIN_S);
    // a board still lit from before trades places with a later one in the deck that isn't
    const free = deck.findIndex((k, j) => j >= i && litUntilByBoard[k] <= fromS);
    if (free > i) [deck[i], deck[free]] = [deck[free], deck[i]];
    const board = deck[i];
    fromS = Math.max(fromS, litUntilByBoard[board]); // none was free: it lights again once it is out
    const toS = Math.min(endS, fromS + litS);
    litUntilByBoard[board] = toS;
    out.push({ board, fromS, toS });
  }
  return out;
}

/** Where a round is. */
export const GalleryPhase = { COUNT: 'count', SHOOTING: 'shooting', OVER: 'over' } as const;
export type GalleryPhase = (typeof GalleryPhase)[keyof typeof GalleryPhase];

/** A round, as plain data. */
export interface GalleryRound {
  phase: GalleryPhase;
  /** s since the count began; it runs on through the round */
  clockS: number;
  score: number;
  lightings: readonly Lighting[];
  hitByLighting: boolean[];
  /**
   * whether a gun other than the pickadoll as it comes scored in this round, a bench build of it too: then it sets no
   * best (finishRound)
   */
  hasOtherGunScored: boolean;
}

const COUNT_S = (COUNT_WORDS.length - 1) * COUNT_STEP_S; // from Tre to Eld!

/** A new round, at the start of its count. */
export function newRound(lightings: readonly Lighting[]): GalleryRound {
  return {
    phase: GalleryPhase.COUNT,
    clockS: 0,
    score: 0,
    lightings,
    hitByLighting: lightings.map(() => false),
    hasOtherGunScored: false,
  };
}

/** s since Eld!, negative during the count */
const shotS = (r: GalleryRound) => r.clockS - COUNT_S;

/** Moves the round on by `dt` (s); true on the step its time runs out. */
export function stepRound(r: GalleryRound, dt: number): boolean {
  if (r.phase === GalleryPhase.OVER) return false;
  r.clockS += dt;
  if (r.phase === GalleryPhase.COUNT && shotS(r) >= 0) r.phase = GalleryPhase.SHOOTING;
  if (r.phase === GalleryPhase.SHOOTING && shotS(r) >= ROUND_S) {
    r.phase = GalleryPhase.OVER;
    return true;
  }
  return false;
}

/** The word of the count to show now, an index in COUNT_WORDS: Eld! stays the last word through the round. */
export function countBeat(r: GalleryRound): number {
  return Math.min(COUNT_WORDS.length - 1, Math.floor(r.clockS / COUNT_STEP_S));
}

/** The time left to shoot (s): all of it during the count. */
export function timeLeftS(r: GalleryRound): number {
  return r.phase === GalleryPhase.OVER ? 0 : Math.min(ROUND_S, Math.max(0, ROUND_S - shotS(r)));
}

// the lighting of `board` that is lit now and not hit yet, -1 for none
function litLighting(r: GalleryRound, board: number): number {
  if (r.phase !== GalleryPhase.SHOOTING) return -1;
  const t = shotS(r);
  for (let i = 0; i < r.lightings.length; i++) {
    const l = r.lightings[i];
    if (l.board === board && !r.hitByLighting[i] && l.fromS <= t && t < l.toS) return i;
  }
  return -1;
}

/** Whether it is `board`'s turn to be lit now, and it isn't hit yet: the page shows it lit only while it stands. */
export function isLit(r: GalleryRound, board: number): boolean {
  return litLighting(r, board) >= 0;
}

/** the stock pickadoll's row (gunAt): a bench build of it fires from a row of its own (fitWeapon) */
const STOCK_PICKADOLL = WEAPONS.findIndex(w => w.id === WeaponId.PICKADOLL);

/**
 * Whether a shot fired from the row at `weaponIndex` (gunAt) can set a best: only the pickadoll as it comes. A bench
 * build of it, fitted from other parts, scores with other numbers, so it counts as another gun.
 */
export function countsForBest(weaponIndex: number): boolean {
  return weaponIndex === STOCK_PICKADOLL;
}

/**
 * A shot met standing `board` while the round's time runs: it scores `ringPoints` (ringPoints) times the range
 * multiplier for `distanceM`, the distance it was fired from (m), and twice that if the board is lit, which puts it out.
 * `isForBest` when the gun that fired it can set a best (countsForBest): another gun scores as well, but keeps the round
 * from setting one. What it scored, 0 outside the shooting. Whether the board was standing is the caller's to know.
 */
export function hitBoard(
  r: GalleryRound,
  board: number,
  ringPoints: number,
  distanceM: number,
  isForBest: boolean,
): number {
  if (r.phase !== GalleryPhase.SHOOTING) return 0;
  if (!isForBest) r.hasOtherGunScored = true;
  let points = ringPoints * rangeMultiplier(distanceM);
  const i = litLighting(r, board);
  if (i >= 0) {
    r.hitByLighting[i] = true;
    points *= LIT_TIMES;
  }
  r.score += points;
  return points;
}

/** How a round of `score` went. */
export function verdictOf(score: number, isRecord: boolean): GalleryVerdict {
  if (isRecord && score > 0) return GalleryVerdict.RECORD;
  return score < POOR_BELOW ? GalleryVerdict.POOR : score < GOOD_FROM ? GalleryVerdict.DECENT : GalleryVerdict.GOOD;
}

/** What a finished round leaves: the end toast's text, and whether it was a new best. */
export interface GalleryResult {
  text: string;
  isRecord: boolean;
}

/**
 * Ends a round that ran its time: offers its score to the records, and says how it went, with the best score and a line
 * picked from `rnd`. A round another gun than the pickadoll scored in isn't offered: it shows the best as it stands, and
 * says why it didn't count.
 */
export function finishRound(r: GalleryRound, records: Pick<RecordsStore, 'offer' | 'best'>, rnd: Rnd): GalleryResult {
  const pick = (verdict: GalleryVerdict) => {
    const lines = GALLERY_LINES[verdict];
    return lines[Math.floor(rnd() * lines.length)];
  };
  if (r.hasOtherGunScored) {
    const best = records.best(PROGRAM_1_RECORD),
      score = best === null ? `${r.score} p` : `${r.score} p · best ${best}`;
    return { text: `${score}\n${pick(verdictOf(r.score, false))}\n${OFF_RECORD_LINE}`, isRecord: false };
  }
  const outcome = records.offer(PROGRAM_1_RECORD, r.score, RecordOrder.HIGHER),
    verdict = verdictOf(r.score, outcome.isRecord),
    line = pick(verdict);
  const isRecord = verdict === GalleryVerdict.RECORD;
  return {
    text: `${r.score} p · best ${outcome.best}\n${line}${outcome.kept ? '' : '\n' + NOT_KEPT_LINE}`,
    isRecord,
  };
}

/** Whether (x, z) is off the range's grounds, where a borrowed weapon goes back: further than GROUNDS_LEAVE_M outside its clearing. */
export function offGrounds(x: number, z: number): boolean {
  return outsideClearingM(x, z) > GROUNDS_LEAVE_M;
}

/** Whether (x, z) is off the range: further than RANGE_LEAVE_M from the painted firing line. */
export function offRange(x: number, z: number): boolean {
  const { acrossM, downM } = rangeLocal(x, z),
    past = Math.max(0, Math.abs(acrossM) - FIRING_LINE_HALF_M);
  return Math.hypot(past, downM) > RANGE_LEAVE_M;
}
