// The shooting range's timed rounds (#545): a shooting-gallery round. A count of three, then
// free fire against the clock: a shot on a standing board of the round's scores by the ring it meets times how far it was
// fired from, and knocks the board down until it stands again. Meanwhile its boards light up one or two at a time, each
// for a few seconds, in a fixed order, so the best score can be learned; a hit on a lit one scores more, and puts it out.
// A board that lies down in its turn stays dark until it stands, and the turn isn't passed on (../shooting-gallery.ts,
// #2223). Each gun on the weapon table has a round that suits it, a row of PROGRAMS, and a best of its own (#2303). Pure:
// no three.js, no DOM. The page wiring is ../shooting-gallery.ts, the lit boards are drawn by ../render/shooting-range.ts.

import { RecordOrder, type RecordsStore } from '#game/records-store';
import { makeRnd, type Rnd } from '#world/random';
import {
  FIRING_LINE_HALF_M,
  MOVERS,
  MOVING_TARGETS,
  outsideClearingM,
  RANGE_HEADING,
  RING_SHARES,
  rangeAt,
  rangeLocal,
  TARGET_DISTANCES_M,
} from './shooting-range';
import { WEAPONS, WeaponId } from './shots';
import { TABLE_WEAPONS, type TableWeapon } from './weapon-table';

/** the count before the round, one word a second; the last one starts it */
export const COUNT_WORDS = ['Tre…', 'Två…', 'Ett…', 'Eld!'] as const;
/** how long each word of the count stands (s) */
const COUNT_STEP_S = 1;
/** the last seconds, when the time left turns gold (s) */
export const HURRY_S = 10;

/** the first board lights this long after Eld! (s), and the last one is out this long before time runs out */
const FIRST_LIT_S = 1,
  LAST_OUT_S = 1;
/**
 * how far a board's lighting may come early or late of its even place in the round (s). With the spacing about 3 s and a
 * board lit 2.75 s on average, two are now and then lit at once
 */
const JITTER_S = 0.8;
/**
 * where the pickadoll's best score is kept (RecordsStore), from when Pistolserien was the range's only round, program 1,
 * and only the pickadoll set a best: kept, so those bests stand. Not `range.program-1`, its first id: that one held
 * scores from when only a lit board scored, 1 to 3 points a hit, which a round now passes in a few shots, so its best
 * would crown the first round under these rules. Nor `range.program-1-v2`, from when the boards stood 10 to 100 m out, on
 * the old site, and scored ×1 to ×5: a best from there can't be set against one shot at these boards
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

/** The kinds of gun on the range's table, each with a round that suits it (PROGRAMS). */
export const GunGroup = { HANDGUN: 'handgun', LONG_GUN: 'long-gun', CLOSE_UP: 'close-up' } as const;
export type GunGroup = (typeof GunGroup)[keyof typeof GunGroup];

/** which group each gun on the table is in: the minigun counts with the hagelbössa as a close-up gun */
export const GUN_GROUP_BY_WEAPON: Readonly<Record<TableWeapon, GunGroup>> = {
  [WeaponId.ARTPUFFRA]: GunGroup.HANDGUN,
  [WeaponId.PICKADOLL]: GunGroup.HANDGUN,
  [WeaponId.KPISTEN]: GunGroup.HANDGUN,
  [WeaponId.GULDARTPUFFRA]: GunGroup.HANDGUN,
  [WeaponId.REPAN]: GunGroup.LONG_GUN,
  [WeaponId.LUFTGEVAR]: GunGroup.LONG_GUN,
  [WeaponId.ALGSTUDSARE]: GunGroup.LONG_GUN,
  [WeaponId.MINIGUN]: GunGroup.CLOSE_UP,
  [WeaponId.HAGELBOSSA]: GunGroup.CLOSE_UP,
};

/** The range's rounds, one for each group of guns. */
export const GalleryProgramId = {
  PISTOLSERIEN: 'pistolserien',
  LANGHALLET: 'langhallet',
  KORTHALLET: 'korthallet',
} as const;
export type GalleryProgramId = (typeof GalleryProgramId)[keyof typeof GalleryProgramId];

/** Where a round's line turns from poor to decent, and from decent to good (points). */
export interface VerdictLines {
  readonly poorBelow: number;
  readonly goodFrom: number;
}

