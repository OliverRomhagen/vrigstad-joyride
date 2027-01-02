// Draws the cats (src/game/cats.ts, #49): a mesh for each cat in the colony, on the ground, mid-hop, or seated on a car,
// where it rides as a child of the car's mesh and so leans with its suspension. On the ground and mid-hop they are drawn
// between the game's last two steps, as the cars and the player are. Each has a skeleton its pose turns (cat-pose.ts), so
// it walks, sits and lashes its tail in one draw call. Reads the cats; never writes them.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { CAT_BONES, type CatCoat, catRig } from '#game/cat-coats';
import { PetMove, type Petting, petMoveS } from '#game/cat-petting';
import { CAT_HOP_S, CAT_SIZE_MIN, CAT_SIZE_SPREAD, type Cat, type CatCar, CatState, type Hop } from '#game/cats';
import { wrap } from '#world/math';
import { CatPose, type CatPoseInput } from './cat-pose';
import { bakeInkEdges } from './ink-edges';
import { HUG_AHEAD_M, HUG_PITCH_RAD, HUG_RIGHT_M, HUG_UP_M, hugLift } from './petting';
import type { Pose } from './smoothing';
import { INK_CREASE_DEG } from './toon-style';

type Point = { x: number; z: number };

const BLOB_Y_M = 0.06; // a blob shadow's height above what it lies on (render/models.ts)
const HOP_ARC_M = 0.7, // how far a hop rises above the straight line from where it starts to where it lands, at its middle (m)
  POUNCE_ARC_M = 0.25; // and a pounce along the ground, at the feather on your wand (cat-wand.ts): low and quick
const UP_OR_DOWN_M = 0.2; // a hop that starts or ends this much higher than the other end is onto or off a car
const COWER_SQUASH = 0.3, // a cowering cat is this share of its height lower (cats.ts, scared of a dog), as it is under a car
  COWER_EASE = 8; // crouching or getting up at this rate (per s)
const VERTS_PER_BOX = 36; // boxGeo's boxes aren't indexed: 6 faces of 2 triangles
// how far past its standing self a cat can reach as it poses (a leap, a puffed tail): its bounds, for culling, are this
// much larger than the standing cat's, as they're worked out once rather than from its pose every frame
const POSE_REACH = 1.4;
const HUG_DROP_S = 0.25; // a hugged cat a step calls off is put down this quickly, not dropped in a frame (s)

/** What building a cat's mesh needs: the shared box geometry, the paint and a blob shadow. */
export type CatMeshMaker = {
  geoCache: Record<string, THREE.BufferGeometry>;
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material;
  blob(parent: THREE.Object3D, w: number, l: number): THREE.Object3D;
};

