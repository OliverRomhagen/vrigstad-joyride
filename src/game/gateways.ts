// Gateways (#2211): E at a gateway switches you into its mode, and E there again, or the Play tab's Leave, takes you out,
// back beside it, unless the police are after you. A lab gateway says first that its mode is an experiment: once per experiment while the lab is on, and
// every time while it's off, as the page then loads again with the lab on and runs the way in once its code is in. Gripen!,
// a knock-out or going back to Torget ends the mode where you are. A gateway with a note pinned up at it (Gunnar's
// notice at Torget, #2677) opens the note to read first, and the note's button is its way in. The gateways themselves are plain data in
// sim/gateways.ts; this is the page side: the prompt, the notice, the reload and the mode's plate. A panel gateway (the
// safehouse's wardrobe, #2217) only opens a panel: its lines run, after the same notice, and that is all. One indoors is
// reached only from inside its house, where E is Go outside, so it is the prompt's B instead.
import type { CallSource, Commands } from './commands';
import { type Mark, MarkPurpose, type Offer, type PromptNote, PromptNoteKind } from './interactions';
import type { MenuPlate } from './menu';
import { MenuKey } from './menu-key';
import { LAB_TAB_TITLE } from './menu-tab';
import type { ModeNow } from './menu-tabs.svelte';
import type { NoteAction } from './note-screen.svelte';
import {
  GATEWAY_REACH_M,
  type GatewaySite,
  gatewayMark,
  isMode,
  type ModeGateway,
  siteInReach,
  spotBeside,
} from './sim/gateways';
import { NOTES, type Note } from './sim/notes';
import type { GameState } from './state';

/** what a gateway's lines run as: E, the player's own key press, as `enter` at a car does */
const SOURCE: CallSource = 'input';
/** where the experiments a gateway's notice has said are kept, as a list of lab ids (localStorage) */
export const SEEN_KEY = 'gateway-labs-seen';
/** the notice's menu kind, which the menu plate reports */
const NOTICE = 'gateway';
/** a way in that waits (for the lab's code, or for the notice to close) is dropped once you are this far from where it was asked for (m) */
const PENDING_LEFT_M = 2 * GATEWAY_REACH_M;
/** what E runs at a gateway, and B at one indoors: the `gateway` command (action-offers.ts) */
const PRESS_LINE = 'gateway';
/** what takes you back into the house you stood in, after a reload for a gateway indoors: the door's own command */
const GO_INSIDE_LINE = 'hide';

/** A site whose gateway switches you into a mode. */
type ModeSite = GatewaySite & { readonly gateway: ModeGateway };
const isModeSite = (s: GatewaySite): s is ModeSite => isMode(s.gateway);

/** What the gateways read from the rest of the game. The getters are read when used. */
export interface GatewaysDeps {
  sites: readonly GatewaySite[];
  player: { readonly x: number; readonly z: number };
  game: Pick<GameState, 'started' | 'inCar'>;
  /** you are inside a safehouse: only a gateway indoors is in reach then */
  inside(): boolean;
  /** the police are after you: the Play tab's Leave would carry you out of a chase, as R would (#67) */
  wanted(): boolean;
  labOn(id: string): boolean;
  /** the lab's code has loaded and its mode can be set up (lab rc: the toys are out) */
  labLoaded(id: string): boolean;
  /** ?lab=multiplayer: in a room, a lab gateway shows only to a player who has its lab on, until a room's labs are the host's (#2212) */
  readonly inRoom: boolean;
  commands: Pick<Commands, 'executeLines'>;
  openMenu: MenuPlate['openMenu'];
  toast(msg: string, secs?: number): void;
  /** opens a note to read, with the way in as its button (note-screen.svelte.ts); false when it can't open now */
  readNote(note: Note, action: NoteAction): boolean;
  /** puts you at (x, z) on foot, facing h: out of any car first */
  standAt(x: number, z: number, h: number): void;
  /** loads the page again with the lab on, the gateway to run once it's back, and where you stand */
  reloadWith(lab: string, gateway: string): void;
  /** the gateway a lab gateway's reload carries (?gateway=), or null */
  pending: string | null;
  /** takes ?gateway= out of the address, so a reload doesn't run it again */
  forgetPending(): void;
  storage(): Pick<Storage, 'getItem' | 'setItem'>;
  /** whether a gateway's host is at it (Galne Gunnar goes home at night, gillet-host.ts): away, its E and its ring are gone. Every host is, without it */
  hostIn?(s: GatewaySite): boolean;
  /** the mode's plate on the HUD */
  plate: HTMLElement;
  /** what the Play tab's Leave row shows */
  modeNow: ModeNow;
}

