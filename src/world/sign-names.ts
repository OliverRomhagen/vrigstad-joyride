// What the shop signs say (#2292): invented names, which show what is sold, in place of the generic word for the trade.
// Never a real shop's, a chain's or a person's from here (docs/plans/style-and-tone.md). Pure.
import { fnv1a } from '#world/random';

export interface SignName {
  /** the big line */
  text: string;
  /** a second line in small letters, over or under it */
  small?: string;
}

/** The names by the trade's word (signFor in signage.ts). A trade that isn't here is signed with its word: a school, the pharmacy, and one the village doesn't have */
export const NAMES_BY_WORD: Readonly<Record<string, readonly SignName[]>> = {
  Frisör: [
    { text: 'Dam & Herr', small: 'Frisering' },
    { text: 'Kam & Sax', small: 'Frisersalong' },
    { text: 'Permanenten', small: 'Damfrisering' },
    { text: 'Luggen', small: 'Herrfrisör' },
    { text: 'Nya Vågen', small: 'Frisersalong' },
    { text: 'Klipp Till', small: 'Frisör' },
  ],
  Pizzeria: [
    { text: 'Capri', small: 'Pizzeria' },
    { text: 'Vesuvio', small: 'Pizzeria' },
    { text: 'La Gondola', small: 'Pizzeria' },
    { text: 'San Remo', small: 'Pizzeria' },
    { text: 'Rimini', small: 'Pizza & kebab' },
  ],
  Blommor: [
    { text: 'Ris & Ros', small: 'Blommor' },
    { text: 'Förgätmigej', small: 'Blommor' },
    { text: 'Nejlikan', small: 'Blommor' },
    { text: 'Buketten', small: 'Blommor' },
    { text: 'Blåklinten', small: 'Blomsteraffär' },
  ],
  Antik: [
    { text: 'Förr i Tiden', small: 'Antikviteter' },
    { text: 'Mormors Skåp', small: 'Antikt' },
    { text: 'Byrålådan', small: 'Antikviteter' },
    { text: 'Väggklockan', small: 'Antikt' },
    { text: 'Kuriosa', small: 'Antikt & udda' },
  ],
  'Second Hand': [
    { text: 'En Gång Till', small: 'Second hand' },
    { text: 'Gott Skick', small: 'Second hand' },
    { text: 'Loppan', small: 'Second hand' },
    { text: 'Fyndlådan', small: 'Begagnat' },
  ],
  Café: [
    { text: 'Påtåren', small: 'Café' },
    { text: 'Sju Sorter', small: 'Kaffeservering' },
    { text: 'Sockerbiten', small: 'Café' },
    { text: 'Kopp & Fat', small: 'Café' },
    { text: 'Elvakaffet', small: 'Servering' },
  ],
  Bageri: [
    { text: 'Kringlan', small: 'Bageri' },
    { text: 'Vetelängden', small: 'Hembageri' },
    { text: 'Limpan', small: 'Bageri' },
    { text: 'Kardemumma', small: 'Bageri & café' },
  ],
  Livs: [
    { text: 'Skafferiet', small: 'Livsmedel' },
    { text: 'Mjölk & Bröd', small: 'Livsmedel' },
    { text: 'Varukorgen', small: 'Livsmedel' },
    { text: 'Speceriboden', small: 'Livs & frukt' },
  ],
  Bensin: [
    { text: 'Full Tank', small: 'Bensin' },
    { text: 'Raka Vägen', small: 'Bensin' },
    { text: 'Olja & Luft', small: 'Bensin' },
    { text: 'Soppatorsk', small: 'Bensin' },
  ],
  Biltvätt: [
    { text: 'Skum & Vax', small: 'Biltvätt' },
    { text: 'Blanka Bilen', small: 'Biltvätt' },
    { text: 'Ren Kaross', small: 'Biltvätt' },
  ],
  Hotell: [
    { text: 'Bristol', small: 'Hotell' },
    { text: 'Monte Carlo', small: 'Hotell' },
    { text: 'Resenären', small: 'Hotell' },
    { text: 'Esplanad', small: 'Hotell' },
  ],
  Tyg: [
    { text: 'Nål & Tråd', small: 'Tyg & sybehör' },
    { text: 'Metervaran', small: 'Tyger & garn' },
    { text: 'Fingerborgen', small: 'Tyger' },
    { text: 'Manchester', small: 'Tyger' },
  ],
  Sport: [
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
export function signNames(places: readonly { id: number; word: string }[]): Map<number, SignName> {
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
