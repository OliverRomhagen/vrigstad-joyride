// Tallåsen idrottsplats in the game's scene (#2530): the rail round the main pitch, the team benches, the spectator
// benches, the scoreboard and the entrance sign as sim/tallasen.ts lays them out, and the clubhouse's veranda, kiosk hatch
// and club sign, with the changing rooms' doors and the store's roller door, on top of the ordinary building shells.
// Built once at load; the Rapier lab takes a prop out to draw it on its own while a car has knocked it (detach/reattach).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BoxPart } from '#game/box-part';
import { forEachBuilding } from '#world/buildings';
import type { WorldData } from '#world/data';
import type { Heightfield } from '#world/heightfield';
import {
  TALLASEN_RAIL,
  TALLASEN_SCOREBOARD,
  TALLASEN_SIGN,
  type TallasenLayout,
  TallasenPropKind,
  type tallasenBuildings,
  tallasenProps,
} from '../sim/tallasen';
import { board } from './skroten';

const RAIL_WHITE = '#e8e8e2',
  POST_GREY = '#8d918c',
  CLUB_GREEN = '#2f6b3e',
  CLUB_YELLOW = '#e2b93b',
  PERSPEX = '#c7d3d2',
  TIMBER = '#9a7550',
  DECK = '#8a6a48',
  DARK = '#2a2f2b',
  STEEL = '#9ea3a0';
/** the clubhouse's veranda along the wall facing the pitch: its depth and roof height (m), and its longest run */
const VERANDA = { depthM: 1.5, roofM: 2.7, maxM: 8 };

type Pose = { x: number; z: number; rotationY: number };

/** A prop's model: its origin at its foot, its front +z, as PhysicsProps moves it. */
function propParts(kind: TallasenPropKind, w: number, d: number, h: number): BoxPart[] {
  switch (kind) {
    case TallasenPropKind.TEAM_BENCH: {
      // a team bench: a dugout of green panels under a clear roof, a yellow seat along its back
      const t = 0.06;
      return [
        [w, h, t, 0, h / 2, -d / 2 + t / 2, CLUB_GREEN],
        [t, h, d, -w / 2 + t / 2, h / 2, 0, CLUB_GREEN],
        [t, h, d, w / 2 - t / 2, h / 2, 0, CLUB_GREEN],
        [w + 0.1, t, d + 0.1, 0, h - t / 2, 0, PERSPEX],
        [w - 0.2, 0.08, 0.4, 0, 0.45, -d / 2 + 0.3, CLUB_YELLOW],
      ];
    }
    case TallasenPropKind.SPECTATOR_BENCH:
      // a spectator bench: a plank seat on two timber legs
      return [
        [w, 0.06, d, 0, h - 0.03, 0, TIMBER],
        [0.08, h - 0.06, d, -w / 2 + 0.15, (h - 0.06) / 2, 0, TIMBER],
        [0.08, h - 0.06, d, w / 2 - 0.15, (h - 0.06) / 2, 0, TIMBER],
      ];
    default: {
      // a rail panel: a white top bar and a lower bar, between the posts
      const b = TALLASEN_RAIL.BAR_M;
      return [
        [w, b, b, 0, h - b / 2, 0, RAIL_WHITE],
        [w, b, b, 0, h * 0.45, 0, RAIL_WHITE],
      ];
    }
  }
}

/** A board on two legs: the scoreboard or the entrance sign, its lettered face to its front. */
function standingBoard(
  w: number,
  h: number,
  boardH: number,
  text: string,
  { boxGeo, paintMat }: Pick<TallasenMeshDeps, 'boxGeo' | 'paintMat'>,
) {
  const g = new THREE.Group(),
    legs = new THREE.Mesh(
      boxGeo([
        [0.12, h - 0.05, 0.12, -w / 2 + 0.3, (h - 0.05) / 2, -0.12, STEEL],
        [0.12, h - 0.05, 0.12, w / 2 - 0.3, (h - 0.05) / 2, -0.12, STEEL],
      ]),
      paintMat,
    ),
    face = board(w, boardH, text, null);
  face.position.y = h - boardH / 2;
  legs.castShadow = true;
  g.add(legs, face);
  return g;
}

const place = (o: THREE.Object3D, p: Pose, y: number) => {
  o.position.set(p.x, y, p.z);
  o.rotation.set(0, p.rotationY, 0);
};

/** What Tallåsen's meshes read from the renderer. */
export interface TallasenMeshDeps {
  scene: THREE.Scene;
  data: Pick<WorldData, 'b'>;
  layout: TallasenLayout;
  /** the buildings that are still the ones meant (sim/tallasen.ts tallasenBuildings) */
  buildings: ReturnType<typeof tallasenBuildings>;
  heightfield: Pick<Heightfield, 'heightAt'>;
  groundAt(x: number, z: number): number;
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material;
  /** the main pitch's two goals as render/pitches.ts drew them, in the layout's order */
  goals: readonly THREE.Group[];
}

