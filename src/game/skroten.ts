// Skroten buys the car you drive in (#76): drive onto its ring, press E, and Plåt-Pelle makes an offer by the car's model and damage.
// He mends, upgrades and paints the car you drive onto the workshop's lift (special paints and decals too), and sells the cars on his lot: press E by one for his price. None of it with the police after you or outside his opening hours, and he never buys a police car.
// On foot you can talk to him. main.ts passes in the menu plate, the wallet and what happens to the car. No three.js or DOM here.
import { type Car, type CarForSale, NO_FLAT } from './cars';
import {
  CUSTOM_PAINT_KR,
  carPrice,
  DECAL_KR,
  earn,
  fmtKr,
  pay,
  RESPRAY_KR,
  repairPrice,
  SPECIAL_PAINT_KR,
  salePrice,
  UPGRADE_KR,
  type Wallet,
} from './economy';
import { closedLine, SKROTEN_HOURS } from './opening-hours';
import type { MenuItem } from './pets';
import { tooFastToGetOut } from './player';
import { PART_SLOTS, type PartSlot } from './sim/car-part-types';
import { optionOf, partsFor, shelfFor } from './sim/car-parts';
import { isHexColour } from './sim/colour';
import {
  DECAL_NAMES,
  DECAL_ORDER,
  DECALS,
  type Decal,
  takesDecal,
  takesPaint,
  WORKSHOP_PAINTS,
} from './sim/paint-jobs';
import { Keeper } from './sim/riding';
import { UPGRADES, type Upgrade, upgradesFor } from './sim/upgrades';
import type { CarType } from './sim/vehicle-spec';
import { LIFT_RING_M, type YardCar, yardHeading, yardToWorld } from './skroten-yard';
import type { GameState } from './state';

/** How his lines begin in a toast or on the menu plate. */
export const OWNER_SAYS = 'Plåt-Pelle: ';
const TALK_M = 3; // how close you stand to talk to him
const SALE_REACH_M = 5; // his price stays on the plate while you stand this close to the car; a little over the reach to get in
const NO_POLICE = OWNER_SAYS + '”En polisbil? Ä du inte klok? Den rör ja inte.”';
const LENT = OWNER_SAYS + '”Den där ä ju raggarns. Lånegrejer köper jag inte.”';
const CHASED = OWNER_SAYS + '”Inte mä snuten i hälarna! Kom tebaks när du ä av mä dom.”';
const CLOSED = OWNER_SAYS + closedLine(SKROTEN_HOURS);
/** Plåt-Pelle's line when the wallet is short, without his name: the garage says it over the shelf. */
export const shortLine = (kr: number) => '”' + fmtKr(kr) + ', sa ja. Kom tebaks när du har pengarna.”';
const SHORT = (kr: number) => OWNER_SAYS + shortLine(kr);
const UPGRADE_NAMES: Readonly<Record<Upgrade, string>> = {
  engine: 'Trimma motorn',
  springs: 'Sportfjädring',
  body: 'Förstärkt kaross',
};
const UPGRADE_DONE: Readonly<Record<Upgrade, string>> = {
  engine: '”Nu går ho! Säj inte till snuten va ja gjort.”',
  springs: '”Nu ligger ho som klistrad på vägen.”',
  body: '”Ja har svetsat in lite extra plåt. Nu tål ho en smäll.”',
};
const DECAL_DONE: Readonly<Record<Decal, string>> = {
  [DECALS.FLAMES]: '”Flammor! Nu ser den snabb ut, i alla fall.”',
  [DECALS.STRIPES]: '”Rallyränder. Nu ä dä bara å hitta en grusväg.”',
  [DECALS.RALLY_NUMBER]: '”Sextinie. Dä va mitt nummer när ja körde folkrace. Hehe.”',
};
const EPA_TUNED =
  '”En trimmad EPA? Dä har ja aldrig gjort förut. Aldrig nånsin. Å knappen under ratten har du inte fått av mej.”'; // the key for the switch is on the speed plate (prompt.ts)
