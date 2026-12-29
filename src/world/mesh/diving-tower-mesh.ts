// Slättsjön's diving tower (#2603), merged into one vertex-coloured mesh: thin galvanised tubes for the legs, the braces,
// the ladder and the railings, grey-beige boards for its three levels, and two dark beams on the planks it stands on.
// Laid out from DIVING_TOWER (world/diving-tower.ts), in the diving jetty's frame.
import '#world/three-legacy';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DECK_RISE_M } from '#world/decks';
import { DIVING_TOWER, RAIL_M } from '#world/diving-tower';
import { landmarkPoint } from '#world/landmarks';
import { DIVING_JETTY } from '#world/slattsjon';
import { painted, tube } from './deck-mesh';

/** the frame's galvanised steel (the bathing ladders'), the boards' grey-beige wood and the dark beams under the legs */
const STEEL = 0xb8bcbf,
  BOARD = 0xa9a294,
  BEAM = 0x2f2822;
/** tube radii (m): the legs and the ladder's rails, the railings and braces, the rungs */
const LEG_R_M = 0.035,
  RAIL_R_M = 0.022,
  RUNG_R_M = 0.018;
/** how thick the boards are, and the beams' height and width (m) */
const BOARD_M = 0.06,
  BEAM_H_M = 0.12,
  BEAM_W_M = 0.16;
/** the gap between the ladder's rungs (m) */
const RUNG_GAP_M = 0.3;
/** how far round a railing's back corner turns (m): rounded, as in the photo */
const CORNER_M = 0.2;

/** The tower, its heights counted from `level`, the lake's level at the jetty's head (m). Returned, never added to a scene. */
export function divingTowerMesh(level: number) {
  const deck = level + DECK_RISE_M,
    frame = new THREE.Matrix4().makeRotationY(-DIVING_JETTY.angle).setPosition(DIVING_JETTY.x, 0, DIVING_JETTY.z),
    at = (u: number, v: number, y: number) => {
      const p = landmarkPoint(DIVING_JETTY, u, v);
      return new THREE.Vector3(p.x, y, p.z);
    },
    parts: THREE.BufferGeometry[] = [],
    rod = (r: number, a: THREE.Vector3, b: THREE.Vector3) => parts.push(tube(a, b, r, STEEL)),
    // a polyline of tubes through (u, v, y) points
    bent = (r: number, ...pts: [number, number, number][]) => {
      for (let i = 1; i < pts.length; i++) rod(r, at(...pts[i - 1]), at(...pts[i]));
    },
    slab = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, colour: number) =>
      parts.push(
        painted(
          new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0)
            .translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2)
            .applyMatrix4(frame),
          colour,
        ),
      );
  const [top, middle, low] = DIVING_TOWER.levels,
    { legs, lowLegs, ladder } = DIVING_TOWER,
    topY = level + top.aboveWaterM,
    midY = level + middle.aboveWaterM,
    lowY = level + low.aboveWaterM,
    foot = deck + BEAM_H_M;

  // the two dark beams laid on the planks along the tower, the legs standing on them
  for (const v of [legs.v0, legs.v1])
    slab(lowLegs.u0 - 0.15, legs.u1 + 0.15, v - BEAM_W_M / 2, v + BEAM_W_M / 2, deck, foot, BEAM);

  // the boards, their top where you stand
  for (const l of [top, middle, low])
    slab(l.u0, l.u1, l.v0, l.v1, level + l.aboveWaterM - BOARD_M, level + l.aboveWaterM, BOARD);

  // the legs up to the top, and the low platform's to its boards
  for (const u of [legs.u0, legs.u1])
    for (const v of [legs.v0, legs.v1]) rod(LEG_R_M, at(u, v, foot), at(u, v, topY - BOARD_M));
  for (const u of [lowLegs.u0, lowLegs.u1])
    for (const v of [lowLegs.v0, lowLegs.v1]) rod(LEG_R_M, at(u, v, deck), at(u, v, lowY - BOARD_M));
  // bearers under the boards, along their long sides, and braces: crossed on each side, and up under the top's overhang
  for (const v of [legs.v0, legs.v1]) {
    rod(RAIL_R_M, at(top.u0, v, topY - BOARD_M), at(top.u1 - 0.1, v, topY - BOARD_M));
    rod(RAIL_R_M, at(middle.u0, v, midY - BOARD_M), at(middle.u1 - 0.1, v, midY - BOARD_M));
    rod(RAIL_R_M, at(legs.u0, v, foot), at(legs.u1, v, midY - BOARD_M));
    rod(RAIL_R_M, at(legs.u1, v, foot), at(legs.u0, v, midY - BOARD_M));
    rod(RAIL_R_M, at(legs.u1, v, midY - BOARD_M), at(top.u1 - 0.2, v, topY - BOARD_M));
  }
  for (const v of [lowLegs.v0, lowLegs.v1]) rod(RAIL_R_M, at(low.u0, v, lowY - BOARD_M), at(low.u1, v, lowY - BOARD_M));

  // the top's railings: a top rail and a middle rail along both long sides, round the back corners to the ladder's gap,
  // with uprights, ending a little short of the diving end
  const railEnd = (top.railsU ?? [top.u0, top.u1])[1],
    gap0 = ladder.v - ladder.halfW,
    gap1 = ladder.v + ladder.halfW;
  for (const k of [1, 0.5]) {
    const y = topY + RAIL_M * k;
    bent(
      RAIL_R_M,
      [railEnd, top.v0, y],
      [top.u0 + CORNER_M, top.v0, y],
      [top.u0, top.v0 + CORNER_M, y],
      [top.u0, gap0, y],
    );
    bent(
      RAIL_R_M,
      [railEnd, top.v1, y],
      [top.u0 + CORNER_M, top.v1, y],
      [top.u0, top.v1 - CORNER_M, y],
      [top.u0, gap1, y],
    );
  }
  for (const u of [top.u0 + CORNER_M, (top.u0 + railEnd) / 2, railEnd])
    for (const v of [top.v0, top.v1]) rod(RAIL_R_M, at(u, v, topY), at(u, v, topY + RAIL_M));
  // the middle board's single bent rail on its far side, and the low platform's on its sides
  bent(
    RAIL_R_M,
    [middle.u0 + 0.3, middle.v1, midY],
    [middle.u0 + 0.3, middle.v1, midY + 0.6],
    [middle.u1 - 0.6, middle.v1, midY + 0.6],
    [middle.u1 - 0.6, middle.v1, midY],
  );
  const [lowRailFrom, lowRailTo] = low.railsV ?? [low.v0, low.v1];
  for (const u of [low.u0, low.u1])
    bent(
      RAIL_R_M,
      [u, lowRailFrom, lowY],
      [u, lowRailFrom, lowY + RAIL_M],
      [u, lowRailTo, lowY + RAIL_M],
      [u, lowRailTo, lowY],
    );

  // the ladder: two rails from the planks to the top, going on up as handrails, and its rungs
  const rise = topY - deck,
    uAt = (y: number) => ladder.footU + ((ladder.topU - ladder.footU) * (y - deck)) / rise;
  for (const v of [gap0, gap1])
    bent(
      LEG_R_M,
      [ladder.footU, v, deck],
      [ladder.topU, v, topY],
      [ladder.topU + 0.05, v, topY + RAIL_M],
      [ladder.topU + 0.25, v, topY + RAIL_M],
    );
  for (let y = deck + RUNG_GAP_M; y < topY - 0.05; y += RUNG_GAP_M)
    rod(RUNG_R_M, at(uAt(y), gap0, y), at(uAt(y), gap1, y));

  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'diving tower';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
