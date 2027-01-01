import { describe, expect, it } from 'vitest';
import type { MacroStorage } from '#game/macros';
import { RecordOrder, RecordsStore } from '#game/records-store';
import { STEP_S } from '#game/sim/fixed-step';
import { GUN_BUILDS, GunBarrel, type GunBuild } from '#game/sim/gun-builds';
import {
  BOARD_COUNT,
  COUNT_WORDS,
  couldBeBest,
  countBeat,
  countsForBest,
  finishRound,
  GALLERY_SPOT,
  GalleryPhase,
  GalleryProgramId,
  type GalleryRound,
  GalleryVerdict,
  GUN_GROUP_BY_WEAPON,
  GunGroup,
  galleryBest,
  galleryRecordId,
  gallerySequence,
  hitBoard,
  isLit,
  newRound,
  offGrounds,
  offRange,
  PROGRAM_1_RECORD,
  PROGRAMS,
  programFor,
  rangeMultiplier,
  ringPoints,
  stepRound,
  timeLeftS,
  verdictOf,
} from '#game/sim/shooting-gallery';
import { MOVING_TARGETS, PAVILION, rangeAt, rangeLocal, TARGET_DISTANCES_M } from '#game/sim/shooting-range';
import { fitWeapon, WEAPONS, WeaponId } from '#game/sim/shots';
import { TABLE_WEAPONS } from '#game/sim/weapon-table';

const PISTOLSERIEN = PROGRAMS[GalleryProgramId.PISTOLSERIEN];
const COUNT_S = COUNT_WORDS.length - 1; // a word a second, from Tre to Eld!
const IS_FOR_BEST = true, // a shot from the pickadoll as it comes (countsForBest)
  OTHER_GUN = false; // from any other, a bench build of the pickadoll too

/** Steps the round in fixed steps until `clockS` (s since the count began) is reached; true if its time ran out on the way. */
function runTo(r: GalleryRound, clockS: number) {
  let ended = false;
  while (r.phase !== GalleryPhase.OVER && r.clockS < clockS - 1e-9)
    ended = stepRound(r, Math.min(STEP_S, clockS - r.clockS)) || ended;
  return ended;
}

function memory(): MacroStorage {
  const data = new Map<string, string>();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) };
}

describe('the gallery sequence', () => {
  it('is the same for the same seed, so a best score can be learned', () => {
    expect(gallerySequence(PISTOLSERIEN)).toEqual(gallerySequence(PISTOLSERIEN));
    expect(gallerySequence(PISTOLSERIEN)).not.toEqual(
      gallerySequence({ ...PISTOLSERIEN, seed: PISTOLSERIEN.seed + 1 }),
    );
  });

  it.each([PISTOLSERIEN.seed, 1, 2, 3, 77, 1234])(
    'lights every board, movers included, within the round, never one already lit (seed %i)',
    seed => {
      const seq = gallerySequence({ ...PISTOLSERIEN, seed });
      expect(BOARD_COUNT).toBe(TARGET_DISTANCES_M.length + MOVING_TARGETS.length);
      expect(seq).toHaveLength(14);
      expect(new Set(seq.map(l => l.board)).size).toBe(BOARD_COUNT);
      for (const l of seq) {
        expect(l.fromS).toBeGreaterThanOrEqual(1);
        expect(l.toS).toBeLessThanOrEqual(PISTOLSERIEN.roundS - 1);
        expect(l.toS - l.fromS).toBeGreaterThan(0);
        expect(l.toS - l.fromS).toBeLessThanOrEqual(4);
      }
      for (const [i, a] of seq.entries())
        for (const b of seq.slice(i + 1)) if (a.board === b.board) expect(b.fromS).toBeGreaterThanOrEqual(a.toS);
    },
  );

  it('in program 1, each board stays lit 1.5 to 4 s, and now and then two are lit at once', () => {
    const seq = gallerySequence(PISTOLSERIEN);
    for (const l of seq) expect(l.toS - l.fromS).toBeGreaterThanOrEqual(1.5);
    const overlapping = seq.filter((a, i) => seq.some((b, j) => i !== j && a.fromS < b.toS && b.fromS < a.toS));
    expect(overlapping.length).toBeGreaterThan(0);
  });
});

