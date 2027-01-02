// HUD: toasts, the clock, wanted stars, the health and damage bars, the minimap and the street sign. DOM over the canvas.
// Moved from src/game/main.ts (#177); main.ts passes in what the HUD reads from the rest of the game.
import type { Label } from '#world/data';
import { RoadNetwork, type Point as RoutePoint } from '#world/roads';
import { CarMode } from './cars';
import { clockText, type DayClock, hudMinute } from './day-cycle';
import { fmtKr } from './economy';
import { LOW_HP } from './health';
import { type HurtFlash, NO_HURT_FLASH, nextHurtFlash } from './hurt-flash';
import { MARK_COLOUR, MarkPurpose } from './interactions';
import { carShown, type LayersShown, MinimapLayer, placeShown } from './minimap-layers';
import { COARSE_POINTER, type RimButtons, rimPinShare, ringPxOfMap } from './minimap-rim';
import { MapPlaceKind, PlaceKind } from './places';
import { MAX_STARS } from './police';
import type { RouteGuide } from './route-guide';
import { dropHeldToast, type HeldToast, holdRunningToast, holdToast, nextHeldToast } from './sim/held-toasts';
import { toastSecsFor } from './sim/toast-secs';
import type { VehicleSpec } from './sim/vehicle-spec';
import { LIMIT_AMBER } from './ui/toy-gauges.svelte';
import { minimapOffset, type Waypoint } from './waypoint';

const ROUTE_DASH = [6, 5]; // the route's dashes, as setLineDash takes them (px)
const NO_DASH: number[] = [];
const _from: RoutePoint = [0, 0]; // scratch: where the player is, for the route guide
const _wpOffset = { dx: 0, dz: 0, onRim: false }; // scratch: where the waypoint sits on the minimap
const MINI_R = 210; // the minimap shows this far around the player (m), at zoom 1
const PIN_SHARE = 0.88; // a mark past the minimap's rim is pinned this far out (a share of its radius), nearer in under the ring's buttons
const SAFE_MARK_PX = 13.5; // a pinned mark's half size (canvas px, with its edge): the safehouse's roof, the largest
const WAYPOINT_MARK_PX = 11.5; // the waypoint's diamond, with its edge
const REACH_VIEW_K = 1.12; // steering a toy, it shows at least this much more than the remote's range, so at zoom 1 you stay in view
const REACH_FOG = 'rgba(12, 16, 14, 0.48)'; // past the remote's range: the ground dimmed, the marks' dark edges still read over it
const REACH_CLEAR = 'rgba(12, 16, 14, 0)';
const YOU_RING_R = 5; // you, standing with the remote while the arrow is the toy you steer, a ring (px): hollow, so it isn't the kiosk's filled circle
const YOU_COLOUR = '#f2c230'; // your arrow, and your ring while the arrow is the toy you steer: both are yours
const REACH_ZOOM_S = 0.12; // s the view takes to settle on a new radius or centre, as you take or put down a remote or zoom (about 0.3 s to the eye)
const SNAP_M = 0.5; // m from its target the view radius just takes it
const SNAP_SHARE = 0.01; // this near the toy, or you, the view's centre just takes it
const TOAST_FADE_S = 0.3; // a toast fades out over its last this many seconds
const BAD_DAMAGE = 50; // the damage bar turns red from this much car damage (0–100)
const MARK_EDGE = '#1a1a14'; // the dark edge round every mark, so it reads over the painted ground
const OSTKAKA_GREEN = '#5fd38a'; // the slice's top: the soft heal green of an ostkaka's pickup glow, never red, which means danger
const OSTKAKA_CREAM = '#f4e3b8'; // the cake
const OSTKAKA_R = 9; // the slice's length, tip to crust (px on the minimap)
const OSTKAKA_HALF_ANGLE = 0.6; // half the slice's angle (rad): about 70° in all, a wedge, not a dot as the kiosk's is
const SLICE_TIP_DY = OSTKAKA_R / 2; // the tip sits this far below the spot, so the slice is centred on it (px)
const NO_POINTS: readonly Point[] = [];

type Point = { x: number; z: number };

