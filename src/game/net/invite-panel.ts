// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): the panel for inviting friends, by codes the players
// pass each other by hand (the webrtc connector) or by the room's link (the relay). The panel is
// src/game/ui/InvitePanel.svelte; the steps of a swap of codes are in ./invite-swap.svelte.ts, and sharing the link in
// ./room-link.svelte.ts. Page code: it mounts the panel over the game.
import { mount } from 'svelte';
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

/** Puts the panel for swapping codes in the corner of the game. */
export function showInvitePanel(g: InvitePanelDeps, invites: Invites) {
  const swap = new InviteSwap(invites);
  // a friend connecting is a new link; one shown again after a while in the background is no new connection
  let linked = 0,
    failed = 0;
  setInterval(() => {
    const { links, failures } = invites;
    if (links > linked) swap.connected();
    if (failures > failed) swap.failed();
    linked = links;
    failed = failures;
    swap.peers = g.peers();
  }, 300);
  mount(InvitePanel, { target: g.stage, props: { swap } });
}

/** Puts the panel for sharing the room's link in the corner of the game. */
export function showRoomLinkPanel(g: InvitePanelDeps, roomLink: RoomLink) {
  const link = new RoomLinkShare(roomLink);
  setInterval(() => {
    link.lost();
    link.peers = g.peers();
  }, 300);
  mount(InvitePanel, { target: g.stage, props: { link } });
}