const RESPRAY_DONE = '”Snyggt! Som från fabriken.”';
const DECAL_OFF = '”Bort mä den. Dä kostar inget.”';
const CUSTOM_PAINT_DONE = '”Precis den färgen, ja? Ja blandade den själv. Den blev bra.”';
const STOCK_PART_BACK = '”Tebaks som den va. Dä kostar inget.”';
const PART_DONE = '”Klart! Så där ja.”';
const specialDone = (name: string) => '”' + name + '! Den kommer folk å prata om.”';

/** One job on the lift, as the garage (#3) asks for it. */
export const LIFT_JOBS = {
  FIX: 'fix',
  UPGRADE: 'upgrade',
  PAINT: 'paint',
  CUSTOM_PAINT: 'custom-paint',
  DECAL: 'decal',
  PART: 'part',
} as const;
export type LiftJob =
  | { kind: typeof LIFT_JOBS.FIX; kr: number } // kr: the price on the bill; a changed price isn't charged
  | { kind: typeof LIFT_JOBS.UPGRADE; upgrade: Upgrade }
  | { kind: typeof LIFT_JOBS.PAINT; paint: string }
  | { kind: typeof LIFT_JOBS.CUSTOM_PAINT; paint: string } // any #rrggbb, mixed to order (#1044)
  | { kind: typeof LIFT_JOBS.DECAL; decal: Decal | null }
  | { kind: typeof LIFT_JOBS.PART; slot: PartSlot; id: string | null }; // null: the stock part back, free

/** Everything the lift sells for a car, with its prices, for the garage (#3) to draw. */
export interface LiftOffer {
  fixKr: number; // what he asks to mend it: 0 for a whole car
  upgrades: readonly { upgrade: Upgrade; name: string; help: string; kr: number; fitted: boolean }[];
  paints: readonly { paint: string; name: string; kr: number; special: boolean }[]; // the car type's paints, then his special ones; none for one he can't respray (takesPaint)
  customPaintKr: number; // his price to mix any colour
  decals: readonly { decal: Decal; name: string; kr: number }[]; // none for a tractor, which has no panels for one
  parts: readonly { slot: PartSlot; fitted: string | null; options: readonly { id: string; kr: number }[] }[]; // the shelves that fit the car (sim/car-parts.ts); `fitted` is the option it wears, null for the stock part
}
/** What he says when you talk to him on foot, one after the other. */
export const OWNER_LINES = [
  '”Tjena! Har du nån bil du vill bli av mä? Kör in den på ringen.”',
  '”Ja köper allt som rullar. Å dä mesta som inte gör dä.”',
  '”Polisbilar rör ja inte. Ja ä inte dum.”',
  '”Bilarna vid skylten å under taket ä till salu. Fint skick. Nästan.”',
  '”Ä bilen tilltufsad? Kör in den på lyften i verkstan, så lagar ja den.”',
  '”Vill du ha mer fart i kärran? Lyften, i verkstan. Ja trimmar allt.”',
  '”Fråga inte var bilarna kommer ifrån, så frågar inte ja heller.”',
  '”Den där Volvon har stått här sen sjuttifem. Den blir aldrig klar.”',
];

/** What Skroten reads from the rest of the game. */
export interface SkrotenDeps {
  game: Pick<GameState, 'inCar' | 'pcar' | 'ride'>;
  player: { readonly x: number; readonly z: number };
  readonly owner: { readonly x: number; readonly z: number } | null; // where Plåt-Pelle is (yard-owner.ts); null while he's in his hut
  readonly stars: number;
  readonly isOpen: boolean; // it is inside SKROTEN_HOURS
  openMenu(
    kind: string,
    title: string,
    items: MenuItem[],
    pick: (k: string) => void,
    stay?: (() => boolean) | null,
  ): void;
  toast(msg: string, secs?: number): void;
  atSkroten(): boolean; // the car you drive stands on Skroten's ring
  liftAt: { readonly x: number; readonly z: number } | null; // the middle of the workshop's lift bay; null with no workshop
  modelId(c: Car): string | undefined; // the model the car wears, if it has one
  carName(c: Car): string;
  wallet: Wallet; // the HUD shows whatever it holds
  sellCar(c: Car): void; // puts you on foot beside the car, and takes the car away
  openGarage(c: Car): void; // the garage (#3): the lift's jobs on their own screen
}

