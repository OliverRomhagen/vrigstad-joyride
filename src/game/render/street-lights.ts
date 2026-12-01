// The street lamps lit in the dark (#144 §9.4): the luminaire glass glows sodium orange, a soft pool of light lies on the
// ground under each lamp, and a halo hangs just under each lit head. Pools and halos are one draw call each for every lamp,
// placed once; only their colours change, as street-lamps.ts switches each lamp on, warms it up or lets it fail. By day
// update() returns after one comparison. Nothing here lights the cars or the houses: no lights in the scene, no shader cost.
import * as THREE from 'three';
import { col } from '../../world/three-legacy';
import { type Lamp, LampFault, type LampLight, newLamp, stepLamp } from '../street-lamps';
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

/** A lamp's light source, as lampEmitters (src/world/furniture/placement.ts) gives it: y is over the ground (m). */
export interface StreetLampEmitter {
  x: number;
  y: number;
  z: number;
  coneDeg: number;
  rangeM: number;
}

export interface StreetLightsDeps {
  scene: THREE.Scene;
  /** for the soft dot of the pools and halos, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  emitters: readonly StreetLampEmitter[];
  groundAt(x: number, z: number): number;
  /** the ground's up vector under (x, z), to tilt each pool onto a slope */
  normalAt(x: number, z: number): THREE.Vector3;
  /** the glass of every lamp (StreetFurniture.materials.luminaire), owned by the furniture: lit here, never freed */
  luminaire: THREE.MeshLambertMaterial;
}

export class StreetLights {
  /** lamps lit in the last update, of how many; and how many are cycling or dead: the test hook's */
  on = 0;
  readonly total: number;
  readonly cycling: number;
  readonly dead: number;
  private readonly lamps: Lamp[];
  private readonly light: LampLight = { on: 0, warm: 0 };
  private readonly pools: THREE.InstancedMesh;
  private readonly halos: THREE.Points;
  private readonly haloColour: Float32Array;
  private readonly texture: THREE.CanvasTexture;
  private readonly luminaire: THREE.MeshLambertMaterial;
  /** some lamp still wants to be on, or is warming up: update() has work to do even with no dark */
  private awake = false;
  private readonly _c = new THREE.Color();

  constructor({ scene, doc, emitters, groundAt, normalAt, luminaire }: StreetLightsDeps) {
    this.luminaire = luminaire;
    luminaire.emissive.copy(LAMP_COLOUR);
    luminaire.emissiveIntensity = 0;
    this.lamps = emitters.map(e => newLamp(e.x, e.z));
    this.total = this.lamps.length;
    this.cycling = this.lamps.filter(l => l.fault === LampFault.CYCLING).length;
    this.dead = this.lamps.filter(l => l.fault === LampFault.DEAD).length;
    this.texture = glowDot(doc);

    const n = Math.max(1, emitters.length); // an InstancedMesh or buffer of size 0 is awkward to draw; one unused slot is free
    this.pools = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: this.texture,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
        fog: false, // additive: fog would add its pale colour to a black (unlit) lamp
      }),
      n,
    );
    this.pools.name = 'street-lights:pools';
    this.pools.count = emitters.length;
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      p = new THREE.Vector3(),
      s = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0),
      black = col(0x000000);
    const haloPosition = new Float32Array(n * 3);
    emitters.forEach((e, i) => {
      const g = groundAt(e.x, e.z);
      // the cone's footprint on the ground, no wider than the lamp reaches
      const across = Math.min(2 * Math.tan((e.coneDeg * Math.PI) / 360) * e.y, e.rangeM);
      q.setFromUnitVectors(up, normalAt(e.x, e.z));
      this.pools.setMatrixAt(i, m.compose(p.set(e.x, g + POOL_LIFT_M, e.z), q, s.set(across, 1, across)));
      this.pools.setColorAt(i, black);
      haloPosition.set([e.x, g + e.y - HALO_DROP_M, e.z], i * 3);
    });
    this.pools.instanceColor?.setUsage(THREE.DynamicDrawUsage);
    this.pools.computeBoundingSphere();
    this.pools.visible = false;
    this.pools.renderOrder = 1; // after the opaque ground it lies on

    this.haloColour = new Float32Array(n * 3);
    const halo = new THREE.BufferGeometry();
    halo.setAttribute('position', new THREE.BufferAttribute(haloPosition, 3));
    halo.setAttribute('color', new THREE.BufferAttribute(this.haloColour, 3).setUsage(THREE.DynamicDrawUsage));
    halo.setDrawRange(0, emitters.length);
    halo.computeBoundingSphere();
    this.halos = new THREE.Points(
      halo,
      new THREE.PointsMaterial({
        size: HALO_M,
        map: this.texture,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    );
    this.halos.name = 'street-lights:halos';
    this.halos.visible = false;
    this.halos.renderOrder = 10; // over the houses' fronts behind them; the depth test still hides them behind a house
    scene.add(this.pools, this.halos);
  }

  /** Once a frame: each lamp at darkness `dark` (lightLevel's, 0 day … 1 full dark) and clock `timeS` (s). */
  update(dark: number, timeS: number) {
    if (dark <= 0 && !this.awake) return;
    let on = 0,
      awake = false,
      sum = 0;
    const poolColour = this.pools.instanceColor;
    for (let i = 0; i < this.lamps.length; i++) {
      const lamp = this.lamps[i],
        o = stepLamp(lamp, dark, timeS, this.light);
      awake ||= lamp.wanted;
      if (o.on > 0) on++;
      sum += o.on;
      // shortcut: every lamp's colour is written each frame (a few kB while it's dark); a dirty range if it ever shows in a profile
      const c = this._c.copy(STRUCK_COLOUR).lerp(LAMP_COLOUR, o.warm).multiplyScalar(o.on);
      this.haloColour[i * 3] = c.r;
      this.haloColour[i * 3 + 1] = c.g;
      this.haloColour[i * 3 + 2] = c.b;
      if (poolColour) {
        c.copy(STRUCK_COLOUR)
          .lerp(POOL_COLOUR, o.warm)
          .multiplyScalar(o.on * POOL_STRENGTH);
        poolColour.setXYZ(i, c.r, c.g, c.b);
      }
    }
    this.on = on;
    this.awake = awake;
    // one material for every lamp's glass: it glows with the share lit; the halos and pools show each lamp's own state
    this.luminaire.emissiveIntensity = this.lamps.length ? sum / this.lamps.length : 0;
    if (poolColour) poolColour.needsUpdate = true;
    this.halos.geometry.getAttribute('color').needsUpdate = true;
    this.pools.visible = this.halos.visible = on > 0;
  }

  /** Frees the pools, halos and their texture, and puts the glass back unlit; the glass's material stays the furniture's. */
  dispose() {
    this.pools.removeFromParent();
    this.halos.removeFromParent();
    this.pools.geometry.dispose();
    (this.pools.material as THREE.Material).dispose();
    this.pools.dispose();
    this.halos.geometry.dispose();
    (this.halos.material as THREE.Material).dispose();
    this.texture.dispose();
    this.luminaire.emissiveIntensity = 0;
  }
}
