// Money (#76): the player's wallet, prices and payouts, as plain data and pure rules (no three.js, no DOM).
// Selling cars, repairs and paying off a star build on pay / earn. Nothing here draws: the HUD shows whatever the wallet holds.
import { type Commands, parseKr } from './commands';
import { DMG_MAX } from './health';
import type { Upgrade } from './sim/upgrades';

export const START_KR = 200; // what you have in your pocket at the start
/** A trisslott at the kiosk, in kr. */
export const TRISS_KR = 30;
/** A bag of cat treats at the kiosk, in kr. */
export const TREATS_KR = 5;
/** How many cat treats a bag from the kiosk holds. */
export const TREAT_BAG = 3;
/** A korv me brö at the kiosk, in kr. */
export const KORV_KR = 25;
/** A smålandsrulle at the kiosk, in kr: dearer than the korv, and it heals twice as much. */
export const RULLE_KR = 45;
export const RAIN_KR = 1000; // låt det regna: banknotes thrown in the air, for show
const MYNT_KR = 1000; // what the mynt cheat adds
/** The share of your money Gripen! costs, or FINE_PER_STAR_KR per star, whichever is more (0–1). */
export const FINE_SHARE = 0.25;
/** What Gripen! costs at least, per star you had (kr). */
export const FINE_PER_STAR_KR = 100;

// Skroten buys stolen cars: by the model a car wears, else by its type; damage takes the price down to SCRAP_KR. It never buys a police car.
/** What Skroten pays for a wrecked car (kr): it is still worth this much as scrap. */
export const SCRAP_KR = 100;
const CAR_KR_BY_TYPE: Readonly<Record<string, number>> = {
  volvo: 800,
  saab: 1000,
  epa: 500,
  traktor: 1200,
  crosser: 700,
  flakmoped: 500,
};
const CAR_KR_BY_MODEL: Readonly<Record<string, number>> = {
  volvo240: 800,
  saab900: 1000,
  xc70: 1400, // the newest car in the village
  impala1970: 1600, // a raggarbil: a collector pays for it
  'micra-k11': 400,
  'duett-epa': 600,
  'mcb-1189': 900, // a veteran in working order
  'husqvarna-250cr': 900, // a 1983 works crosser: worth more than an old Volvo to the right buyer (#299)
};
const SALE_MARKUP = 2.5; // Plåt-Pelle sells a car on his lot for this many times what he pays for one whole
// Plåt-Pelle mends a car on the workshop's lift for a share of what he pays for one whole, by how damaged it is
const REPAIR_SHARE = 0.5; // what mending a wreck costs, as a share of the car's whole price
export const REPAIR_MIN_KR = 50; // he picks up a spanner for no less
/** What mending a flat tyre (fotanglar) costs on top of the damage (kr): cheap next to limping home on a rim. */
export const TYRE_KR = 100;
/** His upgrades on the lift, by upgrade (kr), the same price for every car: cheaper than a car, dearer than a few trisslotter. */
export const UPGRADE_KR: Readonly<Record<Upgrade, number>> = { engine: 600, springs: 400, body: 500 };
/** A respray in one of the car's own colours (kr). */
export const RESPRAY_KR = 150;
/** A haircut in the barber chair at the salon on Torget (#2924): a new style for less than a respray, the price of three or four trisslotter. */
export const HAIRCUT_KR = 100;
/** One of his special paints, which no car comes in (kr). */
export const SPECIAL_PAINT_KR = 400;
/** A colour mixed to order (kr, #1044): he blends it himself, so more than a stock respray, less than his special paints. */
export const CUSTOM_PAINT_KR = 300;
/** A decal: flames, stripes or a rally number (kr). */
export const DECAL_KR = 500;

/** How many tickets the trisslott vinstplan counts its wins in. */
export const TRISS_TICKETS = 100_000;
/**
 * The trisslott vinstplan: of every TRISS_TICKETS tickets, how many win each prize, as [kr, tickets]; the rest lose.
 * One ticket in ten wins, most of them a ticket back, and about a fifth of the money comes back.
 */
export const TRISS_PLAN: readonly (readonly [number, number])[] = [
  [30, 8_000],
  [60, 1_200],
  [100, 450],
  [200, 200],
  [500, 100],
  [1000, 40],
  [10_000, 10],
];

/** The stakes Janne Vegas, the pizzeria's gaming machine (#2999), plays for (kr a spin): INSATS steps through them between spins. */
export const SLOT_STAKES_KR = [5, 10, 20, 50, 100] as const;
/** What goes into Janne Vegas's credit at a time (kr): the coin it takes from your wallet. */
export const SLOT_COIN_KR = 10;
/** How many spins the Janne Vegas vinstplan counts its wins in. */
export const SLOT_SPINS = 10_000;
/**
 * The Janne Vegas vinstplan: of every SLOT_SPINS spins, how many win each prize, as [× stake, spins]; the rest lose.
 * A win on about one spin in four (25.4 %), most of them the stake back, and 87.0 % of the money comes back: a
 * restaurant machine's return, kinder than the trisslott's.
 */
