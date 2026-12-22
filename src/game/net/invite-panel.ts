// Multiplayer prototype (lab: multiplayer, the design in #1457): the panel for inviting friends, by codes the players
// pass each other by hand (the webrtc connector) or by the room's link (the relay). The panel is
// src/game/ui/InvitePanel.svelte; the steps of a swap of codes are in ./invite-swap.svelte.ts, and sharing the link in
// ./room-link.svelte.ts. Page code: it mounts the panel over the game.
import { mount, unmount } from 'svelte';
import InvitePanel from '../ui/InvitePanel.svelte';
import { InviteSwap } from './invite-swap.svelte';
import { RoomLinkShare } from './room-link.svelte';
import type { Invites, RoomLink } from './transport';

/** What the panel reads. */
export interface InvitePanelDeps {
  stage: HTMLElement;
  /** how many other players are connected and shown */
  peers(): number;
}

/**
 * What takes a panel away again: once multiplayer has stopped, a panel left up would still hand out codes or a link
 * for a connection that is closed.
 */
const takeAway = (poll: ReturnType<typeof setInterval>, panel: ReturnType<typeof mount>) => () => {
  clearInterval(poll);
  unmount(panel);
};

/** Puts the panel for swapping codes in the corner of the game, and returns what takes it away again. */
export function showInvitePanel(g: InvitePanelDeps, invites: Invites): () => void {
  const swap = new InviteSwap(invites);
  // a friend connecting is a new link; one shown again after a while in the background is no new connection
  let joined = 0,
    failed = 0;
  const poll = setInterval(() => {
    const { joined: now, failures } = invites;
    // a failure first: a friend who turns this one away never counts as joined, but a failure and a join of another
    // link can land in one poll
    if (failures > failed) swap.failed(invites.failure);
    if (now > joined) swap.connected();
    joined = now;
    failed = failures;
    swap.peers = g.peers();
  }, 300);
  return takeAway(poll, mount(InvitePanel, { target: g.stage, props: { swap } }));
}

/** Puts the panel for sharing the room's link in the corner of the game, and returns what takes it away again. */
export function showRoomLinkPanel(g: InvitePanelDeps, roomLink: RoomLink): () => void {
  const link = new RoomLinkShare(roomLink);
  const poll = setInterval(() => {
    link.peers = g.peers();
  }, 300);
  return takeAway(poll, mount(InvitePanel, { target: g.stage, props: { link } }));
}
