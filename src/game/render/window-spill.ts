// The light a lit ground-floor window throws on the ground outside it: a soft warm cone that starts at the wall and widens
// as it fades, lying on the ground like the street lamps' pools and the cars' beams (no scene lights, one draw call for the
// whole village, nothing drawn by day). Which windows are lit is render/lit-windows.ts's windowLook, so a cone is always
// under a pane that glows. Upper floors throw none: their light would land far away, and thinly.
import * as THREE from 'three';
import { LIT_SHARE } from '#game/window-lights';
import { coneTexture } from './cone-texture';
import { byBedtime, litAmount, onCount, windowLook } from './lit-windows';
import { fogToBlack } from './street-lights';

/** a cone's length from the wall (m), how much wider than its window it is at the wall (×), and how fast it spreads (m wider per m out) */
const SPILL_LENGTH_M = 3.5,
  SPILL_NEAR_WIDER = 1.2,
  SPILL_SPREAD = 1.4;
/** a cone is cut into this many rows out from the wall and columns across, each corner on the ground under it */
const ROWS = 3,
  COLS = 3;
/** a cone lies this far over the ground (m), stands this far out from the wall (m), and adds this much of its window's colour to the ground */
const SPILL_LIFT_M = 0.05,
  SPILL_OUT_M = 0.06,
  SPILL_STRENGTH = 0.5;

/** the cones' mesh name: the test finds it by it */
export const WINDOW_SPILL_NAME = 'window-spill';

export class WindowSpill {
  /** how many cones were made: the test hook's `lights.windowCones` */
  count = 0;
  private readonly position: number[] = [];
  private readonly colour: number[] = [];
  private readonly uv: number[] = [];
  private bedtimes: number[] = []; // each cone's as added, then sorted once the mesh is made
  private mesh: THREE.Mesh | null = null;
  private readonly texture: THREE.CanvasTexture;
  private material: THREE.Material & { color: THREE.Color };

  constructor(doc: Pick<Document, 'createElement'>) {
    this.texture = coneTexture(doc, 1.4, 0.9);
    // fades to black in the fog, as the ground under it fades to the fog's colour (fogToBlack); the WebGPU renderer's twin
    // takes it over in portMaterial
    this.material = fogToBlack(
      new THREE.MeshBasicMaterial({
        map: this.texture,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -44, // past the crossings and parking paint, as the cars' beams
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
  }

  /**
   * A cone out from the wall at (x, z), for the window `window` of `house`, if that window is lit: the wall's outward
   * normal is (nx, nz), it runs along (ux, uz), and the window's glass is `glassW` m wide; `share` of such windows are lit, and one that `isOnAllNight` has no bedtime. Each corner's height is set in `finish`, once the streetscape is built.
   */
  add(
    x: number,
    z: number,
    nx: number,
    nz: number,
    ux: number,
    uz: number,
    glassW: number,
    house: { x: number; z: number },
    window: number,
    share = LIT_SHARE,
    isOnAllNight = false,
  ) {
    const { lit, colour, k, bedtime } = windowLook(house.x, house.z, window, share);
    if (!lit) return;
    const x0 = x + nx * SPILL_OUT_M,
      z0 = z + nz * SPILL_OUT_M,
      near = glassW * SPILL_NEAR_WIDER;
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS,
        width = near + SPILL_SPREAD * SPILL_LENGTH_M * t;
      for (let c = 0; c <= COLS; c++) {
        const across = (c / COLS - 0.5) * width,
          px = x0 + nx * SPILL_LENGTH_M * t + ux * across,
          pz = z0 + nz * SPILL_LENGTH_M * t + uz * across;
        this.position.push(px, 0, pz); // y comes in finish()
        this.colour.push(colour.r * k * SPILL_STRENGTH, colour.g * k * SPILL_STRENGTH, colour.b * k * SPILL_STRENGTH);
        this.uv.push(c / COLS, t);
      }
    }
    this.bedtimes.push(isOnAllNight ? 0 : bedtime);
    this.count++;
  }

  /**
   * Makes the mesh from the cones added so far, in `scene`, with each corner on the ground under it, and frees what collected them.
   * Called once, after the streetscape is built: `groundAt` counts the roads and pavements, which sit above the bare terrain.
   */
  finish(scene: THREE.Scene, groundAt: (x: number, z: number) => number) {
    if (this.mesh || !this.count) return;
    for (let i = 0; i < this.position.length; i += 3)
      this.position[i + 1] = groundAt(this.position[i], this.position[i + 2]) + SPILL_LIFT_M;
    const corners = (ROWS + 1) * (COLS + 1),
      { order, sorted } = byBedtime(this.bedtimes),
      index: number[] = [];
    this.bedtimes = sorted;
    for (const i of order)
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          const a = i * corners + r * (COLS + 1) + c,
            d = a + COLS + 1;
          index.push(a, d, a + 1, a + 1, d, d + 1);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colour, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.name = WINDOW_SPILL_NAME;
    this.mesh.visible = false;
    this.mesh.renderOrder = 1; // after the opaque ground it lies on
    scene.add(this.mesh);
    this.position.length = this.colour.length = this.uv.length = 0;
  }

  /** Once a frame, with lightLevel's dark and the clock's hour: the cones fade in and go out with their panes, and nothing is drawn by day. */
  update(dark: number, hour: number) {
    const k = litAmount(dark);
    this.material.color.setScalar(k);
    if (!this.mesh) return;
    this.mesh.visible = k > 0;
    this.mesh.geometry.setDrawRange(0, 6 * ROWS * COLS * onCount(this.bedtimes, hour));
  }

  /** As LitWindows.portMaterial: the WebGPU renderer's material, which fades to black in the fog, in place of the cones'. */
  portMaterial(port: (source: THREE.MeshBasicMaterial) => THREE.Material & { color: THREE.Color }) {
    const old = this.material as THREE.MeshBasicMaterial;
    this.material = port(old);
    if (this.mesh) this.mesh.material = this.material;
    old.dispose();
  }

  /** Frees the mesh, its material and its texture. */
  dispose() {
    this.mesh?.removeFromParent();
    this.mesh?.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
    this.mesh = null;
  }
}
