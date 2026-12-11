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

  constructor(private readonly link: RoomLink) {
    link.whenLost(why => this.say(why, true));
  }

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

  private say = (text: string, isError = false) => {
    this.status = text;
    this.isError = isError;
  };
}