/** The gateways in the village, and the mode you're in. */
export class Gateways {
  private readonly g: GatewaysDeps;
  private active: ModeSite | null = null;
  private pending: GatewaySite | null;
  /** where you stood when the pending way in was asked for (null after a reload until the game starts) */
  private pendingAt: { x: number; z: number } | null = null;
  /** how many times each gateway's lines have been said, so each comes in turn */
  private readonly said = new Map<string, number>();
  /** a lab gateway's reload is on its way: the plate says so until the page goes */
  private reloading = false;
  /** each site by its mark's id, for the marks asked about each frame */
  private readonly siteByMark: ReadonlyMap<string, GatewaySite>;

  constructor(g: GatewaysDeps) {
    this.g = g;
    this.siteByMark = new Map(g.sites.map(s => [gatewayMark(s), s]));
    this.pending = g.pending ? (g.sites.find(s => s.gateway.id === g.pending) ?? null) : null;
  }

  /** the id of the gateway whose mode you're in, or null */
  get on() {
    return this.active?.gateway.id ?? null;
  }

  /** Whether a gateway shows to you, its mark as well as its prompt: in a room, a lab's only with that lab on (#2212). */
  shows = (s: GatewaySite) => !(this.g.inRoom && s.gateway.lab && !this.g.labOn(s.gateway.lab));

  /** Whether a gateway's mark shows now, by its id: not while its host is away. A mark that isn't a gateway's always does. */
  markShown = (id: string) => {
    const s = this.siteByMark.get(id);
    return !s || this.hostHere(s);
  };

  private hostHere(s: GatewaySite) {
    return this.g.hostIn?.(s) ?? true;
  }

  /** Each gateway's mark that shows to you: a dashed violet ring where E is pressed. */
  get marks(): Mark[] {
    return this.g.sites
      .filter(s => !s.indoors && this.shows(s))
      .map(s => ({
        id: gatewayMark(s),
        purpose: MarkPurpose.GATEWAY,
        x: s.x,
        z: s.z,
        radiusM: GATEWAY_REACH_M,
      }));
  }

  /** The gateway E would use now: on foot, within reach, shown to you, and with its host at it. */
  near(): GatewaySite | null {
    const { game, player } = this.g;
    if (!game.started || game.inCar) return null;
    return siteInReach(this.g.sites, player.x, player.z, this.reachable);
  }

  // indoors or out as you are: from inside a house, only its own gateway; from the street, none indoors
  private readonly reachable = (s: GatewaySite) => !!s.indoors === this.g.inside() && this.shows(s) && this.hostHere(s);

  /** What E offers at a gateway (interactions.ts), or null away from one: in, or out of the mode it switched you into. */
  get offer(): Offer | null {
    const s = this.near();
    if (!s || s.indoors) return null; // indoors, E is the house's Go outside: the gateway is `second`
    const { gateway } = s,
      active = this.active,
      isIn = s === active;
    const { player } = this.g;
    return {
      label: isIn ? active.gateway.leave : gateway.note ? NOTES[gateway.note].readLabel : gateway.enter, // a note's: a reading verb
      run: PRESS_LINE,
      mark: gatewayMark(s),
      distM: Math.hypot(s.x - player.x, s.z - player.z),
      notes: gateway.lab && !isIn ? [{ kind: PromptNoteKind.TAG, text: LAB_TAB_TITLE }] : undefined,
    };
  }

  /** The prompt's B beside Go outside, at a gateway indoors (a safehouse's wardrobe), or null elsewhere. */
  get second(): PromptNote | null {
    const s = this.near();
    return s?.indoors ? { kind: PromptNoteKind.SECOND, label: s.gateway.enter, run: PRESS_LINE } : null;
  }

  /** E: in or out at the gateway in reach. False when none is, so E does what else is there. */
  press(): boolean {
    const s = this.near();
    if (!s) return false;
    if (s === this.active) this.leave();
    else if (s.gateway.note)
      this.g.readNote(NOTES[s.gateway.note], { label: s.gateway.enter, run: () => this.open(s) });
    else this.open(s);
    return true;
  }

  /** The Play tab's Leave, or E at the gateway: its mode's own things tidied, and you back beside it. */
  leave = () => {
    const s = this.active;
    if (!s) return;
    if (this.near() !== s && this.g.wanted()) {
      this.g.toast('Lose the police first.', 2.5);
      return;
    }
    // out of any car first, where the tidy-up lines can run (go rc refuses in one), then beside the gateway again, as
    // they may move you (go rc stands you behind the plane)
    const at = spotBeside(s);
    this.g.standAt(at.x, at.z, at.h);
    if (s.gateway.leaveLines) this.run(s.gateway.leaveLines);
    if (this.active === s) this.seeOut(); // unless its lines ended the mode, which saw you out already
  };

  /**
   * The mode was left from inside it, by its own way out (the arena's `arena off`, from a round's screen): you back
   * beside its gateway, and its goodbye, as its Leave does, without its lines run again.
   */
  seeOut() {
    const s = this.active;
    if (!s) return;
    const at = spotBeside(s); // after Leave's lines too, as they may move you (go rc stands you behind the plane)
    this.g.standAt(at.x, at.z, at.h);
    this.setActive(null);
    this.g.toast(this.line(s, this.away(s)?.out ?? s.gateway.saysOut));
  }

