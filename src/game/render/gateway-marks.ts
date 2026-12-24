// What a gateway looks like in the village (#2211): a faint ring on the ground where E is pressed, and whoever stands at it,
// such as Lillebror by his RC toys. They stand still and are made once; the gateways themselves are sim/gateways.ts.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { GATEWAY_REACH_M, GatewayHost, type GatewaySite } from '../sim/gateways';
import { KID_SCALE, lillebrorParts } from './lillebror-body';

/** the ring's colour: the warm white of the game's plates, faint on grass and asphalt alike */
const RING = '#f4f1e6';
/** subtle first: see-through enough to read as a mark, not a sign */
const RING_OPACITY = 0.35;
/** the ring's width (m), drawn at the edge of the reach */
const RING_WIDTH_M = 0.12;
/** above the ground it lies on (m), with the polygon offset, as the heist's ring is */
const RING_LIFT_M = 0.05;
/** how far behind the ring's centre its host stands (m): at its far edge, so you walk up to them */
const HOST_BACK_M = 0.4;

/** What the marks need: the scene, the sites and the ground's height. */
export interface GatewayMarksDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  sites: readonly GatewaySite[];
  groundAt(x: number, z: number): number;
}

/** Draws every gateway's ring and host, once. */
export function placeGatewayMarks({ scene, sites, groundAt }: GatewayMarksDeps) {
  const geo = new THREE.RingGeometry(GATEWAY_REACH_M - RING_WIDTH_M, GATEWAY_REACH_M, 40),
    mat = new THREE.MeshBasicMaterial({
      color: col(RING),
      transparent: true,
      opacity: RING_OPACITY,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -6,
    });
  for (const s of sites) {
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(s.x, groundAt(s.x, s.z) + RING_LIFT_M, s.z);
    scene.add(ring);
    if (s.gateway.host !== GatewayHost.LILLEBROR) continue;
    const body = lillebrorParts(true),
      x = s.x - Math.sin(s.h) * HOST_BACK_M,
      z = s.z + Math.cos(s.h) * HOST_BACK_M;
    body.scale.setScalar(KID_SCALE);
    body.position.set(x, groundAt(x, z), z);
    body.rotation.y = -s.h; // a person faces −z at rest, as the player's mesh does
    scene.add(body);
  }
}
