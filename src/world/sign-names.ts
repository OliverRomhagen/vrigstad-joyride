// What the shop signs say (#2292): invented names, which show what is sold, in place of the generic word for the trade.
// Never a real shop's, a chain's or a person's from here (docs/plans/style-and-tone.md). Pure.
import { fnv1a } from '#world/random';

export interface SignName {
  /** the big line */
  text: string;
  /** a second line in small letters, over or under it */
  small?: string;
}

/** The generic word for each trade, which its sign says where it has no name: signFor in signage.ts picks a place's */
export const TradeWord = {
  FUEL: 'Bensin',
  GROCERY: 'Livs',
  BAKERY: 'Bageri',
  KIOSK: 'Kiosk',
  SHOP: 'Butik',
  HAIRDRESSER: 'Frisör',
  FLORIST: 'Blommor',
  ANTIQUES: 'Antik',
  SECOND_HAND: 'Second Hand',
  FABRIC: 'Tyg',
  SPORTS: 'Sport',
  CLOTHES: 'Kläder',
  PHARMACY: 'Apotek',
  PUB: 'Pub',
  PIZZERIA: 'Pizzeria',
  FAST_FOOD: 'Snabbmat',
  RESTAURANT: 'Restaurang',
  ICE_CREAM: 'Glass',
  CAFE: 'Café',
  ATM: 'Bankomat',
  BANK: 'Bank',
  POST: 'Post',
  LIBRARY: 'Bibliotek',
  PRESCHOOL: 'Förskola',
  SCHOOL: 'Skola',
  DENTIST: 'Tandläkare',
  VET: 'Veterinär',
  HOSPITAL: 'Sjukhus',
  HEALTH_CENTRE: 'Vårdcentral',
  HOTEL: 'Hotell',
  LODGING: 'Logi',
  MUSEUM: 'Museum',
  GALLERY: 'Galleri',
  POLICE: 'Polis',
  CAR_WASH: 'Biltvätt',
  STATION: 'Station',
} as const;
export type TradeWord = (typeof TradeWord)[keyof typeof TradeWord];

/** The names by the trade's word. A trade that isn't here is signed with its word: a school, the pharmacy, and one the village doesn't have */
export const NAMES_BY_WORD: Readonly<Partial<Record<TradeWord, readonly SignName[]>>> = {
  [TradeWord.HAIRDRESSER]: [
    { text: 'Dam & Herr', small: 'Frisering' },
    { text: 'Kam & Sax', small: 'Frisersalong' },
    { text: 'Permanenten', small: 'Damfrisering' },
    { text: 'Luggen', small: 'Herrfrisör' },
    { text: 'Nya Vågen', small: 'Frisersalong' },
    { text: 'Klipp Till', small: 'Frisör' },
  ],
  [TradeWord.PIZZERIA]: [
    { text: 'Capri', small: 'Pizzeria' },
    { text: 'Vesuvio', small: 'Pizzeria' },
    { text: 'La Gondola', small: 'Pizzeria' },
    { text: 'San Remo', small: 'Pizzeria' },
    { text: 'Rimini', small: 'Pizza & kebab' },
  ],
  [TradeWord.FLORIST]: [
    { text: 'Ris & Ros', small: 'Blommor' },
    { text: 'Förgätmigej', small: 'Blommor' },
    { text: 'Nejlikan', small: 'Blommor' },
    { text: 'Buketten', small: 'Blommor' },
    { text: 'Blåklinten', small: 'Blomsteraffär' },
  ],
  [TradeWord.ANTIQUES]: [
    { text: 'Förr i Tiden', small: 'Antikviteter' },
    { text: 'Mormors Skåp', small: 'Antikt' },
    { text: 'Byrålådan', small: 'Antikviteter' },
    { text: 'Väggklockan', small: 'Antikt' },
    { text: 'Kuriosa', small: 'Antikt & udda' },
  ],
  [TradeWord.SECOND_HAND]: [
    { text: 'En Gång Till', small: 'Second hand' },
    { text: 'Gott Skick', small: 'Second hand' },
    { text: 'Loppan', small: 'Second hand' },
    { text: 'Fyndlådan', small: 'Begagnat' },
  ],
  [TradeWord.CAFE]: [
    { text: 'Påtåren', small: 'Café' },
    { text: 'Sju Sorter', small: 'Kaffeservering' },
    { text: 'Sockerbiten', small: 'Café' },
    { text: 'Kopp & Fat', small: 'Café' },
    { text: 'Elvakaffet', small: 'Servering' },
  ],
  [TradeWord.BAKERY]: [
    { text: 'Kringlan', small: 'Bageri' },
    { text: 'Vetelängden', small: 'Hembageri' },
    { text: 'Limpan', small: 'Bageri' },
    { text: 'Kardemumma', small: 'Bageri & café' },
  ],
  [TradeWord.GROCERY]: [
    { text: 'Skafferiet', small: 'Livsmedel' },
    { text: 'Mjölk & Bröd', small: 'Livsmedel' },
    { text: 'Varukorgen', small: 'Livsmedel' },
    { text: 'Speceriboden', small: 'Livs & frukt' },
  ],
  [TradeWord.FUEL]: [
    { text: 'Full Tank', small: 'Bensin' },
    { text: 'Raka Vägen', small: 'Bensin' },
    { text: 'Olja & Luft', small: 'Bensin' },
    { text: 'Soppatorsk', small: 'Bensin' },
  ],
  [TradeWord.CAR_WASH]: [
    { text: 'Skum & Vax', small: 'Biltvätt' },
    { text: 'Blanka Bilen', small: 'Biltvätt' },
    { text: 'Ren Kaross', small: 'Biltvätt' },
  ],
  [TradeWord.HOTEL]: [
    { text: 'Bristol', small: 'Hotell' },
    { text: 'Monte Carlo', small: 'Hotell' },
    { text: 'Resenären', small: 'Hotell' },
    { text: 'Esplanad', small: 'Hotell' },
  ],
  [TradeWord.FABRIC]: [
    { text: 'Nål & Tråd', small: 'Tyg & sybehör' },
    { text: 'Metervaran', small: 'Tyger & garn' },
    { text: 'Fingerborgen', small: 'Tyger' },
    { text: 'Manchester', small: 'Tyger' },
  ],
  [TradeWord.SPORTS]: [
    { text: 'Hemmalaget', small: 'Sportaffär' },
    { text: 'Målburen', small: 'Sport' },
    { text: 'Slalom', small: 'Sport & fritid' },
    { text: 'Träningsvärk', small: 'Sport' },
  ],
};

/**
 * The name of each signed place by its OSM id, from a hash of the id, so it is the same on every visit. No two places
 * have the same one: whoever comes second, by id, takes the next free name, and the trade's word once they are all taken.
 */
export function signNames(places: readonly { id: number; word: TradeWord }[]): Map<number, SignName> {
  const nameById = new Map<number, SignName>(),
    taken = new Set<SignName>();
  for (const { id, word } of [...places].sort((a, b) => a.id - b.id)) {
    const names = NAMES_BY_WORD[word] ?? [],
      first = fnv1a(id, 'sign-name') % (names.length || 1),
      name = [...names.slice(first), ...names.slice(0, first)].find(n => !taken.has(n));
    if (name) taken.add(name);
    nameById.set(id, name ?? { text: word });
  }
  return nameById;
}
