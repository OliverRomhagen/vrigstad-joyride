// Plåt-Pelle's garage (#3): the lift's jobs on one screen, where what you pick shows on the car
// before you pay, and one bill pays for it all. Skroten (skroten.ts) still prices, refuses and does each job; this keeps the
// choices and the try-on. garage-hud.ts draws it. No three.js or DOM here.

import { wrap } from '#world/math';
import { type Car, DRIVING, NO_FLAT } from './cars';
import { fmtKr, type Wallet } from './economy';
import { tooFastToGetOut } from './player';
import type { RecentColours } from './recent-colours';
import {
  type CarParts,
  PART_EFFECTS,
  PART_TABS,
  type PartSets,
  type PartSlot,
  type PartTab,
} from './sim/car-part-types';
import { effectOf, hasSets, isPartSlot, PART_SHELVES, shelfFor, withSets } from './sim/car-parts';
import { isHexColour } from './sim/colour';
import type { Decal } from './sim/paint-jobs';
import { RAGGAR_MAX, raggarOf } from './sim/raggar';
import { SHOWROOM_VIEW_TABLE, SHOWROOM_VIEWS, type ShowroomView, turnFor } from './sim/showroom-views';
import {
  accelOf,
  brakeShare,
  type CarMods,
  damageShare,
  dirtGripShare,
  gripShare,
  hasLimiterSwitch,
  landingShare,
  offroadGripShare,
  steerResponseOf,
  topSpeedOf,
  UPGRADE_ORDER,
  type Upgrade,
} from './sim/upgrades';
import { LIFT_JOBS, type LiftJob, type LiftOffer, paintName, type Skroten, shortLine } from './skroten';
import type { GameState } from './state';

/** The garage's shelves besides the upgrades, which are a shelf each under their own names (sim/upgrades.ts). */
export const GARAGE_SHELVES = { FIX: 'fix', PAINT: 'paint', SPECIAL: 'special', DECAL: 'decal' } as const;
export type GarageShelf = (typeof GARAGE_SHELVES)[keyof typeof GARAGE_SHELVES] | Upgrade | PartSlot;
export const GARAGE_TAB_IDS = PART_TABS; // the parts' shelves name their tab (sim/car-part-types.ts)
export type GarageTab = PartTab;
export interface GarageTabDef {
  id: GarageTab;
  label: string;
  cats: readonly GarageShelf[];
}
// the tabs and their shelves, before the car narrows them: each part's shelf sits where its catalogue entry says, after the tab's own
const partsOn = (tab: PartTab) => PART_SHELVES.filter(s => s.tab === tab).map(s => s.slot);
export const GARAGE_TABS: readonly GarageTabDef[] = [
  {
    id: GARAGE_TAB_IDS.WORK,
    label: 'Verkstan',
    cats: [GARAGE_SHELVES.FIX, ...UPGRADE_ORDER, ...partsOn(PART_TABS.WORK)],
  },
  {
    id: GARAGE_TAB_IDS.PAINT,
    label: 'Lack & dekor',
    cats: [GARAGE_SHELVES.PAINT, GARAGE_SHELVES.SPECIAL, GARAGE_SHELVES.DECAL, ...partsOn(PART_TABS.PAINT)],
  },
  { id: GARAGE_TAB_IDS.BODY, label: 'Kaross', cats: partsOn(PART_TABS.BODY) },
  { id: GARAGE_TAB_IDS.SPECIAL, label: 'Specialare', cats: partsOn(PART_TABS.SPECIAL) },
  { id: GARAGE_TAB_IDS.TUNING, label: 'Trimning', cats: partsOn(PART_TABS.TUNING) },
];
/** Each shelf's name as the garage shows it, in Swedish. */
export const SHELF_LABELS: Readonly<Record<GarageShelf, string>> = {
  [GARAGE_SHELVES.FIX]: 'Laga',
  engine: 'Motor',
  springs: 'Fjädring',
  body: 'Kaross',
  [GARAGE_SHELVES.PAINT]: 'Lack',
  [GARAGE_SHELVES.SPECIAL]: 'Speciallack',
  [GARAGE_SHELVES.DECAL]: 'Dekor',
  ...(Object.fromEntries(PART_SHELVES.map(s => [s.slot, s.label])) as Record<PartSlot, string>),
};
const CUSTOM_PAINT_NAME = 'Egen färg';
const MIXED_PAINT_KEY = 'mixed'; // every mixed colour is one paint job to the bill: no #rrggbb is this
// the own-colour choice's swatch while it isn't picked: a colour wheel, as CSS
const WHEEL_SWATCH = 'conic-gradient(#e0554f, #e8c34a, #6bbf59, #4ab5c4, #5b6fd6, #b45bc8, #e0554f)';
/** The view each shelf shows its part from (#1786). */
export const SHELF_VIEWS: Readonly<Record<GarageShelf, ShowroomView>> = {
  [GARAGE_SHELVES.FIX]: SHOWROOM_VIEWS.THREE_QUARTER,
  engine: SHOWROOM_VIEWS.FRONT,
  springs: SHOWROOM_VIEWS.WHEEL,
  body: SHOWROOM_VIEWS.THREE_QUARTER,
  [GARAGE_SHELVES.PAINT]: SHOWROOM_VIEWS.THREE_QUARTER,
  [GARAGE_SHELVES.SPECIAL]: SHOWROOM_VIEWS.THREE_QUARTER,
  [GARAGE_SHELVES.DECAL]: SHOWROOM_VIEWS.THREE_QUARTER,
  ...(Object.fromEntries(PART_SHELVES.map(s => [s.slot, s.view])) as Record<PartSlot, ShowroomView>),
};
const TURN_EASE_PER_S = 6; // how fast the turntable closes on the shelf's view: about 0.4 s to cover most of the way
const TURN_DONE_RAD = 0.002; // closer than this to the goal, it's there
const MANY_DONE = '”Klart! Den känner du knappt igen. Snuten inte heller, hoppas ja.”';
const KMH_PER_MS = 3.6;
const SPIN_RAD_PER_PX = 0.009; // a drag across a 700 px wide middle turns the car a full round
// where each stat's bar is full: a little over the best a car on the lift gets to
const BAR_TOP_KMH = 200,
  BAR_ACC = 17,
  BAR_GRIP = 1.8,
  BAR_BRAKE = 1.6,
  BAR_STEER = 1.8; // how quick the steering is against the car's own: sport springs and the bench's quickest steps reach about 1.75