/** A round at the range, as a row of data: which boards count, for how long, and how the lit ones come and go. */
export interface GalleryProgram {
  readonly id: GalleryProgramId;
  /** its name on the plate and the E prompt */
  readonly name: string;
  /** the guns it is shot with */
  readonly group: GunGroup;
  /** the seed of its order: the same every round, so a best score can be learned */
  readonly seed: number;
  /** the boards that count, by their number (BOARD_COUNT): a hit on any other scores nothing */
  readonly boards: readonly number[];
  /** how long the round runs from Eld! (s) */
  readonly roundS: number;
  /** how many times a board lights up in a round: every one of its boards at least once, some again */
  readonly lightings: number;
  /** how long a board stays lit, at the shortest and the longest (s) */
  readonly litMinS: number;
  readonly litMaxS: number;
  /** a hit on a lit board scores this many times as much */
  readonly litTimes: number;
  /** what every hit counts times, whatever the distance; null when it counts for how far it was fired from (rangeMultiplier) */
  readonly flatTimes: number | null;
  /** under this score a round's line is a poor one; from goodFrom, a good one */
  readonly poorBelow: number;
  readonly goodFrom: number;
  /** a gun's own poor and good lines, in place of the program's, for a gun that scores far faster or slower than the rest */
  readonly linesByWeapon?: Readonly<Partial<Record<TableWeapon, VerdictLines>>>;
  /** what the club's man says after Eld!, when only some of the boards count; null when they all do */
  readonly rulesLine: string | null;
}

/**
 * the boards, by their number: the standing ones as TARGET_DISTANCES_M (20, 70, 95, 115, 135, 150 and 45 m), then the
 * movers as MOVERS (the moose at 92 m, the sliders at 27 and 52 m)
 */
const ALL_BOARDS = Array.from({ length: TARGET_DISTANCES_M.length + MOVING_TARGETS.length }, (_b, k) => k);
const MOOSE_BOARD = TARGET_DISTANCES_M.length + MOVING_TARGETS.indexOf(MOVERS.RUNNING_MOOSE),
  NEAR_SLIDER_BOARD = TARGET_DISTANCES_M.length + MOVING_TARGETS.indexOf(MOVERS.NEAR_SLIDER),
  FAR_SLIDER_BOARD = TARGET_DISTANCES_M.length + MOVING_TARGETS.indexOf(MOVERS.FAR_SLIDER);
/** the standing boards at least this far out, for the long guns (m): the 95 to 150 m ones */
const LONG_FROM_M = 90;
/** and at most this far, for the close-up guns (m): the 20 and 45 m ones */
const CLOSE_TO_M = 50;
const standingBoards = (keep: (distanceM: number) => boolean) =>
  TARGET_DISTANCES_M.flatMap((distanceM, k) => (keep(distanceM) ? [k] : []));

/**
 * The rounds. Pistolserien is the range's first program, as it was before the guns had rounds of their own, so its
 * order and its bests stand. The other two's numbers are first guesses from the systems designer's estimates, not yet
 * played: a decent shooter should land between poor and good, as in Pistolserien, where one hits a board about every
 * 2.5 s, 18 in a round, at about 3 for the ring times 4 for the range, some 200 a round. Långhållet has fewer, harder
 * hits at ×4 to ×7 with the long guns' scopes; Korthållet more, easier ones, each ×4 as the 45 m board's range is in
 * Pistolserien, and the minigun's far more than the hagelbössa's
 */
export const PROGRAMS: Readonly<Record<GalleryProgramId, GalleryProgram>> = {
  [GalleryProgramId.PISTOLSERIEN]: {
    id: GalleryProgramId.PISTOLSERIEN,
    name: 'Pistolserien',
    group: GunGroup.HANDGUN,
    seed: 545,
    boards: ALL_BOARDS,
    roundS: 45,
    lightings: 14,
    litMinS: 1.5,
    litMaxS: 4,
    litTimes: 2,
    flatTimes: null,
    poorBelow: 120,
    goodFrom: 300,
    rulesLine: null,
  },
  [GalleryProgramId.LANGHALLET]: {
    id: GalleryProgramId.LANGHALLET,
    name: 'Långhållet',
    group: GunGroup.LONG_GUN,
    seed: 1500,
    boards: [...standingBoards(d => d >= LONG_FROM_M), MOOSE_BOARD],
    roundS: 45,
    lightings: 8,
    litMinS: 1.5,
    litMaxS: 4,
    litTimes: 3,
    flatTimes: null,
    poorBelow: 150,
    goodFrom: 450,
    rulesLine: '”Nu ä dä bara dom bortom nittio meter som räknas. Å älgen!”',
  },
  [GalleryProgramId.KORTHALLET]: {
    id: GalleryProgramId.KORTHALLET,
    name: 'Korthållet',
    group: GunGroup.CLOSE_UP,
    seed: 2045,
    boards: [...standingBoards(d => d <= CLOSE_TO_M), NEAR_SLIDER_BOARD, FAR_SLIDER_BOARD],
    roundS: 30,
    lightings: 16,
    litMinS: 1,
    litMaxS: 2,
    litTimes: 3,
    flatTimes: 4,
    poorBelow: 80, // the hagelbössa's
    goodFrom: 180,
    linesByWeapon: { [WeaponId.MINIGUN]: { poorBelow: 120, goodFrom: 320 } },
    rulesLine: '”Nu gäller bara dom nära tavlorna å dom som åker. Hur långt ifrån bryr sej ingen om.”',
  },
};

