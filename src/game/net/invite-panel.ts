// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): the panel for a connector that joins by codes the
// players pass each other by hand (the webrtc one). The panel is src/game/ui/InvitePanel.svelte, and the steps of the
// swap it shows are in ./invite-swap.svelte.ts. Page code: it mounts the panel over the game.
import { mount } from 'svelte';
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

/** Puts the panel in the corner of the game. */
export function showInvitePanel(g: InvitePanelDeps) {
  const swap = new InviteSwap(g.invites);
  // a friend connecting is a new link; one shown again after a while in the background is no new connection
  let linked = 0,
    failed = 0;
  setInterval(() => {
    const { links, failures } = g.invites;
    if (links > linked) swap.connected();
    if (failures > failed) swap.failed();
    linked = links;
    failed = failures;
    swap.peers = g.peers();
  }, 300);
  mount(InvitePanel, { target: g.stage, props: { swap } });
}
