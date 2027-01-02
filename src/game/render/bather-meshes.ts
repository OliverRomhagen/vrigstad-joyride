// Slättsjöbadet's bathers' things (#2602), drawn once a frame: the towels they lie on, which they take with them,
// rolled up, when a car scatters them, and the volleyball the two on the court knock back and forth over the net. It
// also says how a sunbather lies on their towel, along the sand's slope, and when a player's arms go up to the ball,
// which pedestrian-meshes.ts draws them with. Reads the crowd; never writes it.
import * as THREE from 'three';
import { BATHER_SPOTS, BATHERS_MAX, BatherKind } from '#game/bathers';
import { calm, type Npc } from '#game/pedestrians';
import { ColourCache, col } from '#world/three-legacy';
import { INK_FLAG } from './ink-flag';
import type { BathingPoses, IdlePose, LyingPose, NpcPose } from './pedestrian-meshes';
import type { Pose } from './smoothing';
import { uploadFirst } from './upload-range';

const TOWEL_W_M = 0.9,
  TOWEL_L_M = 2.2, // longer than the tallest bather lying on it, with a hem past their feet and their head
  TOWEL_THICK_M = 0.02,
  TOWEL_FROM_FEET_M = 0.95; // its middle, from the feet towards the head (m)
const LIE_LENGTH_M = 1.8; // a person lying, from the feet to the head, as the slope under them is read (m)
const LIE_DEPTH_M = 0.15; // from the middle of the box person to their back or their front (m, at scale 1)
const AT_SPOT_M = 0.05; // at their spot once they're this near it (m)
// rolled up and carried under the right arm, along it: its size, and where it is from the feet (m, at scale 1)
const ROLLED = { w: 0.14, l: 0.55, x: 0.42, y: 1 };
/** the most towels drawn at once: one at every spot, and some still carried home */
const MAX_TOWELS = BATHERS_MAX + 4;
// the volleyball: one flight across the net (s), how high it rises over the line between the hands (m), how far above
// the feet the hands meet it (m, at scale 1), and for how much of a flight the arms are up as it leaves and arrives
const FLIGHT_S = 1.55,
  BALL_RISE_M = 4.5,
  HANDS_M = 2.1,
  HIT_SHARE = 0.16,
  ARMS_UP_RAD = 2.6,
  BALL_R_M = 0.11;

// standing in the water or on the jetty, a bather looks about, turning this far either way (rad) over SWAY_S (s); in the
// water they also rise and sink with it (m, over BOB_S), and every SPLASH_EVERY_S or so (s) splash with their arms for
// SPLASH_S, the arms going up to SPLASH_RAD. Each on a clock of their own, from their id, so nobody moves in step
const SWAY_RAD = 0.5,
  SWAY_S = 11,
  BOB_M = 0.035,
  BOB_S = 3.2,
  SPLASH_EVERY_S = 9,
  SPLASH_S = 1.1,
  SPLASH_RAD = 1.4;

/** The slope of the sand under a towel's spot, read once: its ground at the feet and under the towel's middle (m), and how it rises along and across (rad). */
type Slope = { feet: number; middle: number; along: number; across: number };

const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _to = new THREE.Vector3(),
  _at: Pose = { x: 0, z: 0, h: 0 },
  COURT_SPOTS = BATHER_SPOTS.flatMap((s, i) => (s.kind === BatherKind.COURT ? [i] : []));

/** What the bathers' things read from the rest of the game. */
export interface BatherMeshDeps {
  scene: Pick<THREE.Scene, 'add'>;
  groundAt(x: number, z: number): number;
  crowd: { readonly npcs: readonly Npc[] };
  /** the drawn clock (s): the ball's flight follows it */
  now(): number;
  /** prefers-reduced-motion: the ball is held still overhead rather than knocked back and forth */
  calmMotion: { readonly matches: boolean };
}

/** Draws the bathers' towels and their volleyball, and says how they lie and reach for it. */
export class BatherMeshes implements BathingPoses {
  private readonly g: BatherMeshDeps;
  private readonly towels: THREE.InstancedMesh;
  private readonly ball: THREE.Mesh;
  private readonly group = new THREE.Group();
  private readonly colours = new ColourCache();
  private readonly slopes: (Slope | null)[] = BATHER_SPOTS.map(() => null);
  // this frame's players with their arms up for the ball, by their place in COURT_SPOTS
  private readonly armsUp: (Npc | null)[] = [null, null];
  // those whose towel was spread and who haven't left their spot since: knocked over, it stays there
  private readonly spread = new WeakSet<Npc>();