/** A choice on the open shelf, as the HUD draws it. */
export interface GarageChoice {
  name: string;
  help: string;
  price: string; // 'Fitted' for what the car has, else its price
  swatch: string | null; // a paint's colour
  picked: boolean;
  locked: boolean; // can't be picked: an upgrade doesn't come off again
}
/** One row of what the picks do to the car: now, and with what's picked. Shares are 0–1, for a bar. */
export interface GarageStat {
  label: string;
  from: string;
  to: string;
  fromShare: number;
  toShare: number;
  better: boolean; // the picks improve it, or leave it
}
/** A line under the stats; `limiterKey` shows the key that flips an EPA's limiter beside it. */
export interface GarageNote {
  text: string;
  limiterKey: boolean;
}
type Choice = { choice: GarageChoice; set(): void };
type ChoiceMaker = (
  name: string,
  help: string,
  price: string,
  picked: boolean,
  extra?: Partial<GarageChoice>,
) => GarageChoice;

/** What the garage reads from the rest of the game. */
export interface GarageDeps {
  skroten: Pick<Skroten, 'liftOffer' | 'liftJob' | 'liftRepairKr'>;
  game: Pick<GameState, 'pcar'>;
  wallet: Wallet;
  carName(c: Car): string;
  recentColours?: Pick<RecentColours, 'list' | 'add'>; // the colours painted lately, offered again in the colour picker (#1044)
  /** The player asked for less motion: the car turns to a view at once. */
  calmMotion?(): boolean;
}

/** The garage's state: the car on the lift, the open shelf, and what you've picked for it. */
export class Garage {
  private readonly g: GarageDeps;
  private c: Car | null = null;
  private offer: LiftOffer | null = null;
  private own = { color: '', decal: null as Decal | null, parts: {} as CarParts }; // the car's look before any try-on
  private want = {
    fix: false,
    mods: { engine: false, springs: false, body: false } as CarMods,
    paint: '',
    custom: false, // the colour comes from the colour picker (the own-colour choice), not from a shelf's list
    decal: null as Decal | null,
    parts: {} as CarParts,
  };
  private said: string | null = null;
  tab: GarageTab = GARAGE_TAB_IDS.WORK;
  cat: GarageShelf = GARAGE_SHELVES.FIX;
  /** Where the turntable is turning to (rad, as `turn`), or null when it isn't: a drag cancels it. */
  turnGoal: number | null = null;
  /** The camera pitch the open shelf's view wants (rad), or null after a drag took the camera. */
  pitchGoal: number | null = null;
  version = 0; // goes up whenever what the HUD draws changes
  turn = 0; // rad: how far the turntable has turned the car's model from the way the car faces; the car itself doesn't turn

