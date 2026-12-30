// The training room (sim/arena-stages.ts TRAINING_ROOM), drawn while a track is laid in it: a battle simulator's floor
// out past the village, a grid on it to read distances by, a rail along each side of the track where its fence is, a
// line where you start, a stripe across the floor at each section's wake line (amber asleep, red live, green cleared,
// as arena.ts SectionState has it) and two tall beacons at the finish gate, red until every Halmgubbe is down. Reads
// the arena's RoomView, never writes it. Its own meshes, made the first time a track is laid and kept for the next.
import * as THREE from 'three';
import { type RoomView, SectionState } from '#game/arena';
import type { BoxPart } from '#game/box-part';
import { ROOM_FLOOR, ROOM_FLOOR_Y, TRAINING_ROOM } from '#game/sim/arena-stages';
import { col } from '#world/three-legacy';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';
import { INK_CREASE_DEG } from './toon-style';

/** the floor's colour and its grid's: a metre's line faint, every fifth stronger (sRGB, painted into the texture) */
const FLOOR = '#b4bcc4',
  LINE = '#c4cbd2',
  LINE_5 = '#d6dce2';
/** the grid's texture covers this many metres before it repeats, at this many pixels a metre */
const TILE_M = 5,
  PX_PER_M = 64;
/** the rails along the track's sides: their height and posts, every this many metres (m) */
const RAIL_H_M = 1,
  POST_EVERY_M = 5,
  RAIL = '#c9a43a',
  POST = '#3a3f46';
/** the stripes across the floor: how wide each is (m), and how far above the floor, so it never flickers into it (m) */
const STRIPE_M = 0.4,
  STRIPE_UP_M = 0.01,
  START = '#e8e8e8';
/** each section's stripe by its state */
const STRIPE_BY_STATE: Record<SectionState, string> = {
  [SectionState.ASLEEP]: '#d9a400',
  [SectionState.LIVE]: '#d8402f',
  [SectionState.CLEARED]: '#3fae5a',
};
/** the finish's beacons: east and west of the track's middle line (m), how tall (m), and their colour shut and open */
const BEACON_EAST_M = 7,
  BEACON_H_M = 6,
  BEACON_SHUT = '#d8402f',
  BEACON_OPEN = '#3fae5a';

function gridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = TILE_M * PX_PER_M,
    c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = FLOOR;
  ctx.fillRect(0, 0, size, size);
  for (let m = 0; m < TILE_M; m++) {
    ctx.fillStyle = m === 0 ? LINE_5 : LINE;
    const w = m === 0 ? 3 : 1;
    ctx.fillRect(m * PX_PER_M, 0, w, size);
    ctx.fillRect(0, m * PX_PER_M, size, w);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; // painted in sRGB colours: read as linear, it would show paler (#976)
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAnisotropy; // seen along 200 m of floor, the lines shimmer without it
  return t;
}

export interface TrainingRoomDeps {
  scene: THREE.Scene;
  /** the renderer's most, for the floor's grid seen at a slant */
  maxAnisotropy: number;
}

/** The training room's floor and its track's marks. */
export class TrainingRoom {
  private readonly maxAnisotropy: number;
  private readonly group = new THREE.Group();
  private floor: THREE.Mesh | null = null;
  /** the track the rails and stripes were made for, so a new one makes them anew */
  private madeFor: RoomView['track'] | null = null;
  private readonly marks = new THREE.Group();
  private stripes: { mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; state: SectionState | null }[] = [];
  private beaconMat: THREE.MeshBasicMaterial | null = null;
  private isBeaconOpen: boolean | null = null;

  constructor(g: TrainingRoomDeps) {
    this.maxAnisotropy = g.maxAnisotropy;
    this.group.visible = false;
    this.group.add(this.marks);
    g.scene.add(this.group);
  }