/** Skroten's offer and the sale. */
export class Skroten {
  private readonly g: SkrotenDeps;
  private said = 0;

  constructor(g: SkrotenDeps) {
    this.g = g;
  }

  // why Plåt-Pelle won't deal with you now, whatever the car, or null when he will
  private refusesYou(): string | null {
    if (this.g.stars) return CHASED;
    return this.g.isOpen ? null : CLOSED;
  }

  /** He does business with you now: no police after you, and open. */
  deals() {
    return this.refusesYou() === null;
  }

  // what Skroten pays for c, or the reason it won't buy it
  private offer(c: Car): number | string {
    return (
      this.refusesYou() ??
      (c.lent ? LENT : null) ??
      carPrice(c.type, this.g.modelId(c), c.dmg, c.flat !== NO_FLAT) ??
      NO_POLICE
    );
  }

  // why Plåt-Pelle won't touch c on the lift, or null when he will
  private refusesLift(c: Car): string | null {
    return this.refusesYou() ?? (repairPrice(c.type, this.g.modelId(c), 0) === null ? NO_POLICE : null);
  }

  // what he asks to mend c, a flat tyre included: 0 for a whole car
  private repairKr(c: Car) {
    return repairPrice(c.type, this.g.modelId(c), c.dmg, c.flat !== NO_FLAT) ?? 0;
  }

  // the car you drive stands on the lift
  private onLift(c: Car | null): c is Car {
    const { game, liftAt } = this.g;
    return !!(
      game.inCar &&
      c &&
      c === game.pcar &&
      liftAt &&
      Math.hypot(c.x - liftAt.x, c.z - liftAt.z) < LIFT_RING_M // on the ring that is drawn
    );
  }

  /** You stand on foot next to Plåt-Pelle, nearer him than `car` (the car E would get you into), so E right after getting out on the ring gets you back in. */
  nearOwner(car?: { x: number; z: number } | null) {
    const { game, player, owner } = this.g;
    if (!owner) return false;
    const d = Math.hypot(player.x - owner.x, player.z - owner.z);
    return !game.ride && d < TALK_M && (!car || d < Math.hypot(player.x - car.x, player.z - car.z));
  }

  /** E next to him: his next line, or a word about the police or the hour. */
  talk = () => {
    const { stars, isOpen, toast } = this.g;
    if (stars) toast(OWNER_SAYS + '”Försvinn! Du har ju snuten efter dej!”', 3);
    else if (!isOpen) toast(CLOSED, 3.5);
    else toast(OWNER_SAYS + OWNER_LINES[this.said++ % OWNER_LINES.length], 4);
  };

  /**
   * E on the ring: Skroten's offer for the car you drive, on the menu plate; on the lift, his garage. False when there is none:
   * elsewhere, or refused (it says why).
   */
  open = () => {
    const { game, openMenu, toast, atSkroten } = this.g,
      c = game.pcar;
    if (this.onLift(c)) return this.openLift(c);
    if (!game.inCar || !c || !atSkroten()) return false;
    const kr = this.offer(c);
    if (typeof kr === 'string') {
      toast(kr, 3.5);
      return false;
    }
    openMenu(
      'skrot',
      OWNER_SAYS + '”Den där? Ja ger dej ' + fmtKr(kr) + ' för den.”',
      [
        ['sell', 'Sälj <small>' + fmtKr(kr) + '</small>'],
        ['no', 'Nä, ja behåller den'],
      ],
      k => {
        if (k === 'sell') this.sell(c);
      },
      () => game.pcar === c && atSkroten() && !tooFastToGetOut(c) && this.deals(),
    );
    return true;
  };

  // the garage on the car you drive onto the lift, or false when he won't work on it
  private openLift(c: Car) {
    const no = this.refusesLift(c);
    if (no) {
      if (c.dmg > 0 || c.flat !== NO_FLAT) this.g.toast(no, 3.5); // a whole car: E gets you out, as the prompt says, without a word every time
      return false;
    }
    this.g.openGarage(c);
    return true;
  }

