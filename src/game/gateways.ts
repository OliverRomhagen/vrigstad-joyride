// Gateways (#2211): E at a gateway switches you into its mode, and E there again, or the Play tab's Leave, takes you out,
// back beside it, unless the police are after you. A lab gateway says first that its mode is an experiment: once per experiment while the lab is on, and
// every time while it's off, as the page then loads again with the lab on and runs the way in once its code is in. Gripen!,
// a knock-out or going back to Torget ends the mode where you are. A try gateway, which has no mode, shows only while its
// lab is off: its notice and reload, then its line once the lab's code is in. A gateway with a note pinned up at it (Gunnar's
// notice at Torget, #2677) opens the note to read first, and the note's button is its way in. The gateways themselves are plain data in
// sim/gateways.ts; this is the page side: the prompt, the notice, the reload and the mode's plate. A panel gateway (the
// salon's closet, #2925) only opens a panel: its lines run, after the same notice, and that is all.
// A gateway is one way into a mode: its macro, from ?mode= or the console, is another (#2220), and shows the same plate.
import { BUILT_IN_MACROS } from './built-in-macros';
import type { CallSource, Commands } from './commands';
import { type Mark, MarkPurpose, type Offer, PromptNoteKind } from './interactions';
import type { MenuPlate } from './menu';
import { MenuKey } from './menu-key';
import { LAB_TAB_TITLE } from './menu-tab';
import type { ModeNow } from './menu-tabs.svelte';
import type { NoteAction } from './note-screen.svelte';
import {
  GATEWAY_REACH_M,
  GatewayKind,
  type GatewaySite,
  gatewayMark,
  hasMode,
  type ModeGateway,
  siteInReach,
  siteReachM,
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
/**
 * a mode's way in that waits (for the lab's code, or for the notice to close) is dropped once you are this far from where
 * it was asked for (m). A panel's is dropped once you are out of its site's reach (`atPanel`), as it only opens there
 */
const PENDING_LEFT_M = 2 * GATEWAY_REACH_M;
/** how long the toast says a mode's code is still on its way, or failed (s) */
const LOADING_TOAST_S = 2.5;
const FAILED_TOAST_S = 4;
/**
 * how far a lab gateway's reload can move you from where you pressed E (m): its `?at=` rounds x and z to 0.1 m
 * (`atParam`, sim/coords.ts), at most half a 0.1 m square's diagonal, about 0.07 m, here rounded up
 */
const AT_ROUNDING_M = 0.1;
/**
 * what leaving a mode with no gateway says: no title in it, which reads oddly mid-sentence ("You've left Horn.") and is
 * on the plate anyway. Getting caught in one says nothing, as Gripen! says it all
 */
const NO_GATEWAY_OUT = 'Back in the village.';
/** what E runs at a gateway: the `gateway` command (action-offers.ts) */
const PRESS_LINE = 'gateway';

/**
 * A panel opens only at its site: a ?gateway= link with no ?at= starts you at Torget, and no macro moves you to a panel.
 * Its reach allows for the reload's rounded spot, so E at the ring's very edge still opens it once the page is back.
 */
const atPanel = (s: GatewaySite, x: number, z: number) =>
  siteInReach([{ ...s, reachM: siteReachM(s) + AT_ROUNDING_M }], x, z) !== null;

/** A gateway with a mode, where it stands: the one you can be in. */
type ModeSite = GatewaySite & { readonly gateway: ModeGateway };
const siteHasMode = (s: GatewaySite): s is ModeSite => hasMode(s.gateway);

/** What the gateways read from the rest of the game. The getters are read when used. */
export interface GatewaysDeps {
  sites: readonly GatewaySite[];
  player: { readonly x: number; readonly z: number; readonly h: number };
  game: Pick<GameState, 'started' | 'ride'>;
  /** the police are after you: the Play tab's Leave would carry you out of a chase, as R would (#67) */
  wanted(): boolean;
  labOn(id: string): boolean;
  /** the code a gateway's mode needs has loaded and it can be set up (the RC toys and their challenges, the donut round) */
  modeLoaded(gateway: string): boolean;
  /** the download of that code failed, so it never loads before a reload: E says so instead of waiting. None does, without it */
  modeFailed?(gateway: string): boolean;
  /** why a panel's lines would be refused now (the wand out), from its command's own rule, asked before E turns you to face its way; none is, without it */
  panelRefusal?(gateway: string): string | null;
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

/** The mode you're in. */
interface Mode {
  /** which mode it is: its gateway's id (or the gateway's whose mode it shares), or with none its macro's name (`police-chase`) */
  id: string;
  /** what the HUD's plate and the Play tab's Leave row show ('Police chase') */
  title: string;
  /** its gateway, which Leave puts you back beside; a mode with none leaves you where you are */
  site: ModeSite | null;
  leaveLines?: string;
  /** a mode with no gateway: what Gripen!, a knock-out or R tidies, the stars already cleared (police-chase's god mode off) */
  endLines?: string;
  saysOut: readonly string[];
  saysEnded: string;
}

const siteMode = (site: ModeSite): Mode => {
  const { id, modeOf, name, leaveLines, saysOut, saysEnded } = site.gateway;
  return { id: modeOf ?? id, title: name, site, leaveLines, saysOut, saysEnded };
};

/** The gateways in the village, and the mode you're in. */
export class Gateways {
  private readonly g: GatewaysDeps;
  private active: Mode | null = null;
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
    return this.active?.site?.gateway.id ?? null;
  }

  /**
   * Whether a gateway shows to you, its mark as well as its prompt: in a room, a lab's only with that lab on (#2212), and
   * a try gateway only with its lab off, so never in a room.
   */
  shows = (s: GatewaySite) => {
    const { lab } = s.gateway;
    if (!lab) return true;
    if (s.gateway.kind === GatewayKind.TRY) return !this.g.inRoom && !this.g.labOn(lab);
    return !this.g.inRoom || this.g.labOn(lab);
  };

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
    return this.g.sites.filter(this.shows).map(s => ({
      id: gatewayMark(s),
      purpose: MarkPurpose.GATEWAY,
      x: s.x,
      z: s.z,
      radiusM: siteReachM(s),
    }));
  }

  /** The gateway E would use now: on foot, within reach, shown to you, and with its host at it. */
  near(): GatewaySite | null {
    const { game, player } = this.g;
    if (!game.started || game.ride) return null;
    return siteInReach(this.g.sites, player.x, player.z, this.reachable);
  }

  private readonly reachable = (s: GatewaySite) => this.shows(s) && this.hostHere(s);

  /** What E offers at a gateway (interactions.ts), or null away from one: in, or out of the mode it switched you into. */
  get offer(): Offer | null {
    const s = this.near();
    if (!s) return null;
    const { gateway } = s,
      isIn = s === this.active?.site;
    const { player } = this.g;
    return {
      // only a mode's gateway is ever the one you're in
      label: !hasMode(gateway)
        ? gateway.enter
        : isIn
          ? gateway.leave
          : gateway.note
            ? NOTES[gateway.note].readLabel // a note's: a reading verb
            : gateway.enter,
      run: PRESS_LINE,
      mark: gatewayMark(s),
      distM: Math.hypot(s.x - player.x, s.z - player.z),
      notes: gateway.lab && !isIn ? [{ kind: PromptNoteKind.TAG, text: LAB_TAB_TITLE }] : undefined,
    };
  }

  /** E: in or out at the gateway in reach. False when none is, so E does what else is there. */
  press(): boolean {
    const s = this.near();
    if (!s) return false;
    if (s === this.active?.site) this.leave();
    else if (hasMode(s.gateway) && s.gateway.note)
      this.g.readNote(NOTES[s.gateway.note], { label: s.gateway.enter, run: () => this.open(s) });
    else this.open(s);
    return true;
  }

  /** The Play tab's Leave, or E at the gateway: its mode's own things tidied, and you back beside its gateway, if any. */
  leave = () => {
    const mode = this.active;
    if (!mode) return;
    const { site } = mode;
    if (site && this.near() !== site && this.g.wanted()) {
      this.g.toast('Lose the police first.', 2.5);
      return;
    }
    this.tidy(mode);
    if (this.active === mode) this.seeOut(); // unless its lines ended the mode, which saw you out already
  };

  /**
   * The mode was left from inside it, by its own way out (the arena's `arena off`, from a round's screen): you back
   * beside its gateway, if any, and its goodbye, as its Leave does, without its lines run again.
   */
  seeOut() {
    const mode = this.active;
    if (!mode) return;
    this.standBeside(mode.site); // after Leave's lines too, as they may move you (the arena's take you out of its room)
    this.setActive(null);
    this.g.toast(this.line(mode, this.away(mode)?.out ?? mode.saysOut));
  }

  /**
   * Gripen!, a knock-out or R: the mode ends where you are put, with its host's laugh when you were caught, unless
   * they're away. Walking off from a mode that is kept near a place ends it the same way. A mode with no gateway is
   * tidied here by its end lines (police-chase's god mode off), as nothing else of it would; not its leave lines, as
   * this runs inside the bust or the respawn, which clear the stars themselves.
   */
  end(caught = false) {
    const mode = this.active;
    if (!mode) return;
    this.setActive(null);
    if (!mode.site && mode.endLines) this.run(mode.endLines);
    if (caught && mode.site) this.g.toast(this.away(mode)?.ended ?? mode.saysEnded, 3);
  }

  /** what a gateway says instead while its host is away, so nobody absent sees you off; null while they're in */
  private away({ site }: Mode) {
    return !site || this.hostHere(site) ? null : (site.gateway.saysAway ?? null);
  }

  /** A mode's macro is about to set it up: the one you were in is tidied first, unless it's at the same gateway. */
  entering(name: string) {
    const next = this.modeOf(name);
    if (next) this.tidyFor(next);
  }

  /**
   * A mode's macro stopped at a refused line after others had run: what they set up taken down again, as a refused way
   * in at a gateway is, so no half a mode stays on with no plate to Leave it by. The mode you're in is left alone.
   */
  refused(name: string) {
    const mode = this.modeOf(name);
    if (!mode || mode.id === this.active?.id) return;
    if (mode.site) this.tidy(mode);
    else if (mode.endLines) this.run(mode.endLines); // not its leave lines: the stars it would clear may be your own
  }

  /** A mode's macro set it up: the one you're in kept when it's the same, so Leave still takes you back the way you came in. */
  entered(name: string) {
    const mode = this.modeOf(name);
    if (mode && mode.id !== this.active?.id) this.setActive(mode);
  }

  // the mode a showcase macro sets up, or null for any other macro
  private modeOf(name: string): Mode | null {
    const macro = BUILT_IN_MACROS.find(m => m.name === name && m.showcase);
    if (!macro) return null;
    const site = this.g.sites.find(
      (s): s is ModeSite => siteHasMode(s) && (s.gateway.id === name || !!s.gateway.modes?.includes(name)),
    );
    if (site) return siteMode(site);
    const title = macro.title ?? name;
    return {
      id: name,
      title,
      site: null,
      leaveLines: macro.leaveLines,
      endLines: macro.endLines,
      saysOut: [NO_GATEWAY_OUT],
      saysEnded: NO_GATEWAY_OUT,
    };
  }

  // one mode at a time: the last one's own things tidied before the next sets you up; by id, as two modes can share a
  // title (garage and bike-garage are both Plåt-Pelle's garage)
  private tidyFor(next: Mode) {
    const was = this.active;
    if (!was || was.id === next.id) return;
    this.setActive(null); // first, so lines that end the mode from inside it (arena off) don't see you out to it
    // where you are on foot, as the next mode's lines may be refused and leave you there; from a car beside its gateway,
    // where they can run (`macro horn` in a car while the RC toys are out)
    this.tidy(was, this.g.game.ride !== null);
  }

  // a mode's own things tidied by its leave lines; `beside`: stood in front of its gateway first, which gets you out of
  // any car, where they can run (a line may refuse in one)
  private tidy(mode: Mode, beside = true) {
    if (beside) this.standBeside(mode.site);
    if (mode.leaveLines) this.run(mode.leaveLines);
  }

  // on foot in front of the gateway, facing it, as `standAt` gets you out of any car; nowhere for a mode with none
  private standBeside(site: GatewaySite | null) {
    if (!site) return;
    const at = spotBeside(site);
    this.g.standAt(at.x, at.z, at.h);
  }

  /**
   * A few times a second: a gateway's way in, once its mode's code is in (a lab's after the page is back from its
   * reload), or once its notice has closed. Dropped if you walked off from where it was asked for meanwhile (a panel:
   * from its site). Also ends a mode you have gone too far from (`keptWithin`).
   */
  update() {
    const kept = this.active?.site?.gateway.keptWithin,
      you = this.g.game.ride ?? this.g.player;
    if (kept && Math.hypot(you.x - kept.x, you.z - kept.z) > kept.radiusM) this.end(true);
    const s = this.pending,
      lab = s?.gateway.lab;
    if (!s || !this.g.game.started) return;
    const { player } = this.g;
    // where it was asked for, or after a reload, where you start: the way in runs wherever that is
    this.pendingAt ??= { x: player.x, z: player.z };
    const left =
      s.gateway.kind === GatewayKind.PANEL
        ? !atPanel(s, player.x, player.z)
        : Math.hypot(this.pendingAt.x - player.x, this.pendingAt.z - player.z) > PENDING_LEFT_M;
    const loaded = !left && this.g.modeLoaded(s.gateway.id),
      failed = !left && !loaded && this.failed(s);
    if (!left && !loaded && !failed) return;
    this.pending = this.pendingAt = null;
    this.g.forgetPending();
    if (failed) return this.sayFailed(s); // its download failed meanwhile: said once, and no longer waited for
    if (left) return; // walked off while the lab's code was on its way: not sent back to the gateway
    this.markSeen(lab);
    this.enter(s);
  }

  private open(s: GatewaySite) {
    if (this.reloading) return this.sayReloading();
    if (this.pending === s) {
      // already on its way in, at the next update: no second notice over it, only a word that it still loads
      if (!this.g.modeLoaded(s.gateway.id)) this.sayLoading(s);
      return;
    }
    const { gateway } = s,
      { lab } = gateway;
    if (!lab || (this.g.labOn(lab) && this.seen().includes(lab))) {
      // its code may still be on its way (as after a lab's reload): entered by the next update once it is in
      if (this.g.modeLoaded(gateway.id)) this.enter(s);
      else if (this.failed(s)) this.sayFailed(s);
      else {
        this.wait(s);
        this.sayLoading(s);
      }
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

  private failed(s: GatewaySite) {
    return this.g.modeFailed?.(s.gateway.id) ?? false;
  }

  private sayLoading(s: GatewaySite) {
    this.g.toast(s.gateway.saysLoading ?? `Loading ${s.gateway.name}…`, LOADING_TOAST_S);
  }

  private sayFailed(s: GatewaySite) {
    this.g.toast(
      s.gateway.saysFailed ?? `${s.gateway.name} didn't load. Reload the page to try again.`,
      FAILED_TOAST_S,
    );
  }

  // nothing to press: Esc or E closes it, and E at the gateway brings it back rather than a second reload
  private sayReloading() {
    this.g.openMenu(NOTICE, 'Loading the page again…', [], () => {});
  }

  private enter(s: GatewaySite) {
    if (!siteHasMode(s)) {
      const { gateway } = s;
      if (gateway.kind === GatewayKind.TRY) {
        this.g.toast(gateway.says, 3.5); // its lab is on now: nothing to go into, only what there is to try
        return;
      }
      // a panel: its lines open it, and a mode you're in goes on behind it. You turn the way the site faces first, your
      // back to what it opens (the salon’s closet), as the panel's camera stands in front of you: facing it, the camera would be in its doors
      const { x, z } = this.g.player;
      if (!atPanel(s, x, z)) return;
      // refused, you stay as you were: not turned from it, nor taken off a bike, for nothing
      const why = this.g.panelRefusal?.(gateway.id);
      if (why) {
        this.g.toast(why, 2.5);
        return;
      }
      this.g.standAt(x, z, s.h);
      const stopped = this.run(gateway.lines);
      if (stopped) this.g.toast(stopped.split('\n').at(-1)!, 2.5);
      return;
    }
    const mode = siteMode(s);
    const riding = this.g.game.ride !== null;
    const { x, z, h } = this.g.player;
    this.tidyFor(mode); // the RC toys handed back, say, before the new one's lines set you up
    // on foot, back at this gateway if the last mode's lines moved you (go rc puts you behind the plane), as this one's
    // may be refused and leave you there. Only here: from the console, where they put you is right (arena off takes
    // you out of the training room, which is far off the map)
    const { player } = this.g;
    if (!riding && (player.x !== x || player.z !== z)) this.g.standAt(x, z, h);
    const before = this.active;
    const stopped = this.run(s.gateway.lines);
    if (stopped) {
      // a mode's macro among the lines may have set it up before a later line was refused (macro arena, then arena
      // setup): taken down again, back beside this gateway, so a refused way in leaves no mode on
      const half = this.active;
      if (half && half.id !== before?.id) {
        this.setActive(null);
        this.tidy({ ...half, site: s });
      }
      this.g.toast(stopped.split('\n').at(-1)!, 2.5); // a macro's refusal carries its log: the last line says why
      return;
    }
    this.setActive(mode);
    this.g.toast(this.line(mode, s.gateway.saysIn), 3.5);
  }

  /** Runs console lines as a key press; the refusal's text if one stopped them, else null. */
  private run(lines: string): string | null {
    for (const r of this.g.commands.executeLines(lines, SOURCE)) if (!r.outcome.ok) return r.outcome.text;
    return null;
  }

  private setActive(mode: Mode | null) {
    this.active = mode;
    const title = mode?.title ?? null;
    this.g.modeNow.name = title;
    this.g.plate.hidden = !title;
    this.g.plate.textContent = title ?? '';
  }

  private line(mode: Mode, lines: readonly string[]) {
    const n = this.said.get(mode.id + lines[0]) ?? 0;
    this.said.set(mode.id + lines[0], n + 1);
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
