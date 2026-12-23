// The windows lit in the dark: a share of every house's windows get a warm pane over their glass, one draw call for the whole
// village. The panes are placed once, when the houses are built (world-meshes.ts addBuildings), from a hash of where the window
// is, so the same windows are lit on every visit and nothing here uses rnd(). By day nothing is drawn; as it gets dark they
// fade in together. No lights in the scene and no per-frame work beyond one colour: the cars' glow and the street lamps' pools
// work the same way. Which windows are lit is window-lights.ts's windowRoll, so the rules can ask too. They go out one by one
// late at night (#1353): the panes are drawn in the order of their bedtimes, so the ones still on are the first so many.
import * as THREE from 'three';
import { bedtimeOf, LIT_SHARE, onShareAt, windowRoll } from '#game/window-lights';
import { clamp } from '#world/math';
import { col } from '#world/three-legacy';
import { fogToBlack } from './street-lights';

/** the mesh's name in the scene, which the tests look it up by */
export const LIT_WINDOWS_NAME = 'lit-windows';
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

const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** How much of its light the windows show at this dark (lightLevel's): 0 by day, 1 once it is dark. */
export const litAmount = (dark: number) => smoothstep(ON_DARK, FULL_DARK, dark);

/** Whether a window is lit, its colour, how bright it is (0 to 1 of that colour) and how early it goes out (bedtimeOf). Read at once: the next call writes over it. */
export interface WindowLook {
  lit: boolean;
  colour: THREE.Color;
  k: number;
  bedtime: number;
}
const _look: WindowLook = { lit: false, colour: WARM, k: 0, bedtime: 0 };

/** The look of the window `window` of the house at (x, z): the same every time, from windowRoll. `share` of such windows are lit. */
export function windowLook(x: number, z: number, window: number, share = LIT_SHARE): WindowLook {
  const roll = windowRoll(x, z, window);
  _look.lit = roll < share;
  // the roll is below `share` for a lit window, so its digits further down tell the window's own look
  _look.colour = (roll * 1e6) % 1 < COOL_SHARE ? COOL : WARM;
  _look.k = DIMMEST + (1 - DIMMEST) * ((roll * 1e4) % 1);
  _look.bedtime = bedtimeOf(roll);
  return _look;
}

/** The lit windows' bedtimes, each one's place in the geometry (`order`) and the bedtimes (`sorted`) from the last to go out to the first. */
export function byBedtime(bedtimes: readonly number[]) {
  const order = bedtimes.map((_, i) => i).sort((a, b) => bedtimes[a] - bedtimes[b]);
  return { order, sorted: order.map(i => bedtimes[i]) };
}

/** How many windows are on at `hour`, of those with these bedtimes, sorted as byBedtime does: the first so many. */
export function onCount(sorted: readonly number[], hour: number): number {
  const share = onShareAt(hour);
  let low = 0,
    high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid] < share) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** The bars across a window's glass, which its pane leaves dark: half their width along and up the wall (m), and how far above the glass's middle the one across runs. */
export interface CrossBars {
  halfW: number;
  halfH: number;
  up: number;
}

export class LitWindows {
  /** how many windows have a light on: the test hook's `lights.windows` */
  count = 0;
  /** the panes are being drawn: false by day, and before the houses are built; the test hook's `lights.windowsShown` */
  get shown() {
    return this.mesh?.visible ?? false;
  }
  private readonly position: number[] = [];
  private readonly colour: number[] = [];
  private bedtimes: number[] = []; // each pane's as added, then sorted once the mesh is made
  private mesh: THREE.Mesh | null = null;
  // fades to black in the fog, as the house behind it fades to the fog's colour (fogToBlack); the WebGPU renderer's twin
  // takes it over in portMaterial
  private material: THREE.Material & { color: THREE.Color } = fogToBlack(
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );

  /**
   * A window's pane, if the window rolls lit: `halfW` and `halfH` m of glass round its middle (x, y, z), the wall running
   * along (ux, uz). `house` and `window` are what windowRoll hashes: where the house is and which window of it this is. `share` of such windows are lit;
   * one that `isOnAllNight` has no bedtime. `bars` split the pane in four, all of the one window's look.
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
    share = LIT_SHARE,
    isOnAllNight = false,
    bars?: CrossBars,
  ) {
    const { lit, colour, k, bedtime } = windowLook(house.x, house.z, window, share);
    if (!lit) return;
    // a piece of glass from s0 to s1 along the wall and h0 to h1 up it, from the middle (m)
    const piece = (s0: number, s1: number, h0: number, h1: number) => {
      for (const [s, h] of [
        [s0, h0],
        [s1, h0],
        [s1, h1],
        [s0, h1],
      ])
        this.position.push(x + ux * s, y + h, z + uz * s);
      for (let i = 0; i < 4; i++) this.colour.push(colour.r * k, colour.g * k, colour.b * k);
      this.bedtimes.push(isOnAllNight ? 0 : bedtime);
    };
    if (bars)
      for (const [s0, s1] of [
        [-halfW, -bars.halfW],
        [bars.halfW, halfW],
      ]) {
        piece(s0, s1, -halfH, bars.up - bars.halfH);
        piece(s0, s1, bars.up + bars.halfH, halfH);
      }
    else piece(-halfW, halfW, -halfH, halfH);
    this.count++;
  }

  /** Makes the mesh from the panes added so far, in `scene`, and frees what collected them. Called once, when the houses are built. */
  finish(scene: THREE.Scene) {
    if (this.mesh || !this.count) return;
    const { order, sorted } = byBedtime(this.bedtimes),
      index: number[] = [];
    this.bedtimes = sorted;
    for (const i of order) index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3);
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

  /** Once a frame, with lightLevel's dark and the clock's hour: the panes fade in as it gets dark and go out one by one late at
   * night, and nothing is drawn by day. */
  update(dark: number, hour: number) {
    const k = litAmount(dark);
    this.material.color.setScalar(k);
    if (!this.mesh) return;
    this.mesh.visible = k > 0;
    this.mesh.geometry.setDrawRange(0, 6 * onCount(this.bedtimes, hour));
  }

  /**
   * Puts the material `port` makes from the panes' own in its place and frees the old one: for the WebGPU renderer, which
   * ignores fogToBlack (render/street-lights-node.ts). The port's material shares the old one's `color`, which update()
   * drives. A port that throws changes nothing.
   */
  portMaterial(port: (source: THREE.MeshBasicMaterial) => THREE.Material & { color: THREE.Color }) {
    const old = this.material as THREE.MeshBasicMaterial;
    this.material = port(old);
    if (this.mesh) this.mesh.material = this.material;
    old.dispose();
  }

  /** Frees the mesh and its material. */
  dispose() {
    this.mesh?.removeFromParent();
    this.mesh?.geometry.dispose();
    this.material.dispose();
    this.mesh = null;
  }
}
