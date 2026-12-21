// The kiosk keeper remembers you for the session: how often you've come to her hatch by day, and whether a night or a
// chase came in between, so she greets a returning customer as one. Plain data and functions, no DOM: the line goes on
// the menu plate's title (kiosk-cat-menus.ts), never in a toast of its own. Nothing is saved; the memory is a stand-in
// that the named people's registry (#1119) should take over once it exists.

import { makeRnd, type Rnd } from '#world/random';
import { KioskSide } from './cast/kiosk-keeper';

/** Which greeting the kiosk keeper gives, by your visits this session. */
export const KioskVisit = {
  FIRST: 'first',
  AGAIN: 'again',
  REGULAR: 'regular',
  AFTER_TROUBLE: 'after-trouble',
  AFTER_NIGHT: 'after-night',
} as const;
export type KioskVisit = (typeof KioskVisit)[keyof typeof KioskVisit];

/** Her everyday greeting, the menu's title before she knew you: the first visit, and every other regular one. */
export const KIOSK_PLAIN_GREETING = '”Va ska dä va?”';

// The menu plate puts its title in as HTML (menu.ts), so these lines hold no markup: a unit test keeps < and & out.
/** What she says on the menu plate's title, by visit. */
export const KIOSK_GREETING_LINES: Record<KioskVisit, readonly string[]> = {
  [KioskVisit.FIRST]: [KIOSK_PLAIN_GREETING], // she already greets you with it: a hello on top would be two greetings
  [KioskVisit.AGAIN]: [
    '”Du igen? Dä blir väl en korv då.”',
    '”Nämen, tebaks redan? Va ska dä va?”',
    '”Hej igen! Glömde du nåt?”',
    '”Ja trodde väl att du skulle komma tebaks.”',
    '”Kunde du inte hålla dej borta, va?”',
  ],
  [KioskVisit.REGULAR]: [
    '”Ska ja börja ta hyra av dej, eller?”',
    '”Där ä du ju! Ja undra just va du va.”',
    '”Du ä ju nästan stammis nu, du.”',
    '”Du å kattera ä mina bästa kunder.”',
    '”Suck. Va ska dä va den här gången, då?”',
    '”Ja borde ju ge dej en egen pall här.”',
  ],
  [KioskVisit.AFTER_TROUBLE]: [
    '”Ja hörde sirenera. Va har du ställt te nu?”',
    '”Ja har inte sett dej. Va ska dä va?”',
    '”Länsman ä ute å kör. Du vet väl inget om dä?”',
    '”Ta dä lugnt. Ja säljer korv, inte gömställen.”',
    '”Andas lite först. Sen tar vi korven.”',
  ],
  [KioskVisit.AFTER_NIGHT]: [
    '”Nämen, har du sovit nåt i natt?”',
    '”En ny dag, å där ä du igen.”',
    '”Ja sov som en stock. Du då?”',
    '”Va gjorde du i natt? Nä, säg inget.”',
  ],
};

const REGULAR_FROM = 4; // from this visit of the session on, you're a regular (the 2nd and 3rd are "again")
const GREETING_SEED = 4721; // her own stream: which line she picks doesn't shift the game's rolls

/** The visits she remembers this session, and the line she greets each with. */
export class KioskVisits {
  private visits = 0;
  private hadNightSinceVisit = false; // her night side has come round since your last counted visit
  private hasLeftHatch = true; // you've been away from her hatch since the last counted visit: only then is it a new one
  private today: number | null = null; // the calendar day the game's clock is on, when it keeps real dates
  private lastDay: number | null = null; // and the one your last counted visit was on
  private regulars = 0; // regular visits so far, so every other one gets the plain greeting
  private readonly lastLine = new Map<KioskVisit, string>(); // so she never says the same line twice in a row
  private readonly rnd: Rnd;

  constructor(rnd: Rnd = makeRnd(GREETING_SEED)) {
    this.rnd = rnd;
  }

  /**
   * Each game step: the kiosk's side by the clock, whether you're at her hatch, and the calendar day (null on a clock
   * without real dates). A night between two visits shows either as her night side seen in a step, or, sturdier, as a
   * new date at the next visit: a tab hidden overnight runs no steps.
   */
  see(side: KioskSide, near: boolean, day: number | null) {
    if (side === KioskSide.NIGHT && this.visits > 0) this.hadNightSinceVisit = true;
    if (!near) this.hasLeftHatch = true;
    this.today = day;
  }

  /**
   * Counts a visit by day (her menu opening) and says which greeting it gets, or null when it isn't a new visit:
   * reopening her menu, or the plate coming back after a purchase, without having left her hatch.
   */
  visit(wanted: boolean): KioskVisit | null {
    if (!this.hasLeftHatch) return null;
    this.hasLeftHatch = false;
    this.visits++;
    const newDay = this.today !== null && this.lastDay !== null && this.today !== this.lastDay;
    const afterNight = this.hadNightSinceVisit || newDay;
    this.hadNightSinceVisit = false; // a night is greeted once
    this.lastDay = this.today;
    if (wanted) return KioskVisit.AFTER_TROUBLE;
    if (afterNight) return KioskVisit.AFTER_NIGHT;
    if (this.visits >= REGULAR_FROM) return KioskVisit.REGULAR;
    if (this.visits > 1) return KioskVisit.AGAIN;
    return KioskVisit.FIRST;
  }

  /** Counts a visit by day and gives her greeting for it, for the menu plate's title. */
  greet(wanted: boolean): string {
    const kind = this.visit(wanted);
    if (kind === null) return KIOSK_PLAIN_GREETING; // the same visit: no new greeting, nothing counted or rolled
    if (kind === KioskVisit.REGULAR && this.regulars++ % 2 === 1) return KIOSK_PLAIN_GREETING; // not needy: every other time
    return this.pick(kind);
  }

  private pick(kind: KioskVisit) {
    const lines = KIOSK_GREETING_LINES[kind];
    let i = Math.floor(this.rnd() * lines.length);
    if (lines.length > 1 && lines[i] === this.lastLine.get(kind)) i = (i + 1) % lines.length;
    const line = lines[i]!;
    this.lastLine.set(kind, line);
    return line;
  }
}
