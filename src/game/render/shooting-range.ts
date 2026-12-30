// The shooting range by Stockarydsvägen, drawn (#545): the pavilion, the bank, the firing line and the
// targets, which follow their bodies in the physics world as they fall and stand up again, and the moving targets on
// their rails, and the boards lit gold in a round at the range (../sim/shooting-gallery.ts). Reads the physics world,
// never writes it. The layout is in ../sim/shooting-range.ts.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import type { PhysicsWorld, PropPose } from '#game/sim/physics-world';
import {
  type BoardRings,
  boardRings,
  FIRING_LINE_HALF_M,
  groundOnRange,
  MOOSE,
  MOOSE_RINGS,
  MOVING_TARGETS,
  MoverKind,
  PAVILION,
  PAVILION_DOOR_WALLS,
  RANGE_X,
  RANGE_YAW,
  RANGE_Z,
  RING_SHARES,
  rangeTargets,
  roofBox,
  SLIDER_BOARD_M,
  SLIDER_HEIGHT_M,
  TARGET,
} from '#game/sim/shooting-range';
import { col } from '#world/three-legacy';

const FALU = '#8b2a1e', // the red of a Swedish timbered house
  TRIM = '#ece5d3',
  ROOF = '#2e2b29',
  BOARDS = '#a07a4e', // the floor and the shooting bench, untreated pine
  WHITE = '#f4f1e8',
  BLACK = '#1d1d1d',
  RED = '#c4372b',
  MOOSE_BROWN = '#715743', // painted as the real running-moose targets are: a dark moose, its rings on the shoulder
  RAIL = '#3b3936',
  LIT_GOLD = '#f2c230'; // a lit board's face in a round: the HUD's gold
/** the colours of the rings, outermost first, as RING_SHARES */
const RING_COLOURS = [BLACK, WHITE, BLACK, RED] as const;
/** each ring lies this far proud of the one under it, the first of the board's face, on a board up to 100 m off (m) */
const RING_LAYER_M = 0.002;
/**
 * The ring layer of a board `distanceM` down the lanes (m): further than 100 m it grows with the square of the distance,
 * as the depth buffer's step does, so a far board's gold face keeps the margin a board at 100 m has and doesn't flicker
 * through the white
 */
const ringLayerM = (distanceM: number) => RING_LAYER_M * Math.max(1, distanceM / 100) ** 2;
/**
 * A lit board's gold face stands half a ring's layer proud of the board's own: under the first ring, so the rings show
 * on the gold. It reaches past the board's edges by as much, so no white shows round it
 */
const litProudM = (layerM: number) => layerM / 2;
/** the moose's lit face: a square on its shoulder behind the rings, a little shorter than its body is deep (m) */
const MOOSE_LIT_M = 0.78;
/** how far each rail reaches past the end of its mover's track, and its size across and up (m) */
const RAIL_PAST_M = 1,
  RAIL_M = 0.12;

const _pose: PropPose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };

export interface ShootingRangeMeshDeps {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material;
  world: Pick<PhysicsWorld, 'drawnPose' | 'isLoose' | 'isAwake'>;
  /** the targets' indices in the physics world's props, in the order of rangeTargets() */
  targets: readonly number[];
  /** the moving targets' indices in the physics world's props, in the order of MOVING_TARGETS */
  movers: readonly number[];
}

export class ShootingRangeMeshes {
  private readonly g: ShootingRangeMeshDeps;
  private readonly targetMeshes: THREE.Mesh[] = [];
  /** whether each target was loose when it was last drawn, null before the first time */
  private readonly targetLooseWhenDrawn: (boolean | null)[] = [];
  private readonly looseByMover: boolean[] = []; // whether each mover was down last frame, to wipe it as it stands
  private readonly targetAwakeWhenDrawn: boolean[] = [];
  private readonly moverMeshes: THREE.Mesh[] = [];
  /**
   * each board's gold face, the standing ones then the moving ones, a child of its model; shown while it's lit. Unlit
   * and without fog, so a board far off or in shade still glows
   */
  private readonly litFaces: THREE.Mesh[] = [];

