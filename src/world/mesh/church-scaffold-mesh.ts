// The scaffold up the church tower's west face (world/church-scaffold.ts), merged into one vertex-coloured mesh:
// galvanised standards from the churchyard to the railings, ledgers every couple of metres and a brace across each
// side, the planks with a toe board round them, two rails, and the ladder. Laid out in the church's frame.
import '#world/three-legacy';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CHURCH_SCAFFOLD, type ChurchScaffold, SCAFFOLD_RAIL_M } from '#world/church-scaffold';
import type { Heightfield } from '#world/heightfield';
import { CHURCH, landmarkPoint } from '#world/landmarks';
import { painted, tube } from './deck-mesh';

/** the tubes' galvanised steel, the planks' weathered spruce and the toe boards' yellow-painted ends */
const STEEL = 0xa9aeb2,
  PLANK = 0x9a8a6c,
  TOE = 0xc9a63a;
/** tube radii (m): the standards and the ladder's rails, ledgers and braces, rungs */
const STANDARD_R_M = 0.03,
  LEDGER_R_M = 0.024,
  RUNG_R_M = 0.018;
/** the planks' thickness and the toe board's height (m) */
const PLANK_M = 0.05,
  TOE_M = 0.15;
/** the height between ledgers (m), and between the ladder's rungs */
const LIFT_M = 2,
  RUNG_GAP_M = 0.3;

/** The scaffold as `scaffold` placed it, standing on `heightfield`'s ground. Returned, never added to a scene. */
export function churchScaffoldMesh(
  scaffold: Pick<ChurchScaffold, 'floorY' | 'ladders'>,
  heightfield: Pick<Heightfield, 'heightAt'>,
) {
  const S = CHURCH_SCAFFOLD,
    floor = scaffold.floorY,
    frame = new THREE.Matrix4().makeRotationY(-CHURCH.angle).setPosition(CHURCH.x, 0, CHURCH.z),
    at = (u: number, v: number, y: number) => {
      const p = landmarkPoint(CHURCH, u, v);
      return new THREE.Vector3(p.x, y, p.z);
    },
    groundAt = (u: number, v: number) => {
      const p = landmarkPoint(CHURCH, u, v);
      return heightfield.heightAt(p.x, p.z);
    },
    parts: THREE.BufferGeometry[] = [],
    rod = (r: number, a: THREE.Vector3, b: THREE.Vector3) => parts.push(tube(a, b, r, STEEL)),
    slab = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, colour: number) =>
      parts.push(
        painted(
          new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0)
            .translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2)
            .applyMatrix4(frame),
          colour,
        ),
      );

  const us = [S.u0, S.u1 - 0.05],
    vs = [S.v0, (S.v0 + S.v1) / 2, S.v1],
    top = floor + SCAFFOLD_RAIL_M,
    low = Math.min(...us.flatMap(u => vs.map(v => groundAt(u, v))));
  // the standards, from the ground to the top rail
  for (const u of us) for (const v of vs) rod(STANDARD_R_M, at(u, v, groundAt(u, v)), at(u, v, top));
  // the ledgers, every lift up to the planks, along both sides and across both ends
  for (let y = low + LIFT_M; y <= floor + 0.01; y += LIFT_M) {
    for (const u of us) rod(LEDGER_R_M, at(u, S.v0, y), at(u, S.v1, y));
    for (const v of [S.v0, S.v1]) rod(LEDGER_R_M, at(us[0], v, y), at(us[1], v, y));
  }
  for (const u of us) rod(LEDGER_R_M, at(u, S.v0, floor - PLANK_M), at(u, S.v1, floor - PLANK_M));
  // a brace up the outer side, zig-zagging bay by bay
  for (let y = low, k = 0; y + LIFT_M <= floor + 0.01; y += LIFT_M, k++) {
    const [a, b] = k % 2 ? [S.v0, S.v1] : [S.v1, S.v0];
    rod(LEDGER_R_M, at(S.u0, a, y), at(S.u0, b, y + LIFT_M));
  }

  // the planks, a toe board round the open sides, and the two rails
  slab(S.u0, S.u1, S.v0, S.v1, floor - PLANK_M, floor, PLANK);
  slab(S.u0 - 0.02, S.u0, S.v0, S.v1, floor, floor + TOE_M, TOE);
  slab(S.u0, S.u1, S.v1, S.v1 + 0.02, floor, floor + TOE_M, TOE);
  const gap0 = S.ladder.u - S.ladder.halfW,
    gap1 = S.ladder.u + S.ladder.halfW;
  for (const k of [1, 0.5]) {
    const y = floor + SCAFFOLD_RAIL_M * k;
    rod(LEDGER_R_M, at(S.u0, S.v0, y), at(S.u0, S.v1, y));
    rod(LEDGER_R_M, at(S.u0, S.v1, y), at(us[1], S.v1, y));
    rod(LEDGER_R_M, at(S.u0, S.v0, y), at(gap0, S.v0, y));
    rod(LEDGER_R_M, at(gap1, S.v0, y), at(us[1], S.v0, y));
  }

  // the ladder: two rails up from its foot, on past the planks as handholds, and its rungs
  const ladder = scaffold.ladders[0],
    footV = S.v0 - S.ladder.runM,
    vAt = (y: number) => footV + (S.ladder.runM * (y - ladder.y)) / ladder.rise;
  for (const u of [gap0, gap1]) {
    rod(STANDARD_R_M, at(u, footV, ladder.y), at(u, S.v0, floor));
    rod(STANDARD_R_M, at(u, S.v0, floor), at(u, S.v0 + 0.05, top));
  }
  for (let y = ladder.y + RUNG_GAP_M; y < floor - 0.05; y += RUNG_GAP_M)
    rod(RUNG_R_M, at(gap0, vAt(y), y), at(gap1, vAt(y), y));

  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'church scaffold';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
