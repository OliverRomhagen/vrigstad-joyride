// The donut challenge's page side (lab donuts): steps the rules (sim/donuts.ts) with the car you drive, shows the score
// big over the road while the combo lives, with a pop for each turn and switch, and keeps your best. Page code: it uses the DOM.
import { TURBO_S } from './cars';
import { RecordOrder, type RecordsStore } from './records-store';
import { DONUT, type DonutCar, DonutEnd, newDonutRun, onDonutLot, stepDonuts } from './sim/donuts';

const BEST_ID = 'donuts.score';
const ENDED: Record<DonutEnd, string> = {
  [DonutEnd.FIRE_OUT]: 'The fire went out',
  [DonutEnd.OFF_LOT]: 'You left the car park',
  [DonutEnd.CRASH]: 'You crashed',
  [DonutEnd.LEFT_CAR]: 'You left the car',
};

export interface DonutLabDeps {
  /** the score goes in it, over the canvas */
  stage: HTMLElement;
  /** the car park's outline, flat x, z pairs */
  lot: readonly number[];
  car(): (DonutCar & { x: number; z: number }) | null;
  records: Pick<RecordsStore, 'best' | 'offer'>;
}

/** the multiplier from which its badge turns hot, then red */
const HOT_MULT = 3,
  RED_MULT = 5;

export class DonutLab {
  private readonly run = newDonutRun();
  /** whether you are in a car on the car park, where knocking someone down costs no star */
  onLot = false;
  private readonly root: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly live: HTMLElement;
  private readonly score: HTMLElement;
  private readonly mult: HTMLElement;
  private readonly flame: HTMLElement;
  private readonly pop: HTMLElement;
  private readonly end: HTMLElement;
  // what was last drawn, compared each step without building anything
  private shownScore = -1;
  private shownMult = 0;
  private isShownFading = false;
  private shownBest = -1;
  private flameShown = -1;

  constructor(private readonly g: DonutLabDeps) {
    const doc = g.stage.ownerDocument,
      el = (parent: HTMLElement, cls: string) =>
        parent.appendChild(Object.assign(doc.createElement('div'), { className: cls }));
    this.root = el(g.stage, '');
    this.root.id = 'donuts';
    this.hint = el(this.root, 'hint plate');
    this.live = el(this.root, 'live');
    this.score = el(this.live, 'score');
    this.mult = el(this.live, 'mult');
    this.flame = el(el(this.live, 'flame'), '');
    this.pop = el(this.root, 'pop');
    this.pop.setAttribute('aria-hidden', 'true');
    this.end = el(this.root, 'end');
    this.end.setAttribute('role', 'status');
    this.live.hidden = this.hint.hidden = true;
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
      onLot = !!car && onDonutLot(g.lot, car.x, car.z),
      wasScore = run.score,
      wasMult = run.mult,
      end = stepDonuts(run, car, onLot);
    this.onLot = onLot;
    if (end && run.score > 0) this.finish(end);
    if (run.active && run.score > wasScore) this.end.replaceChildren(); // a crash's reason stays until the next turn
    if (run.active && run.mult > wasMult) this.say(this.pop, 'switch', `Switch! ×${run.mult}`);
    else if (run.active && run.score > wasScore) this.say(this.pop, 'turn', `+${run.score - wasScore}`);
    this.draw(onLot, car?.drift ? 1 : (car?.boost ?? 0) / TURBO_S[1]);
  }

  private finish(why: DonutEnd) {
    const { score } = this.run,
      { isRecord } = this.g.records.offer(BEST_ID, score, RecordOrder.HIGHER);
    this.pop.replaceChildren();
    this.say(this.end, isRecord ? 'record' : 'lost', `${isRecord ? 'New best!' : ENDED[why]} ${score}`);
  }

  // a new element each time, so its animation starts over
  private say(into: HTMLElement, cls: string, text: string) {
    const b = into.ownerDocument.createElement('b');
    b.className = cls;
    b.textContent = text;
    into.replaceChildren(b);
  }

  /** `fire` is how much of the combo's time is left, 0–1. */
  private draw(onLot: boolean, fire: number) {
    const { run } = this;
    if (this.live.hidden === run.active) {
      this.live.hidden = !run.active;
      this.shownScore = -1;
    }
    if (!run.active) {
      this.hint.hidden = !onLot;
      if (!onLot) return;
      const best = this.g.records.best(BEST_ID) ?? 0;
      if (best !== this.shownBest) {
        this.shownBest = best;
        this.hint.textContent = `Drift to start a donut combo${best ? ` · best ${best}` : ''}`;
      }
      return;
    }
    this.hint.hidden = true;
    const share = Math.round(Math.min(1, fire) * 50) / 50;
    if (share !== this.flameShown) {
      this.flameShown = share;
      this.flame.style.scale = `${share} 1`;
    }
    const fading = run.oneWay >= DONUT.FULL_TURNS;
    if (run.score === this.shownScore && run.mult === this.shownMult && fading === this.isShownFading) return;
    this.shownScore = run.score;
    this.shownMult = run.mult;
    this.isShownFading = fading;
    this.score.textContent = String(run.score);
    this.mult.textContent = fading ? `×${run.mult} · switch it up!` : `×${run.mult}`;
    this.mult.dataset.heat = run.mult >= RED_MULT ? 'red' : run.mult >= HOT_MULT ? 'hot' : '';
  }
}