  constructor(g: ShootingRangeMeshDeps) {
    this.g = g;
    const { scene, groundAt, boxGeo, paintMat } = g,
      onRange = groundOnRange(groundAt);
    // the range's fixed parts are laid out in its frame (x across the lanes, z down them) and turned with it as one
    const site = new THREE.Group();
    site.position.set(RANGE_X, 0, RANGE_Z);
    site.rotation.y = RANGE_YAW;
    scene.add(site);
    const place = (parts: BoxPart[], acrossM: number, downM: number, shadow: boolean) => {
      const m = new THREE.Mesh(boxGeo(parts), paintMat);
      m.position.set(acrossM, onRange(acrossM, downM), downM);
      m.castShadow = shadow;
      m.receiveShadow = true;
      site.add(m);
    };
    place(pavilion(), PAVILION.acrossM, PAVILION.downM, true);
    // the firing line, as one mesh in 2 m pieces that follow the ground: one strip across the lanes would sink into a
    // slope at one end
    const lineY = onRange(0, 0),
      lineHalf = FIRING_LINE_HALF_M,
      line: BoxPart[] = [];
    for (let dx = -lineHalf + 1; dx < lineHalf; dx += 2)
      line.push([2, 0.04, 0.12, dx, onRange(dx, 0) - lineY + 0.02, 0, WHITE]);
    place(line, 0, 0, false);
    const litMat = new THREE.MeshBasicMaterial({ color: col(LIT_GOLD), fog: false, toneMapped: false }),
      t = TARGET,
      // a board's gold face, `boardM` square and as much proud of it all round, under rings `layerM` apart
      boardFace = (boardM: number, layerM = RING_LAYER_M) => {
        const proud = 2 * litProudM(layerM);
        return new THREE.BoxGeometry(boardM + proud, boardM + proud, t.boardThickM + proud);
      },
      sliderFace = boardFace(SLIDER_BOARD_M),
      mooseFace = new THREE.BoxGeometry(MOOSE_LIT_M, MOOSE_LIT_M, t.boardThickM + 2 * litProudM(RING_LAYER_M));
    // a gold face on board `m`, about its middle as its model is: behind its rings, on its board or the moose's shoulder
    const litFace = (m: THREE.Mesh, faceGeo: THREE.BufferGeometry, rings: BoardRings) => {
      const face = new THREE.Mesh(faceGeo, litMat);
      face.position.set(rings.xM, rings.yM, 0);
      face.visible = false;
      m.add(face);
      this.litFaces.push(face);
    };
    // one model and one gold face for each size of board: the far boards are bigger (boardSizeM)
    const targetGeoByBoard = new Map<number, THREE.BufferGeometry>(),
      targetFaceByBoard = new Map<number, THREE.BufferGeometry>(),
      boards = rangeTargets();
    for (const [k] of g.targets.entries()) {
      const { boardM, heightM, distanceM } = boards[k]!,
        layerM = ringLayerM(distanceM);
      const geo = targetGeoByBoard.get(boardM) ?? boxGeo(target(heightM, boardM, layerM)),
        face = targetFaceByBoard.get(boardM) ?? boardFace(boardM, layerM);
      targetGeoByBoard.set(boardM, geo);
      targetFaceByBoard.set(boardM, face);
      const m = new THREE.Mesh(geo, paintMat);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
      this.targetMeshes.push(m);
      this.targetLooseWhenDrawn.push(null);
      this.targetAwakeWhenDrawn.push(false);
      litFace(m, face, boardRings(heightM, boardM));
    }
    // the moving targets, and the rails they run on, low at their feet, each in 2 m pieces that follow the ground
    const sliderGeo = boxGeo(target(SLIDER_HEIGHT_M, SLIDER_BOARD_M)),
      mooseGeo = boxGeo(moose());
    for (const m of MOVING_TARGETS) {
      const mesh = new THREE.Mesh(m.kind === MoverKind.MOOSE ? mooseGeo : sliderGeo, paintMat);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      this.moverMeshes.push(mesh);
      if (m.kind === MoverKind.MOOSE) litFace(mesh, mooseFace, MOOSE_RINGS);
      else litFace(mesh, sliderFace, boardRings(SLIDER_HEIGHT_M, SLIDER_BOARD_M));
      const down = m.distanceM,
        x0 = m.fromM - RAIL_PAST_M,
        x1 = m.toM + RAIL_PAST_M,
        count = Math.ceil((x1 - x0) / 2),
        piece = (x1 - x0) / count,
        y0 = onRange(x0, down),
        rail: BoxPart[] = [];
      for (let n = 0; n < count; n++) {
        const dx = (n + 0.5) * piece;
        rail.push([piece, RAIL_M, RAIL_M, dx, onRange(x0 + dx, down) - y0 + RAIL_M / 2 - 0.04, 0, RAIL]);
      }
      place(rail, x0, down, false);
    }
  }

