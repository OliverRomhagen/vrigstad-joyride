// The jetties' planks, floats and mooring poles (#2602), merged: a mesh of planks a jetty (its own wood), one of floats
// and one of poles for them all. The planks are boards laid across the way you walk, their top where you stand.
import '#world/three-legacy';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Deck, Decks, Plank } from '#world/decks';
import { landmarkPoint } from '#world/landmarks';
import {
  BATHING_JETTY,
  BATHING_JETTY_POLES,
  DIVING_JETTY,
  DIVING_JETTY_LADDERS,
  DIVING_JETTY_LIFEBUOY,
  ROCK,
} from '#world/slattsjon';
import { col } from '#world/three-legacy';

/** How a jetty looks: its wood, and its mooring poles as lines [u0, v0, u1, v1] in its frame, a pole every POLE_GAP_M. */
export interface JettyLook {
  deck: Deck;
  colour: number;
  poles?: readonly (readonly [number, number, number, number])[];
  /** bathing ladders at (u, v) on an edge, (du, dv) the way out over the water */
  ladders?: readonly { u: number; v: number; du: number; dv: number }[];
  /** a lifebuoy on a white pole at (u, v) */
  lifebuoy?: { u: number; v: number };
  /** a flat rock on the shore at its foot: its middle, its edge each way and its rise out to it, as slattsjon.ts's ROCK */
  rock?: Pick<typeof ROCK, 'x' | 'z' | 'edge' | 'rise'>;
  /** woods other than `colour` for some of its planks, by their index in `deck.planks` */
  plankColours?: Readonly<Record<number, number>>;
}

/** a board's thickness, width and the gap between boards (m) */
const BOARD_M = 0.08,
  BOARD_W_M = 0.145,
  BOARD_GAP_M = 0.015;
/** the floats: their length, height, the gap between them along a piece, and how far under the planks they start (m) */
const FLOAT_M = 1.2,
  FLOAT_H_M = 0.5,
  FLOAT_GAP_M = 2.4,
  FLOAT_UNDER_M = 0.12;
/** the mooring poles: their gap, radius and how far they stand above the planks (m) */
const POLE_GAP_M = 3,
  POLE_R_M = 0.09,
  POLE_ABOVE_M = 0.9;
/**
 * the issue's woods: the bathing jetty's pale new planks, the diving jetty's weathered grey, and its head's lighter
 * grey-beige, newer than the stem's in a photo from the owner
 */
const BATHING_JETTY_WOOD = 0xd9c29b,
  DIVING_JETTY_WOOD = 0x9c9a94,
  DIVING_HEAD_WOOD = 0xb7b2a6;
/** Slättsjön's two jetties as the game and the map draw them */
export const SLATTSJON_JETTIES: readonly JettyLook[] = [
  { deck: BATHING_JETTY, colour: BATHING_JETTY_WOOD, poles: BATHING_JETTY_POLES },
  {
    deck: DIVING_JETTY,
    colour: DIVING_JETTY_WOOD,
    plankColours: { 3: DIVING_HEAD_WOOD }, // the head
    ladders: DIVING_JETTY_LADDERS,
    lifebuoy: DIVING_JETTY_LIFEBUOY,
    rock: ROCK,
  },
];
/** the ladders: half their width, how far they reach down into the water and bow up over the planks (m), and their steel */
const LADDER_HALF_M = 0.25,
  LADDER_DOWN_M = 1.1,
  LADDER_UP_M = 0.85,
  STEEL = 0xb8bcbf;
/** the rock at a jetty's foot: its rings out from its middle (shares of the way to its edge), its turns, how far its
 * skirt reaches past its edge (share) and sinks into the ground there (m), and its grey */
const ROCK_RINGS = [0, 0.35, 0.65, 0.85, 1],
  ROCK_TURNS = 14,
  ROCK_SKIRT = 1.06,
  ROCK_SINK_M = 0.3,
  ROCK_COLOUR = 0x8d8a84;
const FLOAT_COLOUR = 0x2e3133,
  POLE_COLOUR = 0x2f2822;

/**
 * A deck's planks as pieces that don't overlap: the stem (the second plank, after the gangway) left out of the ones that
 * cross it. Each piece keeps the index of the plank it was cut from.
 */
export function deckPieces(deck: Deck): (Plank & { plank: number })[] {
  const stem = deck.planks[1] ?? deck.planks[0];
  return deck.planks.flatMap((p, plank) => {
    if (p === stem || p.v1 <= stem.v0 || p.v0 >= stem.v1 || p.u1 <= stem.u0 || p.u0 >= stem.u1)
      return [{ ...p, plank }];
    return [
      ...(p.u0 < stem.u0 ? [{ ...p, u1: stem.u0, plank }] : []),
      ...(p.u1 > stem.u1 ? [{ ...p, u0: stem.u1, plank }] : []),
    ];
  });
}