describe('points', () => {
  it('scores the ring a shot meets on a 1 m board: the red 10, the inner black 5, the white 3, the outer black 2, else 1', () => {
    // the rings' half-sides on a 1 m board: 0.065 m (red), 0.16, 0.26 and 0.37 (outer black)
    expect(ringPoints(0, 0, 1)).toBe(10);
    expect(ringPoints(0.06, -0.06, 1)).toBe(10);
    expect(ringPoints(0.065, 0, 1)).toBe(10); // on the red's edge
    expect(ringPoints(0.07, 0, 1)).toBe(5);
    expect(ringPoints(0, -0.15, 1)).toBe(5);
    expect(ringPoints(0.2, 0.1, 1)).toBe(3);
    expect(ringPoints(-0.3, 0.3, 1)).toBe(2);
    expect(ringPoints(0.45, 0, 1)).toBe(1); // on the board, outside the rings
    expect(ringPoints(0, -1.2, 1)).toBe(1); // the post
  });

  it('counts the rings as squares: the farther of across and up decides', () => {
    expect(ringPoints(0.06, 0.06, 1)).toBe(10); // a corner of the red, 8.5 cm from the middle
    expect(ringPoints(0.06, 0.2, 1)).toBe(3);
  });

  it('scales the rings with their board', () => {
    expect(ringPoints(0.1, 0, 2)).toBe(10); // the red is 0.26 m on a 2 m board
    expect(ringPoints(0.1, 0, 0.84)).toBe(5); // and 0.11 m on the moose's
    expect(ringPoints(0.05, 0, 0.84)).toBe(10);
  });

  it('multiplies by the range: ×1 under 30 m, ×2 to 55, ×3 to 80, ×4 to 105, ×5 to 125, ×6 to 145, ×7 beyond', () => {
    expect([0, 20, 29.9].map(rangeMultiplier)).toEqual([1, 1, 1]);
    expect([30, 45, 54.9].map(rangeMultiplier)).toEqual([2, 2, 2]);
    expect([55, 70, 79.9].map(rangeMultiplier)).toEqual([3, 3, 3]);
    expect([80, 95, 104.9].map(rangeMultiplier)).toEqual([4, 4, 4]);
    expect([105, 115, 124.9].map(rangeMultiplier)).toEqual([5, 5, 5]);
    expect([125, 135, 144.9].map(rangeMultiplier)).toEqual([6, 6, 6]);
    expect([145, 150, 200].map(rangeMultiplier)).toEqual([7, 7, 7]);
    // from the firing line, each standing board's own
    expect(TARGET_DISTANCES_M.map(rangeMultiplier)).toEqual([1, 3, 4, 5, 6, 7, 2]);
  });
});

