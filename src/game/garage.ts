// Plåt-Pelle's garage (#3): the lift's jobs on one screen, where what you pick shows on the car
// before you pay, and one bill pays for it all. Skroten (skroten.ts) still prices, refuses and does each job; this keeps the
// choices and the try-on. garage-hud.ts draws it. No three.js or DOM here.

import { wrap } from '#world/math';
import { type Car, NO_FLAT } from './cars';
import { fmtKr, type Wallet } from './economy';
import { tooFastToGetOut } from './player';
import type { RecentColours } from './recent-colours';
import { isHexColour } from './sim/colour';
import type { Decal } from './sim/paint-jobs';
import {
  accelOf,
  type CarMods,
  damageShare,
  gripShare,
  hasLimiterSwitch,
  topSpeedOf,
  UPGRADE_ORDER,
  type Upgrade,
} from './sim/upgrades';
import { LIFT_JOBS, type LiftJob, type LiftOffer, paintName, type Skroten, shortLine } from './skroten';
import type { GameState } from './state';

/** The garage's shelves besides the upgrades, which are a shelf each under their own names (sim/upgrades.ts). */
export const GARAGE_SHELVES = { FIX: 'fix', PAINT: 'paint', SPECIAL: 'special', DECAL: 'decal' } as const;
export type GarageShelf = (typeof GARAGE_SHELVES)[keyof typeof GARAGE_SHELVES] | Upgrade;
export const GARAGE_TAB_IDS = { WORK: 'work', PAINT: 'paint' } as const;
export type GarageTab = (typeof GARAGE_TAB_IDS)[keyof typeof GARAGE_TAB_IDS];
export const GARAGE_TABS: readonly { id: GarageTab; label: string; cats: readonly GarageShelf[] }[] = [
  { id: GARAGE_TAB_IDS.WORK, label: 'Verkstan', cats: [GARAGE_SHELVES.FIX, ...UPGRADE_ORDER] },
  {
    id: GARAGE_TAB_IDS.PAINT,
    label: 'Lack & dekor',
    cats: [GARAGE_SHELVES.PAINT, GARAGE_SHELVES.SPECIAL, GARAGE_SHELVES.DECAL],
  },
];
export const SHELF_LABELS: Readonly<Record<GarageShelf, string>> = {
  [GARAGE_SHELVES.FIX]: 'Laga',
  engine: 'Motor',
  springs: 'Fjädring',
  body: 'Kaross',
  [GARAGE_SHELVES.PAINT]: 'Lack',
  [GARAGE_SHELVES.SPECIAL]: 'Speciallack',
  [GARAGE_SHELVES.DECAL]: 'Dekor',
};
const CUSTOM_PAINT_NAME = 'Egen färg';
// the own-colour choice's swatch while it isn't picked: a colour wheel, as CSS
const WHEEL_SWATCH = 'conic-gradient(#e0554f, #e8c34a, #6bbf59, #4ab5c4, #5b6fd6, #b45bc8, #e0554f)';
const MANY_DONE = '”Klart! Den känner du knappt igen. Snuten inte heller, hoppas ja.”';
const KMH_PER_MS = 3.6;
const SPIN_RAD_PER_PX = 0.009; // a drag across a 700 px wide middle turns the car a full round
// where each stat's bar is full: a little over the best a car on the lift gets to
const BAR_TOP_KMH = 200,
  BAR_ACC = 14,
  BAR_GRIP = 1.6;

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
}

