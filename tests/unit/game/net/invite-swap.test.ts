import { describe, expect, it } from 'vitest';
import { InviteSwap, SwapStep } from '#game/net/invite-swap.svelte';
import type { Invites } from '#game/net/transport';

const invites = (): Invites => ({
  notice: '',
  invite: async () => 'vj1.invite',
  accept: async () => 'vj1.reply',
  finish: async () => {},
  joined: 0,
  failures: 0,
  failure: '',
  cancel: () => {},
});

describe('InviteSwap', () => {
  it('says the codes did not connect, and starts over, once the reply is pasted', async () => {
    const swap = new InviteSwap(invites());
    await swap.invite();
    swap.pasted = 'vj1.reply';
    await swap.submit();
    expect(swap.status).toBe('Connecting…');
    expect(swap.failed()).toBe(true); // so the HUD says so too
    expect(swap.step).toBe(SwapStep.IDLE);
    expect(swap.isError).toBe(true);
    expect(swap.status).toMatch(/^Couldn't connect\. A VPN/);
  });

  it("gives the friend's reason when their end said why, such as a room that was full", async () => {
    const swap = new InviteSwap(invites());
    swap.join();
    swap.pasted = 'vj1.invite';
    await swap.submit();
    swap.failed('The room is full: it is two players for now.');
    expect(swap.isError).toBe(true);
    expect(swap.status).toBe('The room is full: it is two players for now.');
  });

  it('tells the one who replied too', async () => {
    const swap = new InviteSwap(invites());
    swap.join();
    swap.pasted = 'vj1.invite';
    await swap.submit();
    swap.failed();
    expect(swap.isError).toBe(true);
    expect(swap.step).toBe(SwapStep.IDLE);
  });

  it('leaves a swap alone that was not waiting for a connection', async () => {
    const swap = new InviteSwap(invites());
    await swap.invite();
    expect(swap.failed()).toBe(false);
    expect(swap.step).toBe(SwapStep.INVITING);
    expect(swap.isError).toBe(false);
  });
});
