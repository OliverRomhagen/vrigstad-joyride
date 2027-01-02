import type { Component } from 'svelte';
import { describe, expect, it } from 'vitest';
import { earn, fmtKr, SLOT_COIN_KR } from '#game/economy';
import { PanelId, Panels } from '#game/panels.svelte';
import {
  Coin,
  type GamePart,
  MachineView,
  type SlotCabinet,
  type SlotGameSession,
  SlotMachine,
} from '#game/ui/slot-machine.svelte';

/** The most the machine holds (kr), as slot-machine.svelte.ts's MAX_CREDIT_KR. */
const MAX_CREDIT_KR = 1000;

// a game that is mid-round until told otherwise, holding `unpaidKr` won and not yet in the credit (a win blinking, or a
// Dubbla under way), which settle() pays in
function fakeGame() {
  const game = { unpaidKr: 0, betweenRounds: true, rounds: 0, stopped: 0 };
  const entry = {
    id: 'fake',
    name: 'FEJK',
    blurb: '',
    view: {} as Component<{ play: SlotGameSession; part: GamePart }>,
    start: (cabinet: SlotCabinet): SlotGameSession => ({
      get betweenRounds() {
        return game.betweenRounds;
      },
      get rounds() {
        return game.rounds;
      },
      lastWinKr: 0,
      takeKey: () => false,
      settle: () => {
        earn(cabinet.credit, game.unpaidKr);
        game.unpaidKr = 0;
      },
      stop: () => {
        game.stopped++;
      },
    }),
  };
  return { game, entry };
}

function setup(kr = 500) {
  const { game: fake, entry } = fakeGame();
  const game = { started: true, paused: false },
    wallet = { kr },
    toasts: string[] = [];
  const panels = new Panels({ cursor: { holdCursor() {}, releaseCursor() {}, relockLater() {} } });
  const machine = new SlotMachine({
    root: { hidden: true },
    behind: [],
    canvas: { focus() {} },
    game,
    input: { releaseKeys() {} },
    panels,
    wallet,
    toast: msg => toasts.push(msg),
    rnd: () => 0.5,
    calm: () => false,
    games: [entry],
  });
  return { machine, fake, game, wallet, panels, toasts };
}

describe('the Janne Vegas machine', () => {
  it('puts in whole coins with Allt, up to the wallet', () => {
    const { machine, wallet } = setup(SLOT_COIN_KR * 3 + 7);
    machine.open('a');
    expect(machine.allKr).toBe(SLOT_COIN_KR * 3);
    machine.insert(Coin.ALL);
    expect([machine.credit.kr, wallet.kr, machine.view]).toEqual([SLOT_COIN_KR * 3, 7, MachineView.SELECT]);
  });

  it('holds no more than its most with Allt, however full the wallet', () => {
    const { machine, wallet } = setup(5000);
    machine.open('a');
    machine.insert(Coin.ONE);
    expect(machine.allKr).toBe(MAX_CREDIT_KR - SLOT_COIN_KR);
    machine.insert(Coin.ALL);
    expect([machine.credit.kr, wallet.kr, machine.allKr]).toEqual([MAX_CREDIT_KR, 5000 - MAX_CREDIT_KR, 0]);
  });

  it('greys a coin it can’t take, and takes nothing for it', () => {
    const { machine, wallet } = setup(SLOT_COIN_KR * 4);
    machine.open('a');
    expect([machine.coinKr(Coin.ONE), machine.coinKr(Coin.FIVE)]).toEqual([SLOT_COIN_KR, 0]);
    machine.insert(Coin.FIVE);
    expect([machine.credit.kr, wallet.kr]).toEqual([0, SLOT_COIN_KR * 4]);
    machine.insert(Coin.ALL);
    expect([machine.coinKr(Coin.ONE), machine.coinKr(Coin.ALL)]).toEqual([0, 0]);
  });

  it('pays the whole credit back as you leave, and unpauses as it was', () => {
    const { machine, game, wallet, panels, toasts } = setup(100);
    machine.open('a');
    expect(game.paused).toBe(true);
    machine.insert(Coin.FIVE);
    machine.leave();
    expect([machine.credit.kr, wallet.kr, game.paused, panels.isOpen(PanelId.SLOT_MACHINE)]).toEqual([
      0,
      100,
      false,
      false,
    ]);
    expect(toasts).toEqual([`+${fmtKr(5 * SLOT_COIN_KR)}`]);
  });

  it('pays a win not yet taken, mid-round, with the credit as you leave', () => {
    const { machine, fake, wallet } = setup(100);
    machine.open('a');
    machine.insert(Coin.FIVE);
    machine.pick(0);
    fake.betweenRounds = false; // a win blinking, or a Dubbla under way
    fake.unpaidKr = 80;
    machine.leave();
    expect([machine.credit.kr, wallet.kr, fake.stopped]).toEqual([0, 100 + 80, 1]);
  });

  it('counts the rounds since it opened', () => {
    const { machine, fake } = setup();
    machine.open('a');
    machine.insert(Coin.ONE);
    machine.pick(0);
    fake.rounds = 3;
    machine.menu();
    expect(machine.state.rounds).toBe(3);
    machine.leave();
    machine.open('b');
    expect(machine.state.rounds).toBe(0);
  });
});
