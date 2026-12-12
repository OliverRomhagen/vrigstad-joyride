// The light a lit ground-floor window throws on the ground outside it: a soft warm cone that starts at the wall and widens
// as it fades, lying on the ground like the street lamps' pools and the cars' beams (no scene lights, one draw call for the
// whole village, nothing drawn by day). Which windows are lit is render/lit-windows.ts's windowLook, so a cone is always
// under a pane that glows. Upper floors throw none: their light would land far away, and thinly.
import * as THREE from 'three';
import { litAmount, windowLook } from './lit-windows';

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

/** A cone's soft shape, bright at the wall (v = 0) and fading out along it and towards its sides, drawn once on a canvas. */
function spillTexture(doc: Pick<Document, 'createElement'>) {
  const cv = doc.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  if (x) {
    const img = x.createImageData(64, 64);
    for (let j = 0; j < 64; j++)
      for (let i = 0; i < 64; i++) {
        const along = 1 - j / 63,
          across = 1 - Math.abs((i / 63) * 2 - 1);
        img.data.set([255, 255, 255, along ** 1.4 * across ** 0.9 * 255], (j * 64 + i) * 4);
      }
    x.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(cv);
  t.flipY = false; // v runs out from the wall, as the geometry's does
  return t;
}

export class WindowSpill {
  /** how many cones were made: the test hook's `lights.windowCones` */
  count = 0;
  private readonly position: number[] = [];
  private readonly colour: number[] = [];
  private readonly uv: number[] = [];
  private mesh: THREE.Mesh | null = null;
  private readonly texture: THREE.CanvasTexture;
  private readonly material: THREE.MeshBasicMaterial;

  constructor(doc: Pick<Document, 'createElement'>) {
    this.texture = spillTexture(doc);
    this.material = new THREE.MeshBasicMaterial({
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
      fog: false,
    });
  }

  /**
   * A cone out from the wall at (x, z), for the window `window` of `house`, if that window is lit: the wall's outward
   * normal is (nx, nz), it runs along (ux, uz), and the window's glass is `glassW` m wide. `groundAt` puts each corner on the ground.
   */
  add(
    x: number,
    z: number,
    nx: number,
    nz: number,
    ux: number,
    uz: number,
    glassW: number,
    groundAt: (x: number, z: number) => number,
    house: { x: number; z: number },
    window: number,
  ) {
    const { lit, colour, k } = windowLook(house.x, house.z, window);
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
        this.position.push(px, groundAt(px, pz) + SPILL_LIFT_M, pz);
        this.colour.push(colour.r * k * SPILL_STRENGTH, colour.g * k * SPILL_STRENGTH, colour.b * k * SPILL_STRENGTH);
        this.uv.push(c / COLS, t);
      }
    }
    this.count++;
  }

  /** Makes the mesh from the cones added so far, in `scene`, and frees what collected them. Called once, when the houses are built. */
  finish(scene: THREE.Scene) {
    if (this.mesh || !this.count) return;
    const corners = (ROWS + 1) * (COLS + 1),
      index: number[] = [];
    for (let i = 0; i < this.count; i++)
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
    this.mesh.name = 'window-spill';
    this.mesh.visible = false;
    this.mesh.renderOrder = 1; // after the opaque ground it lies on
    scene.add(this.mesh);
    this.position.length = this.colour.length = this.uv.length = 0;
  }

  /** Once a frame, with lightLevel's dark: the cones fade in as the panes do, and nothing is drawn by day. */
  update(dark: number) {
    const k = litAmount(dark);
    this.material.color.setScalar(k);
    if (this.mesh) this.mesh.visible = k > 0;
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