/** A box w × h × d in the deck's frame, its middle at (u, y, v), in the world. */
function box(frame: THREE.Matrix4, w: number, h: number, d: number, u: number, y: number, v: number) {
  return new THREE.BoxGeometry(w, h, d).translate(u, y, v).applyMatrix4(frame);
}

/** The planks of each jetty, the floats under them all, and the poles along them, at the height `decks` stands them. */
export function deckMeshes(
  looks: readonly JettyLook[],
  decks: Pick<Decks, 'deckAt'>,
  groundAt: (x: number, z: number) => number,
) {
  const floats: THREE.BufferGeometry[] = [],
    poles: THREE.BufferGeometry[] = [],
    fittings: THREE.BufferGeometry[] = [],
    meshes: THREE.Mesh[] = [];
  for (const { deck, colour, poles: lines, ladders, lifebuoy, rock, plankColours } of looks) {
    const top =
      decks.deckAt(deck.x, deck.z) ?? decks.deckAt(...xz(landmarkPoint(deck, 0, deck.planks[0].v1 - 0.01))) ?? 0;
    // three turns +x towards -z; the frame turns u towards +z
    const frame = new THREE.Matrix4().makeRotationY(-deck.angle).setPosition(deck.x, 0, deck.z);
    const boards: THREE.BufferGeometry[] = [];
    for (const p of deckPieces(deck)) {
      const w = p.u1 - p.u0,
        d = p.v1 - p.v0,
        alongV = d >= w,
        long = alongV ? d : w,
        n = Math.max(1, Math.round(long / (BOARD_W_M + BOARD_GAP_M))),
        step = long / n;
      for (let i = 0; i < n; i++) {
        const t = (alongV ? p.v0 : p.u0) + (i + 0.5) * step,
          bw = step - BOARD_GAP_M;
        const board = alongV
          ? box(frame, w, BOARD_M, bw, (p.u0 + p.u1) / 2, top - BOARD_M / 2, t)
          : box(frame, bw, BOARD_M, d, t, top - BOARD_M / 2, (p.v0 + p.v1) / 2);
        boards.push(plankColours ? painted(board, plankColours[p.plank] ?? colour) : board); // several woods: painted, still one mesh
      }
      const m = Math.max(1, Math.round(long / FLOAT_GAP_M)),
        fy = top - FLOAT_UNDER_M - FLOAT_H_M / 2;
      for (let i = 0; i < m; i++) {
        const t = (alongV ? p.v0 : p.u0) + ((i + 0.5) * long) / m,
          fl = Math.min(FLOAT_M, long / m - 0.1);
        floats.push(
          alongV
            ? box(frame, w - 0.2, FLOAT_H_M, fl, (p.u0 + p.u1) / 2, fy, t)
            : box(frame, fl, FLOAT_H_M, d - 0.2, t, fy, (p.v0 + p.v1) / 2),
        );
      }
    }
    const planks = named(mergeGeometries(boards), plankColours ? 0xffffff : colour, 'deck planks');
    if (plankColours) (planks.material as THREE.MeshLambertMaterial).vertexColors = true;
    meshes.push(planks);
    for (const l of ladders ?? []) fittings.push(...ladder(deck, l, top));
    if (lifebuoy) fittings.push(...buoy(landmarkPoint(deck, lifebuoy.u, lifebuoy.v), top));
    if (rock) fittings.push(painted(rockGeometry(rock, groundAt), ROCK_COLOUR));
    for (const [u0, v0, u1, v1] of lines ?? []) {
      const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / POLE_GAP_M));
      for (let i = 0; i <= n; i++) {
        const c = landmarkPoint(deck, u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * i) / n),
          bed = groundAt(c.x, c.z),
          h = top + POLE_ABOVE_M - bed;
        poles.push(new THREE.CylinderGeometry(POLE_R_M, POLE_R_M, h, 8).translate(c.x, bed + h / 2, c.z));
      }
    }
  }
  if (floats.length) meshes.push(named(mergeGeometries(floats), FLOAT_COLOUR, 'deck floats'));
  if (poles.length) meshes.push(named(mergeGeometries(poles), POLE_COLOUR, 'deck poles'));
  if (fittings.length) {
    const mesh = named(mergeGeometries(fittings), 0xffffff, 'deck fittings');
    (mesh.material as THREE.MeshLambertMaterial).vertexColors = true;
    meshes.push(mesh);
  }
  return meshes;
}

/**
 * The rock as rings round its middle: its top at the height its `rise` gives over the ground at its middle, which is
 * where rockTopAt stands you, then a skirt sunk into the ground past its edge. Faceted, as a stone is.
 */