export const SLOT_PLAN: readonly (readonly [number, number])[] = [
  [1, 1500],
  [2, 600],
  [5, 200],
  [10, 150],
  [25, 60],
  [50, 20],
  [100, 10],
];
/** The stake after `kr` as INSATS steps through SLOT_STAKES_KR, round from the highest to the lowest. */
export function nextSlotStake(kr: number): number {
  const i = SLOT_STAKES_KR.indexOf(kr as (typeof SLOT_STAKES_KR)[number]);
  return SLOT_STAKES_KR[(i + 1) % SLOT_STAKES_KR.length];
}
/** Janne Vegas's Dubbla stops here (× stake): a double that would win more than this is refused, never cut down. */
export const SLOT_DOUBLE_CAP = 100;

export interface Wallet {
  kr: number;
}

export const newWallet = (): Wallet => ({ kr: START_KR });

/** Money as the game shows it, in Swedish style: 10 000 riksdaler (everyday Swedish for kronor, said to sound a little funny; the same in the plural). */
export const fmtKr = (n: number) => n.toLocaleString('sv-SE') + ' riksdaler';

/** Takes n kr if the wallet holds that much. False, and nothing taken, when it doesn't. */
export function pay(w: Wallet, n: number): boolean {
  if (n < 0 || w.kr < n) return false;
  w.kr -= n;
  return true;
}

export function earn(w: Wallet, n: number) {
  w.kr += Math.max(0, n);
}

/** What the kiosk says when you can't pay kr. */
export const brokeLine = (kr: number) => '”Dä blir ' + fmtKr(kr) + '. Va, har du inga pengar? Nä, då blir dä inget.”';

// what a vinstplan of [prize, count] pays out of `total`, from a roll r in [0, 1): 0 past its last prize
function fromPlan(plan: readonly (readonly [number, number])[], total: number, r: number): number {
  let x = r * total;
  for (const [prize, n] of plan) {
    if (x < n) return prize;
    x -= n;
  }
  return 0;
}

/** What a ticket pays, from a roll r in [0, 1): 0 for a losing ticket. */
export const trissPrize = (r: number): number => fromPlan(TRISS_PLAN, TRISS_TICKETS, r);

/** What a Janne Vegas spin wins, in multiples of the stake, from a roll r in [0, 1): 0 for a losing spin. */
export const slotTimes = (r: number): number => fromPlan(SLOT_PLAN, SLOT_SPINS, r);

/** What Skroten pays for a car of this type and model at this much damage, less a tyre for a flat one, in round tens; never below scrap; null when it won't buy it. */
export function carPrice(type: string, model: string | undefined, dmg: number, flat = false): number | null {
  const base = wholeKr(type, model);
  if (!base) return null;
  const whole = 1 - Math.min(Math.max(dmg, 0), DMG_MAX) / DMG_MAX,
    kr = Math.round((SCRAP_KR + (base - SCRAP_KR) * whole) / 10) * 10;
  return Math.max(SCRAP_KR, kr - (flat ? TYRE_KR : 0));
}

/** What Plåt-Pelle asks for a car of this type and model on Skroten's lot, in round hundreds; null for one he would never buy. */
export function salePrice(type: string, model: string | undefined): number | null {
  const base = wholeKr(type, model);
  return base ? Math.round((base * SALE_MARKUP) / 100) * 100 : null;
}

/** What Plåt-Pelle asks to mend a car of this type and model with this much damage, and a flat tyre if it has one, in round tens: 0 for a car with neither, null for a police car. */
export function repairPrice(type: string, model: string | undefined, dmg: number, flat = false): number | null {
  const base = wholeKr(type, model);
  if (!base) return null;
  const share = Math.min(Math.max(dmg, 0), DMG_MAX) / DMG_MAX;
  const dmgKr = share ? Math.max(REPAIR_MIN_KR, Math.round((base * REPAIR_SHARE * share) / 10) * 10) : 0;
  return dmgKr + (flat ? TYRE_KR : 0);
}

// what Skroten pays for an undamaged car: by its model, else by its type; undefined for a police car
const wholeKr = (type: string, model: string | undefined): number | undefined =>
  (model && CAR_KR_BY_MODEL[model]) || CAR_KR_BY_TYPE[type];

/** The fine for Gripen! with this many stars; never more than the wallet holds. */
export function fine(kr: number, stars: number): number {
  return Math.min(kr, Math.max(Math.round(kr * FINE_SHARE), stars * FINE_PER_STAR_KR));
}

/** The wallet's dev console commands: `kr <amount>` adds riksdaler (a negative amount takes them), `mynt` adds MYNT_KR. */
export function registerWalletCommands(commands: Pick<Commands, 'register'>, w: Wallet) {
  const addKr = (kr: number) => {
    if (kr >= 0) earn(w, kr);
    else pay(w, Math.min(-kr, w.kr));
    return 'Wallet: ' + fmtKr(w.kr) + '.';
  };
  commands.register('kr', {
    usage: '<amount>',
    help: 'add riksdaler to your wallet; a negative amount takes them',
    examples: ['kr 500', 'kr -200'],
    run: a => addKr(parseKr(a[0])),
  });
  commands.register('mynt', { help: 'add ' + fmtKr(MYNT_KR) + ' to your wallet', run: () => addKr(MYNT_KR) });
}
