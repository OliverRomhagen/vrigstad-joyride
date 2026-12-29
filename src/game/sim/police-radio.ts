// The police radio: what the police say, in local Swedish, when the chase changes. Plain data and functions, no three.js
// or DOM. Lines by the writer agent: a slow, kindly village force, fond of its coffee and korv. They name no one ("busen",
// "rackarn", the troublemaker), so they fit whoever you play.
//
// The rule for background lines, which later voices copy: a radio line never gets a toast of its own. It rides on the
// message the game already shows for that moment, on a line of its own after it, as `Police radio: ”…”` (as the kiosk
// and the cats put a second voice on its own line), so it can't push a rule message off the screen, and where the game
// shows nothing, nothing is said. A toast stays up long enough to read both (toastSecs).
import { makeRnd, type Rnd } from '#world/random';

/** The moments the radio speaks at. */
export const RadioEvent = {
  STAR_1: 'star-1', // the first star: the chase starts
  STAR_2: 'star-2',
  STAR_3: 'star-3', // and every further offence at three stars
  LOST: 'lost', // you got away
  CAUGHT: 'caught', // Gripen!
  SAFEHOUSE_GAVE_UP: 'safehouse-gave-up', // they waited outside the safehouse long enough
  RAMMED: 'rammed', // you rammed a police car: said in place of the star's line
  ROADBLOCK: 'roadblock', // at three stars, two cars parked across the road ahead (police.ts, #2764)
} as const;
export type RadioEvent = (typeof RadioEvent)[keyof typeof RadioEvent];

/** Where a line names the street you're on. */
export const STREET = '{street}';
/** A line with the street filled in. */
export const fillStreet = (line: string, street: string) => line.replace(STREET, street);

