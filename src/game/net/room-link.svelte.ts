// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): sharing the room's link, for a connector whose
// players join by one (the relay). The invite panel (src/game/ui/InvitePanel.svelte) shows this state and calls its
// steps. Page code: it copies and shares (./share-text.ts).
import { canShare, copyText, shareText } from './share-text';
import type { RoomLink } from './transport';

/** The room's link, as the panel shows it. */
export class RoomLinkShare {
  /** a line on how sharing went, or why the room was lost */
  status = $state('');
  isError = $state(false);
  /** how many other players are connected and shown */
  peers = $state(0);

  constructor(private readonly link: RoomLink) {}

  get url() {
    return this.link.url;
  }

  /** who can join with the link, and what the relay sees */
  get notice() {
    return this.link.notice;
  }

  get canShare() {
    return canShare();
  }

  copy = () => copyText(this.link.url, 'the link', this.say);

  share = () => shareText(this.link.url, 'the link', this.say);

  // the loss is said already, and anything said since stays
  private toldLost = false;

  /** the connection to the room ended: says why, once */
  lost() {
    if (!this.link.lost || this.toldLost) return;
    this.toldLost = true;
    this.say(this.link.lost, true);
  }

  private say = (text: string, isError = false) => {
    this.status = text;
    this.isError = isError;
  };
}
