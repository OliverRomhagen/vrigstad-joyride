import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MenuTab } from '#game/menu-tab';
import { Friends, NetPhase } from '#game/net/friends.svelte';
import { friendsToasts, showInvitePanel } from '#game/net/invite-panel';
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

// the HUD's toast behind friendsToasts, with a menu that opens on a tab and closes
function toasts() {
  const toast = vi.fn();
  let tab: MenuTab | null = null;
  const tell = friendsToasts({ toast, menuTab: () => tab });
  return { toast, tell, showTab: (t: MenuTab | null) => (tab = t) };
}

function panel() {
  const friends = new Friends();
  friends.phase = NetPhase.READY;
  let peers = 0,
    hosting = true;
  const { toast, tell, showTab } = toasts();
  const room = relayRoom();
  const stop = showInvitePanel(
    { friends, peers: () => peers, hosting: () => hosting, tell },
    { roomLink: room.roomLink },
  );
  return {
    friends,
    toast,
    room,
    stop,
    showTab,
    setPeers: (n: number) => (peers = n),
    setHosting: (on: boolean) => (hosting = on),
  };
}

describe('showInvitePanel', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('says this player is a guest while a friend hosts the room, and not once it has stopped', () => {
    const p = panel();
    p.setPeers(1);
    vi.advanceTimersByTime(POLL_MS);
    expect(p.friends.guest).toBe(false); // the room's first player hosts it
    p.setHosting(false);
    vi.advanceTimersByTime(POLL_MS);
    expect(p.friends.guest).toBe(true);
    p.stop();
    expect(p.friends.guest).toBe(false);
  });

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
    const p = panel();
    p.showTab(MenuTab.FRIENDS);
    p.setPeers(1);
    vi.advanceTimersByTime(POLL_MS);
    p.room.lose('Lost the connection to the relay.');
    expect(p.friends.peers).toBe(1);
    expect(p.friends.phase).toBe(NetPhase.STOPPED);
    expect(p.toast).not.toHaveBeenCalled();
    p.showTab(null);
    vi.advanceTimersByTime(POLL_MS * 3);
    expect(p.toast).not.toHaveBeenCalled();
    p.stop();
  });

  it('holds what the room says while the menu is open, even once its poll has stopped', () => {
    const p = panel();
    p.showTab(MenuTab.SETTINGS);
    p.room.lose('Lost the connection to the relay.');
    vi.advanceTimersByTime(POLL_MS * 3);
    expect(p.toast).not.toHaveBeenCalled();
    p.showTab(null);
    vi.advanceTimersByTime(POLL_MS);
    expect(p.toast).toHaveBeenCalledTimes(1);
    expect(p.toast).toHaveBeenCalledWith('Lost the connection to the relay.', expect.any(Number));
    p.stop();
  });

  it('stops the tab when multiplayer stops', () => {
    const p = panel();
    p.stop();
    expect(p.friends.phase).toBe(NetPhase.STOPPED);
  });
});

describe('friendsToasts', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows a toast at once while the menu is closed', () => {
    const t = toasts();
    t.tell('A friend joined.', 4);
    expect(t.toast).toHaveBeenCalledWith('A friend joined.', 4);
  });

  it('holds the newest toast while the menu is open on another tab, and shows it when the menu closes', () => {
    const t = toasts();
    t.showTab(MenuTab.PLAY);
    t.tell('A friend joined.', 4);
    t.tell('A friend left.', 4);
    vi.advanceTimersByTime(POLL_MS * 5);
    expect(t.toast).not.toHaveBeenCalled();
    t.showTab(MenuTab.SETTINGS); // another tab, still not the Friends tab
    vi.advanceTimersByTime(POLL_MS);
    expect(t.toast).not.toHaveBeenCalled();
    t.showTab(null);
    vi.advanceTimersByTime(POLL_MS);
    expect(t.toast).toHaveBeenCalledTimes(1);
    expect(t.toast).toHaveBeenCalledWith('A friend left.', 4);
    vi.advanceTimersByTime(POLL_MS * 5);
    expect(t.toast).toHaveBeenCalledTimes(1);
  });

  it('drops the held toast once the Friends tab has shown the room', () => {
    const t = toasts();
    t.showTab(MenuTab.PLAY);
    t.tell('A friend joined.', 4);
    vi.advanceTimersByTime(POLL_MS);
    t.showTab(MenuTab.FRIENDS);
    vi.advanceTimersByTime(POLL_MS);
    t.showTab(MenuTab.PLAY);
    vi.advanceTimersByTime(POLL_MS);
    t.showTab(null);
    vi.advanceTimersByTime(POLL_MS * 3);
    expect(t.toast).not.toHaveBeenCalled();
  });

  it('stops checking the menu once nothing is held', () => {
    const t = toasts();
    t.showTab(MenuTab.PLAY);
    t.tell('A friend joined.', 4);
    t.showTab(null);
    vi.advanceTimersByTime(POLL_MS);
    expect(vi.getTimerCount()).toBe(0);
  });
});
