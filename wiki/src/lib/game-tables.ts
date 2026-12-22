// Tables of the game's own numbers that a page can show, by the ids in its frontmatter's `tables`. Built from the game's
// constants when the wiki is built, so a price or a prize changed in the game changes here too. Plain data: the page renders it.
// Every value imported by name from the game's #game/ alias needs a /** … */ doc comment right above its own declaration,
// saying what it is and its unit (tests/unit/wiki/game-docs.test.ts). That comment is for developers; what players read is
// written here.

import { rc as raceways } from '#data/vrigstad.json'; // only the raceways, read on the server
import { DRIVING } from '#game/cars';
import { clockText } from '#game/day-cycle';
import {
  CUSTOM_PAINT_KR,
  carPrice,
  DECAL_KR,
  fmtKr,
  KORV_KR,
  RESPRAY_KR,
  RULLE_KR,
  repairPrice,
  SCRAP_KR,
  SPECIAL_PAINT_KR,
  salePrice,
  TREAT_BAG,
  TREATS_KR,
  TRISS_KR,
  TRISS_PLAN,
  TRISS_TICKETS,
  TYRE_KR,
  UPGRADE_KR,
} from '#game/economy';
import { SHELF_LABELS } from '#game/garage';
import { DMG_MAX, KORV_HP, RULLE_HP } from '#game/health';
import { KIOSK_HOURS, type OpeningHours, SKROTEN_HOURS } from '#game/opening-hours';
import { PART_SHELVES } from '#game/sim/car-parts';
import { takesDecal, WORKSHOP_PAINTS } from '#game/sim/paint-jobs';
import { UPGRADES } from '#game/sim/upgrades';
import { type CarType, VEHICLE_SPECS } from '#game/sim/vehicle-spec';
import { kmh } from './units';

export type GameTable = {
  title: string;
  /** the column headings; the first column heads the rows */
  head: string[];
  rows: string[][];
  /** a line under the table, such as where the numbers come from */
  note?: string;
  /** its last column is a sentence about the row: on a phone, each row stacks, with the sentence under its name and numbers */
  endsWithSentence?: boolean;
};

/** One line of a page's infobox, from the game: what it is (`Open`) and its value. */
export type GameFact = { label: string; value: string };

// a place's hours as its clock shows them: 08:00–17:00
const hours = ({ opensH, closesH }: OpeningHours): GameFact => ({
  label: 'Open',
  value: `${clockText(opensH)}–${clockText(closesH)}`,
});

/** The game's facts a page's infobox can list first, by the ids in its frontmatter's `facts`. */
export const GAME_FACTS: Record<string, () => GameFact> = {
  'kiosk-hours': () => hours(KIOSK_HOURS),
  'skroten-hours': () => hours(SKROTEN_HOURS),
  'drift-from': () => ({ label: 'Drifts from', value: `${kmh(DRIVING.DRIFT_MIN_V)} km/h` }),
  // Hagabanan is the one raceway in the data, as the game's `go hagabanan` assumes
  'track-length': () => ({ label: 'Lap', value: `${km(loopM(raceways[0].loop))} km` }),
  'dirt-grip': () => ({ label: 'Grip on the dirt', value: `${Math.round(DRIVING.DIRT_GRIP * 100)} % of a road's` }),
};

// a closed racing line's length (m), from its points as x, z pairs
function loopM(loop: readonly number[]): number {
  let m = 0;
  for (let i = 0; i < loop.length; i += 2) {
    const j = (i + 2) % loop.length;
    m += Math.hypot(loop[j] - loop[i], loop[j + 1] - loop[i + 1]);
  }
  return m;
}

// metres as km to one decimal, as a place's "Where" line gives its distance (whereabouts.ts): 1.7
const km = (m: number) => (m / 1000).toFixed(1);

// in the same Swedish style as the prizes (10 000), and to one decimal when it isn't whole (1 in 12.5)
const oneIn = (tickets: number) =>
  `1 in ${(Math.round((TRISS_TICKETS / tickets) * 10) / 10).toLocaleString('sv-SE', { maximumFractionDigits: 1 })}`;

function trisslott(): GameTable {
  const winning = TRISS_PLAN.reduce((sum, [, n]) => sum + n, 0);
  const paidBack = TRISS_PLAN.reduce((sum, [kr, n]) => sum + kr * n, 0) / (TRISS_KR * TRISS_TICKETS);
  return {
    title: 'What a trisslott wins',
    head: ['Prize', 'Chance'],
    rows: [
      ...[...TRISS_PLAN].reverse().map(([kr, n]) => [fmtKr(kr), oneIn(n)]),
      ['Nothing', `Most tickets (${Math.round(((TRISS_TICKETS - winning) / TRISS_TICKETS) * 100)} %)`],
    ],
    note: `A ticket costs ${fmtKr(TRISS_KR)}. Over many tickets, about ${Math.round(paidBack * 100)} % of the money comes back.`,
  };
}

const pct = (share: number) => `${Math.round(share * 100)} %`;
// every vehicle type, as players read its name; the police car is in none of Skroten's tables, since he won't touch one
const vehicles = (Object.keys(VEHICLE_SPECS) as CarType[]).map(type => ({ type, name: VEHICLE_SPECS[type].name }));

// a sum without its unit, in the same Swedish style as fmtKr (2 000), for a table that names the unit once: three columns of
// "riksdaler" don't fit a phone
const sek = (kr: number) => kr.toLocaleString('sv-SE');