  // the car stands still on the lift: what a job asks first
  private readyOnLift(c: Car) {
    return this.onLift(c) && !tooFastToGetOut(c);
  }

  // each job is checked and priced again at the moment of paying: stars or closing time can come while the garage is open, and the car can drive off
  // before it closes. `done` does the job once it's paid for, and says what he says. True when it was done.
  private work(c: Car, kr: number, done: () => string): boolean {
    const { toast, wallet } = this.g;
    if (!this.readyOnLift(c)) return false;
    const no = this.refusesLift(c);
    if (no) toast(no, 3.5);
    else if (!pay(wallet, kr)) toast(SHORT(kr), 3.5);
    else {
      toast(OWNER_SAYS + done() + (kr ? ' −' + fmtKr(kr) + '.' : ''), 4);
      return true;
    }
    return false;
  }

  // `shown` is the price on the bill: if the car took more damage since, he takes nothing (the garage names the new price)
  private repair(c: Car, shown: number) {
    const kr = this.repairKr(c);
    if (kr !== shown) return false;
    return (
      !!kr &&
      this.work(c, kr, () => {
        c.dmg = 0;
        c.flat = NO_FLAT; // a burst tyre too: a mended car drives straight
        return '”Så där! Som ny. Nästan.”';
      })
    );
  }

  private upgrade(c: Car, u: Upgrade) {
    return (
      !c.mods[u] &&
      upgradesFor(c.type).includes(u) &&
      this.work(c, UPGRADE_KR[u], () => {
        c.mods[u] = true;
        return u === 'engine' && c.type === 'epa' ? EPA_TUNED : UPGRADE_DONE[u];
      })
    );
  }

  // fits an option of a shelf that fits the car, or takes the part off (id null: free); the car gets a new `parts` object, which the renderer notices
  private part(c: Car, slot: PartSlot, id: string | null) {
    const shelf = shelfFor(slot),
      option = shelf && optionOf(shelf, id ?? undefined);
    if (!shelf?.fits(c.type) || (id !== null && !option) || (c.parts[slot] ?? null) === id) return false;
    return this.work(c, option?.kr ?? 0, () => {
      const { [slot]: _off, ...rest } = c.parts;
      c.parts = id === null ? rest : { ...rest, [slot]: id };
      if (slot === PART_SLOTS.NEON) c.neonOff = false; // new neon shows what was paid for
      return option ? (option.done ?? shelf.done ?? PART_DONE) : STOCK_PART_BACK;
    });
  }

  /** The car you drive stands on the lift, and Plåt-Pelle would work on it: his price to mend it (0 for a whole car), else null. */
  liftRepairKr(): number | null {
    const c = this.g.game.pcar;
    return this.onLift(c) && !this.refusesLift(c) ? this.repairKr(c) : null;
  }

  /** Everything the lift sells for c, or why he won't touch it: for the garage (#3). */
  liftOffer(c: Car): LiftOffer | string {
    const no = this.refusesLift(c);
    if (no) return no;
    return {
      fixKr: this.repairKr(c),
      upgrades: upgradesFor(c.type).map(u => ({
        upgrade: u,
        name: UPGRADE_NAMES[u],
        help: upgradeHelp(u, c),
        kr: UPGRADE_KR[u],
        fitted: c.mods[u],
      })),
      paints: takesPaint(c.type)
        ? [
            ...c.T.cols.map(paint => ({ paint, name: paintName(paint), kr: RESPRAY_KR, special: false })),
            ...WORKSHOP_PAINTS.map(({ paint, name }) => ({ paint, name, kr: SPECIAL_PAINT_KR, special: true })),
          ]
        : [],
      customPaintKr: CUSTOM_PAINT_KR,
      decals: takesDecal(c.type) ? DECAL_ORDER.map(decal => ({ decal, name: DECAL_NAMES[decal], kr: DECAL_KR })) : [],
      parts: partsFor(c.type).map(shelf => ({
        slot: shelf.slot,
        fitted: optionOf(shelf, c.parts[shelf.slot])?.id ?? null,
        options: shelf.options.map(({ id, kr }) => ({ id, kr })),
      })),
    };
  }