  /** Each frame: the room while a track is laid in it, its stripes and beacons as the sections stand. */
  update(view: RoomView | null) {
    this.group.visible = view !== null;
    if (!view) return;
    this.floor ??= this.makeFloor();
    if (view.track !== this.madeFor) this.makeMarks(view);
    for (let i = 0; i < view.sections.length; i++) {
      const s = this.stripes[i],
        state = view.sections[i];
      if (!s || s.state === state) continue;
      s.state = state;
      s.mat.color.copy(col(STRIPE_BY_STATE[state]));
    }
    if (this.beaconMat && this.isBeaconOpen !== view.isFinishOpen) {
      this.isBeaconOpen = view.isFinishOpen;
      this.beaconMat.color.copy(col(view.isFinishOpen ? BEACON_OPEN : BEACON_SHUT));
    }
  }

  private makeFloor() {
    const w = ROOM_FLOOR.halfWidthM * 2,
      d = ROOM_FLOOR.northM + ROOM_FLOOR.southM,
      map = gridTexture(this.maxAnisotropy);
    map.repeat.set(w / TILE_M, d / TILE_M);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(TRAINING_ROOM.x, ROOM_FLOOR_Y, TRAINING_ROOM.z + (ROOM_FLOOR.southM - ROOM_FLOOR.northM) / 2);
    floor.receiveShadow = true;
    this.group.add(floor);
    return floor;
  }

  /** The rails, the start line, the stripes and the beacons for this track, in place of the last one's. */
  private makeMarks(view: RoomView) {
    const { track, x, z, startSouth, fenceNorth: north, fenceSouth: south } = view;
    this.madeFor = track;
    for (const o of [...this.marks.children]) {
      o.removeFromParent();
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        if (o.material !== paintMat) (o.material as THREE.Material).dispose();
      }
    }
    this.stripes = [];
    this.isBeaconOpen = null;
    const length = south - north,
      w = track.halfWidth;
    // the rails: one along each side at the fence, on posts, and one across each end
    const parts: BoxPart[] = [];
    for (const e of [-w, w]) {
      parts.push([0.08, 0.08, length, e, RAIL_H_M, (north + south) / 2, RAIL]);
      for (let s = north; s <= south + 1e-6; s += POST_EVERY_M)
        parts.push([0.1, RAIL_H_M, 0.1, e, RAIL_H_M / 2, s, POST]);
    }
    for (const s of [north, south]) parts.push([w * 2, 0.08, 0.08, 0, RAIL_H_M, s, RAIL]);
    const railGeo = boxGeo(parts);
    bakeInkEdges(railGeo, INK_CREASE_DEG); // now, or the ink pass bakes them at their first draw and the shared paintMat with them
    const rails = new THREE.Mesh(railGeo, paintMat);
    rails.position.set(x, ROOM_FLOOR_Y, z);
    rails.castShadow = rails.receiveShadow = true;
    rails.userData[INK_FLAG] = true;
    this.marks.add(rails);
    const stripe = (south: number, colour: string) => {
      // lit, so a wall's shadow and yours cross a stripe as they cross the floor, and it darkens with the floor at dusk
      const mat = new THREE.MeshLambertMaterial({ color: col(colour) }),
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, STRIPE_M), mat);
      mesh.receiveShadow = true;
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, ROOM_FLOOR_Y + STRIPE_UP_M, z + south);
      this.marks.add(mesh);
      return { mesh, mat, state: null };
    };
    stripe(startSouth, START); // the start line: past it, the clock runs
    stripe(track.finish, START);
    this.stripes = track.sections.map(s => stripe(s.wake, STRIPE_BY_STATE[SectionState.ASLEEP]));
    // the finish's beacons, tall enough to be seen over the walls from the start
    this.beaconMat = new THREE.MeshBasicMaterial({ color: col(BEACON_SHUT) });
    for (const e of [-BEACON_EAST_M, BEACON_EAST_M]) {
      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.3, BEACON_H_M, 0.3), this.beaconMat);
      beacon.position.set(x + e, ROOM_FLOOR_Y + BEACON_H_M / 2, z + track.finish);
      this.marks.add(beacon);
    }
  }
}
