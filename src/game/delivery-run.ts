// The RC helicopter's delivery round run (lab rc): while it is on (the helicopter steered and whole, its challenge
// picked at Lillebror's), a parcel waits by him to be taken; the round's rules are in sim/delivery.ts. Its time is kept
// as a record (records-store.ts) beside the round's par, as a course's is (ring-run.ts). A crash, the remote put down or
// the challenge left ends a round. Each player flies it alone: nothing of it goes to a room. No three.js, no DOM.
import { RecordOrder, type RecordsStore } from './records-store';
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
}

export interface DeliveryRunDeps {
  /** whether the round is on, and the helicopter, read after the toys' step */
  carrier: { readonly on: boolean; readonly at: ParcelCarrier };
  world: DeliveryWorld;
  records: Pick<RecordsStore, 'offer' | 'best'>;
  /** each event of a round as it happens, `drop` the drop it was at (0-based) */
  heard?(event: RoundEvent, drop: number): void;
}

/** s past which a saved best can't be a round's */
const BEST_MAX_S = 3600;
const believable = (s: number | null) => (s !== null && s > 0 && s <= BEST_MAX_S ? s : null);

/** The record id a round's best time is kept under. */
export const deliveryRecordId = (round: DeliveryRound) => `delivery.${round.id}`;

export class DeliveryRun {
  readonly state: DeliveryState = newDeliveryState();
  private isOn = false;
  private resultNow: RoundResult | null = null;
  private rounds = 0;

  constructor(
    private readonly g: DeliveryRunDeps,
    readonly round: DeliveryRound,
  ) {
    this.state.bestS = believable(g.records.best(deliveryRecordId(round)));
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
    if (!carrier.on) {
      if (this.isOn) this.end();
      return;
    }
    if (!this.isOn) {
      this.isOn = true;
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

  private finish(bestBefore: number | null) {
    const s = this.state,
      outcome = this.g.records.offer(deliveryRecordId(this.round), s.clockS, RecordOrder.LOWER);
    s.bestS = believable(outcome.best) ?? s.clockS;
    this.resultNow = {
      totalS: s.clockS,
      broken: s.broken,
      parS: this.round.parTimeS,
      bestS: s.bestS,
      bestBeforeS: bestBefore,
      isRecord: outcome.isRecord,
      kept: outcome.kept,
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
