// The bass cannon's waves (#2136, sim/bass-cannon.ts BASS_WAVE), drawn as a comic draws a blast of sound: a train of
// green hoops in a thick ink line, one behind the other, flying from the speakers to where you stood and growing as they
// go; a faint ring on the ground where it will land that firms up as it comes, so you see where not to stand; and on
// landing a flat green shockwave as wide as its burst. With less motion asked for, the shockwave shows at its full size
// and fades. Pools of three waves and two bursts: the cannon sends one a loop (6.4 s), so even two crews fit. Rendering
// only: it reads the waves, never moves them. Drawn in the cel style the drift's sparks set (docs/plans/cel-fx.md): a
// hoop's radius and the shockwave's jump a step at a time, the shockwave is banded with its ink outside, and at night
// its landing lights the ground green for a step. Its hoops share their shaders with the bass box's beat
// (render/bass-box-beat.ts); the shockwave and the pool are warmed on the first frame.
import * as THREE from 'three';
import { EPA_GREEN } from '#game/cast/epa-gang';
import { BASS_WAVE, type BassWave, waveAt } from '#game/sim/bass-cannon';
import { col } from '#world/three-legacy';
import { CelRing, steppedShare } from './cel-shapes';
import { disposeTrees } from './dispose-tree';
import { GlowLook, glowOpacity, STEP_S, WARM_AT } from './drift-look';
import { INK_COLOR } from './ink-flag';

const WAVES = 3; // in flight at once
const BURSTS = 2;
const HOOPS = 3; // in each wave's train
const HOOP_TRAIL_S = 0.07; // each hoop follows the one ahead this much later along the path
const HOOP_FROM_M = 0.35; // a hoop's radius as it leaves the speakers…
const HOOP_TO_M = 1.2; // …and as it lands
const HOOP_STEPS = 8; // it jumps from one to the other in this many steps over its flight
const HOOP_INNER = 0.8; // its hole, as a share of its radius: a thick band, so it reads from far off
const HOOP_OPACITY = 0.85;
const HOOP_LAST = 0.5; // the train's last hoop is this share as solid as its first
const MARK_OPACITY = 0.45; // the landing ring, as it lands; it starts unseen
const MARK_INNER = 0.88; // the hole of the landing ring and the shockwave, as a share of their radius
const BURST_FROM_M = 0.5; // the shockwave's radius as it lands…
const BURST_PAST = 1.1; // …and at its last step this many times the burst's reach (2.2 m): a little past it, no more
const BURST_STEPS = 5;
const BURST_INNER = 0.7, // its hole, its bright inner edge and its body, as shares of its radius
  BURST_EDGE = 0.8;
const BURST_EDGE_GREEN = '#b8ff6a';
const BURST_OPACITY = 0.85;
const CALM_BURST_S = 0.6;
const POOL_M = 3, // at night, the light its landing throws on the ground, for one step
  POOL_OPACITY = [0, 0.4]; // by day, in the dark
const RING_INK = 0.06; // the landing ring's outline either side of it, as a share of its radius
const HOOP_INK = 0.07; // a hoop's, outside it only, as the shockwave's (cel-shapes.ts) and the bass box's beat's
const OFF_GROUND_M = 0.15; // rings lie this far above the ground at their middle, so a slope doesn't cut their edge
const MARK_INK_OPACITY = 0.8; // the landing ring's outline, more solid than its green: it reads by light and dark, not by hue alone
const HOOP_IN_S = 0.05; // a hoop fades in over this long, so none pops on as a flash

const GREEN = col(EPA_GREEN);
const INK = col(INK_COLOR);
const _at = { x: 0, y: 0, z: 0 };
const _ahead = { x: 0, y: 0, z: 0 };
const _dir = new THREE.Vector3();
const FACING = new THREE.Vector3(0, 0, 1); // a ring's face, before it is turned along its path
const holdThenFade = (u: number) => (u < 0.4 ? 1 : (1 - u) / 0.6);

export interface BassWavesDeps {
  scene: THREE.Scene;
  doc: Pick<Document, 'createElement'>;
  /** the "Spark and fire glow" setting: the shockwave's pool of light at night */
  glow(): boolean;
  /** how dark it is, 0 by day to 1 at night */
  dark(): number;
  /** prefers-reduced-motion: reduce */
  calmMotion: { readonly matches: boolean };
  /** a phone: fewer segments */
  coarse: boolean;
}