/** each group's round: E at the firing line asks every frame, so a lookup, not a search of PROGRAMS */
const PROGRAM_BY_GROUP: Readonly<Record<GunGroup, GalleryProgram>> = {
  [GunGroup.HANDGUN]: PROGRAMS[GalleryProgramId.PISTOLSERIEN],
  [GunGroup.LONG_GUN]: PROGRAMS[GalleryProgramId.LANGHALLET],
  [GunGroup.CLOSE_UP]: PROGRAMS[GalleryProgramId.KORTHALLET],
};

/** The round shot with `weapon`: its group's. Pistolserien for a weapon that isn't on the table. */
export function programFor(weapon: string): GalleryProgram {
  return PROGRAM_BY_GROUP[isTableWeapon(weapon) ? GUN_GROUP_BY_WEAPON[weapon] : GunGroup.HANDGUN];
}

/** Whether `weapon` is one of the guns on the range's table. */
export function isTableWeapon(weapon: string | null): weapon is TableWeapon {
  return weapon !== null && (TABLE_WEAPONS as readonly string[]).includes(weapon);
}

/**
 * where the best score of a round shot with `weapon` is kept (RecordsStore): one best for each gun, as a gun's score
 * isn't comparable with another's. The pickadoll's is the id its best had before the other guns had rounds, so it stands
 */
export function galleryRecordId(weapon: WeaponId): string {
  return weapon === WeaponId.PICKADOLL ? PROGRAM_1_RECORD : `range.${weapon}-v1`;
}

/**
 * a saved best past this many points a second of the round can't be a round's: edited into the save, or broken. A round
 * scores a few hundred; even every pellet of every shot on the red at 150 m, lit, is far under it
 */
const BEST_MAX_POINTS_PER_S = 2000;

/** Whether `best` could be a round's score in `program`: a whole number of points, none below 0 and none past the most. */
export function couldBeBest(program: GalleryProgram, best: number): boolean {
  return Number.isInteger(best) && best >= 0 && best <= program.roundS * BEST_MAX_POINTS_PER_S;
}

/** The best score kept for rounds shot with `weapon`, or null: none yet, or one no round could score (couldBeBest). */
export function galleryBest(records: Pick<RecordsStore, 'best'>, weapon: WeaponId): number | null {
  const best = records.best(galleryRecordId(weapon));
  return best !== null && couldBeBest(programFor(weapon), best) ? best : null;
}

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
 * added to the end of a round that another gun than the one it began with scored in, or a bench build of that one: such a
 * round sets no best, as each gun's best is for that gun as it comes from the table
 */
const offRecordLine = (gun: string) => `No best this time: only the ${gun} as it comes from the table sets one.`;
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
 * The order `program`'s boards light up in, from its seed: its lightings spread evenly over the round, each a little
 * early or late, every one of its boards at least once, and never one that is still lit. A board outside it never lights.
 */
