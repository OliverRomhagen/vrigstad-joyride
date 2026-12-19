import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Friends, NetPhase } from '#game/net/friends.svelte';
import { showInvitePanel } from '#game/net/invite-panel';
import type { RoomLink } from '#game/net/transport';

const POLL_MS = 300; // invite-panel.ts polls this often

// a relay's room that can be lost, as relay-transport.ts loses one: why to the listener, then each player leaves
function relayRoom() {
  let tellLost: (why: string) => void = () => {};
  const roomLink: RoomLink = {
    notice: '',
    url: 'https://example.test/play/?room=abc',
    whenLost: tell => {
      tellLost = tell;
    },
  };
  return { roomLink, lose: (why: string) => tellLost(why) };
}

function panel(isTabOpen = () => false) {
  const friends = new Friends();
  friends.phase = NetPhase.READY;
  let peers = 0;
  const toast = vi.fn();
  const room = relayRoom();
  const stop = showInvitePanel({ friends, peers: () => peers, toast, isTabOpen }, { roomLink: room.roomLink });
  return { friends, toast, room, stop, setPeers: (n: number) => (peers = n) };
}

describe('showInvitePanel', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('says a friend joined and left, on the HUD', () => {
    const p = panel();
    p.setPeers(1);
    vi.advanceTimersByTime(POLL_MS);
    expect(p.friends.peers).toBe(1);
    expect(p.toast).toHaveBeenLastCalledWith('A friend joined.', expect.any(Number));
    p.setPeers(0);
    vi.advanceTimersByTime(POLL_MS);
    expect(p.toast).toHaveBeenLastCalledWith('A friend left.', expect.any(Number));
    p.stop();
  });

  it('stops the tab when the relay loses the room, and says why without a leave over it', () => {
    const p = panel();
    p.setPeers(2);
    vi.advanceTimersByTime(POLL_MS);
    p.room.lose('Lost the connection to the relay. Reload to join again.');
    p.setPeers(0); // the players drop with the room
    vi.advanceTimersByTime(POLL_MS * 3);
    expect(p.friends.phase).toBe(NetPhase.STOPPED);
    expect(p.friends.problem).toBe('Lost the connection to the relay. Reload to join again.');
    expect(p.friends.peers).toBe(0);
    expect(p.toast).toHaveBeenLastCalledWith(
      'Lost the connection to the relay. Reload to join again.',
      expect.any(Number),
    );
    p.stop();
  });

  it('leaves the HUD alone while the menu shows the Friends tab, which says it', () => {
    const p = panel(() => true);
    p.setPeers(1);
    vi.advanceTimersByTime(POLL_MS);
    p.room.lose('Lost the connection to the relay.');
    expect(p.friends.peers).toBe(1);
    expect(p.friends.phase).toBe(NetPhase.STOPPED);
    expect(p.toast).not.toHaveBeenCalled();
    p.stop();
  });

  it('stops the tab when multiplayer stops', () => {
    const p = panel();
    p.stop();
    expect(p.friends.phase).toBe(NetPhase.STOPPED);
  });
});