interface Burst {
  ring: CelRing;
  pool: THREE.Mesh;
  ageS: number;
}

// a green ring, with an ink ring behind it, unseen until shown: flat on the ground, or standing to face +z
function greenRing(
  scene: THREE.Scene,
  segments: number,
  opacity: number,
  inner = MARK_INNER,
  lying = true,
  inkInside = true,
) {
  const flat = (geo: THREE.RingGeometry) => (lying ? geo.rotateX(-Math.PI / 2) : geo);
  const basic = (color: THREE.Color) =>
    new THREE.MeshBasicMaterial({
      color: color.clone(),
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true, // a flat ring hides nothing of itself: one pass, not a back and a front
      toneMapped: false,
      fog: false,
    });
  const ring = new THREE.Mesh(flat(new THREE.RingGeometry(inner, 1, segments)), basic(GREEN));
  const ink = basic(INK);
  // the ink either side of the landing mark; a hoop's only outside it, as the cel style inks a ring
  const under = new THREE.Mesh(
    flat(new THREE.RingGeometry(inkInside ? inner - RING_INK : inner, 1 + (inkInside ? RING_INK : HOOP_INK), segments)),
    ink,
  );
  under.renderOrder = 1;
  ring.renderOrder = 2;
  ring.frustumCulled = under.frustumCulled = false; // they move; drawn only while shown
  ring.add(under);
  ring.visible = false;
  scene.add(ring);
  return { ring, ink };
}

export class BassWaves {
  /** each wave's train of hoops, first to last */
  private readonly hoops: ReturnType<typeof greenRing>[][] = [];
  private readonly marks: ReturnType<typeof greenRing>[] = [];
  private readonly bursts: Burst[] = [];
  private readonly glow: GlowLook; // the pools' soft disc
  private next = 0;
  private warmed = false; // whether the first frame has drawn the shockwaves once, unseen (drift-look.ts WARM_AT)

  constructor(private readonly deps: BassWavesDeps) {
    const { scene, coarse } = deps;
    const segments = coarse ? 24 : 40;
    for (let i = 0; i < WAVES; i++) {
      const train = [];
      for (let j = 0; j < HOOPS; j++) {
        const hoop = greenRing(scene, segments, 0, HOOP_INNER, false, false);
        hoop.ring.name = 'basswave';
        train.push(hoop);
      }
      this.hoops.push(train);
      this.marks.push(greenRing(scene, segments, 0));
    }
    this.glow = new GlowLook(deps.doc);
    const { glow } = this;
    for (let i = 0; i < BURSTS; i++) {
      const ring = new CelRing(scene, {
        bands: [
          { from: BURST_INNER, to: BURST_EDGE, colour: BURST_EDGE_GREEN },
          { from: BURST_EDGE, to: 1, colour: EPA_GREEN },
        ],
        lying: true,
        segments,
      });
      const pool = glow.pool(GREEN.clone());
      pool.visible = false;
      scene.add(pool);
      this.bursts.push({ ring, pool, ageS: Infinity });
    }
  }

  /** A bomb burst at (x, y, z) (m): its shockwave starts. */
  burst(x: number, y: number, z: number) {
    const b = this.bursts[this.next];
    this.next = (this.next + 1) % this.bursts.length;
    b.ring.root.position.set(x, y + OFF_GROUND_M, z);
    b.pool.position.set(x, y + 0.05, z);
    b.ageS = 0;
  }

