// ?lab=conny (#1527): you play Conny's moves, the raggare from Moheda's farts as thrust. Jump in the air boosts him, Jump
// held there hovers, and Use (E) in the air slams him down. A gas meter shows under the hearts while it isn't full
// and he's on foot.
// The rules are sim/conny.ts; this wires them to the loop, E, the meter, the effects and what a slam scares.
// His body is render/conny-body.ts, which main.ts draws in place of the box person's while the flag is on.
import { HOP, type HopStep, type PlayerState } from './player';
import { type ConnyFx, WAVE_GAS } from './render/conny-fx';
import { CONNY, type ConnyInput, canSlam, newConny, type Slam, settleConny, stepConny } from './sim/conny';

const SLAM_SHAKE = 10; // as a light knock in a car: about 0.15 m
const PEOPLE_LOOK_M = 12, // people this near a slam stop and look at him
  PEOPLE_LOOK_S = 2.5; // for this long
const METER_STEP = 0.01; // the meter is redrawn only once it moves this much
/** a step that moves him further than this was no move of his own, but getting out of a car or another jump of place (m) */
const MOVED_M = 5;
/** your cat this near a slam takes fright (m) */
export const CAT_SCARE_M = 12;

interface Point {
  x: number;
  z: number;
}

/** What Conny's lab reads and calls. */
export interface ConnyLabDeps {
  player: PlayerState;
  /** whether you're in a car or a house, where E does what it always does */
  readonly busy: boolean;
  doc: Document;
  /** the hearts: the gas meter goes under them */
  hearts: HTMLElement;
  fx: ConnyFx;
  groundAt(x: number, z: number): number;
  /** everyone within r m of o stops and stares at him */
  stare(o: Point, r: number, s: number): void;
  /** frightens your cat, if it's near o */
  scareCat(o: Point): void;
  /** jolts the camera as a crash of this much car damage would; nothing with less motion asked for */
  shake(dmg: number): void;
}

/** Conny's moves, as the page sees them. */
export class ConnyLab {
  readonly state = newConny();
  private readonly how: HopStep = { ...HOP };
  private readonly landed: Slam = { x: 0, z: 0, r: 0 };
  private readonly input: ConnyInput = { jump: false, jumpHeld: false, standing: false }; // reused every step
  private boostsDrawn = 0;
  private slams = 0;
  private readonly meter: HTMLElement;
  private readonly fill: HTMLElement;
  private meterShown = -1;
  private meterHidden = true;
  private drawnS = -1;
  private readonly was = { x: 0, z: 0 };

  constructor(private readonly g: ConnyLabDeps) {
    const style = g.doc.createElement('style');
    // a bar on the HUD's plate, as the hearts are, so it reads over a white sky (its fill about 3.5:1 on the plate at worst),
    // that fades out once full: quicker going than coming, and with less motion asked for, at once
    style.textContent = `.conny-gas{box-sizing:border-box;width:96px;height:12px;padding:2px;border-radius:4px;background:var(--hud);overflow:hidden;opacity:1}
.conny-gas.full{opacity:0}
.conny-gas>i{display:block;height:100%;border-radius:2px;background:${WAVE_GAS};transform-origin:left}
@media (prefers-reduced-motion:no-preference){.conny-gas{transition:opacity .25s ease-out}.conny-gas.full{transition-duration:.15s}}`;
    g.doc.head.append(style);
    this.meter = g.doc.createElement('div');
    this.meter.className = 'conny-gas full';
    this.meter.setAttribute('role', 'meter');
    this.meter.setAttribute('aria-label', 'Gas');
    this.meter.setAttribute('aria-valuemin', '0');
    this.meter.setAttribute('aria-valuemax', '100');
    this.meter.setAttribute('aria-hidden', 'true');
    this.fill = g.doc.createElement('i');
    this.meter.append(this.fill);
    g.hearts.after(this.meter);
  }

  /** The loop's footMoves: steps his moves and gives hop() this step's numbers. */
  moves = (p: PlayerState, dt: number, jump: boolean, jumpHeld: boolean, standing: boolean): Readonly<HopStep> => {
    // put somewhere else since his last step (out of a car, a jump of place): a slam under way doesn't land there. A
    // respawn or getting into a car settles him itself (settle), as it can put him down within MOVED_M
    if (Math.hypot(p.x - this.was.x, p.z - this.was.z) > MOVED_M) settleConny(this.state);
    this.was.x = p.x;
    this.was.z = p.z;
    this.input.jump = jump;
    this.input.jumpHeld = jumpHeld;
    this.input.standing = standing;
    const slam = stepConny(this.state, p, dt, this.input, this.how, this.landed);
    if (slam) this.landedSlam(slam, p);
    if (this.state.boosts !== this.boostsDrawn) {
      this.boostsDrawn = this.state.boosts;
      this.g.fx.boost(p.x, this.g.groundAt(p.x, p.z) + p.y, p.z);
    }
    return this.how;
  };

  /** Actions' respawn and getting into a car: whatever he did in the air ends there, not landed. */
  settle = () => settleConny(this.state);

  /** E or the Use button: in the air, a slam instead of what E does. True when it took the press. */
  slam = () => {
    if (this.g.busy) return false;
    if (this.state.slamming) return true; // mid-slam, E is his: no getting into a car on the way down
    if (!canSlam(this.state, this.g.player)) return false;
    this.state.slamQ = true;
    return true;
  };

  /** Each frame, at `nowS`, the game's time as drawn: the slam's ring, the meter and the effects, which stand still while paused. */
  draw(nowS: number) {
    const dt = this.drawnS < 0 ? 0 : Math.max(0, nowS - this.drawnS),
      { player: p, fx } = this.g;
    this.drawnS = nowS;
    if (this.state.slamming && !this.g.busy) fx.aim(p.x, this.g.groundAt(p.x, p.z) + p.floor, p.z, CONNY.SLAM_R_M);
    else fx.aim(null);
    fx.update(dt);
    const gas = this.state.gas,
      // in a car his moves aren't stepped, so the meter would stand still under the hearts the whole drive: it hides
      // while he's in a car or a house, where his moves are no use
      hidden = gas >= 1 || this.g.busy;
    // drawn as it moves, and once more as it fills: a meter that fills slowly ends a step short of full otherwise
    if (
      hidden === this.meterHidden &&
      Math.abs(gas - this.meterShown) < METER_STEP &&
      (gas < 1 || this.meterShown >= 1)
    )
      return;
    this.meterShown = gas;
    this.meterHidden = hidden;
    this.meter.classList.toggle('full', hidden);
    this.meter.setAttribute('aria-hidden', String(hidden)); // a hidden meter is gone for a screen reader too
    this.meter.setAttribute('aria-valuenow', String(Math.round(gas * 100)));
    this.fill.style.transform = `scaleX(${gas})`;
  }

  /** For the test hook: the meter, what he's doing and how many boosts and slams. */
  get report() {
    const s = this.state;
    return { gas: s.gas, hovering: s.hovering, slamming: s.slamming, boosts: s.boosts, slams: this.slams };
  }

  private landedSlam(slam: Slam, p: PlayerState) {
    this.slams++;
    this.g.fx.slam(slam.x, this.g.groundAt(slam.x, slam.z) + p.floor, slam.z, slam.r);
    this.g.stare(slam, PEOPLE_LOOK_M, PEOPLE_LOOK_S);
    this.g.scareCat(slam);
    this.g.shake(SLAM_SHAKE);
  }
}
