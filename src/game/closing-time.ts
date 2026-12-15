// Closing time at Skroten (#688): stay in the yard once it has closed and Plåt-Pelle tells you to leave, again and again, angrier each
// time. He stays angry until it opens, so stepping out and back in doesn't calm him. No three.js or DOM here.
import { OWNER_SAYS } from './skroten';

const REMIND_EVERY_S = 12; // between one reminder and the next
const ANGRY_FROM = 4, // from his 4th reminder on he has lost his patience,
  ANGRY_REMIND_EVERY_S = 6; // and they come this often, so his count to three and Bulten (yard-dog.ts) come within a minute
const LINE_S = 4; // a reminder's toast
/** What he says, calmest first; once through, the last FURIOUS of them go round. */
export const LEAVE_LINES = [
  '”Dä ä stängt nu. Dags å åka hem.”',
  '”Hörru, ja har stängt. Ut mä dej.”',
  '”Ä du kvar än? Ja vill hem å äta.”',
  '”Men pallra dej iväg nån gång!”',
  '”UT! Maten kallnar å ja ä ARG!”',
  '”Va ä dä du inte begriper? STÄNGT!”',
  '”UT FRÅN MIN GÅRD! Ja räknar te tre!”',
];
const FURIOUS = 3;

// the line for the nth reminder, from 1
function leaveLine(n: number) {
  const calm = LEAVE_LINES.length - FURIOUS,
    i = n - 1;
  return LEAVE_LINES[i < calm ? i : calm + ((i - calm) % FURIOUS)];
}

/** What closing time reads from the rest of the game. */
export interface ClosingTimeDeps {
  readonly isOpen: boolean; // Skroten keeps its hours now
  inYard(): boolean; // you are in the yard, on foot or in a car
  readonly canSpeak: boolean; // nothing else is being said: he waits his turn
  toast(msg: string, secs?: number): void;
}

/** Counts Plåt-Pelle's patience; `update` runs every fixed step. */
export class ClosingTime {
  private readonly g: ClosingTimeDeps;
  private reminders = 0; // since it closed: what his anger goes by, and it grows whether or not he gets a word in
  private waitS = 0; // until the next one
  private due = false; // one to say, once nothing else is being said
  private countedToThree = false; // his last line has been said, since it closed

  constructor(g: ClosingTimeDeps) {
    this.g = g;
  }

  /** He has said his last line, "Ja räknar te tre!": he sends Bulten (yard-dog.ts) after you, until it opens. */
  get sendsDog() {
    return this.countedToThree;
  }

  update(dt: number) {
    const { g } = this;
    if (g.isOpen) {
      this.reminders = this.waitS = 0;
      this.due = this.countedToThree = false;
      return;
    }
    this.waitS = Math.max(0, this.waitS - dt);
    if (!g.inYard()) {
      this.due = false;
      return;
    }
    if (this.waitS <= 0) {
      this.reminders++;
      this.waitS = this.reminders >= ANGRY_FROM ? ANGRY_REMIND_EVERY_S : REMIND_EVERY_S;
      this.due = true;
    }
    if (!this.due || !g.canSpeak) return;
    this.due = false;
    const line = leaveLine(this.reminders);
    g.toast(OWNER_SAYS + line, LINE_S);
    if (line === LEAVE_LINES.at(-1)) this.countedToThree = true; // not a later line said in its place
  }
}
