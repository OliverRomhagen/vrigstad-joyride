// The donut challenge's page side (lab donuts): steps the rules (sim/donuts.ts) with the car you drive, shows the score
// on a plate while you drive on the car park, and keeps your best. Page code: it uses the DOM.
import { pointInPolygon } from '#world/polygon';
import { RecordOrder, type RecordsStore } from './records-store';
import { type DonutCar, DonutEnd, newDonutRun, stepDonuts } from './sim/donuts';

const BEST_ID = 'donuts.score';
const ENDED: Record<DonutEnd, string> = {
  [DonutEnd.FIRE_OUT]: 'The fire went out',
  [DonutEnd.OFF_LOT]: 'You left the car park',
  [DonutEnd.CRASH]: 'You crashed',
  [DonutEnd.LEFT_CAR]: 'You left the car',
};

export interface DonutLabDeps {
  /** the top-right column the plate goes in */
  tr: HTMLElement;
  /** the car park's outline, flat x, z pairs */
  lot: readonly number[];
  car(): (DonutCar & { x: number; z: number }) | null;
  records: Pick<RecordsStore, 'best' | 'offer'>;
  toast(text: string, secs: number): void;
}

export class DonutLab {
  private readonly run = newDonutRun();
  private readonly plate: HTMLElement;
  private shown = '';

  constructor(private readonly g: DonutLabDeps) {
    this.plate = g.tr.ownerDocument.createElement('div');
    this.plate.id = 'donuts';
    this.plate.className = 'plate';
    this.plate.hidden = true;
    g.tr.prepend(this.plate);
  }

  /** For the test hook. */
  get report() {
    const { active, score, mult, turns } = this.run;
    return { active, score, mult, turns };
  }

  /** Once a sim step. */
  step() {
    const { run, g } = this,
      car = g.car(),
      onLot = !!car && pointInPolygon(g.lot, car.x, car.z),
      end = stepDonuts(run, car, onLot);
    if (end && run.score > 0) {
      const { isRecord } = g.records.offer(BEST_ID, run.score, RecordOrder.HIGHER);
      g.toast(`${ENDED[end]}: ${run.score} points${isRecord ? ', a new best!' : ''}`, 4);
    }
    const best = g.records.best(BEST_ID),
      text = run.active
        ? `Donuts ${run.score} · ×${run.mult} · ${run.turns} turns`
        : onLot
          ? `Donuts: drift to start${best ? ` · best ${best}` : ''}`
          : '';
    if (text === this.shown) return;
    this.shown = this.plate.textContent = text;
    this.plate.hidden = !text;
  }
}
