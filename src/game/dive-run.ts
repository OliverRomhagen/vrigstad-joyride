// A dive's outcome (#2603): the best kept for each platform between visits (records-store.ts), and the score said in
// one plain line, the judges and what you did with it, which a screen reader reads as the toast. A bomben's score is
// how many it soaks. And the hints: how to dive, the first time you stand on a platform, and once after a step off the
// edge, which is a plain fall. The rules are in sim/dive.ts. No three.js, no DOM.
import { RecordOrder, type RecordsStore } from './records-store';
import { DiveKind, type DiveResult, levelOf } from './sim/dive';

/** The record a bomben's best is kept under: the most people soaked. */
const BOMB_RECORD = 'dive.bomb';
/** a bomben's splash reaches this far, and this much further a metre it fell (m) */
const BOMB_REACH_M = 2,
  BOMB_REACH_PER_M = 0.8;
const MAGPLASK_LINE = '"Aj aj aj, dä där kändes ända hit!"';
const NOT_SAVED = 'not saved: this browser keeps no data';
/** how long a score's line stays up, and a hint's (s) */
const SCORE_S = 4.5,
  HINT_S = 6;

/** `n` halves as a person says them: ½, 1, 1½ */
const halves = (n: number) => `${n >= 2 ? Math.floor(n / 2) : ''}${n % 2 ? '½' : ''}`;
const many = (n: number, what: string) => `${halves(n)} ${what}${n > 2 ? 's' : ''}`;

interface DiveRunDeps {
  records: Pick<RecordsStore, 'offer'>;
  toast(msg: string, secs?: number): void;
}

export class DiveRun {
  private hinted = false;
  private fellHinted = false;

  constructor(private readonly g: DiveRunDeps) {}

  /** How far a bomben `fromM` m over the water soaks people (m). */
  static reachM(fromM: number) {
    return BOMB_REACH_M + BOMB_REACH_PER_M * fromM;
  }

  /** A dive `fromM` m over the water went in as `r`, soaking `soaked` people as a bomben: kept if it's the best, and said. */
  finish(r: DiveResult, fromM: number, soaked: number) {
    const isBomb = r.kind === DiveKind.BOMB,
      outcome = isBomb
        ? this.g.records.offer(BOMB_RECORD, soaked, RecordOrder.HIGHER)
        : this.g.records.offer(`dive.${levelOf(fromM)}`, r.score, RecordOrder.HIGHER),
      best = `${outcome.isRecord ? 'new best' : `best ${outcome.best}`}${outcome.kept ? '' : ` · ${NOT_SAVED}`}`,
      off = Math.round(r.offDeg);
    let line: string;
    if (isBomb) line = `Bomben! Soaked ${soaked} · reach ${DiveRun.reachM(fromM).toFixed(1)} m · ${best}`;
    else if (r.kind === DiveKind.MAGPLASK)
      line = `Magplask! ${r.score}: ${off}° off, flat on the water · ${MAGPLASK_LINE}`;
    else {
      const did =
        [r.halfSomersaults && many(r.halfSomersaults, 'somersault'), r.halfTwists && many(r.halfTwists, 'twist')]
          .filter(Boolean)
          .join(', ') || 'a plain drop';
      line = `Dive ${r.score} (${r.judges.join(' · ')}): ${did}, ${off}° off · ${best}`;
    }
    this.g.toast(line, SCORE_S);
    return line;
  }

  /** A dive came down on the boards or the planks: nothing scored. */
  landedDry() {
    this.g.toast('No dive: land in the water to score', SCORE_S);
  }

  /** You stand on a platform you can dive from: how to, the first time this visit, for the keys or the touch buttons. */
  onBoard(touch: boolean) {
    if (this.hinted) return;
    this.hinted = true;
    this.g.toast(
      touch
        ? 'Jump: dive · joystick: somersault and twist · hold Jump: tuck'
        : 'Space: dive · W/S: somersault · A/D: twist · hold Space: tuck',
      HINT_S,
    );
  }

  /** You stepped off a platform into the water without jumping: that it's no dive, once this visit. */
  fellIn(touch: boolean) {
    if (this.fellHinted) return;
    this.fellHinted = true;
    this.g.toast(`A step off is no dive: ${touch ? 'tap Jump' : 'press Space'} to score`, HINT_S);
  }
}
