// Skroten's gate (#688): a leaf that slides out from behind the fence across the gateway outside opening hours, and stops cars and people
// there. It never shuts anyone in: it waits while you or the police are in the yard (traffic never comes in), and until the gateway is clear.
// Plain data: render/skroten.ts draws it, and main.ts adds it to the buildings as a barrier. No three.js or DOM here.
import { type Car, CarMode } from './cars';
import { spineAhead } from './sim/car-body';
import type { FlatBox } from './sim/driven-obstacles';
import { LEAF_V_M, worldToYard, YARD, YARD_GATE, YARD_TURN, yardToWorld } from './skroten-yard';

type Point = { x: number; z: number };

const { gateHalf: HALF_M } = YARD;
const SLIDE_S = 2.5; // from open to shut
const LEAF_HALF_THICK_M = 0.15;
// the gateway is clear when you are this far from its line on foot, and a car's middle this far, with no part of its
// body in the box the shut leaf gives the physics world (leafBox), which reaches CAR_THROUGH_M into the yard
const YOU_CLEAR_M = 2,
  CAR_CLEAR_M = 4.5,
  CAR_SIDE_M = 2; // a car this far past the gateway's ends can still reach into it
// a car moves over 2 m in a slow frame at top speed, so its middle can end up past the leaf; nobody drives inside while it is all the way
// shut, so a car circle this far in came through it, and goes back out
const CAR_THROUGH_M = 2.5,
  CAR_R_M = 0.7; // a circle this wide is a car's: people, cats and shots are narrower
const REACH_M = HALF_M + 8; // nothing further from the gateway's middle is asked about

/** What the gate reads from the rest of the game. */
export interface GateDeps {
  readonly isOpen: boolean; // Skroten keeps its hours now
  you: Readonly<Point>; // where you are, on foot or in a car
  cars: readonly Pick<Car, 'x' | 'z' | 'h' | 'T' | 'mode'>[];
  inYard(x: number, z: number): boolean;
}

/** The gate; `update` moves it every fixed step, `collide` is its barrier. */
export class SkrotenGate {
  private readonly g: GateDeps;
  private at = 0;
  private placed = false; // false until the first update, which puts it where the hour has it without sliding

  constructor(g: GateDeps) {
    this.g = g;
  }

  /** How far it has slid across the gateway: 0 open, 1 shut. */
  get closedShare() {
    return this.at;
  }

  update(dt: number) {
    const closing = this.shouldClose();
    if (!this.placed) {
      this.placed = true;
      this.at = closing ? 1 : 0;
      return;
    }
    const step = dt / SLIDE_S;
    this.at = closing ? Math.min(1, this.at + step) : Math.max(0, this.at - step);
  }

  private shouldClose() {
    const { g } = this;
    if (g.isOpen || g.inYard(g.you.x, g.you.z)) return false;
    for (const c of g.cars) if (c.mode === CarMode.POLICE && g.inYard(c.x, c.z)) return false;
    return this.at >= 1 || this.gatewayClear(); // once shut, coming up to it doesn't open it
  }

  private gatewayClear() {
    const { you, cars } = this.g;
    if (inGateway(you, 0, YOU_CLEAR_M)) return false;
    for (const c of cars) if (carInGateway(c)) return false;
    return true;
  }

  /**
   * The leaf as a box, for the player's car's body in the physics world (sim/driven-obstacles.ts), which collide never
   * sees: written into `out`; false while the gate is open. Shut all the way, it reaches CAR_THROUGH_M into the yard, as
   * collide holds a car out, so a fast car can't pass through it in one step.
   */
  leafBox(out: FlatBox): boolean {
    if (this.at <= 0) return false;
    const edge = -HALF_M + 2 * HALF_M * this.at,
      front = LEAF_V_M - LEAF_HALF_THICK_M,
      back = this.at >= 1 ? CAR_THROUGH_M : LEAF_V_M + LEAF_HALF_THICK_M;
    yardToWorld((edge - HALF_M) / 2, (front + back) / 2, out);
    out.hx = (edge + HALF_M) / 2;
    out.hz = (back - front) / 2;
    out.rotationY = YARD_TURN; // the box's x along the fence (u) and its z into the yard (v)
    return true;
  }

  /** Pushes the circle `o` (radius r, m) off the part of the gateway the leaf covers. True on contact. */
  collide(o: Point, r: number): boolean {
    if (this.at <= 0 || !near(o)) return false;
    const { u, v } = worldToYard(o.x, o.z, _uv),
      edge = -HALF_M + 2 * HALF_M * this.at,
      out = LEAF_V_M - LEAF_HALF_THICK_M,
      back = LEAF_V_M + LEAF_HALF_THICK_M;
    if (u < -HALF_M - r || u > edge + r || v <= out - r) return false;
    const covered = u >= -HALF_M && u <= edge;
    if (covered && v < (this.at >= 1 && r >= CAR_R_M ? CAR_THROUGH_M : LEAF_V_M)) return place(o, u, out - r);
    if (v >= back + r) return false;
    if (covered) return place(o, u, back + r);
    // past the leaf's end: round its corner
    const eu = u > edge ? edge : -HALF_M,
      ev = Math.max(out, Math.min(back, v)),
      du = u - eu,
      dv = v - ev,
      d = Math.hypot(du, dv);
    if (d >= r || d < 1e-6) return false;
    return place(o, eu + (du / d) * r, ev + (dv / d) * r);
  }
}

const _uv = { u: 0, v: 0 };
const near = (p: Point) => Math.abs(p.x - YARD_GATE.x) < REACH_M && Math.abs(p.z - YARD_GATE.z) < REACH_M;

function inGateway(p: Point, sideM: number, deepM: number) {
  if (!near(p)) return false;
  const { u, v } = worldToYard(p.x, p.z, _uv);
  return Math.abs(u) < HALF_M + sideM && Math.abs(v) < deepM;
}

// a car the shut leaf would catch: its middle near the line, or its body in the box leafBox gives once shut, which the
// player's parked car's body in the physics world would be pushed off. That body is a box (rapier-drive.ts), so its
// reach any way is out to a corner, further than bodyReach, which measures the capsule collide uses
function carInGateway(c: Pick<Car, 'x' | 'z' | 'h' | 'T'>) {
  if (!near(c)) return false;
  const { u, v } = worldToYard(c.x, c.z, _uv),
    reach = Math.hypot(c.T.lengthM / 2, c.T.widthM / 2) + Math.abs(spineAhead(c)),
    past = Math.abs(u) - HALF_M; // how far past the gateway's nearer end, along the fence
  if (past < CAR_SIDE_M && Math.abs(v) < CAR_CLEAR_M) return true;
  // the body measured with its reach both ways: a car along the fence can have its nose in the box from the side
  return past < reach && v + reach > LEAF_V_M - LEAF_HALF_THICK_M && v - reach < CAR_THROUGH_M;
}

function place(o: Point, u: number, v: number) {
  yardToWorld(u, v, o);
  return true;
}
