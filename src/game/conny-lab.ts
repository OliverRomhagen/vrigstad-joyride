// ?character=conny (#1527): you play Conny's moves, the raggare from Moheda's farts as thrust. Jump in the air boosts him, Jump
// held there hovers, and Use (E) in the air slams him down. A gas meter shows under the hearts while it isn't full
// and he's on foot.
// The rules are sim/conny.ts; this wires them to the loop, E, the meter, the effects and what a slam scares.
// His body is render/conny-body.ts, which main.ts draws in place of the box person's while the flag is on.
import { MoveMeter } from './move-meter';
import { type FootInput, type FootMoves, HOP, type HopStep, type PlayerState } from './player';
import { type ConnyFx, WAVE_GAS } from './render/conny-fx';
import { CONNY, canSlam, newConny, type Slam, settleConny, stepConny } from './sim/conny';
import { Move } from './sim/items';

const SLAM_SHAKE = 10; // as a light knock in a car: about 0.15 m
const PEOPLE_LOOK_M = 12, // people this near a slam stop and look at him
  PEOPLE_LOOK_S = 2.5; // for this long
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
  /** whether the rocket's tier gives `move` (?lab=powers); without it, the top tier: every move (sim/items.ts) */
  has?(move: Move): boolean;
}

/** Conny's moves, as the page sees them. */
export class ConnyLab {
  readonly state = newConny();
  private readonly how: HopStep = { ...HOP };
  private readonly landed: Slam = { x: 0, z: 0, r: 0 };
  private boostsDrawn = 0;
  private slams = 0;
  private readonly meter: MoveMeter;
  private drawnS = -1;
  private readonly was = { x: 0, z: 0 };
  /** this step's input, as the moves he has see it: Jump in the air does nothing without the boost, held without the hover */
  private readonly seen: FootInput = {
    jump: false,
    jumpHeld: false,
    run: false,
    push: 0,
    standing: true,
    wading: false,
    way: null,
  };

  constructor(private readonly g: ConnyLabDeps) {
    this.meter = new MoveMeter(g.doc, g.hearts, 'Gas', WAVE_GAS); // the waves' brighter gas: 3:1 on the meter's plate
  }

  /** The loop's footMoves: his hop, with his boost, hover and slam stepped into it. */
  readonly moves: FootMoves = { hop: (p, dt, input) => this.step(p, dt, input) };

  private step(p: PlayerState, dt: number, input: FootInput): Readonly<HopStep> {
    // put somewhere else since his last step (out of a car, a jump of place): a slam under way doesn't land there. A
    // respawn or getting into a car settles him itself (settle), as it can put him down within MOVED_M
    if (Math.hypot(p.x - this.was.x, p.z - this.was.z) > MOVED_M) settleConny(this.state);
    this.was.x = p.x;
    this.was.z = p.z;
    const seen = Object.assign(this.seen, input);
    if (!input.standing && !this.has(Move.BOOST)) seen.jump = false; // on his floor, a press is still his take-off
    if (!this.has(Move.HOVER)) seen.jumpHeld = false;
    const slam = stepConny(this.state, p, dt, seen, this.how, this.landed);
    if (slam) this.landedSlam(slam, p);
    if (this.state.boosts !== this.boostsDrawn) {
      this.boostsDrawn = this.state.boosts;
      this.g.fx.boost(p.x, this.g.groundAt(p.x, p.z) + p.y, p.z);
    }
    return this.how;
  }

  /** Actions' respawn and getting into a car: whatever he did in the air ends there, not landed. */
  settle = () => settleConny(this.state);

  /** E or the Use button: in the air, a slam instead of what E does. True when it took the press. */
  slam = () => {
    if (this.g.busy || !this.has(Move.SLAM)) return false;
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
    // in a car his moves aren't stepped, so the meter would stand still under the hearts the whole drive: it hides
    // while he's in a car or a house, where his moves are no use
    this.meter.show(this.state.gas, this.g.busy);
  }

  /** His pull down (m/s²), outside a hover or a slam: what the sneakers' wall run works out a rise against. */
  get gravityMs2() {
    return CONNY.GRAVITY_MS2;
  }

  private has(move: Move) {
    return this.g.has?.(move) ?? true;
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