  constructor(g: GarageDeps) {
    this.g = g;
  }

  get isOpen() {
    return !!this.c;
  }
  get car() {
    return this.c;
  }

  /** Opens on the car on the lift: false when Plåt-Pelle won't work on it. */
  open(c: Car): boolean {
    if (this.c) return true; // already open: a second E mustn't take the tried-on look as the car's own
    const offer = this.g.skroten.liftOffer(c);
    if (typeof offer === 'string') return false;
    this.c = c;
    this.load(offer);
    // the workshop's repair when it's needed, else its first shelf this car is offered (the bike has no engine shelf)
    const first = this.tabs()[0];
    this.tab = first?.id ?? GARAGE_TAB_IDS.WORK;
    this.cat = offer.fixKr
      ? GARAGE_SHELVES.FIX
      : (first?.cats.find(cat => cat !== GARAGE_SHELVES.FIX) ?? GARAGE_SHELVES.FIX);
    this.said = null;
    this.turn = 0;
    this.showShelf(true);
    this.version++;
    return true;
  }

  /** Closes, and puts the car's own look back on it, facing the way it drove in. */
  close() {
    if (!this.c) return;
    this.tryOn(this.own.color, this.own.decal, this.own.parts);
    this.turn = 0;
    this.turnGoal = this.pitchGoal = null;
    this.c = null;
    this.offer = null;
    this.version++;
  }

  /** `c` is on the lift with the repair picked: it's drawn mended, as a picked paint shows, though its damage stays until you pay. */
  showsMended(c: Car): boolean {
    return c === this.c && this.want.fix;
  }

  /** Dragging across the screen turns the car on the turntable: `px` pixels, right turns it clockwise seen from above. */
  spin(px: number) {
    if (!this.c) return;
    this.turnGoal = this.pitchGoal = null; // a drag takes over from the glide to a shelf's view
    this.turn = wrap(this.turn + px * SPIN_RAD_PER_PX);
  }

  /** Every frame: the turntable eases to the open shelf's view (at once for reduced motion). */
  glide(dt: number) {
    if (!this.c || this.turnGoal === null) return;
    const left = wrap(this.turnGoal - this.turn);
    if (Math.abs(left) < TURN_DONE_RAD || this.g.calmMotion?.()) {
      this.turn = this.turnGoal;
      this.turnGoal = null;
    } else this.turn = wrap(this.turn + left * (1 - Math.exp(-dt * TURN_EASE_PER_S)));
  }

  // sets the goals for the open shelf's view; `now` puts the turntable there without the glide
  private showShelf(now = false) {
    const view = SHELF_VIEWS[this.cat];
    this.turnGoal = turnFor(view);
    this.pitchGoal = SHOWROOM_VIEW_TABLE[view].pitch;
    if (now) {
      this.turn = this.turnGoal;
      this.turnGoal = null;
    }
  }

  /** Every frame: closes once the car leaves the lift, drives off, the police come or Skroten closes (he won't work then). */
  settle() {
    const c = this.c;
    if (c && (this.g.game.pcar !== c || this.g.skroten.liftRepairKr() === null || tooFastToGetOut(c))) this.close();
  }

  setTab(id: GarageTab) {
    const tab = this.tabs().find(t => t.id === id);
    if (!tab) return;
    this.tab = id;
    this.cat = tab.cats[0];
    this.said = null;
    this.showShelf();
    this.version++;
  }
  stepTab(d: 1 | -1) {
    const tabs = this.tabs(),
      i = tabs.findIndex(t => t.id === this.tab);
    this.setTab(tabs[(i + d + tabs.length) % tabs.length]!.id);
  }
  /** The tabs for this car: the shelves of its parts that don't fit it are left out, and so is a tab with none left. */
  tabs(): readonly GarageTabDef[] {
    const fitting = new Set<string>(this.offer?.parts.map(p => p.slot)),
      upgrades = new Set<string>(this.offer?.upgrades.map(u => u.upgrade));
    const shown = (cat: GarageShelf) => {
      if (isPartSlot(cat)) return fitting.has(cat);
      if (UPGRADE_ORDER.includes(cat as Upgrade)) return upgrades.has(cat);
      // the bike takes no paint, and so no decal over it: its own graphics are parts (#1814)
      return cat === GARAGE_SHELVES.FIX || !!this.offer?.paints.length;
    };
    return GARAGE_TABS.map(t => ({ ...t, cats: t.cats.filter(shown) })).filter(t => t.cats.length);
  }
  setShelf(cat: GarageShelf) {
    this.cat = cat;
    this.said = null;
    this.showShelf();
    this.version++;
  }
  stepShelf(d: 1 | -1) {
    const cats = this.cats(),
      i = cats.indexOf(this.cat);
    this.setShelf(cats[(i + d + cats.length) % cats.length]!);
  }
  /** The open tab's shelves. */
  cats(): readonly GarageShelf[] {
    return (this.tabs().find(t => t.id === this.tab) ?? this.tabs()[0]!).cats;
  }

