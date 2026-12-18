// Multiplayer prototype (lab: multiplayer, the design in #1457): the panel for a connector that joins by codes the
// players pass each other by hand (the webrtc one). The panel is src/game/ui/InvitePanel.svelte, and the steps of the
// swap it shows are in ./invite-swap.svelte.ts. Page code: it mounts the panel over the game.
import { mount, unmount } from 'svelte';
import InvitePanel from '../ui/InvitePanel.svelte';
import { InviteSwap } from './invite-swap.svelte';
import type { Invites } from './transport';

/** What the panel reads. */
export interface InvitePanelDeps {
  stage: HTMLElement;
  invites: Invites;
  /** how many other players are connected and shown */
  peers(): number;
}

/**
 * Puts the panel in the corner of the game, and returns what takes it away again: once multiplayer has stopped, a
 * panel left up would still hand out codes for a connection that is closed.
 */
export function showInvitePanel(g: InvitePanelDeps): () => void {
  const swap = new InviteSwap(g.invites);
  // a friend connecting is a new link; one shown again after a while in the background is no new connection
  let joined = 0,
    failed = 0;
  const poll = setInterval(() => {
    const { invites } = g;
    // a failure first: a friend who turns this one away never counts as joined, but a failure and a join of another
    // link can land in one poll
    if (invites.failures > failed) swap.failed(invites.failure);
    if (invites.joined > joined) swap.connected();
    joined = invites.joined;
    failed = invites.failures;
    swap.peers = g.peers();
  }, 300);
  const panel = mount(InvitePanel, { target: g.stage, props: { swap } });
  return () => {
    clearInterval(poll);
    unmount(panel);
  };
}