  /** Does one job on c and takes its price, asked again now: for the garage (#3). True when it was done. */
  liftJob(c: Car, job: LiftJob): boolean {
    if (job.kind === LIFT_JOBS.FIX) return this.repair(c, job.kr);
    if (job.kind === LIFT_JOBS.UPGRADE) return this.upgrade(c, job.upgrade);
    if (job.kind === LIFT_JOBS.PAINT) {
      const { paint } = job,
        special = WORKSHOP_PAINTS.find(p => p.paint === paint);
      if (!takesPaint(c.type) || paint === c.color || (!special && !otherPaints(c).includes(paint))) return false;
      return this.work(c, special ? SPECIAL_PAINT_KR : RESPRAY_KR, () => {
        c.color = paint;
        return special ? specialDone(special.name) : RESPRAY_DONE;
      });
    }
    if (job.kind === LIFT_JOBS.CUSTOM_PAINT) {
      const { paint } = job;
      if (!takesPaint(c.type) || !isHexColour(paint) || paint === c.color) return false;
      return this.work(c, CUSTOM_PAINT_KR, () => {
        c.color = paint;
        return CUSTOM_PAINT_DONE;
      });
    }
    if (job.kind === LIFT_JOBS.PART) return this.part(c, job.slot, job.id);
    const { decal } = job;
    if (decal === c.decal || (decal && !takesDecal(c.type))) return false; // a police car is turned away before any job (refusesLift)
    return this.work(c, decal ? DECAL_KR : 0, () => {
      c.decal = decal;
      return decal ? DECAL_DONE[decal] : DECAL_OFF;
    });
  }

  /** The car you drive stands on the ring or the workshop's lift, where E asks him first, whatever he then says. */
  here() {
    const { game, atSkroten } = this.g,
      c = game.inCar ? game.pcar : null;
    return this.onLift(c) || (!!c && atSkroten());
  }

  /** The car you drive stands on the ring, and Skroten would make an offer for it. */
  buys() {
    const { game, atSkroten } = this.g;
    return !!(game.inCar && game.pcar && atSkroten() && typeof this.offer(game.pcar) === 'number');
  }

  // the offer is made again at the moment of sale: stars can come while the menu is open, and the car can drive off before it closes
  private sell(c: Car) {
    const { game, toast, wallet, sellCar, atSkroten } = this.g;
    if (game.pcar !== c || !atSkroten() || tooFastToGetOut(c)) return;
    const kr = this.offer(c);
    if (typeof kr === 'string') {
      toast(kr, 3.5);
      return;
    }
    sellCar(c);
    earn(wallet, kr);
    toast(OWNER_SAYS + '”Affärer ä affärer. Ja frågar inte var den kommer ifrån.” +' + fmtKr(kr) + '.', 4);
  }

  /** E by a car on his lot: his price on the menu plate, or why he won't sell it now. */
  offerCar = (c: Car) => {
    const { openMenu, toast, carName } = this.g,
      no = this.refusesYou();
    if (no) {
      toast(no, 3.5);
      return;
    }
    const kr = c.saleKr;
    openMenu(
      'skrot-buy',
      OWNER_SAYS + '”Den där ' + carName(c) + '? ' + fmtKr(kr) + ', å den ä din.”',
      [
        ['buy', 'Köp <small>' + fmtKr(kr) + '</small>'],
        ['no', 'Nä, inte idag'],
      ],
      k => {
        if (k === 'buy') this.buy(c);
      },
      () => this.standsByCar(c),
    );
  };

  // you stand on foot by the car for sale, and he would sell it: what keeps his menu open
  private standsByCar(c: Car) {
    const { game, player } = this.g;
    return !game.ride && this.deals() && c.saleKr > 0 && Math.hypot(player.x - c.x, player.z - c.z) < SALE_REACH_M;
  }

