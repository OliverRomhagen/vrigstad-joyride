// What a gateway looks like in the village (#2211): a faint ring on the ground where E is pressed, and whoever stands at it,
// such as Lillebror by his RC toys. They stand still and are made once; the gateways themselves are sim/gateways.ts.
import * as THREE from 'three';
import { GATEWAY_REACH_M, GatewayHost, type GatewaySite } from '#game/sim/gateways';
import { col } from '#world/three-legacy';
import { bakeInkEdges } from './ink-edges';
import { KID_SCALE, lillebrorParts } from './lillebror-body';
import { INK_CREASE_DEG } from './toon-style';

/** the ring's colour: the warm white of the game's plates, faint on grass and asphalt alike */
const RING = '#f4f1e6';
/** subtle first: see-through enough to read as a mark, not a sign */
const RING_OPACITY = 0.35;
/** the ring's width (m), drawn at the edge of the reach */
const RING_WIDTH_M = 0.12;
/** above the ground under each of its points (m), with the polygon offset, as the heist's ring is */
const RING_LIFT_M = 0.05;
/** how far behind the ring's centre its host stands (m): a step back, inside the ring, so you walk up to them */
const HOST_BACK_M = 0.4;

/** What the marks need: the scene, the sites and the ground's height. */
export interface GatewayMarksDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  sites: readonly GatewaySite[];
  groundAt(x: number, z: number): number;
}

/** A ring laid over the ground at (x, z): 3.2 m across, a flat one would sink on one side of a slope and float on the other. */
function groundRing(x: number, z: number, groundAt: GatewayMarksDeps['groundAt']) {
  const geo = new THREE.RingGeometry(GATEWAY_REACH_M - RING_WIDTH_M, GATEWAY_REACH_M, 40);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute,
    base = groundAt(x, z);
  for (let i = 0; i < pos.count; i++) pos.setY(i, groundAt(x + pos.getX(i), z + pos.getZ(i)) - base + RING_LIFT_M);
  geo.computeBoundingSphere();
  return { geo, base };
}

/** Draws every gateway's ring and host, once. */
export function placeGatewayMarks({ scene, sites, groundAt }: GatewayMarksDeps) {
  const mat = new THREE.MeshBasicMaterial({
    color: col(RING),
    transparent: true,
    opacity: RING_OPACITY,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -6,
  });
  for (const s of sites) {
    const { geo, base } = groundRing(s.x, s.z, groundAt),
      ring = new THREE.Mesh(geo, mat);
    ring.position.set(s.x, base, s.z);
    scene.add(ring);
    if (s.gateway.host !== GatewayHost.LILLEBROR) continue;
    const body = lillebrorParts(true),
      x = s.x - Math.sin(s.h) * HOST_BACK_M,
      z = s.z + Math.cos(s.h) * HOST_BACK_M;
    // baked now, as the kiosk keeper's are: the toon style would otherwise bake them the first frame he shows, and
    // rebuild the shared paint's shaders then, mid-game when outlines are switched on later
    for (const m of [body.body, body.legs[0], body.arms?.[0]]) if (m) bakeInkEdges(m.geometry, INK_CREASE_DEG);
    body.scale.setScalar(KID_SCALE);
    body.position.set(x, groundAt(x, z), z);
    body.rotation.y = -s.h; // a person faces −z at rest, as the player's mesh does
    scene.add(body);
  }
}