describe('a round', () => {
  it('counts Tre, Två, Ett, Eld!, a second each, with all the time left until Eld!', () => {
    const r = newRound(WeaponId.PICKADOLL);
    const beats: number[] = [];
    for (let s = 0; s <= COUNT_S; s++) {
      runTo(r, s + 0.5);
      beats.push(countBeat(r));
      if (s < COUNT_S) expect(timeLeftS(r)).toBe(PISTOLSERIEN.roundS);
    }
    expect(beats.map(b => COUNT_WORDS[b])).toEqual(['Tre…', 'Två…', 'Ett…', 'Eld!']);
    expect(r.phase).toBe(GalleryPhase.SHOOTING);
  });

  it('scores a hit on any board while the time runs: the ring times the range', () => {
    const r = newRound(WeaponId.PICKADOLL),
      [first] = r.lightings;
    runTo(r, COUNT_S + first.fromS - 0.1);
    const dark = first.board;
    expect(isLit(r, dark)).toBe(false);
    expect(hitBoard(r, dark, 10, 150, IS_FOR_BEST)).toBe(70); // the red at 150 m
    expect(hitBoard(r, dark, 3, 45, IS_FOR_BEST)).toBe(6); // the white at 45 m
    expect(hitBoard(r, dark, 1, 20, IS_FOR_BEST)).toBe(1); // the edge at 20 m
    expect(r.score).toBe(77);
  });

  it('doubles a hit on a lit board, only in its window, and puts it out', () => {
    const r = newRound(WeaponId.PICKADOLL),
      [first] = r.lightings;
    runTo(r, COUNT_S + first.fromS + 0.1);
    expect(isLit(r, first.board)).toBe(true);
    expect(hitBoard(r, first.board, 5, 70, IS_FOR_BEST)).toBe(30); // the inner black, ×3 for 70 m, ×2 lit
    expect(isLit(r, first.board)).toBe(false);
    expect(hitBoard(r, first.board, 5, 70, IS_FOR_BEST)).toBe(15); // out once hit: the plain points
    expect(r.score).toBe(45);
  });

  it('scores nothing during the count or once the time has run out, and lights no board in the count', () => {
    const r = newRound(WeaponId.PICKADOLL);
    runTo(r, 1);
    for (let k = 0; k < BOARD_COUNT; k++) expect(isLit(r, k)).toBe(false);
    expect(hitBoard(r, 0, 10, 100, IS_FOR_BEST)).toBe(0);
    runTo(r, COUNT_S + PISTOLSERIEN.roundS + 0.1);
    expect(hitBoard(r, 0, 10, 100, IS_FOR_BEST)).toBe(0);
    expect(r.score).toBe(0);
  });

  it('a lit board goes out by itself at the end of its window', () => {
    const r = newRound(WeaponId.PICKADOLL),
      [first] = r.lightings;
    runTo(r, COUNT_S + first.toS + 0.05);
    expect(isLit(r, first.board)).toBe(false);
  });

  it('ends once, when the 45 s run out', () => {
    const r = newRound(WeaponId.PICKADOLL);
    expect(runTo(r, COUNT_S + PISTOLSERIEN.roundS - 0.5)).toBe(false);
    expect(timeLeftS(r)).toBeCloseTo(0.5);
    expect(runTo(r, COUNT_S + PISTOLSERIEN.roundS + 0.1)).toBe(true);
    expect(r.phase).toBe(GalleryPhase.OVER);
    expect(timeLeftS(r)).toBe(0);
    expect(stepRound(r, STEP_S)).toBe(false);
  });
});

describe('the range area', () => {
  it('takes in the firing line, its spot and the pavilion, and not a walk down the range or away', () => {
    expect(offRange(GALLERY_SPOT.x, GALLERY_SPOT.z)).toBe(false);
    expect(offRange(PAVILION.x, PAVILION.z)).toBe(false);
    const spot = rangeLocal(GALLERY_SPOT.x, GALLERY_SPOT.z),
      towardsBoards = rangeAt(spot.acrossM, spot.downM + 30),
      awayBehind = rangeAt(spot.acrossM, spot.downM - 30);
    expect(offRange(towardsBoards.x, towardsBoards.z)).toBe(true); // out down the lanes, towards the boards
    expect(offRange(awayBehind.x, awayBehind.z)).toBe(true); // off behind the firing line, away from the range
  });

  it('lets a borrowed weapon go anywhere on the grounds, up the strip and round the cottage, but not off into the woods', () => {
    for (const [acrossM, downM] of [
      [0, 0], // the firing line
      [0, 150], // up the strip
      [0, 270], // at the pit
      [-32, -14], // the cottage
      [20, -15], // the parking
      [-50, 40], // a few metres into the woods past the right-hand bank
    ]) {
      const at = rangeAt(acrossM, downM);
      expect(offGrounds(at.x, at.z)).toBe(false);
    }
    for (const [acrossM, downM] of [
      [0, -60], // back up the track
      [80, 50], // off to the left through the woods
      [-30, 200], // beside the strip, deep in the woods
    ]) {
      const at = rangeAt(acrossM, downM);
      expect(offGrounds(at.x, at.z)).toBe(true);
    }
  });
});

