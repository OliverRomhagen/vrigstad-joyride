// ?lab=lillebror (#1538): you play EPA-lillebror's sneakers. Jump while running fires a burst of super speed that leaves
// neon-green prints behind him; a meter under the hearts shows his charges while they refill. The rules are
// sim/lillebror.ts; this wires them to the loop, the meter and the tracks. His body is render/lillebror-body.ts, which this
// draws small on foot. A burst into a wall runs him up it, past its top or back down it (#1541), and each burst
// leaves an afterimage the police chase instead of him (#1542).

import type { RoofEdge } from '#world/roofs';
import { MoveMeter } from './move-meter';
import {
  type FootInput,
  type FootMoves,
  HOP,
  type HopStep,
  type PlayerState,
  type RoofsToStandOn,
  WALL_TOUCH_M,
} from './player';
import type { Afterimage } from './render/afterimage';
import { KID_SCALE } from './render/lillebror-body';
import { NEON, type SneakerTracks } from './render/sneaker-tracks';
import { Move } from './sim/items';
import { LILLEBROR, newLillebror, paceLillebror, settleLillebror, stepWall, WallRun, wallRun } from './sim/lillebror';

/** a step that moves him further than this was no move of his own, but getting out of a car or another jump of place (m) */
const MOVED_M = 5;
/** he grows to full size for the bike, and back, over this long: about getting on or off it (s) */
const SIZE_EASE_S = 0.3;
/** his prints up a wall stand this far off it, past the window frames' 6 cm, so a frame doesn't cut through one (m) */
const OFF_WALL_M = 0.08;

/** What lillebror's lab reads and calls. */
export interface LillebrorLabDeps {
  /** whether he's in a car or a house, where his sneakers aren't stepped and their meter would stand still */
  readonly busy: boolean;
  doc: Document;
  /** the hearts: his meter goes under them */
  hearts: HTMLElement;
  tracks: SneakerTracks;
  groundAt(x: number, z: number): number;
  /** the roofs, for the wall a burst meets: heights above the ground where he stands */
  roofs: RoofsToStandOn;
  /** whether he rides the motocross bike, whose riding pose needs him full size */
  readonly riding: boolean;
  /** draws his model this many times its size */
  size(k: number): void;
  afterimage: Afterimage;
  /** the police chase what stands at `at` for `seconds`, instead of him (Wanted.fool) */
  fool(at: { x: number; z: number }, seconds: number): void;
  /** whether the sneakers' tier gives `move` (?lab=powers); without it, the top tier: every move (sim/items.ts) */
  has?(move: Move): boolean;
  /** whether a second Jump in a burst hops: a rocket on the back takes off from it */
  readonly hopsInBurst?: boolean;
  /** the pull down a wall run is worked out against (m/s²), when a rocket owns the air; the box person's otherwise */
  gravityMs2?(): number;
}

/** His sneakers, as the page sees them. */
export class LillebrorLab {
  readonly state = newLillebror();
  private readonly meter: MoveMeter;
  private burstsDrawn = 0;
  private burstsLeft = 0; // bursts that have left their afterimage
  private drawnS = -1;
  private sizeNow = KID_SCALE;
  private readonly was = { x: 0, z: 0 };
  private readonly edge: RoofEdge = { x: 0, z: 0, nx: 0, nz: 0, y: 0, d: 0 };
  /** the wall he's running up: where its foot is and the way into it */
  private readonly climb = { x: 0, z: 0, nx: 0, nz: 0 };
  /** the box person's hop, but for the edge-grab, which he runs past on his way up a wall */
  private readonly how: HopStep = { ...HOP };