  /** The colour picker is open: the own-colour choice is picked on the special paint shelf, where it's one of his specials. */
  get customOpen() {
    return !!this.c && this.cat === GARAGE_SHELVES.SPECIAL && this.want.custom;
  }
  /** The paint wanted, as #rrggbb: where the colour picker starts. */
  get customColour() {
    return this.want.paint;
  }
  /** The presets under the colour picker: the car's paints and Plåt-Pelle's, then the colours painted lately (#1044). */
  pickerPresets(): { name: string; hex: string; recent: boolean }[] {
    const out = (this.offer?.paints ?? []).map(p => ({ name: p.name, hex: p.paint, recent: false }));
    for (const hex of this.g.recentColours?.list() ?? [])
      if (!out.some(p => p.hex === hex)) out.push({ name: paintName(hex), hex, recent: true });
    return out;
  }

  /**
   * The colour picker moved: tries the colour on the car at once. The screen is drawn again only when the bill or the dots
   * change (the kind of paint job changes: the car's own colour, a listed paint, or a mixed one), so a drag isn't cut by a redraw.
   */
  setCustomColour(hex: string) {
    if (!this.customOpen || !isHexColour(hex)) return;
    const was = this.paintJobKey(this.want.paint);
    this.want.paint = hex;
    this.tryOn(hex, this.want.decal, this.want.parts);
    if (this.paintJobKey(hex) !== was) {
      this.said = null;
      this.version++;
    }
  }

  /** What the open shelf offers. */
  choices(): GarageChoice[] {
    return this.shelf().map(s => s.choice);
  }
  /** What's picked on a shelf, for the menu of shelves. */
  pickedName(cat: GarageShelf): string {
    return this.shelf(cat).find(s => s.choice.picked)?.choice.name ?? '';
  }
  /** The shelf has a pick that isn't on the car yet. */
  changed(cat: GarageShelf): boolean {
    const w = this.want;
    if (cat === GARAGE_SHELVES.FIX) return w.fix;
    if (cat === GARAGE_SHELVES.PAINT || cat === GARAGE_SHELVES.SPECIAL)
      // a colour he mixes counts as one of his specials, as the own-colour choice sits on that shelf
      return (
        w.paint !== this.own.color &&
        (this.isSpecial(w.paint) || this.isMixed(w.paint)) === (cat === GARAGE_SHELVES.SPECIAL)
      );
    if (cat === GARAGE_SHELVES.DECAL) return w.decal !== this.own.decal;
    if (isPartSlot(cat)) {
      // a preset shelf stores nothing of its own: it has changed when a slot it sets has
      const slots = Object.keys(shelfFor(cat)?.stockSets ?? { [cat]: null }) as PartSlot[];
      return slots.some(s => (w.parts[s] ?? null) !== (this.own.parts[s] ?? null));
    }
    return w.mods[cat] !== this.c?.mods[cat];
  }

  /** Picks the i-th choice on the open shelf, and tries it on. */
  pick(i: number) {
    const s = this.shelf()[i];
    if (!s || s.choice.locked) return;
    s.set();
    this.tryOn(this.want.paint, this.want.decal, this.want.parts);
    this.said = null;
    this.version++;
  }

  /** Takes every pick back off. */
  undo() {
    if (!this.c || !this.offer) return;
    this.tryOn(this.own.color, this.own.decal, this.own.parts); // load reads the car's own look off the car
    this.load(this.offer);
    this.said = null;
    this.version++;
  }

  /** The jobs picked and what they cost together. */
  bill(): { jobs: number; kr: number } {
    const jobs = this.jobs();
    return { jobs: jobs.length, kr: jobs.reduce((s, j) => s + j.kr, 0) };
  }

