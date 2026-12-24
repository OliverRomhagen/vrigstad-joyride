// Draws the gardens (#145): each shrub's model from tree-models.ts, and the flower beds, soil inside a stone edging or
// a painted tractor tyre with low humps of plants in the garden's colour. All of a chunk's are merged into one
// vertex-coloured mesh, hidden from afar, where a garden is a few pixels high: instanced by the vegetation renderer, the
// shrubs alone were some 750 meshes in the village; so, with the beds, about 130. No ink flag: creases this small are noise.
import '../three-legacy';
import * as THREE from 'three';
import { chunkCorner, chunkKeyAt } from '../chunks';
import { BedKind, type FlowerBed, type GardenLayout, GardenShrub, type ShrubPlacement } from '../gardens';
import { hash01 } from '../random';
import { GARDEN_ACCENTS, VegetationColour } from '../vegetation-palette';
import { DetailLevel, vegetationModel } from './tree-models';
import { VEGETATION_CHUNK_M } from './vegetation-renderer';

/** sRGB: dark earth, the grey stone of the edging, a tyre's old white paint */
const SOIL = 0x5b4636,
  EDGING = 0x8c877c,
  TYRE_WHITE = 0xe8e2d2;
/** how high a bed's rim stands, how wide it is, and how high the soil is inside it and in the middle (m) */
const RIM = {
  [BedKind.WALL]: { heightM: 0.12, widthM: 0.09, soilM: 0.08, middleM: 0.1 },
  [BedKind.ENTRANCE]: { heightM: 0.12, widthM: 0.09, soilM: 0.08, middleM: 0.1 },
  [BedKind.ISLAND]: { heightM: 0.12, widthM: 0.1, soilM: 0.08, middleM: 0.18 },
  [BedKind.TYRE]: { heightM: 0.35, widthM: 0.24, soilM: 0.24, middleM: 0.26 },
} as const satisfies Record<BedKind, object>;
/** a rim goes this far down into the ground, for a slope (m) */
const RIM_SUNK_M = 0.15;
/** a straight side is laid on the ground in pieces at most this long (m); an oval has this many sides */
const PIECE_M = 1.4;
const OVAL_SIDES = 10;
/** the humps of plants stand this far apart in a long bed (m), and are this wide and high (m, least and most) */
const HUMP_STEP_M = 0.6;
const HUMP_R_M = [0.25, 0.34] as const;
const HUMP_H_M = [0.26, 0.44] as const;
/** the share of humps in bloom, and of a blooming one's upper facets */
const BLOOM_HUMPS = 0.7;
const BLOOM_FACETS = 0.7;
/** a chunk already shown is hidden only this far past the reach (m) */
const HYSTERESIS_M = 10;

/** a shrub stands this far down in the ground at scale 1, so its round lobes don't hover on a slope (m) */
const SHRUB_SUNK_M = 0.1;
/** a shrub's colour varies this much either way, by its tone */
const TONE_LIGHTNESS = 0.1;

export interface GardenMeshesOptions {
  /** the page's ground, which the gardens lie on */
  groundAt: (x: number, z: number) => number;
  /** each palette token as the page's materials take it */
  colour: (token: VegetationColour) => THREE.Color;
  /** a chunk further from the camera than this isn't drawn (m) */
  reachM: number;
  /** paints every shrub and bed, for a debug view */
  tint?: THREE.Color;
}

/** The corners of a bed's outline from its middle, [along, across] (m), in order round it. */
function outlineOf(b: FlowerBed): [number, number][] {
  const [l, d] = [b.lengthM / 2, b.depthM / 2];
  if (b.kind === BedKind.ISLAND || b.kind === BedKind.TYRE)
    return Array.from({ length: OVAL_SIDES }, (_, k) => {
      const a = (k / OVAL_SIDES) * Math.PI * 2;
      return [Math.cos(a) * l, Math.sin(a) * d];
    });
  const n = Math.max(1, Math.ceil(b.lengthM / PIECE_M));
  const side = Array.from({ length: n + 1 }, (_, k) => (k / n) * 2 * l - l);
  return [...side.map((u): [number, number] => [u, -d]), ...side.reverse().map((u): [number, number] => [u, d])];
}