/** One prop's way out of its place and back, in tallasenProps's order. */
interface Knockable {
  detach(): THREE.Object3D | null;
  reattach(): void;
}

export class TallasenMeshes {
  private readonly knockables: Knockable[] = [];

  constructor(g: TallasenMeshDeps) {
    const { scene, layout, groundAt } = g;
    const props = tallasenProps(layout);

    // the goals: render/pitches.ts's, each put in a holder at its foot's middle, as the lab's body stands
    for (const [k, goal] of layout.goals.entries()) {
      const drawn = g.goals[k];
      if (!drawn) {
        this.knockables.push({ detach: () => null, reattach: () => {} });
        continue;
      }
      const holder = new THREE.Group(),
        stand: Pose = goal,
        y = drawn.position.y;
      place(holder, stand, y);
      drawn.position.set(0, 0, -goal.depthM / 2);
      drawn.rotation.set(0, 0, 0);
      holder.add(drawn);
      scene.add(holder);
      this.knockables.push({ detach: () => holder, reattach: () => place(holder, stand, y) });
    }

    // the benches and the rail's panels: one batch, each prop's vertices collapsed while it is drawn on its own
    const K = TallasenPropKind,
      batched = props.filter(p => p.kind !== K.GOAL && p.kind !== K.SCOREBOARD && p.kind !== K.ENTRANCE_SIGN);
    const locals = batched.map(p => g.boxGeo(propParts(p.kind, p.widthM, p.depthM, p.heightM)));
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      one = new THREE.Vector3(1, 1, 1);
    const placed = locals.map((geo, i) => {
      const p = batched[i]!;
      m.compose(new THREE.Vector3(p.x, groundAt(p.x, p.z), p.z), q.setFromAxisAngle(up, p.rotationY), one);
      return geo.clone().applyMatrix4(m);
    });
    const batch = new THREE.Mesh(mergeGeometries(placed), g.paintMat);
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
    const pos = batch.geometry.getAttribute('position') as THREE.BufferAttribute;
    let start = 0;
    const ranges = placed.map(geo => {
      const r = [start, geo.getAttribute('position').count] as const;
      start += r[1];
      geo.dispose();
      return r;
    });
    const knockBatched = batched.map((p, i): Knockable => {
      const [from, count] = ranges[i]!;
      let saved: Float32Array | null = null,
        model: THREE.Mesh | null = null;
      return {
        detach: () => {
          if (saved) return model;
          const arr = pos.array as Float32Array;
          saved = arr.slice(from * 3, (from + count) * 3);
          for (let k = from; k < from + count; k++)
            pos.setXYZ(k, arr[from * 3]!, arr[from * 3 + 1]!, arr[from * 3 + 2]!);
          pos.needsUpdate = true;
          model = new THREE.Mesh(locals[i], g.paintMat);
          model.castShadow = true;
          place(model, p, groundAt(p.x, p.z));
          return model;
        },
        reattach: () => {
          if (!saved) return;
          (pos.array as Float32Array).set(saved, from * 3);
          pos.needsUpdate = true;
          saved = null;
          model?.removeFromParent();
          model = null;
        },
      };
    });

    // the scoreboard and the entrance sign: each a board of its own on its legs
    const boards = new Map<TallasenPropKind, Knockable>();
    for (const [kind, b, h, boardH, text] of [
      [K.SCOREBOARD, layout.scoreboard, TALLASEN_SCOREBOARD.HEIGHT_M, 1.6, 'HEMMA  0 – 0  BORTA'],
      [K.ENTRANCE_SIGN, layout.sign, TALLASEN_SIGN.HEIGHT_M, 0.9, 'TALLÅSEN'],
    ] as const) {
      const o = standingBoard(b.widthM, h, boardH, text, g),
        y = groundAt(b.x, b.z);
      place(o, b, y);
      scene.add(o);
      boards.set(kind, { detach: () => o, reattach: () => place(o, b, y) });
    }
    // in tallasenProps's order: goals, team benches, spectator benches, scoreboard, sign, rail panels
    const nBenches = layout.teamBenches.length + layout.spectatorBenches.length;
    this.knockables.push(
      ...knockBatched.slice(0, nBenches),
      boards.get(K.SCOREBOARD)!,
      boards.get(K.ENTRANCE_SIGN)!,
      ...knockBatched.slice(nBenches),
    );

    // the rail's posts, which stay
    const ph = TALLASEN_RAIL.HEIGHT_M + 0.04,
      pm = TALLASEN_RAIL.POST_M;
    const posts = new THREE.Mesh(
      g.boxGeo(layout.railPosts.map(p => [pm, ph, pm, p.x, groundAt(p.x, p.z) + ph / 2, p.z, POST_GREY])),
      g.paintMat,
    );
    posts.castShadow = posts.receiveShadow = true;
    scene.add(posts);

    this.dressBuildings(g);
  }

