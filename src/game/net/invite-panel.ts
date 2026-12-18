// Multiplayer prototype (lab: multiplayer, the design in #1457): what the menu's Friends tab shows for inviting friends,
// by codes the players pass each other by hand (the webrtc connector) or by the room's link (the relay), and the toasts
// that say on the HUD what the closed menu would hide. The tab is src/game/ui/InvitePanel.svelte, mounted by main.ts;
// the steps of a swap of codes are in ./invite-swap.svelte.ts, and sharing the link in ./room-link.svelte.ts. Page code:
// it polls the transport on a timer.
import type { Friends } from './friends.svelte';
import { InviteSwap } from './invite-swap.svelte';
import { RoomLinkShare } from './room-link.svelte';
import type { Invites, RoomLink } from './transport';

const POLL_MS = 300;
const TOAST_S = 4; // how long a friend joining or leaving shows on the HUD (s)
const PROBLEM_TOAST_S = 6; // and a failed swap or a lost room, which take longer to read (s)

/** What the panel reads and tells. */
export interface InvitePanelDeps {
  friends: Friends;
  /** how many other players are connected and shown */
  peers(): number;
  toast: (text: string, seconds: number) => void;
}

/** The ways players join a room: by codes, by a link, or by neither (the tabs of one browser find each other). */
interface JoinBy {
  invites?: Invites;
  roomLink?: RoomLink;
}

/**
 * Shows the room in the Friends tab, with the swap of codes or the room's link when the connector has one, and returns
 * what stops it: once multiplayer has stopped, the tab says so rather than hand out codes or a link for a connection
 * that is closed.
 */
export function showInvitePanel(g: InvitePanelDeps, { invites, roomLink }: JoinBy): () => void {
  const { friends } = g;
  const swap = invites ? new InviteSwap(invites) : null;
  friends.swap = swap;
  friends.link = roomLink ? new RoomLinkShare(roomLink, why => g.toast(why, PROBLEM_TOAST_S)) : null;
  // a friend connecting is a new link; one shown again after a while in the background is no new connection
  let joined = 0,
    failed = 0;
  const poll = setInterval(() => {
    if (invites && swap) {
      const { joined: now, failures } = invites;
      // a failure first: a friend who turns this one away never counts as joined, but a failure and a join of another
      // link can land in one poll
      if (failures > failed && swap.failed(invites.failure))
        g.toast(invites.failure || "Couldn't connect to your friend.", PROBLEM_TOAST_S);
      if (now > joined) swap.connected();
      joined = now;
      failed = failures;
    }
    const peers = g.peers();
    if (peers > friends.peers) g.toast(peers - friends.peers === 1 ? 'A friend joined.' : 'Friends joined.', TOAST_S);
    else if (peers < friends.peers) g.toast(friends.peers - peers === 1 ? 'A friend left.' : 'Friends left.', TOAST_S);
    friends.peers = peers;
  }, POLL_MS);
  return () => {
    clearInterval(poll);
    friends.peers = 0;
    friends.stop();
  };
}
