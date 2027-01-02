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
  heldTimes,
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
    // a held reel is always kept and shows what it showed; a reel that wasn't held is never kept
    for (let k = 0; k < REELS; k++)
      if ((r.kept[k] && symbolOn(b, k) !== symbolsBefore[k]) || heldBefore[k] !== r.kept[k]) keptWrong++;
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
    expect(SLOT_STAKES_KR.map(nextSlotStake)).toEqual([10, 20, 50, 100, 5]);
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

  it('gives back the same however the reels are held, and never lets a hold go', () => {
    const held = play(SPINS, 2999, (b, rnd) => {
      for (let i = 0; i < REELS; i++) if (rnd() < 0.5) toggleHold(b, i);
    });
    expect(held.shownWrong).toBe(0);
    expect(held.keptWrong).toBe(0);
    expect(held.back).toBeGreaterThan(0.83);
    expect(held.back).toBeLessThan(0.91);
  });

  it("draws a held spin's win from the held symbol alone, as often as gives back the plan's return", () => {
    const planBack = SLOT_PLAN.reduce((sum, [times, n]) => sum + times * n, 0) / SLOT_SPINS;
    for (const { symbol, times } of BANDIT_PAYS) {
      const rnd = makeRnd(times);
      let won = 0;
      for (let i = 0; i < SPINS; i++) won += heldTimes(symbol, rnd());
      expect(won / SPINS).toBeCloseTo(planBack, 1);
    }
    expect(heldTimes(BanditSymbol.CHERRY, 0.99)).toBe(0);
    expect(heldTimes(BanditSymbol.SEVEN, 0)).toBe(100);
  });

  it('holds reels only after a loss, at most two showing one symbol, for one spin, and always keeps them', () => {
    const b = newBandit(),
      credit = { kr: 100_000 },
      rnd = makeRnd(7);
    expect(toggleHold(b, 0)).toBe(BanditRefusal.NO_HOLD); // nothing spun yet
    let r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
    while (r.times > 0) {
      takeWin(b, credit);
      r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
    }
    // a losing line of a lemon, a lemon and a cherry (the strip shows each somewhere)
    const lemon = REEL_STRIP.indexOf(BanditSymbol.LEMON),
      cherry = REEL_STRIP.indexOf(BanditSymbol.CHERRY);
    b.stops = [lemon, cherry, lemon];
    expect(toggleHold(b, 0)).toBeNull();
    expect(toggleHold(b, 1)).toBe(BanditRefusal.HOLD_MISMATCH); // a cherry beside a held lemon: no three could land
    expect(toggleHold(b, 2)).toBeNull();
    expect(toggleHold(b, 1)).toBe(BanditRefusal.HOLD_LIMIT);
    expect(b.held.filter(Boolean).length).toBe(MAX_HELD);
    let spins = 0;
    for (let i = 0; i < 400 && spins < 40; i++) {
      if (!b.canHold) {
        takeWin(b, credit);
        r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
        continue;
      }
      b.stops = [lemon, cherry, lemon];
      b.held = [true, false, true];
      r = spinBandit(b, credit, STAKE, rnd) as SpinResult;
      spins++;
      expect(b.held).toEqual([false, false, false]); // for that spin only
      expect(r.kept).toEqual([true, false, true]);
      expect([symbolOn(b, 0), symbolOn(b, 2)]).toEqual([BanditSymbol.LEMON, BanditSymbol.LEMON]);
      expect([0, 2]).toContain(r.times); // a held lemon wins only the lemons' three
      if (r.times) takeWin(b, credit);
    }
    expect(spins).toBe(40);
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