  /** Once a frame, `dt` the frame's time (s): the waves in flight where they are, drawn `behindS` (s) short of where the
   * last step left them (the share of a step the frame is yet to reach), and the shockwaves on. */
  update(waves: readonly BassWave[], dt: number, behindS: number) {
    const calm = this.deps.calmMotion.matches;
    const warming = !this.warmed;
    if (warming) {
      this.warmed = true;
      for (const b of this.bursts) {
        b.ring.warm();
        b.pool.position.copy(WARM_AT);
        b.pool.visible = true;
      }
    }
    for (let i = 0; i < WAVES; i++) {
      const b = waves[i],
        { ring, ink } = this.marks[i];
      ring.visible = !!b;
      const t = b ? Math.max(0, b.t - behindS) : -1;
      for (let j = 0; j < HOOPS; j++) this.moveHoop(this.hoops[i][j], b, t, j);
      if (!b) continue;
      ring.position.set(b.x1, b.y1 - BASS_WAVE.TO_Y_M + OFF_GROUND_M, b.z1);
      ring.scale.setScalar(BASS_WAVE.RADIUS_M);
      const coming = Math.min(1, t / BASS_WAVE.FLIGHT_S);
      ring.material.opacity = MARK_OPACITY * coming;
      ink.opacity = MARK_INK_OPACITY * coming;
    }
    const dark = this.deps.dark(),
      glow = this.deps.glow();
    for (const b of this.bursts) {
      if (warming) continue; // drawn once under the ground this frame, unseen
      b.ageS += dt;
      const lifeS = calm ? CALM_BURST_S : BURST_STEPS * STEP_S,
        u = b.ageS / lifeS;
      b.ring.root.visible = u < 1;
      // the pool: the landing's first step only, and only where it shows, in the dark
      b.pool.visible = glow && b.ageS < STEP_S && dark > 0;
      if (b.pool.visible) {
        b.pool.scale.setScalar(POOL_M);
        (b.pool.material as THREE.MeshBasicMaterial).opacity = glowOpacity(dark, POOL_OPACITY[0], POOL_OPACITY[1]);
      }
      if (u >= 1) continue;
      // on twos: the radius jumps each step; with less motion asked for, it shows at its full size and fades
      const toM = BASS_WAVE.RADIUS_M * BURST_PAST;
      b.ring.root.scale.setScalar(calm ? toM : BURST_FROM_M + (toM - BURST_FROM_M) * steppedShare(b.ageS, BURST_STEPS));
      b.ring.opacity = BURST_OPACITY * (calm ? holdThenFade(u) : 1);
    }
  }

  /**
   * Takes its rings and pools out of the scene and frees their geometries, materials and the pools' texture. Not the
   * pools' geometry, which every glow pool shares (drift-look.ts), the drift's sparks' and fire's too.
   */
  dispose() {
    disposeTrees([...[...this.hoops.flat(), ...this.marks].map(r => r.ring), ...this.bursts.map(b => b.ring.root)]);
    for (const { pool } of this.bursts) {
      pool.removeFromParent();
      (pool.material as THREE.Material).dispose();
    }
    this.glow.dispose();
  }

  // the `j`th hoop of wave `b`'s train, drawn `waveS` (s) into its flight, HOOP_TRAIL_S behind the one ahead, facing along
  // its path and growing as it goes; hidden before it leaves and once it lands
  private moveHoop({ ring, ink }: ReturnType<typeof greenRing>, b: BassWave | undefined, waveS: number, j: number) {
    const t = b ? waveS - j * HOOP_TRAIL_S : -1;
    ring.visible = !!b && t >= 0 && t < BASS_WAVE.FLIGHT_S;
    if (!b || !ring.visible) return;
    const u = t / BASS_WAVE.FLIGHT_S;
    waveAt(b, t, _at);
    waveAt(b, t + 0.02, _ahead);
    ring.position.set(_at.x, _at.y, _at.z);
    _dir.set(_ahead.x - _at.x, _ahead.y - _at.y, _ahead.z - _at.z);
    if (_dir.lengthSq() > 1e-10) ring.quaternion.setFromUnitVectors(FACING, _dir.normalize());
    // on twos: the radius jumps a step at a time over the flight; with less motion asked for, it keeps one size
    const grown = this.deps.calmMotion.matches
      ? 1
      : Math.min(HOOP_STEPS - 1, Math.floor(u * HOOP_STEPS)) / (HOOP_STEPS - 1);
    ring.scale.setScalar(HOOP_FROM_M + (HOOP_TO_M - HOOP_FROM_M) * grown);
    ring.material.opacity = ink.opacity =
      HOOP_OPACITY * Math.min(1, t / HOOP_IN_S) * (1 - ((1 - HOOP_LAST) * j) / (HOOPS - 1));
  }
}
