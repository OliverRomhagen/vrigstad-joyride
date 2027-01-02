// The shapes the cel-shaded effects share (docs/plans/cel-fx.md), beside the drift's look (drift-look.ts): a flat ring
// drawn in bands with its ink outside, whose radius jumps a step at a time, and a blade, a thin hot shard that lives a
// step or two. The muzzle flash, the paint impact, the bass wave and Conny's slam are drawn with them, on twos as the
// drift's sparks are (STEP_S).
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { FIRE_HEX, neverCulled, SPARK_HEX, STEP_S, WARM_AT } from './drift-look';
import { INK_COLOR } from './ink-flag';

/**
 * Hot things' colours (sRGB), the drift's own: the sparks' white, the boost fire's orange, and the dark red rim its fire
 * has (drift-flame.ts), which a blade gets unless it is inked.
 */
export const HOT = { WHITE: SPARK_HEX[0], ORANGE: FIRE_HEX.mid, RIM: FIRE_HEX.rim } as const;
/** A ring's ink, outside its last band, as a share of its radius. */
const RING_INK = 0.07;
const INK = col(INK_COLOR);

/**
 * How far along its way (0 to 1) a thing that jumps a step at a time has come `ageS` (s) into a life of `steps` steps:
 * 0 for its first step, 1 for its last, and nothing between steps.
 */
export const steppedShare = (ageS: number, steps: number) =>
  steps < 2 ? 1 : Math.min(steps - 1, Math.floor(Math.max(0, ageS) / STEP_S)) / (steps - 1);

/** A ring's band: from and to as shares of its radius, in a colour (sRGB). */
export interface RingBand {
  readonly from: number;
  readonly to: number;
  readonly colour: string;
}

/** How a ring is drawn. */
export interface RingLook {
  /** its bands, inner to outer; the ink goes outside the last */
  readonly bands: readonly RingBand[];
  /** lobes round its edge, for a wobbly one, and how deep they are as a share of its radius */
  readonly lobes?: number;
  readonly lobeK?: number;
  readonly segments?: number;
  /** flat on the ground (true), or standing to face +z, turned by its root to face where it should */
  readonly lying: boolean;
  /** drawn over what stands in front of it: a wave on the ground that a slope or a road's ribbon would cut */
  readonly always?: boolean;
  /** its ink no wider than this (m) when the ring is `widestM` in radius, the widest it is drawn: a wide ring's 7 % is a slab */
  readonly inkMaxM?: number;
  readonly widestM?: number;
}

// one band of a ring, a share `from` to `to` of a radius of 1, each edge pushed out and in by its lobes
function bandGeometry(from: number, to: number, look: RingLook) {
  const segments = look.segments ?? 48,
    lobes = look.lobes ?? 0,
    lobeK = look.lobeK ?? 0,
    pos: number[] = [],
    index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2,
      m = 1 + lobeK * Math.sin(lobes * a),
      c = Math.cos(a) * m,
      s = Math.sin(a) * m;
    pos.push(c * from, s * from, 0, c * to, s * to, 0);
    if (i < segments) {
      const k = i * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  return look.lying ? geo.rotateX(-Math.PI / 2) : geo;
}

/** A flat ring in bands with its ink outside, unseen until shown: place, turn and size it by its root. */
export class CelRing {
  readonly root = new THREE.Group();
  private readonly mats: THREE.MeshBasicMaterial[] = [];

  constructor(scene: THREE.Object3D, look: RingLook) {
    const last = look.bands[look.bands.length - 1],
      ink = look.inkMaxM && look.widestM ? Math.min(RING_INK, look.inkMaxM / look.widestM) : RING_INK;
    // the ink only outside the last band, not under the bands: a see-through ring's inside would show it through them
    const parts: [number, number, THREE.Color][] = [
      [last.to, last.to * (1 + ink), INK],
      ...look.bands.map((b): [number, number, THREE.Color] => [b.from, b.to, col(b.colour)]),
    ];
    parts.forEach(([from, to, colour], i) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colour.clone(),
        transparent: true,
        depthWrite: false,
        depthTest: !look.always,
        side: THREE.DoubleSide,
        forceSinglePass: true, // a flat ring hides nothing of itself: one pass, not a back and a front
        toneMapped: false,
        fog: false,
      });
      const mesh = neverCulled(new THREE.Mesh(bandGeometry(from, to, look), mat));
      mesh.renderOrder = 1 + i * 0.01; // the ink first, each band over the one inside it
      this.mats.push(mat);
      this.root.add(mesh);
    });
    this.root.visible = false;
    scene.add(this.root);
  }

  /** How solid the whole ring is (0 to 1). */
  set opacity(v: number) {
    for (const m of this.mats) m.opacity = v;
  }

  /** Draws it once under the ground, clear, so its shaders are built now (drift-look.ts WARM_AT). */
  warm() {
    this.root.position.copy(WARM_AT);
    this.opacity = 0;
    this.root.visible = true;
  }
}