  // all asked again at the moment of paying, as for a sale: stars or closing time can come while the menu is open, and you can walk off before it closes
  private buy(c: Car) {
    const { toast, wallet } = this.g,
      no = this.refusesYou();
    if (!c.saleKr) return;
    if (!no && !this.standsByCar(c)) return; // walked off or got in: no sale, and no word
    if (no) {
      toast(no, 3.5);
      return;
    }
    const kr = c.saleKr;
    if (!pay(wallet, kr)) toast(SHORT(kr), 3.5);
    else {
      c.saleKr = 0;
      c.keeper = Keeper.PLAYER;
      c.bought = true;
      toast(OWNER_SAYS + '”Affärer ä affärer! Den ä din nu. Kör försiktigt.” −' + fmtKr(kr) + '.', 4);
    }
  }
}

/** Skroten's cars for sale as the fleet parks them: in the world, at Plåt-Pelle's price. `typeOf` gives a model's type; a model without one is left out. */
export function carsForSale(lot: readonly YardCar[], typeOf: (model: string) => CarType | undefined): CarForSale[] {
  const out: CarForSale[] = [];
  for (const s of lot) {
    const type = typeOf(s.model),
      kr = type && salePrice(type, s.model);
    if (!type || !kr) continue;
    out.push({ ...yardToWorld(s.u, s.v), h: yardHeading(s.turn), type, model: s.model, colour: s.colour, kr });
  }
  return out;
}

const pct = (share: number) => Math.round(share * 100) + ' %';

// what an upgrade does, from its numbers now (the tunables can change them)
function upgradeHelp(u: Upgrade, c: Car) {
  if (u === 'engine' && c.type === 'epa') return Math.round(UPGRADES.EPA_TOP_MS * 3.6) + ' km/h · a limiter switch';
  if (u === 'engine') return '+' + pct(UPGRADES.ENGINE_TOP - 1) + ' top speed';
  if (u === 'springs') return 'grips and steers better';
  return pct(1 - UPGRADES.BODY_DAMAGE) + ' less crash damage';
}

// the colours a respray can give c: its type's other paints (he turns police cars away before this: refusesLift)
const otherPaints = (c: Car) => c.T.cols.filter(p => p !== c.color);

/**
 * The paints by the names people type, in lower case: each of `stock`'s colours by paintName (several can share one, such as
 * two reds), then his special paints by their own names. What the `car` command paints a car in.
 */
export function paintsByName(stock: readonly string[]): ReadonlyMap<string, readonly string[]> {
  const names = new Map<string, string[]>();
  const add = (name: string, paint: string) => {
    const key = name.toLowerCase(),
      paints = names.get(key) ?? [];
    if (!paints.includes(paint)) names.set(key, [...paints, paint]);
  };
  for (const p of stock) add(paintName(p), p);
  for (const { name, paint } of WORKSHOP_PAINTS) add(name, paint);
  return names;
}

/** A paint's name in Swedish, as Plåt-Pelle would say it: from its hue and how light it is. `paint` is #rrggbb. */
export function paintName(paint: string): string {
  const n = Number.parseInt(paint.slice(1), 16),
    r = (n >> 16) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255,
    hi = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    chroma = hi - lo,
    light = (hi + lo) / 2;
  if (chroma < 0.1) return light < 0.2 ? 'Svart' : light > 0.78 ? 'Vit' : light < 0.4 ? 'Mörkgrå' : 'Grå';
  let hue = hi === r ? ((g - b) / chroma) % 6 : hi === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  hue = (hue * 60 + 360) % 360;
  if (hue >= 25 && hue < 65 && chroma < 0.25 && light > 0.55) return 'Beige';
  const name =
    hue < 15 || hue >= 330
      ? 'röd'
      : hue < 40
        ? 'orange'
        : hue < 70
          ? 'gul'
          : hue < 165
            ? 'grön'
            : hue < 255
              ? 'blå'
              : hue < 290
                ? 'lila'
                : 'rosa';
  if (name === 'röd' && light < 0.36) return 'Vinröd';
  const shade = light < 0.3 ? 'mörk' : light > 0.7 ? 'ljus' : '';
  return shade ? shade[0]!.toUpperCase() + shade.slice(1) + name : name[0]!.toUpperCase() + name.slice(1);
}