export function gallerySequence(program: GalleryProgram): Lighting[] {
  const { boards, lightings, litMinS, litMaxS } = program,
    rnd = makeRnd(program.seed),
    deck = [...boards];
  while (deck.length < lightings) deck.push(boards[Math.floor(rnd() * boards.length)]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const endS = program.roundS - LAST_OUT_S,
    spacingS = (endS - FIRST_LIT_S - litMaxS - JITTER_S) / (lightings - 1),
    out: Lighting[] = [],
    litUntilByBoard: number[] = new Array(BOARD_COUNT).fill(-Infinity);
  for (let i = 0; i < lightings; i++) {
    let fromS = Math.max(FIRST_LIT_S, FIRST_LIT_S + i * spacingS + (rnd() * 2 - 1) * JITTER_S);
    const litS = litMinS + rnd() * (litMaxS - litMinS);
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
  /** the round being shot, from the gun it began with */
  program: GalleryProgram;
  /** the gun it began with, whose best it is shot for */
  weapon: TableWeapon;
  lightings: readonly Lighting[];
  hitByLighting: boolean[];
  /**
   * whether a gun other than `weapon` as it comes from the table scored in this round, a bench build of it too: then it
   * sets no best (finishRound)
   */
  hasOtherGunScored: boolean;
}

const COUNT_S = (COUNT_WORDS.length - 1) * COUNT_STEP_S; // from Tre to Eld!

/** A new round shot with `weapon`, at the start of its count: the round that suits it (programFor). */
export function newRound(weapon: TableWeapon): GalleryRound {
  const program = programFor(weapon),
    lightings = gallerySequence(program);
  return {
    phase: GalleryPhase.COUNT,
    clockS: 0,
    score: 0,
    program,
    weapon,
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
  if (r.phase === GalleryPhase.SHOOTING && shotS(r) >= r.program.roundS) {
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
  const { roundS } = r.program;
  return r.phase === GalleryPhase.OVER ? 0 : Math.min(roundS, Math.max(0, roundS - shotS(r)));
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

/**
 * Whether a shot fired from the row at `weaponIndex` (gunAt) can set the best of a round begun with `weapon`: only that
 * gun as it comes, its stock row in WEAPONS. A bench build of it, fitted from other parts, fires from a row of its own
 * (fitWeapon) and scores with other numbers, so it counts as another gun.
 */
export function countsForBest(weapon: WeaponId, weaponIndex: number): boolean {
  return WEAPONS[weaponIndex]?.id === weapon;
}

/** Whether `board` counts in the round: one of its program's boards. */
export function countsIn(r: GalleryRound, board: number): boolean {
  return r.program.boards.includes(board);
}

/**
 * A shot met standing `board` while the round's time runs: it scores `ringPoints` (ringPoints) times the range
 * multiplier for `distanceM`, the distance it was fired from (m), or the program's flatTimes, and its litTimes
 * that if the board is lit, which puts it out. A board outside the program scores nothing. `isForBest` when the gun
 * that fired it can set a best (countsForBest): another gun scores as well, but keeps the round from setting one. What
 * it scored, 0 outside the shooting. Whether the board was standing is the caller's to know.
 */
export function hitBoard(
  r: GalleryRound,
  board: number,
  ringPoints: number,
  distanceM: number,
  isForBest: boolean,
): number {
  if (r.phase !== GalleryPhase.SHOOTING || !countsIn(r, board)) return 0;
  if (!isForBest) r.hasOtherGunScored = true;
  let points = ringPoints * (r.program.flatTimes ?? rangeMultiplier(distanceM));
  const i = litLighting(r, board);
  if (i >= 0) {
    r.hitByLighting[i] = true;
    points *= r.program.litTimes;
  }
  r.score += points;
  return points;
}

/** How a round of `program` shot with `weapon` that scored `score` went: by the gun's own lines, if it has them. */
export function verdictOf(
  program: GalleryProgram,
  weapon: TableWeapon,
  score: number,
  isRecord: boolean,
): GalleryVerdict {
  if (isRecord && score > 0) return GalleryVerdict.RECORD;
  const { poorBelow, goodFrom } = program.linesByWeapon?.[weapon] ?? program;
  return score < poorBelow ? GalleryVerdict.POOR : score < goodFrom ? GalleryVerdict.DECENT : GalleryVerdict.GOOD;
}

/** What a finished round leaves: the end toast's text, and whether it was a new best. */
export interface GalleryResult {
  text: string;
  isRecord: boolean;
}

/**
 * Ends a round that ran its time: offers its score to the records as the best of the gun it began with, and says how it
 * went, with that best and a line picked from `rnd`. A round another gun scored in, or a bench build of it, isn't
 * offered: it shows the best as it stands, and says why it didn't count.
 */
export function finishRound(r: GalleryRound, records: Pick<RecordsStore, 'offer' | 'best'>, rnd: Rnd): GalleryResult {
  const pick = (verdict: GalleryVerdict) => {
    const lines = GALLERY_LINES[verdict];
    return lines[Math.floor(rnd() * lines.length)];
  };
  if (r.hasOtherGunScored) {
    const best = galleryBest(records, r.weapon),
      score = best === null ? `${r.score} p` : `${r.score} p · best ${best}`,
      gun = WEAPONS.find(w => w.id === r.weapon)?.name ?? r.weapon;
    return {
      text: `${score}\n${pick(verdictOf(r.program, r.weapon, r.score, false))}\n${offRecordLine(gun)}`,
      isRecord: false,
    };
  }
  const outcome = records.offer(galleryRecordId(r.weapon), r.score, RecordOrder.HIGHER, best =>
      couldBeBest(r.program, best),
    ),
    verdict = verdictOf(r.program, r.weapon, r.score, outcome.isRecord),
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
