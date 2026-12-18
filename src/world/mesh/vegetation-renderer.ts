// Draws the town trees and bank greenery (#250 §9) in square chunks, one level of detail per chunk: near and medium as
// one InstancedMesh per model, far as one merged mesh, so a distant chunk is a single draw call whatever it holds.
// Instances are written once; a frame only flips each chunk's `visible` flags. Only near and medium cast shadows.
import '#world/three-legacy';
import * as THREE from 'three';
import { hash01 } from '#world/random';
import { TEMPLATES, type TreeArchetype, type VegetationPlacement, type VegetationPriority } from '#world/vegetation';
import type { VegetationColour } from '#world/vegetation-palette';
import { DetailLevel, vegetationModel } from './tree-models';

export const VegetationQuality = { LOW: 'low', MEDIUM: 'medium', HIGH: 'high' } as const;
export type VegetationQuality = (typeof VegetationQuality)[keyof typeof VegetationQuality];

interface QualitySpec {
  /** the share of each priority kept: landmark trees always */
  keep: Record<VegetationPriority, number>;
  /** multiplies NEAR_M and FAR_M */
  reach: number;
  /** the medium level casts shadows too */
  mediumShadows: boolean;
}

const QUALITY: Record<VegetationQuality, QualitySpec> = {
  [VegetationQuality.HIGH]: { keep: [1, 1, 1], reach: 1.3, mediumShadows: true },
  [VegetationQuality.MEDIUM]: { keep: [1, 1, 0.7], reach: 1, mediumShadows: true },
  [VegetationQuality.LOW]: { keep: [1, 0.6, 0.4], reach: 0.6, mediumShadows: false },
};

/** side of a chunk (m); the benchmark in #250 picks it */
export const VEGETATION_CHUNK_M = 100;
/** a chunk is drawn near closer than this, medium closer than FAR_M, far beyond (m); it switches back only this far past */
const NEAR_M = 60;
const FAR_M = 180;
const LOD_HYSTERESIS_M = 10;
/** a placement's tone darkens or lightens its colour this much either side, and warms it this much */
const TONE_LIGHTNESS = 0.12;
const TONE_WARMTH = 0.06;

export interface VegetationRendererOptions {
  /** the page's ground, where each trunk stands */
  groundAt: (x: number, z: number) => number;
  /** each palette token as the page's materials take it */
  colour: (token: VegetationColour) => THREE.Color;
  quality?: VegetationQuality;
  castShadows?: boolean;
  /** one level everywhere, for review screenshots */
  forceLevel?: DetailLevel;
  /** recolours each placement, for a debug view; null keeps its own colour */
  tint?: (p: VegetationPlacement) => THREE.Color | null;
}

interface Chunk {
  /** the chunk's square (m) */
  x0: number;
  z0: number;
  level: DetailLevel;
  meshes: [THREE.Mesh[], THREE.Mesh[], THREE.Mesh[]];
}

/**
 * Where one kept placement is drawn: its slot in its model's near and medium InstancedMeshes, which list it at the same
 * slot, and its vertices in its chunk's far mesh, where it is baked in. For moving one placement after it is drawn, such
 * as a tree that falls.
 */
export interface VegetationParts {
  meshes: [THREE.InstancedMesh, THREE.InstancedMesh];
  slot: number;
  baked: { mesh: THREE.Mesh; start: number; count: number };
}

const modelKey = (archetype: TreeArchetype | null, template: number) => `${archetype ?? 'shrubs'}:${template}`;

export class VegetationRenderer {
  readonly meshes: THREE.Mesh[] = [];
  /** the placements drawn after the quality's thinning */
  readonly kept: readonly VegetationPlacement[];
  /** triangles in every chunk at each level */
  readonly triangles: [number, number, number] = [0, 0, 0];
  private readonly chunks: Chunk[] = [];
  /** by kept placement: its model's group (an index into nearByGroup, mediumByGroup and farByGroup), its slot there, and its first vertex in its far mesh */
  private readonly groupByKept: Int32Array;
  private readonly slotByKept: Int32Array;
  private readonly farStartByKept: Int32Array;
  private readonly nearByGroup: THREE.InstancedMesh[] = [];
  private readonly mediumByGroup: THREE.InstancedMesh[] = [];
  private readonly farByGroup: THREE.Mesh[] = [];
  private readonly models = new Map<string, THREE.BufferGeometry[]>();
  private readonly farGeometries: THREE.BufferGeometry[] = [];
  /** shared by every mesh; its colour multiplies the vertex colours, so a page can dim them for a dark theme */
  readonly material = new THREE.MeshLambertMaterial({ name: 'vegetation', vertexColors: true });
  private readonly nearM: number;
  private readonly farM: number;
  private readonly forced: DetailLevel | null;

