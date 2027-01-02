import { describe, expect, it } from 'vitest';
import {
  nextSlotStake,
  SLOT_DOUBLE_CAP,
  SLOT_PLAN,
  SLOT_SPINS,
  SLOT_STAKES_KR,
  slotTimes,
  type Wallet,
} from '#game/economy';
import {
  BANDIT_PAYS,
  type Bandit,
  BanditRefusal,
  BanditSymbol,
  betweenSpins,
  CARD,
  DoubleGuess,
  type DoubleResult,
  guessDouble,
  lineTimes,
  MAX_HELD,
  newBandit,
  REEL_STRIP,
  REELS,
  type SpinResult,
  spinBandit,
  startDouble,
  symbolOn,
  takeWin,
  toggleHold,
} from '#game/sim/bandit';
import { makeRnd } from '#world/random';

const SPINS = 200_000;
const STAKE = SLOT_STAKES_KR[0];
const line = (b: Bandit) => [0, 1, 2].map(i => symbolOn(b, i));

/** Plays `n` spins at the lowest stake from a fixed seed, taking every win; `hold` picks reels to hold after a loss. */
function play(n: number, seed: number, hold?: (b: Bandit, rnd: () => number) => void) {
  const b = newBandit(),
    credit: Wallet = { kr: 0 },
    rnd = makeRnd(seed),
    holdRnd = makeRnd(seed + 1);
  let staked = 0,
    won = 0,
    hits = 0,
    shownWrong = 0,
    keptWrong = 0;
  const counts = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    credit.kr += STAKE;
    if (hold && b.canHold) hold(b, holdRnd);
    const heldBefore = b.held.slice(),
      symbolsBefore = line(b);
    const r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
    staked += STAKE;
    counts.set(r.times, (counts.get(r.times) ?? 0) + 1);
    // what the reels show is the drawn result: a win its three, a loss no winning line
    if (lineTimes(line(b)) !== r.times) shownWrong++;
    // a kept reel shows what it showed; a reel that wasn't held is never kept
    for (let k = 0; k < REELS; k++)
      if ((r.kept[k] && symbolOn(b, k) !== symbolsBefore[k]) || (!heldBefore[k] && r.kept[k])) keptWrong++;
    if (r.times) {
      hits++;
      won += r.winKr;
      takeWin(b, credit);
    }
  }
  return { back: won / staked, hitRate: hits / n, counts, shownWrong, keptWrong };
}

function expectPlanOdds(result: ReturnType<typeof play>) {
  expect(result.shownWrong).toBe(0);
  expect(result.keptWrong).toBe(0);
  expect(result.back).toBeGreaterThan(0.83);
  expect(result.back).toBeLessThan(0.91);
  expect(result.hitRate).toBeGreaterThan(0.249);
  expect(result.hitRate).toBeLessThan(0.259);
  for (const [times, n] of SLOT_PLAN) {
    const expected = (n / SLOT_SPINS) * SPINS;
    expect(Math.abs((result.counts.get(times) ?? 0) - expected)).toBeLessThan(5 * Math.sqrt(expected) + 5);
  }
}

describe('Janne Vegas vinstplan (economy.ts)', () => {
  it('pays 87.0 % back and wins on 25.4 % of spins', () => {
    const back = SLOT_PLAN.reduce((sum, [times, n]) => sum + times * n, 0) / SLOT_SPINS;
    const hits = SLOT_PLAN.reduce((sum, [, n]) => sum + n, 0) / SLOT_SPINS;
    expect(back).toBeCloseTo(0.87, 6);
    expect(hits).toBeCloseTo(0.254, 6);
  });

  it('reads the plan from a roll: the lowest rolls win its first prize, the highest lose', () => {
    expect(slotTimes(0)).toBe(1);
    expect(slotTimes(0.9999)).toBe(0);
  });

  it('steps the stake round', () => {
    expect(SLOT_STAKES_KR.map(nextSlotStake)).toEqual([10, 20, 5]);
  });
});

