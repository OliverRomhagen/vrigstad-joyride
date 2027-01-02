// The crowd drawn as a handful of instanced meshes (#859), with the WebGPU renderer: one for each part of the body
// plan and each slot of the look it's painted in, and one for the blob shadows, shared by everyone on their feet, so a
// crowd of 42 is 8 draw calls rather than about 7 each. Each person's colours are the instances' colours, over white
// boxes. The toon style's per-mesh ink lines can't follow instances, so only the ink pass (ink-pass.ts, drawn with the WebGPU renderer)
// outlines them. Someone the weapons or the ragdolls need a model of their own for is drawn apart, by
// pedestrian-meshes.ts.
import * as THREE from 'three';
import { type Look, SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { ColourCache } from '#world/three-legacy';
import { INK_FLAG } from './ink-flag';
import { type BodyPartName, type BodyPlan, LookSlot, type Paint, paintedBoxes } from './person-body';
import { uploadAlso, uploadFirst } from './upload-range';

// every slot white, so a box takes its instance's colour as it is
const WHITE: Paint = { shirt: '#ffffff', pants: '#ffffff', hair: '#ffffff', skin: '#ffffff' };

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
  /**
   * lying down (#2602): how far the whole person is tipped back about their feet's x axis (rad, π/2 on their back, -π/2
   * on their front), then how far turned about the way they face, to lie along the ground's slope across them
   */
  tilt?: number;
  roll?: number;
}

/** What the instanced crowd is drawn with. */
export interface InstancedCrowdDeps {
  scene: Pick<THREE.Scene, 'add'>;
  plan: BodyPlan;
  /** the most people drawn at once */
  max: number;
  /**
   * the page's paint material: the crowd draws with a copy of its own, so baking the ink edges into the crowd's
   * geometries has three build only the copy's shaders again, not those of every mesh drawn with the page's paint. The
   * copy is freed on dispose
   */
  material: THREE.Material;
  /** builds one geometry from boxes, as models.ts's boxGeo does */
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  /** the blob shadow as models.ts's blobParts gives it: its plane, material, height (m), draw order and the size of a person's blob (m) */
  blob: {
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
    y: number;
    renderOrder: number;
    personBlobM: number;
  };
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
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3();

/** Draws everyone on their feet with a few instanced meshes: begin, add each person, end, once a frame. */
export class InstancedCrowd {
  private readonly group = new THREE.Group();
  private readonly pieces: Piece[] = [];
  private readonly blobs: THREE.InstancedMesh;
  private readonly material: THREE.Material;
  private count = 0;
  private readonly max: number;
  private readonly blobM: number; // a person's blob, this wide and long
  private readonly blobY: number; // and this far above the ground (m)
  // each colour converted once, as boxGeo converts a box's: a crowd draws the same few dozen every frame
  private readonly colours = new ColourCache();

  constructor({ scene, plan, max, material, boxGeo, blob }: InstancedCrowdDeps) {
    this.max = max;
    this.blobM = blob.personBlobM;
    this.blobY = blob.y;
    this.material = material.clone();
    for (const part of plan)
      for (const slot of Object.values(LookSlot)) {
        const boxes = part.boxes.filter(b => b[6] === slot);
        if (!boxes.length) continue;
        const geometry = boxGeo(paintedBoxes([{ ...part, boxes }], WHITE));
        const mesh = new THREE.InstancedMesh(geometry, this.material, max);
        // both written anew every frame, and uploaded once a frame by their version: not marked dynamic, which three's
        // WebGPU renderer uploads again on every draw call, the ink pass's included
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
        // the crowd stands around the player; one bounding sphere for everyone would be judged anew every frame
        mesh.frustumCulled = false;
        mesh.name = `crowd ${part.name} ${slot}`;
        this.group.add(mesh);
        this.pieces.push({ mesh, part: part.name, pivot: new THREE.Vector3(...part.pivot), slot });
      }
    this.blobs = new THREE.InstancedMesh(blob.geometry, blob.material, max);
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = blob.renderOrder;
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

  /**
   * Draws one more person this frame, and returns their place in it for hide; past the most, -1, and they aren't drawn:
   * the caller gives them a model of their own.
   */
  add(pose: CrowdPose): number {
    if (this.count >= this.max) return -1;
    const i = this.count++,
      tilt = pose.tilt ?? 0;
    // turned to face their way, then across, then tipped: Y, Z, X
    _q.setFromEuler(_e.set(tilt, -pose.h, pose.roll ?? 0, 'YZX'));
    _person.compose(_p.set(pose.x, pose.y, pose.z), _q, _s.setScalar(pose.scale));
    for (const { mesh, part, pivot, slot } of this.pieces) {
      _part.makeTranslation(pivot);
      const turn = pose.turn(part);
      if (turn) _part.multiply(_turn.makeRotationX(turn));
      mesh.setMatrixAt(i, _part.premultiply(_person));
      mesh.setColorAt(i, this.colours.get(slot === LookSlot.SKIN ? SKIN : pose.look[slot]));
    }
    // lying down, their towel is what's under them: a blob tipped with them would stand on end
    if (tilt) _part.makeScale(0, 0, 0);
    else _part.makeScale(this.blobM, 1, this.blobM).setPosition(0, this.blobY, 0).premultiply(_person);
    this.blobs.setMatrixAt(i, _part);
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
      uploadAlso(mesh.instanceMatrix, i * 16, 16);
    }
    this.blobs.setMatrixAt(i, _part);
    uploadAlso(this.blobs.instanceMatrix, i * 16, 16);
  }

  /** Ends a frame's crowd: draws the people added since begin, uploading only their slots, not the whole buffers. */
  end() {
    const n = this.count;
    for (const { mesh } of this.pieces) {
      mesh.count = n;
      uploadFirst(mesh.instanceMatrix, n * 16);
      if (mesh.instanceColor) uploadFirst(mesh.instanceColor, n * 3);
    }
    this.blobs.count = n;
    uploadFirst(this.blobs.instanceMatrix, n * 16);
    this.group.visible = n > 0; // no draw calls for a crowd nobody is in: the bathers' away from the beach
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
    // the crowd's own copy, and with it the toon style's copy of it, which ToonStyle frees when its source is disposed;
    // the blob's geometry and material are the page's
    this.material.dispose();
    this.blobs.dispose();
  }
}