  constructor(placements: readonly VegetationPlacement[], options: VegetationRendererOptions) {
    const quality = QUALITY[options.quality ?? VegetationQuality.HIGH];
    const shadows = options.castShadows ?? true;
    this.nearM = NEAR_M * quality.reach;
    this.farM = FAR_M * quality.reach;
    this.forced = options.forceLevel ?? null;
    // thinning by each placement's own hash, so the same ones go every time
    const kept = placements.filter(p => hash01(p.id, 'quality') < quality.keep[p.priority]);
    this.kept = kept;
    this.groupByKept = new Int32Array(kept.length);
    this.slotByKept = new Int32Array(kept.length);
    this.farStartByKept = new Int32Array(kept.length);

    const model = (p: VegetationPlacement, level: DetailLevel) => {
      const key = modelKey(p.archetype, p.template);
      let levels = this.models.get(key);
      if (!levels) {
        levels = [DetailLevel.NEAR, DetailLevel.MEDIUM, DetailLevel.FAR].map(l =>
          vegetationModel(p.archetype, p.template % TEMPLATES, l, options.colour),
        );
        this.models.set(key, levels);
      }
      return levels[level];
    };

    // each chunk's and model's placements by their index in kept, so where each is drawn can be recorded by it
    const byChunk = new Map<string, number[]>();
    kept.forEach((p, i) => {
      const k = `${Math.floor(p.x / VEGETATION_CHUNK_M)},${Math.floor(p.z / VEGETATION_CHUNK_M)}`;
      const list = byChunk.get(k);
      if (list) list.push(i);
      else byChunk.set(k, [i]);
    });

    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    const place = (p: VegetationPlacement) => {
      q.setFromEuler(e.set(p.lean, p.rotationY, 0, 'YXZ'));
      return m4.compose(v.set(p.x, options.groundAt(p.x, p.z), p.z), q, s.setScalar(p.scale));
    };
    const toneOf = (p: VegetationPlacement) => {
      const tinted = options.tint?.(p);
      if (tinted) return c.copy(tinted);
      const l = 1 + (p.tone * 2 - 1) * TONE_LIGHTNESS;
      const w = (p.tone - 0.5) * TONE_WARMTH;
      return c.setRGB(l * (1 + w), l, l * (1 - w));
    };

    for (const [k, list] of byChunk) {
      const [ix, iz] = k.split(',').map(Number);
      const chunk: Chunk = {
        x0: ix * VEGETATION_CHUNK_M,
        z0: iz * VEGETATION_CHUNK_M,
        level: DetailLevel.FAR,
        meshes: [[], [], []],
      };
      // near and medium: one InstancedMesh per model the chunk holds
      const byModel = new Map<string, number[]>();
      for (const i of list) {
        const mk = modelKey(kept[i].archetype, kept[i].template);
        const l = byModel.get(mk);
        if (l) l.push(i);
        else byModel.set(mk, [i]);
      }
      const firstGroup = this.nearByGroup.length;
      for (const level of [DetailLevel.NEAR, DetailLevel.MEDIUM]) {
        for (const group of byModel.values()) {
          const geo = model(kept[group[0]], level);
          const mesh = new THREE.InstancedMesh(geo, this.material, group.length);
          group.forEach((i, j) => {
            mesh.setMatrixAt(j, place(kept[i]));
            mesh.setColorAt(j, toneOf(kept[i]));
            this.groupByKept[i] = (level === DetailLevel.NEAR ? this.nearByGroup : this.mediumByGroup).length;
            this.slotByKept[i] = j;
          });
          (level === DetailLevel.NEAR ? this.nearByGroup : this.mediumByGroup).push(mesh);
          mesh.castShadow = shadows && (level === DetailLevel.NEAR || quality.mediumShadows);
          this.add(chunk, level, mesh, (geo.getAttribute('position').count / 3) * group.length);
        }
      }
      // far: every placement's far model baked into one mesh
      const pos: number[] = [];
      const nor: number[] = [];
      const rgb: number[] = [];
      const nm = new THREE.Matrix3();
      for (const i of list) {
        const p = kept[i];
        this.farStartByKept[i] = pos.length / 3;
        const geo = model(p, DetailLevel.FAR);
        place(p);
        nm.getNormalMatrix(m4);
        const tone = toneOf(p);
        const gp = geo.getAttribute('position');
        const gn = geo.getAttribute('normal');
        const gc = geo.getAttribute('color');
        for (let i = 0; i < gp.count; i++) {
          v.fromBufferAttribute(gp, i).applyMatrix4(m4);
          pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize();
          nor.push(v.x, v.y, v.z);
          rgb.push(gc.getX(i) * tone.r, gc.getY(i) * tone.g, gc.getZ(i) * tone.b);
        }
      }
      const far = new THREE.BufferGeometry();
      far.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      far.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      far.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
      this.farGeometries.push(far);
      const farMesh = new THREE.Mesh(far, this.material);
      for (let g = firstGroup; g < this.nearByGroup.length; g++) this.farByGroup.push(farMesh);
      this.add(chunk, DetailLevel.FAR, farMesh, pos.length / 9);
      this.chunks.push(chunk);
    }
    for (const chunk of this.chunks) this.show(chunk, this.forced ?? DetailLevel.FAR);
  }