  /** The model of the target that is prop `i` in the physics world, standing or moving; null for any other prop. */
  meshOf(i: number): THREE.Object3D | null {
    const k = this.g.targets.indexOf(i);
    if (k >= 0) return this.targetMeshes[k];
    const m = this.g.movers.indexOf(i);
    return m >= 0 ? this.moverMeshes[m] : null;
  }

  /** Lights board `k` gold, or puts it out: the standing boards first, then the moving ones (../sim/shooting-gallery.ts). */
  light(k: number, on: boolean) {
    const face = this.litFaces[k];
    if (!face || face.visible === on) return;
    face.visible = on;
    // a board lights clean, so the marks of earlier shots never sit on the one you're asked to shoot
    const standing = this.targetMeshes.length;
    if (on) this.wipeModel(k < standing ? this.targetMeshes[k] : this.moverMeshes[k - standing]);
  }

  /** Takes every mark off the boards: whatever a shot stuck to a model, which is all but its gold face. */
  wipe() {
    for (const m of [...this.targetMeshes, ...this.moverMeshes]) this.wipeModel(m);
  }

  private wipeModel(m: THREE.Object3D | undefined) {
    for (const child of [...(m?.children ?? [])])
      if (!this.litFaces.includes(child as THREE.Mesh)) child.removeFromParent();
  }

  /**
   * Puts each target's model where its body is, while it falls or settles, and once when it's knocked or back on its
   * stand. One that stands, or lies still, keeps its place. `alpha`: how far the frame is into the next step (PhysicsWorld.drawnPose).
   */
  update(alpha: number) {
    const { world, targets } = this.g;
    for (let k = 0; k < targets.length; k++) {
      const loose = world.isLoose(targets[k]);
      const awake = world.isAwake(targets[k]);
      // drawn while it moves, once when it's knocked or back on its stand, and once more as it falls asleep: the last
      // frame drew it blended, a little short of where it rests
      if (loose === this.targetLooseWhenDrawn[k] && !awake && !this.targetAwakeWhenDrawn[k]) continue;
      // back on its stand, it's a fresh board: the marks of the shots that knocked it go, so none piles up
      if (this.targetLooseWhenDrawn[k] && !loose) this.wipeModel(this.targetMeshes[k]);
      this.targetLooseWhenDrawn[k] = loose;
      this.targetAwakeWhenDrawn[k] = awake;
      const p = world.drawnPose(targets[k], alpha, _pose),
        m = this.targetMeshes[k];
      m.position.set(p.x, p.y, p.z);
      m.quaternion.set(p.qx, p.qy, p.qz, p.qw);
    }
    // the movers move while they stand, so they're drawn every frame: where the world has them, which is where a shot
    // meets them
    const { movers } = this.g;
    for (let k = 0; k < movers.length; k++) {
      const p = world.drawnPose(movers[k], alpha, _pose),
        m = this.moverMeshes[k],
        loose = world.isLoose(movers[k]);
      if (this.looseByMover[k] && !loose) this.wipeModel(m); // a fresh board once it's back up, as above
      this.looseByMover[k] = loose;
      m.position.set(p.x, p.y, p.z);
      m.quaternion.set(p.qx, p.qy, p.qz, p.qw);
    }
  }
}

/**
 * A target about its middle, as its body is: a post with a board `boardM` square at the top, `heightM` to the board's
 * top, square rings on both faces.
 */
