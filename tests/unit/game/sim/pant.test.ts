import { describe, expect, it } from 'vitest';
import { newWallet } from '#game/economy';
import { TOMBURK } from '#game/sim/cans';
import { countOf, give, Items, newInventory } from '#game/sim/inventory';
import {
  donate,
  FEED_S,
  FeedResult,
  feedOne,
  isFeeding,
  newPantRun,
  owedKr,
  PANT_KR,
  payOut,
  SPIT_ODDS,
  startFeeding,
  stepFeeding,
} from '#game/sim/pant';

const items = new Items();
items.register(TOMBURK);
const withCans = (n: number) => {
  const inv = newInventory();
  give(items, inv, TOMBURK.id, n);
  return inv;
};
// a roll that always reads the can, and one that always spits it back
const reads = () => SPIT_ODDS + 0.01,
  spits = () => 0;

describe('the pantmaskin', () => {
  it('pays a krona a can into the wallet when the receipt is printed', () => {
    expect(PANT_KR).toBe(1);
    const inv = withCans(12),
      run = newPantRun(),
      wallet = newWallet(),
      before = wallet.kr;
    expect(startFeeding(run, inv)).toBe(true);
    while (feedOne(run, inv, reads));
    expect(owedKr(run)).toBe(12);
    expect(countOf(inv, TOMBURK.id)).toBe(0);
    expect(payOut(run, wallet)).toBe(12);
    expect(wallet.kr).toBe(before + 12);
    expect(payOut(run, wallet)).toBe(0); // printed once
  });

  it('spits a can back now and then by its roll, and that can stays in your bag', () => {
    const inv = withCans(3),
      run = newPantRun();
    startFeeding(run, inv);
    expect(feedOne(run, inv, spits)).toBe(FeedResult.SPAT);
    expect(feedOne(run, inv, reads)).toBe(FeedResult.FED);
    expect(feedOne(run, inv, reads)).toBe(FeedResult.FED);
    expect(feedOne(run, inv, reads)).toBe(null);
    expect([run.fed, run.spat, countOf(inv, TOMBURK.id)]).toEqual([2, 1, 1]);
  });

  it('spits back about one can in twelve', () => {
    expect(SPIT_ODDS).toBeCloseTo(1 / 12);
  });

  it('takes a can every FEED_S, and says when the last is in', () => {
    const inv = withCans(3),
      run = newPantRun(),
      heard: FeedResult[] = [];
    startFeeding(run, inv);
    expect(stepFeeding(run, inv, FEED_S * 0.9, reads, r => heard.push(r))).toBe(false);
    expect(heard).toEqual([]);
    expect(stepFeeding(run, inv, FEED_S * 0.2, reads, r => heard.push(r))).toBe(false);
    expect(heard).toEqual([FeedResult.FED]);
    expect(stepFeeding(run, inv, FEED_S * 2, reads, r => heard.push(r))).toBe(true);
    expect(heard).toHaveLength(3);
    expect(isFeeding(run)).toBe(false);
  });

  it('gives the sum to the club instead, with nothing for you', () => {
    const inv = withCans(5),
      run = newPantRun(),
      wallet = newWallet(),
      before = wallet.kr;
    startFeeding(run, inv);
    while (feedOne(run, inv, reads));
    expect(donate(run)).toBe(5);
    expect(wallet.kr).toBe(before);
    expect(owedKr(run)).toBe(0);
  });

  it('takes nothing with an empty bag, and pays nothing while it still feeds', () => {
    const run = newPantRun();
    expect(startFeeding(run, newInventory())).toBe(false);
    const inv = withCans(2);
    startFeeding(run, inv);
    feedOne(run, inv, reads);
    expect(startFeeding(run, inv)).toBe(false);
    expect(payOut(run, newWallet())).toBe(0);
    expect(donate(run)).toBe(0);
  });
});