  /** Where kept placement i (its index in `kept`) is drawn. */
  partsOf(i: number): VegetationParts {
    const g = this.groupByKept[i],
      p = this.kept[i];
    return {
      meshes: [this.nearByGroup[g], this.mediumByGroup[g]],
      slot: this.slotByKept[i],
      baked: {
        mesh: this.farByGroup[g],
        start: this.farStartByKept[i],
        count: this.models.get(modelKey(p.archetype, p.template))![DetailLevel.FAR].getAttribute('position').count,
      },
    };
  }

  private add(chunk: Chunk, level: DetailLevel, mesh: THREE.Mesh, triangles: number) {
    mesh.name = 'vegetation';
    mesh.matrixAutoUpdate = false;
    mesh.geometry.computeBoundingSphere();
    // three bounds an InstancedMesh by its instances, so the main and the shadow pass cull whole chunks
    if (mesh instanceof THREE.InstancedMesh) mesh.computeBoundingSphere();
    chunk.meshes[level].push(mesh);
    this.meshes.push(mesh);
    this.triangles[level] += triangles;
  }

  private show(chunk: Chunk, level: DetailLevel) {
    chunk.level = level;
    chunk.meshes.forEach((meshes, l) => {
      for (const m of meshes) m.visible = l === level;
    });
  }

  /** Picks each chunk's level from the camera's distance to its square; call once a frame. */
  update(cameraX: number, cameraZ: number) {
    if (this.forced !== null) return;
    for (const chunk of this.chunks) {
      const dx = Math.max(chunk.x0 - cameraX, 0, cameraX - chunk.x0 - VEGETATION_CHUNK_M);
      const dz = Math.max(chunk.z0 - cameraZ, 0, cameraZ - chunk.z0 - VEGETATION_CHUNK_M);
      const d = Math.hypot(dx, dz);
      // a threshold moves out by the hysteresis for a chunk already on the nearer side of it
      const near = this.nearM + (chunk.level === DetailLevel.NEAR ? LOD_HYSTERESIS_M : 0);
      const far = this.farM + (chunk.level !== DetailLevel.FAR ? LOD_HYSTERESIS_M : 0);
      const level = d < near ? DetailLevel.NEAR : d < far ? DetailLevel.MEDIUM : DetailLevel.FAR;
      if (level !== chunk.level) this.show(chunk, level);
    }
  }

  /** How many chunks show each level, for the test hook. */
  get visible() {
    const n = { near: 0, medium: 0, far: 0 };
    for (const c of this.chunks)
      if (c.level === DetailLevel.NEAR) n.near++;
      else if (c.level === DetailLevel.MEDIUM) n.medium++;
      else n.far++;
    return n;
  }

  get chunkCount() {
    return this.chunks.length;
  }

  dispose() {
    for (const levels of this.models.values()) for (const g of levels) g.dispose();
    for (const g of this.farGeometries) g.dispose();
    for (const m of this.meshes) if (m instanceof THREE.InstancedMesh) m.dispose();
    this.material.dispose();
  }
}