/** The garage's state: the car on the lift, the open shelf, and what you've picked for it. */
export class Garage {
  private readonly g: GarageDeps;
  private c: Car | null = null;
  private offer: LiftOffer | null = null;
  private own = { color: '', decal: null as Decal | null }; // the car's look before any try-on
  private want = {
    fix: false,
    mods: { engine: false, springs: false, body: false } as CarMods,
    paint: '',
    custom: false, // the colour comes from the colour picker (the own-colour choice), not from a shelf's list
    decal: null as Decal | null,
  };
  private said: string | null = null;
  tab: GarageTab = GARAGE_TAB_IDS.WORK;
  cat: GarageShelf = GARAGE_SHELVES.FIX;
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
    this.tab = GARAGE_TAB_IDS.WORK;
    this.cat = offer.fixKr ? GARAGE_SHELVES.FIX : 'engine';
    this.said = null;
    this.turn = 0;
    this.version++;
    return true;
  }

  /** Closes, and puts the car's own look back on it, facing the way it drove in. */
  close() {
    if (!this.c) return;
    this.tryOn(this.own.color, this.own.decal);
    this.turn = 0;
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
    if (this.c) this.turn = wrap(this.turn + px * SPIN_RAD_PER_PX);
  }

  /** Every frame: closes once the car leaves the lift, drives off, the police come or Skroten closes (he won't work then). */
  settle() {
    const c = this.c;
    if (c && (this.g.game.pcar !== c || this.g.skroten.liftRepairKr() === null || tooFastToGetOut(c))) this.close();
  }

  setTab(id: GarageTab) {
    const tab = GARAGE_TABS.find(t => t.id === id);
    if (!tab) return;
    this.tab = id;
    this.cat = tab.cats[0];
    this.said = null;
    this.version++;
  }
  stepTab(d: 1 | -1) {
    const i = GARAGE_TABS.findIndex(t => t.id === this.tab);
    this.setTab(GARAGE_TABS[(i + d + GARAGE_TABS.length) % GARAGE_TABS.length]!.id);
  }
  setShelf(cat: GarageShelf) {
    this.cat = cat;
    this.said = null;
    this.version++;
  }
  stepShelf(d: 1 | -1) {
    const cats = this.cats(),
      i = cats.indexOf(this.cat);
    this.setShelf(cats[(i + d + cats.length) % cats.length]!);
  }
  /** The open tab's shelves. */
  cats(): readonly GarageShelf[] {
    return GARAGE_TABS.find(t => t.id === this.tab)!.cats;
  }

  /** The colour picker is open: the own-colour choice is picked on the open paint shelf. */
  get customOpen() {
    return !!this.c && this.cat === GARAGE_SHELVES.PAINT && this.want.custom;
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
   * change (the colour goes back to the car's own, or leaves it), so a drag isn't cut by a redraw.
   */
  setCustomColour(hex: string) {
    if (!this.customOpen || !isHexColour(hex)) return;
    const was = this.want.paint;
    this.want.paint = hex;
    this.tryOn(hex, this.want.decal);
    if ((hex === this.own.color) !== (was === this.own.color)) {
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
      return w.paint !== this.own.color && this.isSpecial(w.paint) === (cat === GARAGE_SHELVES.SPECIAL);
    if (cat === GARAGE_SHELVES.DECAL) return w.decal !== this.own.decal;
    return w.mods[cat] !== this.c?.mods[cat];
  }

  /** Picks the i-th choice on the open shelf, and tries it on. */
  pick(i: number) {
    const s = this.shelf()[i];
    if (!s || s.choice.locked) return;
    s.set();
    this.tryOn(this.want.paint, this.want.decal);
    this.said = null;
    this.version++;
  }

  /** Takes every pick back off. */
  undo() {
    if (!this.c || !this.offer) return;
    this.tryOn(this.own.color, this.own.decal); // load reads the car's own look off the car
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
    this.tryOn(this.own.color, this.own.decal); // he paints from the car's own look, as on his menus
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
        return this.want.custom
          ? '”Vilken färg du vill. Ja blandar själv, för ' + fmtKr(o.customPaintKr) + '.”'
          : '”Vicken färg ska den ha? ' + price(GARAGE_SHELVES.PAINT) + ', vilken du vill.”';
      case GARAGE_SHELVES.SPECIAL:
        return '”Dom här har ingen annan. ' + price(GARAGE_SHELVES.SPECIAL) + ', å du blir ensam i stan om färgen.”';
      case GARAGE_SHELVES.DECAL:
        return o.decals.length
          ? '”Lite dekor? Ja målar för hand, så den blir som ingen annans.”'
          : '”På en traktor? Dä finns ju ingen plåt å måla på.”';
    }
  }

  /** What the picks do to the car, now → with them. */
  stats(): GarageStat[] {
    const c = this.c;
    if (!c) return [];
    const now = c,
      next = { ...c, mods: this.want.mods },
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
      [ga, gb] = [gripShare(now.mods), gripShare(next.mods)],
      [da, db] = [damageShare(now.mods), damageShare(next.mods)];
    return [
      row('Toppfart', ta, tb, BAR_TOP_KMH, ta + ' km/h', tb + ' km/h'),
      row('Acceleration', aa, ab, BAR_ACC, aa.toFixed(1) + ' m/s²', ab.toFixed(1) + ' m/s²'),
      row('Grepp', ga, gb, BAR_GRIP, pct(ga), pct(gb)),
      row('Krockskada', da, db, 1, pct(da), pct(db), true),
    ];
  }

  /** A tuned EPA-traktor's switch, which the picks would give it: a line for under the stats, or null. */
  note(): string | null {
    const c = this.c;
    return c && !hasLimiterSwitch(c) && hasLimiterSwitch({ type: c.type, mods: this.want.mods })
      ? 'T flips the limiter under the wheel: a Volvo’s top speed.'
      : null;
  }

  private load(offer: LiftOffer) {
    const c = this.c!;
    this.offer = offer;
    this.own = { color: c.color, decal: c.decal };
    this.want = { fix: false, mods: { ...c.mods }, paint: c.color, custom: false, decal: c.decal };
    this.tryOn(c.color, c.decal);
  }

  private tryOn(color: string, decal: Decal | null) {
    if (!this.c) return;
    this.c.color = color;
    this.c.decal = decal;
  }

  private isSpecial(paint: string) {
    return !!this.offer?.paints.find(p => p.paint === paint)?.special;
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
    return out;
  }

  // the own-colour choice, last on the paint shelf: picking it opens the colour picker, which starts from the paint wanted
  private customChoice(o: LiftOffer, choice: ChoiceMaker): Choice {
    const w = this.want;
    return {
      choice: choice(CUSTOM_PAINT_NAME, 'Any colour, mixed to order', fmtKr(o.customPaintKr), w.custom, {
        swatch: w.custom ? w.paint : WHEEL_SWATCH,
      }),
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
      const own = cat === GARAGE_SHELVES.PAINT ? [this.customChoice(o, choice)] : [];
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
          o.decals.length ? 'Just paint' : 'A tractor has no panels for one',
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
}