/** What the HUD reads from the rest of the game. The getters are read when used, so main.ts can declare those later. */
export interface HudDeps {
  $(id: string): HTMLElement;
  ground: HTMLCanvasElement; // the painted ground texture the minimap is cut from
  Px(x: number): number; // world x (m) to a pixel column on `ground`
  Pz(z: number): number; // world z (m) to a pixel row on `ground`
  K: number; // pixels of `ground` per metre
  paintOverWater(ctx: CanvasRenderingContext2D): void; // what `ground` leaves out over water: the roads under the bridges and the jetties, in world metres
  roads: Pick<RoadNetwork, 'nearestRoad' | 'lines'>;
  labels: readonly Label[];
  /** every car; an RC toy (`T.toy`) isn't drawn, as the minimap shows cars, not toys */
  cars: readonly (Point & { mode: CarMode; T: Pick<VehicleSpec, 'toy'> })[];
  places: readonly (Point & { kind: MapPlaceKind })[];
  /** which of the minimap's layers are on (minimap-layers.ts): it draws a kind only while its layer is on */
  readonly layers: Readonly<LayersShown>;
  /** the ostkaka lying in the village, if any; read every frame, so a getter can pass a list that shrinks as they're picked up */
  readonly ostkaka?: readonly Point[];
  readonly stars: number;
  readonly pcar: unknown; // the player's car, which the minimap leaves out
  readonly canChangeView: boolean; // the player is in a car with a seat to look from, where V and the View button switch to it
  readonly blink: boolean; // the police lights' phase, so the minimap blinks with them
  readonly kr: number; // in your wallet: the plate follows it, so nothing that spends has to redraw it
  readonly clock: Readonly<DayClock>; // the time of day, which the clock plate follows
  readonly waypoint: Pick<Waypoint, 'current' | 'version'>; // the spot the player set on the map; the minimap leads to it
  readonly inCar: boolean; // the route follows the streets a car may drive, not the paths a walker takes
  readonly guide: Pick<RouteGuide, 'update'>; // the way along the roads to the waypoint, planned again as needed
  readonly paused: boolean; // a screen pauses the game: toasts raised then wait for it to close (sim/held-toasts.ts)
  readonly titleCardUp: boolean; // held toasts wait for it too, so they don't show over Gripen!
  /**
   * While you steer an RC toy: round you (x, z), how far its remote reaches and where its signal starts to break up (m),
   * and where the toy is and its heading. The minimap follows the toy, whose arrow it draws, with you as a ring; it
   * zooms out to take the range in, and darkens past it, as fog over what it can't reach. Null otherwise.
   */
  readonly toyReach?: {
    readonly x: number;
    readonly z: number;
    readonly rangeM: number;
    readonly fadeM: number;
    readonly toyX: number;
    readonly toyZ: number;
    readonly toyH: number;
  } | null;
  /** how close the minimap shows (the `minimap-zoom` setting): its radius is divided by it */
  readonly minimapZoom: number;
}

/** The HUD drawn over the canvas: shows toasts, the wanted stars, the health and damage bars, the minimap, the street sign and the clock. */
export class Hud {
  private readonly g: HudDeps;
  private readonly mctx: CanvasRenderingContext2D;
  private readonly MW: number; // minimap side (px)
  private toastT = 0; // s until the toast hides
  private viewR = MINI_R; // m the minimap shows round its centre now, easing to what the zoom and a remote's range need
  private toyShare = 0; // where the minimap's centre is between you (0) and the toy you steer (1), easing as you take or put down a remote
  private readonly lastToy = { dx: 0, dz: 0 }; // where the toy was from you when last steered: the view eases back to you from there
  private readonly centre = { x: 0, z: 0 }; // the point the minimap is centred on now
  private viewAt = 0; // ms of the last minimap drawn, for the easing
  private readonly rim: RimButtons = { ringShare: 1, pxShare: 0, forFinger: false }; // the ring's buttons, measured as the minimap resizes
  private fog: CanvasGradient | null = null; // the fog past a remote's range, made round (0, 0), and the radii (px) it was made for
  private readonly fogKey = [0, 0];
  private fingerPointer: MediaQueryList | null = null; // a coarse pointer, for which the ring's buttons sit further apart
  private calmMotion: MediaQueryList | null = null; // prefers-reduced-motion: the view takes a new radius at once
  private readonly held: HeldToast[] = []; // raised while paused, shown in turn once the game runs
  private shownMsg: string | null = null; // the timed toast on screen, kept again if one raised while paused covers it
  private toastN = 0; // toasts that replaced the plate at once, not held (toastsShownAtOnce)
  private saidN = 0; // counts toasts, so a frame's late write for screen readers says only the newest
  private spokenN = 0; // the same for `say`, which has a region of its own, so a toast and a line in one frame are both read
  private clockS = 0; // the game clock (s) the route plans against, so it can replan every few seconds
  private shownKr = Number.NaN; // what the money plate shows; NaN until the first draw
  private shownMinute = -1; // what the clock plate shows; -1 until the first draw
  private hurtFlash: HurtFlash = NO_HURT_FLASH; // the red hurt flash last started (ms, performance.now)
  /** the street or place the sign shows, for the menu's Play tab (#1471) */
  street = 'Vrigstad';

