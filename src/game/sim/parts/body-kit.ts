// The body kit (#457): bumpers, an älgfångare, side skirts, a rear diffuser, a hood and widened arches. One shelf for each kind of part,
// so they combine (a chrome bumper behind an älgfångare, skirts with arches). Looks only: no number of the car changes (the wide
// arches add no grip: a wider tyre on a model that is only drawn wider would be a gift Plåt-Pelle can't back up). The same types as the
// spoilers: the Volvo, the Saab and the EPA-traktor, each model with a `kit` in the registry. The tractor and the police car get none.
import { PART_SLOTS, PART_TABS, type PartShelf } from '../car-part-types';
import { SHOWROOM_VIEWS } from '../showroom-views';

const BODY_KIT_TYPES = ['volvo', 'saab', 'epa'];
const fits = (type: string) => BODY_KIT_TYPES.includes(type);

/** How far the wide arches push each wheel out from the middle of the car (m), and how much wider they make its tyre (a share): the drawer (render/car-parts/arches.ts) moves the wheels and draws the flares to cover them. */
export const ARCH_TRACK_WIDEN_M = 0.05;
export const ARCH_TYRE_WIDEN = 1.2;

/** The ids of the body kit's options: the drawers (render/car-parts/body-kit.ts, arches.ts) draw each. */
export const BUMPERS = { CHROME: 'chrome', RACING: 'racing' } as const;
export const MOOSE_BARS = { MOOSE_BAR: 'moose-bar' } as const;
export const SKIRTS = { PAINTED: 'painted', RACING: 'racing' } as const;
export const DIFFUSERS = { DIFFUSER: 'diffuser' } as const;
export const HOODS = { SCOOP: 'scoop', MATT: 'matt' } as const;
export const ARCHES = { WIDE: 'wide' } as const;

const FRONT_BUMPER: PartShelf = {
  slot: PART_SLOTS.FRONT_BUMPER,
  label: 'Främre stötfångare',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.FRONT,
  pelle: '”Stötfångare? Den gamla har ju tagit så många smällar att den förtjänar pension.”',
  stock: { name: 'Original', help: 'The bumper it left the factory with' },
  options: [
    { id: BUMPERS.CHROME, name: 'Kromstötfångare', help: 'Chrome, with overriders', kr: 400, raggar: 1 },
    {
      id: BUMPERS.RACING,
      name: 'Racingstötfångare',
      help: 'Painted, with a splitter low in front',
      kr: 700,
      raggar: 2,
    },
  ],
  fits,
  done: '”Där satt den. Smällar den hellre än du.”',
};

const REAR_BUMPER: PartShelf = {
  slot: PART_SLOTS.REAR_BUMPER,
  label: 'Bakre stötfångare',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.REAR,
  pelle: '”Bak där ingen tittar? Jodå, där tittar alla. I backspegeln.”',
  stock: { name: 'Original', help: 'The bumper it left the factory with' },
  options: [
    { id: BUMPERS.CHROME, name: 'Kromstötfångare', help: 'Chrome, with overriders', kr: 350, raggar: 1 },
    { id: BUMPERS.RACING, name: 'Racingstötfångare', help: 'Painted, black lip under it', kr: 650, raggar: 2 },
  ],
  fits,
  done: '”Bakändan är fixad. Backa du bara.”',
};

const MOOSE_BAR: PartShelf = {
  slot: PART_SLOTS.MOOSE_BAR,
  label: 'Älgfångare',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.FRONT,
  pelle: '”Älgfångare. Här i skogen är det inte om, det är när.”',
  stock: { name: 'Ingen', help: 'Nothing in front of the grille' },
  options: [
    { id: MOOSE_BARS.MOOSE_BAR, name: 'Älgfångare', help: 'Steel tubes in front of the nose', kr: 800, raggar: 2 },
  ],
  fits,
  done: '”Nu kan älgen komma. Bilen klarar det. Älgen, vet jag inte.”',
};

const SKIRTS_SHELF: PartShelf = {
  slot: PART_SLOTS.SKIRTS,
  label: 'Sidokjolar',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.LOW,
  pelle: '”Kjolar på bilen? Ja, den ser ju lägre ut. Och det är ju hela poängen.”',
  stock: { name: 'Original', help: 'Bare sills' },
  options: [
    { id: SKIRTS.PAINTED, name: 'Sidokjolar', help: 'In the car’s own colour', kr: 450, raggar: 1 },
    { id: SKIRTS.RACING, name: 'Racingkjolar', help: 'Painted, with a black lip along the bottom', kr: 750, raggar: 2 },
  ],
  fits,
  done: '”Nu ligger du som en stock. Se upp för farthindren.”',
};

const DIFFUSER_SHELF: PartShelf = {
  slot: PART_SLOTS.DIFFUSER,
  label: 'Bakdiffusor',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.REAR_LOW,
  pelle: '”Diffusor? Jag vet inte vad den gör, men den låter dyrt.”',
  stock: { name: 'Original', help: 'A plain underside' },
  options: [
    { id: DIFFUSERS.DIFFUSER, name: 'Bakdiffusor', help: 'Black fins under the rear bumper', kr: 500, raggar: 2 },
  ],
  fits,
  done: '”Där satt den. Luften far fram som aldrig förr.”',
};

const HOOD: PartShelf = {
  slot: PART_SLOTS.HOOD,
  label: 'Huv',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.FRONT_HIGH,
  pelle: '”Huven är det första dom ser. Och det sista, om du kör som du brukar.”',
  stock: { name: 'Original', help: 'The bonnet it came with' },
  options: [
    { id: HOODS.SCOOP, name: 'Huvskopa', help: 'An air scoop on the bonnet', kr: 550, raggar: 2 },
    { id: HOODS.MATT, name: 'Matt svart huv', help: 'No shine, no questions', kr: 400, raggar: 1 },
  ],
  fits,
  done: '”Fin huv. Nu syns det att du menar allvar.”',
};

const ARCHES_SHELF: PartShelf = {
  slot: PART_SLOTS.ARCHES,
  label: 'Breddade skärmar',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.WHEEL,
  pelle: '”Breddade skärmar. Då får dom bredare gummin plats. Det är bara ren fysik.”',
  stock: { name: 'Original', help: 'The arches it was built with' },
  options: [
    {
      id: ARCHES.WIDE,
      name: 'Breddade skärmar',
      help: 'Flared arches, wheels further out, wider tyres. Looks only',
      kr: 1000,
      raggar: 3,
    },
  ],
  fits,
  done: '”Nu står hjulen ända ut i kanten. Så ska det se ut.”',
};

/** The body kit's shelves, in the order the garage lists them after the spoiler and the roof. */
export const BODY_KIT_SHELVES: readonly PartShelf[] = [
  FRONT_BUMPER,
  MOOSE_BAR,
  HOOD,
  SKIRTS_SHELF,
  ARCHES_SHELF,
  REAR_BUMPER,
  DIFFUSER_SHELF,
];
