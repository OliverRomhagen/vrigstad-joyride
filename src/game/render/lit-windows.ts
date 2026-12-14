// The windows lit in the dark: a share of every house's windows get a warm pane over their glass, one draw call for the whole
// village. The panes are placed once, when the houses are built (world-meshes.ts addBuildings), from a hash of where the window
// is, so the same windows are lit on every visit and nothing here uses rnd(). By day nothing is drawn; as it gets dark they
// fade in together. No lights in the scene and no per-frame work beyond one colour: the cars' glow and the street lamps' pools
// work the same way. Each window's light is fixed for the whole night: lights going out one by one late at night is not done.
import * as THREE from 'three';
import { clamp } from '#world/math';
import { col } from '#world/three-legacy';

/** the mesh's name in the scene, which the tests look it up by */
export const LIT_WINDOWS_NAME = 'lit-windows';
/** the share of windows that have a light on */
export const LIT_SHARE = 0.3;
/** lightLevel's dark at which the first windows light, and at which they are all lit */
const ON_DARK = 0.1,
  FULL_DARK = 0.6;
/**
 * a lit window is warm, as an ordinary lamp's; this share are a paler, cooler white, as a screen's or a ceiling light's. Only a
 * shade apart and as bright, so no window stands out from its street (#1391): a clear blue read as a window marking something.
 */
const WARM = col(0xffb866),
  COOL = col(0xdcc8b0),
  COOL_SHARE = 0.15;
/** the dimmest a lit window is, of its full colour: the windows differ a little from one another */
const DIMMEST = 0.55;

/** A number from 0 to 1 from where a window is: its house's middle (x, z) and which window it is there. The same every time. */
export function windowRoll(x: number, z: number, window: number): number {
  const v = Math.sin(x * 12.9898 + z * 78.233 + window * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export class LitWindows {
  /** how many windows have a light on: the test hook's `lights.windows` */
  count = 0;
  /** the panes are being drawn: false by day, and before the houses are built; the test hook's `lights.windowsShown` */
  get shown() {
    return this.mesh?.visible ?? false;
  }
  private readonly position: number[] = [];
  private readonly colour: number[] = [];
  private mesh: THREE.Mesh | null = null;
  private readonly material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    toneMapped: false,
    side: THREE.DoubleSide,
    fog: false,
  });

  /**
   * A window's pane, if the window rolls lit: `halfW` and `halfH` m of glass round its middle (x, y, z), the wall running
   * along (ux, uz). `house` and `window` are what windowRoll hashes: where the house is and which window of it this is.
   */
  add(
    x: number,
    y: number,
    z: number,
    ux: number,
    uz: number,
    halfW: number,
    halfH: number,
    house: { x: number; z: number },
    window: number,
  ) {
    const roll = windowRoll(house.x, house.z, window);
    if (roll >= LIT_SHARE) return;
    // the roll is below LIT_SHARE here, so its digits further down tell the window's own look
    const own = (roll * 1e4) % 1,
      colour = (roll * 1e6) % 1 < COOL_SHARE ? COOL : WARM,
      k = DIMMEST + (1 - DIMMEST) * own;
    for (const [s, up] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      this.position.push(x + ux * halfW * s, y + halfH * up, z + uz * halfW * s);
    for (let i = 0; i < 4; i++) this.colour.push(colour.r * k, colour.g * k, colour.b * k);
    this.count++;
  }

  /** Makes the mesh from the panes added so far, in `scene`, and frees what collected them. Called once, when the houses are built. */
  finish(scene: THREE.Scene) {
    if (this.mesh || !this.count) return;
    const index: number[] = [];
    for (let i = 0; i < this.count; i++) index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colour, 3));
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.name = LIT_WINDOWS_NAME;
    this.mesh.visible = false;
    this.mesh.renderOrder = 2; // over the painted windows and the houses' walls
    scene.add(this.mesh);
    this.position.length = this.colour.length = 0;
  }

  /** Once a frame, with lightLevel's dark: the panes fade in as it gets dark, and nothing is drawn by day. */
  update(dark: number) {
    const k = smoothstep(ON_DARK, FULL_DARK, dark);
    this.material.color.setScalar(k);
    if (this.mesh) this.mesh.visible = k > 0;
  }

  /** Frees the mesh and its material. */
  dispose() {
    this.mesh?.removeFromParent();
    this.mesh?.geometry.dispose();
    this.material.dispose();
    this.mesh = null;
  }
}