  constructor(g: HudDeps) {
    this.g = g;
    const mini = g.$('mini') as HTMLCanvasElement;
    this.mctx = mini.getContext('2d') as CanvasRenderingContext2D;
    this.MW = mini.width;
    const win = mini.ownerDocument.defaultView;
    if (win?.ResizeObserver) new win.ResizeObserver(() => this.measureRim(mini)).observe(mini);
    this.fingerPointer = win?.matchMedia(COARSE_POINTER) ?? null; // a tablet's pointer can change without a resize
    this.fingerPointer?.addEventListener('change', () => this.measureRim(mini));
    this.drawKr();
    this.drawClock();
  }

  /** how many toasts have replaced the plate at once, not held to wait their turn: the star's toast gives way to one shown after the star in its step (wanted-reactions.ts) */
  get toastsShownAtOnce() {
    return this.toastN;
  }

  // the ring's buttons in shares of the map's radius, for the marks pinned to its rim: the minimap is drawn narrower on
  // a phone, which only CSS knows. Read as it resizes, never in a frame
  private measureRim(mini: HTMLElement) {
    const r = mini.clientWidth / 2; // the map's radius on the page (CSS px), inside the ring
    if (!r) return;
    this.rim.ringShare = ringPxOfMap(r) / r;
    this.rim.pxShare = 1 / r;
    this.rim.forFinger = !!this.fingerPointer?.matches; // as MinimapRimButton.svelte places them
  }

  /** whether a toast is showing */
  get toasting() {
    return this.toastT > 0;
  }

  /** Shows `msg` for `secs`, or for as long as it takes to read (toastSecsFor). cls 'win' pops the toast in; the reflow in between restarts the pop when one win follows another. Raised while paused, it's held (sim/held-toasts.ts) */
  toast(msg: string, secs?: number, cls?: string) {
    // behind those still held, so they show in the order raised
    if (!this.g.paused && this.held.length) holdToast(this.held, { msg, secs, cls });
    else {
      if (!this.g.paused) this.toastN++; // a paused show is held too (show)
      this.show(msg, secs, cls);
    }
  }

  private show(msg: string, secs?: number, cls?: string) {
    const t = this.g.$('toast');
    t.textContent = msg;
    t.className = 'plate';
    if (cls) {
      void t.offsetWidth;
      t.className = 'plate ' + cls;
    }
    t.hidden = false;
    t.style.opacity = '1';
    // paused: seen at once, as feedback on the screen (the Lab tab's refusals), but timed and read out once it closes
    if (this.g.paused) {
      // without its pop: it was seen already, and only comes back for the time it had left
      if (this.toastT > TOAST_FADE_S && this.shownMsg)
        holdRunningToast(this.held, { msg: this.shownMsg, secs: this.toastT });
      this.shownMsg = null;
      holdToast(this.held, { msg, secs, cls });
      this.toastT = 0;
      return;
    }
    // for screen readers: emptied, then written a frame later, so the same line twice in a row is read out twice; of two
    // toasts in one frame only the newer is written, as writing both could read both out
    const said = this.g.$('toast-said');
    said.textContent = '';
    const n = ++this.saidN;
    requestAnimationFrame(() => {
      if (n === this.saidN && this.toastT > 0) said.textContent = msg;
    });
    this.toastT = toastSecsFor(msg, secs);
    this.shownMsg = msg;
  }

