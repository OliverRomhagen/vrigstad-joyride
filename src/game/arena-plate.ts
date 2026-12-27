// The arena's challenge round on screen: a plate under the stars, as the range's round has, with the round's clock and
// how many Halmgubbar are still up, held at the end as the round left it. The win and the loss are said in the toast,
// which a screen reader hears. Page code: it writes to the DOM.
import type { Arena } from './arena';

/** A round's time (s) as m:ss, the way the round's end says it in the toast. */
function clockOf(s: number) {
  const whole = Math.floor(Math.max(0, s));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** What the plate draws into and reads. */
export interface ArenaPlateDeps {
  plate: HTMLElement;
  arena: Pick<Arena, 'challenge' | 'roundTime' | 'botsUp' | 'botCount'>;
}

/** The challenge round's plate: shown while there is a round, its text changed only when what it says does. */
export class ArenaPlate {
  private readonly g: ArenaPlateDeps;
  private readonly time: HTMLElement;
  private readonly left: HTMLElement;
  private shownTime = '';
  private shownLeft = '';

  constructor(g: ArenaPlateDeps) {
    this.g = g;
    const doc = g.plate.ownerDocument;
    this.time = doc.createElement('b');
    this.time.className = 'time';
    this.time.setAttribute('role', 'timer');
    this.left = doc.createElement('span');
    this.left.className = 'score';
    g.plate.replaceChildren(this.time, this.left);
  }

  /** Every frame. */
  update() {
    const { plate, arena } = this.g,
      isShown = arena.challenge !== null;
    if (plate.hidden === isShown) plate.hidden = !isShown;
    if (!isShown) return;
    const time = clockOf(arena.roundTime),
      left = `${arena.botsUp}/${arena.botCount} kvar`;
    if (time !== this.shownTime) this.time.textContent = this.shownTime = time;
    if (left !== this.shownLeft) this.left.textContent = this.shownLeft = left;
  }
}
