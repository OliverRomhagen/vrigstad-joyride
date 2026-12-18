// The street lamps lit in the dark (#144 §9.4): the luminaire glass glows sodium orange, a soft pool of light lies on the
// ground under each lamp, and a halo hangs just under each lit head. Pools and halos are one draw call each for every lamp,
// placed once; only their colours change, as street-lamps.ts switches each lamp on, warms it up or lets it fail. Until the
// dark can light a lamp, update() returns after one comparison, and it uploads colours only on a frame one changed.
// Nothing here lights the cars or the houses: no lights in the scene, no shader cost.
import * as THREE from 'three';
import { LAMP_ON_DARK, type Lamp, LampFault, type LampLight, landLamp, newLamp, stepLamp } from '#game/street-lamps';
import { col } from '#world/three-legacy';
import { glowDot } from './car-glow';

// high-pressure sodium, about 2000 K (#144 §9.1); a lamp just struck glows a dim deep red
const LAMP_COLOUR = col(0xffb35c),
  POOL_COLOUR = col(0xffa040),
  STRUCK_COLOUR = col(0xc2453a);
/** how strongly a full pool adds to the ground under it: low, so the asphalt stays asphalt */
const POOL_STRENGTH = 0.32;
/** a halo's size (m), shrinking with distance */
const HALO_M = 1.4;
/** how far under the glass a halo's middle hangs (m): centred on the thin head, half of it would glow above it, against the sky, as if the lamp lit upwards */
const HALO_DROP_M = 0.45;
/** pools lie this far over the ground (m), and are drawn in front of the roads and pavements by the polygon offset */
const POOL_LIFT_M = 0.04;
/** the highest step a pool climbs (m): ground rising more than this beside a pool is a wall, a deck or a bank, and the
 * pool lies on its own ground beside it, under the edge, rather than hanging in the air over the road. Not higher: once
 * the slope is taken out, a hollow 10 % each side reads as a 0.3 m step to the samples, and lifts the pool as much */
const POOL_STEP_MAX_M = 0.3;
/** a step puts half its height halfway along an edge across it, off the line between the edge's ends (m): an edge is
 * raised over a step the pool climbs, and a quad across a higher one is left dark */
const POOL_EDGE_STEP_MAX_M = POOL_STEP_MAX_M / 2;
/**
 * each pool is a grid of POOL_GRID × POOL_GRID points draped over the ground, so it follows a slope and climbs a kerb. Each
 * point lies on the ground under it, lifted by the most the ground within one grid step (sampled every half step) rises
 * above the slope there: a flat pool, or a coarse one that cut a kerb's step, would sink under a pavement higher than the
 * ground under its middle and end in a straight line there. Each side's slope skips a kerb's step next to the point
 * (see sideSlope), so the pavement beside a road isn't lifted by the road, and a plain slope lifts nothing: a pool floating there would light the feet and wheels on it. Then
 * each edge between two points is raised over the sample halfway along it, for a crown or a ridge between them. Over a
 * kerb a pool hangs at most a kerb's height above the road beside it, where nobody can tell
 */
const POOL_GRID = 7;

/**
 * The most upload ranges a frame gives each colour buffer: one per run of neighbouring lamps that changed, so two cycling
 * lamps far apart in the list don't upload every lamp between them. Past this, the last run stretches over the lamps
 * between, which keeps it to a few small objects a frame at dusk, when most lamps change.
 */
const MAX_UPLOAD_RUNS = 4;

/** A lamp's light source, as lampEmitters (src/world/furniture/placement.ts) gives it: y is over the ground at the pole's foot (m). */
export interface StreetLampEmitter {
  /** the placement's id, for knockDown */
  id: string;
  x: number;
  y: number;
  z: number;
  /** where the pole stands, whose ground y is measured from */
  footX: number;
  footZ: number;
  coneDeg: number;
  rangeM: number;
}

export interface StreetLightsDeps {
  scene: THREE.Scene;
  /** for the soft dot of the pools and halos, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  emitters: readonly StreetLampEmitter[];
  groundAt(x: number, z: number): number;
  /** the glass of every lamp (StreetFurniture.materials.luminaire), owned by the furniture: lit here, never freed */
  luminaire: THREE.MeshLambertMaterial;
}

/**
 * Fades an additive glow to black with distance, where the fog fades what is behind it to the fog's colour: mixed toward
 * that colour instead, an unlit (black) pool or halo would add the fog's pale colour to the ground and the sky. The lit
 * windows' panes and cones (lit-windows.ts, window-spill.ts) fade the same way.
 */
