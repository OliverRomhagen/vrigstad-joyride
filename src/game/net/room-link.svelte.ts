// Multiplayer prototype (lab: multiplayer, the design in #1457): sharing the room's link, for a connector whose
// players join by one (the relay). The menu's Friends tab (src/game/ui/InvitePanel.svelte) shows this state and calls its
// steps. Page code: it copies and shares (./share-text.ts).
import { canShare, copyText, shareText } from './share-text';
import type { RoomLink } from './transport';

/** The room's link, as the panel shows it. */
export class RoomLinkShare {
  /** a line on how sharing went */
  status = $state('');
  isError = $state(false);

  /** lost: told why the room was lost (the tab hides the link then, so the line here would never show) */
  constructor(
    private readonly link: RoomLink,
    lost: (why: string) => void = () => {},
  ) {
    link.whenLost(lost);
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
