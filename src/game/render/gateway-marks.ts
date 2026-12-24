// What a gateway looks like in the village (#2211): a faint mark ring (render/ground-ring.ts) where E is pressed, and whoever stands at it,
// such as Lillebror by his RC toys. They stand still and are made once; the gateways themselves are sim/gateways.ts.
import type * as THREE from 'three';
import { GATEWAY_REACH_M, GatewayHost, type GatewaySite } from '#game/sim/gateways';
import { groundRing, markRingMaterial } from './ground-ring';
import { bakeInkEdges } from './ink-edges';
import { KID_SCALE, lillebrorParts } from './lillebror-body';
import { INK_CREASE_DEG } from './toon-style';

/** the ring's colour: the warm white of the game's plates, faint on grass and asphalt alike */
const RING = '#f4f1e6';
/** fainter than a place's coloured ring: white shows up on grass and asphalt alike */
const RING_OPACITY = 0.35;
/** how far behind the ring's centre its host stands (m): a step back, inside the ring, so you walk up to them */
const HOST_BACK_M = 0.4;

/** What the marks need: the scene, the sites and the ground's height. */
export interface GatewayMarksDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  sites: readonly GatewaySite[];
  groundAt(x: number, z: number): number;
}

/** Draws every gateway's ring and host, once. */
export function placeGatewayMarks({ scene, sites, groundAt }: GatewayMarksDeps) {
  const mat = markRingMaterial(RING, RING_OPACITY);
  for (const s of sites) {
    scene.add(groundRing(s.x, s.z, GATEWAY_REACH_M, mat, groundAt));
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
