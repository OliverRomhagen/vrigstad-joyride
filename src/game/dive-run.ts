// A dive's outcome (#2603): a top ten kept for each platform between visits (records-store.ts), and the score said in
// one plain line with what you did and its place, in a multiplayer room among the room's, which a screen reader reads
// as the toast. A bomben is said by
// its splash, and keeps no record until there are bathers for it to soak. And the hints: how to dive, the first time you stand on a platform, and once after a step off the
// edge, which is a plain fall. The rules are in sim/dive.ts. No three.js, no DOM.
import { DIVING_TOWER } from '#world/diving-tower';
import { couldBeDive, diveRecordId } from './record-ids';
import { placeOf, placeWord, RecordOrder, type RecordsStore } from './records-store';
import { DiveKind, type DiveResult, levelOf } from './sim/dive';

/** a bomben's splash reaches this far, and this much further a metre it fell (m) */
const BOMB_REACH_M = 2,
  BOMB_REACH_PER_M = 0.8;
const MAGPLASK_LINE = '"Aj aj aj, dä där kändes ända hit!"';
const NOT_SAVED = 'not saved: this browser keeps no data';
/** how long a score's line stays up, and a hint's (s) */
const SCORE_S = 4.5,
  HINT_S = 6;

const TOP_M = DIVING_TOWER.levels[0].aboveWaterM;
/** a length in metres as said: to a tenth, without a trailing .0 */
const metres = (m: number) => `${Number(m.toFixed(1))} m`;
/** `n` halves as a person says them: ½, 1, 1½ */
const halves = (n: number) => `${n >= 2 ? Math.floor(n / 2) : ''}${n % 2 ? '½' : ''}`;
const many = (n: number, what: string) => `${halves(n)} ${what}${n > 2 ? 's' : ''}`;

interface DiveRunDeps {
  records: Pick<RecordsStore, 'offer' | 'standings'>;
  toast(msg: string, secs?: number): void;
}

export class DiveRun {
  private hinted = false;
  private fellHinted = false;

  constructor(private readonly g: DiveRunDeps) {}

  /** How far a bomben's splash `fromM` m over the water reaches (m). */
  static reachM(fromM: number) {
    return BOMB_REACH_M + BOMB_REACH_PER_M * fromM;
  }

  /**
   * A dive `fromM` m over the water went in as `r`: said, with its place, and kept if it makes the platform's top ten.
   * In a room, the best and the place are the room's, the best with who made it.
   */
  finish(r: DiveResult, fromM: number) {
    let line: string;
    if (r.kind === DiveKind.BOMB) {
      line = `Bomben! A ${metres(DiveRun.reachM(fromM))} splash`;
      if (fromM < TOP_M) line += ` · from the top it's ${metres(DiveRun.reachM(TOP_M))}`;
      this.g.toast(line, SCORE_S);
      return line;
    }
    const id = diveRecordId(levelOf(fromM)),
      outcome = this.g.records.offer(id, r.score, RecordOrder.HIGHER, couldBeDive),
      rows = this.g.records.standings(id, RecordOrder.HIGHER, couldBeDive),
      place = placeOf(rows, outcome.at ?? null),
      top = rows[0],
      bestLine =
        place === 0 || !top
          ? rows.some(row => row.who !== null) // the top of a list others are on too: the room's best
            ? 'room best'
            : 'new best'
          : `best ${top.value}${top.who === null ? '' : ` (${top.who})`}${place > 0 ? ` · ${placeWord(place)} in the top ten` : ''}`,
      best = `${bestLine}${outcome.kept ? '' : ` · ${NOT_SAVED}`}`,
      off = Math.round(r.offDeg);
    if (r.kind === DiveKind.MAGPLASK) line = `Magplask! ${r.score}: ${off}° off, flat on the water · ${MAGPLASK_LINE}`;
    else {
      const did =
        [r.halfSomersaults && many(r.halfSomersaults, 'somersault'), r.halfTwists && many(r.halfTwists, 'twist')]
          .filter(Boolean)
          .join(', ') || 'a plain drop';
      line = `Dive ${r.score}: ${did}, ${off}° off · ${best}`;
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
        ? 'Walk to the edge, then Jump: dive · joystick: somersault and twist · hold Jump: tuck'
        : 'Walk to the edge, then Space: dive · W/S: somersault · A/D: twist · hold Space: tuck',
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