/** Each event's lines: `street` names the street you're on, `noStreet` is said when you're on none. */
const LINES: Record<RadioEvent, { street: readonly string[]; noStreet: readonly string[] }> = {
  [RadioEvent.STAR_1]: {
    street: [
      '”Vi har busen på {street}! Kom.”',
      '”Bil ett, nån busar på {street}.”',
      '”Bråk på {street}. Ja åker dit.”',
      '”Nämen. Nu ä dä liv på {street} igen.”',
      '”Bil ett mot {street}. Kaffet får vänta.”',
    ],
    noStreet: [
      '”Vi har busen i byn! Kom.”',
      '”Bil ett, nån busar i byn.”',
      '”Bråk i byn. Ja åker dit.”',
      '”Nämen. Nu ä dä liv i byn igen.”',
      '”Bil ett rycker ut. Kaffet får vänta.”',
    ],
  },
  [RadioEvent.STAR_2]: {
    street: [
      '”Bil två, kom te {street}. Dä går undan!”',
      '”Förstärkning te {street}! Fort, kom.”',
      '”Ja klarar dä inte ensam på {street}!”',
      '”Ring Värnamo! Vi behöver folk på {street}.”',
      '”Två bilar på {street} nu. Hôll ut!”',
    ],
    noStreet: [
      '”Bil två, kom! Dä går undan!”',
      '”Förstärkning! Fort, kom.”',
      '”Ja klarar dä inte ensam!”',
      '”Ring Värnamo! Vi behöver folk.”',
      '”Två bilar ute nu. Hôll ut!”',
    ],
  },
  [RadioEvent.STAR_3]: {
    street: [
      '”Alla bilar te {street}! Allihop!”',
      '”Släpp korven, nu gäller dä! {street}!”',
      '”Vi ä inte fler än så här. {street}!”',
      '”Nu ä dä allvar. {street}, mä blåljus!”',
      '”{street}?! Sånt händer aldrig här!”',
      '”Mamma, ja kommer sent i kväll. {street}.”',
    ],
    noStreet: [
      '”Alla bilar ut! Allihop!”',
      '”Släpp korven, nu gäller dä!”',
      '”Kom igen, vi ä inte fler än så här!”',
      '”Nu ä dä allvar. Blåljus på!”',
      '”Sånt här händer aldrig i Vrigstad!”',
      '”Mamma, ja kommer sent i kväll.”',
    ],
  },
  // no street: they've lost you
  [RadioEvent.LOST]: {
    street: [],
    noStreet: [
      '”Vart tog busen vägen? Nån? Nä.”',
      '”Äh. Vi tar rackarn en annan dag.”',
      '”Borta. Ja åker tebaks te kaffet.”',
      '”Dä va för kvickt för oss. Vi ger upp.”',
      '”Släpp dä. Sånt dyker alltid upp igen.”',
    ],
  },
  [RadioEvent.CAUGHT]: {
    street: [
      '”Klart på {street}! Vi har busen.”',
      '”Sådär. Nu tar vi dä lugnt, va?”',
      '”Hörru, nu ä dä slut på roligheterna.”',
      '”Kom nu. Vi åker te Torget å pratar.”',
      '”Ja känner din mor, ska du veta.”',
    ],
    noStreet: [
      '”Klart! Vi har busen.”',
      '”Sådär. Nu tar vi dä lugnt, va?”',
      '”Hörru, nu ä dä slut på roligheterna.”',
      '”Kom nu. Vi åker te Torget å pratar.”',
      '”Ja känner din mor, ska du veta.”',
    ],
  },
  // no street: you're indoors
  [RadioEvent.SAFEHOUSE_GAVE_UP]: {
    street: [],
    noStreet: [
      '”Vi åker hem. Busen kommer ut nån gång.”',
      '”Ingen öppnar. Ja knackar inte igen.”',
      '”Ja har suttit här länge nog. Hemåt.”',
      '”Termosen ä tom. Vi drar hem.”',
    ],
  },
  [RadioEvent.RAMMED]: {
    street: [
      '”Aj! Ja blev påkörd på {street}!”',
      '”Min fina bil! Dä där skriver ja upp.”',
      '”Hörru! Den ä nylackad!”',
      '”Dä där blir en blankett te.”',
    ],
    noStreet: [
      '”Aj! Ja blev påkörd!”',
      '”Min fina bil! Dä där skriver ja upp.”',
      '”Hörru! Den ä nylackad!”',
      '”Dä där blir en blankett te.”',
    ],
  },
  // at three stars, two cars parked across the road ahead; Värnamo's help is in it
  [RadioEvent.ROADBLOCK]: {
    street: [
      '”Vi har spärrat {street}. Nu ä dä stopp.”',
      '”Värnamo står på tvärs över {street}.”',
      '”Kör på {street} du. Vi står å väntar.”',
      '”Vi parkerar tvärs över {street}. Dä får vi.”',
      '”Spärren på {street} står. Ja tog mä kaffe.”',
    ],
    noStreet: [
      '”Vi har spärrat vägen. Nu ä dä stopp.”',
      '”Värnamo står på tvärs över vägen.”',
      '”Kör på du. Vi står å väntar.”',
      '”Vi parkerar på tvärs. Dä får vi.”',
      '”Spärren står. Ja tog mä kaffe.”',
    ],
  },
};

/** Every line an event can say, with `{street}` unfilled: for tests. */
export const radioLines = (e: RadioEvent) => LINES[e];

// the radio's own stream: its picks are flavour, so they never move the game's rolls
const RADIO_SEED = 4466;

/** The police radio: picks a line for a moment, never the same one twice running for that moment. */
export class PoliceRadio {
  private readonly rnd: Rnd;
  private readonly lastByEvent = new Map<RadioEvent, string>(); // the line last said at each event, unfilled

  constructor(rnd: Rnd = makeRnd(RADIO_SEED)) {
    this.rnd = rnd;
  }

  /** A line for `e`, naming `street` where it can; with no street (null or empty), one that names none. */
  line(e: RadioEvent, street: string | null): string {
    const set = LINES[e],
      named = !!street && set.street.length > 0,
      list = named ? set.street : set.noStreet,
      last = this.lastByEvent.get(e);
    let i = Math.floor(this.rnd() * list.length);
    if (list.length > 1 && list[i] === last) i = (i + 1) % list.length;
    this.lastByEvent.set(e, list[i]);
    return named ? fillStreet(list[i], street) : list[i];
  }
}

/** The game's message with the radio's line on its own line after it, as every radio line is shown; no line, just the message. */
export const withRadio = (msg: string, line: string | undefined) => (line ? `${msg}\nPolice radio: ${line}` : msg);
