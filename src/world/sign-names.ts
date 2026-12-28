// What the shop signs say (#2292): invented names with a joke in them where one fits, in place of the generic word for the trade.
// The small line says what is sold, so nobody has to get the joke to find the shop.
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
    { text: 'Luggen', small: 'Herrfrisör' },
    { text: 'Bara Topparna', small: 'Frisör' },
    { text: 'Klipp Till', small: 'Frisör' },
    { text: 'Permanenten', small: 'Damfrisering' },
    { text: 'Kam & Sax', small: 'Frisersalong' },
    { text: 'Dålig Hårdag', small: 'Frisersalong' },
  ],
  // all but the same: La Gondola and Nya Gondola are landmarks' signs (landmarks.ts)
  [TradeWord.PIZZERIA]: [
    { text: 'Gondola Due', small: 'Pizzeria' },
    { text: 'Gondola Tre', small: 'Pizzeria' },
    { text: 'Äkta Gondola', small: 'Pizzeria' },
    { text: 'Gondolissima', small: 'Pizzeria' },
    { text: 'Bella Gondola', small: 'Pizza & kebab' },
  ],
  [TradeWord.FLORIST]: [
    { text: 'Förlåt Mig', small: 'Blommor' },
    { text: 'Ris & Ros', small: 'Blommor' },
    { text: 'Förgätmigej', small: 'Blommor' },
    { text: 'Vattna Mig', small: 'Blommor' },
    { text: 'Glömt Dagen', small: 'Blomsteraffär' },
  ],
  [TradeWord.ANTIQUES]: [
    { text: 'Förr i Tiden', small: 'Antikviteter' },
    { text: 'Mormors Skåp', small: 'Antikt' },
    { text: 'Döstädat', small: 'Antikviteter' },
    { text: 'Äkta Damm', small: 'Antikt' },
    { text: 'Kuriosa', small: 'Antikt & udda' },
  ],
  [TradeWord.SECOND_HAND]: [
    { text: 'En Gång Till', small: 'Second hand' },
    { text: 'Gott Skick', small: 'Second hand' },
    { text: 'Exets Grejer', small: 'Second hand' },
    { text: 'Saknar En Del', small: 'Begagnat' },
  ],
  [TradeWord.CAFE]: [
    { text: 'Påtåren', small: 'Café' },
    { text: 'Sju Sorter', small: 'Kaffeservering' },
    { text: 'Sista Bullen', small: 'Café' },
    { text: 'Bara En Kopp', small: 'Café' },
    { text: 'Elvakaffet', small: 'Servering' },
  ],
  [TradeWord.BAKERY]: [
    { text: 'Deg På Fickan', small: 'Bageri' },
    { text: 'Bulle i Ugn', small: 'Hembageri' },
    { text: 'Limpan', small: 'Bageri' },
    { text: 'Smulan', small: 'Bageri & café' },
  ],
  [TradeWord.GROCERY]: [
    { text: 'Glömd Mjölk', small: 'Livsmedel' },
    { text: 'Mjölk & Bröd', small: 'Livsmedel' },
    { text: 'Kassa Två', small: 'Livsmedel' },
    { text: 'Lapp i Fickan', small: 'Livs & frukt' },
  ],
  [TradeWord.FUEL]: [
    { text: 'Full Tank', small: 'Bensin' },
    { text: 'Raka Vägen', small: 'Bensin' },
    { text: 'Sista Macken', small: 'Bensin' },
    { text: 'Soppatorsk', small: 'Bensin' },
  ],
  [TradeWord.CAR_WASH]: [
    { text: 'Skum & Vax', small: 'Biltvätt' },
    { text: 'Tvätta Mig', small: 'Biltvätt' },
    { text: 'Regn i Morgon', small: 'Biltvätt' },
  ],
  [TradeWord.HOTEL]: [
    { text: 'Stör Ej', small: 'Hotell' },
    { text: 'Monte Carlo', small: 'Hotell' },
    { text: 'Tidig Frukost', small: 'Hotell' },
    { text: 'Tunna Väggar', small: 'Hotell' },
  ],
  [TradeWord.FABRIC]: [
    { text: 'Nål & Tråd', small: 'Tyg & sybehör' },
    { text: 'Tappad Maska', small: 'Tyger & garn' },
    { text: 'Rena Trasan', small: 'Tyger' },
    { text: 'Hål i Ett', small: 'Tyger' },
  ],
  [TradeWord.SPORTS]: [
    { text: 'Bänkvärmaren', small: 'Sportaffär' },
    { text: 'Målburen', small: 'Sport' },
    { text: 'Håll & Stick', small: 'Sport & fritid' },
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
