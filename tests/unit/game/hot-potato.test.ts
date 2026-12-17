import { afterEach, describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { HotPotato, POTATO, POTATO_REFUSAL, registerPotatoTunables } from '#game/hot-potato';
import { Tunables } from '#game/sim/tunables';

const DEFAULTS = { ...POTATO };

// With every roll at 0 the first holder is you, the fuse is its shortest (6 s) and the village passes to the first name in line.
function round(roll = 0, kr = 1000) {
  POTATO.GATHER_S = 0; // the round starts in a hand; 'waits for the others to walk up' tests the gathering
  const wallet = { kr };
  const here = { atKiosk: true, moved: 0 };
  const toasts: string[] = [];
  const held = { n: 0 };
  const drawn = { n: 0 };
  const celebrated: number[] = [];
  const p = new HotPotato({
    random: () => roll,
    toast: m => toasts.push(m),
    holdsIt: () => held.n++,
    wallet,
    celebrate: k => celebrated.push(k),
    atKiosk: () => here.atKiosk,
    toKiosk: () => {
      here.moved++;
      return true;
    },
    draw: () => drawn.n++,
  });
  return { p, wallet, toasts, held, drawn, celebrated, here };
}

describe('het potatis', () => {
  afterEach(() => Object.assign(POTATO, DEFAULTS));

  it('takes the entry fee and hands you the potato first', () => {
    const { p, wallet } = round();
    expect(p.start()).toBe(true);
    expect(wallet.kr).toBe(1000 - POTATO.FEE_KR);
    expect(p.holding).toBe(true);
  });

  it('waits for the others to walk up before anyone holds it', () => {
    const { p, held, toasts } = round();
    POTATO.GATHER_S = 3;
    p.start();
    expect(p.holder).toBe(-1);
    p.update(2.9);
    expect(p.holder).toBe(-1);
    expect(held.n).toBe(0);
    p.update(0.2);
    expect(p.holding).toBe(true);
    expect(held.n).toBe(1);
    expect(toasts.at(-1)).toContain('Potatisen ä din');
  });

  it('lets you pick the moment it reaches you, and your pass flies when your hold runs out', () => {
    const { p, held, toasts } = round();
    p.start();
    expect(held.n).toBe(1); // the pass menu opens at once, before the fuse can run out
    p.pass(2);
    expect(p.aimedAt).toBe(2);
    expect(p.holder).toBe(0); // still yours until the hold runs out
    expect(toasts.at(-1)).toContain('Gunnar');
    p.update(POTATO.YOUR_HOLD_S);
    expect(p.holder).toBe(2);
    expect(p.aimedAt).toBe(-1);
    expect(toasts.at(-1)).toContain('till Gunnar');
  });

  it('passes at once when you pick after your hold has run out', () => {
    const { p } = round();
    p.start();
    p.update(POTATO.YOUR_HOLD_S);
    expect(p.holder).toBe(0); // nobody picked, so it stays with you
    p.pass(3);
    expect(p.holder).toBe(3);
  });

  it('puts you out of the round when you leave the kiosk', () => {
    const { p, here, toasts } = round();
    p.start();
    here.atKiosk = false;
    p.update(0.1);
    expect(p.playing).toBe(false);
    expect(p.aliveByPlayer[0]).toBe(false);
    expect(toasts.at(-1)).toContain('ute');
  });

  it('will not start without the money, or a second round over the first', () => {
    const broke = round(0, 5);
    expect(broke.p.start()).toBe(false);
    expect(broke.p.playing).toBe(false);
    expect(broke.toasts.length).toBe(1);

    const { p, wallet, toasts } = round();
    p.start();
    expect(p.start()).toBe(false);
    expect(wallet.kr).toBe(1000 - POTATO.FEE_KR);
    expect(toasts.at(-1)).toContain('redan');
  });

  it('passes to a player still in, and only from you', () => {
    const { p } = round();
    p.start();
    p.update(POTATO.YOUR_HOLD_S);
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

  it('a village player passes it on when their hold runs out, and says who to', () => {
    const { p, held, toasts } = round();
    p.start();
    p.pass(2);
    p.update(POTATO.YOUR_HOLD_S);
    p.update(POTATO.VILLAGE_HOLD_MIN_S); // the shortest hold
    expect(p.holder).toBe(0); // first in line is you, so it comes back
    expect(p.hold).toBe(POTATO.YOUR_HOLD_S);
    expect(held.n).toBe(2);
    expect(toasts.at(-1)).toContain('Gunnar gav dej');
  });

  it('whoever holds it when the fuse runs out is out, and you lose the round', () => {
    const { p, wallet, toasts, celebrated } = round();
    p.start();
    p.update(6);
    expect(p.aliveByPlayer[0]).toBe(false);
    expect(p.playing).toBe(false);
    expect(wallet.kr).toBe(1000 - POTATO.FEE_KR);
    expect(celebrated).toEqual([]);
    expect(toasts.at(-1)).toContain('ute');
  });

  it('can go off while your pass waits for your hold', () => {
    const { p } = round();
    p.start();
    p.pass(2);
    p.fuse = 1;
    p.update(1);
    expect(p.playing).toBe(false); // out with the pass picked but not flown
  });

  it('passes the moment you pick with no hold', () => {
    POTATO.YOUR_HOLD_S = 0;
    const { p } = round();
    p.start();
    p.pass(4);
    expect(p.holder).toBe(4);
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
    expect(held.n).toBe(2); // the pass menu opens again, at once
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
    expect(wallet.kr).toBe(1000 - POTATO.FEE_KR + POTATO.PRIZE_KR);
    expect(celebrated).toEqual([POTATO.PRIZE_KR]);
    expect(toasts.at(-1)).toContain('Vinst');
  });

  it('redraws the plate as the potato moves and when the round ends', () => {
    const { p, drawn, here } = round();
    p.start();
    const atStart = drawn.n;
    expect(atStart).toBeGreaterThan(0);
    p.pass(2);
    expect(drawn.n).toBe(atStart + 1); // the aim
    here.atKiosk = false;
    p.update(0.1);
    expect(drawn.n).toBe(atStart + 2);
  });

  it('starts a round from the console only at the kiosk, once, with the fee in hand', () => {
    const { p, here, wallet } = round(0, 30);
    const c = new Commands();
    p.registerCommands(c);
    here.atKiosk = false;
    expect(c.execute('potato')).toMatchObject({ ok: false, code: POTATO_REFUSAL.NOT_AT_KIOSK });
    here.atKiosk = true;
    expect(c.execute('potato')).toMatchObject({ ok: true });
    expect(p.playing).toBe(true);
    expect(c.execute('potato')).toMatchObject({ ok: false, code: POTATO_REFUSAL.RUNNING });
    p.playing = false;
    expect(wallet.kr).toBe(10);
    const moved = here.moved;
    expect(c.execute('potato')).toMatchObject({ ok: false, code: POTATO_REFUSAL.BROKE });
    expect(here.moved).toBe(moved); // refused before it took you anywhere
  });

  it('registers its rules as potato.* for a mode to change', () => {
    const t = new Tunables();
    registerPotatoTunables(t);
    expect(t.keys()).toContain('potato.your-hold');
    t.set('potato.prize', 30);
    expect(POTATO.PRIZE_KR).toBe(30);
    t.reset();
    expect(POTATO.PRIZE_KR).toBe(100);
  });
});
