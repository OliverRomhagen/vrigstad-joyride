// The crowd drawn as a handful of instanced meshes (#859), with ?lab=instanced-crowd: one for each part of the body
// plan and each slot of the look it's painted in, and one for the blob shadows, shared by everyone on their feet, so a
// crowd of 42 is 8 draw calls rather than about 7 each. Each person's colours are the instances' colours, over white
// boxes. The toon style's per-mesh ink lines can't follow instances, so only the ink pass (ink-pass.ts, drawn with the WebGPU renderer)
// outlines them. Someone the weapons lab or the ragdolls need a model of their own for is drawn apart, by
// pedestrian-meshes.ts.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import type { Look } from '#game/pedestrians';
import { col } from '#world/three-legacy';
import { INK_FLAG } from './ink-flag';
import { type BodyPartName, type BodyPlan, LookSlot, type Paint, paintedBoxes, SKIN } from './person-body';

// every slot white, so a box takes its instance's colour as it is
const WHITE: Paint = { shirt: '#ffffff', pants: '#ffffff', hair: '#ffffff', skin: '#ffffff' };
// the blob under a person, as models.ts's blob() puts it: this wide and long (m) and this far above the ground
const BLOB_W_M = 0.9,
  BLOB_L_M = 0.9,
  BLOB_Y_M = 0.06;

/** Where and how to draw one person: their place (m), the way they face (rad), their size and the turn of each part. */
export interface CrowdPose {
  x: number;
  y: number;
  z: number;
  h: number;
  scale: number;
  look: Look;
  /** how far a part is turned about its pivot's x axis (rad): a leg's swing. Parts it doesn't name hang straight */
  turn(part: BodyPartName): number;
}

/** What the instanced crowd is drawn with. */
export interface InstancedCrowdDeps {
  scene: Pick<THREE.Scene, 'add'>;
  plan: BodyPlan;
  /** the most people drawn at once */
  max: number;
  /** the page's paint material: the crowd draws with a copy of its own, so WebGL doesn't switch programs between the
   * instanced pieces and the box meshes, and frees that copy on dispose */
  material: THREE.Material;
  /** builds one geometry from boxes, as models.ts's boxGeo does */
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  blob: { geometry: THREE.BufferGeometry; material: THREE.Material };
}

/** One instanced mesh: a part's boxes in one slot of the look. */
interface Piece {
  mesh: THREE.InstancedMesh;
  part: BodyPartName;
  pivot: THREE.Vector3;
  slot: LookSlot;
}

const _person = new THREE.Matrix4(),
  _part = new THREE.Matrix4(),
  _turn = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);

/** Draws everyone on their feet with a few instanced meshes: begin, add each person, end, once a frame. */
export class InstancedCrowd {
  private readonly group = new THREE.Group();
  private readonly pieces: Piece[] = [];
  private readonly blobs: THREE.InstancedMesh;
  private readonly material: THREE.Material;
  private count = 0;
  private readonly max: number;
  // each colour converted once, as boxGeo converts a box's: a crowd draws the same few dozen every frame
  private readonly colours = new Map<string, THREE.Color>();
  private colour(hex: string): THREE.Color {
    let c = this.colours.get(hex);
    if (!c) {
      c = col(hex);
      this.colours.set(hex, c);
    }
    return c;
  }

  constructor({ scene, plan, max, material, boxGeo, blob }: InstancedCrowdDeps) {
    this.max = max;
    this.material = material.clone();
    for (const part of plan)
      for (const slot of Object.values(LookSlot)) {
        const boxes = part.boxes.filter(b => b[6] === slot);
        if (!boxes.length) continue;
        const geometry = boxGeo(paintedBoxes([{ ...part, boxes }], WHITE));
        const mesh = new THREE.InstancedMesh(geometry, this.material, max);
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
        // the crowd stands around the player; one bounding sphere for everyone would be judged anew every frame
        mesh.frustumCulled = false;
        mesh.name = `crowd ${part.name} ${slot}`;
        this.group.add(mesh);
        this.pieces.push({ mesh, part: part.name, pivot: new THREE.Vector3(...part.pivot), slot });
      }
    this.blobs = new THREE.InstancedMesh(blob.geometry, blob.material, max);
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = 3; // as a blob is drawn: after what it lies on
    this.blobs.name = 'crowd blobs';
    this.group.add(this.blobs);
    this.group.name = 'instanced crowd';
    this.group.userData[INK_FLAG] = true; // inked, as personParts' people are, by the ink pass
    scene.add(this.group);
    this.end();
  }

  /** Starts a frame's crowd: nobody is drawn until they're added. */
  begin() {
    this.count = 0;
  }

  /** Draws one more person this frame, and returns their place in it for hide; anyone past the most isn't drawn (-1). */
  add(pose: CrowdPose): number {
    if (this.count >= this.max) return -1;
    const i = this.count++;
    _q.setFromAxisAngle(UP, -pose.h);
    _person.compose(_p.set(pose.x, pose.y, pose.z), _q, _s.setScalar(pose.scale));
    for (const { mesh, part, pivot, slot } of this.pieces) {
      _part.makeTranslation(pivot);
      const turn = pose.turn(part);
      if (turn) _part.multiply(_turn.makeRotationX(turn));
      mesh.setMatrixAt(i, _part.premultiply(_person));
      mesh.setColorAt(i, this.colour(slot === LookSlot.SKIN ? SKIN : pose.look[slot]));
    }
    _part.makeScale(BLOB_W_M, 1, BLOB_L_M).setPosition(0, BLOB_Y_M, 0);
    this.blobs.setMatrixAt(i, _part.premultiply(_person));
    return i;
  }

  /**
   * Takes person `i` (add's) out of this frame's crowd, after end: someone who got a model of their own once the crowd
   * was drawn, who would otherwise be drawn twice for a frame.
   */
  hide(i: number) {
    if (i < 0 || i >= this.count) return;
    _part.makeScale(0, 0, 0);
    for (const { mesh } of this.pieces) {
      mesh.setMatrixAt(i, _part);
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.blobs.setMatrixAt(i, _part);
    this.blobs.instanceMatrix.needsUpdate = true;
  }

  /** Ends a frame's crowd: draws the people added since begin. */
  end() {
    for (const { mesh } of this.pieces) {
      mesh.count = this.count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this.blobs.count = this.count;
    this.blobs.instanceMatrix.needsUpdate = true;
  }

  /** How many draw calls the crowd costs, however many people are in it. */
  get draws() {
    return this.pieces.length + 1;
  }

  dispose() {
    this.group.removeFromParent();
    for (const { mesh } of this.pieces) {
      mesh.geometry.dispose(); // made here
      mesh.dispose();
    }
    this.material.dispose(); // the crowd's own copy; the blob's geometry and material are the page's
    this.blobs.dispose();
  }
}