  /** Pays for every pick: Skroten does each job, asked again now. False when nothing was done. */
  pay(): boolean {
    const c = this.c;
    if (!c || !this.jobs().length) return false;
    // asked again first: a knock while the garage was open changes the repair. With the repair on the bill, he says the new
    // price and charges nothing, so the next Betala pays what the bill now says; without it, the rest is paid as billed
    const fresh = this.g.skroten.liftOffer(c);
    if (typeof fresh === 'string') {
      this.close();
      return false;
    }
    const repriced = fresh.fixKr !== this.offer?.fixKr;
    this.offer = fresh;
    if (repriced && this.want.fix) {
      this.said = '”Den har visst fått en smäll till. Nu blir lagningen ' + fmtKr(fresh.fixKr) + '.”';
      this.version++;
      return false;
    }
    const jobs = this.jobs(),
      kr = jobs.reduce((s, j) => s + j.kr, 0);
    if (!jobs.length) {
      this.version++;
      return false;
    }
    if (kr > this.g.wallet.kr) {
      this.said = shortLine(kr);
      this.version++;
      return false;
    }
    this.tryOn(this.own.color, this.own.decal, this.own.parts); // he paints from the car's own look, as on his menus
    let done = 0;
    for (const { job } of jobs) {
      if (!this.g.skroten.liftJob(c, job)) continue;
      done++;
      if (job.kind === LIFT_JOBS.CUSTOM_PAINT) this.g.recentColours?.add(job.paint);
    }
    const offer = this.g.skroten.liftOffer(c);
    if (typeof offer === 'string') this.close();
    else {
      this.load(offer);
      this.said = done > 1 ? MANY_DONE : null;
      this.version++;
    }
    return done > 0;
  }

  /** What Plåt-Pelle says over the shelf. */
  line(): string {
    if (this.said) return this.said;
    const { kr } = this.bill();
    if (kr > this.g.wallet.kr) return shortLine(kr);
    const c = this.c,
      o = this.offer;
    if (!c || !o) return '';
    const price = (cat: typeof GARAGE_SHELVES.PAINT | typeof GARAGE_SHELVES.SPECIAL) =>
      fmtKr(o.paints.find(p => p.special === (cat === GARAGE_SHELVES.SPECIAL))?.kr ?? 0);
    switch (this.cat) {
      case GARAGE_SHELVES.FIX:
        if (!o.fixKr) return '”Fin ' + this.g.carName(c) + '! Va ska ja göra mä den?”';
        if (c.dmg <= 0) return '”Punka, va? ' + fmtKr(o.fixKr) + ' för ett nytt däck, så rullar den rakt igen.”';
        return (
          '”Den där ' +
          this.g.carName(c) +
          ' ä allt tilltufsad' +
          (c.flat === NO_FLAT ? '' : ', å punka på köpet') +
          '. ' +
          fmtKr(o.fixKr) +
          ', så blir den som ny.”'
        );
      case 'engine':
        return c.type === 'epa'
          ? '”En trimmad EPA? Dä har ja aldrig gjort förut. Aldrig nånsin.”'
          : '”Vill du ha mer fart i kärran? Ja trimmar allt.”';
      case 'springs':
        return '”Sportfjädring, så ligger ho som klistrad på vägen.”';
      case 'body':
        return '”Lite extra plåt i dörrarna, så tål ho en smäll.”';
      case GARAGE_SHELVES.PAINT:
        return '”Vicken färg ska den ha? ' + price(GARAGE_SHELVES.PAINT) + ', vilken du vill.”';
      case GARAGE_SHELVES.SPECIAL:
        return this.want.custom
          ? '”Vilken färg du vill. Ja blandar själv, för ' + fmtKr(o.customPaintKr) + '.”'
          : '”Dom här har ingen annan. ' + price(GARAGE_SHELVES.SPECIAL) + ', å du blir ensam i stan om färgen.”';
      case GARAGE_SHELVES.DECAL:
        return o.decals.length
          ? '”Lite dekor? Ja målar för hand, så den blir som ingen annans.”'
          : '”På en traktor? Dä finns ju ingen plåt å måla på.”';
      default:
        return shelfFor(this.cat)?.pelle ?? '';
    }
  }