function skrotenCars(): GameTable {
  const rows = vehicles.flatMap(({ type, name }) => {
    const pays = carPrice(type, undefined, 0),
      asks = salePrice(type, undefined),
      mend = repairPrice(type, undefined, DMG_MAX);
    return pays === null || asks === null || mend === null ? [] : [[name, ...[pays, asks, mend].map(sek)]];
  });
  return {
    title: 'What Plåt-Pelle pays, asks and charges, in riksdaler',
    head: ['Vehicle', 'He pays', 'He asks', 'Mending, max'],
    rows,
    note: `He pays that for a whole one. Damage takes his offer down, to ${fmtKr(SCRAP_KR)} at the worst, and mending costs less the less damaged it is. A flat tyre costs ${fmtKr(TYRE_KR)} more to mend, and takes as much off his offer. Some models are worth more than others of their kind.`,
  };
}

function skrotenWork(): GameTable {
  const epaKmh = Math.round(UPGRADES.EPA_TOP_MS * 3.6);
  // the vehicles he buys and mends but paints no decal on; the police car he never works on at all
  const noDecal = vehicles
    .filter(v => !takesDecal(v.type) && carPrice(v.type, undefined, 0) !== null)
    .map(v => `the ${v.name}`)
    .join(' or ');
  return {
    title: 'The workshop',
    head: ['Shelf', 'Price', 'Does'],
    endsWithSentence: true,
    rows: [
      [SHELF_LABELS.fix, 'By the damage', 'Mends the damage and a flat tyre: the table above gives the most it costs'],
      [
        SHELF_LABELS.engine,
        fmtKr(UPGRADE_KR.engine),
        `+${pct(UPGRADES.ENGINE_TOP - 1)} top speed and a quicker start. On an EPA-traktor: ${epaKmh} km/h`,
      ],
      [SHELF_LABELS.springs, fmtKr(UPGRADE_KR.springs), 'Grips and steers better'],
      [SHELF_LABELS.body, fmtKr(UPGRADE_KR.body), `${pct(1 - UPGRADES.BODY_DAMAGE)} less damage in a crash`],
      [SHELF_LABELS.paint, fmtKr(RESPRAY_KR), 'Another of the colours the car comes in'],
      [
        SHELF_LABELS.special,
        fmtKr(SPECIAL_PAINT_KR),
        `One of his ${WORKSHOP_PAINTS.length} own colours, which no car comes in`,
      ],
      [SHELF_LABELS.special, fmtKr(CUSTOM_PAINT_KR), 'Any colour you mix on the colour wheel'],
      [SHELF_LABELS.decal, fmtKr(DECAL_KR), `Flames, rally stripes or a start number; not on ${noDecal}`],
    ],
    note: 'Each upgrade is bought once, for that car only, and the prices are the same for every car.',
  };
}

// the parts for one kind of vehicle, as Part, Price and Does; a shelf that fits only some of `types` says which in Does
function partsTable(title: string, types: readonly CarType[]): GameTable {
  const rows = PART_SHELVES.flatMap(shelf => {
    const fits = vehicles.filter(v => types.includes(v.type) && shelf.fits(v.type));
    if (!fits.length) return [];
    const only = fits.length < types.length ? ` (${fits.map(v => v.name).join(', ')})` : '';
    // the shelf's name only where the part's own doesn't say it ("Liten turbo" and "Nummer 7", but "Fälgar: Krom"), so the
    // column stays narrow on a phone
    const label = shelf.label.toLowerCase();
    const named = (name: string) => {
      const n = name.toLowerCase();
      return n.includes(label) || label.includes(n.split(' ')[0]) ? name : `${shelf.label}: ${name}`;
    };
    return shelf.options.map(o => [named(o.name), sek(o.kr), o.help + only]);
  });
  return {
    title,
    head: ['Part', 'Price', 'Does'],
    endsWithSentence: true,
    rows,
    note: 'Putting the part the vehicle came with back on is free.',
  };
}
const CROSSER: CarType = 'crosser';
// every vehicle Pelle fits parts to but the motocross, which has a table of its own
const carTypes = () =>
  vehicles.filter(v => v.type !== CROSSER && PART_SHELVES.some(shelf => shelf.fits(v.type))).map(v => v.type);

export const GAME_TABLES: Record<string, () => GameTable> = {
  kiosk: () => ({
    title: 'What the kiosk sells',
    head: ['Item', 'Price', 'Does'],
    endsWithSentence: true,
    // the names as the kiosk's menu shows them (src/game/kiosk-cat-menus.ts), in Swedish. Not all of it: what the menu
    // holds besides is for the player to find at the counter (docs/README.md, what the wiki leaves out)
    rows: [
      ['Trisslott', fmtKr(TRISS_KR), 'A scratch card: its prizes are below'],
      [`Kattgodis (${TREAT_BAG} st)`, fmtKr(TREATS_KR), 'For the cats'],
      ['Korv me brö', fmtKr(KORV_KR), `+${KORV_HP} health`],
      ['Smålandsrulle', fmtKr(RULLE_KR), `+${RULLE_HP} health`],
    ],
  }),
  trisslott,
  'skroten-cars': skrotenCars,
  'skroten-work': skrotenWork,
  'car-parts': () => partsTable('Parts for the cars, in riksdaler', carTypes()),
  'motocross-parts': () => partsTable('Parts for the motocross, in riksdaler', [CROSSER]),
};