describe('the end of a round', () => {
  it('says how it went by its score: poor under 120, good from 300, a record above all', () => {
    expect(verdictOf(PISTOLSERIEN, WeaponId.PICKADOLL, 119, false)).toBe(GalleryVerdict.POOR);
    expect(verdictOf(PISTOLSERIEN, WeaponId.PICKADOLL, 120, false)).toBe(GalleryVerdict.DECENT);
    expect(verdictOf(PISTOLSERIEN, WeaponId.PICKADOLL, 299, false)).toBe(GalleryVerdict.DECENT);
    expect(verdictOf(PISTOLSERIEN, WeaponId.PICKADOLL, 300, false)).toBe(GalleryVerdict.GOOD);
    expect(verdictOf(PISTOLSERIEN, WeaponId.PICKADOLL, 5, true)).toBe(GalleryVerdict.RECORD);
    expect(verdictOf(PISTOLSERIEN, WeaponId.PICKADOLL, 0, true)).toBe(GalleryVerdict.POOR); // a first round of nothing is no record to cheer
  });

  it('offers the score as program 1’s record, higher is better, and shows the best', () => {
    expect(PROGRAM_1_RECORD).toBe('range.program-1-v3'); // not the ids that held the old rules' or the old boards' scores
    const records = new RecordsStore(() => memory()),
      round = (score: number) => ({ ...newRound(WeaponId.PICKADOLL), score });
    const first = finishRound(round(12), records, () => 0);
    expect(first.isRecord).toBe(true);
    expect(first.text).toMatch(/^12 p · best 12\n”Nytt rekord!/);
    expect(records.best(PROGRAM_1_RECORD)).toBe(12);
    const worse = finishRound(round(3), records, () => 0);
    expect(worse.isRecord).toBe(false);
    expect(worse.text).toMatch(/^3 p · best 12\n”Nå, tavlorna/);
    expect(records.best(PROGRAM_1_RECORD)).toBe(12);
  });

  it('counts only the pickadoll as it comes for a best, not a bench build of it or another gun', () => {
    const stock = GUN_BUILDS[WeaponId.PICKADOLL] as GunBuild,
      pickadoll = WEAPONS.findIndex(w => w.id === WeaponId.PICKADOLL),
      built = fitWeapon(WeaponId.PICKADOLL, { ...stock, barrel: GunBarrel.LONG });
    expect(built).not.toBeNull();
    expect(countsForBest(WeaponId.PICKADOLL, pickadoll)).toBe(true);
    expect(countsForBest(WeaponId.PICKADOLL, fitWeapon(WeaponId.PICKADOLL, { ...stock }) as number)).toBe(true); // refitted as it was
    expect(countsForBest(WeaponId.PICKADOLL, built as number)).toBe(false);
    expect(
      countsForBest(
        WeaponId.PICKADOLL,
        WEAPONS.findIndex(w => w.id === WeaponId.MINIGUN),
      ),
    ).toBe(false);
    // a round the build scored in sets no best
    const records = new RecordsStore(() => memory()),
      r = newRound(WeaponId.PICKADOLL);
    runTo(r, COUNT_S + 0.1);
    expect(hitBoard(r, 0, 10, 100, countsForBest(WeaponId.PICKADOLL, built as number))).toBeGreaterThan(0);
    runTo(r, COUNT_S + PISTOLSERIEN.roundS + 0.1);
    expect(finishRound(r, records, () => 0).isRecord).toBe(false);
    expect(records.best(PROGRAM_1_RECORD)).toBeNull();
  });

  it('offers a round only the pickadoll scored in', () => {
    const records = new RecordsStore(() => memory()),
      r = newRound(WeaponId.PICKADOLL);
    runTo(r, COUNT_S + 0.1);
    hitBoard(r, 0, 10, 100, IS_FOR_BEST);
    runTo(r, COUNT_S + PISTOLSERIEN.roundS + 0.1);
    expect(r.hasOtherGunScored).toBe(false);
    expect(finishRound(r, records, () => 0).isRecord).toBe(true);
    expect(records.best(PROGRAM_1_RECORD)).toBe(r.score);
  });

  it('keeps the best as it was after a round another gun scored in, and says why', () => {
    const records = new RecordsStore(() => memory());
    records.offer(PROGRAM_1_RECORD, 12, RecordOrder.HIGHER); // a best set with the pickadoll
    const r = newRound(WeaponId.PICKADOLL);
    runTo(r, COUNT_S + 0.1);
    hitBoard(r, 0, 10, 100, IS_FOR_BEST);
    expect(hitBoard(r, 0, 10, 100, OTHER_GUN)).toBeGreaterThan(0); // it still scores
    runTo(r, COUNT_S + PISTOLSERIEN.roundS + 0.1);
    expect(r.hasOtherGunScored).toBe(true);
    const result = finishRound(r, records, () => 0);
    expect(result.isRecord).toBe(false);
    expect(records.best(PROGRAM_1_RECORD)).toBe(12);
    expect(result.text).toMatch(new RegExp(`^${r.score} p · best 12\\n`));
    expect(result.text).toMatch(/\nNo best this time: only the Pickadoll as it comes from the table sets one\.$/);
  });

  it('shows no best after another gun’s round when there is none yet, and keeps none', () => {
    const records = new RecordsStore(() => memory()),
      r = { ...newRound(WeaponId.PICKADOLL), score: 40, hasOtherGunScored: true };
    expect(finishRound(r, records, () => 0).text).toMatch(/^40 p\n/);
    expect(records.best(PROGRAM_1_RECORD)).toBeNull();
  });

  it('says so when the browser won’t keep the best', () => {
    const blocked = new RecordsStore(() => {
      throw new Error('site data is blocked');
    });
    const r = { ...newRound(WeaponId.PICKADOLL), score: 20 };
    expect(finishRound(r, blocked, () => 0.99).text).toMatch(/\nThis browser won't keep your best past this visit\.$/);
  });
});

/** program 1's order for seed 545 before the guns had rounds of their own (#2303): board, lit from and to (s after Eld!) */
const PROGRAM_1_ORDER: readonly (readonly [number, number, number])[] = [
  [5, 1.67552138119936, 3.2616214849986136],
  [1, 4.626277540308925, 6.641179811988527],
  [0, 6.941949546824281, 10.220374662450586],
  [2, 9.901939794593133, 12.461654821233466],
  [6, 13.257107269620667, 14.998173779827686],
  [9, 16.188149650681478, 18.78427646912885],
  [8, 17.973400283948735, 20.54840306029118],
  [4, 21.852610447286416, 24.67020125939117],
  [3, 23.758063765701195, 27.0565130192482],
  [8, 27.06605668939077, 29.91253748224475],
  [6, 31.121245467490876, 34.19290515947192],
  [7, 32.58064552236062, 34.51193961608403],
  [6, 36.2679801120781, 39.24725933579119],
  [8, 39.18857935741544, 41.58834185644519],
];

describe('each gun’s round (#2303)', () => {
  const LANGHALLET = PROGRAMS[GalleryProgramId.LANGHALLET],
    KORTHALLET = PROGRAMS[GalleryProgramId.KORTHALLET];
  /** a round of `program`, shot with the first gun of its group, moved on to just after Eld! */
  const shooting = (program: typeof PISTOLSERIEN) => {
    const weapon = TABLE_WEAPONS.find(w => GUN_GROUP_BY_WEAPON[w] === program.group) ?? WeaponId.PICKADOLL,
      r = newRound(weapon);
    runTo(r, COUNT_S + 0.1);
    return r;
  };

  it('plays Pistolserien exactly as program 1 was: the same order of the same boards', () => {
    const seq = gallerySequence(PISTOLSERIEN);
    expect(seq.map(l => [l.board, l.fromS, l.toS])).toEqual(PROGRAM_1_ORDER);
    expect(PISTOLSERIEN).toMatchObject({ seed: 545, roundS: 45, lightings: 14, litTimes: 2, flatTimes: null });
    expect(PISTOLSERIEN.boards).toEqual(Array.from({ length: BOARD_COUNT }, (_b, k) => k));
  });

  it('gives each gun on the table the round of its group, and the pickadoll’s to any other', () => {
    expect(TABLE_WEAPONS.map(w => [w, GUN_GROUP_BY_WEAPON[w]])).toEqual([
      [WeaponId.ARTPUFFRA, GunGroup.HANDGUN],
      [WeaponId.PICKADOLL, GunGroup.HANDGUN],
      [WeaponId.KPISTEN, GunGroup.HANDGUN],
      [WeaponId.REPAN, GunGroup.LONG_GUN],
      [WeaponId.HAGELBOSSA, GunGroup.CLOSE_UP],
      [WeaponId.GULDARTPUFFRA, GunGroup.HANDGUN],
      [WeaponId.LUFTGEVAR, GunGroup.LONG_GUN],
      [WeaponId.ALGSTUDSARE, GunGroup.LONG_GUN],
      [WeaponId.MINIGUN, GunGroup.CLOSE_UP],
    ]);
    expect(programFor(WeaponId.ALGSTUDSARE)).toBe(LANGHALLET);
    expect(programFor(WeaponId.HAGELBOSSA)).toBe(KORTHALLET);
    expect(programFor(WeaponId.KPISTEN)).toBe(PISTOLSERIEN);
    expect(programFor(WeaponId.TYSTA_TORA)).toBe(PISTOLSERIEN); // not on the table
    for (const p of Object.values(PROGRAMS))
      expect(newRound(TABLE_WEAPONS.find(w => programFor(w) === p)!).program).toBe(p);
  });

  it('puts the far boards and the moose in Långhållet, and the near boards and the sliders in Korthållet', () => {
    const distanceOf = (k: number) =>
      k < TARGET_DISTANCES_M.length ? TARGET_DISTANCES_M[k] : MOVING_TARGETS[k - TARGET_DISTANCES_M.length].distanceM;
    expect(LANGHALLET.boards.map(distanceOf).sort((a, b) => a - b)).toEqual([92, 95, 115, 135, 150]);
    expect(KORTHALLET.boards.map(distanceOf).sort((a, b) => a - b)).toEqual([20, 27, 45, 52]);
  });

  it.each(Object.values(PROGRAMS))('deals only $name’s boards, each at least once, within its round', program => {
    const seq = gallerySequence(program);
    expect(seq).toHaveLength(program.lightings);
    expect(new Set(seq.map(l => l.board))).toEqual(new Set(program.boards));
    for (const l of seq) {
      expect(l.fromS).toBeGreaterThanOrEqual(1);
      expect(l.toS).toBeLessThanOrEqual(program.roundS - 1);
      expect(l.toS - l.fromS).toBeLessThanOrEqual(program.litMaxS);
    }
    for (const [i, a] of seq.entries())
      for (const b of seq.slice(i + 1)) if (a.board === b.board) expect(b.fromS).toBeGreaterThanOrEqual(a.toS);
  });

  it('runs Korthållet 30 s, with short lightings', () => {
    const r = newRound(WeaponId.MINIGUN);
    expect(timeLeftS(r)).toBe(30);
    for (const l of r.lightings) expect(l.toS - l.fromS).toBeLessThanOrEqual(2);
    expect(runTo(r, COUNT_S + 29.9)).toBe(false);
    expect(runTo(r, COUNT_S + 30.1)).toBe(true);
  });

  it('scores nothing on a board outside the round', () => {
    const r = shooting(LANGHALLET);
    expect(hitBoard(r, 0, 10, 20, IS_FOR_BEST)).toBe(0); // the 20 m board
    expect(hitBoard(r, 6, 10, 45, OTHER_GUN)).toBe(0); // the 45 m one, and another gun's miss there keeps the best
    expect(r.hasOtherGunScored).toBe(false);
    expect(hitBoard(r, 5, 10, 150, IS_FOR_BEST)).toBe(70); // the 150 m board counts
    const near = shooting(KORTHALLET);
    expect(hitBoard(near, 5, 10, 150, IS_FOR_BEST)).toBe(0);
    expect(near.score).toBe(0);
  });

  it('scores every hit in Korthållet ×4, however far it was fired from, and a lit one ×3 on top', () => {
    const r = shooting(KORTHALLET),
      dark = KORTHALLET.boards.find(k => !isLit(r, k))!;
    expect(hitBoard(r, dark, 10, 20, IS_FOR_BEST)).toBe(40);
    expect(hitBoard(r, dark, 10, 52, IS_FOR_BEST)).toBe(40);
    const [first] = r.lightings;
    runTo(r, COUNT_S + first.fromS + 0.05);
    expect(isLit(r, first.board)).toBe(true);
    expect(hitBoard(r, first.board, 5, 45, IS_FOR_BEST)).toBe(60);
  });

  it('triples a lit board’s hit in Långhållet', () => {
    const r = newRound(WeaponId.ALGSTUDSARE),
      [first] = r.lightings;
    runTo(r, COUNT_S + first.fromS + 0.05);
    expect(isLit(r, first.board)).toBe(true);
    expect(hitBoard(r, first.board, 2, 95, IS_FOR_BEST)).toBe(24); // the outer black, ×4 for 95 m, ×3 lit
  });

  it('keeps one best for each gun, the pickadoll’s where it always was', () => {
    expect(galleryRecordId(WeaponId.PICKADOLL)).toBe('range.program-1-v3');
    expect(galleryRecordId(WeaponId.ALGSTUDSARE)).toBe('range.algstudsare-v1');
    expect(galleryRecordId(WeaponId.MINIGUN)).toBe('range.minigun-v1');
    expect(new Set(TABLE_WEAPONS.map(galleryRecordId)).size).toBe(TABLE_WEAPONS.length);
    const records = new RecordsStore(() => memory());
    records.offer(PROGRAM_1_RECORD, 250, RecordOrder.HIGHER); // a best from before the guns had rounds
    const r = { ...newRound(WeaponId.REPAN), score: 90 };
    expect(finishRound(r, records, () => 0).isRecord).toBe(true);
    expect(records.best('range.repan-v1')).toBe(90);
    expect(records.best(PROGRAM_1_RECORD)).toBe(250);
    expect(galleryBest(records, WeaponId.PICKADOLL)).toBe(250);
    expect(galleryBest(records, WeaponId.ALGSTUDSARE)).toBeNull();
  });

  it('counts only the round’s own gun as it comes for its best', () => {
    const stock = GUN_BUILDS[WeaponId.ALGSTUDSARE] as GunBuild,
      algstudsare = WEAPONS.findIndex(w => w.id === WeaponId.ALGSTUDSARE),
      built = fitWeapon(WeaponId.ALGSTUDSARE, { ...stock, barrel: GunBarrel.SHORT });
    expect(countsForBest(WeaponId.ALGSTUDSARE, algstudsare)).toBe(true);
    expect(countsForBest(WeaponId.PICKADOLL, algstudsare)).toBe(false); // in a round begun with the pickadoll
    if (built !== null && built !== algstudsare) expect(countsForBest(WeaponId.ALGSTUDSARE, built)).toBe(false);
    const records = new RecordsStore(() => memory()),
      r = shooting(LANGHALLET);
    hitBoard(
      r,
      5,
      10,
      150,
      countsForBest(
        r.weapon,
        WEAPONS.findIndex(w => w.id === WeaponId.MINIGUN),
      ),
    );
    runTo(r, COUNT_S + LANGHALLET.roundS + 0.1);
    const result = finishRound(r, records, () => 0);
    expect(result.isRecord).toBe(false);
    expect(result.text).toMatch(/\nNo best this time: only the Repan as it comes from the table sets one\.$/);
    expect(records.best(galleryRecordId(r.weapon))).toBeNull();
  });

  it('says how a round went by its own program’s scores, and a gun’s own where it has them', () => {
    const { ALGSTUDSARE, HAGELBOSSA, LUFTGEVAR, MINIGUN, PICKADOLL, REPAN } = WeaponId;
    for (const gun of [REPAN, LUFTGEVAR, ALGSTUDSARE]) {
      expect(verdictOf(LANGHALLET, gun, 149, false)).toBe(GalleryVerdict.POOR);
      expect(verdictOf(LANGHALLET, gun, 150, false)).toBe(GalleryVerdict.DECENT);
      expect(verdictOf(LANGHALLET, gun, 450, false)).toBe(GalleryVerdict.GOOD);
    }
    expect(verdictOf(KORTHALLET, HAGELBOSSA, 79, false)).toBe(GalleryVerdict.POOR);
    expect(verdictOf(KORTHALLET, HAGELBOSSA, 180, false)).toBe(GalleryVerdict.GOOD);
    expect(verdictOf(KORTHALLET, MINIGUN, 119, false)).toBe(GalleryVerdict.POOR);
    expect(verdictOf(KORTHALLET, MINIGUN, 180, false)).toBe(GalleryVerdict.DECENT); // good for the hagelbössa
    expect(verdictOf(KORTHALLET, MINIGUN, 320, false)).toBe(GalleryVerdict.GOOD);
    expect(verdictOf(PISTOLSERIEN, PICKADOLL, 300, false)).toBe(GalleryVerdict.GOOD); // unchanged
  });

  it('takes no saved best that no round could score as the best', () => {
    expect(couldBeBest(PISTOLSERIEN, 480)).toBe(true);
    expect(couldBeBest(PISTOLSERIEN, -5)).toBe(false);
    expect(couldBeBest(PISTOLSERIEN, 12.5)).toBe(false);
    expect(couldBeBest(PISTOLSERIEN, 1e9)).toBe(false);
    const records = new RecordsStore(() => memory());
    records.offer('range.minigun-v1', 1e9, RecordOrder.HIGHER); // edited into the save
    expect(galleryBest(records, WeaponId.MINIGUN)).toBeNull();
    expect(finishRound({ ...newRound(WeaponId.MINIGUN), score: 40 }, records, () => 0).isRecord).toBe(true);
    expect(records.best('range.minigun-v1')).toBe(40);
  });
});