  /** What the picks do to the car, now → with them. */
  stats(): GarageStat[] {
    const c = this.c;
    if (!c) return [];
    const now = { ...c, parts: this.own.parts }, // c wears what's tried on
      next = { ...c, mods: this.want.mods, parts: this.want.parts },
      kmh = (x: Car) => Math.round(topSpeedOf(x) * KMH_PER_MS),
      pct = (v: number) => Math.round(v * 100) + ' %';
    const row = (
      label: string,
      a: number,
      b: number,
      full: number,
      fa: string,
      fb: string,
      lowerIsBetter = false,
    ): GarageStat => ({
      label,
      from: fa,
      to: fb,
      fromShare: Math.min(1, a / full),
      toShare: Math.min(1, b / full),
      better: lowerIsBetter ? b <= a : b >= a,
    });
    const [ta, tb] = [kmh(now), kmh(next)],
      [aa, ab] = [accelOf(now), accelOf(next)],
      [ga, gb] = [gripShare(now.mods, now.parts), gripShare(next.mods, next.parts)],
      // off the road, as the driving model counts it (cars.ts): grass and gravel, and on top of that Hagabanan's dirt, what studded and knobbly tyres are for
      [oa, ob] = [ga * offroadGripShare(now.parts), gb * offroadGripShare(next.parts)],
      [ra, rb] = [
        oa * DRIVING.DIRT_GRIP * dirtGripShare(now.parts),
        ob * DRIVING.DIRT_GRIP * dirtGripShare(next.parts),
      ],
      [da, db] = [damageShare(now.mods, now.parts), damageShare(next.mods, next.parts)],
      [ba, bb] = [brakeShare(now.parts), brakeShare(next.parts)],
      [la, lb] = [landingShare(now.parts), landingShare(next.parts)],
      // how quickly the steering follows the stick, against the car's own (a shorter response time is quicker)
      quickness = (x: Car) => {
        const s = steerResponseOf(x);
        return s > 0 ? c.T.handling.steerResponseS / s : 1; // a response tuned to 0 (?tune=) follows at once: show it as the car's own
      },
      [sa, sb] = [quickness(now), quickness(next)],
      [pa, pb] = [
        raggarOf({ type: c.type, color: this.own.color, decal: this.own.decal, parts: this.own.parts }),
        raggarOf({ type: c.type, color: this.want.paint, decal: this.want.decal, parts: this.want.parts }),
      ];
    return [
      row('Toppfart', ta, tb, BAR_TOP_KMH, ta + ' km/h', tb + ' km/h'),
      row('Acceleration', aa, ab, BAR_ACC, aa.toFixed(1) + ' m/s²', ab.toFixed(1) + ' m/s²'),
      row('Grepp', ga, gb, BAR_GRIP, pct(ga), pct(gb)),
      row('Grepp i terrängen', oa, ob, BAR_GRIP, pct(oa), pct(ob)),
      row('Grepp på banan', ra, rb, BAR_GRIP, pct(ra), pct(rb)),
      row('Krockskada', da, db, 1, pct(da), pct(db), true),
      row('Bromsar', ba, bb, BAR_BRAKE, pct(ba), pct(bb)),
      row('Styrning', sa, sb, BAR_STEER, pct(sa), pct(sb)),
      // how hard a landing hits, which past a speed throws you off (sim/airtime.ts): only for a vehicle offered a part that softens it
      ...(this.softensLandings() ? [row('Landning', la, lb, 1, pct(la), pct(lb), true)] : []),
      row('Raggarpoäng', pa, pb, RAGGAR_MAX, pa.toFixed(1), pb.toFixed(1)),
    ];
  }

  /** Some shelf the car on the lift is offered has a part that softens its landings (the bike's long-travel suspension). */
  private softensLandings(): boolean {
    return !!this.offer?.parts.some(p =>
      shelfFor(p.slot)?.options.some(o => o.effects?.[PART_EFFECTS.LANDING] !== undefined),
    );
  }

  /**
   * A line for under the stats, or null: a tuned EPA-traktor's switch, which the picks would give it, or an EPA's limiter, which holds
   * its top speed whatever a part does (topSpeedOf): shown while the picks would raise it, so the gain a part such as the bench's long
   * gearing or a turbo promises reads as lost, not missing.
   */
  note(): GarageNote | null {
    const c = this.c;
    if (!c) return null;
    const mods = this.want.mods,
      switchable = hasLimiterSwitch({ type: c.type, mods });
    if (!hasLimiterSwitch(c) && switchable)
      return { text: 'T flips the limiter under the wheel: a Volvo’s top speed.', limiterKey: true };
    const limited = c.type === 'epa' && !(switchable && c.limiterOff);
    const top = effectOf(this.want.parts, PART_EFFECTS.TOP_SPEED);
    return limited && top > 1 && top !== effectOf(this.own.parts, PART_EFFECTS.TOP_SPEED)
      ? { text: 'The limiter holds its top speed: what a part adds to it is lost.', limiterKey: false }
      : null;
  }

  private load(offer: LiftOffer) {
    const c = this.c!;
    this.offer = offer;
    this.own = { color: c.color, decal: c.decal, parts: c.parts };
    // a car already in a mixed colour has the own-colour choice picked, so its paint shows as fitted
    const custom = this.isMixed(c.color);
    this.want = { fix: false, mods: { ...c.mods }, paint: c.color, custom, decal: c.decal, parts: c.parts };
    this.tryOn(c.color, c.decal, c.parts);
  }

