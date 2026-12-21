// Tables of the game's own numbers that a page can show, by the ids in its frontmatter's `tables`. Built from the game's
// constants when the wiki is built, so a price or a prize changed in the game changes here too. Plain data: the page renders it.
// Every value imported by name from the game's #game/ alias needs a /** … */ doc comment right above its own declaration,
// saying what it is and its unit (tests/unit/wiki/game-docs.test.ts). That comment is for developers; what players read is
// written here.

import { DRIVING } from '#game/cars';
import { clockText } from '#game/day-cycle';
import { fmtKr, KORV_KR, RULLE_KR, TREAT_BAG, TREATS_KR, TRISS_KR, TRISS_PLAN, TRISS_TICKETS } from '#game/economy';
import { KORV_HP, RULLE_HP } from '#game/health';
import { KIOSK_HOURS, type OpeningHours, SKROTEN_HOURS } from '#game/opening-hours';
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
};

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
};