const _p = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _s = new THREE.Vector3(),
  _m = new THREE.Matrix4(),
  _at = new THREE.Vector3(),
  _r = new THREE.Vector3(),
  _turn = new THREE.Quaternion(),
  _e = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * Turns +z onto the unit vector (x, y, z) by a yaw and then a pitch, with no roll. setFromUnitVectors picks its roll
 * anew for a direction near -z, which is a barrel pointing north, so a flash riding it would spin round it from one
 * frame to the next; this has its one unsteady point straight up or down, where no aim reaches.
 */
function pointAlong(q: THREE.Quaternion, x: number, y: number, z: number) {
  return q.setFromEuler(_e.set(Math.asin(Math.max(-1, Math.min(1, -y))), Math.atan2(x, z), 0));
}

interface Blade {
  on: boolean;
  step: number; // the step it was made on
  steps: number; // how many it lives
  p: THREE.Vector3;
  q: THREE.Quaternion;
  v: THREE.Vector3; // how fast it flies (m/s): a spark moves every frame while its shape keeps to the steps
  ride: Readonly<{ x: number; y: number; z: number }> | null; // a point it moves with every frame (p is then from it), or null
  // a direction it turns with every frame (a barrel's, a unit vector), or null: p from the ride and q are then as seen
  // along it, so the blade keeps its place and its angle on the gun as the gun swings
  turn: Readonly<{ x: number; y: number; z: number }> | null;
  by: object | null; // who made it, for end(), or null
  bornS: number;
  len: number;
  thick: number;
  colours: readonly THREE.Color[]; // one for each step it lives, the last kept if there are fewer
}

const SPARK_GRAVITY_MS2 = 9.8;
const BLADE_WIDEST = 0.25; // where along a blade it is thickest, as a share of its length

/** Thin hot shards, each along a direction for a step or two, rimmed in dark red or in ink. */
export class CelBlades {
  private readonly blades: Blade[];
  private readonly mesh: THREE.InstancedMesh;
  private readonly rims: THREE.InstancedMesh;
  private next = 0;