function target(heightM = TARGET.heightM, boardM = TARGET.boardM, layerM = RING_LAYER_M): BoxPart[] {
  const t = TARGET,
    half = heightM / 2,
    postH = heightM - boardM,
    at = boardRings(heightM, boardM);
  const parts: BoxPart[] = [
    [t.postM, postH, t.postM, 0, -half + postH / 2, 0, BOARDS],
    [boardM, boardM, t.boardThickM, 0, at.yM, 0, WHITE],
  ];
  rings(parts, at, t.boardThickM / 2, layerM);
  return parts;
}

/**
 * The rings at `at`, each a square laid `layer` proud of the one under it, on both faces, `face` out from the middle.
 */
function rings(parts: BoxPart[], at: BoardRings, face: number, layer = RING_LAYER_M) {
  RING_SHARES.forEach((share, n) => {
    const z = face + layer * (n + 1),
      s = share * at.sizeM;
    parts.push([s, s, layer, at.xM, at.yM, z, RING_COLOURS[n]], [s, s, layer, at.xM, at.yM, -z, RING_COLOURS[n]]);
  });
}

/**
 * The running moose about its middle, as its body is: the silhouette's boxes (MOOSE), its post under them, and the
 * rings on its shoulder, on both faces, as on the real targets.
 */
function moose(): BoxPart[] {
  const o = MOOSE,
    half = o.heightM / 2,
    thick = TARGET.boardThickM,
    body = o.parts[0],
    bellyY = body.y - body.h / 2;
  // the post, drawn below the belly only: one drawn behind the board's face as well shows through it far off
  const parts: BoxPart[] = [[o.postM, bellyY, thick / 2, 0, bellyY / 2 - half, 0, BOARDS]];
  for (const p of o.parts) parts.push([p.w, p.h, thick, p.x, p.y - half, 0, MOOSE_BROWN]);
  rings(parts, MOOSE_RINGS, thick / 2); // over the heart, behind the front legs
  return parts;
}

/** The pavilion about its middle at ground level: a floor, three walls and a roof, open down the lanes, to the north-east, with a bench. Its banner is drawn with the grounds (range-grounds.ts). */
function pavilion(): BoxPart[] {
  const p = PAVILION,
    w = p.widthM,
    d = p.depthM,
    h = p.heightM,
    wall = p.wallM,
    roof = roofBox();
  return [
    [w, p.floorM, d, 0, p.floorM / 2, 0, BOARDS],
    [w, h, wall, 0, h / 2, -d / 2, FALU],
    [wall, h, d, -w / 2, h / 2, 0, FALU],
    // the side nearest the firing line, either side of its doorway, and over it
    ...PAVILION_DOOR_WALLS.map((s): BoxPart => [wall, h, s.toM - s.fromM, w / 2, h / 2, (s.fromM + s.toM) / 2, FALU]),
    [
      wall,
      h - p.doorHeightM,
      p.doorToM - p.doorFromM,
      w / 2,
      (h + p.doorHeightM) / 2,
      (p.doorFromM + p.doorToM) / 2,
      FALU,
    ],
    // white corner boards, as on any falu-red house
    [0.2, h, 0.2, -w / 2, h / 2, d / 2, TRIM],
    [0.2, h, 0.2, w / 2, h / 2, d / 2, TRIM],
    [0.2, h, 0.2, -w / 2, h / 2, -d / 2, TRIM],
    [0.2, h, 0.2, w / 2, h / 2, -d / 2, TRIM],
    [roof.widthM, roof.thickM, roof.depthM, 0, roof.y, roof.z, ROOF],
    // the shooting bench along the open side, on two legs
    [w - 1, 0.08, p.benchDepthM, 0, p.benchTopM - 0.04, d / 2 - p.benchInM, BOARDS],
    [0.1, p.benchTopM - 0.09, 0.5, -w / 2 + 1, (p.benchTopM - 0.09) / 2, d / 2 - p.benchInM, BOARDS],
    [0.1, p.benchTopM - 0.09, 0.5, w / 2 - 1, (p.benchTopM - 0.09) / 2, d / 2 - p.benchInM, BOARDS],
  ];
}
