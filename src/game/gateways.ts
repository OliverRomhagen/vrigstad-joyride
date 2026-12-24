// Gateways (#2211): E at a gateway switches you into its mode, and E there again, or the Play tab's Leave, takes you out,
// back beside it. A lab gateway says first that its mode is an experiment: once per experiment while the lab is on, and
// every time while it's off, as the page then loads again with the lab on and runs the way in once its code is in. Getting
// caught, knocked out or going back to Torget ends the mode where you are. The gateways themselves are plain data in
// sim/gateways.ts; this is the page side: the prompt, the notice, the reload and the mode's plate.
import type { CallSource, Commands } from './commands';
import type { MenuPlate } from './menu';
import type { ModeNow } from './menu-tabs.svelte';
import { type GatewaySite, siteInReach, spotBeside } from './sim/gateways';
import type { GameState } from './state';

/** what a gateway's lines run as: E, the player's own key press, as `enter` at a car does */
const SOURCE: CallSource = 'input';
/** where the experiments a gateway's notice has said are kept, as a list of lab ids (localStorage) */
export const SEEN_KEY = 'gateway-labs-seen';
/** the notice's menu kind, which the menu plate reports */
const NOTICE = 'gateway';

/** What the gateways read from the rest of the game. The getters are read when used. */
export interface GatewaysDeps {
  sites: readonly GatewaySite[];
  player: { readonly x: number; readonly z: number };
  game: Pick<GameState, 'started' | 'inCar'>;
  labOn(id: string): boolean;
  /** the lab's code has loaded and its mode can be set up (lab rc: the toys are out) */
  labLoaded(id: string): boolean;
  /** ?lab=multiplayer: in a room, a lab gateway shows only to a player who has its lab on, until a room's labs are the host's (#2212) */
  readonly inRoom: boolean;
  commands: Pick<Commands, 'executeLines'>;
  openMenu: MenuPlate['openMenu'];
  toast(msg: string, secs?: number): void;
  /** puts you at (x, z) on foot, facing h: out of any car first */
  standAt(x: number, z: number, h: number): void;
  /** loads the page again with the lab on, the gateway to run once it's back, and where you stand */
  reloadWith(lab: string, gateway: string): void;
  /** the gateway a lab gateway's reload carries (?gateway=), or null */
  pending: string | null;
  /** takes ?gateway= out of the address, so a reload doesn't run it again */
  forgetPending(): void;
  storage(): Pick<Storage, 'getItem' | 'setItem'>;
  /** the mode's plate on the HUD */
  plate: HTMLElement;
  /** what the Play tab's Leave row shows */
  modeNow: ModeNow;
}

/** The gateways in the village, and the mode you're in. */
export class Gateways {
  private readonly g: GatewaysDeps;
  private active: GatewaySite | null = null;
  private pending: GatewaySite | null;
  /** how many times each gateway's lines have been said, so each comes in turn */
  private readonly said = new Map<string, number>();

  constructor(g: GatewaysDeps) {
    this.g = g;
    this.pending = g.pending ? (g.sites.find(s => s.gateway.id === g.pending) ?? null) : null;
  }

  /** the id of the gateway whose mode you're in, or null */
  get on() {
    return this.active?.gateway.id ?? null;
  }

  /** The gateway E would use now: on foot, within reach, and shown to you. */
  near(): GatewaySite | null {
    const { game, player, inRoom, labOn } = this.g;
    if (!game.started || game.inCar) return null;
    return siteInReach(this.g.sites, player.x, player.z, s => !(inRoom && s.gateway.lab && !labOn(s.gateway.lab)));
  }

  /** What the prompt shows at a gateway, as HTML, or null away from one. */
  get prompt(): string | null {
    const s = this.near();
    if (!s) return null;
    const { gateway } = s;
    return (
      '<kbd>E</kbd>' +
      (s === this.active ? gateway.leave : gateway.enter) +
      (gateway.lab && s !== this.active ? '<span class="also">Lab</span>' : '')
    );
  }