  /**
   * `sides` round each blade: four read as a shard from afar, but close to the eyes its flat faces show as squares.
   * `rim` is the colour round each: the fire's dark red, or the ink (INK_COLOR).
   */
  constructor(scene: THREE.Object3D, max: number, sides = 4, rim = col(HOT.RIM)) {
    // a spindle along +z, from a point at the root (z 0) to a point at the tip (z 1), thickest a quarter of the way: no
    // flat face anywhere, where a cone's base showed as a polygon in the middle of a flash, at its blades' roots
    const geo = new THREE.LatheGeometry(
      [new THREE.Vector2(0, 0), new THREE.Vector2(1, BLADE_WIDEST), new THREE.Vector2(0, 1)],
      sides,
    ).rotateX(Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), max);
    this.rims = new THREE.InstancedMesh(
      geo,
      new THREE.MeshBasicMaterial({ color: rim, side: THREE.BackSide, toneMapped: false, fog: false }),
      max,
    );
    this.mesh.setColorAt(0, col(HOT.WHITE)); // made now: made later, it changes the shader the renderer built
    for (const m of [this.rims, this.mesh]) {
      m.count = 0;
      m.frustumCulled = false;
      scene.add(m);
    }
    this.blades = Array.from({ length: max }, () => ({
      on: false,
      step: 0,
      steps: 1,
      p: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      v: new THREE.Vector3(),
      ride: null,
      turn: null,
      by: null,
      bornS: 0,
      len: 0,
      thick: 0,
      colours: [],
    }));
  }

  /**
   * A blade from (x, y, z) along (dx, dy, dz), a unit vector, `lenM` long and `thickM` thick, for `steps` steps from
   * `timeS`; with `speedMs`, a spark flying that fast along its direction and falling. With `ride`, a point moved every
   * frame (a barrel), it keeps its place from that point, so it goes where the gun goes; with `turn` too, the way that
   * barrel points, it turns as the gun turns. `by`, who made it, lets end() take it away early.
   */
  add(
    timeS: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    lenM: number,
    thickM: number,
    steps: number,
    colours: readonly THREE.Color[],
    speedMs = 0,
    ride: Readonly<{ x: number; y: number; z: number }> | null = null,
    turn: Readonly<{ x: number; y: number; z: number }> | null = null,
    by: object | null = null,
  ) {
    const b = this.blades[this.next];
    this.next = (this.next + 1) % this.blades.length;
    b.on = true;
    b.step = Math.floor(timeS / STEP_S);
    b.steps = steps;
    b.p.set(x, y, z);
    if (ride) b.p.sub(_r.set(ride.x, ride.y, ride.z));
    b.ride = ride;
    pointAlong(b.q, dx, dy, dz);
    b.v.set(dx, dy, dz).multiplyScalar(speedMs);
    b.turn = ride ? turn : null;
    b.by = by;
    if (b.turn) {
      // as seen along the barrel now, so update can turn it with the barrel
      pointAlong(_turn, b.turn.x, b.turn.y, b.turn.z).invert();
      b.p.applyQuaternion(_turn);
      b.q.premultiply(_turn);
    }
    b.bornS = timeS;
    b.len = lenM;
    b.thick = thickM;
    b.colours = colours;
  }

  /** Takes away the blades `by` made that are still showing, as a gun's next flash takes the place of its last. */
  end(by: object) {
    for (const b of this.blades) if (b.on && b.by === by) b.on = false;
  }

  /** Draws the blades still in their steps at `timeS`, the effects' own clock (s); with `still`, sparks don't fly. */
  update(timeS: number, still = false) {
    const step = Math.floor(timeS / STEP_S);
    let k = 0;
    for (const b of this.blades) {
      if (!b.on) continue;
      const age = step - b.step;
      if (age >= b.steps) {
        b.on = false;
        continue;
      }
      const rim = b.thick * 0.45, // the rim's margin round the blade
        t = still ? 0 : timeS - b.bornS;
      let q = b.q;
      _at.copy(b.p);
      if (b.turn) {
        pointAlong(_turn, b.turn.x, b.turn.y, b.turn.z);
        _at.applyQuaternion(_turn);
        q = _turn.multiply(b.q);
      }
      _at.addScaledVector(b.v, t);
      if (b.ride) _at.add(_r.set(b.ride.x, b.ride.y, b.ride.z));
      _at.y -= 0.5 * SPARK_GRAVITY_MS2 * t * t * (b.v.lengthSq() > 0 ? 1 : 0);
      this.mesh.setMatrixAt(k, _m.compose(_at, q, _s.set(b.thick, b.thick, b.len)));
      _p.set(0, 0, -rim).applyQuaternion(q).add(_at); // a little behind the root, so the rim closes its base
      this.rims.setMatrixAt(k, _m.compose(_p, _q.copy(q), _s.set(b.thick + rim, b.thick + rim, b.len + rim * 2.5)));
      this.mesh.setColorAt(k, b.colours[Math.min(age, b.colours.length - 1)]);
      k++;
    }
    if (k || this.mesh.count) {
      this.mesh.instanceMatrix.needsUpdate = this.rims.instanceMatrix.needsUpdate = true;
      this.mesh.instanceColor!.needsUpdate = true;
    }
    this.mesh.count = this.rims.count = k;
  }

  /** Draws one blade under the ground, so the shaders are built now (drift-look.ts WARM_AT). Only for one frame. */
  warm() {
    _m.makeTranslation(WARM_AT);
    for (const m of [this.mesh, this.rims]) {
      m.setMatrixAt(0, _m);
      m.count = 1;
      m.instanceMatrix.needsUpdate = true;
    }
  }
}
