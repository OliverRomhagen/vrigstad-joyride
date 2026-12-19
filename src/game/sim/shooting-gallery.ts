// The shooting range's first timed program (#545, with ?lab=pickadoll): a shooting-gallery round. A count of three, then
// 45 s in which the boards light up one or two at a time, each for a few seconds, in a fixed order, so the best score can
// be learned; a shot on a lit board scores by how far it stands, and puts it out. Pure: no three.js, no DOM. The page
// wiring is ../shooting-gallery.ts, the lit boards are drawn by ../render/shooting-range.ts.
import { makeRnd, type Rnd } from '#world/random';
import { RecordOrder, type RecordsStore } from '../records-store';
import { FIRING_LINE_HALF_M, MOVING_TARGETS, RANGE_X, RANGE_Z, TARGET_DISTANCES_M } from './shooting-range';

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
/** where the best score of program 1 is kept (RecordsStore) */
export const PROGRAM_1_RECORD = 'range.program-1';

/** a standing board this far away or nearer scores the near points, and the mid points up to MID_MAX_M (m) */
const NEAR_MAX_M = 25,
  MID_MAX_M = 50;
/** what a hit on a lit board scores: near (10–25 m), mid (35–50 m), far (75–100 m), and any moving target */
const NEAR_POINTS = 1,
  MID_POINTS = 2,
  FAR_POINTS = 3,
  MOVER_POINTS = 3;

/**
 * The round is void if you go further than this from the painted firing line (m): the pavilion, 7 m past its west end,
 * is inside, the nearest board, 10 m out, too
 */
const RANGE_LEAVE_M = 12;
/** where E starts a round and `go range` takes you: on foot, at the firing line's west end beside the pavilion (m) */
export const GALLERY_SPOT = { x: RANGE_X - FIRING_LINE_HALF_M - 1, z: RANGE_Z - 1 };
/** how close to GALLERY_SPOT the E prompt offers a round (m) */
export const GALLERY_REACH_M = 2.5;

/** under this share of the most a round can score, the line is a poor one; from GOOD_FROM_SHARE, a good one */
const POOR_BELOW_SHARE = 0.35,
  GOOD_FROM_SHARE = 0.65;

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
/** added to the end of a round when the browser won't keep the best */
const NOT_KEPT_LINE = "This browser won't keep your best past this visit.";

/** A board of the range: how far it stands, and whether it moves. */
export interface GalleryBoard {
  distanceM: number;
  moves: boolean;
}

/** The boards, standing then moving, in the order the Rapier world makes their props (rapier-lab.ts). */
export function galleryBoards(): GalleryBoard[] {
  return [
    ...TARGET_DISTANCES_M.map(distanceM => ({ distanceM, moves: false })),
    ...MOVING_TARGETS.map(m => ({ distanceM: m.distanceM, moves: true })),
  ];
}

/** What a hit on a lit board scores. */
export function pointsFor(b: GalleryBoard): number {
  if (b.moves) return MOVER_POINTS;
  return b.distanceM <= NEAR_MAX_M ? NEAR_POINTS : b.distanceM <= MID_MAX_M ? MID_POINTS : FAR_POINTS;
}

/** One board lit for a while: from `fromS` to `toS` after Eld! (s), worth `points`. */
export interface Lighting {
  board: number;
  fromS: number;
  toS: number;
  points: number;
}

/**
 * The order the boards light up in, from `seed`: LIGHTINGS of them spread evenly over the round, each a little early or
 * late, every board at least once, the movers included, and never one that is still lit.
 */
export function gallerySequence(seed: number): Lighting[] {
  const rnd = makeRnd(seed),
    boards = galleryBoards(),
    deck = boards.map((_b, k) => k);
  while (deck.length < LIGHTINGS) deck.push(Math.floor(rnd() * boards.length));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const endS = ROUND_S - LAST_OUT_S,
    spacingS = (endS - FIRST_LIT_S - LIT_MAX_S - JITTER_S) / (LIGHTINGS - 1),
    out: Lighting[] = [],
    litUntilByBoard = boards.map(() => -Infinity);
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
    out.push({ board, fromS, toS, points: pointsFor(boards[board]) });
  }
  return out;
}

/** The most a round of `lightings` can score: every board hit while it's lit. */
export function maxScore(lightings: readonly Lighting[]): number {
  return lightings.reduce((sum, l) => sum + l.points, 0);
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
}

const COUNT_S = (COUNT_WORDS.length - 1) * COUNT_STEP_S; // from Tre to Eld!

/** A new round, at the start of its count. */
export function newRound(lightings: readonly Lighting[]): GalleryRound {
  return { phase: GalleryPhase.COUNT, clockS: 0, score: 0, lightings, hitByLighting: lightings.map(() => false) };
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

/** Whether `board` is lit now. */
export function isLit(r: GalleryRound, board: number): boolean {
  return litLighting(r, board) >= 0;
}

/** A shot met `board`: a lit one scores and goes out. What it scored, 0 for a board that wasn't lit. */
export function hitBoard(r: GalleryRound, board: number): number {
  const i = litLighting(r, board);
  if (i < 0) return 0;
  r.hitByLighting[i] = true;
  r.score += r.lightings[i].points;
  return r.lightings[i].points;
}

/** How a round of `score` went, out of the `max` it could have scored. */
export function verdictOf(score: number, max: number, isRecord: boolean): GalleryVerdict {
  if (isRecord && score > 0) return GalleryVerdict.RECORD;
  const share = max > 0 ? score / max : 0;
  return share < POOR_BELOW_SHARE
    ? GalleryVerdict.POOR
    : share < GOOD_FROM_SHARE
      ? GalleryVerdict.DECENT
      : GalleryVerdict.GOOD;
}

/** What a finished round leaves: the end toast's text, and whether it was a new best. */
export interface GalleryResult {
  text: string;
  isRecord: boolean;
}

/**
 * Ends a round that ran its time: offers its score to the records, and says how it went, with the best score and a line
 * picked from `rnd`.
 */
export function finishRound(r: GalleryRound, records: Pick<RecordsStore, 'offer'>, rnd: Rnd): GalleryResult {
  const outcome = records.offer(PROGRAM_1_RECORD, r.score, RecordOrder.HIGHER),
    verdict = verdictOf(r.score, maxScore(r.lightings), outcome.isRecord),
    lines = GALLERY_LINES[verdict],
    line = lines[Math.floor(rnd() * lines.length)];
  const isRecord = verdict === GalleryVerdict.RECORD;
  return {
    text: `${r.score} p · best ${outcome.best}\n${line}${outcome.kept ? '' : '\n' + NOT_KEPT_LINE}`,
    isRecord,
  };
}

/** Whether (x, z) is off the range: further than RANGE_LEAVE_M from the painted firing line. */
export function offRange(x: number, z: number): boolean {
  const dx = Math.max(0, Math.abs(x - RANGE_X) - FIRING_LINE_HALF_M);
  return Math.hypot(dx, z - RANGE_Z) > RANGE_LEAVE_M;
}