// a coat's geometry, each vertex bound wholly to the bone its box follows
function skinnedGeo(c: CatCoat, g: CatMeshMaker) {
  const { parts, bones } = catRig(c),
    geo = g.boxGeo(parts),
    n = geo.getAttribute('position')?.count ?? 0,
    index = new Uint16Array(n * 4),
    weight = new Float32Array(n * 4);
  // every box must come out as one box's vertices, or each would follow another box's bone: say so rather than draw that
  if (n > 0 && n !== parts.length * VERTS_PER_BOX)
    throw new Error(`cat geometry has ${n} vertices, not ${VERTS_PER_BOX} for each of its ${parts.length} boxes`);
  for (let v = 0; v < n; v++) {
    index[v * 4] = bones[Math.floor(v / VERTS_PER_BOX)] ?? 0;
    weight[v * 4] = 1;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
  // the ink edges baked now, with the coat, not when a cat of it first rides a car (#1959): baked then, the coat's shared
  // geometry changed mid-game and every cat in it had its shader built again that frame. Each box follows one bone whole,
  // so a crease in the standing pose is one in every pose, and the boxes aren't indexed, so the skin stays in step.
  // A cat on the ground isn't inked: the pass draws its edges times its ink kind, none, so they don't show (#1648)
  if (n > 0) bakeInkEdges(geo, INK_CREASE_DEG);
  return geo;
}

/**
 * A cat in coat `c` (one of CAT_COATS), `scale` times its parts' size, with its soft shadow and its skeleton, standing:
 * how the colony's cats are drawn, and the wiki's cat. `scale` defaults to the middle of the strays' sizes. Each coat's
 * geometry is built once, in geoCache, and shared by every cat in that coat; each cat has bones of its own.
 */
export function catMesh(c: CatCoat, g: CatMeshMaker, scale = CAT_SIZE_MIN + CAT_SIZE_SPREAD / 2) {
  const key = 'cat-' + c.id;
  g.geoCache[key] ||= skinnedGeo(c, g);
  // no real shadow: the blob below grounds it, and a caster per cat costs a shadow draw call (#239)
  const mesh = new THREE.SkinnedMesh(g.geoCache[key], g.paintMat),
    shadow = g.blob(mesh, 0.32, 0.55), // its first child
    bones = CAT_BONES.map(() => new THREE.Bone());
  CAT_BONES.forEach(({ at, parent }, i) => {
    const up = CAT_BONES[parent]?.at ?? [0, 0, 0]; // a bone is placed from the one it hangs from
    bones[i].position.set(at[0] - up[0], at[1] - up[1], at[2] - up[2]);
    (parent < 0 ? mesh : bones[parent]).add(bones[i]);
  });
  mesh.updateMatrixWorld(true); // bound standing, at the mesh's own size: its scale and crouch then apply on top
  mesh.bind(new THREE.Skeleton(bones));
  if (mesh.geometry.getAttribute('position')?.count) {
    mesh.computeBoundingSphere();
    mesh.boundingSphere!.radius *= POSE_REACH;
  }
  mesh.rotation.order = 'YXZ';
  mesh.scale.setScalar(scale);
  return Object.assign(mesh, { shadow, bones });
}

/** Where to draw the cats between the game's last two steps. */
export interface CatsBetween {
  /** writes where to draw cat `k` into `out`, between where it was before the last step and where it is */
  pose(k: Cat, out: Pose): void;
  /** how far the frame is drawn behind the last step (s): a hop is drawn this much short of where it has got */
  behindS: number;
}

/** Draws each cat where its last step left it. */
const AT_LAST_STEP: CatsBetween = {
  pose: (k, out) => {
    out.x = k.x;
    out.z = k.z;
    out.h = k.h;
  },
  behindS: 0,
};

/** What the cat meshes read from the rest of the game. */
export interface CatMeshDeps extends CatMeshMaker {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  colony: {
    readonly cats: readonly Cat[];
    readonly wand: { readonly cat: Cat; readonly toy: Point } | null;
    readonly petting: Petting | null;
  };
  /** the mesh a car is drawn with, which a riding cat sits on */
  carMesh(c: CatCar): THREE.Object3D;
  /** where you are: a cat close by turns its head to you; and which way you face, to hold a hugged one over your shoulder */
  readonly player: { readonly x: number; readonly z: number; readonly h: number };
  /** how big you are drawn, 1 for the box person: a smaller character (?character=lillebror) holds a hugged cat lower */
  playerSize(): number;
}

/** One cat's mesh, and what drawing it remembers between frames. */
interface Drawn {
  mesh: THREE.SkinnedMesh;
  shadow: THREE.Object3D; // its blob, a child of the mesh, held on the ground while it hops
  pose: CatPose;
  crouch: number; // how far down it is crouched, as a share of its height, easing as it cowers and gets up
  hop: Hop | null; // the hop `from` is the start of
  from: THREE.Vector3; // where that hop starts, as drawn (m)
  held: number; // how far up in your arms it is drawn, 0 to 1: the hug's lift, eased down once a step calls it off
  heldAt: THREE.Vector3; // where it was last held, over your shoulder (m), and the way it faced there (rad)
  heldH: number;
}

const _to = new THREE.Vector3(),
  _at: Pose = { x: 0, z: 0, h: 0 },
  _pet: NonNullable<CatPoseInput['pet']> = { move: PetMove.STROKE, s: 0, lift: 0 },
  _input: CatPoseInput = { player: { x: 0, z: 0 }, hopP: null, toy: null, pet: null };

/** Keeps a mesh for each cat in the colony, and puts it where its cat is. */
export class CatMeshes {
  private readonly g: CatMeshDeps;
  private readonly drawn = new Map<Cat, Drawn>();

  constructor(g: CatMeshDeps) {
    this.g = g;
  }

  // what the pose reads this frame, in one object kept for every cat
  private poseInput(k: Cat, hopP: number | null) {
    const { wand, petting } = this.g.colony;
    _input.player = this.g.player;
    _input.hopP = hopP;
    _input.toy = wand?.cat === k ? wand.toy : null;
    _input.pet = null;
    if (petting?.cat === k) {
      _pet.move = petting.move;
      _pet.s = petMoveS(petting);
      _pet.lift = hugLift(petting);
      _input.pet = _pet;
    }
    return _input;
  }

  /** The mesh cat `k` is drawn with, once it has been drawn, while it is in the world. */
  meshOf(k: Cat): THREE.Object3D | undefined {
    return this.drawn.get(k)?.mesh;
  }

  /** Call after the cats' update, and after the cars are placed: a riding cat sits on its car's mesh. */
  update(dt: number, between: CatsBetween = AT_LAST_STEP) {
    const { drawn } = this,
      { cats } = this.g.colony;
    for (const k of drawn.keys())
      if (!cats.includes(k)) {
        const { mesh, shadow } = drawn.get(k)!;
        mesh.removeFromParent(); // despawned, or sent home: a cat called back gets a new mesh
        // WebGPURenderer keeps a mesh's draw state, and its bones, until the mesh and its blob fire dispose; WebGLRenderer
        // keeps the bones in a texture of the skeleton's own. The geometry and the paint are shared
        mesh.dispose();
        shadow.dispose();
        mesh.skeleton.dispose();
        drawn.delete(k);
      }
    for (const k of cats) {
      let d = drawn.get(k),
        at = between;
      if (!d) {
        const mesh = catMesh(k.coat, this.g, k.size);
        d = {
          mesh,
          shadow: mesh.shadow,
          pose: new CatPose(mesh.bones),
          crouch: 0,
          hop: null,
          from: new THREE.Vector3(),
          held: 0,
          heldAt: new THREE.Vector3(),
          heldH: 0,
        };
        drawn.set(k, d);
        at = AT_LAST_STEP; // drawn first where it is: a called cat isn't swept from where it was sent home
      }
      this.draw(k, d, dt, at);
    }
  }

  private draw(k: Cat, d: Drawn, dt: number, between: CatsBetween) {
    const { scene, groundAt, carMesh } = this.g,
      { mesh, shadow } = d;
    shadow.visible = true; // but held in your arms (hold)
    if (k.ride && k.seat) {
      const S = k.seat,
        car = carMesh(k.ride);
      if (mesh.parent !== car) car.add(mesh);
      mesh.position.set(S.x, S.y, S.z);
      mesh.rotation.set(0, S.ry, 0); // upright: its pose sits it, as on the ground
      mesh.visible = !S.inside; // on the back seat it is hidden: the car glass isn't see-through
      shadow.position.y = BLOB_Y_M;
      d.hop = null;
      d.held = 0; // a hug called off as it boarded is over: it's placed on the seat, not eased down from your arms
      this.crouch(k, d, 0);
      d.pose.update(k, dt, this.poseInput(k, null));
      return;
    }
    const H = k.hop;
    if (H && d.hop !== H) {
      // a new hop starts where the cat is drawn: off a car, where it sat on the car's mesh
      d.hop = H;
      if (mesh.parent && mesh.parent !== scene) mesh.getWorldPosition(d.from);
      else if (d.held > 0)
        d.from.copy(mesh.position); // or in your arms, from a hug called off as it hops
      else d.from.set(H.x0, groundAt(H.x0, H.z0), H.z0);
    }
    if (mesh.parent !== scene) scene.add(mesh);
    mesh.visible = true;
    between.pose(k, _at);
    if (H) {
      d.held = 0; // the hop places it, so it lands where it hops to, not back where you held it
      if (H.onto)
        carMesh(H.onto).localToWorld(_to.set(H.seat.x, H.seat.y, H.seat.z)); // follows the flak if the EPA rolls
      else _to.set(H.tx, groundAt(H.tx, H.tz), H.tz);
      const p = Math.max(0, H.p - between.behindS / CAT_HOP_S),
        { from } = d,
        x = from.x + (_to.x - from.x) * p,
        z = from.z + (_to.z - from.z) * p,
        arc = H.up > 0 ? H.up : H.onto || Math.abs(from.y - _to.y) > UP_OR_DOWN_M ? HOP_ARC_M : POUNCE_ARC_M, // a leap at the wand's feather as high as it goes
        y = from.y + (_to.y - from.y) * p + Math.sin(p * Math.PI) * arc;
      mesh.position.set(x, y, z);
      this.crouch(k, d, 0);
      d.pose.update(k, dt, this.poseInput(k, p));
      mesh.rotation.set(0, -k.h, 0); // turned at once as it takes off, as the rules turn it: not swept from before a ride
      // the blob stays on the ground below, not under the cat's belly; in the cat's own scale, as it's a child of the mesh
      shadow.position.y = (BLOB_Y_M + groundAt(x, z) - y) / mesh.scale.y;
      return;
    }
    d.hop = null;
    shadow.position.y = BLOB_Y_M;
    mesh.position.set(_at.x, groundAt(_at.x, _at.z), _at.z); // its steps bob its body, in its pose
    const cowering =
      (k.state === CatState.COWER || k.state === CatState.UNDER || k.state === CatState.FREEZE) && !k.speed; // behind you, under a car, or startled
    this.crouch(k, d, d.crouch + ((cowering ? COWER_SQUASH : 0) - d.crouch) * Math.min(1, dt * COWER_EASE));
    mesh.rotation.set(0, -_at.h, 0);
    const input = this.poseInput(k, null);
    if (input.pet) {
      d.held = input.pet.lift;
      if (d.held > 0) this.holdSpot(d);
    } else d.held = Math.max(0, d.held - dt / HUG_DROP_S); // a step called the hug off: put down where it was held
    if (d.held > 0) this.hold(d, d.held, _at.h);
    d.pose.update(k, dt, input);
  }

  // where a hugged cat is held: over your shoulder, from where you stand (you stand still for the hug), at your drawn size
  private holdSpot(d: Drawn) {
    const { player, groundAt } = this.g,
      size = this.g.playerSize(),
      sh = Math.sin(player.h),
      ch = Math.cos(player.h);
    d.heldAt.set(
      player.x + (sh * HUG_AHEAD_M + ch * HUG_RIGHT_M) * size,
      groundAt(player.x, player.z) + HUG_UP_M * size,
      player.z + (-ch * HUG_AHEAD_M + sh * HUG_RIGHT_M) * size,
    );
    d.heldH = player.h + Math.PI; // facing back past you
  }

  // a hugged cat (#2670), `lift` of the way from the ground to where it is held, tipped up as it goes, facing back past you
  // as it faced you on the ground; its blob hidden
  private hold(d: Drawn, lift: number, h: number) {
    const { mesh, shadow, heldAt } = d,
      turn = h + wrap(d.heldH - h) * lift;
    mesh.position.lerp(heldAt, lift);
    mesh.rotation.set(HUG_PITCH_RAD * lift, -turn, 0); // 'YXZ': tipped up about its own side, whichever way it faces
    shadow.visible = false; // a child of the tipped mesh, it would lie tilted beside you; yours is under you both
  }

  // squashes the cat down by `crouch` of its height; 0 stands it at its own size
  private crouch(k: Cat, d: Drawn, crouch: number) {
    d.crouch = crouch;
    d.mesh.scale.set(k.size, k.size * (1 - crouch), k.size);
  }
}