  /**
   * For screen readers only: `msg` is read out and nothing shows, as when what you hold changes (hands-plate.ts). Its
   * own region, so it never cancels a toast written in the same frame, as when a range round ends and gives the shovel back.
   * A line someone says (#213) comes as `quote`: who says it, in the page's English, then the line in its own language,
   * so a screen reader reads Swedish with a Swedish voice.
   */
  say(msg: string, quote?: { readonly who: string; readonly lang: string }) {
    const said = this.g.$('hud-said');
    said.textContent = '';
    const n = ++this.spokenN;
    requestAnimationFrame(() => {
      if (n !== this.spokenN) return;
      if (!quote) {
        said.textContent = msg;
        return;
      }
      const line = said.ownerDocument.createElement('span');
      line.lang = quote.lang;
      line.textContent = msg; // text, never HTML
      said.append(quote.who, line);
    });
  }

  /** Forgets a held toast, and takes its plate away, as no timer will. */
  dropHeld(msg: string) {
    const t = this.g.$('toast');
    if (dropHeldToast(this.held, msg) && this.toastT <= 0 && t.textContent === msg) t.hidden = true;
  }

  hideToast() {
    this.toastT = 0;
    this.held.length = 0;
    this.g.$('toast').hidden = true;
    this.g.$('toast-said').textContent = '';
  }

  /** Sets the health bar, and the damage bar on the speed plate while driving (`carDamage` is null on foot). */
  drawHealth(hp: number, carDamage: number | null) {
    this.meter('hp', hp, hp < LOW_HP);
    if (carDamage !== null) this.meter('dmg', carDamage, carDamage >= BAD_DAMAGE);
  }

  private meter(id: string, v: number, bad: boolean) {
    const el = this.g.$(id),
      n = String(Math.round(v));
    if (el.getAttribute('aria-valuenow') === n) return;
    el.setAttribute('aria-valuenow', n);
    (el.querySelector('b') as HTMLElement).style.width = n + '%';
    el.classList.toggle('bad', bad);
  }