  /** E: in or out at the gateway in reach. False when none is, so E does what else is there. */
  press(): boolean {
    const s = this.near();
    if (!s) return false;
    if (s === this.active) this.leave();
    else this.open(s);
    return true;
  }

  /** The Play tab's Leave, or E at the gateway: its mode's own things tidied, and you back beside it. */
  leave = () => {
    const s = this.active;
    if (!s) return;
    if (s.gateway.leaveLines) this.run(s.gateway.leaveLines);
    const at = spotBeside(s);
    this.g.standAt(at.x, at.z, at.h);
    this.setActive(null);
    this.g.toast(this.line(s, s.gateway.saysOut));
  };

  /** Gripen!, a knock-out or R: the mode ends where you are put. */
  end() {
    const s = this.active;
    if (!s) return;
    this.setActive(null);
    this.g.toast(s.gateway.saysEnded, 3);
  }

  /** A few times a second: a lab gateway's way in, once the page is back from its reload and the lab's code is in. */
  update() {
    const s = this.pending,
      lab = s?.gateway.lab;
    if (!s || !this.g.game.started || (lab && !this.g.labLoaded(lab))) return;
    this.pending = null;
    this.g.forgetPending();
    this.markSeen(lab);
    this.enter(s);
  }

  private open(s: GatewaySite) {
    const { gateway } = s,
      { lab } = gateway;
    if (!lab || (this.g.labOn(lab) && this.seen().includes(lab))) return this.enter(s);
    const reloads = !this.g.labOn(lab);
    this.g.openMenu(
      NOTICE,
      gateway.name + ' is an experiment',
      [
        ['ok', reloads ? 'Load and try it' : 'Try it'],
        ['no', 'Not now'],
      ],
      k => {
        if (k !== 'ok') return;
        if (!reloads) {
          this.markSeen(lab);
          this.enter(s);
          return;
        }
        // the plate stays up, with nothing to press, so a second tap can't race the first reload
        this.g.openMenu(NOTICE, 'Loading the page again…', [], () => {});
        this.g.reloadWith(lab, gateway.id);
      },
      () => this.near() === s,
      'It may break or change before it’s done.' +
        (reloads
          ? ' The page loads again to switch it on: you start here, on foot, and your car, money and stars start over.'
          : ''),
    );
  }

  private enter(s: GatewaySite) {
    if (this.active && this.active !== s) this.setActive(null); // one mode at a time: the new one's lines set you up
    const stopped = this.run(s.gateway.lines);
    if (stopped) {
      this.g.toast(stopped, 2.5);
      return;
    }
    this.setActive(s);
    this.g.toast(this.line(s, s.gateway.saysIn), 3.5);
  }

  /** Runs console lines as a key press; the refusal's text if one stopped them, else null. */
  private run(lines: string): string | null {
    for (const r of this.g.commands.executeLines(lines, SOURCE)) if (!r.outcome.ok) return r.outcome.text;
    return null;
  }

  private setActive(s: GatewaySite | null) {
    this.active = s;
    const name = s?.gateway.name ?? null;
    this.g.modeNow.name = name;
    this.g.plate.hidden = !name;
    this.g.plate.textContent = name ?? '';
  }

  private line(s: GatewaySite, lines: readonly string[]) {
    const n = this.said.get(s.gateway.id + lines[0]) ?? 0;
    this.said.set(s.gateway.id + lines[0], n + 1);
    return lines[n % lines.length]!;
  }

  // the experiments whose notice has been said in this browser: reading or writing storage may throw (blocked site data)
  private seen(): string[] {
    try {
      const v: unknown = JSON.parse(this.g.storage().getItem(SEEN_KEY) ?? '[]');
      return Array.isArray(v) ? v.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  private markSeen(lab: string | undefined) {
    if (!lab) return;
    const seen = this.seen();
    if (seen.includes(lab)) return;
    try {
      this.g.storage().setItem(SEEN_KEY, JSON.stringify([...seen, lab]));
    } catch {
      // not kept: the notice says it again next time
    }
  }
}
