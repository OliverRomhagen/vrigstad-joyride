// Multiplayer prototype (lab: multiplayer, the design in #1457): the steps of swapping codes with a friend, for a
// connector that joins by codes the players pass each other by hand (the webrtc one). One player makes an invite code,
// the friend pastes it and gets a reply code, and the first pastes that. The invite panel
// (src/game/ui/InvitePanel.svelte) shows this state and calls its steps. Page code: it uses the clipboard.
import type { Invites } from './transport';

/** Where the player is in swapping codes with a friend. */
export const SwapStep = { IDLE: 'idle', INVITING: 'inviting', JOINING: 'joining' } as const;
type SwapStep = (typeof SwapStep)[keyof typeof SwapStep];

/** One swap of codes with a friend, as the panel shows it. */
export class InviteSwap {
  step = $state<SwapStep>(SwapStep.IDLE);
  /** the code to send: the invite, or the reply */
  code = $state('');
  /** what the player pasted from their friend */
  pasted = $state('');
  /** a line on how the swap goes, or what went wrong */
  status = $state('');
  isError = $state(false);
  /** a step is running, so the buttons that start one are off */
  busy = $state(false);
  /** how many other players are connected and shown */
  peers = $state(0);
  // joining: the reply code is made
  private replied = $state(false);
  // this swap is done, and waits for the friend to connect
  private waiting = false;

  constructor(private readonly invites: Invites) {}

  /** what making a code gives away, and to whom */
  get notice() {
    return this.invites.notice;
  }

  /** the code to send shows */
  get sending() {
    return (this.step === SwapStep.INVITING && !!this.code) || (this.step === SwapStep.JOINING && this.replied);
  }

  /** the box to paste the friend's code into shows */
  get pasting() {
    return (this.step === SwapStep.INVITING && !!this.code) || (this.step === SwapStep.JOINING && !this.replied);
  }

  invite = () =>
    this.run(async () => {
      this.say('Making an invite…');
      this.waiting = false;
      this.code = await this.invites.invite();
      this.step = SwapStep.INVITING;
      this.say('');
    });

  join = () => {
    this.step = SwapStep.JOINING;
    this.waiting = false;
    this.say('');
  };

  /** uses the pasted code: makes the reply to an invite, or finishes an invite with its reply */
  submit = () =>
    this.run(async () => {
      if (this.step === SwapStep.JOINING) {
        this.code = await this.invites.accept(this.pasted);
        this.replied = this.waiting = true;
        this.say('Waiting for your friend to paste the reply…');
      } else {
        await this.invites.finish(this.pasted);
        this.waiting = true;
        this.say('Connecting…');
      }
    });

  startOver = () => {
    this.invites.cancel();
    this.reset();
    this.say('');
  };

  copy = () => {
    // no clipboard on a page that isn't https, such as the dev server opened on a phone over the home network
    if (!navigator.clipboard) return this.say('Select the code and copy it.');
    navigator.clipboard.writeText(this.code).then(
      () => this.say('Copied.'),
      () => this.say('Select the code and copy it.'),
    );
  };

  /** the browser can hand the code to another app, as phones do: the quickest way to a chat */
  get canShare() {
    return typeof navigator.share === 'function';
  }

  share = () =>
    navigator.share({ text: this.code }).then(
      () => this.say(''),
      // closing the share sheet isn't a failure; anything else falls back to copying
      (err: unknown) => {
        if (!(err instanceof DOMException && err.name === 'AbortError')) this.copy();
      },
    );

  /**
   * the swapped codes didn't become a connection: the swap that waited for it ends, with the friend's reason when
   * their end gave one, or what to try
   */
  failed(reason = '') {
    if (!this.waiting) return;
    this.reset();
    this.say(
      reason ||
        "Couldn't connect. A VPN on either computer often stops it: turn it off, both reload, and make a new invite.",
      true,
    );
  }

  /** a friend connecting ends the swap that waits for them, and not one started since */
  connected() {
    if (this.waiting) this.reset();
    this.say('Connected.');
  }

  private say(text: string, isError = false) {
    this.status = text;
    this.isError = isError;
  }

  private reset() {
    this.step = SwapStep.IDLE;
    this.replied = this.waiting = false;
    this.code = this.pasted = '';
  }

  // runs one step, with its buttons off meanwhile; what goes wrong is said in the panel
  private async run(work: () => Promise<void>) {
    this.busy = true;
    try {
      await work();
    } catch (err) {
      this.say(err instanceof Error ? err.message : String(err), true);
    }
    this.busy = false;
  }
}
