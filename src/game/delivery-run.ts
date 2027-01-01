// The RC helicopter's delivery round run: while it is on (the helicopter steered and whole, its challenge
// picked at Lillebror's), a parcel waits by him to be taken; the round's rules are in sim/delivery.ts. Its time is kept
// as a record (records-store.ts) beside the round's par, as a course's is (ring-run.ts). A crash, the remote put down or
// the challenge left ends a round. Each player flies it alone: nothing of it goes to a room, only the top ten it made
// (records-store.ts). No three.js, no DOM.
import { believableTime, isShownRecord, RecordOrder, type RecordsStore, type Standing } from './records-store';
import {
  DeliveryEvent,
  type DeliveryRound,
  type DeliveryState,
  type DeliveryWorld,
  newDeliveryState,
  type ParcelCarrier,
  restartDelivery,
  stepDelivery,
} from './sim/delivery';

/** What a step of a round did: the round's events, and a round ended before its last parcel. */
export const RoundEvent = { ...DeliveryEvent, ENDED: 'ended' } as const;
export type RoundEvent = (typeof RoundEvent)[keyof typeof RoundEvent];

/** A finished round, as the finish panel shows it: times in s. */
export interface RoundResult {
  totalS: number;
  broken: number;
  parS: number;
  bestS: number;
  bestBeforeS: number | null;
  isRecord: boolean;
  kept: boolean;
  /** the round's top ten after this round, as a course's run has it (RunResult.standings) */
  standings: readonly Standing[];
  latestAt: number | null;
}

export interface DeliveryRunDeps {
  /** whether the round is on, the helicopter, and a count of the picks, as a course's runner has; after the toys' step */
  carrier: { readonly on: boolean; readonly at: ParcelCarrier; readonly pick?: number };
  world: DeliveryWorld;
  records: Pick<RecordsStore, 'offer' | 'standings' | 'changes'>;
  /** each event of a round as it happens, `drop` the drop it was at (0-based) */
  heard?(event: RoundEvent, drop: number): void;
}

/** The record id a round's best time is kept under. */
export const deliveryRecordId = (round: DeliveryRound) => `delivery.${round.id}`;

export class DeliveryRun {
  readonly state: DeliveryState = newDeliveryState();
  private isOn = false;
  private pickSeen: number | undefined; // the carrier's pick this round is for
  private resultNow: RoundResult | null = null;
  private rounds = 0;
  private bestChanges = Number.NaN; // the records' changes the best shown was last read for

  constructor(
    private readonly g: DeliveryRunDeps,
    readonly round: DeliveryRound,
  ) {
    this.readBest();
  }

  /** Whether the round is on: the HUD, the parcel and the next drop's mark show. */
  get flying() {
    return this.isOn;
  }

  /** The last finished round, until the next starts. */
  get result(): Readonly<RoundResult> | null {
    return this.resultNow;
  }

  /** One fixed step, after the toys'. */
  step(dt: number) {
    const { carrier } = this.g;
    this.readBest();
    if (!carrier.on) {
      if (this.isOn) this.end();
      return;
    }
    if (this.isOn && carrier.pick !== this.pickSeen) this.end(); // picked again: sent home, the parcel left at the start
    if (!this.isOn) {
      this.isOn = true;
      this.pickSeen = carrier.pick;
      restartDelivery(this.state);
      return;
    }
    const s = this.state,
      drop = s.next,
      bestBefore = s.bestS,
      event = stepDelivery(s, this.round, carrier.at, this.g.world, dt);
    if (event === DeliveryEvent.NONE) return;
    if (event === DeliveryEvent.STARTED) this.resultNow = null;
    if (event === DeliveryEvent.FINISHED) this.finish(bestBefore);
    this.g.heard?.(event, drop);
  }

  /** For the test hook: the round's state, and the last finished round. */
  get report() {
    const s = this.state;
    return {
      flying: this.isOn,
      started: s.started,
      carrying: s.carrying,
      next: s.next,
      drops: this.round.drops.length,
      clockS: Math.round(s.clockS * 100) / 100,
      broken: s.broken,
      bestS: s.bestS,
      rounds: this.rounds,
      result: this.resultNow,
    };
  }

  // the best shown, read again whenever the records change, as a course's is (RingRun)
  private readBest() {
    const { records } = this.g;
    if (records.changes === this.bestChanges) return;
    this.bestChanges = records.changes;
    this.state.bestS =
      records.standings(
        deliveryRecordId(this.round),
        RecordOrder.LOWER,
        t => believableTime(t, this.round.parTimeS) !== null,
      )[0]?.value ?? null;
  }

  private finish(bestBefore: number | null) {
    const s = this.state,
      id = deliveryRecordId(this.round),
      couldBe = (b: number) => believableTime(b, this.round.parTimeS) !== null,
      outcome = this.g.records.offer(id, s.clockS, RecordOrder.LOWER, couldBe);
    const standings = this.g.records.standings(id, RecordOrder.LOWER, couldBe),
      // a record is the first place of the top ten shown, the room's in a room, which bestBefore was the best of
      isRecord = isShownRecord(standings, outcome);
    s.bestS = standings[0]?.value ?? s.clockS;
    this.bestChanges = this.g.records.changes; // read as of this round: a time the check leaves out still shows
    this.resultNow = {
      totalS: s.clockS,
      broken: s.broken,
      parS: this.round.parTimeS,
      bestS: s.bestS,
      bestBeforeS: bestBefore,
      isRecord,
      kept: outcome.kept,
      standings,
      latestAt: outcome.at ?? null,
    };
    this.rounds++;
    restartDelivery(s);
  }

  private end() {
    this.isOn = false;
    const wasRunning = this.state.started;
    restartDelivery(this.state);
    if (wasRunning) this.g.heard?.(RoundEvent.ENDED, -1);
  }
}