  // `parts` is always an object of its own that nothing edits afterwards, so the renderer can tell a change by reference
  private tryOn(color: string, decal: Decal | null, parts: CarParts) {
    if (!this.c) return;
    this.c.color = color;
    this.c.decal = decal;
    this.c.parts = parts;
  }

  /** Which paint job a colour makes: the car's own colour or a listed paint (its own #rrggbb), or any mixed colour (one key for all). */
  private paintJobKey(paint: string) {
    return paint === this.own.color || this.offer?.paints.some(p => p.paint === paint) ? paint : MIXED_PAINT_KEY;
  }

  private isSpecial(paint: string) {
    return !!this.offer?.paints.find(p => p.paint === paint)?.special;
  }
  // a colour mixed to order: none of the listed paints (a car's colour is its type's, one of his specials, or mixed)
  private isMixed(paint: string) {
    return isHexColour(paint) && !this.offer?.paints.some(p => p.paint === paint);
  }

  private jobs(): { job: LiftJob; kr: number }[] {
    const o = this.offer,
      c = this.c,
      w = this.want,
      out: { job: LiftJob; kr: number }[] = [];
    if (!o || !c) return out;
    if (w.fix && o.fixKr) out.push({ job: { kind: LIFT_JOBS.FIX, kr: o.fixKr }, kr: o.fixKr });
    for (const u of o.upgrades)
      if (w.mods[u.upgrade] && !u.fitted) out.push({ job: { kind: LIFT_JOBS.UPGRADE, upgrade: u.upgrade }, kr: u.kr });
    const paint = o.paints.find(p => p.paint === w.paint);
    if (w.paint !== this.own.color) {
      if (paint) out.push({ job: { kind: LIFT_JOBS.PAINT, paint: w.paint }, kr: paint.kr });
      else if (w.custom && isHexColour(w.paint))
        out.push({ job: { kind: LIFT_JOBS.CUSTOM_PAINT, paint: w.paint }, kr: o.customPaintKr });
    }
    if (w.decal !== this.own.decal)
      out.push({
        job: { kind: LIFT_JOBS.DECAL, decal: w.decal },
        kr: w.decal ? (o.decals.find(d => d.decal === w.decal)?.kr ?? 0) : 0,
      });
    for (const p of o.parts) {
      const id = w.parts[p.slot] ?? null;
      if (id === (this.own.parts[p.slot] ?? null)) continue;
      out.push({
        job: { kind: LIFT_JOBS.PART, slot: p.slot, id },
        kr: id ? (p.options.find(x => x.id === id)?.kr ?? 0) : 0,
      });
    }
    return out;
  }

  // the own-colour choice, last on the special paint shelf: picking it opens the colour picker, which starts from the paint wanted
  private customChoice(o: LiftOffer, choice: ChoiceMaker): Choice {
    const w = this.want,
      fitted = w.custom && w.paint === this.own.color && this.isMixed(w.paint); // the car's own mixed colour, kept
    return {
      choice: choice(
        CUSTOM_PAINT_NAME,
        fitted ? 'The paint it has' : 'Any colour, mixed to order',
        // a listed paint landed on in the picker is billed as that paint; the car's own colour, not moved yet, at the price of a mix
        fitted
          ? 'Fitted'
          : fmtKr(
              (w.custom && w.paint !== this.own.color && o.paints.find(p => p.paint === w.paint)?.kr) ||
                o.customPaintKr,
            ),
        w.custom,
        {
          swatch: w.custom ? w.paint : WHEEL_SWATCH,
        },
      ),
      set: () => {
        w.custom = true;
      },
    };
  }