  constructor(g: BatherMeshDeps) {
    this.g = g;
    this.towels = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAX_TOWELS);
    this.towels.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_TOWELS * 3), 3);
    this.towels.frustumCulled = false; // they move about with their owners: one bounding sphere would be judged anew
    this.towels.name = 'bather towels';
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_R_M, 12, 8),
      new THREE.MeshLambertMaterial({ color: col('#f2ede0') }),
    );
    this.ball.name = 'volleyball';
    this.group.add(this.towels, this.ball);
    this.group.name = 'bathers';
    this.group.userData[INK_FLAG] = true;
    g.scene.add(this.group);
  }

  lying(n: Npc, out: LyingPose): boolean {
    if (!n.towel || !this.atRest(n, BatherKind.TOWEL)) return false;
    const spot = n.bathe!.spot,
      s = BATHER_SPOTS[spot],
      g = this.slopeOf(spot);
    out.x = s.x;
    out.z = s.z;
    out.h = s.h;
    out.y = g.feet + TOWEL_THICK_M + LIE_DEPTH_M * n.scale;
    // tipped back onto their back (head behind them) or forward onto their front, the head end raised with the sand
    out.tilt = s.front ? -Math.PI / 2 + g.along : Math.PI / 2 - g.along;
    out.roll = g.across;
    return true;
  }

  arms(n: Npc): number {
    if (n === this.armsUp[0] || n === this.armsUp[1]) return ARMS_UP_RAD;
    if (this.g.calmMotion.matches || !this.atRest(n, BatherKind.WADING)) return 0;
    // a splash now and then, the arms up and down again
    const every = SPLASH_EVERY_S + (n.id % 5),
      u = (this.g.now() + n.id * 3.7) % every;
    return u < SPLASH_S ? SPLASH_RAD * Math.sin((Math.PI * u) / SPLASH_S) : 0;
  }

  idle(n: Npc, out: IdlePose): boolean {
    if (this.g.calmMotion.matches) return false; // held still, as the ball is
    const wading = this.atRest(n, BatherKind.WADING);
    if (!wading && !this.atRest(n, BatherKind.JETTY)) return false;
    const t = this.g.now() + n.id * 7.3,
      w = (2 * Math.PI) / SWAY_S;
    out.dh = SWAY_RAD * (0.7 * Math.sin(t * w) + 0.3 * Math.sin(t * w * 2.7));
    out.dy = wading ? BOB_M * Math.sin((t * 2 * Math.PI) / BOB_S) : 0;
    return true;
  }

  /** Lays out this frame's towels and the ball; `pose` says where each bather is drawn, as for the crowd. */
  update(pose: NpcPose) {
    const { towels, colours } = this,
      { groundAt } = this.g;
    let count = 0;
    for (const n of this.g.crowd.npcs) {
      if (!n.towel || count >= MAX_TOWELS) continue;
      const spot = n.bathe?.spot;
      const atRest = this.atRest(n, BatherKind.TOWEL);
      if (atRest) this.spread.add(n);
      else if (!n.down) {
        if (n.covered || !this.onSpot(n)) this.spread.delete(n); // stood up with it: not left where they lay
      } else if (!this.spread.has(n)) continue; // knocked over with it rolled under their arm: it's under them somewhere
      if (spot !== undefined && (atRest || n.down)) {
        // spread under them, or left where they lay when they were knocked over
        const s = BATHER_SPOTS[spot],
          g = this.slopeOf(spot),
          k = s.front ? 1 : -1,
          x = s.x + Math.sin(s.h) * k * TOWEL_FROM_FEET_M,
          z = s.z - Math.cos(s.h) * k * TOWEL_FROM_FEET_M;
        _e.set(s.front ? g.along : -g.along, -s.h, g.across, 'YZX');
        _m.compose(
          _p.set(x, g.middle + TOWEL_THICK_M / 2, z),
          _q.setFromEuler(_e),
          _s.set(TOWEL_W_M, TOWEL_THICK_M, TOWEL_L_M),
        );
      } else {
        // rolled up under their arm, wherever they're drawn
        pose(n, _at);
        const c = Math.cos(_at.h),
          sn = Math.sin(_at.h),
          r = ROLLED.x * n.scale;
        _e.set(0, -_at.h, 0, 'YZX');
        _m.compose(
          _p.set(_at.x + c * r, groundAt(_at.x, _at.z) + ROLLED.y * n.scale, _at.z + sn * r),
          _q.setFromEuler(_e),
          _s.set(ROLLED.w, ROLLED.w, ROLLED.l),
        );
      }
      towels.setMatrixAt(count, _m);
      towels.setColorAt(count, colours.get(n.towel));
      count++;
    }
    towels.count = count;
    uploadFirst(towels.instanceMatrix, count * 16);
    if (towels.instanceColor) uploadFirst(towels.instanceColor, count * 3);
    this.rally();
    this.group.visible = count > 0 || this.ball.visible;
  }

  // the ball goes back and forth while both players stand at their places, from whoever hit it last to the other's hands
  private rally() {
    const a = this.restingAt(COURT_SPOTS[0]),
      b = this.restingAt(COURT_SPOTS[1]);
    this.armsUp[0] = this.armsUp[1] = null;
    this.ball.visible = !!a && !!b;
    if (!a || !b) return;
    if (this.g.calmMotion.matches) {
      this.handsOf(a, this.ball.position);
      this.armsUp[0] = a;
      return;
    }
    const flights = this.g.now() / FLIGHT_S,
      k = Math.floor(flights),
      u = flights - k,
      from = k % 2 ? b : a,
      to = k % 2 ? a : b;
    this.handsOf(from, _p);
    this.handsOf(to, _to);
    this.ball.position.lerpVectors(_p, _to, u);
    this.ball.position.y += 4 * BALL_RISE_M * u * (1 - u);
    if (u < HIT_SHARE) this.armsUp[0] = from;
    if (u > 1 - HIT_SHARE) this.armsUp[1] = to;
  }

  private handsOf(n: Npc, out: THREE.Vector3) {
    const s = BATHER_SPOTS[n.bathe!.spot];
    out.set(s.x, this.g.groundAt(s.x, s.z) + HANDS_M * n.scale, s.z);
  }

  private restingAt(spot: number): Npc | null {
    for (const n of this.g.crowd.npcs) if (n.bathe?.spot === spot && this.atRest(n, BatherKind.COURT)) return n;
    return null;
  }

  /** Whether n is calm at a spot of this kind: not knocked over, angry, on their way back to it or busy with a crime. */
  private atRest(n: Npc, kind: BatherKind) {
    return calm(n) && !n.covered && this.onSpot(n) && BATHER_SPOTS[n.bathe!.spot].kind === kind;
  }

  /** Whether n is still at their spot, calm or not: not yet run from it, nor on their way back to it. */
  private onSpot(n: Npc) {
    if (!n.bathe || n.lost) return false;
    const s = BATHER_SPOTS[n.bathe.spot];
    return Math.hypot(n.x - s.x, n.z - s.z) < AT_SPOT_M;
  }

  // read once a spot, the first time someone lies there: the sand doesn't move
  private slopeOf(spot: number): Slope {
    const known = this.slopes[spot];
    if (known) return known;
    const { groundAt } = this.g,
      s = BATHER_SPOTS[spot],
      k = s.front ? 1 : -1,
      hx = Math.sin(s.h) * k, // towards the head
      hz = -Math.cos(s.h) * k,
      rx = Math.cos(s.h), // their right, as they'd stand
      rz = Math.sin(s.h),
      feet = groundAt(s.x, s.z),
      head = groundAt(s.x + hx * LIE_LENGTH_M, s.z + hz * LIE_LENGTH_M),
      mx = s.x + hx * TOWEL_FROM_FEET_M,
      mz = s.z + hz * TOWEL_FROM_FEET_M,
      half = TOWEL_W_M / 2,
      slope: Slope = {
        feet,
        middle: groundAt(mx, mz),
        along: Math.atan2(head - feet, LIE_LENGTH_M),
        across: Math.atan2(
          groundAt(mx + rx * half, mz + rz * half) - groundAt(mx - rx * half, mz - rz * half),
          2 * half,
        ),
      };
    this.slopes[spot] = slope;
    return slope;
  }
}
