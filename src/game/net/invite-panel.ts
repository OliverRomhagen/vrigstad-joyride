// Multiplayer prototype (lab: multiplayer, the design in #1457): what the menu's Friends tab shows for inviting friends,
// by codes the players pass each other by hand (the webrtc connector) or by the room's link (the relay), and the toasts
// that say on the HUD what the closed menu would hide, held while the menu is open. The tab is src/game/ui/InvitePanel.svelte, mounted by main.ts;
// the steps of a swap of codes are in ./invite-swap.svelte.ts, and sharing the link in ./room-link.svelte.ts. Page code:
// it polls the transport on a timer.
import { MenuTab } from '#game/menu-tab';
import { type Friends, NetPhase } from './friends.svelte';
import { InviteSwap } from './invite-swap.svelte';
import { RoomLinkShare } from './room-link.svelte';
import { type RuleBook, setToyHits } from './room-rules';
import type { Invites, RoomLink } from './transport';

const POLL_MS = 300;
const TOAST_S = 4; // how long a friend joining or leaving shows on the HUD (s)
const PROBLEM_TOAST_S = 6; // and a failed swap or a lost room, which take longer to read (s)

/** A toast about the room: its line and how long it shows (s). */
type Tell = (text: string, seconds: number) => void;

/** Where the friends toasts go, and what decides when. */
export interface FriendsToastsDeps {
  toast: Tell;
  /** the tab the menu shows; null while the menu is closed */
  menuTab(): MenuTab | null;
}

/**
 * The HUD's toasts about the room. The game's loop, and with it the HUD, stops while the menu is open, so a toast shown
 * then would wait behind the menu and show its whole time after Resume, and a screen reader may skip it under the menu.
 * So while the menu is open the newest is held, and shown once the menu closes; it's dropped if the menu showed the
 * Friends tab meanwhile, which says what the toast would. Checked every POLL_MS: a look at the tab shorter than that
 * may be missed, and the toast then shows after all.
 */
export function friendsToasts(g: FriendsToastsDeps): Tell {
  let held: { text: string; seconds: number } | null = null;
  let watch: ReturnType<typeof setInterval> | undefined;
  const check = () => {
    const tab = g.menuTab();
    if (tab === MenuTab.FRIENDS) held = null;
    else if (tab === null && held) {
      g.toast(held.text, held.seconds);
      held = null;
    }
    if (!held) {
      clearInterval(watch);
      watch = undefined;
    }
  };
  return (text, seconds) => {
    held = { text, seconds };
    check();
    watch ??= held ? setInterval(check, POLL_MS) : undefined;
  };
}

/** What the panel reads and tells. */
export interface InvitePanelDeps {
  friends: Friends;
  /** how many other players are connected and shown */
  peers(): number;
  /** whether this player hosts the room */
  hosting(): boolean;
  /** says a change on the HUD: friendsToasts' toast, which the menu holds back */
  tell: Tell;
  /** the room's rules, which the tab shows and its host sets there; absent without the rc lab, whose rules they are */
  rules?: RuleBook;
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
  const { friends, tell } = g;
  const swap = invites ? new InviteSwap(invites) : null;
  friends.swap = swap;
  friends.link = roomLink
    ? new RoomLinkShare(roomLink, why => {
        // the room is gone: the tab says so rather than offer its dead link, and the players it drops left with it
        friends.stop(why);
        tell(why, PROBLEM_TOAST_S);
      })
    : null;
  const { rules } = g,
    showRules = () => {
      if (!rules) return;
      friends.hosting = rules.hosting;
      friends.toyHits = rules.rules.toyHits;
    };
  if (rules)
    friends.setToyHits = rule => {
      const set = setToyHits(rules, rule);
      showRules();
      return set;
    };
  showRules();
  // a friend connecting is a new link; one shown again after a while in the background is no new connection
  let joined = 0,
    failed = 0;
  const poll = setInterval(() => {
    // stopped: the others dropped with the room, which the tab and the toast already said; "A friend left" would hide
    // it. Nothing comes back from a lost room, so the poll ends
    if (friends.phase === NetPhase.STOPPED) {
      friends.peers = 0;
      clearInterval(poll);
      return;
    }
    if (invites && swap) {
      const { joined: now, failures } = invites;
      // a failure first: a friend who turns this one away never counts as joined, but a failure and a join of another
      // link can land in one poll
      if (failures > failed && swap.failed(invites.failure))
        tell(invites.failure || "Couldn't connect to your friend.", PROBLEM_TOAST_S);
      if (now > joined) swap.connected();
      joined = now;
      failed = failures;
    }
    showRules(); // a player alone hosts until they come into a friend's room, and a guest hears the host's rules with their snapshots
    const peers = g.peers();
    if (peers > friends.peers) tell(peers - friends.peers === 1 ? 'A friend joined.' : 'Friends joined.', TOAST_S);
    else if (peers < friends.peers) tell(friends.peers - peers === 1 ? 'A friend left.' : 'Friends left.', TOAST_S);
    friends.peers = peers;
    friends.guest = peers > 0 && !g.hosting();
  }, POLL_MS);
  return () => {
    clearInterval(poll);
    friends.peers = 0;
    friends.stop();
  };
}