/** Where a bed's humps stand from its middle, [along, across] (m). */
function humpsOf(b: FlowerBed): [number, number][] {
  if (b.kind === BedKind.ISLAND)
    return [
      [0, 0],
      ...[0, 1, 2, 3, 4].map((k): [number, number] => [Math.cos(k * 1.257) * 0.72, Math.sin(k * 1.257) * 0.42]),
    ];
  if (b.kind === BedKind.TYRE) return [0, 1, 2].map(k => [Math.cos(k * 2.094) * 0.17, Math.sin(k * 2.094) * 0.17]);
  const n = Math.max(2, Math.round((b.lengthM - 0.2) / HUMP_STEP_M));
  const step = (b.lengthM - 0.2) / n;
  return Array.from({ length: n }, (_, k) => [(k + 0.5 - n / 2) * step, k % 2 ? 0.07 : -0.07]);
}

export class GardenMeshes {
  readonly meshes: THREE.Mesh[] = [];
  readonly triangles: number;
  private readonly material = new THREE.MeshLambertMaterial({ name: 'gardens', vertexColors: true });

  constructor(
    { shrubs, beds }: Pick<GardenLayout, 'shrubs' | 'beds'>,
    private readonly options: GardenMeshesOptions,
  ) {
    const { groundAt, colour, tint } = options;
    const linear = (hex: number) => tint ?? new THREE.Color(hex).convertSRGBToLinear();
    const [soil, edging, white] = [linear(SOIL), linear(EDGING), linear(TYRE_WHITE)];
    const accents = GARDEN_ACCENTS.map(a => tint ?? colour(a));
    const leaves = [VegetationColour.SHRUB, VegetationColour.SHRUB_BLOOM, VegetationColour.CROWN_LIGHT].map(
      t => tint ?? colour(t),
    );
    const unit = new THREE.IcosahedronGeometry(1, 0).getAttribute('position');
    const up = new THREE.Vector3(0, 1, 0);
    const [v, w, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

    const models = new Map<string, THREE.BufferGeometry>();
    const modelOf = ({ kind, accent }: ShrubPlacement) => {
      const template = kind === GardenShrub.FLOWERING ? accent : 0;
      const key = `${kind}:${template}`;
      let geo = models.get(key);
      if (!geo) {
        geo = vegetationModel(kind, template, DetailLevel.NEAR, colour);
        models.set(key, geo);
      }
      return geo;
    };

    const byChunk = new Map<string, { shrubs: ShrubPlacement[]; beds: FlowerBed[] }>();
    const chunkAt = (x: number, z: number) => {
      const key = chunkKeyAt(x, z, VEGETATION_CHUNK_M);
      let chunk = byChunk.get(key);
      if (!chunk) {
        chunk = { shrubs: [], beds: [] };
        byChunk.set(key, chunk);
      }
      return chunk;
    };
    for (const s of shrubs) chunkAt(s.x, s.z).shrubs.push(s);
    for (const b of beds) chunkAt(b.x, b.z).beds.push(b);
    let triangles = 0;
    const paintOf = new THREE.Color();
    for (const [key, chunk] of byChunk) {
      const [cx, cz] = chunkCorner(key, VEGETATION_CHUNK_M);
      const pos: number[] = [];
      const nor: number[] = [];
      const rgb: number[] = [];
      const vertex = (p: THREE.Vector3, normal: THREE.Vector3, c: THREE.Color, shade = 1) => {
        pos.push(p.x - cx, p.y, p.z - cz);
        nor.push(normal.x, normal.y, normal.z);
        rgb.push(c.r * shade, c.g * shade, c.b * shade);
      };
      /** a triangle that shows towards `normal`, whichever way its corners go round */
      const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, normal: THREE.Vector3, paint: THREE.Color) => {
        const faces = v.subVectors(b, a).cross(w.subVectors(c, a)).dot(normal) >= 0;
        for (const p of faces ? [a, b, c] : [a, c, b]) vertex(p, normal, paint);
      };
      for (const s of chunk.shrubs) {
        const model = modelOf(s);
        const [p, normal, c] = ['position', 'normal', 'color'].map(a => model.getAttribute(a));
        const y = groundAt(s.x, s.z) - SHRUB_SUNK_M * s.scale;
        const [cos, sin] = [Math.cos(s.rotationY), Math.sin(s.rotationY)];
        const shade = 1 + (s.tone * 2 - 1) * TONE_LIGHTNESS;
        for (let i = 0; i < p.count; i++) {
          v.set(p.getX(i) * cos + p.getZ(i) * sin, p.getY(i), p.getZ(i) * cos - p.getX(i) * sin);
          v.multiplyScalar(s.scale);
          v.x += s.x;
          v.y += y;
          v.z += s.z;
          n.set(
            normal.getX(i) * cos + normal.getZ(i) * sin,
            normal.getY(i),
            normal.getZ(i) * cos - normal.getX(i) * sin,
          );
          vertex(v, n, tint ?? paintOf.setRGB(c.getX(i), c.getY(i), c.getZ(i)), shade);
        }
      }
      for (const b of chunk.beds) {
        const rim = RIM[b.kind];
        const place = (u: number, d: number, y: number) => {
          const [x, z] = [b.x + b.tx * u - b.tz * d, b.z + b.tz * u + b.tx * d];
          return new THREE.Vector3(x, groundAt(x, z) + y, z);
        };
        const middle = place(0, 0, rim.middleM);
        const paint = b.kind === BedKind.TYRE ? white : edging;
        const outline = outlineOf(b);
        const inX = 1 - rim.widthM / (b.lengthM / 2);
        const inZ = 1 - rim.widthM / (b.depthM / 2);
        const rings = outline.map(([u, d]) => ({
          foot: place(u, d, -RIM_SUNK_M),
          top: place(u, d, rim.heightM),
          inner: place(u * inX, d * inZ, rim.soilM),
        }));
        rings.forEach((p, k) => {
          const q = rings[(k + 1) % rings.length];
          n.set((p.foot.x + q.foot.x) / 2 - b.x, 0, (p.foot.z + q.foot.z) / 2 - b.z).normalize();
          const out = n.clone();
          tri(p.foot, q.foot, q.top, out, paint);
          tri(p.foot, q.top, p.top, out, paint);
          tri(p.top, q.top, q.inner, up, paint);
          tri(p.top, q.inner, p.inner, up, paint);
          tri(p.inner, q.inner, middle, up, soil);
        });
        humpsOf(b).forEach(([u, d], k) => {
          const h = (what: string) => hash01(b.id, k, what);
          const r = HUMP_R_M[0] + h('r') * (HUMP_R_M[1] - HUMP_R_M[0]);
          const high = HUMP_H_M[0] + h('h') * (HUMP_H_M[1] - HUMP_H_M[0]);
          const c = place(u, d, rim.soilM);
          const turn = h('turn') * Math.PI * 2;
          const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
          const leaf = leaves[Math.floor(h('leaf') * leaves.length)];
          const inBloom = h('bloom') < BLOOM_HUMPS;
          for (let f = 0; f < unit.count; f += 3) {
            const faceY = (unit.getY(f) + unit.getY(f + 1) + unit.getY(f + 2)) / 3;
            if (faceY < -0.3) continue; // under the soil
            const flower = inBloom && faceY > 0.15 && hash01(b.id, k, f) < BLOOM_FACETS;
            for (let i = f; i < f + 3; i++) {
              const [x, y, z] = [unit.getX(i), unit.getY(i), unit.getZ(i)];
              const [rx, rz] = [x * cos - z * sin, x * sin + z * cos];
              // up and out, so the cel-shaded bands don't turn the low sides black
              n.set(rx * 0.6, y * 0.3 + 1, rz * 0.6).normalize();
              v.set(c.x + rx * r, c.y + high * (0.25 + 0.75 * y), c.z + rz * r);
              vertex(v, n, flower ? accents[b.accent] : leaf, 0.8 + 0.2 * Math.max(y, 0));
            }
          }
        });
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, this.material);
      mesh.name = 'gardens';
      mesh.position.set(cx, 0, cz);
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      this.meshes.push(mesh);
      triangles += pos.length / 9;
    }
    this.triangles = triangles;
    for (const geo of models.values()) geo.dispose();
  }

  /** Shows the chunks within reach of the camera; call once a frame. */
  update(cameraX: number, cameraZ: number) {
    for (const mesh of this.meshes) {
      const { x, z } = mesh.position;
      const dx = Math.max(x - cameraX, 0, cameraX - x - VEGETATION_CHUNK_M);
      const dz = Math.max(z - cameraZ, 0, cameraZ - z - VEGETATION_CHUNK_M);
      mesh.visible = Math.hypot(dx, dz) < this.options.reachM + (mesh.visible ? HYSTERESIS_M : 0);
    }
  }

  dispose() {
    for (const m of this.meshes) m.geometry.dispose();
    this.material.dispose();
  }
}