  /** Prop i of tallasenProps out of its place, as an object of its own with its origin at its foot; null if it can't. */
  detach(i: number) {
    return this.knockables[i]?.detach() ?? null;
  }

  /** Prop i back in its place. */
  reattach(i: number) {
    this.knockables[i]?.reattach();
  }

  /** The clubhouse's veranda, hatch and sign; the changing rooms' doors; the store's roller door: on the wall facing the pitch. */
  private dressBuildings(g: TallasenMeshDeps) {
    const { buildings, layout, scene } = g;
    const which = [buildings.clubhouse, buildings.changing, buildings.store];
    const indices = which.filter((i): i is number => i !== null);
    if (!indices.length) return;
    const target = layout.pitch.centre;
    const parts: THREE.BufferGeometry[] = [];
    forEachBuilding(
      g.data,
      g.heightfield,
      (shape, index) => {
        // the wall whose outward face looks most towards the pitch
        const o = shape.outline,
          dirX = target.x - shape.centre.x,
          dirZ = target.z - shape.centre.z,
          dirLen = Math.hypot(dirX, dirZ) || 1;
        let best = -Infinity,
          wall = { x: 0, z: 0, nx: 0, nz: 0, len: 0 };
        for (let i = 0; i < o.length; i++) {
          const a = o[i]!,
            b = o[(i + 1) % o.length]!,
            len = Math.hypot(b.x - a.x, b.z - a.z);
          if (len < 2) continue;
          const mx = (a.x + b.x) / 2,
            mz = (a.z + b.z) / 2;
          let nx = (b.z - a.z) / len,
            nz = -(b.x - a.x) / len;
          if (nx * (mx - shape.centre.x) + nz * (mz - shape.centre.z) < 0) [nx, nz] = [-nx, -nz];
          const score = (nx * dirX + nz * dirZ) / dirLen;
          if (score > best) [best, wall] = [score, { x: mx, z: mz, nx, nz, len }];
        }
        if (wall.len === 0) return;
        const y0 = g.groundAt(wall.x + wall.nx * 0.5, wall.z + wall.nz * 0.5),
          wallH = shape.top - y0,
          pose: Pose = { x: wall.x, z: wall.z, rotationY: Math.atan2(wall.nx, wall.nz) },
          L = wall.len,
          local: BoxPart[] = [];
        let text = '';
        if (index === buildings.clubhouse) {
          const v = Math.min(VERANDA.maxM, L - 1),
            d = VERANDA.depthM,
            r = VERANDA.roofM;
          local.push(
            [v, 0.2, d, 0, 0.1, d / 2, DECK],
            [v + 0.2, 0.12, d + 0.2, 0, r, d / 2, CLUB_GREEN],
            ...[-1, 0, 1].map((s): BoxPart => [0.12, r, 0.12, (s * (v - 0.2)) / 2, r / 2, d - 0.1, TIMBER]),
            // the kiosk hatch onto the veranda: a yellow shutter over a counter
            [1.4, 0.9, 0.06, v / 2 - 1.2, 1.55, 0.03, CLUB_YELLOW],
            [1.6, 0.06, 0.35, v / 2 - 1.2, 1.05, 0.18, TIMBER],
            [1, 2.1, 0.06, -v / 4, 1.25, 0.03, DARK],
          );
          text = 'VRIGSTAD IF';
        } else if (index === buildings.changing) {
          // a row of the changing rooms' narrow doors
          for (const s of [-1, 0, 1]) local.push([0.8, 2, 0.06, s * 1.6, 1, 0.03, CLUB_GREEN]);
          text = 'OMKLÄDNING';
        } else {
          // the store's ribbed roller door
          local.push([2.6, 2.4, 0.08, 0, 1.2, 0.04, STEEL]);
          for (let k = 0; k < 6; k++) local.push([2.6, 0.04, 0.1, 0, 0.3 + k * 0.38, 0.05, POST_GREY]);
          text = 'FÖRRÅD';
        }
        const geo = g.boxGeo(local);
        const mm = new THREE.Matrix4().makeRotationY(pose.rotationY).setPosition(pose.x, y0, pose.z);
        parts.push(geo.applyMatrix4(mm));
        // the lettered sign high on that wall, drawn, never data: a word for what the building is
        const signW = index === buildings.clubhouse ? Math.min(5, L - 1) : Math.min(2.6, L - 1),
          sign = board(signW, index === buildings.clubhouse ? 0.9 : 0.5, text, null);
        place(sign, pose, y0);
        sign.translateZ(0.1);
        sign.position.y = y0 + Math.min(wallH - 0.6, index === buildings.clubhouse ? VERANDA.roofM + 0.9 : 2.6);
        scene.add(sign);
      },
      indices,
    );
    if (!parts.length) return;
    const mesh = new THREE.Mesh(mergeGeometries(parts), g.paintMat);
    for (const p of parts) p.dispose();
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