export function fogToBlack<M extends THREE.Material>(material: M) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      THREE.ShaderChunk.fog_fragment.replace('fogColor', 'vec3( 0.0 )'),
    );
  };
  return material;
}

export class StreetLights {
  /** how many lamps were lit in the last update, of how many; and how many are cycling or dead: the test hook's */
  lit = 0;
  readonly total: number;
  readonly cycling: number;
  readonly dead: number;
  private readonly lamps: Lamp[];
  private readonly light: LampLight = { on: 0, warm: 0 };
  /** each lamp's brightness and warmth as last drawn, so a frame uploads only the lamps that changed */
  private readonly drawnOnByLamp: Float32Array;
  private readonly drawnWarmByLamp: Float32Array;
  /** 1 for a lamp a car knocked over: it stays dark until it's back on its foot */
  private readonly downByLamp: Uint8Array;
  private readonly lampById: Map<string, number>;
  private readonly pools: THREE.Mesh;
  private readonly poolColour: THREE.BufferAttribute;
  /** per pool point, 0 where it touches a quad left dark beside a step and 1 elsewhere: poolGeometry's `edgeFadeByPoint` */
  private readonly poolEdgeFadeByPoint: Float32Array;
  private readonly halos: THREE.Points;
  private readonly haloColour: THREE.BufferAttribute;
  private readonly texture: THREE.CanvasTexture;
  private readonly luminaire: THREE.MeshLambertMaterial;
  /** some lamp still wants to be on, or is warming up: update() has work to do even with too little dark to light one */
  private awake = false;
  private readonly _c = new THREE.Color();
  /** the first and last lamp of each run whose colours changed this frame: reused, so update() allocates no arrays */
  private readonly runStart = new Int32Array(MAX_UPLOAD_RUNS);
  private readonly runEnd = new Int32Array(MAX_UPLOAD_RUNS);