function rockGeometry(rock: NonNullable<JettyLook['rock']>, groundAt: (x: number, z: number) => number) {
  const base = groundAt(rock.x, rock.z),
    rings = [...ROCK_RINGS, ROCK_SKIRT],
    position: number[] = [],
    index: number[] = [];
  for (const f of rings)
    for (let t = 0; t < ROCK_TURNS; t++) {
      const a = (t / ROCK_TURNS) * 2 * Math.PI,
        d = f * rock.edge(a),
        x = rock.x + d * Math.cos(a),
        z = rock.z + d * Math.sin(a);
      position.push(x, f > 1 ? groundAt(x, z) - ROCK_SINK_M : base + rock.rise(f, a), z);
    }
  for (let i = 0; i < rings.length - 1; i++)
    for (let t = 0; t < ROCK_TURNS; t++) {
      const a = i * ROCK_TURNS + t,
        b = i * ROCK_TURNS + ((t + 1) % ROCK_TURNS),
        c = a + ROCK_TURNS,
        d = b + ROCK_TURNS;
      index.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  // faceted, each triangle its own corners; indexed and with a (blank) uv, as the ladders and the buoy merged with it are
  const faceted = g.toNonIndexed(),
    n = faceted.getAttribute('position').count;
  faceted.computeVertexNormals();
  faceted.setIndex(Array.from({ length: n }, (_, i) => i));
  faceted.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  return faceted;
}

/** `geometry` painted all over in `colour`, for a mesh of vertex colours. */
export function painted(geometry: THREE.BufferGeometry, colour: number) {
  const c = col(colour),
    n = geometry.getAttribute('position').count;
  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]),
      3,
    ),
  );
  return geometry;
}

/** A tube of radius r from a to b. */
export function tube(a: THREE.Vector3, b: THREE.Vector3, r: number, colour: number) {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6).translate(0, a.distanceTo(b) / 2, 0);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()),
  );
  return painted(g.translate(a.x, a.y, a.z), colour);
}

/** the dark beams a bathing ladder's back feet stand on, laid on the planks in from the edge: their length, width and height (m) */
const LADDER_BEAM_M = 0.9,
  LADDER_BEAM_W_M = 0.12,
  LADDER_BEAM_H_M = 0.1;

/**
 * A steel bathing ladder over the deck's edge at (u, v): two rails that bow up over the planks and down into the water,
 * standing on two dark beams on the planks, as in a photo from the owner, and its steps.
 */
function ladder(deck: Deck, { u, v, du, dv }: { u: number; v: number; du: number; dv: number }, top: number) {
  const at = (side: number, out: number, y: number) => {
    const p = landmarkPoint(deck, u + du * out - dv * side, v + dv * out + du * side);
    return new THREE.Vector3(p.x, y, p.z);
  };
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-LADDER_HALF_M, LADDER_HALF_M]) {
    const [foot, edge, crown, back] = [
      at(side, 0.15, top - LADDER_DOWN_M),
      at(side, 0.15, top + 0.1),
      at(side, 0, top + LADDER_UP_M),
      at(side, -0.45, top + LADDER_BEAM_H_M),
    ];
    parts.push(tube(foot, edge, 0.025, STEEL), tube(edge, crown, 0.025, STEEL), tube(crown, back, 0.025, STEEL));
    const mid = at(side, -LADDER_BEAM_M / 2, top + LADDER_BEAM_H_M / 2);
    parts.push(
      painted(
        new THREE.BoxGeometry(LADDER_BEAM_W_M, LADDER_BEAM_H_M, LADDER_BEAM_M)
          .rotateY(
            Math.atan2(
              du * Math.cos(deck.angle) - dv * Math.sin(deck.angle),
              du * Math.sin(deck.angle) + dv * Math.cos(deck.angle),
            ),
          ) // along the way out
          .translate(mid.x, mid.y, mid.z),
        POLE_COLOUR,
      ),
    );
  }
  for (let y = top - 0.35; y > top - LADDER_DOWN_M; y -= 0.3)
    parts.push(tube(at(-LADDER_HALF_M, 0.15, y), at(LADDER_HALF_M, 0.15, y), 0.03, STEEL));
  return parts;
}

/** A white pole by the deck's edge with an orange lifebuoy hung on it. */
function buoy({ x, z }: { x: number; z: number }, top: number) {
  const ring = new THREE.TorusGeometry(0.3, 0.06, 6, 16).translate(0, 0, 0.08);
  return [
    painted(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8).translate(x, top + 0.8, z), 0xeeeeea),
    painted(ring.translate(x, top + 1.05, z), 0xe2582b),
  ];
}

const xz = (p: { x: number; z: number }) => [p.x, p.z] as const;

function named(geometry: THREE.BufferGeometry, colour: number, name: string) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: col(colour) }));
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