  /** The loop's footMoves: his pace before the walk, and the box person's hop, which lays his prints while he bursts. */
  readonly moves: FootMoves = {
    pace: (p, dt, input) => {
      // put somewhere else since his last step: a burst under way doesn't go on from there. A respawn or getting into
      // a car settles him itself (settle), as it can put him down within MOVED_M
      if (Math.hypot(p.x - this.was.x, p.z - this.was.z) > MOVED_M) settleLillebror(this.state);
      this.was.x = p.x;
      this.was.z = p.z;
      const pace = paceLillebror(this.state, dt, input, this.g.hopsInBurst);
      if (this.state.bursts !== this.burstsLeft) {
        this.burstsLeft = this.state.bursts;
        if (!this.has(Move.AFTERIMAGE)) return pace;
        // a burst starts here: his afterimage stays, as he stands now, and the police go for it
        this.g.afterimage.leave(LILLEBROR.DECOY_S);
        this.g.fool(p, LILLEBROR.DECOY_S);
      }
      return pace;
    },
    hop: (p, dt, input: FootInput) => {
      this.lay(p);
      const touching = this.g.roofs.edgeNear(p.x, p.z, WALL_TOUCH_M, this.edge);
      if (touching && input.standing && !input.wading && this.has(Move.WALL_RUN)) this.meetWall(p, touching, input); // not from the water
      this.layUpWall(p);
      this.how.jumpMs = HOP.jumpMs; // tuned with the box person's
      this.how.gravityMs2 = this.g.gravityMs2?.() ?? HOP.gravityMs2; // with the rocket, its gravity is what moves him
      stepWall(this.state, p, input.standing, !!touching, dt, this.how);
      return this.how;
    },
    holdsBody: () => this.onWall,
  };

  constructor(private readonly g: LillebrorLabDeps) {
    this.meter = new MoveMeter(g.doc, g.hearts, 'Sneakers', NEON);
  }

  /** Actions' respawn and getting into a car: a burst or a wall run under way ends there. */
  settle = () => settleLillebror(this.state);

  /** Each frame, at `nowS`, the game's time as drawn: the meter and the tracks, which stand still while paused. */
  draw(nowS: number) {
    const dt = this.drawnS < 0 ? 0 : Math.max(0, nowS - this.drawnS);
    this.drawnS = nowS;
    this.g.tracks.update(dt);
    this.g.afterimage.update(dt);
    // eased, not snapped, so he doesn't pop in size as he gets on the bike or off it
    const want = this.g.riding ? 1 : KID_SCALE,
      step = ((1 - KID_SCALE) * dt) / SIZE_EASE_S;
    this.sizeNow = this.sizeNow < want ? Math.min(want, this.sizeNow + step) : Math.max(want, this.sizeNow - step);
    this.g.size(this.sizeNow);
    this.meter.show(this.state.charges / LILLEBROR.CHARGES, this.g.busy);
  }

  private has(move: Move) {
    return this.g.has?.(move) ?? true;
  }

  /** Whether he's running up a wall or sliding down one: a rocket's moves in the air wait until he's off it. */
  get onWall() {
    return this.state.wall !== WallRun.NONE;
  }

  /** Lets go of a wall under way: a rocket's slam takes him off it. */
  leaveWall() {
    this.state.wall = WallRun.NONE;
  }

  /** For the test hook: his charges, whether he's bursting, and how many bursts. */
  get report() {
    const s = this.state;
    return { charges: s.charges, bursting: s.burstS > 0, bursts: s.bursts, wallRuns: s.wallRuns };
  }

  // a burst touching a wall, standing: up it, when he runs at it
  private meetWall(p: PlayerState, edge: RoofEdge, input: FootInput) {
    if (edge.d <= 1e-6) return; // on the wall's very line there's no way into it to run up
    const up = wallRun(this.state, edge.y - p.y, p.y, input.way, edge, this.g.gravityMs2?.() ?? HOP.gravityMs2);
    if (up <= 0) return;
    p.vy = up;
    input.jump = false; // the run takes the press: after a burst nothing else has, and the hop would cut him to its own
    Object.assign(this.climb, { x: edge.x, z: edge.z, nx: edge.nx, nz: edge.nz });
  }

  // while he runs up a wall: prints up its face, toe up
  private layUpWall(p: PlayerState) {
    const c = this.climb;
    if (this.state.wall !== WallRun.UP) return;
    this.g.tracks.wall(c.x - c.nx * OFF_WALL_M, this.g.groundAt(p.x, p.z) + p.y, c.z - c.nz * OFF_WALL_M, c.nx, c.nz);
  }

  // after the walk: where a burst starts and the prints along it, on what he stands on
  private lay(p: PlayerState) {
    const y = this.g.groundAt(p.x, p.z) + p.floor;
    if (this.state.bursts !== this.burstsDrawn) {
      this.burstsDrawn = this.state.bursts;
      this.g.tracks.start(p.x, y, p.z);
    }
    if (this.state.burstS > 0 && p.y === p.floor) this.g.tracks.run(p.x, y, p.z, p.h);
  }
}
