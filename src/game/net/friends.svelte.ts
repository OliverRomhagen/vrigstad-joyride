// Multiplayer prototype (lab: multiplayer, the design in #1457): what the menu's Friends tab shows of the room, besides
// the steps of an invite. main.ts makes it with the tab, before the multiplayer code has loaded, so the tab can say it is
// connecting; ./start.ts and ./invite-panel.ts fill it in. The tab is src/game/ui/InvitePanel.svelte. It holds the
// player's name too (#3001), which a room's host shows with their results (./room-names.ts).
import type { MacroStorage } from '#game/macros';
import { PlayerProfile } from '#game/player-profile';
import { Connector } from './connector-names';
import type { InviteSwap } from './invite-swap.svelte';
import { randomId } from './random-id';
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
  /** the player's name as saved, '' until they set one; the room hears it from ./start.ts */
  name = $state('');
  /** what the room's host shows the player as, when it isn't their own name ("Mikael 2"); '' until the host says */
  shownAs = $state('');
  /** the swap of codes, for a connector whose players join by codes (webrtc) */
  swap = $state.raw<InviteSwap | null>(null);
  /** the room's link, for a connector whose players join by one (the relay) */
  link = $state.raw<RoomLinkShare | null>(null);
  /** whether this player hosts the room, and so sets its rules */
  hosting = $state(false);
  /** the room's toy-hits rule (./room-rules.ts), as the host set it; null in a room without toys */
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

  /** the player's name and id, kept between visits; null in a test without storage */
  readonly profile: PlayerProfile | null;

  /** net: the ?net= value, if any; tabs when none. storage: where the name is kept (localStorage) */
  constructor(net: string | null = null, storage: (() => MacroStorage) | null = null) {
    this.connector = net || Connector.TABS;
    this.profile = storage ? new PlayerProfile(storage, randomId) : null;
    this.name = this.profile?.name ?? '';
  }

  /** Saves the player's name, tidied; returns whether it lasts past this visit. The room hears it with the next snapshots. */
  setName = (raw: string): boolean => {
    const kept = this.profile?.setName(raw) ?? false;
    this.name = this.profile?.name ?? '';
    return kept;
  };

  /** multiplayer has stopped: the tab says so, and hands out no codes or link for a connection that is closed */
  stop(problem = '') {
    this.phase = NetPhase.STOPPED;
    this.guest = false;
    if (problem) this.problem = problem;
  }
}