  // the choices on a shelf, each with what picking it does
  private shelf(cat: GarageShelf = this.cat): Choice[] {
    const o = this.offer,
      c = this.c,
      w = this.want;
    if (!o || !c) return [];
    const choice = (
      name: string,
      help: string,
      price: string,
      picked: boolean,
      extra: Partial<GarageChoice> = {},
    ): GarageChoice => ({
      name,
      help,
      price,
      swatch: null,
      picked,
      locked: false,
      ...extra,
    });
    if (cat === GARAGE_SHELVES.FIX) {
      if (!o.fixKr) return [{ choice: choice('Hel', 'Not a dent on it', 'Fitted', true), set: () => {} }];
      return [
        {
          choice: choice('Som den ä', 'Dents and all', '', !w.fix),
          set: () => {
            w.fix = false;
          },
        },
        {
          choice: choice('Laga', 'Mends every dent', fmtKr(o.fixKr), w.fix),
          set: () => {
            w.fix = true;
          },
        },
      ];
    }
    if (cat === GARAGE_SHELVES.PAINT || cat === GARAGE_SHELVES.SPECIAL) {
      const own = cat === GARAGE_SHELVES.SPECIAL ? [this.customChoice(o, choice)] : [];
      const listed = o.paints
        .filter(p => p.special === (cat === GARAGE_SHELVES.SPECIAL))
        .map(p => {
          const own = p.paint === this.own.color;
          return {
            choice: choice(
              p.name,
              own ? 'The paint it has' : p.special ? 'Only at Plåt-Pelle’s' : 'A full respray',
              own ? 'Fitted' : fmtKr(p.kr),
              w.paint === p.paint && !w.custom,
              {
                swatch: p.paint,
              },
            ),
            set: () => {
              w.paint = p.paint;
              w.custom = false;
            },
          };
        });
      return [...listed, ...own];
    }
    if (cat === GARAGE_SHELVES.DECAL) {
      const none: Choice = {
        choice: choice(
          'Ingen',
          o.decals.length ? 'Just paint' : 'It has no panels for one',
          this.own.decal === null ? 'Fitted' : 'Free',
          w.decal === null,
        ),
        set: () => {
          w.decal = null;
        },
      };
      return [
        none,
        ...o.decals.map(d => ({
          choice: choice(
            d.name,
            'Painted by hand',
            this.own.decal === d.decal ? 'Fitted' : fmtKr(d.kr),
            w.decal === d.decal,
          ),
          set: () => {
            w.decal = d.decal;
          },
        })),
      ];
    }
    if (isPartSlot(cat)) return this.partShelf(cat, o, choice);
    const u = o.upgrades.find(x => x.upgrade === cat)!;
    return [
      {
        choice: choice(
          'Standard',
          u.fitted ? 'Doesn’t come off again' : 'As it is',
          u.fitted ? '' : 'Fitted',
          !w.mods[cat],
          { locked: u.fitted },
        ),
        set: () => {
          w.mods[cat] = false;
        },
      },
      {
        choice: choice(u.name, u.help, u.fitted ? 'Fitted' : fmtKr(u.kr), w.mods[cat]),
        set: () => {
          w.mods[cat] = true;
        },
      },
    ];
  }

  // a part's shelf from the catalogue: the stock part first, then each option with its price; a pick replaces `want.parts` with a new object
  private partShelf(
    slot: PartSlot,
    o: LiftOffer,
    choice: (name: string, help: string, price: string, picked: boolean) => GarageChoice,
  ): Choice[] {
    const shelf = shelfFor(slot),
      offer = o.parts.find(p => p.slot === slot);
    if (!shelf || !offer) return [];
    const w = this.want,
      own = this.own.parts[slot] ?? null,
      owns = (sets: PartSets) => hasSets(this.own.parts, sets), // a preset is fitted while the car wears all it sets
      pickPart = (id: string | null) => () => {
        const { [slot]: _off, ...rest } = w.parts;
        w.parts = id === null ? rest : { ...rest, [slot]: id };
      },
      // a preset sets other slots and stores nothing of its own; it shows as picked while they all match
      pickSets = (sets: PartSets) => () => {
        w.parts = withSets(w.parts, sets);
      },
      price = (kr: number, fitted: boolean) => (fitted ? 'Fitted' : kr === 0 ? 'Free' : fmtKr(kr)),
      stockSets = shelf.stockSets,
      stock: Choice = {
        choice: choice(
          shelf.stock.name,
          shelf.stock.help,
          (stockSets ? owns(stockSets) : own === null) ? 'Fitted' : 'Free',
          stockSets ? hasSets(w.parts, stockSets) : (w.parts[slot] ?? null) === null,
        ),
        set: stockSets ? pickSets(stockSets) : pickPart(null),
      },
      options: Choice[] = shelf.options.map(opt => ({
        choice: choice(
          opt.name,
          opt.help,
          price(offer.options.find(x => x.id === opt.id)?.kr ?? opt.kr, opt.sets ? owns(opt.sets) : own === opt.id),
          opt.sets ? hasSets(w.parts, opt.sets) : w.parts[slot] === opt.id,
        ),
        set: opt.sets ? pickSets(opt.sets) : pickPart(opt.id),
      }));
    options.splice(shelf.stockAt ?? 0, 0, stock);
    return options;
  }
}