describe('Janne Vegas bandit (sim/bandit.ts)', () => {
  it("has one three-of-a-kind for each of the plan's multipliers, and every symbol on the strip", () => {
    expect(BANDIT_PAYS.map(p => p.times).sort((a, b) => a - b)).toEqual(
      SLOT_PLAN.map(([t]) => t).sort((a, b) => a - b),
    );
    expect(new Set(BANDIT_PAYS.map(p => p.symbol)).size).toBe(BANDIT_PAYS.length);
    expect(BANDIT_PAYS.find(p => p.symbol === BanditSymbol.SEVEN)?.times).toBe(100);
    for (const symbol of Object.values(BanditSymbol)) expect(REEL_STRIP).toContain(symbol);
    expect(lineTimes(line(newBandit()))).toBe(0);
  });

  it(`returns about 87 % and wins on about 25.4 % of ${SPINS} spins, each prize about as often as planned`, () => {
    expectPlanOdds(play(SPINS, 2999));
  });

  it('keeps the same odds however the reels are held', () => {
    expectPlanOdds(
      play(SPINS, 2999, (b, rnd) => {
        for (let i = 0; i < REELS; i++) if (rnd() < 0.5) toggleHold(b, i);
      }),
    );
  });

  it('holds reels only after a loss, at most two, for one spin; a loss keeps the held reels', () => {
    const b = newBandit(),
      credit = { kr: 10_000 },
      rnd = makeRnd(7);
    expect(toggleHold(b, 0)).toBe(BanditRefusal.NO_HOLD); // nothing spun yet
    let r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
    while (r.times > 0) {
      takeWin(b, credit);
      r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
    }
    expect(toggleHold(b, 0)).toBeNull();
    expect(toggleHold(b, 1)).toBeNull();
    expect(toggleHold(b, 2)).toBe(BanditRefusal.HOLD_LIMIT);
    expect(b.held.filter(Boolean).length).toBe(MAX_HELD);
    let losses = 0;
    for (let i = 0; i < 200 && losses < 20; i++) {
      if (!b.canHold) {
        takeWin(b, credit);
        r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
        continue;
      }
      if (!b.held[0]) toggleHold(b, 0);
      if (!b.held[1]) toggleHold(b, 1);
      const before = line(b);
      r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
      expect(b.held).toEqual([false, false, false]); // for that spin only
      if (r.times === 0) {
        losses++;
        expect(r.kept).toEqual([true, true, false]);
        expect(line(b).slice(0, 2)).toEqual(before.slice(0, 2));
      } else takeWin(b, credit);
    }
    expect(losses).toBe(20);
  });

  it('offers no hold on the spin after a win', () => {
    const b = newBandit(),
      credit = { kr: 100_000 },
      rnd = makeRnd(11);
    while ((spinBandit(b, credit, STAKE, rnd) as SpinResult).times === 0);
    expect(b.canHold).toBe(false);
    expect(toggleHold(b, 0)).toBe(BanditRefusal.WIN_WAITING);
    takeWin(b, credit);
    expect(toggleHold(b, 0)).toBe(BanditRefusal.NO_HOLD);
  });

  it('costs the stake, refuses with too little credit, and waits for a win to be taken', () => {
    const b = newBandit(),
      credit = { kr: 4 };
    expect(spinBandit(b, credit, 5, makeRnd(1))).toBe(BanditRefusal.NO_CREDIT);
    expect(credit.kr).toBe(4);
    credit.kr = 1000;
    const rnd = makeRnd(3);
    let r = spinBandit(b, credit, 20, rnd) as SpinResult;
    if (r.times === 0) expect(credit.kr).toBe(980); // the stake went
    while (r.times === 0) r = spinBandit(b, credit, 20, rnd) as SpinResult;
    const before = credit.kr;
    expect(betweenSpins(b)).toBe(false);
    expect(spinBandit(b, credit, 20, rnd)).toBe(BanditRefusal.WIN_WAITING);
    expect(takeWin(b, credit)).toBeNull();
    expect(credit.kr).toBe(before + r.winKr);
    expect(r.winKr).toBe(r.times * 20);
    expect(betweenSpins(b)).toBe(true);
  });

  it('doubles as a fair coin, never on a tie, the card higher or lower as drawn', () => {
    const rnd = makeRnd(42);
    let wins = 0;
    const N = 100_000;
    for (let i = 0; i < N; i++) {
      const b = newBandit();
      b.winKr = 10;
      b.winStake = STAKE;
      expect(startDouble(b, rnd)).toBeNull();
      const ref = b.double?.ref ?? 0;
      expect(ref).toBeGreaterThan(CARD.MIN);
      expect(ref).toBeLessThan(CARD.MAX);
      const guess = i % 3 ? DoubleGuess.HIGH : DoubleGuess.LOW;
      const r = guessDouble(b, guess, rnd) as DoubleResult;
      expect(r.ref).toBe(ref);
      expect(r.card).not.toBe(ref);
      expect(r.card).toBeGreaterThanOrEqual(CARD.MIN);
      expect(r.card).toBeLessThanOrEqual(CARD.MAX);
      expect(r.won).toBe(guess === DoubleGuess.HIGH ? r.card > ref : r.card < ref);
      expect(b.winKr).toBe(r.won ? 20 : 0);
      if (r.won) wins++;
    }
    expect(Math.abs(wins / N - 0.5)).toBeLessThan(0.01);
  });

  it('lets a won double be doubled again, and refuses one that would pass the cap, never cutting it', () => {
    const b = newBandit(),
      rnd = makeRnd(5);
    b.winStake = STAKE;
    let r: DoubleResult;
    do {
      b.winKr = 10 * STAKE;
      startDouble(b, rnd);
      r = guessDouble(b, DoubleGuess.HIGH, rnd) as DoubleResult;
    } while (!r.won);
    expect(b.winKr).toBe(20 * STAKE);
    expect(startDouble(b, rnd)).toBeNull(); // again
    expect(startDouble(b, rnd)).toBe(BanditRefusal.DOUBLING);
    b.double = null;
    b.winKr = (SLOT_DOUBLE_CAP / 2) * STAKE;
    expect(startDouble(b, rnd)).toBeNull(); // exactly the cap is allowed
    b.double = null;
    b.winKr = (SLOT_DOUBLE_CAP / 2) * STAKE + 1;
    expect(startDouble(b, rnd)).toBe(BanditRefusal.OVER_CAP);
    expect(b.winKr).toBe((SLOT_DOUBLE_CAP / 2) * STAKE + 1);
    expect(guessDouble(b, DoubleGuess.LOW, rnd)).toBe(BanditRefusal.NOT_DOUBLING);
  });
});
