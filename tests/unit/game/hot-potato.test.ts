import { describe, expect, it } from 'vitest';
import { HotPotato, POTATO_KR, POTATO_PRIZE_KR } from '#game/hot-potato';

// With every roll at 0 the first holder is you, the fuse is its shortest (6 s) and the village passes to the first name in line.
function round(roll = 0, kr = 1000) {
  const wallet = { kr };
  const toasts: string[] = [];
  const held = { n: 0 };
  const celebrated: number[] = [];
  const p = new HotPotato({
    random: () => roll,
    toast: m => toasts.push(m),
    holdsIt: () => held.n++,
    wallet,
    celebrate: k => celebrated.push(k),
  });
  return { p, wallet, toasts, held, celebrated };
}

describe('het potatis', () => {
  it('takes the entry fee and hands you the potato first', () => {
    const { p, wallet, held } = round();
    expect(p.start()).toBe(true);
    expect(wallet.kr).toBe(1000 - POTATO_KR);
    expect(p.holding).toBe(true);
    expect(held.n).toBe(1);
  });

  it('will not start without the money, or a second round over the first', () => {
    const broke = round(0, 5);
    expect(broke.p.start()).toBe(false);
    expect(broke.p.playing).toBe(false);
    expect(broke.toasts.length).toBe(1);

    const { p, wallet } = round();
    p.start();
    expect(p.start()).toBe(false);
    expect(wallet.kr).toBe(1000 - POTATO_KR);
  });

  it('passes to a player still in, and only from you', () => {
    const { p } = round();
    p.start();
    p.pass(0); // to yourself
    expect(p.holder).toBe(0);
    p.aliveByPlayer[3] = false;
    p.pass(3); // out already
    expect(p.holder).toBe(0);
    p.pass(2);
    expect(p.holder).toBe(2);
    p.pass(1); // not yours to pass now
    expect(p.holder).toBe(2);
  });

  it('a village player passes it on when their hold runs out', () => {
    const { p, held } = round();
    p.start();
    p.pass(2);
    p.update(1.5); // the shortest hold
    expect(p.holder).toBe(0); // first in line is you, so it comes back
    expect(held.n).toBe(2);
  });

  it('whoever holds it when the fuse runs out is out, and you lose the round', () => {
    const { p, wallet, toasts, celebrated } = round();
    p.start();
    p.update(6);
    expect(p.aliveByPlayer[0]).toBe(false);
    expect(p.playing).toBe(false);
    expect(wallet.kr).toBe(1000 - POTATO_KR);
    expect(celebrated).toEqual([]);
    expect(toasts.at(-1)).toContain('ute');
  });

  it('a bomb going off in someone else goes on with a new fuse', () => {
    const { p, held } = round();
    p.start();
    p.holder = 3;
    p.hold = 99; // so the set-up holder keeps it until the fuse
    p.fuse = 0.5;
    p.update(1);
    expect(p.aliveByPlayer[3]).toBe(false);
    expect(p.playing).toBe(true);
    expect(p.holder).toBe(0);
    expect(p.fuse).toBeGreaterThan(0);
    expect(held.n).toBe(2);
  });

  it('the last one left wins the prize', () => {
    const { p, wallet, celebrated, toasts } = round();
    p.start();
    p.aliveByPlayer = [true, false, true, false, false];
    p.holder = 2;
    p.hold = 99;
    p.fuse = 0.01;
    p.update(1);
    expect(p.playing).toBe(false);
    expect(wallet.kr).toBe(1000 - POTATO_KR + POTATO_PRIZE_KR);
    expect(celebrated).toEqual([POTATO_PRIZE_KR]);
    expect(toasts.at(-1)).toContain('Vinst');
  });
});