  /** Keeps the money plate in step with the wallet and the clock with the time of day, and fades the toast out at the end of its time; then the next toast held while paused shows. */
  update(dt: number) {
    this.clockS += dt;
    const { $ } = this.g;
    this.drawKr();
    this.drawClock();
    const viewHidden = !this.g.canChangeView;
    if ($('p-view').hidden !== viewHidden) $('p-view').hidden = viewHidden;
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= TOAST_FADE_S) $('toast').style.opacity = '0';
      if (this.toastT <= 0) {
        $('toast').hidden = true;
        $('toast-said').textContent = '';
      }
    }
    const next = nextHeldToast(this.held, this.g.paused || this.g.titleCardUp, this.toasting);
    if (next) this.show(next.msg, next.secs, next.cls);
  }

  /** The money plate (fmtKr: 10 000 riksdaler), redrawn only when the amount changes. */
  private drawKr() {
    if (this.g.kr === this.shownKr) return;
    this.shownKr = this.g.kr;
    this.g.$('kr').textContent = fmtKr(this.g.kr);
  }

  /** The time the clock plate shows, as the menu's Play tab shows it too. */
  get clockLabel() {
    return clockText(hudMinute(this.g.clock) / 60);
  }

  /** The clock plate, redrawn only when its time changes. */
  private drawClock() {
    const minute = hudMinute(this.g.clock);
    if (minute === this.shownMinute) return;
    this.shownMinute = minute;
    this.g.$('clock').textContent = clockText(minute / 60);
  }

  /** Het potatis's plate while a round runs: everyone's name, the one holding the potato lit, the one you aim it at
   * underlined, those who are out struck through. */
  drawPotato(
    names: readonly string[],
    holder: number,
    aimedAt: number,
    aliveByPlayer: readonly boolean[],
    playing: boolean,
  ) {
    const el = this.g.$('potato');
    el.hidden = !playing;
    if (!playing) return;
    const doc = el.ownerDocument;
    const row = doc.createElement('span');
    row.className = 'who';
    names.forEach((name, i) => {
      const n = doc.createElement('span');
      n.textContent = name;
      // the look says who has it, who you aim at and who is out; the hidden words say it to a screen reader
      const state = i === holder ? 'has' : i === aimedAt ? 'aim' : aliveByPlayer[i] ? '' : 'out';
      if (state) {
        n.className = state;
        const said = doc.createElement('span');
        said.className = 'sr';
        said.textContent = state === 'has' ? ' (has it)' : state === 'aim' ? ' (aimed at)' : ' (out)';
        n.append(said);
      }
      row.append(n);
    });
    const head = doc.createElement('b');
    head.textContent = 'Het potatis';
    const stay = doc.createElement('small');
    stay.textContent = 'Stay at the kiosk';
    el.replaceChildren(head, row, stay);
  }

  /** The title card (Gripen!, Däckad!); it replaces any line from the same moment. The caller times it. */
  showTitleCard(title: string, msg: string) {
    const { $ } = this.g;
    $('title-card-t').textContent = title;
    $('title-card-p').textContent = msg;
    const card = $('title-card');
    card.classList.remove('reading');
    card.hidden = false;
    this.hideToast();
    // read out, as a toast is: the card itself is no live region. Emptied and written the next frame, so the same card
    // twice in a row is read twice. Its Swedish title isn't marked: say() puts a quote's language after its speaker
    this.say(title + ' ' + msg);
  }

  /** You can move again: the tint and the big title go, and the text stays until the card is hidden. */
  releaseTitleCard() {
    this.g.$('title-card').classList.add('reading');
  }

  hideTitleCard() {
    const card = this.g.$('title-card');
    card.hidden = true;
    card.classList.remove('reading');
  }

  /** A red flash that fades, stronger for a harder hurt of `n` health; spaced out as hurt-flash.ts says, so it never
   * flashes more than three times a second, but a harder hurt right after a light one still shows. */
  flashHurt(n: number) {
    const flash = nextHurtFlash(n, performance.now(), this.hurtFlash);
    if (!flash) return;
    this.hurtFlash = flash;
    const el = this.g.$('hurt');
    el.style.transition = 'none';
    el.style.opacity = String(flash.opacity);
    void el.offsetWidth; // restarts the fade
    el.style.transition = '';
    el.style.opacity = '0';
  }

  drawStars() {
    const el = this.g.$('stars');
    el.textContent = '';
    for (let i = 0; i < MAX_STARS; i++) {
      const s = document.createElement(i < this.g.stars ? 'b' : 'span');
      s.textContent = '★';
      el.appendChild(s);
    }
  }

  /** T is where the player (or their car) is, and its heading `h`. Steering an RC toy, the minimap follows the toy instead. */
  drawMini(T: Point & { h: number }) {
    const { mctx, MW } = this,
      { ground, Px, Pz, K, cars, pcar, blink, places, layers } = this.g,
      reach = this.g.toyReach;
    if (reach) {
      this.lastToy.dx = reach.toyX - T.x;
      this.lastToy.dz = reach.toyZ - T.z;
    }
    const MR = this.easeView(
        (reach ? Math.max(MINI_R, reach.rangeM * REACH_VIEW_K) : MINI_R) / this.g.minimapZoom,
        reach ? 1 : 0,
      ), // how far it shows now (m)
      C = this.centre; // what it is centred on: you, or the toy you steer
    C.x = T.x + this.lastToy.dx * this.toyShare;
    C.z = T.z + this.lastToy.dz * this.toyShare;
    mctx.fillStyle = '#6f9a5e';
    mctx.fillRect(0, 0, MW, MW);
    mctx.drawImage(ground, Px(C.x - MR), Pz(C.z - MR), MR * 2 * K, MR * 2 * K, 0, 0, MW, MW);
    // the bridge roads over it, in world metres: the same square as the copy above, scaled to the minimap
    const s = MW / (2 * MR);
    mctx.setTransform(s, 0, 0, s, (MR - C.x) * s, (MR - C.z) * s);
    this.g.paintOverWater(mctx);
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    const q = (v: number) => ((v / MR) * 0.5 + 0.5) * MW;
    if (reach) this.drawReachFog(reach, C, q, MW / (2 * MR));
    for (const c of cars) {
      const dx = c.x - C.x,
        dz = c.z - C.z;
      if (c === pcar || c.T.toy || Math.abs(dx) > MR || Math.abs(dz) > MR || !carShown(layers, c.mode)) continue;
      mctx.fillStyle = c.mode === CarMode.POLICE ? (blink ? '#2f6bff' : '#ff3b30') : '#ffffff';
      const s = c.mode === CarMode.POLICE ? 12 : 6;
      mctx.fillRect(q(dx) - s / 2, q(dz) - s / 2, s, s);
    }
    this.drawOstkaka(C, q, MR);
    mctx.lineWidth = 3;
    mctx.strokeStyle = MARK_EDGE;
    for (const p of places) {
      if (!placeShown(layers, p.kind)) continue;
      let dx = p.x - C.x,
        dz = p.z - C.z;
      const L = Math.hypot(dx, dz),
        pin = MR * this.pinShare(dx, dz, PIN_SHARE, SAFE_MARK_PX); // nearer in under a ring's button
      if (L > pin) {
        // past it, the kiosk and the names go; safehouses and Skroten stay pinned there so they can be found
        if (p.kind === PlaceKind.KIOSK || p.kind === MapPlaceKind.NAME_ONLY) continue;
        dx *= pin / L;
        dz *= pin / L;
      }
      const x = q(dx),
        y = q(dz);
      mctx.beginPath();
      if (p.kind === PlaceKind.SAFE) {
        mctx.moveTo(x, y - 12);
        mctx.lineTo(x + 11, y - 2);
        mctx.lineTo(x + 8, y - 2);
        mctx.lineTo(x + 8, y + 9);
        mctx.lineTo(x - 8, y + 9);
        mctx.lineTo(x - 8, y - 2);
        mctx.lineTo(x - 11, y - 2);
        mctx.closePath();
        mctx.fillStyle = MARK_COLOUR[MarkPurpose.HIDE];
      } else if (p.kind === PlaceKind.SKROT) {
        mctx.rect(x - 8, y - 8, 16, 16);
        mctx.fillStyle = MARK_COLOUR[MarkPurpose.CARS];
      } else if (p.kind === MapPlaceKind.NAME_ONLY) {
        mctx.arc(x, y, 5, 0, Math.PI * 2); // a name alone (the M map writes it): a small white dot
        mctx.fillStyle = '#ffffff';
      } else {
        mctx.arc(x, y, 8, 0, Math.PI * 2);
        mctx.fillStyle = MARK_COLOUR[MarkPurpose.SHOP];
      }
      mctx.stroke();
      mctx.fill();
    }
    // the waypoint: the way along the roads to it, dashed, and a diamond on it; past the rim, the diamond stays pinned there
    const wp = this.g.waypoint.current;
    if (wp) {
      const wdx = wp.x - C.x,
        wdz = wp.z - C.z,
        o = minimapOffset(wdx, wdz, MR, MR * this.pinShare(wdx, wdz, PIN_SHARE, WAYPOINT_MARK_PX), _wpOffset);
      const x = q(o.dx),
        y = q(o.dz);
      _from[0] = T.x;
      _from[1] = T.z;
      const route = this.g.guide.update(_from, this.clockS, this.g.inCar, wp, this.g.waypoint.version);
      if (layers[MinimapLayer.ROUTE.id]) {
        mctx.setLineDash(ROUTE_DASH);
        mctx.strokeStyle = MARK_COLOUR[MarkPurpose.OBJECTIVE];
        mctx.lineWidth = 3;
        mctx.beginPath();
        if (route.length > 1) {
          for (let i = 0; i < route.length; i++) {
            const p = route[i];
            if (i) mctx.lineTo(q(p[0] - C.x), q(p[1] - C.z));
            else mctx.moveTo(q(p[0] - C.x), q(p[1] - C.z));
          }
        } else {
          mctx.moveTo(q(T.x - C.x), q(T.z - C.z)); // from you
          mctx.lineTo(x, y);
        }
        mctx.stroke();
        mctx.setLineDash(NO_DASH);
      }
      mctx.beginPath();
      mctx.moveTo(x, y - 10);
      mctx.lineTo(x + 10, y);
      mctx.lineTo(x, y + 10);
      mctx.lineTo(x - 10, y);
      mctx.closePath();
      mctx.fillStyle = MARK_COLOUR[MarkPurpose.OBJECTIVE];
      mctx.strokeStyle = MARK_EDGE;
      mctx.stroke();
      mctx.fill();
    }
    // the arrow is the toy you steer, with you as a ring under it, which it sits on at first; otherwise you
    if (reach) {
      this.drawYouRing(T.x - C.x, T.z - C.z, q, MR);
      this.drawArrow(q(reach.toyX - C.x), q(reach.toyZ - C.z), reach.toyH);
    } else this.drawArrow(q(T.x - C.x), q(T.z - C.z), T.h);
  }

  // the yellow arrow at (x, y) on the minimap (px), pointing along heading h (rad)
  private drawArrow(x: number, y: number, h: number) {
    const { mctx } = this;
    mctx.save();
    mctx.translate(x, y);
    mctx.rotate(h);
    mctx.fillStyle = YOU_COLOUR;
    mctx.strokeStyle = MARK_EDGE;
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.moveTo(0, -15);
    mctx.lineTo(10, 11);
    mctx.lineTo(0, 5);
    mctx.lineTo(-10, 11);
    mctx.closePath();
    mctx.stroke();
    mctx.fill();
    mctx.restore();
  }

  // the minimap's radius eased toward `target` (m), and its centre toward the toy (share 1) or you (0), so taking a
  // remote or zooming moves the view rather than jumping it; at once for someone who asked for less motion
  private easeView(target: number, share: number): number {
    const now = performance.now(),
      dt = Math.min(0.1, (now - this.viewAt) / 1000),
      k = 1 - Math.exp(-dt / REACH_ZOOM_S);
    this.viewAt = now;
    this.calmMotion ??= matchMedia('(prefers-reduced-motion: reduce)');
    const calm = this.calmMotion.matches,
      r = this.viewR + (target - this.viewR) * k,
      c = this.toyShare + (share - this.toyShare) * k;
    this.viewR = calm || Math.abs(target - r) < SNAP_M ? target : r;
    this.toyShare = calm || Math.abs(share - c) < SNAP_SHARE ? share : c;
    return this.viewR;
  }

  // how far out a mark toward (dx, dz) may be drawn, as a share of the minimap's radius: `pin`, or nearer in where that
  // would be under one of the ring's buttons (#game/minimap-rim). A mark nearer than that is drawn where it is, one
  // farther out is pinned there, so it slides to the pin and stays clear of the buttons at every distance. `markPx`
  // is the mark's half size (canvas px)
  private pinShare(dx: number, dz: number, pin: number, markPx: number): number {
    return rimPinShare(dx, dz, pin, markPx / (this.MW / 2), this.rim);
  }

  // past the remote's range, dimmed as fog: clear within where the signal is sure, thickening as it breaks up, and as
  // thick as it gets past the range. One fill: a radial gradient keeps its last colour beyond its outer circle
  private drawReachFog(reach: NonNullable<HudDeps['toyReach']>, C: Point, q: (v: number) => number, pxPerM: number) {
    const { mctx, MW } = this,
      cx = q(reach.x - C.x),
      cy = q(reach.z - C.z),
      r0 = reach.fadeM * pxPerM,
      r1 = reach.rangeM * pxPerM,
      k = this.fogKey;
    // made round (0, 0) and moved to its centre as it is drawn, so it is made again only while the zoom eases, not on
    // every frame the minimap follows a moving toy
    if (!this.fog || k[0] !== r0 || k[1] !== r1) {
      this.fog = mctx.createRadialGradient(0, 0, r0, 0, 0, r1);
      this.fog.addColorStop(0, REACH_CLEAR);
      this.fog.addColorStop(1, REACH_FOG);
      k[0] = r0;
      k[1] = r1;
    }
    mctx.save();
    mctx.translate(cx, cy);
    mctx.fillStyle = this.fog;
    mctx.fillRect(-cx, -cy, MW, MW);
    mctx.restore();
    // a thin amber line where the signal starts to break up, in a dark edge so it reads over the ground
    mctx.beginPath();
    mctx.arc(cx, cy, reach.fadeM * pxPerM, 0, Math.PI * 2);
    mctx.strokeStyle = MARK_EDGE;
    mctx.lineWidth = 4;
    mctx.stroke();
    mctx.strokeStyle = LIMIT_AMBER;
    mctx.lineWidth = 2;
    mctx.stroke();
  }

  // you, standing with the remote, while the arrow is the toy you steer: a ring in the arrow's colour, (dx, dz) m from
  // the minimap's centre, pinned just inside its round rim when you are past it, as when it is zoomed in
  private drawYouRing(dx: number, dz: number, q: (v: number) => number, R: number) {
    const { mctx } = this,
      L = Math.hypot(dx, dz),
      mark = YOU_RING_R + 3, // its half size, with its edge (px)
      edge = R * this.pinShare(dx, dz, 1 - mark / (this.MW / 2), mark), // its ring whole inside the round rim
      k = L > edge ? edge / L : 1,
      x = q(dx * k),
      y = q(dz * k);
    mctx.beginPath();
    mctx.arc(x, y, YOU_RING_R, 0, Math.PI * 2);
    mctx.strokeStyle = MARK_EDGE;
    mctx.lineWidth = 5;
    mctx.stroke();
    mctx.strokeStyle = YOU_COLOUR;
    mctx.lineWidth = 2.5;
    mctx.stroke();
  }

  /** The ostkaka within the minimap's square, while their layer is on: a cream slice of cake, tip down, heal green along its top, in a dark edge. */
  private drawOstkaka(T: Point, q: (v: number) => number, MR: number) {
    if (!this.g.layers[MinimapLayer.OSTKAKA.id]) return; // first: the list is gathered as it is read
    const { mctx } = this,
      list = this.g.ostkaka ?? NO_POINTS;
    if (!list.length) return;
    for (const o of list) {
      const dx = o.x - T.x,
        dz = o.z - T.z;
      if (Math.abs(dx) > MR || Math.abs(dz) > MR) continue;
      const x = q(dx),
        y = q(dz);
      const tipY = y + SLICE_TIP_DY,
        up = -Math.PI / 2;
      mctx.beginPath();
      mctx.moveTo(x, tipY);
      mctx.arc(x, tipY, OSTKAKA_R, up - OSTKAKA_HALF_ANGLE, up + OSTKAKA_HALF_ANGLE);
      mctx.closePath();
      mctx.fillStyle = OSTKAKA_CREAM;
      mctx.lineWidth = 3;
      mctx.strokeStyle = MARK_EDGE;
      mctx.stroke();
      mctx.fill();
      mctx.beginPath(); // the green top, just inside the crust
      mctx.arc(x, tipY, OSTKAKA_R - 1.5, up - OSTKAKA_HALF_ANGLE + 0.12, up + OSTKAKA_HALF_ANGLE - 0.12);
      mctx.lineWidth = 3;
      mctx.strokeStyle = OSTKAKA_GREEN;
      mctx.stroke();
    }
  }

  /** The street sign: the road under T, else the nearest place name, else Vrigstad. */
  updateSign(T: Point) {
    const { $, roads, labels } = this.g,
      n = roads.nearestRoad(T.x, T.z),
      R = roads.lines;
    let best: Label | null = null,
      bd = 130;
    for (const l of labels) {
      const d = Math.hypot(l.x - T.x, l.z - T.z);
      if (d < bd) {
        bd = d;
        best = l;
      }
    }
    this.street =
      n.ri >= 0 && n.d < RoadNetwork.ON_ROAD_M && R[n.ri].n ? R[n.ri].n : best && bd < 45 ? best.t : 'Vrigstad';
    const near = best && this.street !== best.t ? 'near ' + best.t : '';
    // only when they changed: a write throws away the element's laid-out text, even when it is the same
    if ($('street').textContent !== this.street) $('street').textContent = this.street;
    if ($('near').textContent !== near) $('near').textContent = near;
  }
}