  constructor({ scene, doc, emitters, groundAt, luminaire }: StreetLightsDeps) {
    this.luminaire = luminaire;
    luminaire.emissive.copy(LAMP_COLOUR);
    luminaire.emissiveIntensity = 0;
    this.lamps = emitters.map(e => newLamp(e.x, e.z));
    this.total = this.lamps.length;
    this.cycling = this.lamps.filter(l => l.fault === LampFault.CYCLING).length;
    this.dead = this.lamps.filter(l => l.fault === LampFault.DEAD).length;
    this.drawnOnByLamp = new Float32Array(this.total);
    this.drawnWarmByLamp = new Float32Array(this.total);
    this.downByLamp = new Uint8Array(this.total);
    this.lampById = new Map(emitters.map((e, i) => [e.id, i]));
    this.texture = glowDot(doc);

    const { geometry: pool, edgeFadeByPoint } = poolGeometry(emitters, groundAt);
    this.poolColour = pool.getAttribute('color') as THREE.BufferAttribute;
    this.poolEdgeFadeByPoint = edgeFadeByPoint;
    this.pools = new THREE.Mesh(
      pool,
      fogToBlack(
        new THREE.MeshBasicMaterial({
          map: this.texture,
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        }),
      ),
    );
    this.pools.name = 'street-lights:pools';
    this.pools.visible = false;
    this.pools.renderOrder = 1; // after the opaque ground it lies on

    const n = Math.max(1, emitters.length); // a buffer of size 0 is awkward to draw; one unused slot is free
    const haloPosition = new Float32Array(n * 3);
    emitters.forEach((e, i) => {
      haloPosition.set([e.x, groundAt(e.footX, e.footZ) + e.y - HALO_DROP_M, e.z], i * 3);
    });
    this.haloColour = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const halo = new THREE.BufferGeometry();
    halo.setAttribute('position', new THREE.BufferAttribute(haloPosition, 3));
    halo.setAttribute('color', this.haloColour);
    halo.setDrawRange(0, emitters.length);
    halo.computeBoundingSphere();
    this.halos = new THREE.Points(
      halo,
      fogToBlack(
        new THREE.PointsMaterial({
          size: HALO_M,
          map: this.texture,
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      ),
    );
    this.halos.name = 'street-lights:halos';
    this.halos.visible = false;
    this.halos.renderOrder = 10; // over the houses' fronts behind them; the depth test still hides them behind a house
    scene.add(this.pools, this.halos);
  }

  /** Once a frame: each lamp at darkness `dark` (lightLevel's, 0 day … 1 full dark) and clock `timeS` (s). */
  update(dark: number, timeS: number) {
    // below LAMP_ON_DARK no lamp switches on, and with none awake every one is already drawn dark
    if (dark < LAMP_ON_DARK && !this.awake) return;
    let on = 0,
      awake = false,
      sum = 0,
      runs = 0; // how many of runStart and runEnd this frame uses
    for (let i = 0; i < this.lamps.length; i++) {
      const lamp = this.lamps[i],
        o = stepLamp(lamp, dark, timeS, this.light);
      awake ||= lamp.wanted;
      if (this.downByLamp[i]) o.on = 0; // still stepped, so it's where it should be when it stands again
      if (o.on > 0) on++;
      sum += o.on;
      if (o.on === this.drawnOnByLamp[i] && o.warm === this.drawnWarmByLamp[i]) continue;
      this.drawnOnByLamp[i] = o.on;
      this.drawnWarmByLamp[i] = o.warm;
      if (runs && i === this.runEnd[runs - 1] + 1) this.runEnd[runs - 1] = i;
      else if (runs < MAX_UPLOAD_RUNS) {
        this.runStart[runs] = this.runEnd[runs] = i;
        runs++;
      } else this.runEnd[runs - 1] = i;
      const first = i * POOL_GRID * POOL_GRID;
      const c = this._c.copy(STRUCK_COLOUR).lerp(LAMP_COLOUR, o.warm).multiplyScalar(o.on);
      this.haloColour.setXYZ(i, c.r, c.g, c.b);
      c.copy(STRUCK_COLOUR)
        .lerp(POOL_COLOUR, o.warm)
        .multiplyScalar(o.on * POOL_STRENGTH);
      const pool = this.poolColour.array as Float32Array;
      for (let v = first; v < first + POOL_GRID * POOL_GRID; v++) {
        const fade = this.poolEdgeFadeByPoint[v];
        pool[v * 3] = c.r * fade;
        pool[v * 3 + 1] = c.g * fade;
        pool[v * 3 + 2] = c.b * fade;
      }
    }
    this.lit = on;
    this.awake = awake;
    // one material for every lamp's glass: it glows with the share lit; the halos and pools show each lamp's own state
    this.luminaire.emissiveIntensity = this.lamps.length ? sum / this.lamps.length : 0;
    if (runs) {
      // upload only the lamps that changed: a cycling lamp warms up all night, and the whole pool buffer is ~270 kB
      const perPool = POOL_GRID * POOL_GRID * 3;
      for (let r = 0; r < runs; r++) {
        const first = this.runStart[r],
          count = this.runEnd[r] - first + 1;
        this.poolColour.addUpdateRange(first * perPool, count * perPool);
        this.haloColour.addUpdateRange(first * 3, count * 3);
      }
      this.poolColour.needsUpdate = this.haloColour.needsUpdate = true;
    }
    this.pools.visible = this.halos.visible = on > 0;
  }

  /** Lands every lamp where it would be long after the dark reached `dark` (landLamp); the next update draws them. */
  land(dark: number, timeS: number) {
    for (const lamp of this.lamps) landLamp(lamp, dark, timeS);
    this.awake = true; // so the next update draws them, lit or dark
  }

  /**
   * A lamp knocked off its foot goes dark, pool and halo too, and lights again once it's back on it. The
   * ids are lampEmitters'; another prop's id is ignored.
   */
  knockDown(id: string, down: boolean) {
    const i = this.lampById.get(id);
    if (i === undefined) return;
    this.downByLamp[i] = down ? 1 : 0;
    if (down) this.awake = true; // so the next update draws it dark, even with too little dark to light one
  }

  /**
   * Puts the materials `port` makes from the pools' and halos' own in their place and frees the old ones: for
   * the WebGPU renderer, which ignores fogToBlack (render/street-lights-node.ts). A port that throws changes nothing.
   */
  portMaterials(
    port: (pools: THREE.MeshBasicMaterial, halos: THREE.PointsMaterial) => readonly [THREE.Material, THREE.Material],
  ) {
    const oldPools = this.pools.material as THREE.MeshBasicMaterial,
      oldHalos = this.halos.material as THREE.PointsMaterial;
    const [pools, halos] = port(oldPools, oldHalos);
    this.pools.material = pools;
    this.halos.material = halos;
    oldPools.dispose();
    oldHalos.dispose();
  }

  /** Frees the pools, halos and their texture, and puts the glass back unlit; the glass's material stays the furniture's. */
  dispose() {
    this.pools.removeFromParent();
    this.halos.removeFromParent();
    this.pools.geometry.dispose();
    (this.pools.material as THREE.Material).dispose();
    this.halos.geometry.dispose();
    (this.halos.material as THREE.Material).dispose();
    this.texture.dispose();
    this.luminaire.emissiveIntensity = 0;
  }
}

/** a side's slope per half step: the near half step's, or the one beyond it when that agrees clearly better with `other`, a third slope to judge by */
function sideSlope(near: number | null, beyond: number | null, other: number | null) {
  if (near === null || beyond === null || other === null) return near;
  // clearly better only: a strip one half step wide moves both by as much, and a tie must keep the near one
  return Math.abs(beyond - other) < Math.abs(near - other) / 2 ? beyond : near;
}

/** whether the ground halfway between samples (a1, b1) and (a2, b2), two half steps apart, lies off the line between them by more than an edge climbs: a wall or a deck between. A crest, ground halfway that sits above both ends by no more than a step over their average, which is what the edge is raised over, is no wall: the points were lifted over it, and the edge was raised over what is left */
function acrossWall(at: (a: number, b: number) => number, a1: number, b1: number, a2: number, b2: number) {
  const e1 = at(a1, b1),
    e2 = at(a2, b2),
    mid = at((a1 + a2) / 2, (b1 + b2) / 2);
  if (mid > Math.max(e1, e2) + 1e-4 && mid - (e1 + e2) / 2 <= POOL_STEP_MAX_M) return false;
  // the samples are Float32: a 0.15 m crest is stored as 0.150000006
  return Math.abs(mid - (e1 + e2) / 2) > POOL_EDGE_STEP_MAX_M + 1e-4;
}

/**
 * Every lamp's pool as one mesh: a POOL_GRID × POOL_GRID grid each, draped over the ground (see POOL_GRID), unlit; and, per
 * pool point, how much of the lamp's light it keeps: 0 at a corner of a quad left dark beside a step, 1 elsewhere.
 */
function poolGeometry(emitters: readonly StreetLampEmitter[], groundAt: (x: number, z: number) => number) {
  const g = POOL_GRID,
    fine = 2 * (g - 1) + 1, // samples a side, every half step
    perPool = g * g,
    n = Math.max(1, emitters.length);
  const position = new Float32Array(n * perPool * 3),
    uv = new Float32Array(n * perPool * 2),
    // a point touching a quad left dark is black, so the light fades out towards the step instead of stopping at it
    edgeFadeByPoint = new Float32Array(n * perPool).fill(1),
    index: number[] = [],
    sample = new Float32Array(fine * fine),
    height = new Float32Array(perPool); // one pool's ground under each point, before POOL_LIFT_M
  emitters.forEach((e, i) => {
    // the cone's footprint on the ground, no wider than the lamp reaches
    const across = Math.min(2 * Math.tan((e.coneDeg * Math.PI) / 360) * e.y, e.rangeM),
      half = across / 2,
      step = across / (fine - 1);
    for (let a = 0; a < fine; a++)
      for (let b = 0; b < fine; b++) sample[a * fine + b] = groundAt(e.x - half + b * step, e.z - half + a * step);
    const first = i * perPool,
      at = (sa: number, sb: number) => sample[sa * fine + sb];
    for (let a = 0; a < g; a++)
      for (let b = 0; b < g; b++) {
        const ca = 2 * a,
          cb = 2 * b,
          g0 = at(ca, cb);
        // the slope on each side of the point, per half step: a sample is measured against the slope of its own side, so
        // a hollow or a road's camber lifts nothing, and a kerb's step still lifts what sits above that side's slope
        const nbx = cb > 0 ? g0 - at(ca, cb - 1) : null,
          nax = cb < fine - 1 ? at(ca, cb + 1) - g0 : null,
          nbz = ca > 0 ? g0 - at(ca - 1, cb) : null,
          naz = ca < fine - 1 ? at(ca + 1, cb) - g0 : null;
        // a kerb's step in the near half step isn't that side's slope: on the high side it would be extrapolated, and the
        // road beyond would lift the point by the kerb's height. The half step beyond tells: whichever of the two agrees
        // better with the other side's slope is this side's. A kerb further out still lifts the point. On the rim there
        // is no other side: the half step after the one beyond, on the same side, is the referee
        const bx = sideSlope(
            nbx,
            cb > 1 ? at(ca, cb - 1) - at(ca, cb - 2) : null,
            nax ?? (cb > 2 ? at(ca, cb - 2) - at(ca, cb - 3) : null),
          ),
          ax = sideSlope(
            nax,
            cb < fine - 2 ? at(ca, cb + 2) - at(ca, cb + 1) : null,
            nbx ?? (cb < fine - 3 ? at(ca, cb + 3) - at(ca, cb + 2) : null),
          ),
          bz = sideSlope(
            nbz,
            ca > 1 ? at(ca - 1, cb) - at(ca - 2, cb) : null,
            naz ?? (ca > 2 ? at(ca - 2, cb) - at(ca - 3, cb) : null),
          ),
          az = sideSlope(
            naz,
            ca < fine - 2 ? at(ca + 2, cb) - at(ca + 1, cb) : null,
            nbz ?? (ca < fine - 3 ? at(ca + 3, cb) - at(ca + 2, cb) : null),
          );
        // lifted by the most any sample within one grid step (two half steps) rises above that slope
        let lift = 0;
        for (let da = -2; da <= 2; da++)
          for (let db = -2; db <= 2; db++) {
            const sa = ca + da,
              sb = cb + db;
            if (sa < 0 || sa >= fine || sb < 0 || sb >= fine) continue;
            const rise =
              at(sa, sb) -
              (g0 +
                (db < 0 ? (bx ?? ax ?? 0) : (ax ?? bx ?? 0)) * db +
                (da < 0 ? (bz ?? az ?? 0) : (az ?? bz ?? 0)) * da);
            if (rise <= POOL_STEP_MAX_M) lift = Math.max(lift, rise);
          }
        height[a * g + b] = g0 + lift;
      }
    // each edge, the triangles' diagonals too, passes over a sample halfway along it: where it would cut under that
    // sample (a crown, a ridge, a kerb at the pool's rim), both its ends go up. Raising a point only raises the other
    // edges through it, so an edge already passed stays passed, and one pass will do
    const over = (p: number, q: number, s: number) => {
      const short = s - (height[p] + height[q]) / 2;
      // a crest (the sample above both ends) is raised over up to a step, as acrossWall keeps its quad up to that
      const limit = s > Math.max(height[p], height[q]) + 1e-4 ? POOL_STEP_MAX_M : POOL_EDGE_STEP_MAX_M;
      if (short > 0 && short <= limit) {
        height[p] += short;
        height[q] += short;
      }
    };
    for (let a = 0; a < g; a++)
      for (let b = 0; b < g; b++) {
        const p = a * g + b;
        if (b < g - 1) over(p, p + 1, at(2 * a, 2 * b + 1));
        if (a < g - 1) over(p, p + g, at(2 * a + 1, 2 * b));
        if (a < g - 1 && b < g - 1) over(p + 1, p + g, at(2 * a + 1, 2 * b + 1)); // the diagonal the index below draws
      }
    for (let a = 0; a < g; a++)
      for (let b = 0; b < g; b++) {
        const v = first + a * g + b;
        position.set(
          [e.x - half + (b * across) / (g - 1), height[a * g + b] + POOL_LIFT_M, e.z - half + (a * across) / (g - 1)],
          v * 3,
        );
        uv.set([b / (g - 1), 1 - a / (g - 1)], v * 2);
      }
    for (let a = 0; a < g - 1; a++)
      for (let b = 0; b < g - 1; b++) {
        const v = first + a * g + b;
        // a quad across a wall or a deck would ramp over the road: leave it dark. A wall shows as ground halfway along an
        // edge far off the line between its ends; a slope, however steep, lies on that line
        if (
          acrossWall(at, 2 * a, 2 * b, 2 * a, 2 * b + 2) ||
          acrossWall(at, 2 * a, 2 * b, 2 * a + 2, 2 * b) ||
          acrossWall(at, 2 * a, 2 * b + 2, 2 * a + 2, 2 * b + 2) ||
          acrossWall(at, 2 * a + 2, 2 * b, 2 * a + 2, 2 * b + 2) ||
          acrossWall(at, 2 * a, 2 * b + 2, 2 * a + 2, 2 * b) // the diagonal the index draws
        ) {
          // its corners go black, so the quads beside it fade out to it instead of ending in a straight edge
          edgeFadeByPoint[v] = edgeFadeByPoint[v + 1] = edgeFadeByPoint[v + g] = edgeFadeByPoint[v + g + 1] = 0;
          continue;
        }
        index.push(v, v + g, v + 1, v + 1, v + g, v + g + 1); // counter-clockwise seen from above
      }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array(n * perPool * 3), 3).setUsage(THREE.DynamicDrawUsage),
  );
  geometry.setIndex(index);
  geometry.setDrawRange(0, index.length);
  geometry.computeBoundingSphere();
  // edgeFadeByPoint stays out of the geometry: only the CPU reads it, and an attribute would be uploaded as a buffer no shader uses
  return { geometry, edgeFadeByPoint };
}