  /** Gripen!, a knock-out or R: the mode ends where you are put, with its host's laugh when you were caught, unless they're away. */
  end(caught = false) {
    const s = this.active;
    if (!s) return;
    this.setActive(null);
    if (caught) this.g.toast(this.away(s)?.ended ?? s.gateway.saysEnded, 3);
  }

  /** what a gateway says instead while its host is away, so nobody absent sees you off; null while they're in */
  private away(s: ModeSite) {
    return this.hostHere(s) ? null : (s.gateway.saysAway ?? null);
  }

  /**
   * A few times a second: a lab gateway's way in, once the page is back from its reload and the lab's code is in, or
   * once its notice has closed. Dropped if you walked off from where it was asked for meanwhile.
   */
  update() {
    const s = this.pending,
      lab = s?.gateway.lab;
    if (!s || !this.g.game.started) return;
    const { player } = this.g;
    // where it was asked for, or after a reload, where you start: the way in runs wherever that is. Only a reload's has no spot yet
    const reloaded = !this.pendingAt;
    this.pendingAt ??= { x: player.x, z: player.z };
    const left = Math.hypot(this.pendingAt.x - player.x, this.pendingAt.z - player.z) > PENDING_LEFT_M;
    if (!left && lab && !this.g.labLoaded(lab)) return;
    this.pending = this.pendingAt = null;
    this.g.forgetPending();
    if (left) return; // walked off while the lab's code was on its way: not sent back to the gateway
    this.markSeen(lab);
    // the reload started you on the house's door ring, outside: back in first, as you were when you asked. Not on a
    // wait without a reload, where Go outside was yours to choose
    if (s.indoors && !this.g.inside()) {
      if (!reloaded) return;
      const stopped = this.run(GO_INSIDE_LINE);
      if (stopped) return this.g.toast(stopped, 2.5);
      if (!this.g.inside()) return; // a police car sees the door: the house said why, and the picker stays shut
    }
    this.enter(s);
  }

  private open(s: GatewaySite) {
    if (this.reloading) return this.sayReloading();
    if (this.pending === s) return; // already on its way in, at the next update: no second notice over it
    const { gateway } = s,
      { lab } = gateway;
    if (!lab) return this.enter(s);
    if (this.g.labOn(lab) && this.seen().includes(lab)) {
      // its code may still be on its way: entered by the next update once it is in, as after a reload
      if (!this.g.labLoaded(lab)) this.wait(s);
      else this.enter(s);
      return;
    }
    const reloads = !this.g.labOn(lab);
    this.g.openMenu(
      NOTICE,
      gateway.name + ' is an experiment',
      [
        [MenuKey.OK, reloads ? 'Load and try it' : 'Try it'],
        [MenuKey.NO, 'Not now'],
      ],
      k => {
        if (k !== MenuKey.OK) return;
        if (!reloads) {
          // entered by the next update, as the menu plate closes this notice only after its pick: a screen the mode
          // opens (rc setup) would be refused while it is open
          this.wait(s);
          return;
        }
        this.reloading = true;
        this.sayReloading();
        this.g.reloadWith(lab, gateway.id);
      },
      () => this.near() === s,
      'It may break or change before it’s done.' +
        (reloads
          ? ' The page loads again to switch it on: you start here, on foot, and your car, money and stars start over.'
          : ''),
    );
  }

  // a way in for the next update to run, from where you stand now
  private wait(s: GatewaySite) {
    this.pending = s;
    this.pendingAt = { x: this.g.player.x, z: this.g.player.z };
  }

  // nothing to press: Esc or E closes it, and E at the gateway brings it back rather than a second reload
  private sayReloading() {
    this.g.openMenu(NOTICE, 'Loading the page again…', [], () => {});
  }

  private enter(s: GatewaySite) {
    if (!isModeSite(s)) {
      // a panel: its lines open it, and a mode you're in goes on behind it
      const stopped = this.run(s.gateway.lines);
      if (stopped) this.g.toast(stopped.split('\n').at(-1)!, 2.5);
      return;
    }
    // one mode at a time: the last one's own things tidied first (the RC toys handed back), then the new one's lines set
    // you up
    const was = this.active;
    if (was && was !== s) {
      this.setActive(null); // first, so lines that end the mode from inside it (arena off) don't see you out to it
      if (was.gateway.leaveLines) this.run(was.gateway.leaveLines);
    }
    const stopped = this.run(s.gateway.lines);
    if (stopped) {
      this.g.toast(stopped.split('\n').at(-1)!, 2.5); // a macro's refusal carries its log: the last line says why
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

  private setActive(s: ModeSite | null) {
    this.active = s;
    const name = s?.gateway.name ?? null;
    this.g.modeNow.name = name;
    this.g.plate.hidden = !name;
    this.g.plate.textContent = name ?? '';
  }

  private line(s: ModeSite, lines: readonly string[]) {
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
