// Multiplayer prototype (lab: multiplayer, the design in #1457): what the menu's Friends tab shows of the room, besides
// the steps of an invite. main.ts makes it with the tab, before the multiplayer code has loaded, so the tab can say it is
// connecting; ./start.ts and ./invite-panel.ts fill it in. The tab is src/game/ui/InvitePanel.svelte.
import { Connector } from './connector-names';
import type { InviteSwap } from './invite-swap.svelte';
import type { RoomLinkShare } from './room-link.svelte';
import type { ToyHits } from './room-rules';

/** Where multiplayer is: the Friends tab and the test hook say it. */
export const NetPhase = { CONNECTING: 'connecting', READY: 'ready', STOPPED: 'stopped' } as const;
export type NetPhase = (typeof NetPhase)[keyof typeof NetPhase];

/** The room as the Friends tab shows it. */
export class Friends {
  phase = $state<NetPhase>(NetPhase.CONNECTING);
  /** how many other players are connected and shown */
  peers = $state(0);
  /** another player hosts the room, so what the host runs, such as the time of day, is theirs to set */
  guest = $state(false);
  /** why multiplayer couldn't start, or stopped, for the player; '' when nobody knows */
  problem = $state('');
  /** the swap of codes, for a connector whose players join by codes (webrtc) */
  swap = $state.raw<InviteSwap | null>(null);
  /** the room's link, for a connector whose players join by one (the relay) */
  link = $state.raw<RoomLinkShare | null>(null);
  /** whether this player hosts the room, and so sets its rules */
  hosting = $state(false);
  /** the room's toy-hits rule (lab rc, ./room-rules.ts), as the host set it; null without the rc lab, which has no toys */
  toyHits = $state<ToyHits | null>(null);
  /** sets the room's toy-hits rule, as its host: false, and nothing set, for a guest. Filled in with the room */
  setToyHits: (rule: ToyHits) => boolean = () => false;
  /**
   * loads the page again in a new room over `net`, where the player stands: the relay's notice then shows above Start,
   * and nothing connects before it. Filled in by main.ts, which owns the address
   */
  switchRoom: (net: Connector) => void = () => {};

  /**
   * the connector the address picked, as ?net= names it: one of `Connector`, or what a broken link says instead, which
   * start.ts reports. The tab offers the online room from the tabs one, and a way back from any other, a broken one's
   * included
   */
  readonly connector: Connector | (string & {}); // `& {}` keeps the names in the type, which plain string would swallow

  /** net: the ?net= value, if any; tabs when none */
  constructor(net: string | null = null) {
    this.connector = net || Connector.TABS;
  }

  /** multiplayer has stopped: the tab says so, and hands out no codes or link for a connection that is closed */
  stop(problem = '') {
    this.phase = NetPhase.STOPPED;
    this.guest = false;
    if (problem) this.problem = problem;
  }
}
